import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  LayoutAnimation,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from 'react-native';
import { Check, Search, Users, UserPlus, X } from 'lucide-react-native';
import {
  messagesApi,
  type DirectConversationItem,
  type DiscoverUserItem,
} from '../../services/messagesApi';
import { extractApiError } from '../../api/client';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { TeamAvatar } from '../home/TeamAvatar';
import { useSingleActiveForm } from '../../utils/formManager';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface CreateTeamChatSheetProps {
  visible: boolean;
  currentUserId: string;
  onClose: () => void;
  onCreated: (conv: DirectConversationItem) => void;
}

export function CreateTeamChatSheet({
  visible,
  currentUserId,
  onClose,
  onCreated,
}: CreateTeamChatSheetProps) {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  useSingleActiveForm('create-team-chat', visible, onClose);

  const [teamName, setTeamName] = useState('');
  const [teamDesc, setTeamDesc] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [results, setResults] = useState<DiscoverUserItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<DiscoverUserItem[]>([]);
  const [creating, setCreating] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const sheetH = Math.round(Dimensions.get('window').height * 0.86);
  const translateY = useRef(new Animated.Value(0)).current;

  // Debounce ref + request guard
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);

  // Semantic fallbacks
  const danger = (colors as any).danger || '#DC2626';

  useEffect(() => {
    if (visible) {
      translateY.setValue(0);
      setTeamName('');
      setTeamDesc('');
      setSearchQ('');
      setResults([]);
      setSelected([]);
      setHasSearched(false);
      setSearching(false);
      requestIdRef.current = 0;
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
    }
  }, [visible, translateY]);

  // Live debounced search as user types
  useEffect(() => {
    if (!visible) return;

    const q = searchQ.trim();

    // Clear pending debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    // Empty query → reset results immediately
    if (!q) {
      requestIdRef.current += 1; // invalidate in-flight
      setResults([]);
      setSearching(false);
      setHasSearched(false);
      return;
    }

    // Very short query → wait (avoid noisy results)
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);

    debounceRef.current = setTimeout(async () => {
      const reqId = ++requestIdRef.current;
      try {
        const users = await messagesApi.searchUsers(q);
        // Only apply if this is still the latest request
        if (reqId !== requestIdRef.current) return;
        setResults(users.filter((u) => u.id !== currentUserId));
        setHasSearched(true);
      } catch (err) {
        if (reqId !== requestIdRef.current) return;
        showToast(
          extractApiError(err, 'Could not search players.'),
          'err',
          3500
        );
      } finally {
        if (reqId === requestIdRef.current) {
          setSearching(false);
        }
      }
    }, 350);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
    };
  }, [searchQ, visible, currentUserId, showToast]);

  const dismissWithSlide = () => {
    Animated.timing(translateY, {
      toValue: sheetH,
      duration: 210,
      useNativeDriver: true,
    }).start(() => onClose());
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) =>
        gs.dy > 4 && Math.abs(gs.dy) > Math.abs(gs.dx),
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) translateY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 110 || gs.vy > 0.75) {
          Animated.timing(translateY, {
            toValue: sheetH,
            duration: 180,
            useNativeDriver: true,
          }).start(() => onClose());
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            friction: 7,
            tension: 90,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const toggleUser = (u: DiscoverUserItem) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelected((prev) =>
      prev.some((s) => s.id === u.id)
        ? prev.filter((s) => s.id !== u.id)
        : [...prev, u]
    );
  };

  const removeSelected = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelected((prev) => prev.filter((s) => s.id !== id));
  };

  const handleCreate = async () => {
    if (!teamName.trim()) {
      showToast(tr('Enter a team name.', 'टीम का नाम दर्ज करें।'), 'err', 3000);
      return;
    }
    setCreating(true);
    try {
      const conv = await messagesApi.createGroupConversation({
        name: teamName.trim(),
        description: teamDesc.trim() || undefined,
        inviteUserIds: selected.map((u) => u.id),
      });
      showToast(tr('Team chat created!', 'टीम चैट बन गई!'), 'ok', 2800);
      onCreated(conv);
      onClose();
    } catch (err) {
      showToast(extractApiError(err, 'Unable to create team chat.'), 'err', 3600);
    } finally {
      setCreating(false);
    }
  };

  const canCreate = teamName.trim().length > 0 && !creating;

  const previewName = teamName.trim() || tr('Team', 'टीम');

  const memberCountLabel = useMemo(() => {
    if (selected.length === 0) return tr('No members yet', 'अभी कोई सदस्य नहीं');
    return selected.length === 1
      ? tr('1 member selected', '1 सदस्य चुना गया')
      : tr(`${selected.length} members selected`, `${selected.length} सदस्य चुने गए`);
  }, [selected.length, tr]);

  const trimmedQuery = searchQ.trim();
  const showResults = results.length > 0;
  const showNoResults =
    hasSearched && !searching && results.length === 0 && trimmedQuery.length >= 2;
  const showTypingHint = !trimmedQuery && selected.length === 0;
  const showMinCharsHint = trimmedQuery.length === 1;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={dismissWithSlide}
    >
      <Pressable style={styles.backdrop} onPress={dismissWithSlide}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.kav}
        >
          <Animated.View
            style={[
              styles.sheet,
              {
                height: sheetH,
                backgroundColor: colors.surface,
                borderColor: colors.border,
                transform: [{ translateY }],
              },
            ]}
          >
            <Pressable style={{ flex: 1 }} onPress={() => {}}>
              {/* Drag zone + Header */}
              <View {...panResponder.panHandlers} style={styles.dragZone}>
                <View
                  style={[
                    styles.handle,
                    { backgroundColor: colors.borderStrong || colors.border },
                  ]}
                />
                <View style={[styles.header, { borderBottomColor: colors.border }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View
                      style={[
                        styles.headerIcon,
                        { backgroundColor: colors.brandSoft },
                      ]}
                    >
                      <Users size={18} color={colors.brand} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.title, { color: colors.text }]}>
                        {tr('Create Team Chat', 'नई टीम चैट बनाएं')}
                      </Text>
                      <Text style={[styles.sub, { color: colors.muted }]}>
                        {tr(
                          'Set up your team and invite players',
                          'टीम सेट करें और खिलाड़ियों को बुलाएं'
                        )}
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    onPress={dismissWithSlide}
                    style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
                    hitSlop={10}
                  >
                    <X size={18} color={colors.muted} />
                  </Pressable>
                </View>
              </View>

              <ScrollView
                contentContainerStyle={styles.body}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {/* Team identity preview */}
                <View style={styles.identityRow}>
                  <TeamAvatar name={previewName} logoUrl={null} size={56} />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.identityName, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {previewName}
                    </Text>
                    <Text style={[styles.identitySub, { color: colors.muted }]}>
                      {selected.length + 1} {tr('member', 'सदस्य')}
                    </Text>
                  </View>
                </View>

                {/* Team Info section */}
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionLabel, { color: colors.muted }]}>
                    {tr('Team Info', 'टीम जानकारी')}
                  </Text>
                </View>
                <View style={styles.fieldGroup}>
                  <TextInput
                    value={teamName}
                    onChangeText={setTeamName}
                    placeholder={tr('Team name *', 'टीम का नाम *')}
                    placeholderTextColor={colors.muted}
                    maxLength={80}
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.inputBg || colors.bg,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />
                  <TextInput
                    value={teamDesc}
                    onChangeText={setTeamDesc}
                    placeholder={tr('Description (optional)', 'विवरण (वैकल्पिक)')}
                    placeholderTextColor={colors.muted}
                    maxLength={220}
                    multiline
                    style={[
                      styles.input,
                      styles.textArea,
                      {
                        backgroundColor: colors.inputBg || colors.bg,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />
                </View>

                {/* Invite section */}
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionLabel, { color: colors.muted }]}>
                    {tr('Invite Players', 'खिलाड़ी बुलाएं')}
                  </Text>
                </View>

                {/* Live search input */}
                <View
                  style={[
                    styles.searchInputWrap,
                    {
                      backgroundColor: colors.inputBg || colors.bg,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {searching ? (
                    <ActivityIndicator size="small" color={colors.brand} />
                  ) : (
                    <Search size={16} color={colors.muted} />
                  )}
                  <TextInput
                    value={searchQ}
                    onChangeText={setSearchQ}
                    placeholder={tr(
                      'Type name or @username...',
                      'नाम या @username टाइप करें...'
                    )}
                    placeholderTextColor={colors.muted}
                    returnKeyType="search"
                    autoCorrect={false}
                    autoCapitalize="none"
                    style={[styles.searchInput, { color: colors.text }]}
                  />
                  {searchQ.length > 0 ? (
                    <Pressable
                      onPress={() => setSearchQ('')}
                      hitSlop={8}
                      style={{ padding: 2 }}
                    >
                      <X size={14} color={colors.muted} />
                    </Pressable>
                  ) : null}
                </View>

                {/* Selected members */}
                {selected.length > 0 ? (
                  <View style={styles.selectedWrap}>
                    <View style={styles.selectedHeader}>
                      <Text style={[styles.selectedLabel, { color: colors.muted }]}>
                        {memberCountLabel}
                      </Text>
                      <Pressable
                        onPress={() => {
                          LayoutAnimation.configureNext(
                            LayoutAnimation.Presets.easeInEaseOut
                          );
                          setSelected([]);
                        }}
                        hitSlop={8}
                      >
                        <Text
                          style={{
                            color: danger,
                            fontSize: 11.5,
                            fontWeight: '700',
                          }}
                        >
                          {tr('Clear all', 'सभी हटाएं')}
                        </Text>
                      </Pressable>
                    </View>
                    <View style={styles.chipWrap}>
                      {selected.map((u) => (
                        <Pressable
                          key={u.id}
                          onPress={() => removeSelected(u.id)}
                          style={({ pressed }) => [
                            styles.selectedChip,
                            {
                              backgroundColor: colors.brandSoft,
                              borderColor: colors.brandBorder || colors.brand,
                              opacity: pressed ? 0.7 : 1,
                            },
                          ]}
                        >
                          <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={22} />
                          <Text
                            style={{
                              color: colors.brand,
                              fontSize: 12,
                              fontWeight: '700',
                              maxWidth: 110,
                            }}
                            numberOfLines={1}
                          >
                            {u.name}
                          </Text>
                          <X size={13} color={colors.brand} />
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}

                {/* Search results */}
                {showResults ? (
                  <View style={styles.resultsList}>
                    {results.map((u) => {
                      const picked = selected.some((s) => s.id === u.id);
                      return (
                        <Pressable
                          key={u.id}
                          onPress={() => toggleUser(u)}
                          style={({ pressed }) => [
                            styles.userRow,
                            {
                              backgroundColor: picked ? colors.brandSoft : colors.bg,
                              borderColor: picked ? colors.brand : colors.border,
                              opacity: pressed ? 0.8 : 1,
                            },
                          ]}
                        >
                          <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={40} />
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[styles.userName, { color: colors.text }]}
                              numberOfLines={1}
                            >
                              {u.name}
                            </Text>
                            {u.username ? (
                              <Text
                                style={[styles.userSub, { color: colors.muted }]}
                                numberOfLines={1}
                              >
                                @{u.username}
                              </Text>
                            ) : null}
                          </View>
                          <View
                            style={[
                              styles.checkBox,
                              {
                                backgroundColor: picked ? colors.brand : 'transparent',
                                borderColor: picked ? colors.brand : colors.border,
                              },
                            ]}
                          >
                            {picked ? (
                              <Check size={14} color="#FFFFFF" strokeWidth={3} />
                            ) : null}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}

                {/* No results */}
                {showNoResults ? (
                  <View style={styles.emptyState}>
                    <View
                      style={[
                        styles.emptyIconWrap,
                        { backgroundColor: colors.surfaceMuted },
                      ]}
                    >
                      <Search size={20} color={colors.muted} />
                    </View>
                    <Text style={[styles.emptyTitle, { color: colors.text }]}>
                      {tr('No players found', 'कोई खिलाड़ी नहीं मिला')}
                    </Text>
                    <Text style={[styles.emptySub, { color: colors.muted }]}>
                      {tr(
                        'Try a different name or username',
                        'दूसरा नाम या username आज़माएं'
                      )}
                    </Text>
                  </View>
                ) : null}

                {/* Min chars hint */}
                {showMinCharsHint ? (
                  <View style={styles.hintCard}>
                    <View
                      style={[
                        styles.hintIconWrap,
                        { backgroundColor: colors.brandSoft },
                      ]}
                    >
                      <Search size={16} color={colors.brand} />
                    </View>
                    <Text style={[styles.hintText, { color: colors.muted }]}>
                      {tr(
                        'Keep typing — at least 2 characters to search.',
                        'टाइप करते रहें — खोजने के लिए कम से कम 2 अक्षर।'
                      )}
                    </Text>
                  </View>
                ) : null}

                {/* Initial hint */}
                {showTypingHint ? (
                  <View style={styles.hintCard}>
                    <View
                      style={[
                        styles.hintIconWrap,
                        { backgroundColor: colors.brandSoft },
                      ]}
                    >
                      <UserPlus size={16} color={colors.brand} />
                    </View>
                    <Text style={[styles.hintText, { color: colors.muted }]}>
                      {tr(
                        'Start typing to search players. You can also create the team now and invite later.',
                        'खिलाड़ी खोजने के लिए टाइप करें। आप अभी टीम बना सकते हैं और बाद में बुला सकते हैं।'
                      )}
                    </Text>
                  </View>
                ) : null}
              </ScrollView>

              {/* Footer */}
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
                  disabled={!canCreate}
                  onPress={() => void handleCreate()}
                  style={({ pressed }) => [
                    styles.createBtn,
                    {
                      backgroundColor: colors.brand,
                      opacity: !canCreate ? 0.5 : pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  {creating ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Users size={16} color="#FFFFFF" />
                      <Text style={styles.createBtnText}>
                        {selected.length > 0
                          ? tr(
                              `Create Team · ${selected.length + 1} members`,
                              `टीम बनाएं · ${selected.length + 1} सदस्य`
                            )
                          : tr('Create Team Chat', 'टीम चैट बनाएं')}
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            </Pressable>
          </Animated.View>
        </KeyboardAvoidingView>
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
  kav: {
    width: '100%',
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  dragZone: {
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  sub: {
    fontSize: 11.5,
    marginTop: 2,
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
    gap: 14,
    paddingBottom: 28,
  },

  /* Identity */
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.2)',
  },
  identityName: {
    fontSize: 16,
    fontWeight: '800',
  },
  identitySub: {
    fontSize: 12,
    marginTop: 2,
  },

  /* Sections */
  sectionHeader: {
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  fieldGroup: {
    gap: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  textArea: {
    minHeight: 72,
    textAlignVertical: 'top',
  },

  /* Search */
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },

  /* Selected */
  selectedWrap: {
    gap: 8,
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 4,
    paddingRight: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },

  /* Results */
  resultsList: {
    gap: 8,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 10,
    paddingRight: 12,
  },
  userName: {
    fontSize: 14,
    fontWeight: '700',
  },
  userSub: {
    fontSize: 12,
    marginTop: 1,
  },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Empty / hint */
  emptyState: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  emptyIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  hintCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.2)',
  },
  hintIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },

  /* Footer */
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  createBtn: {
    height: 50,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  createBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
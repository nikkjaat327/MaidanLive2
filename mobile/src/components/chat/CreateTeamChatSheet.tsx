import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, Search, Users, X } from 'lucide-react-native';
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
  const { colors } = useTheme();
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

  const sheetH = Math.round(Dimensions.get('window').height * 0.8);
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      translateY.setValue(0);
      setTeamName('');
      setTeamDesc('');
      setSearchQ('');
      setResults([]);
      setSelected([]);
    }
  }, [visible, translateY]);

  const dismissWithSlide = () => {
    Animated.timing(translateY, {
      toValue: sheetH,
      duration: 210,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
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

  const handleSearch = async () => {
    const q = searchQ.trim();
    if (!q) return;
    setSearching(true);
    try {
      const users = await messagesApi.searchUsers(q);
      setResults(users.filter((u) => u.id !== currentUserId));
    } catch (err) {
      showToast(extractApiError(err, 'Could not search players.'), 'err', 3500);
    } finally {
      setSearching(false);
    }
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
            {/* Stop backdrop press inside sheet */}
            <Pressable style={{ flex: 1 }} onPress={() => {}}>
              {/* Slide-down drag zone */}
              <View {...panResponder.panHandlers} style={styles.dragZone}>
                <View style={[styles.handle, { backgroundColor: colors.border }]} />
                <View style={[styles.header, { borderBottomColor: colors.border }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View
                      style={[
                        styles.headerIcon,
                        { backgroundColor: colors.brandSoft },
                      ]}
                    >
                      <Users size={17} color={colors.brand} />
                    </View>
                    <View>
                      <Text style={[styles.title, { color: colors.text }]}>
                        {tr('Create Team Chat', 'नई टीम चैट बनाएं')}
                      </Text>
                      <Text style={[styles.sub, { color: colors.muted }]}>
                        {tr('Swipe down to close', 'बंद करने के लिए नीचे स्वाइप करें')}
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    onPress={dismissWithSlide}
                    style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
                    hitSlop={8}
                  >
                    <X size={18} color={colors.muted} />
                  </Pressable>
                </View>
              </View>

              <ScrollView
                contentContainerStyle={styles.body}
                keyboardShouldPersistTaps="handled"
              >
                <TextInput
                  value={teamName}
                  onChangeText={setTeamName}
                  placeholder={tr('Team name *', 'टीम का नाम *')}
                  placeholderTextColor={colors.muted}
                  maxLength={80}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg,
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
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />

                <View style={styles.searchRow}>
                  <TextInput
                    value={searchQ}
                    onChangeText={setSearchQ}
                    placeholder={tr(
                      'Search teammates to invite...',
                      'जोड़ने के लिए खिलाड़ी खोजें...'
                    )}
                    placeholderTextColor={colors.muted}
                    onSubmitEditing={() => void handleSearch()}
                    returnKeyType="search"
                    style={[
                      styles.input,
                      {
                        flex: 1,
                        backgroundColor: colors.inputBg,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={() => void handleSearch()}
                    style={[styles.searchBtn, { backgroundColor: colors.brand }]}
                  >
                    {searching ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Search size={17} color="#FFFFFF" />
                    )}
                  </Pressable>
                </View>

                {selected.length > 0 ? (
                  <View style={styles.chipWrap}>
                    {selected.map((u) => (
                      <Pressable
                        key={u.id}
                        onPress={() =>
                          setSelected((prev) => prev.filter((item) => item.id !== u.id))
                        }
                        style={[
                          styles.selectedChip,
                          {
                            backgroundColor: colors.brandSoft,
                            borderColor: colors.brandBorder,
                          },
                        ]}
                      >
                        <Text style={{ color: colors.brand, fontSize: 12, fontWeight: '700' }}>
                          {u.name} ×
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                {results.map((u) => {
                  const picked = selected.some((s) => s.id === u.id);
                  return (
                    <Pressable
                      key={u.id}
                      onPress={() =>
                        setSelected((prev) =>
                          picked
                            ? prev.filter((item) => item.id !== u.id)
                            : [...prev, u]
                        )
                      }
                      style={[
                        styles.userRow,
                        {
                          backgroundColor: colors.bg,
                          borderColor: picked ? colors.brand : colors.border,
                        },
                      ]}
                    >
                      <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={38} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.userName, { color: colors.text }]}>{u.name}</Text>
                        {u.username ? (
                          <Text style={[styles.userSub, { color: colors.muted }]}>
                            @{u.username}
                          </Text>
                        ) : null}
                      </View>
                      {picked ? <Check size={17} color={colors.brand} /> : null}
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View
                style={[
                  styles.footer,
                  { borderTopColor: colors.border, backgroundColor: colors.surface },
                ]}
              >
                <Pressable
                  disabled={creating}
                  onPress={() => void handleCreate()}
                  style={[
                    styles.createBtn,
                    { backgroundColor: colors.brand },
                    creating && { opacity: 0.6 },
                  ]}
                >
                  {creating ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.createBtnText}>
                      {tr('Create Team Chat', 'टीम चैट बनाएं')}
                    </Text>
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
    backgroundColor: 'rgba(2,6,23,0.6)',
    justifyContent: 'flex-end',
  },
  kav: {
    width: '100%',
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  dragZone: {
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4.5,
    borderRadius: 3,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  sub: {
    fontSize: 11,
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
    gap: 11,
    paddingBottom: 24,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  searchBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  selectedChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  userName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  userSub: {
    fontSize: 11.5,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  createBtn: {
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});

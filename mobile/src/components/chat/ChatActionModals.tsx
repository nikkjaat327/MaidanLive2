import { useEffect, useState, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Archive,
  Ban,
  CheckCheck,
  CheckSquare,
  Eraser,
  Lock,
  Mail,
  MailOpen,
  Pin,
  PinOff,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  Unlock,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import type { DirectConversationItem } from '../../services/messagesApi';
import {
  getRawConversationAvatar,
  getRawConversationName,
  MAX_IN_APP_SHORTCUTS,
  type ChatShortcutEntry,
  type ChatShortcutScope,
} from '../../context/ChatShortcutsContext';
import { TeamAvatar } from '../home/TeamAvatar';

export interface ChatLongPressSheetProps {
  visible: boolean;
  conversation: DirectConversationItem | null;
  displayName: string;
  nickname: string;
  isLocked: boolean;
  isBlocked: boolean;
  shortcut?: ChatShortcutEntry;
  onClose: () => void;
  onAddShortcut: () => void;
  onRemoveShortcut: () => void;
  onToggleMarkUnread: () => void;
  onSelectAll: () => void;
  onToggleLock: () => void;
  onClearChat: () => void;
  onDeleteChat: () => void;
  onToggleBlock: () => void;
  onTogglePin: () => void;
  onToggleMute: () => void;
  onToggleArchive: () => void;
  onEditNickname: () => void;
}

export function ChatLongPressSheet({
  visible,
  conversation,
  displayName,
  nickname,
  isLocked,
  isBlocked,
  shortcut,
  onClose,
  onAddShortcut,
  onRemoveShortcut,
  onToggleMarkUnread,
  onSelectAll,
  onToggleLock,
  onClearChat,
  onDeleteChat,
  onToggleBlock,
  onTogglePin,
  onToggleMute,
  onToggleArchive,
  onEditNickname,
}: ChatLongPressSheetProps) {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();

  if (!conversation) return null;

  const isGroup = conversation.conversationType === 'group';
  const rawName = getRawConversationName(conversation);
  const avatar = getRawConversationAvatar(conversation);
  const isUnread = conversation.unreadCount > 0 || Boolean(conversation.isMarkedUnread);

  const renderAction = (
    key: string,
    icon: ReactNode,
    label: string,
    onPress: () => void,
    options?: { danger?: boolean; subtitle?: string; badge?: string }
  ) => (
    <Pressable
      key={key}
      onPress={() => {
        onClose();
        setTimeout(() => {
          onPress();
        }, 80);
      }}
      style={({ pressed }) => [
        styles.actionRow,
        { borderBottomColor: colors.border },
        pressed && { backgroundColor: colors.surfaceMuted },
      ]}
    >
      <View
        style={[
          styles.actionIconWrap,
          {
            backgroundColor: options?.danger
              ? 'rgba(220,38,38,0.12)'
              : isDark
                ? 'rgba(255,255,255,0.06)'
                : '#F1F5F9',
          },
        ]}
      >
        {icon}
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={[
            styles.actionLabel,
            { color: options?.danger ? '#DC2626' : colors.text },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
        {options?.subtitle ? (
          <Text
            style={[styles.actionSub, { color: colors.muted }]}
            numberOfLines={1}
          >
            {options.subtitle}
          </Text>
        ) : null}
      </View>
      {options?.badge ? (
        <View style={[styles.badgePill, { backgroundColor: colors.brandSoft }]}>
          <Text style={[styles.badgePillText, { color: colors.brand }]}>
            {options.badge}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={() => {}}
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.handleWrap}>
            <View
              style={[
                styles.handle,
                { backgroundColor: isDark ? 'rgba(255,255,255,0.22)' : '#CBD5E1' },
              ]}
            />
          </View>

          {/* Header preview */}
          <View style={[styles.headerRow, { borderBottomColor: colors.border }]}>
            <TeamAvatar name={displayName} logoUrl={avatar} size={44} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.headerName, { color: colors.text }]} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={[styles.headerMeta, { color: colors.muted }]} numberOfLines={1}>
                {nickname
                  ? `${tr('Original:', 'असली नाम:')} ${rawName}`
                  : isGroup
                    ? `${conversation.group?.memberCount || 0} ${tr('members', 'सदस्य')}`
                    : `@${conversation.peer?.username || 'player'}`}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeCircle, { backgroundColor: colors.surfaceMuted }]}
              hitSlop={8}
            >
              <X size={17} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
            {shortcut
              ? renderAction(
                  'removeShortcut',
                  <Trash2 size={18} color="#DC2626" />,
                  tr('Remove shortcut', 'शॉर्टकट हटाएं'),
                  onRemoveShortcut,
                  {
                    danger: true,
                    subtitle:
                      shortcut.scope === 'both'
                        ? tr('Remove in-app & home screen shortcut', 'इन-ऐप और होम स्क्रीन शॉर्टकट हटाएं')
                        : shortcut.scope === 'home_screen'
                          ? tr('Remove home screen shortcut', 'होम स्क्रीन शॉर्टकट हटाएं')
                          : tr('Remove from Chat button shortcuts', 'चैट बटन शॉर्टकट से हटाएं'),
                  }
                )
              : renderAction(
                  'shortcut',
                  <Zap size={18} color={colors.brand} />,
                  tr('Add chat Shortcut', 'चैट शॉर्टकट जोड़ें'),
                  onAddShortcut,
                  {
                    subtitle: tr('In app, Home screen or both', 'इन ऐप, होम स्क्रीन या दोनों'),
                  }
                )}
            {renderAction(
              'unread',
              isUnread ? (
                <MailOpen size={18} color={colors.text} />
              ) : (
                <Mail size={18} color={colors.brand} />
              ),
              isUnread
                ? tr('Mark as read', 'पढ़ा हुआ चिह्नित करें')
                : tr('Mark as unread', 'अपठित चिह्नित करें'),
              onToggleMarkUnread
            )}
            {renderAction(
              'selectAll',
              <CheckSquare size={18} color={colors.brand} />,
              tr('Select all', 'सभी चुनें'),
              onSelectAll,
              {
                subtitle: tr('Select all chats for quick actions', 'सभी चैट चुनकर एक साथ एक्शन लें'),
              }
            )}
            {renderAction(
              'lock',
              isLocked ? (
                <Unlock size={18} color={colors.emerald} />
              ) : (
                <Lock size={18} color={colors.text} />
              ),
              isLocked ? tr('Unlock chat', 'चैट अनलॉक करें') : tr('Lock chat', 'चैट लॉक करें'),
              onToggleLock,
              {
                subtitle: isLocked
                  ? tr('Remove biometric lock', 'बायोमेट्रिक लॉक हटाएं')
                  : tr('Protect with Fingerprint / Face ID', 'फिंगरप्रिंट / फेस आईडी से लॉक करें'),
              }
            )}
            {renderAction(
              'pin',
              conversation.isPinned ? (
                <PinOff size={18} color={colors.text} />
              ) : (
                <Pin size={18} color={colors.brand} />
              ),
              conversation.isPinned ? tr('Unpin', 'अनपिन करें') : tr('Pin', 'पिन करें'),
              onTogglePin
            )}
            {renderAction(
              'mute',
              conversation.isMuted ? (
                <Volume2 size={18} color={colors.emerald} />
              ) : (
                <VolumeX size={18} color={colors.text} />
              ),
              conversation.isMuted ? tr('Unmute', 'अनम्यूट करें') : tr('Mute', 'म्यूट करें'),
              onToggleMute
            )}
            {renderAction(
              'archive',
              <Archive size={18} color={colors.text} />,
              conversation.isArchived
                ? tr('Unarchive', 'अनआर्काइव करें')
                : tr('Archive', 'आर्काइव करें'),
              onToggleArchive
            )}
            {renderAction(
              'nickname',
              <Tag size={18} color={colors.brand} />,
              tr('Nickname', 'निकनेम'),
              onEditNickname,
              {
                subtitle: nickname
                  ? `${tr('Current:', 'वर्तमान:')} ${nickname} · ${tr('Only visible to you', 'सिर्फ आपको दिखेगा')}`
                  : tr('Set a custom name visible only to you', 'ऐसा नाम रखें जो सिर्फ आपको दिखे'),
              }
            )}
            {renderAction(
              'clear',
              <Eraser size={18} color="#DC2626" />,
              tr('Clear chat', 'चैट साफ़ करें'),
              onClearChat,
              { danger: true }
            )}
            {renderAction(
              'delete',
              <Trash2 size={18} color="#DC2626" />,
              tr('Delete chat', 'चैट हटाएं'),
              onDeleteChat,
              { danger: true }
            )}
            {!isGroup && conversation.peer?.id
              ? renderAction(
                  'block',
                  <Ban size={18} color={isBlocked ? colors.emerald : '#DC2626'} />,
                  isBlocked ? tr('Unblock', 'अनब्लॉक करें') : tr('Block', 'ब्लॉक करें'),
                  onToggleBlock,
                  { danger: !isBlocked }
                )
              : null}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export interface AddShortcutModalProps {
  visible: boolean;
  conversation: DirectConversationItem | null;
  displayName: string;
  existingShortcut?: ChatShortcutEntry;
  inAppShortcuts: ChatShortcutEntry[];
  onClose: () => void;
  onSelectScope: (scope: ChatShortcutScope, replaceConversationId?: string) => void;
  onRemoveShortcut: () => void;
}

export function AddShortcutModal({
  visible,
  conversation,
  displayName,
  existingShortcut,
  inAppShortcuts,
  onClose,
  onSelectScope,
  onRemoveShortcut,
}: AddShortcutModalProps) {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const [replacingForScope, setReplacingForScope] = useState<ChatShortcutScope | null>(null);

  useEffect(() => {
    if (!visible) setReplacingForScope(null);
  }, [visible]);

  if (!conversation) return null;

  const isAlreadyInApp =
    existingShortcut?.scope === 'in_app' || existingShortcut?.scope === 'both';
  const isFull = !isAlreadyInApp && inAppShortcuts.length >= MAX_IN_APP_SHORTCUTS;

  const handlePick = (scope: ChatShortcutScope) => {
    const wantsInApp = scope === 'in_app' || scope === 'both';
    if (wantsInApp && isFull) {
      setReplacingForScope(scope);
      return;
    }
    onSelectScope(scope);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.centerBackdrop} onPress={onClose}>
        <Pressable
          onPress={() => {}}
          style={[
            styles.dialogCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.dialogHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.dialogTitle, { color: colors.text }]}>
                {tr('Add chat Shortcut', 'चैट शॉर्टकट जोड़ें')}
              </Text>
              <Text style={[styles.dialogSub, { color: colors.muted }]} numberOfLines={1}>
                {displayName} · {inAppShortcuts.length}/{MAX_IN_APP_SHORTCUTS}{' '}
                {tr('in-app slots used', 'इन-ऐप स्लॉट उपयोग हुए')}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>

          {replacingForScope ? (
            <View style={{ gap: 10 }}>
              <Text style={[styles.replaceWarning, { color: colors.text }]}>
                {tr(
                  'Max 5 in-app shortcuts reached. Pick one to replace:',
                  'अधिकतम 5 इन-ऐप शॉर्टकट पूरे हो चुके हैं। बदलने के लिए कोई एक चुनें:'
                )}
              </Text>
              {inAppShortcuts.map((entry) => (
                <Pressable
                  key={entry.conversationId}
                  onPress={() => onSelectScope(replacingForScope, entry.conversationId)}
                  style={[
                    styles.replaceRow,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                  ]}
                >
                  <TeamAvatar name={entry.name} logoUrl={entry.avatarUrl} size={36} />
                  <Text
                    style={[styles.replaceName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {entry.name}
                  </Text>
                  <Text style={[styles.replaceBadge, { color: colors.brand }]}>
                    {tr('Replace', 'बदलें')}
                  </Text>
                </Pressable>
              ))}
              <Pressable
                onPress={() => setReplacingForScope(null)}
                style={[styles.secondaryBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                  {tr('Back', 'वापस')}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              <Pressable
                onPress={() => handlePick('in_app')}
                style={[
                  styles.scopeOption,
                  {
                    backgroundColor: isDark ? 'rgba(234,88,12,0.12)' : '#FFF7ED',
                    borderColor: colors.brand,
                  },
                ]}
              >
                <View style={[styles.scopeIcon, { backgroundColor: colors.brand }]}>
                  <Zap size={18} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.scopeTitle, { color: colors.text }]}>
                    {tr('In App', 'इन ऐप')}
                  </Text>
                  <Text style={[styles.scopeSub, { color: colors.muted }]}>
                    {tr(
                      'Tap & hold the Chat button to slide and open',
                      'चैट बटन को टैप & होल्ड करके तुरंत खोलें'
                    )}
                  </Text>
                </View>
                {existingShortcut?.scope === 'in_app' ? (
                  <CheckCheck size={18} color={colors.brand} />
                ) : null}
              </Pressable>

              <Pressable
                onPress={() => handlePick('home_screen')}
                style={[
                  styles.scopeOption,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
              >
                <View style={[styles.scopeIcon, { backgroundColor: '#0EA5E9' }]}>
                  <Smartphone size={18} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.scopeTitle, { color: colors.text }]}>
                    {tr('Home Screen', 'होम स्क्रीन')}
                  </Text>
                  <Text style={[styles.scopeSub, { color: colors.muted }]}>
                    {tr(
                      'Direct deep-link shortcut for your phone home screen',
                      'फ़ोन की होम स्क्रीन के लिए डायरेक्ट शॉर्टकट लिंक'
                    )}
                  </Text>
                </View>
                {existingShortcut?.scope === 'home_screen' ? (
                  <CheckCheck size={18} color="#0EA5E9" />
                ) : null}
              </Pressable>

              <Pressable
                onPress={() => handlePick('both')}
                style={[
                  styles.scopeOption,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
              >
                <View style={[styles.scopeIcon, { backgroundColor: '#059669' }]}>
                  <Sparkles size={18} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.scopeTitle, { color: colors.text }]}>
                    {tr('Both', 'दोनों')}
                  </Text>
                  <Text style={[styles.scopeSub, { color: colors.muted }]}>
                    {tr(
                      'Add to Chat button arc AND home screen link',
                      'इन-ऐप आर्क और होम स्क्रीन लिंक दोनों में जोड़ें'
                    )}
                  </Text>
                </View>
                {existingShortcut?.scope === 'both' ? (
                  <CheckCheck size={18} color="#059669" />
                ) : null}
              </Pressable>

              {existingShortcut ? (
                <Pressable
                  onPress={onRemoveShortcut}
                  style={[
                    styles.removeShortcutBtn,
                    { borderColor: 'rgba(220,38,38,0.35)' },
                  ]}
                >
                  <Trash2 size={15} color="#DC2626" />
                  <Text style={styles.removeShortcutText}>
                    {tr('Remove Shortcut', 'शॉर्टकट हटाएं')}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export interface ChatNicknameModalProps {
  visible: boolean;
  originalName: string;
  currentNickname: string;
  onClose: () => void;
  onSave: (nickname: string) => void;
  onRemove: () => void;
}

export function ChatNicknameModal({
  visible,
  originalName,
  currentNickname,
  onClose,
  onSave,
  onRemove,
}: ChatNicknameModalProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const [value, setValue] = useState(currentNickname);

  useEffect(() => {
    if (visible) setValue(currentNickname);
  }, [visible, currentNickname]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.centerBackdrop} onPress={onClose}>
        <Pressable
          onPress={() => {}}
          style={[
            styles.dialogCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.dialogHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.dialogTitle, { color: colors.text }]}>
                {tr('Chat Nickname', 'चैट निकनेम')}
              </Text>
              <Text style={[styles.dialogSub, { color: colors.muted }]} numberOfLines={1}>
                {tr('Only visible in your chat', 'सिर्फ आपकी चैट में दिखेगा')} · {originalName}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>

          <TextInput
            value={value}
            onChangeText={setValue}
            placeholder={tr('Enter custom nickname...', 'कस्टम निकनेम लिखें...')}
            placeholderTextColor={colors.muted}
            maxLength={40}
            style={[
              styles.nickInput,
              {
                backgroundColor: colors.inputBg,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          <View style={styles.nickNoteRow}>
            <ShieldCheck size={14} color={colors.muted} />
            <Text style={[styles.nickNoteText, { color: colors.muted }]}>
              {tr(
                'The other person will not see this nickname.',
                'दूसरा व्यक्ति यह निकनेम नहीं देख पाएगा।'
              )}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={onClose}
              style={[styles.secondaryBtn, { flex: 1, borderColor: colors.border }]}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                {tr('Cancel', 'रद्द करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => onSave(value.trim())}
              disabled={!value.trim()}
              style={[
                styles.primaryBtn,
                {
                  flex: 1,
                  backgroundColor: colors.brand,
                  opacity: value.trim() ? 1 : 0.5,
                },
              ]}
            >
              <Text style={styles.primaryBtnText}>{tr('Save', 'सेव करें')}</Text>
            </Pressable>
          </View>

          {currentNickname ? (
            <Pressable
              onPress={onRemove}
              style={[
                styles.removeShortcutBtn,
                { borderColor: 'rgba(220,38,38,0.35)' },
              ]}
            >
              <Trash2 size={15} color="#DC2626" />
              <Text style={styles.removeShortcutText}>
                {tr('Remove Nickname', 'निकनेम हटाएं')}
              </Text>
            </Pressable>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export interface ChatConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ChatConfirmModal({
  visible,
  title,
  message,
  confirmLabel,
  destructive = true,
  onCancel,
  onConfirm,
}: ChatConfirmModalProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <Pressable style={styles.centerBackdrop} onPress={onCancel}>
        <Pressable
          onPress={() => {}}
          style={[
            styles.dialogCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.dialogTitle, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.confirmMsg, { color: colors.muted }]}>{message}</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
            <Pressable
              onPress={onCancel}
              style={[styles.secondaryBtn, { flex: 1, borderColor: colors.border }]}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                {tr('Cancel', 'रद्द करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              style={[
                styles.primaryBtn,
                {
                  flex: 1,
                  backgroundColor: destructive ? '#DC2626' : colors.brand,
                },
              ]}
            >
              <Text style={styles.primaryBtnText}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingBottom: 18,
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 99,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '800',
  },
  headerMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  closeCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  actionIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  actionSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgePillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  dialogCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  dialogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dialogTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  dialogSub: {
    fontSize: 12,
    marginTop: 2,
  },
  scopeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.4,
    borderRadius: 14,
    padding: 12,
  },
  scopeIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scopeTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  scopeSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  replaceWarning: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  replaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  replaceName: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
  },
  replaceBadge: {
    fontSize: 12,
    fontWeight: '800',
  },
  nickInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    fontWeight: '600',
  },
  nickNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nickNoteText: {
    fontSize: 11.5,
    flex: 1,
  },
  confirmMsg: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  primaryBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  removeShortcutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: 'rgba(220,38,38,0.06)',
  },
  removeShortcutText: {
    color: '#DC2626',
    fontSize: 13.5,
    fontWeight: '800',
  },
});

import { useMemo } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { BadgeCheck, Check, X } from 'lucide-react-native';
import { useTheme, type ThemePalette } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import type { FollowRequestItem } from '../../services/communityApi';
import { TeamAvatar } from '../home/TeamAvatar';
import { triggerLightHaptic } from '../../utils/haptics';

interface FollowRequestsModalProps {
  visible: boolean;
  requests: FollowRequestItem[];
  busyMap: Record<string, 'ACCEPT' | 'REJECT' | undefined>;
  onClose: () => void;
  onRespond: (followerUserId: string, action: 'ACCEPT' | 'REJECT') => void;
}

export function FollowRequestsModal({
  visible,
  requests,
  busyMap,
  onClose,
  onRespond,
}: FollowRequestsModalProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                {tr('Follow Requests', 'फ़ॉलो अनुरोध')} ({requests.length})
              </Text>
              <Text style={styles.subtitle}>
                {tr(
                  'Approve or reject people who want to follow you.',
                  'जो लोग आपको फ़ॉलो करना चाहते हैं उन्हें स्वीकार या अस्वीकार करें।'
                )}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={18} color={colors.text} />
            </Pressable>
          </View>

          {requests.length === 0 ? (
            <View style={styles.center}>
              <Text style={styles.emptyText}>
                {tr('No pending follow requests.', 'कोई लंबित फ़ॉलो अनुरोध नहीं है।')}
              </Text>
            </View>
          ) : (
            <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ gap: 8 }}>
              {requests.map((req) => {
                const busy = busyMap[req.userId];
                return (
                  <View key={req.userId} style={styles.row}>
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        onClose();
                        router.push(
                          `/users/${encodeURIComponent(req.username || req.userId)}`
                        );
                      }}
                      style={styles.userRow}
                    >
                      <TeamAvatar name={req.name} logoUrl={req.avatarUrl} size={40} />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Text style={styles.name} numberOfLines={1}>
                            {req.name}
                          </Text>
                          {req.isVerified ? (
                            <BadgeCheck size={13} color="#0EA5E9" />
                          ) : null}
                        </View>
                        {req.username ? (
                          <Text style={styles.handleText} numberOfLines={1}>
                            @{req.username}
                          </Text>
                        ) : null}
                      </View>
                    </Pressable>
                    <View style={styles.btns}>
                      <Pressable
                        disabled={Boolean(busy)}
                        onPress={() => onRespond(req.userId, 'ACCEPT')}
                        style={[styles.acceptBtn, busy ? { opacity: 0.65 } : null]}
                      >
                        {busy === 'ACCEPT' ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Check size={13} color="#FFFFFF" strokeWidth={2.6} />
                        )}
                        <Text style={styles.acceptText}>{tr('Accept', 'स्वीकार')}</Text>
                      </Pressable>
                      <Pressable
                        disabled={Boolean(busy)}
                        onPress={() => onRespond(req.userId, 'REJECT')}
                        style={[styles.rejectBtn, busy ? { opacity: 0.65 } : null]}
                      >
                        {busy === 'REJECT' ? (
                          <ActivityIndicator size="small" color={colors.text} />
                        ) : (
                          <Text style={styles.rejectText}>{tr('Reject', 'हटाएं')}</Text>
                        )}
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(2, 6, 23, 0.55)',
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 16,
      paddingBottom: 28,
      gap: 12,
      maxHeight: '85%',
    },
    handle: {
      alignSelf: 'center',
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.borderStrong,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    title: { fontSize: 17, fontWeight: '800', color: colors.text },
    subtitle: { fontSize: 12, color: colors.muted, marginTop: 2 },
    closeBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    center: { paddingVertical: 28, alignItems: 'center' },
    emptyText: { fontSize: 13, color: colors.muted },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      padding: 10,
      borderRadius: 14,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    userRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 },
    name: { fontSize: 13, fontWeight: '700', color: colors.text, flexShrink: 1 },
    handleText: { fontSize: 11.5, color: colors.muted },
    btns: { flexDirection: 'row', gap: 6 },
    acceptBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      height: 32,
      paddingHorizontal: 10,
      borderRadius: 8,
      backgroundColor: colors.brand,
    },
    acceptText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
    rejectBtn: {
      height: 32,
      paddingHorizontal: 10,
      borderRadius: 8,
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rejectText: { color: colors.textBody, fontSize: 11.5, fontWeight: '700' },
  });

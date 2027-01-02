import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LogOut, MonitorSmartphone, Trash2, X } from 'lucide-react-native';
import { useTheme, type ThemePalette } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { authApi, type UserSessionItem } from '../../services/authApi';
import { extractApiError } from '../../api/client';
import { triggerLightHaptic } from '../../utils/haptics';

interface ActiveSessionsModalProps {
  visible: boolean;
  onClose: () => void;
  onSignedOutAll: () => void;
}

function summarizeAgent(ua?: string): string {
  if (!ua) return 'Unknown device';
  const s = ua.toLowerCase();
  const os = s.includes('iphone') || s.includes('ios')
    ? 'iOS'
    : s.includes('android')
      ? 'Android'
      : s.includes('mac')
        ? 'macOS'
        : s.includes('windows')
          ? 'Windows'
          : s.includes('linux')
            ? 'Linux'
            : 'Device';
  const client = s.includes('expo') || s.includes('okhttp') || s.includes('cfnetwork')
    ? 'MaidanLive App'
    : s.includes('chrome')
      ? 'Chrome'
      : s.includes('safari')
        ? 'Safari'
        : s.includes('firefox')
          ? 'Firefox'
          : 'Client';
  return `${client} · ${os}`;
}

export function ActiveSessionsModal({
  visible,
  onClose,
  onSignedOutAll,
}: ActiveSessionsModalProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [sessions, setSessions] = useState<UserSessionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const [allBusy, setAllBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await authApi.listSessions();
      setSessions(list);
    } catch (err) {
      showToast(
        extractApiError(err, tr('Unable to load active sessions.', 'सक्रिय सेशन लोड नहीं हो सके।')),
        'err'
      );
    } finally {
      setLoading(false);
    }
  }, [showToast, tr]);

  useEffect(() => {
    if (visible) {
      setConfirmAll(false);
      void load();
    }
  }, [visible, load]);

  const handleRevoke = async (session: UserSessionItem) => {
    if (busyId) return;
    triggerLightHaptic();
    setBusyId(session.id);
    try {
      await authApi.revokeSession(session.id);
      setSessions((prev) => prev.filter((s) => s.id !== session.id));
      showToast(tr('Session revoked.', 'सेशन हटा दिया गया।'), 'ok');
      if (session.isCurrent) {
        onClose();
        onSignedOutAll();
      }
    } catch (err) {
      showToast(
        extractApiError(err, tr('Could not revoke session.', 'सेशन हटाया नहीं जा सका।')),
        'err'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleLogoutAll = async () => {
    if (allBusy) return;
    triggerLightHaptic();
    setAllBusy(true);
    try {
      await authApi.logoutAllSessions();
      showToast(tr('Signed out from all devices.', 'सभी डिवाइस से साइन आउट हो गया।'), 'ok');
      setConfirmAll(false);
      onClose();
      onSignedOutAll();
    } catch (err) {
      showToast(
        extractApiError(err, tr('Failed to revoke all sessions.', 'सभी सेशन बंद नहीं हो सके।')),
        'err'
      );
    } finally {
      setAllBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                {tr('Active Sessions', 'सक्रिय सेशन')}
              </Text>
              <Text style={styles.subtitle}>
                {tr(
                  'Devices currently signed in to your account.',
                  'वे डिवाइस जो अभी आपके अकाउंट से जुड़े हैं।'
                )}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={18} color={colors.text} />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="small" color={colors.brand} />
            </View>
          ) : sessions.length === 0 ? (
            <View style={styles.center}>
              <Text style={styles.emptyText}>
                {tr('No active sessions found.', 'कोई सक्रिय सेशन नहीं मिला।')}
              </Text>
            </View>
          ) : (
            <ScrollView style={{ maxHeight: 340 }} contentContainerStyle={{ gap: 8 }}>
              {sessions.map((s) => {
                const lastActive = s.lastActiveAt
                  ? new Date(s.lastActiveAt).toLocaleString()
                  : '';
                return (
                  <View key={s.id} style={styles.sessionRow}>
                    <View style={styles.iconBox}>
                      <MonitorSmartphone size={18} color={colors.brand} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <Text style={styles.deviceName} numberOfLines={1}>
                        {summarizeAgent(s.userAgent)}
                        {s.isCurrent ? ` · ${tr('This device', 'यह डिवाइस')}` : ''}
                      </Text>
                      <Text style={styles.meta} numberOfLines={1}>
                        {[s.portal ? s.portal.toUpperCase() : '', s.ipAddress || '']
                          .filter(Boolean)
                          .join(' · ') || tr('Active session', 'सक्रिय सेशन')}
                      </Text>
                      {lastActive ? (
                        <Text style={styles.meta} numberOfLines={1}>
                          {lastActive}
                        </Text>
                      ) : null}
                    </View>
                    <Pressable
                      disabled={busyId === s.id}
                      onPress={() => void handleRevoke(s)}
                      style={styles.revokeBtn}
                      accessibilityLabel={tr('Revoke session', 'सेशन हटाएं')}
                    >
                      {busyId === s.id ? (
                        <ActivityIndicator size="small" color={colors.dangerText} />
                      ) : (
                        <Trash2 size={15} color={colors.dangerText} />
                      )}
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>
          )}

          {sessions.length > 0 ? (
            confirmAll ? (
              <View style={styles.confirmBox}>
                <Text style={styles.confirmText}>
                  {tr(
                    'Sign out from all active devices including this one?',
                    'इस डिवाइस सहित सभी सक्रिय डिवाइस से साइन आउट करें?'
                  )}
                </Text>
                <View style={styles.confirmRow}>
                  <Pressable
                    onPress={() => setConfirmAll(false)}
                    style={[styles.secondaryBtn, { flex: 1 }]}
                  >
                    <Text style={styles.secondaryBtnText}>{tr('Cancel', 'रद्द करें')}</Text>
                  </Pressable>
                  <Pressable
                    disabled={allBusy}
                    onPress={() => void handleLogoutAll()}
                    style={[styles.dangerBtn, { flex: 1 }]}
                  >
                    {allBusy ? (
                      <ActivityIndicator size="small" color={colors.dangerText} />
                    ) : (
                      <Text style={styles.dangerBtnText}>
                        {tr('Sign Out All', 'सभी बंद करें')}
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setConfirmAll(true);
                }}
                style={styles.dangerBtn}
              >
                <LogOut size={16} color={colors.dangerText} />
                <Text style={styles.dangerBtnText}>
                  {tr('Sign Out From All Devices', 'सभी डिवाइस से साइन आउट करें')}
                </Text>
              </Pressable>
            )
          ) : null}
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
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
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
    sessionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 11,
      borderRadius: 14,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    iconBox: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: colors.brandSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    deviceName: { fontSize: 13.5, fontWeight: '700', color: colors.text },
    meta: { fontSize: 11.5, color: colors.muted },
    revokeBtn: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.dangerBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    confirmBox: {
      gap: 10,
      padding: 12,
      borderRadius: 14,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.dangerBorder,
    },
    confirmText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
      textAlign: 'center',
    },
    confirmRow: { flexDirection: 'row', gap: 8 },
    secondaryBtn: {
      height: 44,
      borderRadius: 12,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryBtnText: { fontSize: 13.5, fontWeight: '700', color: colors.text },
    dangerBtn: {
      height: 46,
      borderRadius: 13,
      backgroundColor: colors.dangerBg,
      borderWidth: 1,
      borderColor: colors.dangerBorder,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
    },
    dangerBtnText: { fontSize: 13.5, fontWeight: '800', color: colors.dangerText },
  });

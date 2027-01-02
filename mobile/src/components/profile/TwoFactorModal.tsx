import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ShieldCheck, X } from 'lucide-react-native';
import { useTheme, type ThemePalette } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import {
  authApi,
  type CustomerUser,
  type TwoFactorSetupResponse,
} from '../../services/authApi';
import { extractApiError } from '../../api/client';
import { triggerLightHaptic } from '../../utils/haptics';

interface TwoFactorModalProps {
  visible: boolean;
  user: CustomerUser;
  onClose: () => void;
  onUpdated: (user: CustomerUser) => void;
}

export function TwoFactorModal({
  visible,
  user,
  onClose,
  onUpdated,
}: TwoFactorModalProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const isEnabled = Boolean(user.totpEnabled || user.twoFactorEnabled);

  const [setupData, setSetupData] = useState<TwoFactorSetupResponse | null>(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (visible) {
      setSetupData(null);
      setCode('');
      setPassword('');
    }
  }, [visible]);

  const handleStartSetup = async () => {
    if (busy) return;
    triggerLightHaptic();
    setBusy(true);
    try {
      const data = await authApi.setup2FA();
      setSetupData(data);
    } catch (err) {
      showToast(
        extractApiError(err, tr('Unable to start 2FA setup.', '2FA सेटअप शुरू नहीं हो सका।')),
        'err'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyEnable = async () => {
    if (busy || code.trim().length < 6) {
      showToast(
        tr('Enter the 6-digit authenticator code.', '6-अंकों का ऑथेंटिकेटर कोड दर्ज करें।'),
        'err'
      );
      return;
    }
    triggerLightHaptic();
    setBusy(true);
    try {
      const res = await authApi.verifyEnable2FA(code.trim());
      if (res.user) onUpdated(res.user);
      showToast(tr('Two-factor authentication enabled.', '2FA चालू कर दिया गया।'), 'ok');
      onClose();
    } catch (err) {
      showToast(
        extractApiError(err, tr('Invalid 6-digit code.', 'अमान्य 6-अंकों का कोड।')),
        'err'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    if (busy || !password) {
      showToast(
        tr('Enter your current password to disable 2FA.', '2FA बंद करने के लिए वर्तमान पासवर्ड दर्ज करें।'),
        'err'
      );
      return;
    }
    triggerLightHaptic();
    setBusy(true);
    try {
      const res = await authApi.disable2FA(password);
      if (res.user) onUpdated(res.user);
      showToast(tr('Two-factor authentication disabled.', '2FA बंद कर दिया गया।'), 'ok');
      onClose();
    } catch (err) {
      showToast(
        extractApiError(err, tr('Could not disable 2FA.', '2FA बंद नहीं हो सका।')),
        'err'
      );
    } finally {
      setBusy(false);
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
                {tr('Two-Factor Authentication', 'टू-फ़ैक्टर ऑथेंटिकेशन (2FA)')}
              </Text>
              <Text style={styles.subtitle}>
                {isEnabled
                  ? tr('TOTP authenticator is enabled.', 'TOTP ऑथेंटिकेटर चालू है।')
                  : tr('TOTP authenticator is currently off.', 'TOTP ऑथेंटिकेटर अभी बंद है।')}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={18} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ gap: 12 }}>
            <View style={styles.noticeBox}>
              <Text style={styles.noticeText}>
                {tr(
                  'Note: TOTP 2FA is currently enforced during Admin Portal sign-in. Standard app login enforcement is not yet active on the backend.',
                  'नोट: TOTP 2FA अभी एडमिन पोर्टल साइन-इन पर लागू है। सामान्य ऐप लॉगिन पर यह अभी सक्रिय नहीं है।'
                )}
              </Text>
            </View>

            {isEnabled ? (
              <>
                <Text style={styles.bodyText}>
                  {tr(
                    'Enter your current password to turn off TOTP two-factor authentication.',
                    '2FA बंद करने के लिए अपना वर्तमान पासवर्ड दर्ज करें।'
                  )}
                </Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder={tr('Current password', 'वर्तमान पासवर्ड')}
                  placeholderTextColor={colors.muted}
                  secureTextEntry
                  style={styles.input}
                />
                <Pressable
                  disabled={busy}
                  onPress={() => void handleDisable()}
                  style={[styles.dangerBtn, busy && { opacity: 0.65 }]}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color={colors.dangerText} />
                  ) : (
                    <Text style={styles.dangerBtnText}>
                      {tr('Disable 2FA', '2FA बंद करें')}
                    </Text>
                  )}
                </Pressable>
              </>
            ) : setupData ? (
              <>
                {setupData.qrDataUrl ? (
                  <View style={styles.qrWrap}>
                    <Image
                      source={{ uri: setupData.qrDataUrl }}
                      style={styles.qrImage}
                      resizeMode="contain"
                    />
                  </View>
                ) : null}
                <View style={styles.secretBox}>
                  <Text style={styles.secretLabel}>
                    {tr('Manual setup key (long-press to copy)', 'मैनुअल सेटअप कुंजी')}
                  </Text>
                  <Text selectable style={styles.secretCode}>
                    {setupData.manualSecret}
                  </Text>
                </View>
                <TextInput
                  value={code}
                  onChangeText={(t) => setCode(t.replace(/[^0-9]/g, '').slice(0, 6))}
                  placeholder={tr('6-digit code from app', 'ऐप से 6-अंकों का कोड')}
                  placeholderTextColor={colors.muted}
                  keyboardType="number-pad"
                  maxLength={6}
                  style={styles.input}
                />
                <Pressable
                  disabled={busy}
                  onPress={() => void handleVerifyEnable()}
                  style={[styles.primaryBtn, busy && { opacity: 0.65 }]}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <>
                      <ShieldCheck size={16} color={colors.white} />
                      <Text style={styles.primaryBtnText}>
                        {tr('Verify & Enable 2FA', 'सत्यापित करें और चालू करें')}
                      </Text>
                    </>
                  )}
                </Pressable>
              </>
            ) : (
              <Pressable
                disabled={busy}
                onPress={() => void handleStartSetup()}
                style={[styles.primaryBtn, busy && { opacity: 0.65 }]}
              >
                {busy ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <>
                    <ShieldCheck size={16} color={colors.white} />
                    <Text style={styles.primaryBtnText}>
                      {tr('Set Up Authenticator App', 'ऑथेंटिकेटर ऐप सेट करें')}
                    </Text>
                  </>
                )}
              </Pressable>
            )}
          </ScrollView>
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
      maxHeight: '88%',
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
    noticeBox: {
      padding: 11,
      borderRadius: 12,
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
    },
    noticeText: { fontSize: 12, color: colors.textBody, lineHeight: 17 },
    bodyText: { fontSize: 13, color: colors.textBody, lineHeight: 18 },
    qrWrap: {
      alignSelf: 'center',
      padding: 10,
      borderRadius: 14,
      backgroundColor: '#FFFFFF',
    },
    qrImage: { width: 176, height: 176 },
    secretBox: {
      padding: 11,
      borderRadius: 12,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 4,
    },
    secretLabel: { fontSize: 11.5, fontWeight: '600', color: colors.muted },
    secretCode: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: 1.2,
    },
    input: {
      height: 44,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.bg,
      paddingHorizontal: 12,
      color: colors.text,
      fontSize: 14,
    },
    primaryBtn: {
      height: 46,
      borderRadius: 13,
      backgroundColor: colors.brand,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
    },
    primaryBtnText: { fontSize: 14, fontWeight: '800', color: colors.white },
    dangerBtn: {
      height: 46,
      borderRadius: 13,
      backgroundColor: colors.dangerBg,
      borderWidth: 1,
      borderColor: colors.dangerBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dangerBtnText: { fontSize: 14, fontWeight: '800', color: colors.dangerText },
  });

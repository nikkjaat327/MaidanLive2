import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  type AppStateStatus,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Lock, ShieldCheck } from 'lucide-react-native';
import { useTheme, type ThemePalette } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  checkBiometricAvailability,
  isBiometricLockEnabled,
  promptBiometricAuth,
} from '../../utils/biometricLock';
import { triggerLightHaptic } from '../../utils/haptics';

const RELOCK_AFTER_BG_MS = 10_000;

export function BiometricLockGate() {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [locked, setLocked] = useState(false);
  const [label, setLabel] = useState('Biometric Lock');
  const [checking, setChecking] = useState(false);
  const backgroundedAtRef = useRef<number | null>(null);
  const promptingRef = useRef(false);

  const attemptUnlock = useCallback(async () => {
    if (promptingRef.current || Platform.OS === 'web') return;
    promptingRef.current = true;
    setChecking(true);
    try {
      const ok = await promptBiometricAuth(
        tr('Unlock MaidanLive', 'MaidanLive अनलॉक करें')
      );
      if (ok) {
        setLocked(false);
      }
    } finally {
      promptingRef.current = false;
      setChecking(false);
    }
  }, [tr]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let mounted = true;

    void (async () => {
      const [enabled, avail] = await Promise.all([
        isBiometricLockEnabled(),
        checkBiometricAvailability(),
      ]);
      if (!mounted) return;
      if (avail?.label) setLabel(avail.label);
      if (enabled && avail?.available) {
        setLocked(true);
        void attemptUnlock();
      }
    })();

    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (next === 'background' || next === 'inactive') {
        if (backgroundedAtRef.current === null) {
          backgroundedAtRef.current = Date.now();
        }
        return;
      }
      if (next === 'active') {
        const bgAt = backgroundedAtRef.current;
        backgroundedAtRef.current = null;
        if (bgAt && Date.now() - bgAt >= RELOCK_AFTER_BG_MS) {
          void (async () => {
            const [enabled, avail] = await Promise.all([
              isBiometricLockEnabled(),
              checkBiometricAvailability(),
            ]);
            if (!mounted) return;
            if (avail?.label) setLabel(avail.label);
            if (enabled && avail?.available) {
              setLocked(true);
              void attemptUnlock();
            }
          })();
        }
      }
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, [attemptUnlock]);

  if (!locked) return null;

  return (
    <View style={styles.overlay} pointerEvents="auto">
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Lock size={28} color={colors.brand} />
        </View>
        <Text style={styles.title}>{tr('MaidanLive is locked', 'MaidanLive लॉक है')}</Text>
        <Text style={styles.sub}>
          {tr(
            `Use ${label} or your device passcode to continue.`,
            `आगे बढ़ने के लिए ${label} या डिवाइस पासकोड का उपयोग करें।`
          )}
        </Text>
        <Pressable
          onPress={() => {
            triggerLightHaptic();
            void attemptUnlock();
          }}
          disabled={checking}
          style={({ pressed }) => [
            styles.btn,
            (pressed || checking) && { opacity: 0.8 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Unlock MaidanLive"
        >
          <ShieldCheck size={18} color={colors.white} />
          <Text style={styles.btnText}>
            {checking
              ? tr('Verifying…', 'सत्यापित हो रहा है…')
              : tr('Unlock', 'अनलॉक करें')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFillObject,
      zIndex: 9999,
      elevation: 9999,
      backgroundColor: colors.bg,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    card: {
      width: '100%',
      maxWidth: 340,
      backgroundColor: colors.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 26,
      alignItems: 'center',
      gap: 12,
    },
    iconCircle: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.brandSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    title: {
      color: colors.text,
      fontSize: 20,
      fontWeight: '800',
      textAlign: 'center',
    },
    sub: {
      color: colors.muted,
      fontSize: 13.5,
      lineHeight: 20,
      textAlign: 'center',
    },
    btn: {
      marginTop: 8,
      width: '100%',
      height: 48,
      borderRadius: 14,
      backgroundColor: colors.brand,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    btnText: {
      color: colors.white,
      fontSize: 15,
      fontWeight: '800',
    },
  });

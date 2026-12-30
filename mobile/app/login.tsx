import { useEffect, useRef, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Stack, router } from 'expo-router';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  Radio,
  ShieldCheck,
  User,
} from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { authApi } from '../src/services/authApi';
import { extractApiError } from '../src/api/client';
import { COLORS } from '../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../src/theme/themedPalette';

type Mode = 'login' | 'forgot' | 'reset';

const INTRO_DELAY_MS = 450;
const TRANSITION_DURATION_MS = 1450;
const AUTH_HERO_IMAGE = require('../assets/auth-athletes.jpg');

export default function CustomerLoginScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const { login, user } = useAuth();
  const { height: windowHeight } = useWindowDimensions();

  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [requires2FA, setRequires2FA] = useState(false);
  const [totpCode, setTotpCode] = useState('');

  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const didNavigateRef = useRef(false);

  // AuthHeroShell GPU-composited choreography matching web 1:1
  const sheetTranslateY = useRef(new Animated.Value(windowHeight || 800)).current;
  const heroScale = useRef(new Animated.Value(1.03)).current;
  const heroTranslateY = useRef(new Animated.Value(0)).current;
  const curtainOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const startH = Math.max(640, windowHeight || 800);
    sheetTranslateY.setValue(startH);
    heroScale.setValue(1.03);
    heroTranslateY.setValue(0);
    curtainOpacity.setValue(0);

    const timer = setTimeout(() => {
      const easing = Easing.bezier(0.32, 0.72, 0.18, 1);
      Animated.parallel([
        Animated.timing(sheetTranslateY, {
          toValue: 0,
          duration: TRANSITION_DURATION_MS,
          easing,
          useNativeDriver: true,
        }),
        Animated.timing(heroScale, {
          toValue: 1,
          duration: TRANSITION_DURATION_MS,
          easing,
          useNativeDriver: true,
        }),
        Animated.timing(heroTranslateY, {
          toValue: -44,
          duration: TRANSITION_DURATION_MS,
          easing,
          useNativeDriver: true,
        }),
        Animated.timing(curtainOpacity, {
          toValue: 1,
          duration: Math.round(TRANSITION_DURATION_MS * 0.65),
          easing,
          useNativeDriver: true,
        }),
      ]).start();
    }, INTRO_DELAY_MS);

    return () => clearTimeout(timer);
  }, [sheetTranslateY, heroScale, heroTranslateY, curtainOpacity, windowHeight]);

  useEffect(() => {
    if (user && !didNavigateRef.current) {
      didNavigateRef.current = true;
      router.replace('/(tabs)/profile');
    }
  }, [user]);

  if (user) {
    return null;
  }

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError(tr('Enter your username, email, or mobile number and password.', 'अपना यूज़रनेम, ईमेल या मोबाइल नंबर और पासवर्ड दर्ज करें।'));
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await login(email, password, requires2FA ? totpCode : undefined);
      if (res.requires2FA) {
        setRequires2FA(true);
        setNotice(res.message || tr('Enter your 6-digit authenticator code.', 'अपना 6-अंकों का ऑथेंटिकेटर कोड दर्ज करें।'));
        return;
      }
      if (!didNavigateRef.current) {
        didNavigateRef.current = true;
        router.replace('/(tabs)');
      }
    } catch (err) {
      setError(extractApiError(err, tr('Unable to sign in.', 'साइन इन नहीं हो सका।')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async () => {
    if (!email.trim()) {
      setError(tr('Enter the email address for your account.', 'अपने अकाउंट का ईमेल पता दर्ज करें।'));
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await authApi.forgotPassword(email);
      if (res.resetToken) setResetToken(res.resetToken);
      setNotice(res.message || tr('Reset instructions sent.', 'रीसेट निर्देश भेजे गए।'));
      setMode('reset');
    } catch (err) {
      setError(extractApiError(err, tr('Unable to request password reset.', 'पासवर्ड रीसेट का अनुरोध नहीं हो सका।')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    if (!resetToken.trim() || newPassword.length < 6) {
      setError(tr('Enter your reset token and a new password (min 6 characters).', 'रीसेट टोकन और नया पासवर्ड (कम से कम 6 अक्षर) दर्ज करें।'));
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await authApi.resetPassword({
        token: resetToken.trim(),
        newPassword,
      });
      setNotice(res.message || tr('Password reset complete. You can now sign in.', 'पासवर्ड रीसेट पूरा हुआ। अब आप साइन इन कर सकते हैं।'));
      setPassword('');
      setMode('login');
    } catch (err) {
      setError(extractApiError(err, tr('Password reset failed.', 'पासवर्ड रीसेट विफल रहा।')));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Full-bleed Athlete Hero Stage */}
      <View style={styles.heroStage} pointerEvents="none">
        <Animated.View
          style={[
            styles.heroImageWrap,
            {
              transform: [{ translateY: heroTranslateY }, { scale: heroScale }],
            },
          ]}
        >
          <Image
            source={AUTH_HERO_IMAGE}
            style={styles.heroImage}
            resizeMode="cover"
          />
        </Animated.View>
        {/* Top subtle vignette */}
        <View style={styles.heroTopScrim} />
        {/* Bottom fade curtain */}
        <Animated.View
          style={[styles.heroBottomCurtain, { opacity: curtainOpacity }]}
        />
      </View>

      {/* Top Back Bar */}
      <SafeAreaView edges={['top']} style={styles.topBarSafe}>
        <Pressable
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)');
          }}
          style={styles.backBtn}
          hitSlop={8}
          accessibilityLabel="Back"
        >
          <ChevronLeft size={20} color={COLORS.white} />
        </Pressable>
      </SafeAreaView>

      {/* Scrollable rising curved sheet */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.sheetOuter,
              { transform: [{ translateY: sheetTranslateY }] },
            ]}
          >
            {/* Seamless peaked convex SVG arch top crest (exact web path) */}
            <Svg
              width="100%"
              height={30}
              viewBox="0 0 400 32"
              preserveAspectRatio="none"
              style={styles.archSvg}
            >
              <Path
                d="M0,32 Q0,18 22,15 Q150,1 200,1 Q250,1 378,15 Q400,18 400,32 Z"
                fill={COLORS.surface}
              />
            </Svg>

            <View style={styles.card}>
              {/* Centered brand + heading */}
              <View style={styles.brandBlock}>
                <View style={styles.brandPill}>
                  <View style={styles.brandIconCircle}>
                    <Radio size={14} color={COLORS.white} />
                  </View>
                  <Text style={styles.brandLogo}>
                    Maidan<Text style={styles.brandAccent}>Live</Text>
                  </Text>
                </View>

                <Text style={styles.heading}>
                  {mode === 'login'
                    ? tr('Sign In to MaidanLive', 'MaidanLive में साइन इन करें')
                    : mode === 'forgot'
                      ? tr('Forgot Password', 'पासवर्ड भूल गए')
                      : tr('Reset Your Password', 'अपना पासवर्ड रीसेट करें')}
                </Text>
                <Text style={styles.subtitle}>
                  {mode === 'login'
                    ? tr(
                        'Access your profile, live streams, highlights, replays, team registrations, and tournament requests.',
                        'अपनी प्रोफ़ाइल, लाइव स्ट्रीम, हाइलाइट्स, रिप्ले, टीम रजिस्ट्रेशन और टूर्नामेंट अनुरोध देखें।'
                      )
                    : tr(
                        'Recover access to your MaidanLive account securely.',
                        'अपने MaidanLive अकाउंट तक सुरक्षित रूप से पहुँच प्राप्त करें।'
                      )}
                </Text>
              </View>

              {error ? (
                <View style={styles.errorBanner}>
                  <AlertCircle size={16} color={COLORS.dangerText} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {notice ? (
                <View style={styles.noticeBanner}>
                  <CheckCircle2 size={16} color={COLORS.emeraldLightText} />
                  <Text style={styles.noticeText}>{notice}</Text>
                </View>
              ) : null}

              {mode === 'login' ? (
                <View style={styles.form}>
                  <View style={styles.field}>
                    <View style={styles.labelRow}>
                      <User size={15} color={COLORS.textSecondary} />
                      <Text style={styles.label}>
                        {tr('Username, Email, or Mobile Number', 'यूज़रनेम, ईमेल या मोबाइल नंबर')}
                      </Text>
                    </View>
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder={tr('Enter username, email, or mobile number', 'यूज़रनेम, ईमेल या मोबाइल नंबर दर्ज करें')}
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                    />
                  </View>

                  <View style={styles.field}>
                    <View style={styles.labelBetween}>
                      <View style={styles.labelRow}>
                        <Lock size={15} color={COLORS.textSecondary} />
                        <Text style={styles.label}>{tr('Password', 'पासवर्ड')}</Text>
                      </View>
                      <Pressable
                        onPress={() => {
                          setError(null);
                          setNotice(null);
                          setMode('forgot');
                        }}
                        hitSlop={6}
                      >
                        <Text style={styles.forgotText}>{tr('Forgot password?', 'पासवर्ड भूल गए?')}</Text>
                      </Pressable>
                    </View>
                    <View style={styles.passwordWrap}>
                      <TextInput
                        value={password}
                        onChangeText={setPassword}
                        placeholder={tr('Enter your password', 'अपना पासवर्ड दर्ज करें')}
                        placeholderTextColor={COLORS.textMuted}
                        style={[styles.input, styles.passwordInput]}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                      />
                      <Pressable
                        onPress={() => setShowPassword((p) => !p)}
                        style={styles.eyeBtn}
                        hitSlop={8}
                        accessibilityLabel={
                          showPassword
                            ? tr('Hide password', 'पासवर्ड छुपाएं')
                            : tr('Show password', 'पासवर्ड दिखाएं')
                        }
                      >
                        {showPassword ? (
                          <Eye size={17} color={COLORS.textMuted} />
                        ) : (
                          <EyeOff size={17} color={COLORS.textMuted} />
                        )}
                      </Pressable>
                    </View>
                  </View>

                  {requires2FA ? (
                    <View style={styles.field}>
                      <View style={styles.labelRow}>
                        <ShieldCheck size={15} color={COLORS.brand} />
                        <Text style={styles.label}>
                          {tr('6-Digit Authenticator Code', '6-अंकों का ऑथेंटिकेटर कोड')}
                        </Text>
                      </View>
                      <TextInput
                        value={totpCode}
                        onChangeText={setTotpCode}
                        placeholder="000000"
                        placeholderTextColor={COLORS.textMuted}
                        style={styles.input}
                        keyboardType="number-pad"
                        maxLength={6}
                      />
                    </View>
                  ) : null}

                  <Pressable
                    onPress={() => void handleLogin()}
                    disabled={submitting}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      submitting && styles.btnDisabled,
                      pressed && !submitting && { opacity: 0.92 },
                    ]}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color={COLORS.white} />
                    ) : (
                      <>
                        <LogIn size={16} color={COLORS.white} />
                        <Text style={styles.primaryBtnText}>{tr('Sign In', 'साइन इन')}</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              ) : mode === 'forgot' ? (
                <View style={styles.form}>
                  <View style={styles.field}>
                    <View style={styles.labelRow}>
                      <Mail size={15} color={COLORS.textSecondary} />
                      <Text style={styles.label}>{tr('Account Email', 'अकाउंट ईमेल')}</Text>
                    </View>
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="you@example.com"
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                    />
                  </View>

                  <Pressable
                    onPress={() => void handleForgot()}
                    disabled={submitting}
                    style={[styles.primaryBtn, submitting && styles.btnDisabled]}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color={COLORS.white} />
                    ) : (
                      <Text style={styles.primaryBtnText}>{tr('Send Reset Token', 'रीसेट टोकन भेजें')}</Text>
                    )}
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setError(null);
                      setNotice(null);
                      setMode('login');
                    }}
                    style={styles.secondaryLink}
                  >
                    <Text style={styles.linkMuted}>{tr('Back to Sign In', 'साइन इन पर लौटें')}</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.form}>
                  <View style={styles.field}>
                    <View style={styles.labelRow}>
                      <KeyRound size={15} color={COLORS.textSecondary} />
                      <Text style={styles.label}>{tr('Reset Token', 'रीसेट टोकन')}</Text>
                    </View>
                    <TextInput
                      value={resetToken}
                      onChangeText={setResetToken}
                      placeholder={tr('Paste reset token', 'रीसेट टोकन पेस्ट करें')}
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>

                  <View style={styles.field}>
                    <View style={styles.labelRow}>
                      <Lock size={15} color={COLORS.textSecondary} />
                      <Text style={styles.label}>{tr('New Password', 'नया पासवर्ड')}</Text>
                    </View>
                    <TextInput
                      value={newPassword}
                      onChangeText={setNewPassword}
                      placeholder={tr('Minimum 6 characters', 'कम से कम 6 अक्षर')}
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                    />
                  </View>

                  <Pressable
                    onPress={() => void handleReset()}
                    disabled={submitting}
                    style={[styles.primaryBtn, submitting && styles.btnDisabled]}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color={COLORS.white} />
                    ) : (
                      <Text style={styles.primaryBtnText}>{tr('Update Password', 'पासवर्ड अपडेट करें')}</Text>
                    )}
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setError(null);
                      setNotice(null);
                      setMode('login');
                    }}
                    style={styles.secondaryLink}
                  >
                    <Text style={styles.linkMuted}>{tr('Back to Sign In', 'साइन इन पर लौटें')}</Text>
                  </Pressable>
                </View>
              )}

              {mode === 'login' ? (
                <View style={styles.footerRow}>
                  <Text style={styles.footerText}>{tr('New to MaidanLive?', 'MaidanLive पर नए हैं?')}</Text>
                  <Pressable onPress={() => router.replace('/register')} hitSlop={6}>
                    <Text style={styles.linkAccent}>{tr('Create Account', 'अकाउंट बनाएं')}</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.lightBg,
  },
  flex: {
    flex: 1,
  },
  heroStage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#040B1B',
    overflow: 'hidden',
  },
  heroImageWrap: {
    width: '100%',
    height: '100%',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroTopScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 96,
    backgroundColor: 'rgba(4, 11, 27, 0.4)',
  },
  heroBottomCurtain: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '38%',
    backgroundColor: COLORS.bg,
    opacity: 0.72,
  },
  topBarSafe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingHorizontal: 14,
    paddingTop: 6,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingTop: 210,
    paddingHorizontal: 14,
    paddingBottom: 38,
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  sheetOuter: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  archSvg: {
    marginBottom: -1,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: COLORS.border,
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 28,
    gap: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.14,
    shadowRadius: 28,
    elevation: 12,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 7,
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 2,
  },
  brandIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogo: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  brandAccent: {
    color: COLORS.brand,
  },
  heading: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 320,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerLightBg,
    borderWidth: 1,
    borderColor: COLORS.dangerLightBorder,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    color: COLORS.dangerText,
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.emeraldLightBg,
    borderWidth: 1,
    borderColor: COLORS.emerald,
    borderRadius: 12,
    padding: 12,
  },
  noticeText: {
    color: COLORS.emeraldLightText,
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  form: {
    gap: 14,
  },
  field: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  labelBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  forgotText: {
    color: COLORS.brand,
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 14,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  passwordWrap: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 44,
  },
  eyeBtn: {
    position: 'absolute',
    right: 6,
    top: 6,
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    marginTop: 4,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 5,
  },
  btnDisabled: {
    opacity: 0.65,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryLink: {
    alignSelf: 'center',
    paddingVertical: 6,
  },
  linkMuted: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  footerText: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  linkAccent: {
    color: COLORS.brand,
    fontSize: 13,
    fontWeight: '800',
  },
});

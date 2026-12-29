import { useEffect, useRef, useState } from 'react';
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
import { authApi } from '../src/services/authApi';
import { extractApiError } from '../src/api/client';
import { COLORS } from '../src/theme/colors';

type Mode = 'login' | 'forgot' | 'reset';

const INTRO_DELAY_MS = 450;
const TRANSITION_DURATION_MS = 1450;
const AUTH_HERO_IMAGE = require('../assets/auth-athletes.jpg');

export default function CustomerLoginScreen() {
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
      setError('Enter your username, email, or mobile number and password.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await login(email, password, requires2FA ? totpCode : undefined);
      if (res.requires2FA) {
        setRequires2FA(true);
        setNotice(res.message || 'Enter your 6-digit authenticator code.');
        return;
      }
      if (!didNavigateRef.current) {
        didNavigateRef.current = true;
        router.replace('/(tabs)');
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async () => {
    if (!email.trim()) {
      setError('Enter the email address for your account.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await authApi.forgotPassword(email);
      if (res.resetToken) setResetToken(res.resetToken);
      setNotice(res.message || 'Reset instructions sent.');
      setMode('reset');
    } catch (err) {
      setError(extractApiError(err, 'Unable to request password reset.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    if (!resetToken.trim() || newPassword.length < 6) {
      setError('Enter your reset token and a new password (min 6 characters).');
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
      setNotice(res.message || 'Password reset complete. You can now sign in.');
      setPassword('');
      setMode('login');
    } catch (err) {
      setError(extractApiError(err, 'Password reset failed.'));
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
                fill={COLORS.white}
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
                    ? 'Sign In to MaidanLive'
                    : mode === 'forgot'
                      ? 'Forgot Password'
                      : 'Reset Your Password'}
                </Text>
                <Text style={styles.subtitle}>
                  {mode === 'login'
                    ? 'Access your profile, live streams, highlights, replays, team registrations, and tournament requests.'
                    : 'Recover access to your MaidanLive account securely.'}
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
                      <User size={15} color="#475569" />
                      <Text style={styles.label}>
                        Username, Email, or Mobile Number
                      </Text>
                    </View>
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="Enter username, email, or mobile number"
                      placeholderTextColor="#94A3B8"
                      style={styles.input}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                    />
                  </View>

                  <View style={styles.field}>
                    <View style={styles.labelBetween}>
                      <View style={styles.labelRow}>
                        <Lock size={15} color="#475569" />
                        <Text style={styles.label}>Password</Text>
                      </View>
                      <Pressable
                        onPress={() => {
                          setError(null);
                          setNotice(null);
                          setMode('forgot');
                        }}
                        hitSlop={6}
                      >
                        <Text style={styles.forgotText}>Forgot password?</Text>
                      </Pressable>
                    </View>
                    <View style={styles.passwordWrap}>
                      <TextInput
                        value={password}
                        onChangeText={setPassword}
                        placeholder="Enter your password"
                        placeholderTextColor="#94A3B8"
                        style={[styles.input, styles.passwordInput]}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                      />
                      <Pressable
                        onPress={() => setShowPassword((p) => !p)}
                        style={styles.eyeBtn}
                        hitSlop={8}
                        accessibilityLabel={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                      >
                        {showPassword ? (
                          <Eye size={17} color="#64748B" />
                        ) : (
                          <EyeOff size={17} color="#64748B" />
                        )}
                      </Pressable>
                    </View>
                  </View>

                  {requires2FA ? (
                    <View style={styles.field}>
                      <View style={styles.labelRow}>
                        <ShieldCheck size={15} color={COLORS.brand} />
                        <Text style={styles.label}>
                          6-Digit Authenticator Code
                        </Text>
                      </View>
                      <TextInput
                        value={totpCode}
                        onChangeText={setTotpCode}
                        placeholder="000000"
                        placeholderTextColor="#94A3B8"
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
                        <Text style={styles.primaryBtnText}>Sign In</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              ) : mode === 'forgot' ? (
                <View style={styles.form}>
                  <View style={styles.field}>
                    <View style={styles.labelRow}>
                      <Mail size={15} color="#475569" />
                      <Text style={styles.label}>Account Email</Text>
                    </View>
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="you@example.com"
                      placeholderTextColor="#94A3B8"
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
                      <Text style={styles.primaryBtnText}>Send Reset Token</Text>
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
                    <Text style={styles.linkMuted}>Back to Sign In</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.form}>
                  <View style={styles.field}>
                    <View style={styles.labelRow}>
                      <KeyRound size={15} color="#475569" />
                      <Text style={styles.label}>Reset Token</Text>
                    </View>
                    <TextInput
                      value={resetToken}
                      onChangeText={setResetToken}
                      placeholder="Paste reset token"
                      placeholderTextColor="#94A3B8"
                      style={styles.input}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>

                  <View style={styles.field}>
                    <View style={styles.labelRow}>
                      <Lock size={15} color="#475569" />
                      <Text style={styles.label}>New Password</Text>
                    </View>
                    <TextInput
                      value={newPassword}
                      onChangeText={setNewPassword}
                      placeholder="Minimum 6 characters"
                      placeholderTextColor="#94A3B8"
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
                      <Text style={styles.primaryBtnText}>Update Password</Text>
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
                    <Text style={styles.linkMuted}>Back to Sign In</Text>
                  </Pressable>
                </View>
              )}

              {mode === 'login' ? (
                <View style={styles.footerRow}>
                  <Text style={styles.footerText}>New to MaidanLive?</Text>
                  <Pressable onPress={() => router.push('/register')} hitSlop={6}>
                    <Text style={styles.linkAccent}>Create Account</Text>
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

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.lightBg,
  },
  flex: {
    flex: 1,
  },
  heroStage: {
    ...StyleSheet.absoluteFillObject,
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
    backgroundColor: 'rgba(244, 246, 250, 0.92)',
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
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: 'rgba(226, 232, 240, 0.85)',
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
    color: '#0F172A',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  brandAccent: {
    color: COLORS.brand,
  },
  heading: {
    color: '#0F172A',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: '#475569',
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
    borderColor: '#A7F3D0',
    borderRadius: 12,
    padding: 12,
  },
  noticeText: {
    color: '#047857',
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
    color: '#1E293B',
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
    borderColor: '#CBD5E1',
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    color: '#0F172A',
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
    color: '#475569',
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
    color: '#475569',
    fontSize: 13,
  },
  linkAccent: {
    color: COLORS.brand,
    fontSize: 13,
    fontWeight: '800',
  },
});

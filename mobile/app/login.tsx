import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, router } from 'expo-router';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';
import { authApi } from '../src/services/authApi';
import { extractApiError } from '../src/api/client';
import { COLORS } from '../src/theme/colors';

type Mode = 'login' | 'forgot' | 'reset';

export default function CustomerLoginScreen() {
  const { login, user } = useAuth();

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
      setError('Enter your email, username, or mobile number and password.');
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
    <>
      <Stack.Screen options={{ title: 'Sign In' }} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandBlock}>
            <Text style={styles.brandLogo}>
              Maidan<Text style={styles.brandAccent}>Live</Text>
            </Text>
            <Text style={styles.heading}>
              {mode === 'login'
                ? 'Sign in to your account'
                : mode === 'forgot'
                ? 'Forgot password'
                : 'Reset password'}
            </Text>
            <Text style={styles.subtitle}>
              {mode === 'login'
                ? 'Access live streams, reels interactions, player profile, and teams.'
                : mode === 'forgot'
                ? 'Enter your email to receive a password reset token.'
                : 'Enter the reset token and choose a new password.'}
            </Text>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <AlertCircle size={16} color={COLORS.live} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {notice ? (
            <View style={styles.noticeBanner}>
              <CheckCircle2 size={16} color={COLORS.emerald} />
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            {mode === 'login' ? (
              <>
                <View style={styles.field}>
                  <Text style={styles.label}>Email, Username, or Mobile</Text>
                  <View style={styles.inputRow}>
                    <Mail size={16} color={COLORS.textMuted} />
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="you@example.com or @username"
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                    />
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Password</Text>
                  <View style={styles.inputRow}>
                    <Lock size={16} color={COLORS.textMuted} />
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      placeholder="Enter your password"
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                    />
                    <Pressable onPress={() => setShowPassword((p) => !p)} hitSlop={8}>
                      {showPassword ? (
                        <EyeOff size={17} color={COLORS.textSecondary} />
                      ) : (
                        <Eye size={17} color={COLORS.textSecondary} />
                      )}
                    </Pressable>
                  </View>
                </View>

                {requires2FA ? (
                  <View style={styles.field}>
                    <Text style={styles.label}>6-Digit Authenticator Code</Text>
                    <View style={styles.inputRow}>
                      <ShieldCheck size={16} color={COLORS.brand} />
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
                  </View>
                ) : null}

                <Pressable
                  onPress={() => {
                    setError(null);
                    setNotice(null);
                    setMode('forgot');
                  }}
                  style={styles.forgotLink}
                >
                  <Text style={styles.linkText}>Forgot password?</Text>
                </Pressable>

                <Pressable
                  onPress={() => void handleLogin()}
                  disabled={submitting}
                  style={[styles.primaryBtn, submitting && styles.btnDisabled]}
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
              </>
            ) : mode === 'forgot' ? (
              <>
                <View style={styles.field}>
                  <Text style={styles.label}>Account Email</Text>
                  <View style={styles.inputRow}>
                    <Mail size={16} color={COLORS.textMuted} />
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
              </>
            ) : (
              <>
                <View style={styles.field}>
                  <Text style={styles.label}>Reset Token</Text>
                  <View style={styles.inputRow}>
                    <KeyRound size={16} color={COLORS.textMuted} />
                    <TextInput
                      value={resetToken}
                      onChangeText={setResetToken}
                      placeholder="Paste reset token"
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>New Password</Text>
                  <View style={styles.inputRow}>
                    <Lock size={16} color={COLORS.textMuted} />
                    <TextInput
                      value={newPassword}
                      onChangeText={setNewPassword}
                      placeholder="Minimum 6 characters"
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                    />
                  </View>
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
              </>
            )}
          </View>

          {mode === 'login' ? (
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>New to MaidanLive?</Text>
              <Pressable onPress={() => router.push('/register')}>
                <Text style={styles.linkText}>Create Account</Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: 20,
    paddingTop: 28,
    paddingBottom: 40,
    gap: 18,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 6,
  },
  brandLogo: {
    color: COLORS.textPrimary,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  brandAccent: {
    color: COLORS.brand,
  },
  heading: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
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
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    color: '#FECACA',
    fontSize: 13,
    flex: 1,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
    borderRadius: 12,
    padding: 12,
  },
  noticeText: {
    color: '#A7F3D0',
    fontSize: 13,
    flex: 1,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 18,
    padding: 18,
    gap: 14,
  },
  field: {
    gap: 6,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  input: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 14,
    paddingVertical: 0,
  },
  forgotLink: {
    alignSelf: 'flex-end',
  },
  linkText: {
    color: COLORS.brand,
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryLink: {
    alignSelf: 'center',
    paddingVertical: 4,
  },
  linkMuted: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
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
  },
  btnDisabled: {
    opacity: 0.6,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
});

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
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';
import {
  authApi,
  CustomerUser,
  PendingRegistrationState,
} from '../src/services/authApi';
import { extractApiError } from '../src/api/client';
import { COLORS } from '../src/theme/colors';

const SPORTS = ['Cricket', 'Kabaddi', 'Football', 'Volleyball', 'Other'] as const;

export default function CustomerRegisterScreen() {
  const { user, setUser } = useAuth();

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<{
    checking?: boolean;
    available?: boolean;
    message?: string;
  }>({});
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [favoriteSport, setFavoriteSport] = useState<string>('Cricket');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [verificationToken, setVerificationToken] = useState('');
  const [pending, setPending] = useState<PendingRegistrationState | null>(null);
  const [emailOtp, setEmailOtp] = useState('');
  const [mobileOtp, setMobileOtp] = useState('');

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

  useEffect(() => {
    const clean = username.trim();
    if (clean.length < 3) {
      setUsernameStatus({});
      return;
    }
    const timer = setTimeout(() => {
      setUsernameStatus({ checking: true });
      authApi
        .checkUsernameAvailability(clean)
        .then((res) =>
          setUsernameStatus({
            checking: false,
            available: res.valid && res.available,
            message: res.message,
          })
        )
        .catch(() => setUsernameStatus({}));
    }, 450);
    return () => clearTimeout(timer);
  }, [username]);

  if (user) return null;

  const completeUserSession = (nextUser?: CustomerUser) => {
    didNavigateRef.current = true;
    if (nextUser) {
      setUser(
        nextUser.id ? nextUser : { ...nextUser, id: String(nextUser._id || '') }
      );
    }
    router.replace('/(tabs)');
  };

  const handleRegister = async () => {
    if (!name.trim() || username.trim().length < 3 || !email.trim() || password.length < 6) {
      setError('Fill in name, username (min 3 chars), email, and password (min 6 chars).');
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await authApi.register({
        name: name.trim(),
        username: username.trim().toLowerCase(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
        countryCode: phone.trim() ? '+91' : undefined,
        city: city.trim() || undefined,
        favoriteSport,
      });

      if (res.requiresVerification && res.verificationToken && res.pending) {
        setVerificationToken(res.verificationToken);
        setPending(res.pending);
        setNotice(res.message || 'Verification codes sent.');
        return;
      }

      if (res.token && res.user) {
        completeUserSession(res.user);
        return;
      }

      setNotice(res.message || 'Account created. Please sign in.');
      router.replace('/login');
    } catch (err) {
      setError(extractApiError(err, 'Unable to create account.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!verificationToken || emailOtp.trim().length < 4) {
      setError('Enter the email OTP code.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await authApi.verifyEmailOtp(verificationToken, emailOtp);
      setPending(res.pending);
      setNotice(res.message || 'Email verified.');
      if (res.completed && res.user) {
        completeUserSession(res.user);
      }
    } catch (err) {
      setError(extractApiError(err, 'Invalid email OTP code.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyMobile = async () => {
    if (!verificationToken || mobileOtp.trim().length < 4) {
      setError('Enter the mobile OTP code.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await authApi.verifyMobileOtp(verificationToken, mobileOtp);
      setPending(res.pending);
      setNotice(res.message || 'Mobile verified.');
      if (res.completed && res.user) {
        completeUserSession(res.user);
      }
    } catch (err) {
      setError(extractApiError(err, 'Invalid mobile OTP code.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async (channel: 'email' | 'mobile') => {
    if (!verificationToken) return;
    setError(null);
    try {
      const res =
        channel === 'email'
          ? await authApi.resendEmailOtp(verificationToken)
          : await authApi.resendMobileOtp(verificationToken);
      setPending(res.pending);
      setNotice(res.message || 'OTP resent.');
    } catch (err) {
      setError(extractApiError(err, 'Could not resend OTP right now.'));
    }
  };

  const handleCancelPending = async () => {
    if (verificationToken) {
      await authApi.cancelPendingRegistration(verificationToken);
    }
    setVerificationToken('');
    setPending(null);
    setEmailOtp('');
    setMobileOtp('');
    setNotice(null);
    setError(null);
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Create Account' }} />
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
              {pending ? 'Verify your account' : 'Create your account'}
            </Text>
            <Text style={styles.subtitle}>
              {pending
                ? 'Enter the verification code(s) sent to complete signup.'
                : 'Follow local matches, upload reels, and build your sports profile.'}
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

          {pending ? (
            <View style={styles.card}>
              {pending.requireEmailOtp ? (
                <View style={styles.otpBlock}>
                  <View style={styles.otpHeader}>
                    <Text style={styles.label}>
                      Email OTP {pending.maskedEmail ? `(${pending.maskedEmail})` : ''}
                    </Text>
                    {pending.emailVerified ? (
                      <Text style={styles.verifiedTag}>VERIFIED</Text>
                    ) : null}
                  </View>
                  {!pending.emailVerified ? (
                    <>
                      <View style={styles.inputRow}>
                        <ShieldCheck size={16} color={COLORS.brand} />
                        <TextInput
                          value={emailOtp}
                          onChangeText={setEmailOtp}
                          placeholder="Enter email OTP"
                          placeholderTextColor={COLORS.textMuted}
                          style={styles.input}
                          keyboardType="number-pad"
                          maxLength={8}
                        />
                      </View>
                      <View style={styles.otpActions}>
                        <Pressable
                          onPress={() => void handleVerifyEmail()}
                          disabled={submitting}
                          style={styles.otpVerifyBtn}
                        >
                          <Text style={styles.primaryBtnText}>Verify Email</Text>
                        </Pressable>
                        <Pressable onPress={() => void handleResend('email')}>
                          <Text style={styles.linkText}>Resend</Text>
                        </Pressable>
                      </View>
                    </>
                  ) : null}
                </View>
              ) : null}

              {pending.requireMobileOtp ? (
                <View style={styles.otpBlock}>
                  <View style={styles.otpHeader}>
                    <Text style={styles.label}>
                      Mobile OTP {pending.maskedPhone ? `(${pending.maskedPhone})` : ''}
                    </Text>
                    {pending.phoneVerified ? (
                      <Text style={styles.verifiedTag}>VERIFIED</Text>
                    ) : null}
                  </View>
                  {!pending.phoneVerified ? (
                    <>
                      <View style={styles.inputRow}>
                        <ShieldCheck size={16} color={COLORS.brand} />
                        <TextInput
                          value={mobileOtp}
                          onChangeText={setMobileOtp}
                          placeholder="Enter mobile OTP"
                          placeholderTextColor={COLORS.textMuted}
                          style={styles.input}
                          keyboardType="number-pad"
                          maxLength={8}
                        />
                      </View>
                      <View style={styles.otpActions}>
                        <Pressable
                          onPress={() => void handleVerifyMobile()}
                          disabled={submitting}
                          style={styles.otpVerifyBtn}
                        >
                          <Text style={styles.primaryBtnText}>Verify Mobile</Text>
                        </Pressable>
                        <Pressable onPress={() => void handleResend('mobile')}>
                          <Text style={styles.linkText}>Resend</Text>
                        </Pressable>
                      </View>
                    </>
                  ) : null}
                </View>
              ) : null}

              <Pressable
                onPress={() => void handleCancelPending()}
                style={styles.secondaryLink}
              >
                <Text style={styles.linkMuted}>Cancel & Edit Details</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.card}>
              <View style={styles.field}>
                <Text style={styles.label}>Full Name *</Text>
                <View style={styles.inputRow}>
                  <User size={16} color={COLORS.textMuted} />
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Your name"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Username *</Text>
                <View style={styles.inputRow}>
                  <AtSign size={16} color={COLORS.textMuted} />
                  <TextInput
                    value={username}
                    onChangeText={setUsername}
                    placeholder="player_handle"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
                {usernameStatus.checking ? (
                  <Text style={styles.helperMuted}>Checking username...</Text>
                ) : usernameStatus.message ? (
                  <Text
                    style={[
                      styles.helperMuted,
                      {
                        color: usernameStatus.available ? COLORS.emerald : COLORS.live,
                      },
                    ]}
                  >
                    {usernameStatus.message}
                  </Text>
                ) : null}
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Email *</Text>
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

              <View style={styles.field}>
                <Text style={styles.label}>Mobile Number (optional)</Text>
                <View style={styles.inputRow}>
                  <Phone size={16} color={COLORS.textMuted} />
                  <Text style={styles.prefix}>+91</Text>
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="9876543210"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>City (optional)</Text>
                <View style={styles.inputRow}>
                  <MapPin size={16} color={COLORS.textMuted} />
                  <TextInput
                    value={city}
                    onChangeText={setCity}
                    placeholder="e.g. Jaipur, Rohtak, Pune"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Favorite Sport</Text>
                <View style={styles.sportsGrid}>
                  {SPORTS.map((sp) => {
                    const active = favoriteSport === sp;
                    return (
                      <Pressable
                        key={sp}
                        onPress={() => setFavoriteSport(sp)}
                        style={[styles.sportChip, active && styles.sportChipActive]}
                      >
                        <Text
                          style={[
                            styles.sportChipText,
                            active && styles.sportChipTextActive,
                          ]}
                        >
                          {sp}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Password *</Text>
                <View style={styles.inputRow}>
                  <Lock size={16} color={COLORS.textMuted} />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Minimum 6 characters"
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

              <Pressable
                onPress={() => void handleRegister()}
                disabled={submitting}
                style={[styles.primaryBtn, submitting && styles.btnDisabled]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <>
                    <UserPlus size={16} color={COLORS.white} />
                    <Text style={styles.primaryBtnText}>Create Account</Text>
                  </>
                )}
              </Pressable>
            </View>
          )}

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already have an account?</Text>
            <Pressable onPress={() => router.replace('/login')}>
              <Text style={styles.linkText}>Sign In</Text>
            </Pressable>
          </View>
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
    paddingTop: 22,
    paddingBottom: 42,
    gap: 16,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 5,
  },
  brandLogo: {
    color: COLORS.textPrimary,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  brandAccent: {
    color: COLORS.brand,
  },
  heading: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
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
    height: 46,
  },
  prefix: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 14,
    paddingVertical: 0,
  },
  helperMuted: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  sportsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sportChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sportChipActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  sportChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  sportChipTextActive: {
    color: COLORS.white,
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
    fontSize: 14,
    fontWeight: '800',
  },
  otpBlock: {
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  otpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  verifiedTag: {
    color: COLORS.emerald,
    fontSize: 10,
    fontWeight: '800',
  },
  otpActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  otpVerifyBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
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
  },
  footerText: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  linkText: {
    color: COLORS.brand,
    fontSize: 13,
    fontWeight: '700',
  },
});

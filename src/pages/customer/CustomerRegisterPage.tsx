import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  AlertCircle,
  ArrowLeft,
  AtSign,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import { authService } from '../../services/auth/authService.ts';
import {
  signInWithSocialPopup,
  type SocialAuthProvider,
} from '../../services/auth/socialAuthService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { BrandLogo } from '../../components/common/BrandLogo.tsx';
import { AuthHeroShell } from '../../components/auth/AuthHeroShell.tsx';
import { SocialAuthButtons } from '../../components/auth/SocialAuthButtons.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import {
  clearLastCustomerRoute,
  isSafeInternalReturnPath,
  resolvePostAuthPath,
} from '../../utils/authReturn.ts';
import type { PendingRegistrationState, RegistrationConfigData } from '../../types/index.ts';

const COUNTRY_CODE_OPTIONS = [
  { code: '+91', flag: '🇮🇳', label: '🇮🇳 +91' },
  { code: '+1', flag: '🇺🇸', label: '🇺🇸 +1' },
  { code: '+44', flag: '🇬🇧', label: '🇬🇧 +44' },
  { code: '+971', flag: '🇦🇪', label: '🇦🇪 +971' },
  { code: '+61', flag: '🇦🇺', label: '🇦🇺 +61' },
  { code: '+65', flag: '🇸🇬', label: '🇸🇬 +65' },
  { code: '+880', flag: '🇧🇩', label: '🇧🇩 +880' },
  { code: '+977', flag: '🇳🇵', label: '🇳🇵 +977' },
  { code: '+94', flag: '🇱🇰', label: '🇱🇰 +94' },
  { code: 'OTHER', flag: '🌍', label: 'Other' },
] as const;

function validateClientUsername(raw: string): { valid: boolean; normalized: string; message?: string } {
  let u = raw.trim().toLowerCase();
  if (u.startsWith('@')) u = u.slice(1);
  if (!u) return { valid: false, normalized: u, message: 'Username is required.' };
  if (u.length < 3 || u.length > 30) {
    return { valid: false, normalized: u, message: 'Username must be 3–30 characters.' };
  }
  if (!/^[a-z0-9._]+$/.test(u)) {
    return {
      valid: false,
      normalized: u,
      message: 'Use only letters, numbers, dots (.), and underscores (_). No spaces.',
    };
  }
  if (/^[._]|[._]$/.test(u)) {
    return {
      valid: false,
      normalized: u,
      message: 'Username cannot start or end with a dot or underscore.',
    };
  }
  if (/\.\.|__|._|_\./.test(u)) {
    return {
      valid: false,
      normalized: u,
      message: 'Username cannot contain consecutive dots or underscores.',
    };
  }
  return { valid: true, normalized: u };
}

function isExpiredStatusError(err: unknown): boolean {
  if (!axios.isAxiosError(err)) return false;
  const status = err.response?.status;
  return status === 404 || status === 410;
}

export function CustomerRegisterPage() {
  const { customerUser, registerCustomer, completeCustomerSession } = useAuth();
  const { theme, isDarkArena } = useCustomerTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const rawNext = searchParams.get('next');
  const nextPath = resolvePostAuthPath(rawNext, (location.state as { from?: unknown } | null)?.from);
  const loginLinkTo = isSafeInternalReturnPath(rawNext)
    ? `/login?next=${encodeURIComponent(rawNext)}`
    : '/login';

  const [config, setConfig] = useState<RegistrationConfigData | null>(null);
  const [initializing, setInitializing] = useState(true);

  // Registration form fields
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [favoriteSport, setFavoriteSport] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<SocialAuthProvider | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Username availability live state
  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'available' | 'taken' | 'invalid'
  >('idle');
  const [usernameFeedback, setUsernameFeedback] = useState<string>('');
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);
  const latestQueryRef = useRef<string>('');

  // Pending OTP verification state
  const [verificationToken, setVerificationToken] = useState<string | null>(null);
  const [pendingState, setPendingState] = useState<PendingRegistrationState | null>(null);

  const [emailOtp, setEmailOtp] = useState('');
  const [emailVerifying, setEmailVerifying] = useState(false);
  const [emailResending, setEmailResending] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);

  const [mobileOtp, setMobileOtp] = useState('');
  const [mobileVerifying, setMobileVerifying] = useState(false);
  const [mobileResending, setMobileResending] = useState(false);
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [mobileSuccess, setMobileSuccess] = useState<string | null>(null);

  const [emailCooldownEndsAt, setEmailCooldownEndsAt] = useState<number>(0);
  const [mobileCooldownEndsAt, setMobileCooldownEndsAt] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [cancelingPending, setCancelingPending] = useState(false);

  const applyPendingSnapshot = useCallback((nextPending: PendingRegistrationState) => {
    const currentMs = Date.now();
    setPendingState(nextPending);
    setNowMs(currentMs);
    setEmailCooldownEndsAt(
      nextPending.emailCooldownSeconds > 0
        ? currentMs + nextPending.emailCooldownSeconds * 1000
        : 0
    );
    setMobileCooldownEndsAt(
      nextPending.mobileCooldownSeconds > 0
        ? currentMs + nextPending.mobileCooldownSeconds * 1000
        : 0
    );
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const cfg = await authService.getRegistrationConfig();
        if (!active) return;
        setConfig(cfg);
        if (cfg.defaultCountryCode) {
          setCountryCode(cfg.defaultCountryCode);
        }

        const savedToken = authService.getPendingVerificationToken();
        if (savedToken && (cfg.emailOtpEnabled || cfg.mobileOtpEnabled)) {
          try {
            const statusRes = await authService.getPendingRegistrationStatus(savedToken);
            if (!active) return;
            setVerificationToken(savedToken);
            applyPendingSnapshot(statusRes.pending);
          } catch (resumeErr) {
            if (!active) return;
            authService.clearPendingVerificationToken();
            if (axios.isAxiosError(resumeErr) && resumeErr.response?.status === 410) {
              setError('Your previous verification session expired. Please submit your details again.');
            }
          }
        } else if (savedToken && !cfg.emailOtpEnabled && !cfg.mobileOtpEnabled) {
          authService.clearPendingVerificationToken();
        }
      } catch {
        // Fallback safely if config endpoint temporarily fails
      } finally {
        if (active) setInitializing(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [applyPendingSnapshot]);

  useEffect(() => {
    if (!verificationToken) return;
    const hasEmailTimer = emailCooldownEndsAt > Date.now();
    const hasMobileTimer = mobileCooldownEndsAt > Date.now();
    if (!hasEmailTimer && !hasMobileTimer) return;

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [verificationToken, emailCooldownEndsAt, mobileCooldownEndsAt]);

  useEffect(() => {
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameStatus('idle');
      setUsernameFeedback('');
      setUsernameSuggestions([]);
      return;
    }

    const clientCheck = validateClientUsername(trimmed);
    if (!clientCheck.valid) {
      setUsernameStatus('invalid');
      setUsernameFeedback(clientCheck.message || 'Invalid username format.');
      setUsernameSuggestions([]);
      return;
    }

    setUsernameStatus('checking');
    setUsernameFeedback('Checking availability...');
    setUsernameSuggestions([]);
    latestQueryRef.current = clientCheck.normalized;

    const timer = window.setTimeout(async () => {
      try {
        const res = await authService.checkUsernameAvailability(clientCheck.normalized);
        if (latestQueryRef.current !== clientCheck.normalized) return;
        if (!res.valid) {
          setUsernameStatus('invalid');
          setUsernameFeedback(res.message || 'Invalid username.');
          setUsernameSuggestions(res.suggestions || []);
        } else if (res.available) {
          setUsernameStatus('available');
          setUsernameFeedback(res.message || `@${res.normalized} is available.`);
          setUsernameSuggestions([]);
        } else {
          setUsernameStatus('taken');
          setUsernameFeedback(res.message || 'This username is already taken.');
          setUsernameSuggestions(res.suggestions || []);
        }
      } catch {
        if (latestQueryRef.current !== clientCheck.normalized) return;
        setUsernameStatus('idle');
        setUsernameFeedback('');
        setUsernameSuggestions([]);
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [username]);

  if (customerUser) {
    return <Navigate to={nextPath} replace />;
  }

  function finishAuth() {
    clearLastCustomerRoute();
    navigate(nextPath, { replace: true });
  }

  const emailOtpEnabled = Boolean(config?.emailOtpEnabled);
  const mobileOtpEnabled = Boolean(config?.mobileOtpEnabled);
  const anyOtpEnabled = emailOtpEnabled || mobileOtpEnabled;
  const providerMisconfigured = Boolean(anyOtpEnabled && config && !config.providersConfigured);

  const emailCooldownSeconds =
    emailCooldownEndsAt > nowMs ? Math.ceil((emailCooldownEndsAt - nowMs) / 1000) : 0;
  const mobileCooldownSeconds =
    mobileCooldownEndsAt > nowMs ? Math.ceil((mobileCooldownEndsAt - nowMs) / 1000) : 0;

  async function handleSocialAuth(provider: SocialAuthProvider) {
    try {
      setSocialLoading(provider);
      setError(null);
      setNotice(null);
      const popupRes = await signInWithSocialPopup(provider);
      if (popupRes.cancelled || !popupRes.idToken) {
        return;
      }
      const res = await authService.loginWithSocialFirebase({
        provider,
        idToken: popupRes.idToken,
        favoriteSport: favoriteSport || undefined,
        city: city.trim() || undefined,
      });
      completeCustomerSession({
        token: res.token,
        refreshToken: res.refreshToken,
        user: res.user,
      });
      finishAuth();
    } catch (err) {
      setError(
        extractApiError(
          err,
          `Unable to continue with ${provider === 'google' ? 'Google' : 'Apple'}.`
        )
      );
    } finally {
      setSocialLoading(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (providerMisconfigured) {
      setError(
        config?.configurationError ||
          'Verification service is temporarily unavailable. Please contact support.'
      );
      return;
    }

    const clientCheck = validateClientUsername(username);
    if (!clientCheck.valid) {
      setUsernameStatus('invalid');
      setUsernameFeedback(clientCheck.message || 'Please enter a valid username.');
      setError(clientCheck.message || 'Please enter a valid unique username.');
      return;
    }
    if (usernameStatus === 'taken' || usernameStatus === 'invalid') {
      setError(usernameFeedback || 'Please choose a valid, available username.');
      return;
    }

    const trimmedPhone = phone.trim();
    if (mobileOtpEnabled && !trimmedPhone) {
      setError('Mobile number is required for SMS verification.');
      return;
    }

    const effectiveCountryCode = countryCode === 'OTHER' ? undefined : countryCode;

    try {
      setLoading(true);
      setError(null);
      setNotice(null);

      const res = await registerCustomer({
        name,
        username: clientCheck.normalized,
        email,
        password,
        phone: trimmedPhone || undefined,
        countryCode: effectiveCountryCode,
        favoriteSport,
        city: city.trim() || undefined,
      });

      if (res.requiresVerification && res.verificationToken && res.pending) {
        setVerificationToken(res.verificationToken);
        applyPendingSnapshot(res.pending);
        setEmailOtp('');
        setMobileOtp('');
        setEmailError(null);
        setMobileError(null);
        setEmailSuccess(null);
        setMobileSuccess(null);
        if (res.message) setNotice(res.message);
        return;
      }

      finishAuth();
    } catch (err) {
      const msg = extractApiError(err, 'Registration failed.');
      setError(msg);
      if (msg.toLowerCase().includes('username')) {
        setUsernameStatus('taken');
        setUsernameFeedback(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  function resetToFormWithSessionMessage(message: string) {
    authService.clearPendingVerificationToken();
    setVerificationToken(null);
    setPendingState(null);
    setEmailOtp('');
    setMobileOtp('');
    setEmailError(null);
    setMobileError(null);
    setEmailSuccess(null);
    setMobileSuccess(null);
    setNotice(null);
    setError(message);
  }

  async function handleVerifyEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!verificationToken || !pendingState) return;
    const cleaned = emailOtp.replace(/\D/g, '').trim();
    if (cleaned.length < 4) {
      setEmailError('Enter the 6-digit verification code sent to your email.');
      return;
    }

    try {
      setEmailVerifying(true);
      setEmailError(null);
      setEmailSuccess(null);
      setError(null);

      const res = await authService.verifyEmailOtp(verificationToken, cleaned);
      applyPendingSnapshot(res.pending);

      if (res.completed && res.token && res.user) {
        completeCustomerSession({
          token: res.token,
          refreshToken: res.refreshToken,
          user: res.user,
        });
        finishAuth();
        return;
      }

      setEmailSuccess(res.message || 'Email verified successfully.');
      setEmailOtp('');
    } catch (err) {
      if (isExpiredStatusError(err)) {
        resetToFormWithSessionMessage(
          extractApiError(err, 'Verification session expired. Please register again.')
        );
        return;
      }
      if (axios.isAxiosError(err) && err.response?.data?.pending) {
        applyPendingSnapshot(err.response.data.pending as PendingRegistrationState);
      }
      setEmailError(extractApiError(err, 'Invalid email verification code.'));
    } finally {
      setEmailVerifying(false);
    }
  }

  async function handleVerifyMobile(e: React.FormEvent) {
    e.preventDefault();
    if (!verificationToken || !pendingState) return;
    const cleaned = mobileOtp.replace(/\D/g, '').trim();
    if (cleaned.length < 4) {
      setMobileError('Enter the SMS verification code sent to your mobile.');
      return;
    }

    try {
      setMobileVerifying(true);
      setMobileError(null);
      setMobileSuccess(null);
      setError(null);

      const res = await authService.verifyMobileOtp(verificationToken, cleaned);
      applyPendingSnapshot(res.pending);

      if (res.completed && res.token && res.user) {
        completeCustomerSession({
          token: res.token,
          refreshToken: res.refreshToken,
          user: res.user,
        });
        finishAuth();
        return;
      }

      setMobileSuccess(res.message || 'Mobile number verified successfully.');
      setMobileOtp('');
    } catch (err) {
      if (isExpiredStatusError(err)) {
        resetToFormWithSessionMessage(
          extractApiError(err, 'Verification session expired. Please register again.')
        );
        return;
      }
      if (axios.isAxiosError(err) && err.response?.data?.pending) {
        applyPendingSnapshot(err.response.data.pending as PendingRegistrationState);
      }
      setMobileError(extractApiError(err, 'Invalid SMS verification code.'));
    } finally {
      setMobileVerifying(false);
    }
  }

  async function handleResendEmail() {
    if (!verificationToken || emailCooldownSeconds > 0 || emailResending) return;
    try {
      setEmailResending(true);
      setEmailError(null);
      setEmailSuccess(null);
      const res = await authService.resendEmailOtp(verificationToken);
      applyPendingSnapshot(res.pending);
      setEmailOtp('');
      setEmailSuccess(res.message || 'New verification code sent to your email.');
    } catch (err) {
      if (isExpiredStatusError(err)) {
        resetToFormWithSessionMessage(
          extractApiError(err, 'Verification session expired. Please register again.')
        );
        return;
      }
      if (axios.isAxiosError(err) && err.response?.data?.pending) {
        applyPendingSnapshot(err.response.data.pending as PendingRegistrationState);
      }
      setEmailError(extractApiError(err, 'Unable to resend email verification code.'));
    } finally {
      setEmailResending(false);
    }
  }

  async function handleResendMobile() {
    if (!verificationToken || mobileCooldownSeconds > 0 || mobileResending) return;
    try {
      setMobileResending(true);
      setMobileError(null);
      setMobileSuccess(null);
      const res = await authService.resendMobileOtp(verificationToken);
      applyPendingSnapshot(res.pending);
      setMobileOtp('');
      setMobileSuccess(res.message || 'New SMS verification code sent to your mobile.');
    } catch (err) {
      if (isExpiredStatusError(err)) {
        resetToFormWithSessionMessage(
          extractApiError(err, 'Verification session expired. Please register again.')
        );
        return;
      }
      if (axios.isAxiosError(err) && err.response?.data?.pending) {
        applyPendingSnapshot(err.response.data.pending as PendingRegistrationState);
      }
      setMobileError(extractApiError(err, 'Unable to resend SMS verification code.'));
    } finally {
      setMobileResending(false);
    }
  }

  async function handleCancelVerification() {
    if (!verificationToken || cancelingPending) return;
    try {
      setCancelingPending(true);
      await authService.cancelPendingRegistration(verificationToken);
      setVerificationToken(null);
      setPendingState(null);
      setEmailOtp('');
      setMobileOtp('');
      setEmailError(null);
      setMobileError(null);
      setEmailSuccess(null);
      setMobileSuccess(null);
      setNotice(null);
      setError(null);
    } finally {
      setCancelingPending(false);
    }
  }

  const labelClass = `inline-flex items-center gap-1.5 text-[13px] font-semibold mb-1 ${
    isDarkArena ? 'text-slate-200' : 'text-slate-800'
  }`;
  const iconClass = `w-4 h-4 shrink-0 ${isDarkArena ? 'text-slate-400' : 'text-slate-600'}`;
  const inputClass = `w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border transition-colors focus:outline-none focus:ring-2 focus:ring-[#FF6B00] focus:border-[#FF6B00] ${
    isDarkArena
      ? 'bg-[#171E2E] border-white/15 text-white placeholder:text-slate-400'
      : 'bg-white border-slate-300/90 text-slate-900 placeholder:text-slate-400'
  }`;

  if (initializing) {
    return (
      <AuthHeroShell isDarkArena={isDarkArena}>
        <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-6 h-6 text-[#FF6B00] animate-spin" />
          <p className={`text-sm font-medium ${isDarkArena ? 'text-slate-300' : 'text-slate-600'}`}>
            Loading registration setup...
          </p>
        </div>
      </AuthHeroShell>
    );
  }

  if (verificationToken && pendingState) {
    const isDualMode = pendingState.requireEmailOtp && pendingState.requireMobileOtp;
    return (
      <AuthHeroShell
        isDarkArena={isDarkArena}
        maxWidthClass={isDualMode ? 'max-w-2xl' : 'max-w-[480px]'}
      >
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <div className="mb-2">
                <BrandLogo themeTone={theme} size="md" />
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#FF6B00] shrink-0" />
                <h1
                  className={`font-display text-xl sm:text-2xl font-extrabold ${
                    isDarkArena ? 'text-white' : 'text-[#0F172A]'
                  }`}
                >
                  {isDualMode
                    ? 'Verify Email & Mobile'
                    : pendingState.requireEmailOtp
                      ? 'Verify Your Email'
                      : 'Verify Your Mobile Number'}
                </h1>
              </div>
              <p className={`text-xs mt-1 ${isDarkArena ? 'text-slate-300' : 'text-slate-600'}`}>
                Account{' '}
                <span className={`font-mono font-bold ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                  @{pendingState.username}
                </span>{' '}
                will activate as soon as{' '}
                {isDualMode
                  ? 'both verification steps are completed (in any order).'
                  : 'verification is completed.'}
              </p>
              <p
                className={`text-[11px] mt-1 inline-flex items-center gap-1.5 tabular-nums ${
                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Codes expire in {pendingState.otpExpiryMinutes} minutes</span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleCancelVerification}
              disabled={cancelingPending}
              className={`self-start inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-semibold border rounded-xl disabled:opacity-60 shrink-0 cursor-pointer ${
                isDarkArena
                  ? 'text-slate-200 border-white/15 hover:bg-white/10'
                  : 'text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{cancelingPending ? 'Resetting...' : 'Change details'}</span>
            </button>
          </div>

          <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
          <FeedbackBanner type="info" message={notice} onDismiss={() => setNotice(null)} />

          <div className={`grid grid-cols-1 ${isDualMode ? 'md:grid-cols-2' : ''} gap-4`}>
            {pendingState.requireEmailOtp && (
              <section
                aria-label="Email OTP Verification"
                className={`rounded-2xl border p-4 space-y-3 ${
                  pendingState.emailVerified
                    ? isDarkArena
                      ? 'bg-emerald-500/10 border-emerald-500/30'
                      : 'bg-emerald-50 border-emerald-200'
                    : isDarkArena
                      ? 'bg-[#171E2E] border-white/10'
                      : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Mail
                        className={`w-4 h-4 shrink-0 ${
                          pendingState.emailVerified ? 'text-emerald-500' : 'text-[#FF6B00]'
                        }`}
                      />
                      <h2
                        className={`text-sm font-bold ${
                          isDarkArena ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        Email Verification
                      </h2>
                    </div>
                    <p
                      className={`text-xs mt-1 font-mono truncate ${
                        isDarkArena ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {pendingState.maskedEmail}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${
                      pendingState.emailVerified
                        ? isDarkArena
                          ? 'text-emerald-400'
                          : 'text-emerald-700'
                        : isDarkArena
                          ? 'text-amber-400'
                          : 'text-amber-800'
                    }`}
                  >
                    {pendingState.emailVerified ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Verified</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3.5 h-3.5" />
                        <span>Pending</span>
                      </>
                    )}
                  </span>
                </div>

                {pendingState.emailVerified ? (
                  <p className={`text-xs font-medium ${isDarkArena ? 'text-emerald-300' : 'text-emerald-800'}`}>
                    Email address verified.
                  </p>
                ) : (
                  <form onSubmit={handleVerifyEmail} className="space-y-3">
                    {emailError && (
                      <div
                        role="alert"
                        className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800 flex items-start gap-2"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{emailError}</span>
                      </div>
                    )}
                    {emailSuccess && (
                      <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{emailSuccess}</span>
                      </div>
                    )}

                    <div>
                      <label htmlFor="email-otp-input" className={labelClass}>
                        Enter 6-digit Email OTP
                      </label>
                      <input
                        id="email-otp-input"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={emailOtp}
                        onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className={`${inputClass} min-h-[48px] text-lg font-mono font-bold tracking-[0.35em] text-center tabular-nums`}
                      />
                      <p className={`text-[11px] mt-1 tabular-nums ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                        {pendingState.emailAttemptsRemaining} of {pendingState.otpMaxAttempts} attempts remaining
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={emailVerifying || pendingState.emailAttemptsRemaining <= 0}
                      className="w-full min-h-[44px] px-4 py-2 text-sm font-bold text-white rounded-full bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] disabled:opacity-60 cursor-pointer"
                    >
                      {emailVerifying ? 'Verifying Email...' : 'Verify Email OTP'}
                    </button>

                    <button
                      type="button"
                      onClick={handleResendEmail}
                      disabled={emailCooldownSeconds > 0 || emailResending}
                      className={`w-full min-h-[42px] px-3 py-2 text-xs font-semibold border rounded-xl disabled:opacity-60 inline-flex items-center justify-center gap-1.5 tabular-nums cursor-pointer ${
                        isDarkArena
                          ? 'bg-[#111726] border-white/15 text-slate-200 hover:bg-white/5'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${emailResending ? 'animate-spin' : ''}`} />
                      <span>
                        {emailResending
                          ? 'Sending Email OTP...'
                          : emailCooldownSeconds > 0
                            ? `Resend Email OTP in ${emailCooldownSeconds}s`
                            : 'Resend Email OTP'}
                      </span>
                    </button>
                  </form>
                )}
              </section>
            )}

            {pendingState.requireMobileOtp && (
              <section
                aria-label="Mobile SMS OTP Verification"
                className={`rounded-2xl border p-4 space-y-3 ${
                  pendingState.phoneVerified
                    ? isDarkArena
                      ? 'bg-emerald-500/10 border-emerald-500/30'
                      : 'bg-emerald-50 border-emerald-200'
                    : isDarkArena
                      ? 'bg-[#171E2E] border-white/10'
                      : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Smartphone
                        className={`w-4 h-4 shrink-0 ${
                          pendingState.phoneVerified ? 'text-emerald-500' : 'text-[#FF6B00]'
                        }`}
                      />
                      <h2
                        className={`text-sm font-bold ${
                          isDarkArena ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        Mobile SMS Verification
                      </h2>
                    </div>
                    <p
                      className={`text-xs mt-1 font-mono truncate tabular-nums ${
                        isDarkArena ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {pendingState.maskedPhone}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${
                      pendingState.phoneVerified
                        ? isDarkArena
                          ? 'text-emerald-400'
                          : 'text-emerald-700'
                        : isDarkArena
                          ? 'text-amber-400'
                          : 'text-amber-800'
                    }`}
                  >
                    {pendingState.phoneVerified ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Verified</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3.5 h-3.5" />
                        <span>Pending</span>
                      </>
                    )}
                  </span>
                </div>

                {pendingState.phoneVerified ? (
                  <p className={`text-xs font-medium ${isDarkArena ? 'text-emerald-300' : 'text-emerald-800'}`}>
                    Mobile number verified.
                  </p>
                ) : (
                  <form onSubmit={handleVerifyMobile} className="space-y-3">
                    {mobileError && (
                      <div
                        role="alert"
                        className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800 flex items-start gap-2"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{mobileError}</span>
                      </div>
                    )}
                    {mobileSuccess && (
                      <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{mobileSuccess}</span>
                      </div>
                    )}

                    <div>
                      <label htmlFor="mobile-otp-input" className={labelClass}>
                        Enter SMS OTP
                      </label>
                      <input
                        id="mobile-otp-input"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={mobileOtp}
                        onChange={(e) => setMobileOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className={`${inputClass} min-h-[48px] text-lg font-mono font-bold tracking-[0.35em] text-center tabular-nums`}
                      />
                      <p className={`text-[11px] mt-1 tabular-nums ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                        {pendingState.mobileAttemptsRemaining} of {pendingState.otpMaxAttempts} attempts remaining
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={mobileVerifying || pendingState.mobileAttemptsRemaining <= 0}
                      className="w-full min-h-[44px] px-4 py-2 text-sm font-bold text-white rounded-full bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] disabled:opacity-60 cursor-pointer"
                    >
                      {mobileVerifying ? 'Verifying SMS OTP...' : 'Verify Mobile OTP'}
                    </button>

                    <button
                      type="button"
                      onClick={handleResendMobile}
                      disabled={mobileCooldownSeconds > 0 || mobileResending}
                      className={`w-full min-h-[42px] px-3 py-2 text-xs font-semibold border rounded-xl disabled:opacity-60 inline-flex items-center justify-center gap-1.5 tabular-nums cursor-pointer ${
                        isDarkArena
                          ? 'bg-[#111726] border-white/15 text-slate-200 hover:bg-white/5'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${mobileResending ? 'animate-spin' : ''}`} />
                      <span>
                        {mobileResending
                          ? 'Sending SMS OTP...'
                          : mobileCooldownSeconds > 0
                            ? `Resend SMS OTP in ${mobileCooldownSeconds}s`
                            : 'Resend SMS OTP'}
                      </span>
                    </button>
                  </form>
                )}
              </section>
            )}
          </div>
        </div>
      </AuthHeroShell>
    );
  }

  return (
    <AuthHeroShell isDarkArena={isDarkArena}>
      <div className="space-y-4">
        {/* Centered brand + heading */}
        <div className="text-center space-y-1.5">
          <div className="flex justify-center mb-1">
            <BrandLogo themeTone={theme} size="md" />
          </div>
          <h1
            className={`font-display text-[25px] sm:text-[27px] font-extrabold tracking-tight leading-tight ${
              isDarkArena ? 'text-white' : 'text-[#0F172A]'
            }`}
          >
            {t('auth.createAccount', 'Create Account')}
          </h1>
          <p
            className={`text-[12.5px] leading-relaxed max-w-[330px] mx-auto ${
              isDarkArena ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            Create your MaidanLive identity to join sports updates, message players, follow teams,
            and register squads.
          </p>
        </div>

        {providerMisconfigured && (
          <FeedbackBanner
            type="error"
            message={
              config?.configurationError ||
              'Account verification service is currently misconfigured. Registration is temporarily unavailable.'
            }
          />
        )}

        <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
        <FeedbackBanner type="info" message={notice} onDismiss={() => setNotice(null)} />

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Full Name */}
          <div>
            <label htmlFor="reg-name" className={labelClass}>
              <User className={iconClass} />
              <span>
                Full Name <span className="text-red-500">*</span>
              </span>
            </label>
            <input
              id="reg-name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Nikhil Sharma"
              className={inputClass}
            />
          </div>

          {/* Username */}
          <div>
            <label htmlFor="reg-username" className={labelClass}>
              <AtSign className={iconClass} />
              <span>
                Username <span className="text-red-500">*</span>
              </span>
            </label>
            <div className="relative">
              <input
                id="reg-username"
                type="text"
                required
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={30}
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                placeholder="e.g., nikhil_123"
                className={`${inputClass} pr-10 ${
                  usernameStatus === 'available'
                    ? '!border-emerald-500 focus:!ring-emerald-500'
                    : usernameStatus === 'taken' || usernameStatus === 'invalid'
                      ? '!border-red-400 focus:!ring-red-500'
                      : ''
                }`}
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {usernameStatus === 'checking' && (
                  <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                )}
                {usernameStatus === 'available' && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                )}
                {(usernameStatus === 'taken' || usernameStatus === 'invalid') && (
                  <AlertCircle className="w-4 h-4 text-red-500" />
                )}
              </div>
            </div>
            {usernameFeedback ? (
              <p
                className={`text-[11px] mt-1 font-medium ${
                  usernameStatus === 'available'
                    ? isDarkArena
                      ? 'text-emerald-400'
                      : 'text-emerald-600'
                    : usernameStatus === 'checking'
                      ? isDarkArena
                        ? 'text-slate-400'
                        : 'text-slate-500'
                      : isDarkArena
                        ? 'text-red-400'
                        : 'text-red-600'
                }`}
              >
                {usernameFeedback}
              </p>
            ) : (
              <p className={`text-[11px] mt-1 ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                3–20 characters (letters, numbers, underscores, no spaces).
              </p>
            )}
            {usernameSuggestions.length > 0 && (
              <div className="mt-1.5 space-y-1">
                <p
                  className={`text-[11px] font-semibold inline-flex items-center gap-1 ${
                    isDarkArena ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-[#FF6B00]" />
                  <span>Try an available username:</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {usernameSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setUsername(s)}
                      className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold cursor-pointer ${
                        isDarkArena
                          ? 'bg-[#FF6B00]/15 border-[#FF6B00]/35 text-[#FF9B4A] hover:bg-[#FF6B00]/25'
                          : 'bg-orange-50 border-orange-200 text-[#EA580C] hover:bg-orange-100'
                      }`}
                    >
                      @{s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="reg-email" className={labelClass}>
              <Mail className={iconClass} />
              <span>
                Email <span className="text-red-500">*</span>
              </span>
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputClass}
            />
            {emailOtpEnabled && (
              <p className={`text-[11px] mt-1 ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                A 6-digit verification code will be sent to this email address.
              </p>
            )}
          </div>

          {/* Phone with flag + country code */}
          <div>
            <label htmlFor="reg-phone" className={labelClass}>
              <Phone className={iconClass} />
              <span>
                {mobileOtpEnabled ? (
                  <>
                    Mobile Number <span className="text-red-500">*</span>
                  </>
                ) : (
                  'Phone (Optional)'
                )}
              </span>
            </label>
            <div className="flex gap-2">
              <select
                aria-label="Country Code"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className={`min-h-[42px] px-2.5 py-2 text-sm font-semibold rounded-xl border shrink-0 focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${
                  isDarkArena
                    ? 'bg-[#171E2E] border-white/15 text-white'
                    : 'bg-white border-slate-300/90 text-slate-900'
                }`}
              >
                {COUNTRY_CODE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <input
                id="reg-phone"
                type="tel"
                required={mobileOtpEnabled}
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter mobile number"
                className={`${inputClass} flex-1 min-w-0 tabular-nums`}
              />
            </div>
            {mobileOtpEnabled && (
              <p className={`text-[11px] mt-1 ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                An SMS OTP will be sent to verify your number.
              </p>
            )}
          </div>

          {/* City */}
          <div>
            <label htmlFor="reg-city" className={labelClass}>
              <MapPin className={iconClass} />
              <span>City (Optional)</span>
            </label>
            <input
              id="reg-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g., Jaipur"
              className={inputClass}
            />
          </div>

          {/* Password */}
          <div>
            <label htmlFor="reg-password" className={labelClass}>
              <Lock className={iconClass} />
              <span>
                Password <span className="text-red-500">*</span>
              </span>
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className={`${inputClass} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                  isDarkArena
                    ? 'text-slate-400 hover:text-white hover:bg-white/10'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                }`}
              >
                {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Favorite Sport */}
          <div>
            <label htmlFor="reg-sport" className={labelClass}>
              <Globe className={iconClass} />
              <span>Favorite Sport (Optional)</span>
            </label>
            <select
              id="reg-sport"
              value={favoriteSport}
              onChange={(e) => setFavoriteSport(e.target.value)}
              className={`${inputClass} font-medium`}
            >
              <option value="">Select sport</option>
              {SPORT_OPTIONS.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={
              loading ||
              Boolean(socialLoading) ||
              providerMisconfigured ||
              usernameStatus === 'taken' ||
              usernameStatus === 'invalid'
            }
            className="w-full min-h-[48px] mt-1 px-5 py-3 text-[15px] font-bold text-white rounded-full bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] shadow-[0_8px_20px_rgba(255,107,0,0.3)] inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          >
            <UserPlus className="w-[18px] h-[18px]" />
            <span>
              {loading
                ? anyOtpEnabled
                  ? 'Sending verification code...'
                  : 'Creating account...'
                : anyOtpEnabled
                  ? 'Continue & Verify'
                  : 'Create Account'}
            </span>
          </button>

          <SocialAuthButtons
            loadingProvider={socialLoading}
            disabled={loading || providerMisconfigured}
            isDarkArena={isDarkArena}
            onSelect={handleSocialAuth}
          />
        </form>

        <p
          className={`text-[13px] text-center pt-1 ${
            isDarkArena ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          Already registered?{' '}
          <Link to={loginLinkTo} className="font-bold text-[#FF6B00] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </AuthHeroShell>
  );
}

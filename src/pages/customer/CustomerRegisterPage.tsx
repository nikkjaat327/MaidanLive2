import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  AlertCircle,
  ArrowLeft,
  AtSign,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import { authService } from '../../services/auth/authService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { BrandLogo } from '../../components/common/BrandLogo.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { resolveConfiguredDefaultRoute } from '../../utils/defaultTab.ts';
import type { PendingRegistrationState, RegistrationConfigData } from '../../types/index.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

const COUNTRY_CODE_OPTIONS = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'US / Canada (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+61', label: 'Australia (+61)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+880', label: 'Bangladesh (+880)' },
  { code: '+977', label: 'Nepal (+977)' },
  { code: '+94', label: 'Sri Lanka (+94)' },
  { code: 'OTHER', label: 'Other (+Code)' },
] as const;

function getSafeNextPath(raw: string | null): string {
  if (raw && raw.startsWith('/') && !raw.startsWith('//')) {
    return raw;
  }
  return resolveConfiguredDefaultRoute();
}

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
  const { theme } = useCustomerTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get('next'));
  const rawNext = searchParams.get('next');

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
  const [favoriteSport, setFavoriteSport] = useState('');
  const [loading, setLoading] = useState(false);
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

  // Timestamp-based countdowns so app-switching / tab throttling stays accurate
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

  // Load OTP configuration & resume any in-progress verification session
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

  // 1-second timer tick while verification cooldowns are active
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

  // Live username availability check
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

  const emailOtpEnabled = Boolean(config?.emailOtpEnabled);
  const mobileOtpEnabled = Boolean(config?.mobileOtpEnabled);
  const anyOtpEnabled = emailOtpEnabled || mobileOtpEnabled;
  const providerMisconfigured = Boolean(anyOtpEnabled && config && !config.providersConfigured);

  const emailCooldownSeconds =
    emailCooldownEndsAt > nowMs ? Math.ceil((emailCooldownEndsAt - nowMs) / 1000) : 0;
  const mobileCooldownSeconds =
    mobileCooldownEndsAt > nowMs ? Math.ceil((mobileCooldownEndsAt - nowMs) / 1000) : 0;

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

    const effectiveCountryCode =
      countryCode === 'OTHER' ? undefined : countryCode;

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
        countryCode: mobileOtpEnabled ? effectiveCountryCode : undefined,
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

      navigate(nextPath, { replace: true });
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
        navigate(nextPath, { replace: true });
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
        navigate(nextPath, { replace: true });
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

  if (initializing) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-6 h-6 text-[#EA580C] animate-spin" />
          <p className="text-sm font-medium text-slate-600">Loading registration setup...</p>
        </div>
      </div>
    );
  }

  // Dual / Single OTP Verification Step
  if (verificationToken && pendingState) {
    const isDualMode = pendingState.requireEmailOtp && pendingState.requireMobileOtp;
    return (
      <div className={`${isDualMode ? 'max-w-2xl' : 'max-w-md'} mx-auto px-4 py-8 sm:py-10`}>
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <div className="mb-3">
                <BrandLogo themeTone={theme} size="md" />
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#EA580C] shrink-0" />
                <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                  {isDualMode
                    ? 'Verify Email & Mobile'
                    : pendingState.requireEmailOtp
                      ? 'Verify Your Email'
                      : 'Verify Your Mobile Number'}
                </h1>
              </div>
              <p className="text-sm text-slate-500 mt-1">
                Account <span className="font-mono font-semibold text-slate-800">@{pendingState.username}</span>{' '}
                will activate as soon as{' '}
                {isDualMode
                  ? 'both verification steps are completed (in any order).'
                  : 'verification is completed.'}
              </p>
              <p className="text-xs text-slate-500 mt-1 inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Codes expire in {pendingState.otpExpiryMinutes} minutes</span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleCancelVerification}
              disabled={cancelingPending}
              className="self-start inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 shrink-0"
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
                className={`rounded-xl border p-4 sm:p-5 space-y-4 ${
                  pendingState.emailVerified
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Mail
                        className={`w-4 h-4 shrink-0 ${
                          pendingState.emailVerified ? 'text-emerald-700' : 'text-[#EA580C]'
                        }`}
                      />
                      <h2 className="text-sm font-bold text-slate-900">Email Verification</h2>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 font-mono truncate">
                      {pendingState.maskedEmail}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${
                      pendingState.emailVerified ? 'text-emerald-700' : 'text-amber-800'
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
                  <div className="text-xs text-emerald-800 font-medium space-y-1">
                    <p>Email address verified.</p>
                    {pendingState.requireMobileOtp && !pendingState.phoneVerified && (
                      <p className="text-slate-600">
                        Complete mobile verification to activate your account.
                      </p>
                    )}
                  </div>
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
                      <label
                        htmlFor="email-otp-input"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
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
                        className="w-full min-h-[48px] px-3 py-2 text-lg font-mono font-bold tracking-[0.35em] text-center tabular-nums border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                      />
                      <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                        {pendingState.emailAttemptsRemaining} of {pendingState.otpMaxAttempts} attempts remaining
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={emailVerifying || pendingState.emailAttemptsRemaining <= 0}
                      className="w-full min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-700 disabled:opacity-60"
                    >
                      {emailVerifying ? 'Verifying Email...' : 'Verify Email OTP'}
                    </button>

                    <button
                      type="button"
                      onClick={handleResendEmail}
                      disabled={emailCooldownSeconds > 0 || emailResending}
                      className="w-full min-h-[44px] px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-60 inline-flex items-center justify-center gap-1.5 tabular-nums"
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
                className={`rounded-xl border p-4 sm:p-5 space-y-4 ${
                  pendingState.phoneVerified
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Smartphone
                        className={`w-4 h-4 shrink-0 ${
                          pendingState.phoneVerified ? 'text-emerald-700' : 'text-[#EA580C]'
                        }`}
                      />
                      <h2 className="text-sm font-bold text-slate-900">Mobile SMS Verification</h2>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 font-mono truncate tabular-nums">
                      {pendingState.maskedPhone}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${
                      pendingState.phoneVerified ? 'text-emerald-700' : 'text-amber-800'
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
                  <div className="text-xs text-emerald-800 font-medium space-y-1">
                    <p>Mobile number verified.</p>
                    {pendingState.requireEmailOtp && !pendingState.emailVerified && (
                      <p className="text-slate-600">
                        Complete email verification to activate your account.
                      </p>
                    )}
                  </div>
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
                      <label
                        htmlFor="mobile-otp-input"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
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
                        className="w-full min-h-[48px] px-3 py-2 text-lg font-mono font-bold tracking-[0.35em] text-center tabular-nums border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                      />
                      <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                        {pendingState.mobileAttemptsRemaining} of {pendingState.otpMaxAttempts} attempts remaining
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={mobileVerifying || pendingState.mobileAttemptsRemaining <= 0}
                      className="w-full min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-700 disabled:opacity-60"
                    >
                      {mobileVerifying ? 'Verifying SMS OTP...' : 'Verify Mobile OTP'}
                    </button>

                    <button
                      type="button"
                      onClick={handleResendMobile}
                      disabled={mobileCooldownSeconds > 0 || mobileResending}
                      className="w-full min-h-[44px] px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-60 inline-flex items-center justify-center gap-1.5 tabular-nums"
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
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-8 sm:py-10">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div>
          <div className="mb-4">
            <BrandLogo themeTone={theme} size="md" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {t('auth.createAccount', 'Create Account')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Create your MaidanLive identity to join sports updates, message players, follow teams, and register squads.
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Nikhil Sharma"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Username <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <AtSign className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                required
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={30}
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                placeholder="nikhil_123"
                className={`w-full min-h-[44px] pl-9 pr-10 py-2 text-sm font-mono border rounded-lg focus:outline-none focus:ring-2 ${
                  usernameStatus === 'available'
                    ? 'border-emerald-500 focus:ring-emerald-500'
                    : usernameStatus === 'taken' || usernameStatus === 'invalid'
                      ? 'border-red-400 focus:ring-red-500'
                      : 'border-slate-300 focus:ring-[#EA580C]'
                }`}
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {usernameStatus === 'checking' && (
                  <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                )}
                {usernameStatus === 'available' && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                )}
                {(usernameStatus === 'taken' || usernameStatus === 'invalid') && (
                  <AlertCircle className="w-4 h-4 text-red-500" />
                )}
              </div>
            </div>
            {usernameFeedback ? (
              <p
                className={`text-xs mt-1 font-medium ${
                  usernameStatus === 'available'
                    ? 'text-emerald-600'
                    : usernameStatus === 'checking'
                      ? 'text-slate-500'
                      : 'text-red-600'
                }`}
              >
                {usernameFeedback}
              </p>
            ) : (
              <p className="text-[11px] text-slate-400 mt-1">
                3–30 characters: letters, numbers, underscores (_) or dots (.).
              </p>
            )}
            {usernameSuggestions.length > 0 && (
              <div className="mt-2 space-y-1">
                <p className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#EA580C]" />
                  <span>Try an available username:</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {usernameSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setUsername(s)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-[11px] font-mono font-bold text-[#EA580C] hover:bg-orange-100"
                    >
                      @{s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email {emailOtpEnabled && <span className="text-red-500">*</span>}
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
            />
            {emailOtpEnabled && (
              <p className="text-[11px] text-slate-500 mt-1">
                A 6-digit verification code will be sent to this email address.
              </p>
            )}
          </div>

          {mobileOtpEnabled ? (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <select
                    aria-label="Country Code"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="min-h-[44px] px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white shrink-0 max-w-[140px]"
                  >
                    {COUNTRY_CODE_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    required
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={
                      countryCode === '+91'
                        ? '9876543210'
                        : countryCode === 'OTHER'
                          ? '+44 7911 123456'
                          : 'Mobile number'
                    }
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  An SMS OTP will be sent to verify your number (stored in international E.164 format).
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  City (Optional)
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Jaipur"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Phone (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  City (Optional)
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Jaipur"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Favorite Sport (Optional)
            </label>
            <select
              value={favoriteSport}
              onChange={(e) => setFavoriteSport(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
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
              providerMisconfigured ||
              usernameStatus === 'taken' ||
              usernameStatus === 'invalid'
            }
            className="w-full min-h-[46px] px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
          >
            {loading
              ? anyOtpEnabled
                ? 'Sending verification code...'
                : 'Creating account...'
              : anyOtpEnabled
                ? 'Continue & Verify'
                : 'Create Account'}
          </button>
        </form>

        <p className="text-sm text-slate-600 text-center">
          Already registered?{' '}
          <Link
            to={rawNext ? `/login?next=${encodeURIComponent(rawNext)}` : '/login'}
            className="font-semibold text-[#EA580C] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

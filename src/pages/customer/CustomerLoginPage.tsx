import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, Lock, LogIn, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import { authService } from '../../services/auth/authService.ts';
import {
  signInWithSocialPopup,
  type SocialAuthProvider,
} from '../../services/auth/socialAuthService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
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

export function CustomerLoginPage() {
  const { customerUser, loginCustomer, completeCustomerSession, authNotice, clearAuthNotice } =
    useAuth();
  const { theme, isDarkArena } = useCustomerTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const rawNext = searchParams.get('next');
  const nextPath = resolvePostAuthPath(rawNext, (location.state as { from?: unknown } | null)?.from);
  const registerLinkTo = isSafeInternalReturnPath(rawNext)
    ? `/register?next=${encodeURIComponent(rawNext)}`
    : '/register';

  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [requires2FA, setRequires2FA] = useState(false);

  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<SocialAuthProvider | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (customerUser) {
    return <Navigate to={nextPath} replace />;
  }

  function finishSignIn() {
    clearLastCustomerRoute();
    navigate(nextPath, { replace: true });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      clearAuthNotice();
      const res = await loginCustomer(email, password, totpCode.trim() || undefined);
      if (res.requires2FA) {
        setRequires2FA(true);
        setNotice(res.message || 'Enter your 6-digit authenticator code.');
        return;
      }
      finishSignIn();
    } catch (err) {
      setError(extractApiError(err, 'Unable to sign in.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleSocialAuth(provider: SocialAuthProvider) {
    try {
      setSocialLoading(provider);
      setError(null);
      setNotice(null);
      clearAuthNotice();
      const popupRes = await signInWithSocialPopup(provider);
      if (popupRes.cancelled || !popupRes.idToken) {
        return;
      }
      const res = await authService.loginWithSocialFirebase({
        provider,
        idToken: popupRes.idToken,
      });
      completeCustomerSession({
        token: res.token,
        refreshToken: res.refreshToken,
        user: res.user,
      });
      finishSignIn();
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

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const res = await authService.forgotPassword(email);
      if (res.resetToken) {
        setResetToken(res.resetToken);
      }
      setNotice(res.message);
      setMode('reset');
    } catch (err) {
      setError(extractApiError(err, 'Unable to request password reset.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const res = await authService.resetPassword({ token: resetToken.trim(), newPassword });
      setNotice(res.message || 'Password reset complete. You can now sign in.');
      setMode('login');
      setPassword('');
    } catch (err) {
      setError(extractApiError(err, 'Password reset failed.'));
    } finally {
      setLoading(false);
    }
  }

  const labelClass = `inline-flex items-center gap-1.5 text-[13px] font-semibold ${
    isDarkArena ? 'text-slate-200' : 'text-slate-800'
  }`;
  const iconClass = `w-4 h-4 shrink-0 ${isDarkArena ? 'text-slate-400' : 'text-slate-600'}`;
  const inputClass = `w-full min-h-[46px] px-3.5 py-2.5 text-sm rounded-xl border transition-colors focus:outline-none focus:ring-2 focus:ring-[#FF6B00] focus:border-[#FF6B00] ${
    isDarkArena
      ? 'bg-[#171E2E] border-white/15 text-white placeholder:text-slate-400'
      : 'bg-white border-slate-300/90 text-slate-900 placeholder:text-slate-400'
  }`;

  return (
    <AuthHeroShell isDarkArena={isDarkArena}>
      <div className="space-y-5">
        {/* Centered brand + heading */}
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-1">
            <BrandLogo themeTone={theme} size="md" />
          </div>
          <h1
            className={`font-display text-[25px] sm:text-[27px] font-extrabold tracking-tight leading-tight ${
              isDarkArena ? 'text-white' : 'text-[#0F172A]'
            }`}
          >
            {mode === 'login'
              ? t('auth.signInTitle', 'Sign In to MaidanLive')
              : mode === 'forgot'
                ? t('auth.forgotTitle', 'Forgot Password')
                : t('auth.resetTitle', 'Reset Your Password')}
          </h1>
          <p
            className={`text-[13px] leading-relaxed max-w-[330px] mx-auto ${
              isDarkArena ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {mode === 'login'
              ? t(
                  'auth.signInSubtitle',
                  'Access your profile, live streams, highlights, replays, team registrations, and tournament requests.'
                )
              : t('auth.recoverSubtitle', 'Recover access to your MaidanLive account securely.')}
          </p>
        </div>

        <FeedbackBanner type="info" message={authNotice} onDismiss={clearAuthNotice} />
        <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
        <FeedbackBanner type="success" message={notice} onDismiss={() => setNotice(null)} />

        {mode === 'login' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-identifier" className={`${labelClass} mb-1.5`}>
                <User className={iconClass} />
                <span>Username, Email, or Mobile Number</span>
              </label>
              <input
                id="login-identifier"
                type="text"
                required
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter username, email, or mobile number"
                className={inputClass}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="login-password" className={labelClass}>
                  <Lock className={iconClass} />
                  <span>Password</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setMode('forgot');
                  }}
                  className="text-xs font-semibold text-[#FF6B00] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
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

            {requires2FA && (
              <div
                className={`p-3 rounded-xl border space-y-1.5 ${
                  isDarkArena
                    ? 'bg-[#171E2E] border-white/15'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <label
                  htmlFor="login-totp"
                  className={`flex items-center gap-1.5 text-xs font-bold ${
                    isDarkArena ? 'text-white' : 'text-slate-800'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-[#FF6B00]" />
                  <span>6-Digit Authenticator Code</span>
                </label>
                <input
                  id="login-totp"
                  type="text"
                  required
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="000000"
                  className={`${inputClass} font-mono tracking-[0.25em] text-center`}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading || Boolean(socialLoading)}
              className="w-full min-h-[48px] px-5 py-3 text-[15px] font-bold text-white rounded-full bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] shadow-[0_8px_20px_rgba(255,107,0,0.3)] inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            >
              <LogIn className="w-[18px] h-[18px]" />
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            </button>

            <SocialAuthButtons
              loadingProvider={socialLoading}
              disabled={loading}
              isDarkArena={isDarkArena}
              onSelect={handleSocialAuth}
            />
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgot} className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className={`${labelClass} mb-1.5`}>
                Account Email
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] px-4 py-2.5 text-sm font-bold text-white rounded-full bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Generating Reset Token...' : 'Request Reset Token'}
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`w-full min-h-[40px] text-xs font-semibold cursor-pointer ${
                isDarkArena
                  ? 'text-slate-300 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Back to Sign In
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label htmlFor="reset-token" className={`${labelClass} mb-1.5`}>
                <KeyRound className="w-4 h-4 text-[#FF6B00]" />
                <span>Reset Token</span>
              </label>
              <input
                id="reset-token"
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className={`${inputClass} text-xs font-mono`}
              />
            </div>
            <div>
              <label htmlFor="reset-password" className={`${labelClass} mb-1.5`}>
                New Password (min 6 chars)
              </label>
              <input
                id="reset-password"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] px-4 py-2.5 text-sm font-bold text-white rounded-full bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Updating Password...' : 'Set New Password'}
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`w-full min-h-[40px] text-xs font-semibold cursor-pointer ${
                isDarkArena
                  ? 'text-slate-300 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cancel
            </button>
          </form>
        )}

        <p
          className={`text-[13px] text-center pt-1 ${
            isDarkArena ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          New to MaidanLive?{' '}
          <Link to={registerLinkTo} className="font-bold text-[#FF6B00] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthHeroShell>
  );
}

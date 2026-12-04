import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, AtSign, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import { authService } from '../../services/auth/authService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { BrandLogo } from '../../components/common/BrandLogo.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { resolveConfiguredDefaultRoute } from '../../utils/defaultTab.ts';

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

export function CustomerRegisterPage() {
  const { customerUser, registerCustomer } = useAuth();
  const { theme } = useCustomerTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get('next'));
  const rawNext = searchParams.get('next');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [favoriteSport, setFavoriteSport] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'available' | 'taken' | 'invalid'
  >('idle');
  const [usernameFeedback, setUsernameFeedback] = useState<string>('');
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);
  const latestQueryRef = useRef<string>('');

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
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

    try {
      setLoading(true);
      setError(null);
      await registerCustomer({
        name,
        username: clientCheck.normalized,
        email,
        password,
        phone: phone.trim() || undefined,
        favoriteSport,
        city: city.trim() || undefined,
      });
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

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div>
          <div className="mb-4">
            <BrandLogo themeTone={theme} size="md" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Create Account</h1>
          <p className="text-sm text-slate-500 mt-1">
            Create your MaidanLive identity to join sports updates, message players, follow teams, and register squads.
          </p>
        </div>

        <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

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
                      className="px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-[11px] font-mono font-bold text-[#EA580C] hover:bg-orange-100"
                    >
                      @{s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
            />
          </div>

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
            disabled={loading || usernameStatus === 'taken' || usernameStatus === 'invalid'}
            className="w-full min-h-[46px] px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? 'Creating account...' : 'Create Account'}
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

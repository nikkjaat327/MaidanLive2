import { useEffect, useState } from 'react';
import { Clock, Loader2 } from 'lucide-react';
import type { SocialAuthProvider } from '../../services/auth/socialAuthService.ts';

interface SocialAuthButtonsProps {
  loadingProvider: SocialAuthProvider | null;
  disabled?: boolean;
  isDarkArena?: boolean;
  onSelect: (provider: SocialAuthProvider) => void;
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function AppleGlyph({ isDarkArena }: { isDarkArena?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`w-[18px] h-[18px] shrink-0 ${isDarkArena ? 'fill-white' : 'fill-[#0F172A]'}`}
      aria-hidden="true"
    >
      <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
  );
}

export function SocialAuthButtons({
  loadingProvider,
  disabled = false,
  isDarkArena = false,
  onSelect,
}: SocialAuthButtonsProps) {
  const [appleComingSoon, setAppleComingSoon] = useState(false);

  useEffect(() => {
    if (!appleComingSoon) return;
    const timer = window.setTimeout(() => setAppleComingSoon(false), 3500);
    return () => window.clearTimeout(timer);
  }, [appleComingSoon]);

  const isBusy = disabled || Boolean(loadingProvider);
  const buttonBase = isDarkArena
    ? 'bg-[#171E2E] border-white/15 text-white hover:bg-[#1E273B]'
    : 'bg-white border-slate-200/90 text-slate-900 hover:bg-slate-50 shadow-[0_1px_3px_rgba(15,23,42,0.05)]';

  function handleGoogleClick() {
    setAppleComingSoon(false);
    onSelect('google');
  }

  function handleAppleClick() {
    setAppleComingSoon(true);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className={`h-px flex-1 ${isDarkArena ? 'bg-white/10' : 'bg-slate-200'}`} />
        <span
          className={`text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap ${
            isDarkArena ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          OR continue with
        </span>
        <div className={`h-px flex-1 ${isDarkArena ? 'bg-white/10' : 'bg-slate-200'}`} />
      </div>

      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleGoogleClick}
            disabled={isBusy}
            aria-label="Continue with Google"
            className={`w-full min-w-0 min-h-[46px] px-3 py-2.5 rounded-xl border text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 overflow-hidden transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer ${buttonBase}`}
          >
            {loadingProvider === 'google' ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#FF6B00] shrink-0" />
            ) : (
              <GoogleGlyph />
            )}
            <span className="truncate">Google</span>
          </button>

          <button
            type="button"
            onClick={handleAppleClick}
            disabled={isBusy}
            aria-label="Apple sign-in coming soon"
            className={`w-full min-w-0 min-h-[46px] px-3 py-2.5 rounded-xl border text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 overflow-hidden transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer ${buttonBase}`}
          >
            <AppleGlyph isDarkArena={isDarkArena} />
            <span className="truncate">Apple</span>
          </button>
        </div>

        {appleComingSoon && (
          <div
            role="status"
            aria-live="polite"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-[12.5px] font-medium flex items-center justify-center gap-2 text-center ${
              isDarkArena
                ? 'bg-[#FF6B00]/12 border-[#FF6B00]/30 text-[#FFB074]'
                : 'bg-orange-50 border-orange-200/90 text-[#C2410C]'
            }`}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span>Sign in with Apple is coming soon. Please use Google or Email.</span>
          </div>
        )}
      </div>
    </div>
  );
}

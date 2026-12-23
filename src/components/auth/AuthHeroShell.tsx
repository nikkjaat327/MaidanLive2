import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AUTH_HERO_JPG_URL,
  AUTH_HERO_WEBP_URL,
  preloadAuthHeroImage,
} from '../../utils/authHeroPreload.ts';

interface AuthHeroShellProps {
  isDarkArena: boolean;
  children: ReactNode;
  maxWidthClass?: string;
}

const INTRO_DELAY_MS = 380;
const TRANSITION_DURATION_MS = 720;
const EASE_CURVE = 'cubic-bezier(0.22, 1, 0.36, 1)';

function readPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function AuthHeroShell({
  isDarkArena,
  children,
  maxWidthClass = 'max-w-[460px]',
}: AuthHeroShellProps) {
  const location = useLocation();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(readPrefersReducedMotion);
  const [introActive, setIntroActive] = useState<boolean>(() => !readPrefersReducedMotion());
  const [cardSettled, setCardSettled] = useState<boolean>(() => readPrefersReducedMotion());

  const cardBgHex = isDarkArena ? '#111726' : '#FFFFFF';
  const pageBgHex = isDarkArena ? '#080C16' : '#F4F6FA';
  const pageBgClass = isDarkArena ? 'bg-[#080C16]' : 'bg-[#F4F6FA]';

  // Always start at the very top of the page when opening Login or Create Account
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    if (document.documentElement) {
      document.documentElement.scrollTop = 0;
    }
    if (document.body) {
      document.body.scrollTop = 0;
    }
  }, [location.pathname]);

  useEffect(() => {
    preloadAuthHeroImage();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Pure GPU-composited choreography: full-screen athletes first, then lift into banner as form glides up
  useEffect(() => {
    if (prefersReducedMotion) {
      setIntroActive(false);
      setCardSettled(true);
      return;
    }

    setIntroActive(true);
    setCardSettled(false);

    let timerId: number | null = null;
    // Double rAF guarantees the initial full-screen frame paints cleanly before transitioning at 120fps
    let innerRafId: number | null = null;
    const outerRafId = window.requestAnimationFrame(() => {
      innerRafId = window.requestAnimationFrame(() => {
        timerId = window.setTimeout(() => {
          setIntroActive(false);
        }, INTRO_DELAY_MS);
      });
    });

    const settleId = window.setTimeout(() => {
      setCardSettled(true);
    }, INTRO_DELAY_MS + TRANSITION_DURATION_MS + 90);

    return () => {
      window.cancelAnimationFrame(outerRafId);
      if (innerRafId !== null) window.cancelAnimationFrame(innerRafId);
      if (timerId !== null) window.clearTimeout(timerId);
      window.clearTimeout(settleId);
    };
  }, [location.pathname, prefersReducedMotion]);

  const sheetTransitionStyle: CSSProperties = prefersReducedMotion
    ? { transform: 'translate3d(0, 0, 0)', opacity: 1 }
    : {
        transform: introActive ? 'translate3d(0, 100vh, 0)' : 'translate3d(0, 0, 0)',
        opacity: introActive ? 0.94 : 1,
        transition: `transform ${TRANSITION_DURATION_MS}ms ${EASE_CURVE}, opacity ${Math.round(
          TRANSITION_DURATION_MS * 0.55,
        )}ms ease-out`,
        willChange: cardSettled ? 'auto' : 'transform, opacity',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      };

  const heroImageStyle: CSSProperties = prefersReducedMotion
    ? { transform: 'translate3d(0, -6%, 0) scale3d(1, 1, 1)' }
    : {
        transform: introActive
          ? 'translate3d(0, 0, 0) scale3d(1.045, 1.045, 1)'
          : 'translate3d(0, -7%, 0) scale3d(1, 1, 1)',
        transition: `transform ${TRANSITION_DURATION_MS}ms ${EASE_CURVE}`,
        willChange: cardSettled ? 'auto' : 'transform',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      };

  const fadeCurtainStyle: CSSProperties = prefersReducedMotion
    ? { transform: 'translate3d(0, 0, 0)', opacity: 1 }
    : {
        transform: introActive ? 'translate3d(0, 32%, 0)' : 'translate3d(0, 0, 0)',
        opacity: introActive ? 0 : 1,
        transition: `transform ${TRANSITION_DURATION_MS}ms ${EASE_CURVE}, opacity ${Math.round(
          TRANSITION_DURATION_MS * 0.72,
        )}ms ${EASE_CURVE}`,
        willChange: cardSettled ? 'auto' : 'transform, opacity',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      };

  return (
    <div
      className={`relative min-h-[calc(100vh-3rem)] md:min-h-[calc(100vh-3.5rem)] w-full overflow-x-clip ${
        cardSettled ? '' : 'overflow-y-clip max-h-[calc(100dvh-3rem)] md:max-h-[calc(100dvh-3.5rem)]'
      } ${pageBgClass}`}
    >
      {/* Fixed constant-height hero backdrop — zero layout/height/object-position animations */}
      <div
        aria-hidden="true"
        className={`fixed inset-x-0 top-[calc(3rem+env(safe-area-inset-top,0px))] md:top-[calc(3.5rem+env(safe-area-inset-top,0px))] bottom-0 z-0 pointer-events-none overflow-hidden ${pageBgClass}`}
      >
        <picture className="block absolute inset-0 w-full h-full">
          <source srcSet={AUTH_HERO_WEBP_URL} type="image/webp" />
          <img
            src={AUTH_HERO_JPG_URL}
            alt=""
            width={1200}
            height={670}
            style={heroImageStyle}
            className="block w-full h-full object-cover object-[50%_26%] sm:object-[50%_34%] lg:object-[50%_38%]"
            loading="eager"
            decoding="async"
            fetchPriority="high"
          />
        </picture>

        {/* Subtle top depth vignette right under the sticky header */}
        <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#060B18]/40 to-transparent" />

        {/* Gentle dark vignette while full-screen so players pop cleanly */}
        <div
          style={{
            opacity: introActive ? 1 : 0,
            transition: prefersReducedMotion
              ? 'none'
              : `opacity ${Math.round(TRANSITION_DURATION_MS * 0.7)}ms ${EASE_CURVE}`,
          }}
          className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(6,11,24,0)_35%,rgba(6,11,24,0.45)_100%)]"
        />

        {/* GPU-composited fade + solid page curtain rising smoothly under the top banner area */}
        <div
          style={fadeCurtainStyle}
          className="absolute inset-x-0 top-[145px] min-[420px]:top-[168px] sm:top-[215px] md:top-[260px] lg:top-[290px] bottom-[-20vh] flex flex-col"
        >
          <div
            className="h-[115px] min-[420px]:h-[120px] sm:h-[135px] md:h-[150px] lg:h-[160px] w-full shrink-0"
            style={{
              background: isDarkArena
                ? 'linear-gradient(180deg, rgba(8,12,22,0) 0%, rgba(8,12,22,0.34) 38%, rgba(8,12,22,0.78) 72%, rgba(8,12,22,1) 100%)'
                : 'linear-gradient(180deg, rgba(244,246,250,0) 0%, rgba(244,246,250,0.34) 38%, rgba(244,246,250,0.78) 72%, rgba(244,246,250,1) 100%)',
            }}
          />
          <div className="flex-1 w-full -mt-px" style={{ backgroundColor: pageBgHex }} />
        </div>
      </div>

      {/* Scrollable form sheet that glides up frame-locked at 120fps without expensive filter drop-shadow */}
      <div
        className={`relative z-10 ${maxWidthClass} mx-auto px-3 sm:px-4 pt-[192px] min-[420px]:pt-[212px] sm:pt-[258px] md:pt-[290px] lg:pt-[315px] pb-12`}
      >
        <div key={location.pathname} style={sheetTransitionStyle}>
          {/* Seamless peaked convex arch top crest */}
          <svg
            viewBox="0 0 400 32"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="block w-full h-[26px] sm:h-[30px] -mb-px pointer-events-none"
          >
            <path
              d="M0,32 Q0,18 22,15 Q150,1 200,1 Q250,1 378,15 Q400,18 400,32 Z"
              fill={cardBgHex}
            />
          </svg>

          <div
            className={`rounded-b-[28px] px-5 sm:px-7 pt-1 pb-7 sm:pb-8 ${
              isDarkArena
                ? 'bg-[#111726] border-x border-b border-white/10 shadow-[0_18px_40px_rgba(0,0,0,0.45)]'
                : 'bg-white border-x border-b border-slate-200/70 shadow-[0_14px_30px_rgba(15,23,42,0.1)]'
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

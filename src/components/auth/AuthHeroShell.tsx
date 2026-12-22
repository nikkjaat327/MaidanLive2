import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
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

const INTRO_DELAY_MS = 530;
const TRANSITION_DURATION_S = 0.87;
const EASE_CURVE = [0.22, 1, 0.36, 1] as const;

export function AuthHeroShell({
  isDarkArena,
  children,
  maxWidthClass = 'max-w-[460px]',
}: AuthHeroShellProps) {
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const [introActive, setIntroActive] = useState<boolean>(() => !prefersReducedMotion);
  const [cardSettled, setCardSettled] = useState<boolean>(() => Boolean(prefersReducedMotion));

  const cardBgHex = isDarkArena ? '#111726' : '#FFFFFF';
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

  // Choreograph: full-screen centered athletes first, then smoothly lift into top banner as form enters
  useEffect(() => {
    if (prefersReducedMotion) {
      setIntroActive(false);
      setCardSettled(true);
      return;
    }

    setIntroActive(true);
    setCardSettled(false);

    let timerId: number | null = null;
    const rafId = window.requestAnimationFrame(() => {
      timerId = window.setTimeout(() => {
        setIntroActive(false);
      }, INTRO_DELAY_MS);
    });

    const settleFallbackId = window.setTimeout(() => {
      setCardSettled(true);
    }, INTRO_DELAY_MS + TRANSITION_DURATION_S * 1000 + 80);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearTimeout(timerId);
      window.clearTimeout(settleFallbackId);
    };
  }, [location.pathname, prefersReducedMotion]);

  return (
    <div
      className={`relative min-h-[calc(100vh-3rem)] md:min-h-[calc(100vh-3.5rem)] w-full overflow-x-clip ${
        cardSettled ? '' : 'overflow-y-clip max-h-[calc(100dvh-3rem)] md:max-h-[calc(100dvh-3.5rem)]'
      } ${pageBgClass}`}
    >
      {/* Fixed non-scrolling stadium hero backdrop — fills screen first, then settles smoothly into top banner */}
      <div
        aria-hidden="true"
        className={`fixed inset-x-0 top-[calc(3rem+env(safe-area-inset-top,0px))] md:top-[calc(3.5rem+env(safe-area-inset-top,0px))] bottom-0 z-0 pointer-events-none flex flex-col overflow-hidden ${pageBgClass}`}
      >
        <div
          className={`relative w-full shrink-0 overflow-hidden transition-[height] duration-[870ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${pageBgClass} ${
            introActive
              ? 'h-full'
              : 'h-[250px] min-[420px]:h-[275px] sm:h-[340px] md:h-[400px] lg:h-[440px]'
          }`}
        >
          <picture className="block w-full h-full">
            <source srcSet={AUTH_HERO_WEBP_URL} type="image/webp" />
            <img
              src={AUTH_HERO_JPG_URL}
              alt=""
              width={1200}
              height={670}
              className={`block w-full h-full object-cover transition-[object-position,transform] duration-[870ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                introActive
                  ? 'object-center scale-[1.03]'
                  : 'object-[50%_24%] sm:object-[50%_34%] lg:object-[50%_38%] scale-100'
              }`}
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
          </picture>

          {/* Subtle top depth vignette right under the sticky header */}
          <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#060B18]/40 to-transparent" />

          {/* Gentle dark vignette while full-screen so players pop cleanly */}
          <div
            className={`absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(6,11,24,0)_35%,rgba(6,11,24,0.45)_100%)] transition-opacity duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              introActive ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Seamless bottom fade overlapping past the bottom subpixel edge to eliminate any 1px seam line */}
          <div
            className={`absolute -inset-x-px -top-px -bottom-[3px] transition-opacity duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              introActive ? 'opacity-0' : 'opacity-100'
            } ${
              isDarkArena
                ? 'bg-[linear-gradient(180deg,rgba(8,12,22,0)_0%,rgba(8,12,22,0)_50%,rgba(8,12,22,0.28)_66%,rgba(8,12,22,0.65)_79%,rgba(8,12,22,0.92)_89%,rgba(8,12,22,1)_96%,rgba(8,12,22,1)_100%)]'
                : 'bg-[linear-gradient(180deg,rgba(244,246,250,0)_0%,rgba(244,246,250,0)_50%,rgba(244,246,250,0.28)_66%,rgba(244,246,250,0.65)_79%,rgba(244,246,250,0.92)_89%,rgba(244,246,250,1)_96%,rgba(244,246,250,1)_100%)]'
            }`}
          />
        </div>

        {/* Continuous solid page background below the hero banner */}
        <div className={`w-full flex-1 -mt-[2px] ${pageBgClass}`} />
      </div>

      {/* Scrollable form sheet that always glides up from the bottom edge */}
      <div
        className={`relative z-10 ${maxWidthClass} mx-auto px-3 sm:px-4 pt-[192px] min-[420px]:pt-[212px] sm:pt-[258px] md:pt-[290px] lg:pt-[315px] pb-12`}
      >
        <motion.div
          key={location.pathname}
          initial={prefersReducedMotion ? false : { y: '100vh', opacity: 0.98 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{
            delay: INTRO_DELAY_MS / 1000,
            duration: TRANSITION_DURATION_S,
            ease: EASE_CURVE,
          }}
          onAnimationComplete={() => setCardSettled(true)}
          className={
            isDarkArena
              ? 'drop-shadow-[0_20px_48px_rgba(0,0,0,0.55)] will-change-transform'
              : 'drop-shadow-[0_14px_34px_rgba(15,23,42,0.12)] will-change-transform'
          }
        >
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
                ? 'bg-[#111726] border-x border-b border-white/10'
                : 'bg-white border-x border-b border-slate-200/70'
            }`}
          >
            {children}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

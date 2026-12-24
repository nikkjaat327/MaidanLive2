import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AUTH_HERO_PORTRAIT_URL,
  AUTH_HERO_WIDE_URL,
  preloadAuthHeroImage,
} from '../../utils/authHeroPreload.ts';

interface AuthHeroShellProps {
  isDarkArena: boolean;
  children: ReactNode;
  maxWidthClass?: string;
}

const INTRO_DELAY_MS = 450;
const TRANSITION_DURATION_MS = 1450;
const EASE_CURVE = 'cubic-bezier(0.32, 0.72, 0.18, 1)';

const PORTRAIT_ASPECT = 768 / 1376; // 9:16 full-body athletes
const WIDE_ASPECT = 1200 / 896; // 4:3 full-body athletes

function readPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface HeroMotion {
  introScale: number;
  settledOffsetY: number;
}

function computeHeroMotion(): HeroMotion {
  if (typeof window === 'undefined') {
    return { introScale: 1.03, settledOffsetY: -64 };
  }
  const vpW = Math.max(320, window.innerWidth);
  const headerH = vpW >= 768 ? 56 : 48;
  const vpH = Math.max(400, window.innerHeight - headerH);
  const isWideLandscape = vpW >= 640 && vpW >= vpH;

  // Compute actual rendered height under w-full h-full object-cover
  const imgAspect = isWideLandscape ? WIDE_ASPECT : PORTRAIT_ASPECT;
  const renderedH = Math.max(vpH, vpW / imgAspect);

  // Position the top of the cricket helmet cleanly ~14px below the sticky header
  // so all 4 athletes' faces, necks, and upper shoulders sit high above the card crest
  const helmetTopRatio = isWideLandscape ? 0.13 : 0.175;
  const helmetY = renderedH * helmetTopRatio;
  const desiredHelmetTop = vpW >= 768 ? 16 : 12;
  const maxShift = Math.round(renderedH * 0.22);
  const settledOffsetY = -Math.min(maxShift, Math.max(0, Math.round(helmetY - desiredHelmetTop)));

  return {
    introScale: 1.03,
    settledOffsetY,
  };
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
  const [heroMotion, setHeroMotion] = useState<HeroMotion>(computeHeroMotion);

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
    if (typeof window === 'undefined') return;
    const onResize = () => setHeroMotion(computeHeroMotion());
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Single continuous GPU-composited choreography locked 1:1 with the rising form sheet
  useEffect(() => {
    if (prefersReducedMotion) {
      setIntroActive(false);
      setCardSettled(true);
      return;
    }

    setHeroMotion(computeHeroMotion());
    setIntroActive(true);
    setCardSettled(false);

    let timerId: number | null = null;
    // Double rAF guarantees the full-screen frame paints cleanly before beginning the slow glide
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
    }, INTRO_DELAY_MS + TRANSITION_DURATION_MS + 80);

    return () => {
      window.cancelAnimationFrame(outerRafId);
      if (innerRafId !== null) window.cancelAnimationFrame(innerRafId);
      if (timerId !== null) window.clearTimeout(timerId);
      window.clearTimeout(settleId);
    };
  }, [location.pathname, prefersReducedMotion]);

  // Synchronized 1450ms glide: form sheet, full-width fixed hero image, and bottom gradient curtain
  const sheetTransitionStyle: CSSProperties = prefersReducedMotion
    ? { transform: 'translate3d(0, 0, 0)' }
    : {
        transform: introActive ? 'translate3d(0, 100vh, 0)' : 'translate3d(0, 0, 0)',
        transition: `transform ${TRANSITION_DURATION_MS}ms ${EASE_CURVE}`,
        willChange: cardSettled ? 'auto' : 'transform',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      };

  const singleHeroImageStyle: CSSProperties = prefersReducedMotion
    ? {
        transformOrigin: 'center top',
        transform: `translate3d(0, ${heroMotion.settledOffsetY}px, 0) scale3d(1, 1, 1)`,
      }
    : {
        transformOrigin: 'center top',
        transform: introActive
          ? `translate3d(0, 0, 0) scale3d(${heroMotion.introScale}, ${heroMotion.introScale}, 1)`
          : `translate3d(0, ${heroMotion.settledOffsetY}px, 0) scale3d(1, 1, 1)`,
        transition: `transform ${TRANSITION_DURATION_MS}ms ${EASE_CURVE}`,
        willChange: cardSettled ? 'auto' : 'transform',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      };

  const fadeCurtainStyle: CSSProperties = prefersReducedMotion
    ? { transform: 'translate3d(0, 0, 0)', opacity: 1 }
    : {
        transform: introActive ? 'translate3d(0, 100vh, 0)' : 'translate3d(0, 0, 0)',
        opacity: introActive ? 0 : 1,
        transition: `transform ${TRANSITION_DURATION_MS}ms ${EASE_CURVE}, opacity ${Math.round(
          TRANSITION_DURATION_MS * 0.65,
        )}ms ${EASE_CURVE}`,
        willChange: cardSettled ? 'auto' : 'transform, opacity',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      };

  // Feather the actual image pixels near the bottom edge so legs/turf melt seamlessly into pageBgHex
  const imageBottomMask: CSSProperties | undefined = introActive
    ? undefined
    : {
        WebkitMaskImage:
          'linear-gradient(to bottom, #000 0%, #000 72%, rgba(0,0,0,0.78) 84%, rgba(0,0,0,0.32) 94%, rgba(0,0,0,0) 100%)',
        maskImage:
          'linear-gradient(to bottom, #000 0%, #000 72%, rgba(0,0,0,0.78) 84%, rgba(0,0,0,0.32) 94%, rgba(0,0,0,0) 100%)',
      };

  const bottomFadeGradient = isDarkArena
    ? 'linear-gradient(180deg, rgba(8,12,22,0) 0%, rgba(8,12,22,0.3) 38%, rgba(8,12,22,0.72) 72%, rgba(8,12,22,0.95) 90%, rgba(8,12,22,1) 100%)'
    : 'linear-gradient(180deg, rgba(244,246,250,0) 0%, rgba(244,246,250,0.28) 38%, rgba(244,246,250,0.72) 72%, rgba(244,246,250,0.95) 90%, rgba(244,246,250,1) 100%)';

  return (
    <div
      className={`relative min-h-[calc(100vh-3rem)] md:min-h-[calc(100vh-3.5rem)] w-full overflow-x-clip ${
        cardSettled ? '' : 'overflow-y-clip max-h-[calc(100dvh-3rem)] md:max-h-[calc(100dvh-3.5rem)]'
      } ${pageBgClass}`}
    >
      {/* Fixed 100% width x 100% height hero stage pinned under the sticky header so the form scrolls smoothly over it */}
      <div
        aria-hidden="true"
        className={`fixed inset-x-0 top-12 md:top-14 bottom-0 z-0 pointer-events-none overflow-hidden ${
          introActive ? 'bg-[#040B1B]' : pageBgClass
        }`}
        style={{
          transition: prefersReducedMotion
            ? 'none'
            : `background-color ${Math.round(TRANSITION_DURATION_MS * 0.7)}ms ${EASE_CURVE}`,
        }}
      >
        {/* Single continuous 100%-width x 100%-height full-body (head-to-toe) hero image */}
        <div
          className="relative w-full h-full overflow-visible"
          style={singleHeroImageStyle}
        >
          <picture
            className="block w-full h-full overflow-hidden"
            style={imageBottomMask}
          >
            <source
              media="(min-width: 640px) and (orientation: landscape)"
              srcSet={AUTH_HERO_WIDE_URL}
            />
            <img
              src={AUTH_HERO_PORTRAIT_URL}
              alt=""
              width={768}
              height={1376}
              className="block w-full h-full object-cover object-top"
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
          </picture>
        </div>

        {/* Subtle top depth vignette right under the sticky header */}
        <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#040B1B]/45 to-transparent" />

        {/* Full-width seamless bottom fade curtain sitting low so full legs/shoes remain visible beside the form */}
        <div
          style={fadeCurtainStyle}
          className="absolute inset-x-0 top-[68%] sm:top-[72%] md:top-[76%] bottom-0 flex flex-col"
        >
          <div className="flex-1 w-full" style={{ background: bottomFadeGradient }} />
        </div>
      </div>

      {/* Scrollable form sheet scrolling smoothly over the fixed hero image */}
      <div
        className={`relative z-10 ${maxWidthClass} mx-auto px-3 sm:px-4 pt-[178px] min-[400px]:pt-[196px] min-[460px]:pt-[224px] sm:pt-[260px] md:pt-[286px] lg:pt-[300px] pb-12`}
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

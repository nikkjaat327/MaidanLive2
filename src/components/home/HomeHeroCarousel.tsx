import { memo, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Play, Radio, Trophy } from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../../constants/sports.ts';
import { LiveStreamData } from '../../types/index.ts';
import {
  getNextYouTubeThumbnailFallback,
  resolveStreamThumbnailUrl,
} from '../../utils/youtube.ts';
import { MatchStatusBadge } from '../common/MatchStatusBadge.tsx';
import { TeamAvatar } from '../common/TeamAvatar.tsx';
import { PWAInstallButton } from '../common/PWAInstallButton.tsx';
import { formatCompactCount, getHeroScoreParts, getSportLabel } from './homeHelpers.tsx';

interface HomeHeroCarouselProps {
  loading: boolean;
  heroBannerUrl: string;
  heroMatchSlides: LiveStreamData[];
  isDarkArena: boolean;
  spoilerFree: boolean;
  t: (key: string, fallback?: string) => string;
}

const AUTO_SCROLL_INTERVAL_MS = 6500;

export const HomeHeroCarousel = memo(function HomeHeroCarousel({
  loading,
  heroBannerUrl,
  heroMatchSlides,
  isDarkArena,
  spoilerFree,
  t,
}: HomeHeroCarouselProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [pageHidden, setPageHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden,
  );
  const [reducedMotion, setReducedMotion] = useState(false);
  const heroScrollRef = useRef<HTMLDivElement | null>(null);
  const heroIndexRef = useRef(0);
  const scrollRafRef = useRef<number | null>(null);
  heroIndexRef.current = heroIndex;

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setHeroImgFailed(false);
  }, [heroBannerUrl]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) {
      setReducedMotion(mq.matches);
      const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener?.('change', onChange);
      return () => mq.removeEventListener?.('change', onChange);
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => setPageHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const totalSlides = 1 + heroMatchSlides.length;

  useEffect(() => {
    if (heroIndex >= totalSlides) {
      setHeroIndex(0);
    }
  }, [heroIndex, totalSlides]);

  useEffect(() => {
    if (loading || totalSlides <= 1 || hoverPaused || manualPaused || pageHidden || reducedMotion) {
      return;
    }
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => {
        const next = (prev + 1) % totalSlides;
        const container = heroScrollRef.current;
        if (container) {
          container.scrollTo({
            left: next * (container.clientWidth || 0),
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, AUTO_SCROLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [loading, totalSlides, hoverPaused, manualPaused, pageHidden, reducedMotion]);

  if (loading) {
    return (
      <div
        className={`h-[220px] sm:h-[270px] sm:rounded-2xl animate-pulse border-y sm:border ${
          isDarkArena ? 'bg-[#121927] border-white/10' : 'bg-slate-200/70 border-slate-200'
        }`}
      />
    );
  }

  return (
    <section
      aria-label={t('home.featuredBroadcasts', 'Featured Broadcasts')}
      className="space-y-2.5"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocusCapture={() => setHoverPaused(true)}
      onBlurCapture={() => setHoverPaused(false)}
      onTouchStart={() => setManualPaused(true)}
      onPointerDown={() => setManualPaused(true)}
    >
      <div
        ref={heroScrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (scrollRafRef.current !== null) return;
          scrollRafRef.current = window.requestAnimationFrame(() => {
            scrollRafRef.current = null;
            const width = el.clientWidth || 1;
            const nextIdx = Math.round(el.scrollLeft / width);
            if (
              nextIdx !== heroIndexRef.current &&
              nextIdx >= 0 &&
              nextIdx < totalSlides
            ) {
              heroIndexRef.current = nextIdx;
              setHeroIndex(nextIdx);
            }
          });
        }}
        className="flex overflow-x-auto snap-x snap-mandatory overscroll-x-contain no-scrollbar sm:rounded-2xl sm:shadow-lg sm:shadow-slate-950/10 sm:ring-1 sm:ring-black/5"
      >
        {/* Slide 0: Grassroots Welcome Banner */}
        {(() => {
          const liveSlides = heroMatchSlides.filter((s) => s.status === 'LIVE');
          const featuredSlide = liveSlides[0] || heroMatchSlides[0] || null;
          const totalLiveViewers = liveSlides.reduce(
            (sum, s) =>
              sum +
              (typeof s.activeViewers === 'number' && s.viewerCountVisibility === 'public'
                ? s.activeViewers
                : 0),
            0,
          );
          const hasLive = liveSlides.length > 0;
          const featuredMeta = featuredSlide
            ? [featuredSlide.roundName, getSportLabel(featuredSlide.gameName, t)]
                .filter(Boolean)
                .join(' · ')
            : '';

          return (
            <div className="w-full shrink-0 snap-center relative min-h-[228px] sm:min-h-[268px] lg:min-h-[296px] bg-[#0B101B] text-white sm:rounded-2xl overflow-hidden border-y sm:border border-white/10 flex items-center">
              <img
                src={!heroImgFailed ? heroBannerUrl : HERO_BANNER_IMAGE}
                alt="Community sports ground under evening floodlights"
                referrerPolicy="no-referrer"
                fetchPriority="high"
                decoding="async"
                onError={() => {
                  if (!heroImgFailed && heroBannerUrl !== HERO_BANNER_IMAGE) {
                    setHeroImgFailed(true);
                  }
                }}
                className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#090E19] via-[#090E19]/92 via-42% to-[#090E19]/20" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080C16]/85 via-transparent to-[#080C16]/35" />

              <div className="relative px-4 py-4 sm:px-7 sm:py-6 w-full">
                <div className="max-w-[540px] space-y-2 sm:space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {hasLive ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#DC2626] text-white text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider shadow-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        <span>
                          {totalLiveViewers > 0
                            ? `${t('broadcast.live', 'LIVE')} · ${formatCompactCount(totalLiveViewers)} ${t('broadcast.watchingUpper', 'WATCHING')}`
                            : `${t('broadcast.live', 'LIVE')} · ${liveSlides.length} ${liveSlides.length === 1 ? 'MATCH' : 'MATCHES'}`}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF6B00]/20 border border-[#FF6B00]/45 text-[#FF9B54] text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider">
                        <Radio className="w-3 h-3" />
                        <span>{t('home.liveAndHighlights', 'LIVE & HIGHLIGHTS')}</span>
                      </span>
                    )}
                  </div>

                  <p className="text-[10px] sm:text-xs font-extrabold text-[#FF6B00] tracking-[0.08em] uppercase pt-0.5">
                    {t('hero.badge')}
                  </p>

                  <h1 className="font-display text-[1.35rem] sm:text-[1.9rem] lg:text-[2.3rem] font-black uppercase tracking-tight leading-[1.06] text-balance">
                    {t('hero.title')}
                  </h1>

                  <p className="text-[11px] sm:text-sm text-slate-300/95 leading-snug max-w-md line-clamp-2">
                    {t('hero.subtitle')}
                  </p>

                  {featuredSlide && (
                    <p className="text-[11px] sm:text-xs font-medium text-slate-200 truncate pt-0.5">
                      <span className="font-extrabold uppercase tracking-wide text-white">
                        {featuredSlide.teamAName || 'Team A'} vs {featuredSlide.teamBName || 'Team B'}
                      </span>
                      {featuredMeta ? (
                        <span className="text-slate-300/90"> · {featuredMeta}</span>
                      ) : null}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1.5">
                    <Link
                      to="/live"
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#EF4444] to-[#EA580C] rounded-xl hover:from-[#DC2626] hover:to-[#C2410C] transition-colors shadow-md shadow-orange-950/40"
                    >
                      <span>{t('hero.watchLive')}</span>
                      <Play className="w-3.5 h-3.5 fill-white" />
                    </Link>
                    <Link
                      to="/tournaments"
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#131B2A]/85 border border-white/25 rounded-xl hover:bg-white/15 transition-colors backdrop-blur-xs"
                    >
                      <span>{t('hero.browseTournaments')}</span>
                      <Trophy className="w-3.5 h-3.5 text-[#FBBF24]" />
                    </Link>
                    <div className="hidden sm:inline-flex">
                      <PWAInstallButton />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Slides 1+: Live or Featured Highlight Matches */}
        {heroMatchSlides.map((stream) => {
          const isHighlight = stream.status !== 'LIVE';
          const hideScore = spoilerFree && isHighlight;
          const thumbUrl =
            resolveStreamThumbnailUrl(stream, isHighlight) ||
            (!heroImgFailed ? heroBannerUrl : HERO_BANNER_IMAGE);
          const displayTitle =
            stream.matchTitle ||
            `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`;
          const scoreParts = getHeroScoreParts(stream, {
            yetToBatLabel: t('home.yetToBat', 'Yet to bat'),
            hideScore,
            hiddenLabel: t('home.scoreHidden', 'Score Hidden'),
          });
          const showViewers =
            !isHighlight &&
            typeof stream.activeViewers === 'number' &&
            stream.viewerCountVisibility === 'public';
          const highlightViews = stream.replayViewsCount ?? stream.totalViewsCount ?? 0;
          const targetUrl =
            isHighlight && (stream.replayVideoId || stream.replayPublished)
              ? `/live/${stream.id}?mode=replay`
              : `/live/${stream.id}`;

          return (
            <Link
              key={stream.id}
              to={targetUrl}
              className="w-full shrink-0 snap-center relative min-h-[210px] sm:min-h-[258px] lg:min-h-[285px] bg-[#0B101B] text-white sm:rounded-2xl overflow-hidden border-y sm:border border-white/10 flex flex-col justify-between p-4 sm:p-5 group"
            >
              <img
                src={thumbUrl}
                alt={displayTitle}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  const nextYt = getNextYouTubeThumbnailFallback(e.currentTarget.src);
                  if (nextYt) {
                    e.currentTarget.src = nextYt;
                    return;
                  }
                  if (e.currentTarget.src !== HERO_BANNER_IMAGE) {
                    e.currentTarget.src = HERO_BANNER_IMAGE;
                  }
                }}
                className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-[1.02] transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#080C16]/90 via-[#080C16]/45 to-[#080C16]/25" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080C16] via-transparent to-[#080C16]/30" />

              {/* Top Row */}
              <div className="relative flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isHighlight ? (
                    <span className="px-2 py-0.5 rounded-md bg-[#FF6B00] text-white text-[10px] font-bold uppercase tracking-wider">
                      {t('home.highlightBadge', 'HIGHLIGHT')}
                    </span>
                  ) : (
                    <MatchStatusBadge stream={stream} score={stream.score} dark compact />
                  )}
                  {(showViewers || (isHighlight && highlightViews > 0)) && (
                    <span className="inline-flex items-center gap-1 text-slate-200 font-mono text-[11px] font-semibold tabular-nums">
                      <Eye className="w-3 h-3 text-slate-300" />
                      <span>
                        {formatCompactCount(showViewers ? stream.activeViewers : highlightViews)}
                      </span>
                    </span>
                  )}
                </div>
                {stream.gameName && (
                  <span className="text-[11px] font-semibold text-slate-200/90 uppercase tracking-wide">
                    {getSportLabel(stream.gameName, t)}
                  </span>
                )}
              </div>

              {/* Middle Row */}
              <div className="relative flex items-center justify-between gap-3 my-2.5 sm:my-4">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-display text-lg sm:text-xl font-bold text-white truncate leading-snug">
                    {stream.tournamentName || getSportLabel(stream.gameName, t) || 'MaidanLive'}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-200 truncate">{displayTitle}</p>
                </div>
                <span
                  aria-label={isHighlight ? t('home.browseReplays', 'Browse Replays') : t('hero.watchLive', 'Watch Live')}
                  className="w-12 h-12 rounded-full bg-black/50 border border-white/80 text-white flex items-center justify-center shrink-0 group-hover:bg-[#FF6B00] group-hover:border-[#FF6B00] transition-colors shadow-lg"
                >
                  <Play className="w-5 h-5 fill-white ml-0.5" />
                </span>
              </div>

              {/* Bottom Scoreboard Strip */}
              <div className="relative bg-[#0B111D]/92 border border-white/10 rounded-xl px-3 py-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <TeamAvatar name={stream.teamAName || 'Team A'} logoUrl={stream.teamALogo} size="sm" />
                  <div className="min-w-0">
                    <p className="text-[11px] sm:text-xs font-semibold text-slate-200 truncate">
                      {stream.teamAName || 'Team A'}
                    </p>
                    <p className="font-mono tabular-nums text-sm sm:text-base font-extrabold text-white truncate">
                      {scoreParts.masked ? (
                        <span className="inline-flex items-center gap-1 text-xs font-sans font-semibold text-orange-200">
                          <EyeOff className="w-3 h-3" />
                          {t('home.scoreHidden', 'Score Hidden')}
                        </span>
                      ) : (
                        <>
                          {scoreParts.teamAText}
                          {scoreParts.teamASub && (
                            <span className="ml-1.5 font-sans font-normal text-[11px] text-slate-400">
                              {scoreParts.teamASub}
                            </span>
                          )}
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="h-8 w-px bg-white/15 shrink-0" aria-hidden="true" />

                <div className="flex items-center justify-end gap-2.5 min-w-0 text-right">
                  <div className="min-w-0">
                    <p className="text-[11px] sm:text-xs font-semibold text-slate-200 truncate">
                      {stream.teamBName || 'Team B'}
                    </p>
                    <p className="font-mono tabular-nums text-sm sm:text-base font-extrabold text-white truncate">
                      {scoreParts.masked ? (
                        <span className="text-xs font-sans font-medium text-slate-400">vs</span>
                      ) : (
                        <>
                          {scoreParts.teamBText}
                          {scoreParts.teamBSub && (
                            <span className="ml-1.5 font-sans font-normal text-[11px] text-slate-400">
                              {scoreParts.teamBSub}
                            </span>
                          )}
                        </>
                      )}
                    </p>
                  </div>
                  <TeamAvatar name={stream.teamBName || 'Team B'} logoUrl={stream.teamBLogo} size="sm" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {totalSlides > 1 && (
        <div
          className="flex items-center justify-center gap-0.5"
          role="tablist"
          aria-label={t('home.featuredBroadcasts', 'Featured Broadcasts')}
        >
          {Array.from({ length: totalSlides }).map((_, idx) => (
            <button
              key={`hero-dot-${idx}`}
              type="button"
              role="tab"
              aria-label={
                idx === 0
                  ? t('home.welcomeBanner', 'Welcome banner')
                  : `${t('home.featuredMatch', 'Featured match')} ${idx}`
              }
              aria-selected={heroIndex === idx}
              onClick={() => {
                setManualPaused(true);
                setHeroIndex(idx);
                heroScrollRef.current?.scrollTo({
                  left: idx * (heroScrollRef.current.clientWidth || 0),
                  behavior: 'smooth',
                });
              }}
              className="min-w-[28px] min-h-[28px] flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] rounded-lg"
            >
              <span
                className={`block h-1.5 rounded-full transition-all ${
                  heroIndex === idx
                    ? 'w-5 bg-[#FF6B00]'
                    : isDarkArena
                    ? 'w-1.5 bg-slate-600/80'
                    : 'w-1.5 bg-slate-300'
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
});

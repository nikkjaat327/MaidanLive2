import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { BroadcastOverlayConfig } from '../../types/index.ts';
import {
  BROADCAST_EVENT_META,
  normalizeEventAnimationsConfig,
  resolveEventStyleOption,
} from '../../utils/eventAnimations.ts';
import { shouldShowScoreboardTakeover } from '../../utils/overlayConfig.ts';
import type {
  ActiveBroadcastEventItem,
  BroadcastEventPhase,
} from '../../hooks/useBroadcastEventQueue.ts';
import {
  EMBER_OFFSETS,
  getIdleAnimationCss,
  hexToRgba,
  renderPatternBackdrop,
} from './BroadcastEventAnimationLayer.tsx';
import {
  EventBackdropBurstArt,
  EventSportHeroArtwork,
  SlantedBroadcastRibbonBadge,
  StadiumAtmosphereBackdrop,
  getMetallicHeadlineStyle,
} from './EventBroadcastArtwork.tsx';

interface ScoreboardEventTakeoverOverlayProps {
  activeItem?: ActiveBroadcastEventItem | null;
  isExiting?: boolean;
  phase?: BroadcastEventPhase;
  overlayConfig: BroadcastOverlayConfig;
  compact?: boolean;
  isPortrait?: boolean;
  forceShow?: boolean;
  zIndex?: number;
}

/**
 * Floodlit stadium broadcast scoreboard-area takeover graphic.
 * Slides up from bottom to top into the scoreboard slot after the scoreboard
 * slides down, holds for the configured duration, then slides back down to bottom
 * before the scoreboard slides back up to its original position.
 */
export function ScoreboardEventTakeoverOverlay({
  activeItem = null,
  isExiting = false,
  phase,
  overlayConfig,
  compact = false,
  isPortrait = false,
  forceShow = false,
  zIndex = 30,
}: ScoreboardEventTakeoverOverlayProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState<{ width: number; height: number }>({
    width: 640,
    height: 76,
  });

  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;
    const sync = () => {
      if (node.clientWidth > 0 && node.clientHeight > 0) {
        setBoxSize({ width: node.clientWidth, height: node.clientHeight });
      }
    };
    sync();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(sync);
    ro.observe(node);
    return () => ro.disconnect();
  }, [activeItem?.instanceKey]);

  const normalizedRules = useMemo(
    () => normalizeEventAnimationsConfig(overlayConfig?.eventAnimations),
    [overlayConfig?.eventAnimations]
  );

  const takeoverEnabled = forceShow || shouldShowScoreboardTakeover(overlayConfig);
  const resolvedPhase: BroadcastEventPhase =
    phase ?? (activeItem ? (isExiting ? 'event_exit' : 'event_active') : 'idle');
  const shouldRenderTakeover =
    Boolean(activeItem) &&
    takeoverEnabled &&
    (resolvedPhase === 'event_active' || resolvedPhase === 'event_exit');

  if (!shouldRenderTakeover || !activeItem) {
    return null;
  }

  const payload = activeItem.payload;
  const eventKey = payload.eventKey;
  const rule = normalizedRules[eventKey];
  const meta = BROADCAST_EVENT_META[eventKey];
  const styleOpt = resolveEventStyleOption(eventKey, payload.previewStyleId || rule?.styleId);
  if (!rule || !meta || !styleOpt) return null;

  const primaryHex = rule.primaryHex || styleOpt.primaryHex || '#9333EA';
  const secondaryHex = rule.secondaryHex || styleOpt.secondaryHex || '#0F172A';
  const accentHex = rule.accentHex || styleOpt.accentHex || '#22D3EE';
  const borderColorHex = rule.borderColorHex || accentHex;
  const textColorHex = rule.textColorHex || '#FFFFFF';
  const badgeTextColorHex = rule.badgeTextColorHex || '#FFFFFF';
  const subtitleColorHex = rule.subtitleColorHex || '#F1F5F9';

  // Keep inside-scoreboard takeover dense so live score digits never bleed through
  const effectiveOpacity = Math.max(0.94, rule.bgOpacity ?? 0.98);
  const pattern = rule.pattern || styleOpt.pattern || 'radial_rays';
  const idleAnimation = rule.idleAnimation || 'energy_pulse';
  const textAlign = rule.textAlign || 'center';
  const showShockwaves = rule.showShockwaves ?? true;
  const showSparks = rule.showSparks ?? true;
  const showSheen = rule.showSheen ?? true;
  const showStadiumBackdrop = rule.showStadiumBackdrop ?? true;
  const borderWidthPx = Math.max(0, Math.min(4, Math.round(rule.borderWidthPx ?? 2)));

  const headline =
    (rule.customHeadline || '').trim() ||
    styleOpt.headlineOverride ||
    meta.defaultHeadline ||
    '';
  const badgeLabel =
    (rule.customBadgeText || '').trim() ||
    payload.pointsLabel ||
    styleOpt.badgeText ||
    meta.badge ||
    '';
  const subtitle =
    (rule.customSubtitle || '').trim() ||
    payload.subtitle ||
    meta.defaultSubtitle ||
    '';

  const isTightHeight = compact || boxSize.height < 64;
  const isNarrowWidth = isPortrait || boxSize.width < 460;
  const isWideBroadcastBar = boxSize.width >= 820 && !isPortrait;

  // Responsive proportional scaling driven cleanly by Admin rules + container dimensions
  const logoFactor = Math.max(0.65, Math.min(1.35, (rule.logoSizePx || 80) / 80));
  const headlineFactor = Math.max(0.68, Math.min(1.35, (rule.headlineTextSizePx || 42) / 42));
  const badgeFactor = Math.max(0.75, Math.min(1.4, (rule.badgeTextSizePx || 11) / 11));
  const teamFactor = Math.max(0.75, Math.min(1.4, (rule.teamTextSizePx || 11) / 11));
  const subtitleFactor = Math.max(0.75, Math.min(1.35, (rule.subtitleTextSizePx || 12) / 12));

  const maxArtByHeight = Math.max(30, Math.round(boxSize.height * 0.88));
  const baseArt = isNarrowWidth ? 42 : isWideBroadcastBar ? 74 : isTightHeight ? 44 : 60;
  const heroArtSize = Math.max(30, Math.min(maxArtByHeight, Math.round(baseArt * logoFactor)));

  const baseHeadline = isWideBroadcastBar ? 36 : isTightHeight ? 21 : isNarrowWidth ? 20 : 28;
  const maxHeadline = isWideBroadcastBar ? 50 : isTightHeight ? 28 : isNarrowWidth ? 27 : 38;
  const headlineFontPx = Math.round(
    Math.max(16, Math.min(maxHeadline, baseHeadline * headlineFactor))
  );

  const badgeFontPx = Math.round(
    Math.max(8, Math.min(15, (isWideBroadcastBar ? 11.5 : isNarrowWidth ? 9 : 10) * badgeFactor))
  );
  const teamFontPx = Math.round(
    Math.max(8, Math.min(14, (isWideBroadcastBar ? 11 : isNarrowWidth ? 9 : 10) * teamFactor))
  );
  const subtitleFontPx = Math.round(
    Math.max(8, Math.min(14, (isWideBroadcastBar ? 11 : isNarrowWidth ? 9 : 10) * subtitleFactor))
  );

  const padX = Math.max(8, Math.min(36, Math.round((rule.containerPaddingX || 24) * 0.65)));
  const padY = Math.max(3, Math.min(12, Math.round((rule.containerPaddingY || 16) * 0.25)));

  const entryCss = 'mlTakeoverSlideInUp 340ms cubic-bezier(0.16, 1, 0.3, 1) forwards';
  const exitCss = 'mlTakeoverSlideOutDown 320ms cubic-bezier(0.4, 0, 1, 1) forwards';
  const effectiveExiting = resolvedPhase === 'event_exit' || isExiting;

  const metaLine = (
    <div
      style={{
        color: subtitleColorHex,
        fontSize: `${subtitleFontPx}px`,
        lineHeight: 1.15,
      }}
      className={`flex items-center gap-1.5 font-bold uppercase tracking-[0.08em] truncate max-w-full ${
        textAlign === 'center'
          ? 'justify-center'
          : textAlign === 'right'
            ? 'justify-end'
            : 'justify-start'
      }`}
    >
      {payload.teamName && (
        <span
          style={{
            borderColor: hexToRgba(payload.teamColor || accentHex, 0.72),
            fontSize: `${teamFontPx}px`,
          }}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950/75 border font-extrabold uppercase tracking-wider text-white shrink-0"
        >
          <span
            style={{ background: payload.teamColor || accentHex }}
            className="w-1.5 h-1.5 rounded-full shrink-0"
          />
          <span className="truncate max-w-[120px]">{payload.teamName}</span>
        </span>
      )}
      {payload.playerName && (
        <span style={{ color: accentHex }} className="font-extrabold shrink-0">
          {payload.playerName}
        </span>
      )}
      {!isNarrowWidth && subtitle && !payload.playerName && (
        <span className="truncate opacity-85">{subtitle}</span>
      )}
    </div>
  );

  const heroArtNode = (
    <div
      style={{
        animation:
          idleAnimation === 'radar_spin'
            ? 'mlGfxRotateLoop 6s linear infinite'
            : 'mlEventBadgeFloat 1.9s ease-in-out infinite',
      }}
      className="shrink-0 flex items-center justify-center"
    >
      <EventSportHeroArtwork
        eventKey={eventKey}
        primaryHex={primaryHex}
        secondaryHex={secondaryHex}
        accentHex={accentHex}
        sizePx={heroArtSize}
        idPrefix="sbTakeover"
      />
    </div>
  );

  return (
    <div
      ref={hostRef}
      key={activeItem.instanceKey}
      style={{
        zIndex,
        background: `linear-gradient(115deg, ${hexToRgba(secondaryHex, effectiveOpacity)} 0%, ${hexToRgba('#050814', 0.99)} 45%, ${hexToRgba(primaryHex, effectiveOpacity)} 120%)`,
        boxShadow:
          borderWidthPx > 0
            ? `inset 0 0 0 ${borderWidthPx}px ${hexToRgba(borderColorHex, 0.78)}, inset 0 0 28px ${hexToRgba(primaryHex, 0.45)}`
            : `inset 0 0 28px ${hexToRgba(primaryHex, 0.45)}`,
        animation: effectiveExiting ? exitCss : entryCss,
        willChange: 'transform, opacity',
      }}
      className="absolute inset-0 overflow-hidden pointer-events-none select-none flex flex-col justify-between"
      aria-live="polite"
    >
      {/* Stadium Floodlights + Crowd Bowl + Illuminated Turf Strip */}
      {showStadiumBackdrop && (
        <StadiumAtmosphereBackdrop
          primaryHex={primaryHex}
          secondaryHex={secondaryHex}
          accentHex={accentHex}
          compact
        />
      )}

      {/* Sport-Specific Dynamic Burst Frame Behind Headline */}
      <EventBackdropBurstArt
        eventKey={eventKey}
        primaryHex={primaryHex}
        accentHex={accentHex}
        idPrefix="sbTakeoverBurst"
      />

      {/* Pattern Overlay */}
      {renderPatternBackdrop(pattern, primaryHex, accentHex)}

      {/* Optional Shockwave Halo */}
      {showShockwaves && (
        <div
          style={{
            borderColor: accentHex,
            boxShadow: `0 0 28px ${primaryHex}`,
            animation: 'mlEventShockwave 850ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
          }}
          className="absolute left-1/2 top-1/2 w-[260px] h-[260px] rounded-full border-[3px] pointer-events-none"
        />
      )}

      {/* Rising Ember Sparks */}
      {showSparks && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {EMBER_OFFSETS.map((em, idx) => (
            <span
              key={idx}
              style={
                {
                  left: em.left,
                  bottom: -3,
                  width: Math.max(3, em.size - 1),
                  height: Math.max(3, em.size - 1),
                  background: accentHex,
                  boxShadow: `0 0 8px ${accentHex}`,
                  '--ember-dx': em.dx,
                  animation: `mlEventEmberRise 1150ms ease-out ${em.delay} infinite`,
                } as CSSProperties
              }
              className="absolute rounded-full"
            />
          ))}
        </div>
      )}

      {/* High-Velocity Light Sheen Sweep */}
      {showSheen && (
        <div
          style={{
            background:
              'linear-gradient(105deg, transparent 15%, rgba(255,255,255,0.44) 50%, transparent 85%)',
            animation: 'mlScoreTakeoverBeam 1350ms cubic-bezier(0.22, 1, 0.36, 1) 80ms infinite',
          }}
          className="absolute inset-y-0 w-36 pointer-events-none"
        />
      )}

      {/* Top Illuminated Rail */}
      <div
        style={{
          background: `linear-gradient(90deg, transparent 2%, ${accentHex} 28%, #ffffff 50%, ${primaryHex} 74%, transparent 98%)`,
        }}
        className="h-[2px] w-full shrink-0 relative z-10"
      />

      {/* Main Content Stage — Respects Admin Text Alignment (Left / Center / Right) */}
      <div
        style={{
          animation: getIdleAnimationCss(idleAnimation),
          willChange: 'transform, filter',
          paddingLeft: padX,
          paddingRight: padX,
          paddingTop: padY,
          paddingBottom: padY,
        }}
        className="relative z-10 flex-1 min-h-0 flex items-center"
      >
        {textAlign === 'center' ? (
          <div className="w-full h-full flex items-center justify-center gap-2 sm:gap-4 min-w-0">
            {/* Left Balancing Column on Wide Bars (Shows Team/Player Meta without Shifting Center) */}
            {!isNarrowWidth && (
              <div className="flex-1 min-w-0 hidden sm:flex items-center justify-start">
                {(payload.teamName || payload.playerName) && metaLine}
              </div>
            )}

            {/* Dead-Center Hero Stack: Metallic Headline + Slanted Stadium Ribbon */}
            <div className="flex flex-col items-center justify-center text-center min-w-0 shrink">
              <div
                style={getMetallicHeadlineStyle(
                  textColorHex,
                  accentHex,
                  primaryHex,
                  headlineFontPx
                )}
                className="font-display font-black italic uppercase tracking-tight truncate max-w-full px-1"
              >
                {headline}
              </div>
              <div className={isTightHeight ? 'mt-0.5' : 'mt-1'}>
                <SlantedBroadcastRibbonBadge
                  label={badgeLabel}
                  primaryHex={primaryHex}
                  secondaryHex={secondaryHex}
                  accentHex={accentHex}
                  textColorHex={badgeTextColorHex}
                  fontPx={badgeFontPx}
                  compact={isTightHeight || isNarrowWidth}
                />
              </div>
            </div>

            {/* Right Artwork Column (Balanced 1fr on Wide, Inline Compact on Mobile Portrait) */}
            <div
              className={
                isNarrowWidth
                  ? 'shrink-0 flex items-center justify-center'
                  : 'flex-1 min-w-0 flex items-center justify-end sm:justify-start sm:pl-2'
              }
            >
              {heroArtNode}
            </div>
          </div>
        ) : textAlign === 'left' ? (
          <div className="w-full h-full flex items-center justify-between gap-2 sm:gap-4 min-w-0">
            <div className="flex-1 min-w-0 flex flex-col items-start justify-center text-left">
              <div className="flex items-center gap-2 min-w-0 max-w-full">
                <div
                  style={getMetallicHeadlineStyle(
                    textColorHex,
                    accentHex,
                    primaryHex,
                    headlineFontPx
                  )}
                  className="font-display font-black italic uppercase tracking-tight truncate pr-1"
                >
                  {headline}
                </div>
                {!isTightHeight && (
                  <SlantedBroadcastRibbonBadge
                    label={badgeLabel}
                    primaryHex={primaryHex}
                    secondaryHex={secondaryHex}
                    accentHex={accentHex}
                    textColorHex={badgeTextColorHex}
                    fontPx={badgeFontPx}
                    compact
                  />
                )}
              </div>
              <div className="mt-0.5 flex items-center gap-2 max-w-full min-w-0">
                {isTightHeight && (
                  <SlantedBroadcastRibbonBadge
                    label={badgeLabel}
                    primaryHex={primaryHex}
                    secondaryHex={secondaryHex}
                    accentHex={accentHex}
                    textColorHex={badgeTextColorHex}
                    fontPx={badgeFontPx}
                    compact
                  />
                )}
                {metaLine}
              </div>
            </div>
            {heroArtNode}
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-between gap-2 sm:gap-4 min-w-0">
            {heroArtNode}
            <div className="flex-1 min-w-0 flex flex-col items-end justify-center text-right">
              <div className="flex items-center justify-end gap-2 min-w-0 max-w-full">
                {!isTightHeight && (
                  <SlantedBroadcastRibbonBadge
                    label={badgeLabel}
                    primaryHex={primaryHex}
                    secondaryHex={secondaryHex}
                    accentHex={accentHex}
                    textColorHex={badgeTextColorHex}
                    fontPx={badgeFontPx}
                    compact
                  />
                )}
                <div
                  style={getMetallicHeadlineStyle(
                    textColorHex,
                    accentHex,
                    primaryHex,
                    headlineFontPx
                  )}
                  className="font-display font-black italic uppercase tracking-tight truncate pl-1"
                >
                  {headline}
                </div>
              </div>
              <div className="mt-0.5 flex items-center justify-end gap-2 max-w-full min-w-0">
                {metaLine}
                {isTightHeight && (
                  <SlantedBroadcastRibbonBadge
                    label={badgeLabel}
                    primaryHex={primaryHex}
                    secondaryHex={secondaryHex}
                    accentHex={accentHex}
                    textColorHex={badgeTextColorHex}
                    fontPx={badgeFontPx}
                    compact
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Illuminated Rail */}
      <div
        style={{
          background: `linear-gradient(90deg, ${primaryHex}, ${accentHex}, #ffffff, ${accentHex}, ${primaryHex})`,
        }}
        className="h-[2.5px] w-full shrink-0 relative z-10"
      />
    </div>
  );
}

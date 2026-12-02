import { useEffect, useMemo, useRef, useState } from 'react';
import { BroadcastOverlayConfig } from '../../types/index.ts';
import {
  BROADCAST_EVENT_META,
  normalizeEventAnimationsConfig,
  resolveEventStyleOption,
} from '../../utils/eventAnimations.ts';
import { shouldShowScoreboardTakeover } from '../../utils/overlayConfig.ts';
import type { ActiveBroadcastEventItem } from '../../hooks/useBroadcastEventQueue.ts';
import {
  EMBER_OFFSETS,
  EventSportEmblemSvg,
  getIdleAnimationCss,
  hexToRgba,
  renderPatternBackdrop,
} from './BroadcastEventAnimationLayer.tsx';

interface ScoreboardEventTakeoverOverlayProps {
  activeItem?: ActiveBroadcastEventItem | null;
  isExiting?: boolean;
  overlayConfig: BroadcastOverlayConfig;
  compact?: boolean;
  isPortrait?: boolean;
  forceShow?: boolean;
  zIndex?: number;
}

/**
 * Sony / JioHotstar-style scoreboard-area takeover animation.
 * Renders directly inside the active scoreboard container (`absolute inset-0`),
 * temporarily replacing all scoreboard data (team names, scores, batters, bowlers, sub-strip)
 * for the duration of the broadcast event before smoothly wiping back to live scores.
 */
export function ScoreboardEventTakeoverOverlay({
  activeItem = null,
  isExiting = false,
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
  if (!activeItem || !takeoverEnabled) {
    return null;
  }

  const payload = activeItem.payload;
  const eventKey = payload.eventKey;
  const rule = normalizedRules[eventKey];
  const meta = BROADCAST_EVENT_META[eventKey];
  const styleOpt = resolveEventStyleOption(eventKey, payload.previewStyleId || rule?.styleId);
  if (!rule || !meta || !styleOpt) return null;

  const primaryHex = rule.primaryHex || styleOpt.primaryHex || '#EA580C';
  const secondaryHex = rule.secondaryHex || styleOpt.secondaryHex || '#0F172A';
  const accentHex = rule.accentHex || styleOpt.accentHex || '#FACC15';
  const borderColorHex = rule.borderColorHex || accentHex;
  const textColorHex = rule.textColorHex || '#FFFFFF';
  const badgeTextColorHex = rule.badgeTextColorHex || '#070B18';
  const subtitleColorHex = rule.subtitleColorHex || '#F1F5F9';
  // Enforce near-opaque backdrop so live score digits never bleed through the takeover bar
  const effectiveOpacity = Math.max(0.95, rule.bgOpacity ?? 0.98);
  const pattern = rule.pattern || styleOpt.pattern || 'diagonal_slats';
  const idleAnimation = rule.idleAnimation || 'energy_pulse';
  const showSparks = rule.showSparks ?? true;
  const showSheen = rule.showSheen ?? true;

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
  const isNarrowWidth = isPortrait || boxSize.width < 430;
  const isWideBroadcastBar = boxSize.width >= 820 && !isPortrait;

  // Responsive typography & medallion scale keyed smoothly to both container size & admin rule
  const userScaleFactor = Math.max(0.75, Math.min(1.22, (rule.headlineTextSizePx || 42) / 42));
  const rawCrestSize = Math.round(
    Math.min(
      Math.max(28, boxSize.height * 0.66),
      isNarrowWidth ? 38 : isWideBroadcastBar ? 60 : 48
    ) * Math.max(0.8, Math.min(1.18, (rule.logoSizePx || 80) / 80))
  );
  const crestSize = Math.max(28, Math.min(64, rawCrestSize));
  const emblemSvgSize = Math.max(18, Math.round(crestSize * 0.62));

  const headlineFontPx = Math.round(
    Math.max(
      isNarrowWidth ? 15 : 18,
      Math.min(
        isWideBroadcastBar ? 42 : isTightHeight ? 22 : 30,
        (isWideBroadcastBar ? 32 : isTightHeight ? 20 : 25) * userScaleFactor
      )
    )
  );
  const badgeFontPx = isWideBroadcastBar ? 13 : isNarrowWidth ? 9 : 11;
  const subtitleFontPx = isWideBroadcastBar ? 14 : isNarrowWidth ? 10 : 11;

  const entryCss =
    rule.entryTransition === 'slide_right'
      ? 'mlGfxSlideRight 380ms cubic-bezier(0.16, 1, 0.3, 1) forwards'
      : 'mlScoreTakeoverWipeIn 400ms cubic-bezier(0.16, 1, 0.3, 1) forwards';
  const exitCss =
    rule.exitTransition === 'fade_out'
      ? 'mlGfxFadeOut 360ms ease-in forwards'
      : 'mlScoreTakeoverWipeOut 380ms cubic-bezier(0.4, 0, 1, 1) forwards';

  return (
    <div
      ref={hostRef}
      key={activeItem.instanceKey}
      style={{
        zIndex,
        background: `linear-gradient(112deg, ${hexToRgba(secondaryHex, effectiveOpacity)} 0%, ${hexToRgba('#060914', 0.99)} 40%, ${hexToRgba(primaryHex, effectiveOpacity)} 115%)`,
        boxShadow: `inset 0 0 0 1.5px ${hexToRgba(borderColorHex, 0.72)}, inset 0 0 28px ${hexToRgba(primaryHex, 0.42)}`,
        animation: isExiting ? exitCss : entryCss,
        willChange: 'transform, opacity, filter',
      }}
      className="absolute inset-0 overflow-hidden pointer-events-none select-none flex flex-col justify-between"
      aria-live="polite"
    >
      {/* Pattern & Lighting Backdrop */}
      {renderPatternBackdrop(pattern, primaryHex, accentHex)}

      {/* Sony / JioHotstar Skewed Broadcast Flank Slashes */}
      <div
        style={{
          background: `linear-gradient(180deg, ${hexToRgba(primaryHex, 0.48)}, ${hexToRgba(accentHex, 0.2)})`,
          borderRight: `2px solid ${hexToRgba(accentHex, 0.65)}`,
        }}
        className="absolute -left-6 inset-y-0 w-20 sm:w-28 -skew-x-12 pointer-events-none"
      />
      <div
        style={{
          background: `linear-gradient(180deg, ${hexToRgba(accentHex, 0.34)}, ${hexToRgba(primaryHex, 0.55)})`,
          borderLeft: `2px solid ${hexToRgba(accentHex, 0.55)}`,
        }}
        className="absolute -right-6 inset-y-0 w-16 sm:w-28 -skew-x-12 pointer-events-none"
      />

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
                } as React.CSSProperties
              }
              className="absolute rounded-full"
            />
          ))}
        </div>
      )}

      {/* High-Velocity Broadcast Sheen Sweep */}
      {showSheen && (
        <div
          style={{
            background:
              'linear-gradient(105deg, transparent 15%, rgba(255,255,255,0.48) 50%, transparent 85%)',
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

      {/* Center Content Strip — Adapts Cleanly to Compact Mobile & Wide OBS Scoreboards */}
      <div
        style={{
          animation: getIdleAnimationCss(idleAnimation),
          willChange: 'transform, filter',
        }}
        className={`relative z-10 flex-1 min-h-0 flex items-center justify-between gap-2 sm:gap-3.5 ${
          isTightHeight ? 'px-2.5 py-1' : 'px-3 sm:px-5 py-1.5'
        }`}
      >
        {/* Left: Sport Crest Medallion + Team Identity */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <div
            style={{
              width: crestSize,
              height: crestSize,
              background: `radial-gradient(circle at 30% 30%, ${primaryHex}, ${secondaryHex})`,
              borderColor: borderColorHex,
              boxShadow: `0 0 18px ${hexToRgba(primaryHex, 0.8)}, inset 0 0 10px rgba(255,255,255,0.22)`,
              animation:
                idleAnimation === 'radar_spin'
                  ? 'mlGfxRotateLoop 6s linear infinite'
                  : 'mlEventBadgeFloat 1.9s ease-in-out infinite',
            }}
            className="shrink-0 rounded-xl border-2 flex items-center justify-center"
          >
            <EventSportEmblemSvg
              eventKey={eventKey}
              accentHex={accentHex}
              primaryHex={primaryHex}
              sizePx={emblemSvgSize}
            />
          </div>

          <div className="min-w-0 flex-1 flex flex-col justify-center">
            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
              <span
                style={{
                  color: textColorHex,
                  fontSize: `${headlineFontPx}px`,
                  lineHeight: 1.02,
                  textShadow: `0 2px 10px rgba(0,0,0,0.85), 0 0 18px ${hexToRgba(accentHex, 0.52)}`,
                }}
                className="font-display font-black italic uppercase tracking-tight truncate"
              >
                {headline}
              </span>

              {payload.teamName && !isNarrowWidth && (
                <span
                  style={{
                    borderColor: hexToRgba(payload.teamColor || accentHex, 0.7),
                    fontSize: `${Math.max(10, badgeFontPx - 1)}px`,
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-black/55 border font-extrabold uppercase tracking-wider text-white truncate max-w-[190px] shrink-0"
                >
                  <span
                    style={{ background: payload.teamColor || accentHex }}
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                  />
                  <span className="truncate">{payload.teamName}</span>
                </span>
              )}
            </div>

            {(payload.playerName || subtitle) && (
              <div
                style={{
                  color: subtitleColorHex,
                  fontSize: `${subtitleFontPx}px`,
                  lineHeight: 1.2,
                }}
                className="flex items-center gap-1.5 font-bold uppercase tracking-[0.08em] truncate mt-0.5"
              >
                {payload.teamName && isNarrowWidth && (
                  <span
                    style={{ color: accentHex }}
                    className="font-black shrink-0"
                  >
                    {payload.teamName} ·
                  </span>
                )}
                {payload.playerName && (
                  <span style={{ color: accentHex }} className="font-extrabold shrink-0">
                    {payload.playerName} ·
                  </span>
                )}
                <span className="truncate opacity-95">{subtitle}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Highlight Event Tag Badge + Illuminated Accent Bar */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div
            style={{
              background: accentHex,
              color: badgeTextColorHex,
              fontSize: `${badgeFontPx}px`,
              boxShadow: `0 0 16px ${hexToRgba(accentHex, 0.65)}`,
            }}
            className="px-2.5 sm:px-3 py-1 rounded-md font-black uppercase tracking-[0.14em] whitespace-nowrap -skew-x-6"
          >
            <span className="inline-block skew-x-6">{badgeLabel}</span>
          </div>

          <div
            style={{
              background: `linear-gradient(180deg, ${accentHex}, ${primaryHex})`,
              boxShadow: `0 0 12px ${primaryHex}`,
            }}
            className="hidden sm:block w-1.5 h-7 sm:h-9 rounded-full"
          />
        </div>
      </div>

      {/* Bottom Illuminated Rail */}
      <div
        style={{
          background: `linear-gradient(90deg, ${primaryHex}, ${accentHex}, ${primaryHex})`,
        }}
        className="h-[2.5px] w-full shrink-0 relative z-10"
      />
    </div>
  );
}

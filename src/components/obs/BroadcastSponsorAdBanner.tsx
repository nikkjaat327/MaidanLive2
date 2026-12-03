import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import type { BroadcastOverlayConfig } from '../../types/index.ts';
import {
  DEFAULT_OVERLAY_CONFIG,
  DEFAULT_SPONSOR_AD_DESIGN,
  hexToRgba,
  normalizeSponsorAdDesign,
  type OverlayPosition,
  type SponsorAdLayout,
} from '../../utils/overlayConfig.ts';
import {
  getSponsorLoopAnimation,
  getSponsorTransitionAnimation,
  useSponsorAdCycle,
} from '../../utils/sponsorAnimation.ts';

interface BroadcastSponsorAdBannerProps {
  config?: Partial<BroadcastOverlayConfig> | null;
  variant?: 'canvas' | 'responsive';
  zIndex?: number;
  className?: string;
  suppress?: boolean;
}

export function BroadcastSponsorAdBanner({
  config,
  variant = 'canvas',
  zIndex = 26,
  className = '',
  suppress = false,
}: BroadcastSponsorAdBannerProps) {
  const visible = Boolean(config?.sponsorAdVisible) && !suppress;
  const name = (config?.sponsorAdName || '').trim();
  const tagline = (config?.sponsorAdTagline || '').trim();
  const logoUrl = (config?.sponsorAdLogoUrl || '').trim();
  const cta = (config?.sponsorAdCta || '').trim();
  const [logoFailed, setLogoFailed] = useState(false);

  const durationSeconds =
    config?.sponsorAdDurationSeconds ?? DEFAULT_OVERLAY_CONFIG.sponsorAdDurationSeconds;
  const animation = config?.sponsorAdAnimation ?? DEFAULT_OVERLAY_CONFIG.sponsorAdAnimation;
  const transition = config?.sponsorAdTransition ?? DEFAULT_OVERLAY_CONFIG.sponsorAdTransition;
  const transitionMs =
    config?.sponsorAdTransitionMs ?? DEFAULT_OVERLAY_CONFIG.sponsorAdTransitionMs;
  const repeatIntervalSeconds =
    config?.sponsorAdRepeatIntervalSeconds ??
    DEFAULT_OVERLAY_CONFIG.sponsorAdRepeatIntervalSeconds;
  const repeatContinuously =
    config?.sponsorAdRepeatContinuously ?? DEFAULT_OVERLAY_CONFIG.sponsorAdRepeatContinuously;
  const adScale = config?.sponsorAdScale ?? DEFAULT_OVERLAY_CONFIG.sponsorAdScale;
  const cfgOffsetX = config?.sponsorAdOffsetX ?? DEFAULT_OVERLAY_CONFIG.sponsorAdOffsetX;
  const cfgOffsetY = config?.sponsorAdOffsetY ?? DEFAULT_OVERLAY_CONFIG.sponsorAdOffsetY;
  const layout: SponsorAdLayout =
    config?.sponsorAdLayout ?? DEFAULT_OVERLAY_CONFIG.sponsorAdLayout;
  const widthPx = config?.sponsorAdWidthPx ?? DEFAULT_OVERLAY_CONFIG.sponsorAdWidthPx;
  const heightPx = config?.sponsorAdHeightPx ?? DEFAULT_OVERLAY_CONFIG.sponsorAdHeightPx;
  const design = normalizeSponsorAdDesign(
    config?.sponsorAdDesign ?? DEFAULT_SPONSOR_AD_DESIGN
  );

  const hasContent = Boolean(name || tagline || logoUrl);
  const { phase, cycleCount } = useSponsorAdCycle({
    enabled: visible && hasContent,
    durationSeconds,
    transitionMs,
    transition,
    repeatIntervalSeconds,
    repeatContinuously,
    cycleKey: `${config?.sponsorAdId || ''}|${name}|${tagline}|${logoUrl}|${layout}`,
  });

  useEffect(() => {
    setLogoFailed(false);
  }, [logoUrl]);

  if (!visible || !hasContent || phase === 'hidden') {
    return null;
  }

  const pos: OverlayPosition =
    config?.sponsorAdPosition ?? DEFAULT_OVERLAY_CONFIG.sponsorAdPosition;
  const isResponsive = variant === 'responsive';
  const offsetX = isResponsive ? Math.max(8, Math.round(cfgOffsetX * 0.35)) : cfgOffsetX;
  const offsetY = isResponsive ? Math.max(8, Math.round(cfgOffsetY * 0.35)) : cfgOffsetY;

  const isTop = pos.startsWith('top');
  const isLeft = pos.endsWith('left');
  const isRight = pos.endsWith('right');

  const posStyle: CSSProperties = {
    position: 'absolute',
    zIndex,
    pointerEvents: 'none',
    transformOrigin: `${isTop ? 'top' : 'bottom'} ${isLeft ? 'left' : isRight ? 'right' : 'center'}`,
  };

  if (isTop) posStyle.top = `${offsetY}px`;
  else posStyle.bottom = `${(isResponsive ? 46 : 140) + offsetY}px`;

  if (isLeft) {
    posStyle.left = `${offsetX}px`;
    if (adScale !== 1) posStyle.transform = `scale(${adScale})`;
  } else if (isRight) {
    posStyle.right = `${offsetX}px`;
    if (adScale !== 1) posStyle.transform = `scale(${adScale})`;
  } else {
    posStyle.left = '50%';
    posStyle.transform =
      adScale !== 1 ? `translateX(-50%) scale(${adScale})` : 'translateX(-50%)';
  }

  if (widthPx > 0) {
    const resolvedW = isResponsive ? Math.max(140, Math.round(widthPx * 0.48)) : widthPx;
    posStyle.width = `${resolvedW}px`;
    posStyle.maxWidth = '92%';
  }

  const initials = (name || 'SP').slice(0, 2).toUpperCase();
  const transitionAnim = getSponsorTransitionAnimation(transition, phase, transitionMs);
  const loopAnim = getSponsorLoopAnimation(animation);

  const isPill = layout === 'floating_pill';
  const isRibbon = layout === 'ribbon_strip';
  const isSpotlight = layout === 'spotlight_box';

  const customRadius = isPill
    ? 9999
    : isResponsive
      ? Math.max(4, Math.round(design.borderRadius * 0.7))
      : design.borderRadius;

  const cardStyle: CSSProperties = {
    ...(loopAnim ? { animation: loopAnim } : {}),
    borderRadius: `${customRadius}px`,
    borderWidth: `${design.borderWidth}px`,
    borderStyle: design.borderWidth > 0 ? 'solid' : 'none',
    ...(heightPx > 0
      ? {
          minHeight: `${isResponsive ? Math.max(36, Math.round(heightPx * 0.48)) : heightPx}px`,
        }
      : {}),
    ...(design.useCustomColors
      ? {
          backgroundColor: hexToRgba(design.backgroundColor, design.backgroundOpacity),
          borderColor: design.borderColor,
          color: design.textColor,
          boxShadow: `0 10px 30px rgba(0,0,0,0.75)${
            design.glowIntensity > 0
              ? `, 0 0 ${design.glowIntensity}px ${hexToRgba(design.accentColor, 0.42)}`
              : ''
          }`,
        }
      : design.glowIntensity !== DEFAULT_SPONSOR_AD_DESIGN.glowIntensity
        ? {
            boxShadow: `0 10px 30px rgba(0,0,0,0.75)${
              design.glowIntensity > 0
                ? `, 0 0 ${design.glowIntensity}px ${hexToRgba(design.accentColor, 0.35)}`
                : ''
            }`,
          }
        : {}),
  };

  const badgeText = design.badgeText || 'SPONSORED AD';
  const defaultWidthConstraint =
    widthPx > 0
      ? 'w-full'
      : isRibbon
        ? isResponsive
          ? 'max-w-[340px]'
          : 'max-w-[740px]'
        : isSpotlight
          ? isResponsive
            ? 'max-w-[200px]'
            : 'max-w-[340px]'
          : isResponsive
            ? 'max-w-[260px]'
            : 'max-w-[520px]';

  return (
    <div
      style={posStyle}
      data-obs-sponsor-ad="true"
      data-sponsor-ad-layout={layout}
      className={`select-none ${defaultWidthConstraint} ${className}`}
    >
      <div
        key={`sp-tr-${cycleCount}-${phase === 'exiting' ? 'out' : 'in'}`}
        style={transitionAnim ? { animation: transitionAnim } : undefined}
      >
        <div
          style={cardStyle}
          className={`relative overflow-hidden border-amber-400/50 bg-slate-950/92 backdrop-blur-md shadow-[0_10px_30px_rgba(0,0,0,0.75),0_0_24px_rgba(245,158,11,0.22)] flex ${
            isSpotlight
              ? `flex-col items-center text-center ${
                  isResponsive ? 'gap-1.5 px-3 py-2' : 'gap-2.5 px-5 py-4'
                }`
              : isRibbon
                ? `items-center ${isResponsive ? 'gap-2 px-3 py-1' : 'gap-4 px-5 py-2'}`
                : `items-center ${isResponsive ? 'gap-2 px-2.5 py-1.5' : 'gap-3.5 px-4 py-2.5'}`
          }`}
        >
          {animation === 'shimmer' && (
            <div
              aria-hidden="true"
              style={{ animation: 'mlSponsorShimmerSweep 2.4s ease-in-out infinite' }}
              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
            />
          )}

          {isRibbon ? (
            <div
              aria-hidden="true"
              style={design.useCustomColors ? { backgroundColor: design.accentColor } : undefined}
              className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-amber-400 via-[#EA580C] to-pink-500"
            />
          ) : (
            <div
              aria-hidden="true"
              style={
                design.useCustomColors
                  ? {
                      background: `linear-gradient(90deg, ${design.accentColor}, ${design.ctaBgColor})`,
                    }
                  : undefined
              }
              className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-400 via-[#EA580C] to-pink-500"
            />
          )}

          {logoUrl && !logoFailed ? (
            <div
              className={`${isPill ? 'rounded-full' : 'rounded-lg'} bg-white p-1 border border-white/20 shrink-0 flex items-center justify-center overflow-hidden ${
                isRibbon
                  ? isResponsive
                    ? 'w-7 h-7'
                    : 'w-11 h-11'
                  : isSpotlight
                    ? isResponsive
                      ? 'w-11 h-11'
                      : 'w-20 h-20'
                    : isResponsive
                      ? 'w-8 h-8'
                      : 'w-14 h-14'
              }`}
            >
              <img
                src={logoUrl}
                alt={name || 'Sponsor'}
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div
              style={
                design.useCustomColors
                  ? {
                      background: `linear-gradient(135deg, ${design.accentColor}, ${design.ctaBgColor})`,
                      color: design.ctaTextColor,
                    }
                  : undefined
              }
              className={`${isPill ? 'rounded-full' : 'rounded-lg'} bg-gradient-to-br from-amber-500 to-orange-600 text-white font-display font-black shrink-0 flex items-center justify-center shadow ${
                isRibbon
                  ? isResponsive
                    ? 'w-7 h-7 text-[11px]'
                    : 'w-11 h-11 text-base'
                  : isSpotlight
                    ? isResponsive
                      ? 'w-11 h-11 text-sm'
                      : 'w-20 h-20 text-2xl'
                    : isResponsive
                      ? 'w-8 h-8 text-xs'
                      : 'w-14 h-14 text-xl'
              }`}
            >
              {initials}
            </div>
          )}

          <div className={`min-w-0 flex-1 ${isRibbon ? 'flex items-center gap-3' : ''}`}>
            <div className={isRibbon ? 'min-w-0 flex-1' : ''}>
              {(design.showBadge || cta) && (
                <div
                  className={`flex items-center gap-1.5 flex-wrap ${
                    isSpotlight ? 'justify-center' : ''
                  }`}
                >
                  {design.showBadge && (
                    <span
                      style={
                        design.useCustomColors
                          ? {
                              backgroundColor: hexToRgba(design.accentColor, 0.2),
                              borderColor: hexToRgba(design.accentColor, 0.55),
                              color: design.accentColor,
                            }
                          : undefined
                      }
                      className={`inline-flex items-center px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 font-mono font-extrabold uppercase tracking-widest text-amber-300 ${
                        isResponsive ? 'text-[8px]' : 'text-[10px]'
                      }`}
                    >
                      {badgeText}
                    </span>
                  )}
                  {cta && !isRibbon && (
                    <span
                      style={
                        design.useCustomColors
                          ? {
                              backgroundColor: design.ctaBgColor,
                              color: design.ctaTextColor,
                            }
                          : undefined
                      }
                      className={`inline-flex items-center px-1.5 py-0.5 rounded bg-[#EA580C] text-white font-display font-bold uppercase tracking-wide truncate ${
                        isResponsive ? 'text-[8px]' : 'text-[10px]'
                      }`}
                    >
                      {cta}
                    </span>
                  )}
                </div>
              )}
              {name && (
                <p
                  style={design.useCustomColors ? { color: design.textColor } : undefined}
                  className={`font-display font-extrabold text-white truncate leading-tight ${
                    isRibbon ? 'mt-0.5' : 'mt-0.5'
                  } ${isResponsive ? 'text-xs' : isRibbon ? 'text-base' : 'text-lg'}`}
                >
                  {name}
                </p>
              )}
              {tagline && (
                <p
                  style={
                    design.useCustomColors
                      ? { color: hexToRgba(design.textColor, 0.78) }
                      : undefined
                  }
                  className={`text-slate-300 truncate leading-snug ${
                    isResponsive ? 'text-[10px]' : 'text-xs'
                  }`}
                >
                  {tagline}
                </p>
              )}
            </div>

            {cta && isRibbon && (
              <span
                style={
                  design.useCustomColors
                    ? {
                        backgroundColor: design.ctaBgColor,
                        color: design.ctaTextColor,
                      }
                    : undefined
                }
                className={`inline-flex items-center px-2.5 py-1 rounded-md bg-[#EA580C] text-white font-display font-bold uppercase tracking-wide shrink-0 ${
                  isResponsive ? 'text-[9px]' : 'text-xs'
                }`}
              >
                {cta}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

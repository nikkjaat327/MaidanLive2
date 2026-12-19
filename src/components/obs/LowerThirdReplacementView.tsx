import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, Clock, ExternalLink, Megaphone, Sparkles, Tag } from 'lucide-react';
import type { BroadcastOverlayConfig } from '../../types/index.ts';
import type { ActiveLowerThirdState } from '../../types/scoreboardDesigner.ts';
import { computeOverlayMetrics, hexToRgba } from '../../utils/overlayConfig.ts';
import { sanitizeCssColor, sanitizeSafeMediaOrLinkUrl } from '../../utils/scoreboardCanvasNormalizer.ts';
import { BroadcastQrImg } from './designer/BroadcastQrImg.tsx';

interface LowerThirdReplacementViewProps {
  activeState: ActiveLowerThirdState;
  config: BroadcastOverlayConfig;
  isPortrait?: boolean;
  destination?: 'obs' | 'viewer';
  serverClockOffsetMs?: number;
}

function formatRemainingTime(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function LowerThirdReplacementView({
  activeState,
  config,
  isPortrait = false,
  destination = 'obs',
  serverClockOffsetMs = 0,
}: LowerThirdReplacementViewProps) {
  const ov = activeState.overlay;
  const geom = isPortrait ? ov.portrait : ov.landscape;
  const [nowMs, setNowMs] = useState(() => Date.now() + serverClockOffsetMs);

  const hasTimer = Boolean(ov.countdownEndIso || activeState.expiresAtIso);
  useEffect(() => {
    if (!hasTimer) return;
    const t = window.setInterval(() => setNowMs(Date.now() + serverClockOffsetMs), 1000);
    return () => window.clearInterval(t);
  }, [hasTimer, serverClockOffsetMs]);

  const promoCountdownMs = ov.countdownEndIso ? Date.parse(ov.countdownEndIso) - nowMs : NaN;
  const overlayExpiresMs = activeState.expiresAtIso ? Date.parse(activeState.expiresAtIso) - nowMs : NaN;

  const metrics = computeOverlayMetrics(config, isPortrait);

  let widthStyle: string | undefined;
  if (geom.widthMode === 'match_scoreboard') {
    widthStyle = config.obsBox?.enabled
      ? '100%'
      : `${Math.max(40, Math.min(100, metrics.barWidthPct))}%`;
  } else if (geom.widthMode === 'px') {
    widthStyle = `${geom.widthValue}px`;
  } else {
    widthStyle = `${Math.max(20, Math.min(100, geom.widthValue))}%`;
  }

  const baseBg = sanitizeCssColor(ov.backgroundColor, '#090D1A');
  const bgStyle = ov.gradientEnabled
    ? `linear-gradient(${ov.gradientAngle ?? 90}deg, ${sanitizeCssColor(ov.gradientFrom, '#0B132B')}, ${sanitizeCssColor(ov.gradientTo, '#162447')})`
    : baseBg.startsWith('#') && baseBg.length === 7
      ? hexToRgba(baseBg, ov.backgroundOpacity ?? 0.96)
      : baseBg;

  const accent = sanitizeCssColor(ov.accentColor, '#F59E0B');
  const textCol = sanitizeCssColor(ov.textColor, '#FFFFFF');
  const borderCol = sanitizeCssColor(ov.borderColor, accent);
  const glowCol = sanitizeCssColor(ov.glowColor, accent);
  const safeImageUrl = sanitizeSafeMediaOrLinkUrl(ov.imageUrl);
  const safeQrUrl = sanitizeSafeMediaOrLinkUrl(ov.qrUrl);
  const safeCtaUrl = sanitizeSafeMediaOrLinkUrl(ov.ctaUrl);
  const isEmergency = ov.category === 'emergency_info';
  const isPromo = ov.category === 'promotional_offer';

  const animDurationSec = Math.max(0.1, (ov.animation?.durationMs || 380) / 1000);
  const animDelaySec = Math.max(0, (ov.animation?.delayMs || 0) / 1000);
  const entry = ov.animation?.entryTransition || 'slide-up';

  const initialVariant = (() => {
    switch (entry) {
      case 'none':
        return { opacity: 1 };
      case 'fade':
        return { opacity: 0 };
      case 'scale':
        return { opacity: 0, scale: 0.92 };
      case 'slide-down':
        return { opacity: 0, y: -26 };
      case 'slide-left':
        return { opacity: 0, x: 42 };
      case 'slide-right':
        return { opacity: 0, x: -42 };
      case 'slide-fade':
      case 'slide-up':
      default:
        return { opacity: 0, y: 26 };
    }
  })();

  const fontFamilyCss =
    ov.fontFamily === 'mono'
      ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
      : ov.fontFamily === 'sans'
        ? 'Inter, system-ui, sans-serif'
        : '"Rajdhani", "Plus Jakarta Sans", sans-serif';

  const tickerDurationSec = Math.max(
    4,
    Math.round(700 / Math.max(30, ov.tickerSpeedPxPerSec || 95))
  );

  return (
    <motion.div
      key={activeState.instanceId}
      initial={initialVariant}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      transition={{ duration: animDurationSec, delay: animDelaySec, ease: [0.22, 1, 0.36, 1] }}
      style={{
        width: widthStyle,
        minWidth: isPortrait ? undefined : `${Math.min(geom.minWidthPx || 300, 680)}px`,
        maxWidth: `${geom.maxWidthPx || 1480}px`,
        minHeight: `${Math.max(54, geom.heightPx || (isPortrait ? 92 : 84))}px`,
        paddingLeft: `${geom.paddingX ?? 16}px`,
        paddingRight: `${geom.paddingX ?? 16}px`,
        paddingTop: `${geom.paddingY ?? 10}px`,
        paddingBottom: `${geom.paddingY ?? 10}px`,
        background: bgStyle,
        opacity: ov.backgroundOpacity ?? 0.96,
        color: textCol,
        fontFamily: fontFamilyCss,
        borderWidth: `${ov.borderWidth ?? 1}px`,
        borderStyle: 'solid',
        borderColor: borderCol,
        borderRadius: `${ov.borderRadius ?? 12}px`,
        boxShadow:
          ov.shadowEnabled !== false
            ? `0 12px 32px rgba(2,6,23,0.65), 0 0 ${ov.glowIntensity ?? 16}px ${hexToRgba(glowCol.startsWith('#') ? glowCol : '#F59E0B', 0.4)}`
            : undefined,
        backdropFilter: ov.backdropBlurPx ? `blur(${ov.backdropBlurPx}px)` : undefined,
      }}
      className="relative overflow-hidden flex items-center justify-between gap-3 pointer-events-auto"
    >
      {/* Left accent stripe */}
      <span
        style={{ background: accent }}
        className={`absolute left-0 top-0 bottom-0 w-1.5 ${isEmergency ? 'animate-pulse' : ''}`}
      />

      {/* Media / Logo thumbnail */}
      {safeImageUrl && (
        <div className="shrink-0 h-11 sm:h-14 max-w-[112px] rounded-lg overflow-hidden border border-white/15 bg-black/25 p-1 flex items-center justify-center">
          <img
            src={safeImageUrl}
            alt={ov.name}
            referrerPolicy="no-referrer"
            style={{ objectFit: ov.imageFit || 'contain' }}
            className="w-full h-full"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 space-y-0.5 pl-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {ov.badgeText && (
            <span
              style={{ background: accent, color: '#090D1A' }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-black uppercase tracking-wider leading-none ${
                isEmergency ? 'animate-pulse' : ''
              }`}
            >
              {isEmergency ? (
                <AlertTriangle className="w-3 h-3" />
              ) : isPromo ? (
                <Tag className="w-3 h-3" />
              ) : ov.category === 'custom_announcement' ? (
                <Megaphone className="w-3 h-3" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              <span>{ov.badgeText}</span>
            </span>
          )}

          {isPromo && ov.discountText && (
            <span className="px-2 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9px] sm:text-[10px] font-black uppercase tracking-wider">
              {ov.discountText}
            </span>
          )}

          {isPromo && ov.couponCode && (
            <span className="px-2 py-0.5 rounded border border-dashed border-amber-300/80 bg-black/30 text-amber-200 font-mono text-[9px] sm:text-[10px] font-bold">
              CODE: {ov.couponCode}
            </span>
          )}

          {Number.isFinite(promoCountdownMs) && promoCountdownMs > 0 && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/40 text-amber-300 font-mono text-[9px] font-bold">
              <Clock className="w-2.5 h-2.5" />
              {formatRemainingTime(promoCountdownMs)}
            </span>
          )}

          {!isPromo && Number.isFinite(overlayExpiresMs) && overlayExpiresMs > 0 && destination === 'obs' && (
            <span className="px-1.5 py-0.5 rounded bg-black/35 text-white/75 font-mono text-[9px]">
              {Math.ceil(overlayExpiresMs / 1000)}s
            </span>
          )}
        </div>

        {ov.tickerMode ? (
          <div className="overflow-hidden whitespace-nowrap w-full">
            <motion.div
              animate={{ x: ['40%', '-100%'] }}
              transition={{ repeat: Infinity, duration: tickerDurationSec, ease: 'linear' }}
              style={{
                fontSize: `${Math.max(12, geom.fontSizePx || (isPortrait ? 15 : 19))}px`,
              }}
              className="inline-block font-extrabold tracking-wide leading-tight"
            >
              {ov.headline}
              {ov.subtitle ? `  •  ${ov.subtitle}` : ''}
              {ov.validUntilText ? `  •  ${ov.validUntilText}` : ''}
            </motion.div>
          </div>
        ) : (
          <>
            <p
              style={{
                fontSize: `${Math.max(12, geom.fontSizePx || (isPortrait ? 15 : 19))}px`,
              }}
              className="font-extrabold tracking-tight truncate leading-tight"
            >
              {ov.headline}
            </p>
            {(ov.subtitle || ov.validUntilText) && (
              <p className="text-[11px] sm:text-xs opacity-85 truncate">
                {ov.subtitle}
                {ov.subtitle && ov.validUntilText ? ' · ' : ''}
                {ov.validUntilText}
              </p>
            )}
          </>
        )}
      </div>

      {/* Right CTA & QR */}
      {(ov.ctaText || safeQrUrl) && (
        <div className="flex items-center gap-2 shrink-0">
          {ov.ctaText && (
            destination === 'viewer' && safeCtaUrl ? (
              <a
                href={safeCtaUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ background: accent, color: '#090D1A' }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-black uppercase tracking-wide shadow hover:opacity-90"
              >
                <span>{ov.ctaText}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <span
                style={{ background: accent, color: '#090D1A' }}
                className="inline-flex items-center px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-black uppercase tracking-wide shadow"
              >
                {ov.ctaText}
              </span>
            )
          )}
          {safeQrUrl && (
            <BroadcastQrImg
              url={safeQrUrl}
              sizePx={isPortrait ? 44 : 54}
              className="w-11 h-11 sm:w-13 sm:h-13 shrink-0 shadow"
            />
          )}
        </div>
      )}
    </motion.div>
  );
}

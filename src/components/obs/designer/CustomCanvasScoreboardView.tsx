import { memo } from 'react';
import type { BroadcastOverlayConfig, LiveScoreData, LiveStreamData } from '../../../types/index.ts';
import type { CustomScoreboardCanvasConfig, CustomScoreboardElement } from '../../../types/scoreboardDesigner.ts';
import { hexToRgba, resolveBrandLogoUrl } from '../../../utils/overlayConfig.ts';
import { useEnvBrandLogo } from '../../../hooks/useEnvBrandLogo.ts';
import { BRAND_ASSETS } from '../../../constants/branding.ts';
import { resolveScoreboardBindingValue } from '../../../utils/scoreboardDataResolver.ts';
import { sanitizeCssColor, sanitizeSafeMediaOrLinkUrl } from '../../../utils/scoreboardCanvasNormalizer.ts';
import { BroadcastQrImg } from './BroadcastQrImg.tsx';

interface CustomCanvasScoreboardViewProps {
  canvas: CustomScoreboardCanvasConfig;
  stream: LiveStreamData;
  score: LiveScoreData | null;
  config: BroadcastOverlayConfig;
  isPortrait?: boolean;
  brandLogoUrl?: string;
  nowMs?: number;
  fitBox?: boolean;
}

function renderIconGlyph(iconName?: string) {
  const key = (iconName || '').toLowerCase();
  if (key === 'trophy') return '🏆';
  if (key === 'flame') return '🔥';
  if (key === 'bolt') return '⚡';
  if (key === 'star') return '★';
  if (key === 'shield') return '🛡️';
  return '●';
}

export const CustomCanvasScoreboardView = memo(function CustomCanvasScoreboardView({
  canvas,
  stream,
  score,
  config,
  isPortrait = false,
  brandLogoUrl,
  nowMs,
  fitBox = false,
}: CustomCanvasScoreboardViewProps) {
  const envBrandLogo = useEnvBrandLogo(brandLogoUrl);
  const resolvedBrandLogo = resolveBrandLogoUrl(config, envBrandLogo) || BRAND_ASSETS.logoWhite;
  const sponsorUrl = sanitizeSafeMediaOrLinkUrl(config.sponsorAdLogoUrl);
  const hiddenGroupIds = new Set(
    (canvas.groups || []).filter((g) => g.visible === false).map((g) => g.groupId)
  );

  const visibleElements = [...(canvas.elements || [])]
    .filter((el) => el.visible !== false && (!el.groupId || !hiddenGroupIds.has(el.groupId)))
    .sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));

  const w = Math.max(240, canvas.canvasWidth || (isPortrait ? 960 : 1180));
  const h = Math.max(48, canvas.canvasHeight || (isPortrait ? 176 : 132));
  const rootBg =
    canvas.backgroundColor && canvas.backgroundColor !== 'transparent'
      ? canvas.backgroundColor.startsWith('#') && canvas.backgroundColor.length === 7
        ? hexToRgba(canvas.backgroundColor, canvas.backgroundOpacity ?? 0.94)
        : canvas.backgroundColor
      : 'transparent';

  return (
    <div
      style={{
        width: fitBox ? '100%' : `${w}px`,
        maxWidth: '100%',
        aspectRatio: `${w} / ${h}`,
        background: rootBg,
        borderRadius: `${canvas.borderRadius ?? 12}px`,
        containerType: 'inline-size',
      }}
      className="relative overflow-hidden select-none"
    >
      {visibleElements.map((el: CustomScoreboardElement) => {
        const leftPct = (el.x / w) * 100;
        const topPct = (el.y / h) * 100;
        const widthPct = (el.width / w) * 100;
        const heightPct = (el.height / h) * 100;

        const resolved = el.bindingKey
          ? resolveScoreboardBindingValue(el.bindingKey, { stream, score, config, nowMs })
          : null;

        let bgValue = sanitizeCssColor(el.backgroundColor, 'transparent');
        if (resolved?.colorHex) {
          bgValue = resolved.colorHex;
        }
        if (el.gradientEnabled && el.gradientFrom && el.gradientTo) {
          bgValue = `linear-gradient(${el.gradientAngle ?? 90}deg, ${sanitizeCssColor(el.gradientFrom, '#1E293B')}, ${sanitizeCssColor(el.gradientTo, '#0F172A')})`;
        } else if (bgValue.startsWith('#') && bgValue.length === 7 && (el.backgroundOpacity ?? 1) < 1) {
          bgValue = hexToRgba(bgValue, el.backgroundOpacity ?? 1);
        }

        const fontSizeCqw = ((el.fontSize ?? 18) / w) * 100;
        const glowColor = sanitizeCssColor(el.glowColor, '#EA580C');
        const glowIntensity = el.glowIntensity ?? 0;

        const itemStyle: React.CSSProperties = {
          position: 'absolute',
          left: `${leftPct}%`,
          top: `${topPct}%`,
          width: `${widthPct}%`,
          height: `${heightPct}%`,
          zIndex: el.zIndex ?? 1,
          opacity: el.opacity ?? 1,
          transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
          marginTop: el.marginTop ? `${el.marginTop}px` : undefined,
          marginRight: el.marginRight ? `${el.marginRight}px` : undefined,
          marginBottom: el.marginBottom ? `${el.marginBottom}px` : undefined,
          marginLeft: el.marginLeft ? `${el.marginLeft}px` : undefined,
          paddingLeft: `${((el.paddingX ?? 4) / w) * 100}%`,
          paddingRight: `${((el.paddingX ?? 4) / w) * 100}%`,
          paddingTop: `${((el.paddingY ?? 2) / h) * 100}%`,
          paddingBottom: `${((el.paddingY ?? 2) / h) * 100}%`,
          background: bgValue,
          borderWidth: el.borderWidth ? `${el.borderWidth}px` : undefined,
          borderStyle: el.borderWidth ? el.borderStyle || 'solid' : undefined,
          borderColor: el.borderWidth ? sanitizeCssColor(el.borderColor, '#334155') : undefined,
          borderRadius: el.shapeKind === 'circle' ? '9999px' : `${el.borderRadius ?? 6}px`,
          boxShadow:
            glowIntensity > 0
              ? `0 0 ${glowIntensity}px ${glowColor}`
              : el.boxShadow || undefined,
          color: sanitizeCssColor(el.fontColor, '#FFFFFF'),
          fontFamily: el.fontFamily || '"Plus Jakarta Sans", Inter, sans-serif',
          fontSize: `clamp(8px, ${fontSizeCqw.toFixed(3)}cqw, ${(el.fontSize ?? 18) * 1.4}px)`,
          fontWeight: el.fontWeight || '800',
          letterSpacing: el.letterSpacing ? `${el.letterSpacing}px` : undefined,
          lineHeight: el.lineHeight ?? 1.15,
          textTransform: el.textTransform || 'none',
          textShadow: el.textShadow || undefined,
          WebkitTextStroke:
            el.textOutlineWidth && el.textOutlineWidth > 0
              ? `${el.textOutlineWidth}px ${sanitizeCssColor(el.textOutlineColor, '#000000')}`
              : undefined,
          display: 'flex',
          alignItems:
            el.verticalAlign === 'top'
              ? 'flex-start'
              : el.verticalAlign === 'bottom'
                ? 'flex-end'
                : 'center',
          justifyContent:
            el.textAlign === 'left'
              ? 'flex-start'
              : el.textAlign === 'right'
                ? 'flex-end'
                : 'center',
          textAlign: el.textAlign || 'center',
          overflow: 'hidden',
        };

        const activeImgUrl =
          el.kind === 'brand_logo'
            ? sanitizeSafeMediaOrLinkUrl(el.imageUrl) || resolvedBrandLogo
            : el.kind === 'sponsor_logo'
              ? sanitizeSafeMediaOrLinkUrl(el.imageUrl) || sponsorUrl
              : el.bindingKey === 'teamA.logo' || el.bindingKey === 'teamB.logo'
                ? resolved?.imageUrl || sanitizeSafeMediaOrLinkUrl(el.imageUrl)
                : sanitizeSafeMediaOrLinkUrl(el.imageUrl);

        if (el.kind === 'qr') {
          return (
            <div key={el.id} style={itemStyle}>
              <BroadcastQrImg
                url={el.qrUrl || 'https://maidanlive.com'}
                sizePx={Math.max(48, Math.min(256, Math.round(el.width)))}
                className="w-full h-full object-contain rounded"
              />
            </div>
          );
        }

        if (
          el.kind === 'image' ||
          el.kind === 'brand_logo' ||
          el.kind === 'sponsor_logo' ||
          el.bindingKey === 'teamA.logo' ||
          el.bindingKey === 'teamB.logo'
        ) {
          return (
            <div key={el.id} style={itemStyle}>
              {activeImgUrl ? (
                <img
                  src={activeImgUrl}
                  alt={el.layerName}
                  referrerPolicy="no-referrer"
                  style={{ objectFit: el.objectFit || 'contain' }}
                  className="w-full h-full"
                />
              ) : (
                <span className="text-[10px] font-black tracking-wider opacity-80 truncate">
                  {resolved?.text || el.layerName.slice(0, 6)}
                </span>
              )}
            </div>
          );
        }

        if (el.kind === 'shape') {
          return <div key={el.id} style={itemStyle} />;
        }

        if (el.kind === 'icon') {
          return (
            <div key={el.id} style={itemStyle}>
              <span>{renderIconGlyph(el.iconName)}</span>
            </div>
          );
        }

        const displayText = resolved ? resolved.text : el.text ?? el.layerName;

        return (
          <div key={el.id} style={itemStyle}>
            <div className="flex items-center gap-1.5 min-w-0 max-w-full">
              {resolved?.isLiveDot && (
                <span className="w-2 h-2 rounded-full bg-white animate-pulse shrink-0" />
              )}
              <span className="truncate">{displayText}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
});

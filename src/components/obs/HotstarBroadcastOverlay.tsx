import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { BroadcastOverlayConfig, LiveScoreData, LiveStreamData } from '../../types/index.ts';
import type {
  ActiveBroadcastEventItem,
  BroadcastEventPhase,
} from '../../hooks/useBroadcastEventQueue.ts';
import {
  DEFAULT_OBS_BOX,
  clampScoreboardGeometryBox,
  computeOverlayMetrics,
  shouldShowScoreboardTakeover,
  type OverlayPosition,
} from '../../utils/overlayConfig.ts';
import { normalizeLowerThirdSystemConfig } from '../../utils/scoreboardCanvasNormalizer.ts';
import { resolveObsTheme } from './obsTheme.ts';
import { ScoreboardStyleRenderer } from './ScoreboardStyleRenderer.tsx';
import { ScoreboardEventTakeoverOverlay } from './ScoreboardEventTakeoverOverlay.tsx';
import { LowerThirdReplacementView } from './LowerThirdReplacementView.tsx';
import {
  RotatingTelemetryStrip,
  resolveMatchStateTheme,
  useScoreChangeFlash,
} from './ScoreboardLiveEnhancements.tsx';

interface HotstarBroadcastOverlayProps {
  stream: LiveStreamData;
  score: LiveScoreData | null;
  config: BroadcastOverlayConfig;
  isPortrait?: boolean;
  serverClockOffsetMs?: number;
  className?: string;
  activeEventItem?: ActiveBroadcastEventItem | null;
  isEventExiting?: boolean;
  eventPhase?: BroadcastEventPhase;
  destination?: 'obs' | 'viewer';
  brandLogoUrl?: string;
}

const POSITION_CLASSES: Record<OverlayPosition, string> = {
  'top-left': 'items-start justify-start',
  'top-center': 'items-start justify-center',
  'top-right': 'items-start justify-end',
  'bottom-left': 'items-end justify-start',
  'bottom-center': 'items-end justify-center',
  'bottom-right': 'items-end justify-end',
};

export function HotstarBroadcastOverlay({
  stream,
  score,
  config,
  isPortrait = false,
  serverClockOffsetMs = 0,
  className = '',
  activeEventItem = null,
  isEventExiting = false,
  eventPhase,
  destination = 'obs',
  brandLogoUrl,
}: HotstarBroadcastOverlayProps) {
  const isVisible = Boolean(config.visible) && config.mode !== 'hidden';
  const position = config.position || 'bottom-center';
  const theme = resolveObsTheme(config);
  const styleId = config.style || 'broadcast_classic';
  const isCustomCanvas =
    styleId === 'custom_designer' &&
    Boolean(config.customScoreboardDesign?.canvasLayout?.useCanvasLayout) &&
    (config.customScoreboardDesign?.canvasLayout?.elements?.length || 0) > 0;
  const isFullWidthBar =
    !isCustomCanvas &&
    (config.mode === 'full' || config.mode === 'compact') &&
    styleId !== 'minimal_corner_bug';

  const lowerThirdSystem = normalizeLowerThirdSystemConfig(config.lowerThirdSystem);
  const rawActiveOverlay = lowerThirdSystem.activeOverlay || null;
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const matchStateTheme = resolveMatchStateTheme(stream, score);
  const scoreFlashKey = useScoreChangeFlash(score);
  const showEnhancementStrip =
    !isCustomCanvas &&
    config.mode !== 'score_only' &&
    styleId !== 'minimal_corner_bug' &&
    stream.status === 'LIVE';

  useEffect(() => {
    if (!rawActiveOverlay?.expiresAtIso) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [rawActiveOverlay?.instanceId, rawActiveOverlay?.expiresAtIso]);

  const validActiveOverlay = (() => {
    if (!rawActiveOverlay) return null;
    if (rawActiveOverlay.expiresAtIso) {
      const exp = Date.parse(rawActiveOverlay.expiresAtIso);
      if (Number.isFinite(exp) && exp <= nowMs + serverClockOffsetMs) {
        return null;
      }
    }
    const targets = rawActiveOverlay.overlay.outputTargets;
    const destOk = destination === 'obs' ? targets.obs !== false : targets.viewer !== false;
    const oriOk = isPortrait ? targets.portrait !== false : targets.landscape !== false;
    return destOk && oriOk ? rawActiveOverlay : null;
  })();

  const replacesScoreboard = Boolean(
    validActiveOverlay && validActiveOverlay.overlay.replaceScoreboardArea !== false
  );
  const scoreboardAllowed =
    isVisible && lowerThirdSystem.scoreboardVisible !== false && !replacesScoreboard;

  const activeLowerThirdGeom = validActiveOverlay
    ? isPortrait
      ? validActiveOverlay.overlay.portrait
      : validActiveOverlay.overlay.landscape
    : null;
  const activeLowerThirdPreset = activeLowerThirdGeom?.positionPreset || 'scoreboard_area';
  const lowerThirdInScoreboardSlot = Boolean(
    validActiveOverlay && activeLowerThirdPreset === 'scoreboard_area'
  );

  const metrics = computeOverlayMetrics(config, isPortrait);
  const obsBox = config.obsBox?.enabled
    ? clampScoreboardGeometryBox(config.obsBox, DEFAULT_OBS_BOX)
    : null;
  const slideOffsetY = position.startsWith('top') ? -14 : 14;
  const isPortraitEdgeToEdge = isPortrait && isFullWidthBar && metrics.barWidthPct >= 98;
  const hasCustomMarginX = typeof config.marginX === 'number' && Number.isFinite(config.marginX);
  const hasCustomMarginY = typeof config.marginY === 'number' && Number.isFinite(config.marginY);
  const containerPaddingClass =
    hasCustomMarginX || hasCustomMarginY
      ? ''
      : isPortraitEdgeToEdge
        ? 'px-0 py-3'
        : isPortrait
          ? 'p-3'
          : 'px-4 py-7';

  const containerStyle: React.CSSProperties | undefined =
    !obsBox && (hasCustomMarginX || hasCustomMarginY)
      ? {
          paddingLeft: hasCustomMarginX ? `${config.marginX}px` : isPortraitEdgeToEdge ? '0px' : isPortrait ? '12px' : '16px',
          paddingRight: hasCustomMarginX ? `${config.marginX}px` : isPortraitEdgeToEdge ? '0px' : isPortrait ? '12px' : '16px',
          paddingTop: hasCustomMarginY ? `${config.marginY}px` : isPortrait ? '12px' : '28px',
          paddingBottom: hasCustomMarginY ? `${config.marginY}px` : isPortrait ? '12px' : '28px',
        }
      : undefined;

  const wrapperWidthClass = obsBox
    ? 'w-full'
    : isCustomCanvas
      ? 'w-auto max-w-full'
      : isFullWidthBar
        ? 'w-full'
        : 'w-auto max-w-[95%]';

  const fontFamilyStyle: React.CSSProperties | undefined =
    config.fontFamily === 'mono'
      ? { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' }
      : config.fontFamily === 'sans'
        ? { fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }
        : config.fontFamily === 'display'
          ? { fontFamily: '"Rajdhani", "Plus Jakarta Sans", system-ui, sans-serif' }
          : undefined;

  const fontWeightStyle: React.CSSProperties | undefined =
    config.fontWeight === 'black'
      ? { fontWeight: 900 }
      : config.fontWeight === 'extrabold'
        ? { fontWeight: 800 }
        : config.fontWeight === 'bold'
          ? { fontWeight: 700 }
          : undefined;

  const wrapperStyle: React.CSSProperties | undefined = obsBox
    ? {
        position: 'absolute',
        left: `${obsBox.xPct}%`,
        top: `${obsBox.yPct}%`,
        width: `${obsBox.widthPct}%`,
        maxWidth: `${obsBox.widthPct}%`,
        ...(obsBox.heightPx > 0 ? { height: `${obsBox.heightPx}px`, overflow: 'hidden' } : {}),
        ...(obsBox.scale !== 1
          ? { transform: `scale(${obsBox.scale})`, transformOrigin: 'top left' }
          : {}),
        ...fontFamilyStyle,
        ...fontWeightStyle,
      }
    : {
        ...(isFullWidthBar
          ? { width: `${metrics.barWidthPct}%`, maxWidth: `${metrics.barWidthPct}%` }
          : {}),
        ...fontFamilyStyle,
        ...fontWeightStyle,
      };

  const hasCustomRadius = typeof config.borderRadius === 'number' && Number.isFinite(config.borderRadius);
  const hasCustomBorderWidth = typeof config.borderWidth === 'number' && Number.isFinite(config.borderWidth) && config.borderWidth > 0;
  const clipShellStyle: React.CSSProperties = {
    ...(hasCustomRadius ? { borderRadius: `${config.borderRadius}px` } : {}),
  };

  const scoreboardBorderStyle: React.CSSProperties = {
    ...(hasCustomRadius ? { borderRadius: `${config.borderRadius}px` } : {}),
    ...(hasCustomBorderWidth
      ? {
          borderWidth: `${config.borderWidth}px`,
          borderStyle: 'solid',
          borderColor: config.borderColor || theme.barBorder,
        }
      : {}),
    ...(typeof config.backgroundOpacity === 'number' &&
    Number.isFinite(config.backgroundOpacity) &&
    config.backgroundOpacity < 0.99
      ? {
          opacity: Math.max(0.25, Math.min(1, config.backgroundOpacity + 0.08)),
        }
      : {}),
  };

  const takeoverEnabled = shouldShowScoreboardTakeover(config);
  const resolvedEventPhase: BroadcastEventPhase =
    eventPhase ?? (activeEventItem ? (isEventExiting ? 'event_exit' : 'event_active') : 'idle');
  const isScoreboardHiddenBelow =
    takeoverEnabled &&
    (resolvedEventPhase === 'scoreboard_exit' ||
      resolvedEventPhase === 'event_active' ||
      resolvedEventPhase === 'event_exit');

  const scoreboardSlideStyle: React.CSSProperties = {
    ...scoreboardBorderStyle,
    transform: isScoreboardHiddenBelow ? 'translate3d(0, 110%, 0)' : 'translate3d(0, 0%, 0)',
    opacity: isScoreboardHiddenBelow
      ? 0
      : typeof scoreboardBorderStyle.opacity === 'number'
        ? scoreboardBorderStyle.opacity
        : 1,
    transition:
      resolvedEventPhase === 'scoreboard_exit'
        ? 'transform 280ms cubic-bezier(0.4, 0, 1, 1), opacity 210ms ease-in'
        : resolvedEventPhase === 'scoreboard_enter'
          ? 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1), opacity 230ms ease-out'
          : 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1), opacity 210ms ease-out',
    willChange: 'transform, opacity',
  };

  const nonSlotAlignClass = (() => {
    switch (activeLowerThirdPreset) {
      case 'top-left':
      case 'top-center':
      case 'top-right':
      case 'bottom-left':
      case 'bottom-center':
      case 'bottom-right':
        return POSITION_CLASSES[activeLowerThirdPreset];
      case 'center':
        return 'items-center justify-center';
      default:
        return POSITION_CLASSES['bottom-center'];
    }
  })();
  const isCustomPositionedLowerThird = Boolean(
    validActiveOverlay && activeLowerThirdPreset === 'custom' && activeLowerThirdGeom
  );

  return (
    <div
      style={containerStyle}
      className={`relative w-full h-full pointer-events-none select-none ${
        obsBox ? '' : `flex ${containerPaddingClass} ${POSITION_CLASSES[position]}`
      } ${className}`}
    >
      <AnimatePresence mode="wait">
        {validActiveOverlay && lowerThirdInScoreboardSlot ? (
          <motion.div
            key={`lt-slot-${validActiveOverlay.instanceId}`}
            initial={{ opacity: 0, y: slideOffsetY }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: slideOffsetY }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            style={wrapperStyle}
            className={`pointer-events-auto min-w-0 flex justify-center ${wrapperWidthClass}`}
          >
            <LowerThirdReplacementView
              activeState={validActiveOverlay}
              config={config}
              isPortrait={isPortrait}
              destination={destination}
              serverClockOffsetMs={serverClockOffsetMs}
            />
          </motion.div>
        ) : (
          scoreboardAllowed && (
            <motion.div
              key="scoreboard-primary-slot"
              initial={{ opacity: 0, y: slideOffsetY }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: slideOffsetY }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              style={wrapperStyle}
              className={`pointer-events-auto min-w-0 transition-[width,max-width] duration-200 ease-out ${wrapperWidthClass}`}
            >
              <div
                style={clipShellStyle}
                className={`relative overflow-hidden w-full ${hasCustomRadius ? '' : 'rounded-xl'} ${
                  matchStateTheme?.wrapperGlowClass || ''
                }`}
              >
                {scoreFlashKey > 0 && (
                  <div
                    key={`sf-${scoreFlashKey}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 ml-score-flash"
                    style={clipShellStyle}
                  />
                )}
                <div style={scoreboardSlideStyle} className="relative w-full overflow-hidden">
                  <ScoreboardStyleRenderer
                    stream={stream}
                    score={score}
                    config={config}
                    theme={theme}
                    isPortrait={isPortrait}
                    serverClockOffsetMs={serverClockOffsetMs}
                    brandLogoUrl={brandLogoUrl}
                    fitBox={Boolean(obsBox)}
                  />
                  {showEnhancementStrip && (
                    <RotatingTelemetryStrip
                      stream={stream}
                      score={score}
                      isPortrait={isPortrait}
                      stateTheme={matchStateTheme}
                    />
                  )}
                </div>
                <ScoreboardEventTakeoverOverlay
                  activeItem={activeEventItem}
                  isExiting={isEventExiting}
                  phase={resolvedEventPhase}
                  overlayConfig={config}
                  compact={config.mode === 'compact' || config.mode === 'score_only'}
                  isPortrait={isPortrait}
                />
              </div>
            </motion.div>
          )
        )}
      </AnimatePresence>

      {/* Independent-position Lower-Third Overlay (when positionPreset != scoreboard_area) */}
      <AnimatePresence>
        {validActiveOverlay && !lowerThirdInScoreboardSlot && (
          isCustomPositionedLowerThird && activeLowerThirdGeom ? (
            <div
              key={`lt-pos-${validActiveOverlay.instanceId}`}
              style={{
                left: `${activeLowerThirdGeom.xPct}%`,
                top: `${activeLowerThirdGeom.yPct}%`,
              }}
              className="absolute pointer-events-none"
            >
              <LowerThirdReplacementView
                activeState={validActiveOverlay}
                config={config}
                isPortrait={isPortrait}
                destination={destination}
                serverClockOffsetMs={serverClockOffsetMs}
              />
            </div>
          ) : (
            <div
              key={`lt-pos-${validActiveOverlay.instanceId}`}
              className={`absolute inset-0 pointer-events-none flex ${
                isPortrait ? 'p-3' : 'px-4 py-7'
              } ${nonSlotAlignClass}`}
            >
              <LowerThirdReplacementView
                activeState={validActiveOverlay}
                config={config}
                isPortrait={isPortrait}
                destination={destination}
                serverClockOffsetMs={serverClockOffsetMs}
              />
            </div>
          )
        )}
      </AnimatePresence>
    </div>
  );
}



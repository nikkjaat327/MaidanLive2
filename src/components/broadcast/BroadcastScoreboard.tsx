import React, { memo, useEffect, useRef, useState } from 'react';
import { BroadcastOverlayConfig, NormalizedBroadcast } from '../../types/index.ts';
import type {
  ActiveBroadcastEventItem,
  BroadcastEventPhase,
} from '../../hooks/useBroadcastEventQueue.ts';
import { ScoreboardEventTakeoverOverlay } from '../obs/ScoreboardEventTakeoverOverlay.tsx';
import { TeamAvatar } from '../common/TeamAvatar.tsx';
import {
  normalizeOverlayConfig,
  resolveBrandLogoUrl,
  shouldShowScoreboardTakeover,
} from '../../utils/overlayConfig.ts';
import { useEnvBrandLogo } from '../../hooks/useEnvBrandLogo.ts';

interface BroadcastScoreboardProps {
  broadcast: NormalizedBroadcast;
  compact?: boolean;
  layoutMode?: 'auto' | 'portrait' | 'landscape';
  hideSubStrip?: boolean;
  className?: string;
  activeEventItem?: ActiveBroadcastEventItem | null;
  isEventExiting?: boolean;
  eventPhase?: BroadcastEventPhase;
  overlayConfig?: BroadcastOverlayConfig;
}

function useScoreChangePulse(primaryA: string, primaryB: string) {
  const prevRef = useRef<{ a: string; b: string }>({ a: primaryA, b: primaryB });
  const [pulseA, setPulseA] = useState(false);
  const [pulseB, setPulseB] = useState(false);

  useEffect(() => {
    let tA: number | undefined;
    let tB: number | undefined;
    if (prevRef.current.a !== primaryA) {
      prevRef.current.a = primaryA;
      setPulseA(true);
      tA = window.setTimeout(() => setPulseA(false), 480);
    }
    if (prevRef.current.b !== primaryB) {
      prevRef.current.b = primaryB;
      setPulseB(true);
      tB = window.setTimeout(() => setPulseB(false), 480);
    }
    return () => {
      if (tA) window.clearTimeout(tA);
      if (tB) window.clearTimeout(tB);
    };
  }, [primaryA, primaryB]);

  return { pulseA, pulseB };
}

function useAutoPortraitDetect(explicitMode: 'auto' | 'portrait' | 'landscape') {
  const [autoPortrait, setAutoPortrait] = useState(() =>
    typeof window !== 'undefined'
      ? window.innerWidth < 768 && window.innerHeight > window.innerWidth
      : false
  );

  useEffect(() => {
    if (explicitMode !== 'auto' || typeof window === 'undefined') return;
    const sync = () => {
      setAutoPortrait(window.innerWidth < 768 && window.innerHeight > window.innerWidth);
    };
    sync();
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, [explicitMode]);

  if (explicitMode === 'portrait') return true;
  if (explicitMode === 'landscape') return false;
  return autoPortrait;
}

export const BroadcastScoreboard = memo(function BroadcastScoreboard({
  broadcast,
  compact = false,
  layoutMode = 'auto',
  hideSubStrip = false,
  className = '',
  activeEventItem = null,
  isEventExiting = false,
  eventPhase,
  overlayConfig,
}: BroadcastScoreboardProps) {
  const cfg = normalizeOverlayConfig(overlayConfig || broadcast.raw?.overlayConfig);
  const envLogo = useEnvBrandLogo();
  const logoUrl = resolveBrandLogoUrl(cfg, envLogo);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [logoUrl]);

  const isPortrait = useAutoPortraitDetect(layoutMode);
  const { pulseA, pulseB } = useScoreChangePulse(
    broadcast.teamA.primaryText,
    broadcast.teamB.primaryText
  );

  const takeoverEnabled = shouldShowScoreboardTakeover(cfg);
  const resolvedEventPhase: BroadcastEventPhase =
    eventPhase ?? (activeEventItem ? (isEventExiting ? 'event_exit' : 'event_active') : 'idle');
  const isScoreboardHiddenBelow =
    takeoverEnabled &&
    (resolvedEventPhase === 'scoreboard_exit' ||
      resolvedEventPhase === 'event_active' ||
      resolvedEventPhase === 'event_exit');
  const scoreboardSlideStyle: React.CSSProperties = {
    transform: isScoreboardHiddenBelow ? 'translate3d(0, 110%, 0)' : 'translate3d(0, 0%, 0)',
    opacity: isScoreboardHiddenBelow ? 0 : 1,
    transition:
      resolvedEventPhase === 'scoreboard_exit'
        ? 'transform 280ms cubic-bezier(0.4, 0, 1, 1), opacity 210ms ease-in'
        : resolvedEventPhase === 'scoreboard_enter'
          ? 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1), opacity 230ms ease-out'
          : 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1), opacity 210ms ease-out',
    willChange: 'transform, opacity',
  };

  // Unified 100%-width stacked Broadcast Scoreboard layout across BOTH Portrait and Landscape
  if (compact) {
    return (
      <section
        aria-label={`${broadcast.sport} Live Scoreboard`}
        data-scoreboard-layout={isPortrait ? 'portrait' : 'landscape'}
        className={`relative w-full rounded-none overflow-hidden text-white ${className}`}
      >
        <div
          style={scoreboardSlideStyle}
          className="relative w-full bg-[#0A1120]/95 backdrop-blur-md border-y border-slate-700/85 shadow-2xl overflow-hidden"
        >
        <div className="flex items-center justify-between gap-2 px-2.5 py-0.5 bg-slate-950/95 border-b border-slate-800/90">
          <div className="flex items-center gap-1.5 min-w-0">
            {cfg.showBrandLogo && logoUrl && !logoFailed && (
              <img
                src={logoUrl}
                alt="Broadcast Logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                style={{
                  height: '14px',
                  opacity: cfg.brandLogoOpacity,
                }}
                className="w-auto object-contain shrink-0"
              />
            )}
            <div className="inline-flex items-center gap-1 rounded px-1.5 py-[1px] bg-[#EA580C]/20 border border-[#EA580C]/45 shrink-0">
              {broadcast.centerMeta.isLive && (
                <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
              )}
              <span className="font-display text-[9px] font-extrabold uppercase tracking-wider text-orange-300">
                {broadcast.centerMeta.statusLabel}
              </span>
            </div>
            <span className="text-[10px] font-semibold text-slate-300 truncate">
              {broadcast.centerMeta.periodLabel || broadcast.sport}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {broadcast.centerMeta.timerOrClock ? (
              <span className="font-mono text-[11px] font-bold tabular-nums text-white">
                {broadcast.centerMeta.timerOrClock}
              </span>
            ) : (
              broadcast.tournamentName && (
                <span className="text-[9px] font-display font-bold uppercase tracking-wider text-slate-400 truncate max-w-[120px]">
                  {broadcast.tournamentName}
                </span>
              )
            )}
          </div>
        </div>

        <div className="divide-y divide-white/10">
          <div className="bg-gradient-to-r from-[#0B3B8C] via-[#102E6B] to-[#0E1F47] px-2.5 py-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <TeamAvatar name={broadcast.teamA.name} logoUrl={broadcast.teamA.logoUrl} size="sm" />
              <div className="min-w-0 flex items-center gap-1.5">
                <span className="font-display text-xs font-bold tracking-tight text-white truncate">
                  {broadcast.teamA.name}
                </span>
                {broadcast.teamA.badgeText && (
                  <span className="inline-flex px-1 py-[1px] rounded bg-white/15 text-[8px] font-bold uppercase tracking-wider text-amber-300 shrink-0">
                    {broadcast.teamA.badgeText}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-baseline gap-1.5 shrink-0">
              {broadcast.teamA.secondaryText && (
                <span className="font-mono text-[10px] text-blue-200/90 tabular-nums">
                  {broadcast.teamA.secondaryText}
                </span>
              )}
              <span
                className={`font-display text-base font-extrabold text-white tabular-nums leading-none ${
                  pulseA ? 'ml-score-pulse' : ''
                }`}
              >
                {broadcast.teamA.primaryText}
              </span>
            </div>
          </div>

          <div className="bg-gradient-to-r from-[#991B1B] via-[#7A1822] to-[#3B1221] px-2.5 py-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <TeamAvatar name={broadcast.teamB.name} logoUrl={broadcast.teamB.logoUrl} size="sm" />
              <div className="min-w-0 flex items-center gap-1.5">
                <span className="font-display text-xs font-bold tracking-tight text-white truncate">
                  {broadcast.teamB.name}
                </span>
                {broadcast.teamB.badgeText && (
                  <span className="inline-flex px-1 py-[1px] rounded bg-white/15 text-[8px] font-bold uppercase tracking-wider text-amber-300 shrink-0">
                    {broadcast.teamB.badgeText}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-baseline gap-1.5 shrink-0">
              {broadcast.teamB.secondaryText && (
                <span className="font-mono text-[10px] text-red-100/90 tabular-nums">
                  {broadcast.teamB.secondaryText}
                </span>
              )}
              <span
                className={`font-display text-base font-extrabold text-white tabular-nums leading-none ${
                  pulseB ? 'ml-score-pulse' : ''
                }`}
              >
                {broadcast.teamB.primaryText}
              </span>
            </div>
          </div>
        </div>

        </div>

        <ScoreboardEventTakeoverOverlay
          activeItem={activeEventItem}
          isExiting={isEventExiting}
          phase={resolvedEventPhase}
          overlayConfig={cfg}
          compact
          isPortrait={isPortrait}
        />
      </section>
    );
  }

  return (
    <section
      aria-label={`${broadcast.sport} Live Scoreboard`}
      data-scoreboard-layout={isPortrait ? 'portrait' : 'landscape'}
      className={`relative w-full rounded-none lg:rounded-xl overflow-hidden text-white ${className}`}
    >
      <div
        style={scoreboardSlideStyle}
        className="relative w-full bg-[#0A1120] border-y lg:border border-slate-700/85 rounded-none lg:rounded-xl shadow-2xl overflow-hidden"
      >
      {/* Top Meta Bar (Status, Clock, Period, Logo) — identical across Portrait & Landscape */}
      <div className="flex items-center justify-between gap-2.5 px-3.5 py-2 bg-slate-950 border-b border-slate-800/90">
        <div className="flex items-center gap-2 min-w-0">
          {cfg.showBrandLogo && logoUrl && !logoFailed && (
            <img
              src={logoUrl}
              alt="Broadcast Logo"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              style={{
                height: `${Math.max(18, Math.min(26, Math.round(cfg.brandLogoSize * 0.3)))}px`,
                opacity: cfg.brandLogoOpacity,
              }}
              className="w-auto object-contain shrink-0"
            />
          )}
          <div className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 bg-[#EA580C]/20 border border-[#EA580C]/45 shrink-0">
            {broadcast.centerMeta.isLive && (
              <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
            )}
            <span className="font-display text-[10px] font-extrabold uppercase tracking-wider text-orange-300">
              {broadcast.centerMeta.statusLabel}
            </span>
          </div>
          <span className="text-xs font-semibold text-slate-300 truncate">
            {broadcast.centerMeta.periodLabel || broadcast.sport}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {broadcast.centerMeta.timerOrClock ? (
            <span className="font-mono text-sm font-bold tabular-nums text-white">
              {broadcast.centerMeta.timerOrClock}
            </span>
          ) : (
            broadcast.tournamentName && (
              <span className="text-[11px] font-display font-bold uppercase tracking-wider text-slate-400 truncate max-w-[180px]">
                {broadcast.tournamentName}
              </span>
            )
          )}
        </div>
      </div>

      {/* Full-Width Stacked Team Rows */}
      <div className="divide-y divide-white/10">
        <div className="bg-gradient-to-r from-[#0B3B8C] via-[#102E6B] to-[#0E1F47] px-3.5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamAvatar name={broadcast.teamA.name} logoUrl={broadcast.teamA.logoUrl} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-display text-[15px] font-bold tracking-tight text-white truncate">
                  {broadcast.teamA.name}
                </span>
                {broadcast.teamA.badgeText && (
                  <span className="inline-flex px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-bold uppercase tracking-wider text-amber-300 shrink-0">
                    {broadcast.teamA.badgeText}
                  </span>
                )}
              </div>
              {broadcast.teamA.playerLine && (
                <p className="text-xs font-medium text-blue-100/95 truncate mt-0.5">
                  {broadcast.teamA.playerLine}
                </p>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <span
              className={`block font-display text-2xl font-extrabold text-white tabular-nums leading-none ${
                pulseA ? 'ml-score-pulse' : ''
              }`}
            >
              {broadcast.teamA.primaryText}
            </span>
            {broadcast.teamA.secondaryText && (
              <p className="font-mono text-xs text-blue-200/95 tabular-nums mt-1">
                {broadcast.teamA.secondaryText}
              </p>
            )}
          </div>
        </div>

        <div className="bg-gradient-to-r from-[#991B1B] via-[#7A1822] to-[#3B1221] px-3.5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamAvatar name={broadcast.teamB.name} logoUrl={broadcast.teamB.logoUrl} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-display text-[15px] font-bold tracking-tight text-white truncate">
                  {broadcast.teamB.name}
                </span>
                {broadcast.teamB.badgeText && (
                  <span className="inline-flex px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-bold uppercase tracking-wider text-amber-300 shrink-0">
                    {broadcast.teamB.badgeText}
                  </span>
                )}
              </div>
              {broadcast.teamB.playerLine && (
                <p className="text-xs font-medium text-red-100/95 truncate mt-0.5">
                  {broadcast.teamB.playerLine}
                </p>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <span
              className={`block font-display text-2xl font-extrabold text-white tabular-nums leading-none ${
                pulseB ? 'ml-score-pulse' : ''
              }`}
            >
              {broadcast.teamB.primaryText}
            </span>
            {broadcast.teamB.secondaryText && (
              <p className="font-mono text-xs text-red-100/95 tabular-nums mt-1">
                {broadcast.teamB.secondaryText}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Sub-Info Strip (Equation / CRR / Raid Clock / Set Scores) */}
      {!hideSubStrip && broadcast.subStripItems.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3.5 py-2 bg-slate-950/90 border-t border-slate-800/90 text-xs">
          {broadcast.subStripItems.map((item, idx) => (
            <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              <span className="text-slate-400 font-semibold uppercase text-[10px]">
                {item.label}:
              </span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  item.accent === 'red'
                    ? 'text-red-300'
                    : item.accent === 'emerald'
                      ? 'text-emerald-300'
                      : item.accent === 'orange'
                        ? 'text-orange-300'
                        : item.accent === 'blue'
                          ? 'text-sky-300'
                          : 'text-white'
                }`}
              >
                {item.value}
              </span>
            </span>
          ))}
        </div>
      )}

      </div>

      <ScoreboardEventTakeoverOverlay
        activeItem={activeEventItem}
        isExiting={isEventExiting}
        phase={resolvedEventPhase}
        overlayConfig={cfg}
        compact={false}
        isPortrait={isPortrait}
      />
    </section>
  );
});

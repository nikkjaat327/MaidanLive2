import React, { memo, useEffect, useRef, useState } from 'react';
import { BroadcastOverlayConfig, NormalizedBroadcast } from '../../types/index.ts';
import type { ActiveBroadcastEventItem } from '../../hooks/useBroadcastEventQueue.ts';
import { BroadcastTeamWing } from './BroadcastTeamWing.tsx';
import { BroadcastCenterShield } from './BroadcastCenterShield.tsx';
import { ScoreboardEventTakeoverOverlay } from '../obs/ScoreboardEventTakeoverOverlay.tsx';
import { TeamAvatar } from '../common/TeamAvatar.tsx';
import { normalizeOverlayConfig, resolveBrandLogoUrl } from '../../utils/overlayConfig.ts';
import { useEnvBrandLogo } from '../../hooks/useEnvBrandLogo.ts';

interface BroadcastScoreboardProps {
  broadcast: NormalizedBroadcast;
  compact?: boolean;
  layoutMode?: 'auto' | 'portrait' | 'landscape';
  hideSubStrip?: boolean;
  className?: string;
  activeEventItem?: ActiveBroadcastEventItem | null;
  isEventExiting?: boolean;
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

  if (isPortrait) {
    if (!compact) {
      return (
        <section
          aria-label={`${broadcast.sport} Portrait Live Scoreboard`}
          data-scoreboard-layout="portrait"
          className={`relative w-full bg-[#0A1120] border-y sm:border border-slate-700/85 rounded-none sm:rounded-xl overflow-hidden shadow-2xl text-white ${className}`}
        >
          {/* Full-Width Portrait Top Meta Bar (Status, Clock, Period, Logo) */}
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
                  <span className="text-[11px] font-display font-bold uppercase tracking-wider text-slate-400 truncate max-w-[140px]">
                    {broadcast.tournamentName}
                  </span>
                )
              )}
            </div>
          </div>

          {/* Full-Width Stacked Team Rows for Effortless Portrait Readability */}
          <div className="divide-y divide-white/10">
            <div className="bg-gradient-to-r from-[#0B3B8C] via-[#102E6B] to-[#0E1F47] px-3.5 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <TeamAvatar
                  name={broadcast.teamA.name}
                  logoUrl={broadcast.teamA.logoUrl}
                  size="md"
                />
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
                <TeamAvatar
                  name={broadcast.teamB.name}
                  logoUrl={broadcast.teamB.logoUrl}
                  size="md"
                />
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

          {/* Portrait Sub-Info Strip (Equation / CRR / Raid Clock / Set Scores) */}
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

          <ScoreboardEventTakeoverOverlay
            activeItem={activeEventItem}
            isExiting={isEventExiting}
            overlayConfig={cfg}
            compact={false}
            isPortrait
          />
        </section>
      );
    }

    return (
      <section
        aria-label={`${broadcast.sport} Portrait Live Scoreboard`}
        data-scoreboard-layout="portrait"
        className={`relative w-full bg-[#0A1120] border border-slate-700/85 rounded-md sm:rounded-xl overflow-hidden shadow-2xl text-white ${className}`}
      >
        {/* Symmetrical Equal-Width Portrait Score Strip for Compact Video Overlay */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch">
          <BroadcastTeamWing
            side="left"
            name={broadcast.teamA.name}
            shortName={broadcast.teamA.shortName}
            logoUrl={broadcast.teamA.logoUrl}
            primaryText={broadcast.teamA.primaryText}
            secondaryText={broadcast.teamA.secondaryText}
            playerLine={broadcast.teamA.playerLine}
            badgeText={broadcast.teamA.badgeText}
            compact
            isPortrait
            pulseScore={pulseA}
          />

          <BroadcastCenterShield
            sport={broadcast.sport}
            statusLabel={broadcast.centerMeta.statusLabel}
            timerOrClock={broadcast.centerMeta.timerOrClock}
            periodLabel={broadcast.centerMeta.periodLabel}
            isLive={broadcast.centerMeta.isLive}
            compact
          />

          <BroadcastTeamWing
            side="right"
            name={broadcast.teamB.name}
            shortName={broadcast.teamB.shortName}
            logoUrl={broadcast.teamB.logoUrl}
            primaryText={broadcast.teamB.primaryText}
            secondaryText={broadcast.teamB.secondaryText}
            playerLine={broadcast.teamB.playerLine}
            badgeText={broadcast.teamB.badgeText}
            compact
            isPortrait
            pulseScore={pulseB}
          />
        </div>

        <ScoreboardEventTakeoverOverlay
          activeItem={activeEventItem}
          isExiting={isEventExiting}
          overlayConfig={cfg}
          compact
          isPortrait
        />
      </section>
    );
  }

  return (
    <div
      data-scoreboard-layout="landscape"
      className={`relative bg-[#0A1120] border border-slate-700/80 rounded-xl overflow-hidden shadow-2xl ${className}`}
    >
      {cfg.showBrandLogo && logoUrl && !logoFailed && (
        <div className="flex items-center justify-between px-3 py-1 bg-slate-950/90 border-b border-slate-800/80">
          <img
            src={logoUrl}
            alt="Broadcast Logo"
            referrerPolicy="no-referrer"
            onError={() => setLogoFailed(true)}
            style={{
              height: `${Math.max(18, Math.min(34, Math.round(cfg.brandLogoSize * 0.34)))}px`,
              opacity: cfg.brandLogoOpacity,
            }}
            className="w-auto object-contain"
          />
          {broadcast.tournamentName && (
            <span className="text-[10px] font-display font-bold uppercase tracking-wider text-slate-300 truncate max-w-[65%]">
              {broadcast.tournamentName}
            </span>
          )}
        </div>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch">
        <BroadcastTeamWing
          side="left"
          name={broadcast.teamA.name}
          shortName={broadcast.teamA.shortName}
          logoUrl={broadcast.teamA.logoUrl}
          primaryText={broadcast.teamA.primaryText}
          secondaryText={broadcast.teamA.secondaryText}
          playerLine={broadcast.teamA.playerLine}
          badgeText={broadcast.teamA.badgeText}
          compact={compact}
          isPortrait={false}
          pulseScore={pulseA}
        />

        <BroadcastCenterShield
          sport={broadcast.sport}
          statusLabel={broadcast.centerMeta.statusLabel}
          timerOrClock={broadcast.centerMeta.timerOrClock}
          periodLabel={broadcast.centerMeta.periodLabel}
          isLive={broadcast.centerMeta.isLive}
          compact={compact}
        />

        <BroadcastTeamWing
          side="right"
          name={broadcast.teamB.name}
          shortName={broadcast.teamB.shortName}
          logoUrl={broadcast.teamB.logoUrl}
          primaryText={broadcast.teamB.primaryText}
          secondaryText={broadcast.teamB.secondaryText}
          playerLine={broadcast.teamB.playerLine}
          badgeText={broadcast.teamB.badgeText}
          compact={compact}
          isPortrait={false}
          pulseScore={pulseB}
        />
      </div>
      {!hideSubStrip && broadcast.subStripItems.length > 0 && !compact && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3.5 py-1.5 bg-slate-950/90 border-t border-slate-800/90 text-[11px]">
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
      <ScoreboardEventTakeoverOverlay
        activeItem={activeEventItem}
        isExiting={isEventExiting}
        overlayConfig={cfg}
        compact={compact}
        isPortrait={false}
      />
    </div>
  );
});

import { memo, useEffect, useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import { BroadcastOverlayConfig, LiveScoreData, LiveStreamData } from '../../../types/index.ts';
import type {
  ActiveBroadcastEventItem,
  BroadcastEventPhase,
} from '../../../hooks/useBroadcastEventQueue.ts';
import { BroadcastScoreboard } from '../../broadcast/BroadcastScoreboard.tsx';
import { KabaddiAnimations } from '../kabaddi/KabaddiAnimations.tsx';
import {
  computeEffectiveKabaddiClock,
  normalizeKabaddiDetails,
} from '../../../utils/kabaddiScoring.ts';
import { normalizeBroadcast } from '../../../utils/normalizeBroadcast.ts';
import { normalizeOverlayConfig } from '../../../utils/overlayConfig.ts';

interface BroadcastScoreboardOverlayProps {
  stream: LiveStreamData;
  score: LiveScoreData;
  compact?: boolean;
  layoutMode?: 'portrait' | 'landscape';
  activeEventItem?: ActiveBroadcastEventItem | null;
  isEventExiting?: boolean;
  eventPhase?: BroadcastEventPhase;
  overlayConfig?: BroadcastOverlayConfig;
}

export const BroadcastScoreboardOverlay = memo(function BroadcastScoreboardOverlay({
  stream,
  score,
  compact = false,
  layoutMode = 'landscape',
  activeEventItem = null,
  isEventExiting = false,
  eventPhase,
  overlayConfig,
}: BroadcastScoreboardOverlayProps) {
  const resultDeclared = Boolean(score.resultStatus && score.resultStatus !== 'NOT_DECLARED');
  const overlayCfg = useMemo(
    () => normalizeOverlayConfig(overlayConfig || stream.overlayConfig),
    [overlayConfig, stream.overlayConfig]
  );

  const isKabaddi = score.sportType === 'Kabaddi' || stream.gameName === 'Kabaddi';
  const kabaddiDetails = useMemo(
    () => (isKabaddi ? normalizeKabaddiDetails(score.sportSpecificDetails) : null),
    [isKabaddi, score.sportSpecificDetails]
  );
  const isClockActive = Boolean(
    kabaddiDetails &&
      !kabaddiDetails.matchCompleted &&
      (kabaddiDetails.clock.status === 'RUNNING' ||
        kabaddiDetails.clock.status === 'EXTRA_TIME' ||
        kabaddiDetails.clock.status === 'BREAK' ||
        kabaddiDetails.clock.timeoutActive ||
        kabaddiDetails.clock.raidRunning ||
        kabaddiDetails.doOrDie.active ||
        Boolean(kabaddiDetails.lastAllOut?.triggeredAtIso))
  );

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (!isClockActive) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [isClockActive]);

  const normalized = useMemo(
    () => normalizeBroadcast(stream, score, nowMs),
    [stream, score, nowMs]
  );
  const kabaddiEff = useMemo(
    () => (kabaddiDetails ? computeEffectiveKabaddiClock(kabaddiDetails, nowMs) : null),
    [kabaddiDetails, nowMs]
  );

  return (
    <div
      data-overlay-mode={layoutMode}
      className="flex flex-col items-stretch w-full gap-1 max-w-full"
    >
      {kabaddiDetails && kabaddiEff && (
        <KabaddiAnimations
          streamId={stream.id}
          teamAName={stream.teamAName || 'Team A'}
          teamBName={stream.teamBName || 'Team B'}
          doOrDie={kabaddiDetails.doOrDie}
          doOrDieVisible={kabaddiEff.doOrDieVisible}
          doOrDieRemainingSec={kabaddiEff.doOrDieRemainingSec}
          lastAllOut={kabaddiDetails.lastAllOut}
          allOutDurationSec={kabaddiDetails.rules.allOutBannerDurationSec}
          timeoutActive={kabaddiDetails.clock.timeoutActive}
          timeoutTeam={kabaddiDetails.clock.timeoutTeam}
          timeoutRemainingSec={kabaddiEff.timeoutRemainingSec}
          displaySettings={kabaddiDetails.viewerDisplaySettings}
          compact
          showTimer={false}
        />
      )}

      <BroadcastScoreboard
        broadcast={normalized}
        compact={compact}
        layoutMode={layoutMode}
        hideSubStrip={compact}
        className="w-full"
        activeEventItem={activeEventItem}
        isEventExiting={isEventExiting}
        eventPhase={eventPhase}
        overlayConfig={overlayCfg}
      />

      {resultDeclared && (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] sm:text-[11px] font-bold tracking-wide shadow-md max-w-full">
          <Trophy className="w-3 h-3 shrink-0" />
          <span className="uppercase shrink-0">
            {score.resultStatus === 'DECLARED'
              ? 'WINNER'
              : score.resultStatus === 'DRAW'
                ? 'DRAW'
                : score.resultStatus === 'TIE'
                  ? 'TIE'
                  : 'NO RESULT'}
          </span>
          <span className="truncate font-semibold">
            {score.resultDescription || score.winnerTeamName}
          </span>
        </div>
      )}
      {overlayCfg.liveMvpVisible && overlayCfg.liveMvpPlayerName && (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-slate-950/90 border border-amber-400/50 text-white text-[10px] sm:text-[11px] font-semibold shadow-md max-w-full">
          <AwardIcon />
          <span className="uppercase text-amber-300 font-bold shrink-0">
            {overlayCfg.liveMvpLabel || 'LIVE MVP'}
          </span>
          <span className="truncate font-bold">{overlayCfg.liveMvpPlayerName}</span>
          {overlayCfg.liveMvpStatsLine && (
            <span className="truncate font-mono text-slate-300">
              · {overlayCfg.liveMvpStatsLine}
            </span>
          )}
        </div>
      )}
    </div>
  );
});

function AwardIcon() {
  return <Trophy className="w-3 h-3 text-amber-400 shrink-0" />;
}

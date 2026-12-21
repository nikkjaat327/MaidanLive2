import { useEffect, useMemo, useRef, useState } from 'react';
import type { LiveScoreData, LiveStreamData } from '../../types/index.ts';
import {
  computeCricketChaseState,
  formatCricketOvers,
  getCurrentOverBalls,
  normalizeCricketDetails,
} from '../../utils/cricketScoring.ts';
import { normalizeKabaddiDetails } from '../../utils/kabaddiScoring.ts';

export interface MatchStateTheme {
  id:
    | 'powerplay'
    | 'free_hit'
    | 'final_over'
    | 'innings_break'
    | 'do_or_die'
    | 'super_tackle'
    | 'stoppage_time'
    | 'match_point';
  label: string;
  badgeClass: string;
  wrapperGlowClass: string;
}

function getLatestCricketDeliveryForCurrentInnings(
  details: ReturnType<typeof normalizeCricketDetails>
) {
  const hist = details.deliveryHistory || [];
  for (let i = hist.length - 1; i >= 0; i -= 1) {
    const item = hist[i];
    if (item && item.innings === details.innings) {
      return item;
    }
  }
  return null;
}

function getActiveKabaddiRaiderName(
  details: ReturnType<typeof normalizeKabaddiDetails>
): string {
  const timeline = details.raidTimeline || [];
  for (let i = timeline.length - 1; i >= 0; i -= 1) {
    const raid = timeline[i];
    if (!raid || raid.reverted) continue;
    if (raid.team === details.activeRaidingTeam && raid.playerName?.trim()) {
      return raid.playerName.trim();
    }
  }
  return '';
}

function getEffectiveKabaddiPlayersOnCourt(
  kd: ReturnType<typeof normalizeKabaddiDetails>,
  side: 'A' | 'B',
  rawDetails: Record<string, unknown>
): number {
  const maxPerSide = kd.rules?.playersPerSide ?? 7;
  const rawRoster = side === 'A' ? rawDetails.courtPlayersA : rawDetails.courtPlayersB;
  if (Array.isArray(rawRoster) && rawRoster.length > 0) {
    return side === 'A' ? kd.playersOnCourtA : kd.playersOnCourtB;
  }
  const rawVal = side === 'A' ? rawDetails.playersOnCourtA : rawDetails.playersOnCourtB;
  if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
    return Math.max(0, Math.min(maxPerSide, Math.round(rawVal)));
  }
  return side === 'A' ? kd.playersOnCourtA : kd.playersOnCourtB;
}

function getKabaddiAllOutCount(
  side: ReturnType<typeof normalizeKabaddiDetails>['teamA'],
  bonusPointsPerAllOut: number
): number {
  if (typeof side.allOutsInflicted === 'number' && Number.isFinite(side.allOutsInflicted)) {
    return Math.max(0, side.allOutsInflicted);
  }
  if (side.allOutPoints > 0) {
    const unit = Math.max(1, bonusPointsPerAllOut || 2);
    return Math.max(1, Math.round(side.allOutPoints / unit));
  }
  return 0;
}

export function resolveMatchStateTheme(
  stream: LiveStreamData,
  score: LiveScoreData | null
): MatchStateTheme | null {
  if (!score || stream.status !== 'LIVE') return null;
  const sport = score.sportType || stream.gameName || '';
  const details = (score.sportSpecificDetails || {}) as Record<string, unknown>;

  if (sport === 'Cricket') {
    const cd = normalizeCricketDetails(details);
    const chase = computeCricketChaseState(
      cd,
      stream.teamAName || 'Team A',
      stream.teamBName || 'Team B'
    );
    if (chase.isMatchCompleted) return null;

    const latestDelivery = getLatestCricketDeliveryForCurrentInnings(cd);
    const isFreeHit =
      Boolean(details.freeHit) ||
      Boolean(
        latestDelivery &&
          (String(latestDelivery.extraType || '').toUpperCase() === 'NO_BALL' ||
            String(latestDelivery.eventType || '').toUpperCase() === 'NO_BALL')
      );
    if (isFreeHit) {
      return {
        id: 'free_hit',
        label: 'FREE HIT',
        badgeClass: 'bg-emerald-500 text-slate-950 border-emerald-300',
        wrapperGlowClass: 'ml-powerplay-glow',
      };
    }

    if (chase.isInningsBreak) {
      return {
        id: 'innings_break',
        label: `INNINGS BREAK · TARGET ${chase.target}`,
        badgeClass: 'bg-amber-400 text-slate-950 border-amber-200',
        wrapperGlowClass: '',
      };
    }

    const oversLimit = cd.oversLimit || 0;
    const maxBalls = oversLimit * 6;
    const bowledBalls = cd.battingTeam === 'B' ? cd.teamBBalls || 0 : cd.teamABalls || 0;
    if (maxBalls > 0 && maxBalls - bowledBalls > 0 && maxBalls - bowledBalls <= 6) {
      return {
        id: 'final_over',
        label: 'FINAL OVER',
        badgeClass: 'bg-rose-500 text-white border-rose-300',
        wrapperGlowClass: 'ml-do-or-die-pulse',
      };
    }

    const powerplayBalls = oversLimit >= 10 ? Math.min(36, Math.max(12, Math.round(oversLimit * 0.3) * 6)) : 0;
    if (Boolean(details.powerplay) || (powerplayBalls > 0 && bowledBalls < powerplayBalls)) {
      return {
        id: 'powerplay',
        label: 'POWERPLAY',
        badgeClass: 'bg-cyan-400 text-slate-950 border-cyan-200',
        wrapperGlowClass: 'ml-powerplay-glow',
      };
    }
  }

  if (sport === 'Kabaddi') {
    const kd = normalizeKabaddiDetails(details);
    if (kd.matchCompleted) return null;

    const doOrDieExpiresAt = kd.doOrDie?.expiresAtIso ? Date.parse(kd.doOrDie.expiresAtIso) : NaN;
    const doOrDieTimerActive =
      Boolean(kd.doOrDie?.active) &&
      (!Number.isFinite(doOrDieExpiresAt) || doOrDieExpiresAt > Date.now());
    const pendingDoOrDie =
      kd.activeRaidingTeam === 'A' ? Boolean(kd.pendingDoOrDieA) : Boolean(kd.pendingDoOrDieB);

    if (doOrDieTimerActive || pendingDoOrDie) {
      return {
        id: 'do_or_die',
        label: 'DO-OR-DIE RAID',
        badgeClass: 'bg-red-600 text-white border-red-300',
        wrapperGlowClass: 'ml-do-or-die-pulse',
      };
    }

    const maxDefendersForSuperTackle = kd.rules?.superTackleMaxDefenders ?? 3;
    const defOnMat =
      kd.activeRaidingTeam === 'A'
        ? getEffectiveKabaddiPlayersOnCourt(kd, 'B', details)
        : getEffectiveKabaddiPlayersOnCourt(kd, 'A', details);
    if (defOnMat >= 1 && defOnMat <= maxDefendersForSuperTackle) {
      return {
        id: 'super_tackle',
        label: 'SUPER TACKLE ON',
        badgeClass: 'bg-amber-400 text-slate-950 border-amber-200',
        wrapperGlowClass: 'ml-super-tackle-glow',
      };
    }
  }

  if (sport === 'Football') {
    const mins = Number(details.timerMinutes ?? 0);
    const added = Number(details.stoppageMinutes ?? details.addedTime ?? 0);
    const periodText = String(details.half ?? details.period ?? '').toLowerCase();
    if (added > 0 || mins >= 90 || periodText.includes('extra') || periodText.includes('stoppage')) {
      return {
        id: 'stoppage_time',
        label: added > 0 ? `+${added}' STOPPAGE` : 'STOPPAGE TIME',
        badgeClass: 'bg-red-600 text-white border-red-300',
        wrapperGlowClass: 'ml-do-or-die-pulse',
      };
    }
  }

  if (sport === 'Volleyball') {
    const a = Number(score.teamAScore ?? 0);
    const b = Number(score.teamBScore ?? 0);
    const currentSet = Number(details.currentSet ?? 1);
    const bestOfSets = Number(details.bestOfSets ?? 3);
    const target = currentSet >= bestOfSets ? 15 : 25;
    if (Math.max(a, b) >= target - 1 && Math.abs(a - b) >= 1) {
      return {
        id: 'match_point',
        label: 'SET / MATCH POINT',
        badgeClass: 'bg-amber-400 text-slate-950 border-amber-200',
        wrapperGlowClass: 'ml-super-tackle-glow',
      };
    }
  }

  return null;
}

export function useScoreChangeFlash(score: LiveScoreData | null): number {
  const [flashKey, setFlashKey] = useState(0);
  const prevSigRef = useRef<string>('');

  const sig = useMemo(() => {
    if (!score) return '';
    const d = (score.sportSpecificDetails || {}) as Record<string, unknown>;
    return [
      score.teamAScore ?? 0,
      score.teamBScore ?? 0,
      d.teamARuns ?? '',
      d.teamAWickets ?? '',
      d.teamABalls ?? '',
      d.teamBRuns ?? '',
      d.teamBWickets ?? '',
      d.teamBBalls ?? '',
    ].join(':');
  }, [score]);

  useEffect(() => {
    if (!sig) return;
    if (prevSigRef.current && prevSigRef.current !== sig) {
      setFlashKey((k) => k + 1);
    }
    prevSigRef.current = sig;
  }, [sig]);

  return flashKey;
}

interface TelemetryTickerItem {
  label: string;
  value: string;
}

function buildTelemetryItems(
  stream: LiveStreamData,
  score: LiveScoreData | null
): TelemetryTickerItem[] {
  if (!score) return [];
  const sport = score.sportType || stream.gameName || '';
  const d = (score.sportSpecificDetails || {}) as Record<string, unknown>;
  const items: TelemetryTickerItem[] = [];

  if (sport === 'Cricket') {
    const cd = normalizeCricketDetails(d);
    const chase = computeCricketChaseState(
      cd,
      stream.teamAName || 'Team A',
      stream.teamBName || 'Team B'
    );
    const bowledBalls = cd.battingTeam === 'B' ? cd.teamBBalls || 0 : cd.teamABalls || 0;
    const runs = cd.battingTeam === 'B' ? cd.teamBRuns || 0 : cd.teamARuns || 0;
    const crrNum = bowledBalls > 0 ? runs / (bowledBalls / 6) : 0;
    items.push({ label: 'CRR', value: chase.crr || crrNum.toFixed(2) });
    if (chase.target > 0) {
      items.push({
        label: 'TARGET',
        value: `${chase.target}${chase.rrr !== null ? ` · RRR ${chase.rrr}` : ''}`,
      });
    } else if (cd.oversLimit > 0 && crrNum > 0) {
      items.push({
        label: `PROJ (${cd.oversLimit}ov)`,
        value: `${Math.round(crrNum * cd.oversLimit)}`,
      });
    }
    if (cd.batsman1 || cd.batsman2) {
      const batters = [cd.batsman1, cd.batsman2].filter(Boolean).join(' & ');
      items.push({ label: 'CREASE', value: batters });
    }
    const currentOverBalls = getCurrentOverBalls(cd);
    if (currentOverBalls.length > 0) {
      items.push({
        label: `OV ${formatCricketOvers(bowledBalls)}`,
        value: currentOverBalls.slice(-6).join(' · '),
      });
    }
    if (cd.bowler) {
      items.push({ label: 'BOWLER', value: cd.bowler });
    }
  } else if (sport === 'Kabaddi') {
    const kd = normalizeKabaddiDetails(d);
    const maxPerSide = kd.rules?.playersPerSide ?? 7;
    const onCourtA = getEffectiveKabaddiPlayersOnCourt(kd, 'A', d);
    const onCourtB = getEffectiveKabaddiPlayersOnCourt(kd, 'B', d);
    items.push({
      label: 'MAT',
      value: `${stream.teamAName || 'A'} ${onCourtA}/${maxPerSide} · ${stream.teamBName || 'B'} ${onCourtB}/${maxPerSide}`,
    });
    if (kd.activeRaidingTeam) {
      const sideName =
        kd.activeRaidingTeam === 'A'
          ? stream.teamAName || 'Team A'
          : stream.teamBName || 'Team B';
      const raiderName = getActiveKabaddiRaiderName(kd);
      items.push({
        label: 'RAID',
        value: raiderName ? `${raiderName} (${sideName})` : sideName,
      });
    }
    const rA = kd.teamA?.raidPoints ?? 0;
    const tA = kd.teamA?.tacklePoints ?? 0;
    const rB = kd.teamB?.raidPoints ?? 0;
    const tB = kd.teamB?.tacklePoints ?? 0;
    if (rA + tA + rB + tB > 0) {
      items.push({
        label: 'PTS SPLIT',
        value: `${rA}R/${tA}T vs ${rB}R/${tB}T`,
      });
    }
    const allOutUnit = kd.rules?.allOutBonusPoints ?? 2;
    const aoA = getKabaddiAllOutCount(kd.teamA, allOutUnit);
    const aoB = getKabaddiAllOutCount(kd.teamB, allOutUnit);
    if (aoA > 0 || aoB > 0) {
      items.push({
        label: 'ALL OUT',
        value: `${aoA} - ${aoB}`,
      });
    }
  } else if (sport === 'Football') {
    const half = String(d.half || '1ST HALF').toUpperCase();
    const mm = String(d.timerMinutes ?? 0).padStart(2, '0');
    const ss = String(d.timerSeconds ?? 0).padStart(2, '0');
    items.push({ label: half, value: `${mm}:${ss}` });
    const yA = Number(d.teamAYellowCards ?? 0);
    const yB = Number(d.teamBYellowCards ?? 0);
    if (yA + yB > 0) {
      items.push({ label: 'CARDS', value: `YC ${yA} - ${yB}` });
    }
  } else if (sport === 'Volleyball') {
    items.push({
      label: 'SETS',
      value: `${d.teamASetsWon ?? 0} - ${d.teamBSetsWon ?? 0} (Set ${d.currentSet ?? 1})`,
    });
    if (Array.isArray(d.setHistory) && d.setHistory.length > 0) {
      const historyStr = d.setHistory
        .slice(-3)
        .map((s: Record<string, unknown>) => `${s.teamA ?? s.teamAScore ?? 0}-${s.teamB ?? s.teamBScore ?? 0}`)
        .join(' · ');
      items.push({ label: 'PREV', value: historyStr });
    }
  }

  if (stream.tournamentName && items.length < 4) {
    items.push({ label: 'TOURNAMENT', value: stream.tournamentName });
  }
  return items;
}

interface RotatingTelemetryStripProps {
  stream: LiveStreamData;
  score: LiveScoreData | null;
  isPortrait?: boolean;
  stateTheme?: MatchStateTheme | null;
}

export function RotatingTelemetryStrip({
  stream,
  score,
  isPortrait = false,
  stateTheme = null,
}: RotatingTelemetryStripProps) {
  const items = useMemo(() => buildTelemetryItems(stream, score), [stream, score]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [stream.id, items.length]);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % items.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [items.length]);

  if (items.length === 0 && !stateTheme) return null;
  const activeItem = items.length > 0 ? items[idx % items.length] : null;
  const shouldRotate = items.length > 1;

  return (
    <div
      className={`w-full flex items-center justify-between gap-2 bg-slate-950/92 backdrop-blur-sm border-t border-white/10 text-white ${
        isPortrait ? 'px-2.5 py-0.5 text-[9.5px]' : 'px-3.5 py-1 text-[10.5px]'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
        {stateTheme && (
          <span
            className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wider shrink-0 ${stateTheme.badgeClass}`}
          >
            {stateTheme.label}
          </span>
        )}
        {activeItem && (
          <div
            key={shouldRotate ? `${idx}-${activeItem.label}` : activeItem.label}
            className={`${shouldRotate ? 'ml-ticker-swap ' : ''}flex items-center gap-1.5 min-w-0 truncate`}
          >
            <span className="font-bold uppercase tracking-wider text-orange-400 shrink-0">
              {activeItem.label}
            </span>
            <span className="font-mono tabular-nums font-semibold text-slate-100 truncate">
              {activeItem.value}
            </span>
          </div>
        )}
      </div>

      {shouldRotate && (
        <div className="hidden sm:flex items-center gap-1 shrink-0" aria-hidden="true">
          {items.map((_, dotIdx) => (
            <span
              key={dotIdx}
              className={`h-1 rounded-full transition-all ${
                dotIdx === idx % items.length ? 'w-3 bg-orange-400' : 'w-1 bg-white/25'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

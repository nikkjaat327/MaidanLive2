import { useEffect, useMemo, useRef, useState } from 'react';
import type { LiveScoreData, LiveStreamData } from '../../types/index.ts';
import {
  computeCricketChaseState,
  formatCricketOvers,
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

export function resolveMatchStateTheme(
  stream: LiveStreamData,
  score: LiveScoreData | null
): MatchStateTheme | null {
  if (!score || stream.status !== 'LIVE') return null;
  const sport = score.sportType || stream.gameName || '';
  const details = (score.sportSpecificDetails || {}) as Record<string, any>;

  if (sport === 'Cricket') {
    const cd = normalizeCricketDetails(details);
    const chase = computeCricketChaseState(
      cd,
      stream.teamAName || 'Team A',
      stream.teamBName || 'Team B'
    );
    if (cd.isFreeHit || details.freeHit) {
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
    const maxBalls = (cd.totalOvers || 0) * 6;
    const bowledBalls = cd.battingTeam === 'B' ? cd.teamBBalls || 0 : cd.teamABalls || 0;
    if (maxBalls > 0 && maxBalls - bowledBalls > 0 && maxBalls - bowledBalls <= 6) {
      return {
        id: 'final_over',
        label: 'FINAL OVER',
        badgeClass: 'bg-rose-500 text-white border-rose-300',
        wrapperGlowClass: 'ml-do-or-die-pulse',
      };
    }
    if (details.powerplay || (bowledBalls < 36 && cd.totalOvers >= 10)) {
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
    if (kd.isDoOrDieRaid) {
      return {
        id: 'do_or_die',
        label: 'DO-OR-DIE RAID',
        badgeClass: 'bg-red-600 text-white border-red-300',
        wrapperGlowClass: 'ml-do-or-die-pulse',
      };
    }
    const defOnMat =
      kd.activeRaidingTeam === 'A'
        ? kd.teamBPlayersOnMat ?? 7
        : kd.teamAPlayersOnMat ?? 7;
    if (defOnMat >= 1 && defOnMat <= 3) {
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
    if (added > 0 || mins >= 90 || String(details.half || '').toLowerCase().includes('extra')) {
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
    const target = Number(details.currentSet ?? 1) >= Number(details.bestOfSets ?? 3) ? 15 : 25;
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
    const d = (score.sportSpecificDetails || {}) as Record<string, any>;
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
  const d = (score.sportSpecificDetails || {}) as Record<string, any>;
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
    } else if (cd.totalOvers > 0 && crrNum > 0) {
      items.push({
        label: `PROJ (${cd.totalOvers}ov)`,
        value: `${Math.round(crrNum * cd.totalOvers)}`,
      });
    }
    if (cd.batsman1 || cd.batsman2) {
      const batters = [cd.batsman1, cd.batsman2].filter(Boolean).join(' & ');
      items.push({ label: 'CREASE', value: batters });
    }
    if (Array.isArray(d.currentOverBalls) && d.currentOverBalls.length > 0) {
      items.push({
        label: `OV ${formatCricketOvers(bowledBalls)}`,
        value: d.currentOverBalls.slice(-6).join(' · '),
      });
    }
    if (cd.bowler) {
      items.push({ label: 'BOWLER', value: cd.bowler });
    }
  } else if (sport === 'Kabaddi') {
    const kd = normalizeKabaddiDetails(d);
    items.push({
      label: 'MAT',
      value: `${stream.teamAName || 'A'} ${kd.teamAPlayersOnMat ?? 7} · ${stream.teamBName || 'B'} ${kd.teamBPlayersOnMat ?? 7}`,
    });
    if (kd.activeRaidingTeam) {
      const sideName =
        kd.activeRaidingTeam === 'A'
          ? stream.teamAName || 'Team A'
          : stream.teamBName || 'Team B';
      items.push({
        label: 'RAID',
        value: kd.activeRaiderName ? `${kd.activeRaiderName} (${sideName})` : sideName,
      });
    }
    const rA = Number(d.teamARaidPoints ?? 0);
    const tA = Number(d.teamATacklePoints ?? 0);
    const rB = Number(d.teamBRaidPoints ?? 0);
    const tB = Number(d.teamBTacklePoints ?? 0);
    if (rA + tA + rB + tB > 0) {
      items.push({
        label: 'PTS SPLIT',
        value: `${rA}R/${tA}T vs ${rB}R/${tB}T`,
      });
    }
    if (kd.teamAAllOuts || kd.teamBAllOuts) {
      items.push({
        label: 'ALL OUT',
        value: `${kd.teamAAllOuts ?? 0} - ${kd.teamBAllOuts ?? 0}`,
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
        .map((s: any) => `${s.teamA ?? s.teamAScore ?? 0}-${s.teamB ?? s.teamBScore ?? 0}`)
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

  return (
    <div
      className={`w-full flex items-center justify-between gap-2 bg-slate-950/92 backdrop-blur-sm border-t border-white/10 text-white ${
        isPortrait ? 'px-2.5 py-0.5 text-[9.5px]' : 'px-3.5 py-1 text-[10.5px]'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
        {stateTheme && (
          <span
            className={`inline-flex items-center px-1.5 py-0.2 rounded border text-[9px] font-black uppercase tracking-wider shrink-0 ${stateTheme.badgeClass}`}
          >
            {stateTheme.label}
          </span>
        )}
        {activeItem && (
          <div
            key={`${idx}-${activeItem.label}`}
            className="ml-ticker-swap flex items-center gap-1.5 min-w-0 truncate"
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

      {items.length > 1 && (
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

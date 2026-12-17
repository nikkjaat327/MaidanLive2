import { memo, useMemo } from 'react';
import { Activity } from 'lucide-react';
import type { LiveScoreData, LiveStreamData, ScoreHistoryItem } from '../../types/index.ts';
import {
  CricketDetails,
  computeCricketChaseState,
  getCurrentOverBalls,
  normalizeCricketDetails,
} from '../../utils/cricketScoring.ts';

interface RecentEventsStripProps {
  stream: LiveStreamData;
  score: LiveScoreData | null;
  history: ScoreHistoryItem[];
}

function classifyCricketBallBadge(rawBall: string): {
  label: string;
  classes: string;
} {
  const b = rawBall.trim();
  const upper = b.toUpperCase();
  if (upper === '6' || upper.startsWith('6+')) {
    return {
      label: b,
      classes:
        'bg-emerald-500 text-slate-950 border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.45)] font-extrabold',
    };
  }
  if (upper === '4' || upper.startsWith('4+')) {
    return {
      label: b,
      classes: 'bg-sky-500 text-white border-sky-400 font-extrabold',
    };
  }
  if (upper.includes('W') && !upper.startsWith('WD')) {
    return {
      label: b,
      classes: 'bg-red-600 text-white border-red-400 font-extrabold',
    };
  }
  if (upper.startsWith('WD') || upper.startsWith('NB') || upper.startsWith('B') || upper.startsWith('LB')) {
    return {
      label: b,
      classes: 'bg-amber-400/95 text-slate-950 border-amber-300 font-bold',
    };
  }
  if (b === '0' || b === '•') {
    return {
      label: '•',
      classes: 'bg-slate-800 text-slate-300 border-slate-700',
    };
  }
  return {
    label: b,
    classes: 'bg-slate-800 text-white border-slate-600',
  };
}

function classifyEventAccent(evType?: string, action?: string): string {
  const txt = `${evType || ''} ${action || ''}`.toUpperCase();
  if (txt.includes('SUPER RAID') || txt.includes('GOAL') || txt.includes('SIX') || txt.includes('ACE')) {
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40';
  }
  if (txt.includes('WICKET') || txt.includes('RED CARD') || txt.includes('ALL OUT')) {
    return 'bg-red-500/20 text-red-300 border-red-400/40';
  }
  if (txt.includes('YELLOW') || txt.includes('SUPER TACKLE') || txt.includes('DO OR DIE')) {
    return 'bg-amber-500/20 text-amber-300 border-amber-400/40';
  }
  return 'bg-slate-800/90 text-slate-200 border-slate-700';
}

export const RecentEventsStrip = memo(function RecentEventsStrip({
  stream,
  score,
  history,
}: RecentEventsStripProps) {
  const sport = score?.sportType || stream.gameName || 'Other';

  const cricketInfo = useMemo(() => {
    if (sport !== 'Cricket' || !score) return null;
    const details = normalizeCricketDetails(
      (score.sportSpecificDetails || {}) as Partial<CricketDetails>
    );
    const balls = getCurrentOverBalls(details);
    const chase = computeCricketChaseState(
      details,
      stream.teamAName || 'Team A',
      stream.teamBName || 'Team B'
    );
    return { balls, chase };
  }, [sport, score, stream.teamAName, stream.teamBName]);

  const recentEvents = useMemo(() => {
    return history
      .filter((h) => !h.reverted && h.entryType !== 'UNDO' && h.entryType !== 'RULES')
      .slice(0, 6);
  }, [history]);

  if (sport === 'Cricket' && cricketInfo) {
    if (cricketInfo.balls.length === 0 && recentEvents.length === 0) return null;
    return (
      <div
        data-recent-strip="true"
        className="rounded-none sm:rounded-xl bg-slate-900 border-y sm:border border-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs text-white"
      >
        <div className="flex items-center gap-2 overflow-x-auto min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
            <Activity className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>This Over</span>
          </span>
          {cricketInfo.balls.length > 0 ? (
            <div className="flex items-center gap-1.5 font-mono tabular-nums">
              {cricketInfo.balls.map((raw, idx) => {
                const badge = classifyCricketBallBadge(raw);
                return (
                  <span
                    key={`${raw}-${idx}`}
                    className={`min-w-[28px] h-7 px-2 rounded-full border inline-flex items-center justify-center text-xs ${badge.classes}`}
                  >
                    {badge.label}
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="text-[11px] text-slate-400">New over starting</span>
          )}
        </div>

        <div className="flex items-center gap-3 font-mono tabular-nums text-[11px] text-slate-300 shrink-0">
          <span>
            CRR <strong className="text-white">{cricketInfo.chase.crr}</strong>
          </span>
          {cricketInfo.chase.rrr !== null && (
            <span>
              RRR <strong className="text-amber-300">{cricketInfo.chase.rrr}</strong>
            </span>
          )}
        </div>
      </div>
    );
  }

  if (recentEvents.length === 0) return null;

  return (
    <div
      data-recent-strip="true"
      className="rounded-none sm:rounded-xl bg-slate-900 border-y sm:border border-slate-800 px-3.5 py-2.5 flex items-center gap-2 overflow-x-auto text-xs text-white"
    >
      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
        <Activity className="w-3.5 h-3.5 text-[#EA580C]" />
        <span>Recent</span>
      </span>
      <div className="flex items-center gap-1.5">
        {recentEvents.map((item) => {
          const teamTag =
            item.teamSide === 'A'
              ? stream.teamAName?.split(' ')[0] || 'A'
              : item.teamSide === 'B'
                ? stream.teamBName?.split(' ')[0] || 'B'
                : '';
          const text = item.eventType
            ? `${teamTag ? `${teamTag}: ` : ''}${item.eventType.replace(/_/g, ' ')}`
            : item.action;
          return (
            <span
              key={item._id}
              title={item.action}
              className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold whitespace-nowrap ${classifyEventAccent(
                item.eventType,
                item.action
              )}`}
            >
              {text}
              {item.pointsAwarded ? ` (+${item.pointsAwarded})` : ''}
            </span>
          );
        })}
      </div>
    </div>
  );
});

import { Radio } from 'lucide-react';
import { LiveStreamData } from '../../types/index.ts';
import { formatCricketOvers } from '../../utils/cricketScoring.ts';

export type SportKey = 'Cricket' | 'Kabaddi' | 'Volleyball' | 'Football';

export const SPORT_KEYS: SportKey[] = ['Cricket', 'Kabaddi', 'Volleyball', 'Football'];

export function getSportLabel(
  sport: string | null | undefined,
  t: (key: string, fallback?: string) => string,
): string {
  switch (sport) {
    case 'Cricket':
      return t('sport.cricket', 'Cricket');
    case 'Kabaddi':
      return t('sport.kabaddi', 'Kabaddi');
    case 'Volleyball':
      return t('sport.volleyball', 'Volleyball');
    case 'Football':
      return t('sport.football', 'Football');
    default:
      return sport || '';
  }
}

export function formatCompactCount(n: number | null | undefined): string {
  const num = Number(n ?? 0);
  if (!Number.isFinite(num) || num <= 0) return '0';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export function formatTournamentDateRange(
  startIso?: string | null,
  endIso?: string | null,
  tbaLabel = 'Schedule TBA',
): string {
  if (!startIso && !endIso) return tbaLabel;
  const start = startIso ? new Date(startIso) : null;
  const end = endIso ? new Date(endIso) : null;
  if (start && Number.isNaN(start.getTime())) return tbaLabel;
  if (start && end && !Number.isNaN(end.getTime())) {
    const sameMonth =
      start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
    if (sameMonth) {
      return `${start.getDate()} - ${end.getDate()} ${end.toLocaleDateString(undefined, {
        month: 'short',
        year: 'numeric',
      })}`;
    }
    return `${start.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
    })} - ${end.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })}`;
  }
  return start
    ? start.toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : tbaLabel;
}

export interface HeroScoreParts {
  teamAText: string;
  teamASub: string;
  teamBText: string;
  teamBSub: string;
  masked?: boolean;
}

export function getHeroScoreParts(
  stream: LiveStreamData,
  options?: { yetToBatLabel?: string; hideScore?: boolean; hiddenLabel?: string },
): HeroScoreParts {
  if (options?.hideScore && stream.status !== 'LIVE' && stream.status !== 'UPCOMING') {
    const label = options.hiddenLabel || 'Hidden';
    return {
      teamAText: '•••',
      teamASub: '',
      teamBText: label,
      teamBSub: '',
      masked: true,
    };
  }

  const score = stream.score;
  const isCricket = score?.sportType === 'Cricket' || stream.gameName === 'Cricket';
  const cd = isCricket ? score?.sportSpecificDetails : null;
  if (!score) {
    return {
      teamAText: stream.status === 'UPCOMING' ? '—' : '--',
      teamASub: '',
      teamBText: stream.status === 'UPCOMING' ? '—' : '--',
      teamBSub: '',
    };
  }
  if (isCricket && cd) {
    const aRuns = cd.teamARuns ?? score.teamAScore ?? 0;
    const aWkts = cd.teamAWickets ?? 0;
    const aBalls = cd.teamABalls ?? 0;
    const bRuns = cd.teamBRuns ?? score.teamBScore ?? 0;
    const bWkts = cd.teamBWickets ?? 0;
    const bBalls = cd.teamBBalls ?? 0;
    const bYetToBat =
      stream.status === 'LIVE' &&
      bRuns === 0 &&
      bWkts === 0 &&
      bBalls === 0 &&
      cd.battingTeam === 'A';
    return {
      teamAText: `${aRuns}/${aWkts}`,
      teamASub: aBalls > 0 ? `(${formatCricketOvers(aBalls)} Ov)` : '',
      teamBText: bYetToBat ? options?.yetToBatLabel || 'Yet to bat' : `${bRuns}/${bWkts}`,
      teamBSub: bBalls > 0 ? `(${formatCricketOvers(bBalls)} Ov)` : '',
    };
  }
  return {
    teamAText: String(score.teamAScore ?? 0),
    teamASub: '',
    teamBText: String(score.teamBScore ?? 0),
    teamBSub: '',
  };
}

export function SportGlyph({
  sport,
  className = 'w-6 h-6',
}: {
  sport: SportKey;
  className?: string;
}) {
  if (sport === 'Cricket') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M15.8 3.6l4.6 4.6-8.7 8.7-4.6-4.6 8.7-8.7z"
          fill="#22C55E"
          stroke="#15803D"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M7.8 16.2l-3.9 3.9" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="17.5" cy="17.5" r="2.7" fill="#EF4444" stroke="#B91C1C" strokeWidth="1.1" />
      </svg>
    );
  }
  if (sport === 'Kabaddi') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="8.5" cy="6" r="2.3" fill="#EF4444" />
        <circle cx="15.5" cy="6.5" r="2.1" fill="#F97316" />
        <path
          d="M5 18l2.6-6.2 3.4 2.1L14.5 11l4.5 6.8"
          fill="none"
          stroke="#EF4444"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (sport === 'Volleyball') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" fill="#F97316" stroke="#EA580C" strokeWidth="1.4" />
        <path
          d="M4.2 10.5c3.8-.5 7.5 1 9.8 4.4M10 3.8c-.3 3.7 1.3 7.4 4.8 9.7M19.5 13.5c-3.4.5-7-1-9.3-4.3"
          fill="none"
          stroke="#FFF7ED"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="#22C55E" stroke="#16A34A" strokeWidth="1.4" />
      <polygon points="12,7.5 15.6,10.2 14.2,14.5 9.8,14.5 8.4,10.2" fill="#FFFFFF" />
    </svg>
  );
}

export function renderCardSportGlyph(sportName?: string | null) {
  if (
    sportName === 'Cricket' ||
    sportName === 'Kabaddi' ||
    sportName === 'Volleyball' ||
    sportName === 'Football'
  ) {
    return <SportGlyph sport={sportName} className="w-3.5 h-3.5 shrink-0" />;
  }
  return <Radio className="w-3 h-3 text-[#FF6B00] shrink-0" />;
}

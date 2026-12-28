import type { LiveScoreData, LiveStreamData } from '../types/models';
import { COLORS } from '../theme/colors';

export type StandardMatchStatus =
  | 'UPCOMING'
  | 'LIVE'
  | 'BREAK'
  | 'INNINGS BREAK'
  | 'DELAYED'
  | 'INTERRUPTED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface MatchStatusStyle {
  status: StandardMatchStatus;
  label: string;
  shortLabel: string;
  bg: string;
  border: string;
  text: string;
}

const STATUS_STYLE_MAP: Record<StandardMatchStatus, MatchStatusStyle> = {
  UPCOMING: {
    status: 'UPCOMING',
    label: 'Upcoming',
    shortLabel: 'UPCOMING',
    bg: 'rgba(14,165,233,0.16)',
    border: 'rgba(56,189,248,0.35)',
    text: '#7DD3FC',
  },
  LIVE: {
    status: 'LIVE',
    label: 'Live',
    shortLabel: 'LIVE',
    bg: COLORS.live,
    border: COLORS.live,
    text: COLORS.white,
  },
  BREAK: {
    status: 'BREAK',
    label: 'Break',
    shortLabel: 'BREAK',
    bg: 'rgba(245,158,11,0.18)',
    border: 'rgba(251,191,36,0.35)',
    text: '#FDE68A',
  },
  'INNINGS BREAK': {
    status: 'INNINGS BREAK',
    label: 'Innings Break',
    shortLabel: 'INN BREAK',
    bg: 'rgba(255,107,0,0.18)',
    border: 'rgba(255,107,0,0.4)',
    text: '#FDBA74',
  },
  DELAYED: {
    status: 'DELAYED',
    label: 'Delayed',
    shortLabel: 'DELAYED',
    bg: 'rgba(234,179,8,0.16)',
    border: 'rgba(250,204,21,0.35)',
    text: '#FEF08A',
  },
  INTERRUPTED: {
    status: 'INTERRUPTED',
    label: 'Interrupted',
    shortLabel: 'INTERRUPTED',
    bg: 'rgba(244,63,94,0.18)',
    border: 'rgba(251,113,133,0.35)',
    text: '#FDA4AF',
  },
  COMPLETED: {
    status: 'COMPLETED',
    label: 'Completed',
    shortLabel: 'FINAL',
    bg: 'rgba(16,185,129,0.16)',
    border: 'rgba(52,211,153,0.35)',
    text: '#6EE7B7',
  },
  CANCELLED: {
    status: 'CANCELLED',
    label: 'Cancelled',
    shortLabel: 'CANCELLED',
    bg: 'rgba(100,116,139,0.2)',
    border: 'rgba(148,163,184,0.35)',
    text: '#CBD5E1',
  },
};

export const STANDARD_MATCH_STATUSES: StandardMatchStatus[] = [
  'UPCOMING',
  'LIVE',
  'BREAK',
  'INNINGS BREAK',
  'DELAYED',
  'INTERRUPTED',
  'COMPLETED',
  'CANCELLED',
];

export function resolveMatchStatus(
  stream?: Pick<LiveStreamData, 'status'> | null,
  score?: Pick<LiveScoreData, 'matchStatus' | 'resultStatus'> | null,
  rawOverride?: string | null
): StandardMatchStatus {
  const rawStatus = (rawOverride || score?.matchStatus || '').trim().toUpperCase();

  if (
    score?.resultStatus === 'ABANDONED' ||
    rawStatus.includes('CANCEL') ||
    rawStatus.includes('ABANDON')
  ) {
    return 'CANCELLED';
  }
  if (score?.resultStatus && score.resultStatus !== 'NOT_DECLARED') {
    return 'COMPLETED';
  }
  if (stream?.status === 'ENDED') {
    return 'COMPLETED';
  }
  if (rawStatus.includes('INNINGS BREAK') || rawStatus === 'INNINGS_BREAK') {
    return 'INNINGS BREAK';
  }
  if (
    rawStatus.includes('HALF TIME') ||
    rawStatus.includes('HALFTIME') ||
    rawStatus.includes('BREAK') ||
    rawStatus.includes('TIMEOUT') ||
    rawStatus.includes('DRINKS') ||
    rawStatus.includes('TEA') ||
    rawStatus.includes('LUNCH')
  ) {
    return 'BREAK';
  }
  if (rawStatus.includes('DELAY')) {
    return 'DELAYED';
  }
  if (
    rawStatus.includes('INTERRUPT') ||
    rawStatus.includes('RAIN') ||
    rawStatus.includes('SUSPEND')
  ) {
    return 'INTERRUPTED';
  }
  if (
    rawStatus.includes('COMPLET') ||
    rawStatus === 'FULL TIME' ||
    rawStatus === 'FINAL' ||
    rawStatus === 'ENDED' ||
    rawStatus === 'DRAWN' ||
    rawStatus === 'TIED' ||
    rawStatus === 'NO RESULT'
  ) {
    return 'COMPLETED';
  }
  if (rawStatus === 'UPCOMING' || rawStatus === 'SCHEDULED') {
    return 'UPCOMING';
  }
  if (rawStatus === 'LIVE') {
    return 'LIVE';
  }

  if (stream?.status === 'UPCOMING') return 'UPCOMING';
  if (stream?.status === 'LIVE') return 'LIVE';
  return 'UPCOMING';
}

export function getMatchStatusStyle(status: StandardMatchStatus): MatchStatusStyle {
  return STATUS_STYLE_MAP[status] || STATUS_STYLE_MAP.UPCOMING;
}

import type { LiveScoreData, LiveStreamData } from '../types/index.ts';

export interface MatchCompletionLockState {
  locked: boolean;
  reason: string;
}

export function isMatchCompletedLocked(
  stream?: Partial<Pick<LiveStreamData, 'status' | 'gameName'>> | null,
  score?: Partial<LiveScoreData> | null
): MatchCompletionLockState {
  if (stream?.status === 'ENDED') {
    return {
      locked: true,
      reason: 'Match has ended and is locked. Click OPEN MATCH AGAIN to make score edits.',
    };
  }

  const resultStatus = String(score?.resultStatus || '').trim().toUpperCase();
  if (resultStatus && resultStatus !== 'NOT_DECLARED') {
    return {
      locked: true,
      reason: 'Official match result is already declared. Click OPEN MATCH AGAIN to edit scores.',
    };
  }

  const matchStatusUpper = String(score?.matchStatus || '').trim().toUpperCase();
  if (matchStatusUpper === 'COMPLETED' || matchStatusUpper === 'MATCH ENDED') {
    return {
      locked: true,
      reason: 'Match is marked Completed and locked. Click OPEN MATCH AGAIN to resume scoring.',
    };
  }

  const sport = score?.sportType || stream?.gameName || 'Other';
  const details =
    score?.sportSpecificDetails && typeof score.sportSpecificDetails === 'object'
      ? (score.sportSpecificDetails as Record<string, any>)
      : null;

  if (details) {
    if (
      sport === 'Cricket' &&
      (details.matchPhase === 'COMPLETED' || Boolean(details.innings2Locked))
    ) {
      return {
        locked: true,
        reason: 'Cricket match is completed and locked. Click OPEN MATCH AGAIN to edit scores.',
      };
    }

    if (
      sport === 'Kabaddi' &&
      (Boolean(details.matchCompleted) || details.clock?.status === 'COMPLETED')
    ) {
      return {
        locked: true,
        reason: 'Kabaddi match is completed and locked. Click OPEN MATCH AGAIN to edit scores.',
      };
    }

    if (sport === 'Volleyball' && Boolean(details.matchCompleted)) {
      return {
        locked: true,
        reason: 'Volleyball match is completed and locked. Click OPEN MATCH AGAIN to edit scores.',
      };
    }
  }

  return { locked: false, reason: '' };
}

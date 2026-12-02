export type TournamentLifecycleStatus = 'UPCOMING' | 'ONGOING' | 'COMPLETED';
export type TournamentStatusOverrideMode = 'AUTO' | 'MANUAL';

function toCalendarYmd(value?: Date | string | null): string | null {
  if (!value) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const ymdMatch = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
    if (ymdMatch) return ymdMatch[1];
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed.toISOString().slice(0, 10);
  }
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return value.toISOString().slice(0, 10);
  }
  return null;
}

/**
 * Computes the automatic lifecycle status ('UPCOMING' | 'ONGOING' | 'COMPLETED')
 * from tournament start/end dates. Returns null if no valid dates are configured.
 */
export function computeDateDrivenTournamentStatus(
  startDate?: Date | string | null,
  endDate?: Date | string | null,
  now: Date = new Date()
): TournamentLifecycleStatus | null {
  const startYmd = toCalendarYmd(startDate);
  const endYmd = toCalendarYmd(endDate);
  if (!startYmd && !endYmd) return null;

  const todayYmd = now.toISOString().slice(0, 10);

  if (endYmd && todayYmd > endYmd) {
    return 'COMPLETED';
  }
  if (startYmd && todayYmd < startYmd) {
    return 'UPCOMING';
  }
  return 'ONGOING';
}

export function resolveEffectiveTournamentStatus(
  tournament: {
    status?: string | null;
    startDate?: Date | string | null;
    endDate?: Date | string | null;
    statusOverrideMode?: string | null;
  },
  now: Date = new Date()
): {
  status: TournamentLifecycleStatus;
  isManual: boolean;
  dateSuggestedStatus: TournamentLifecycleStatus | null;
} {
  const stored: TournamentLifecycleStatus =
    tournament.status === 'ONGOING' || tournament.status === 'COMPLETED'
      ? tournament.status
      : 'UPCOMING';

  const dateSuggestedStatus = computeDateDrivenTournamentStatus(
    tournament.startDate,
    tournament.endDate,
    now
  );
  const isManual = tournament.statusOverrideMode === 'MANUAL';

  if (isManual) {
    return {
      status: stored,
      isManual: true,
      dateSuggestedStatus,
    };
  }

  return {
    status: dateSuggestedStatus ?? stored,
    isManual: false,
    dateSuggestedStatus,
  };
}

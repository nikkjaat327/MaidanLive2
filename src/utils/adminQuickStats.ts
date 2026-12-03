export interface QuickStatsTournamentRow {
  id: string;
  name: string;
  sportType: string;
  status: 'UPCOMING' | 'ONGOING' | 'COMPLETED' | string;
  registrationOpen: boolean;
  totalRegistrations: number;
  pendingCount: number;
  approvedCount: number;
  participatingTeamsCount: number;
}

export interface AdminQuickStatsSummary {
  activeTournamentsCount: number;
  openRegistrationTournamentsCount: number;
  activeTournamentRegistrationsCount: number;
  pendingRegistrationsCount: number;
  approvedRegistrationsCount: number;
  totalParticipatingTeams: number;
  activeParticipatingTeamsCount: number;
  totalRegisteredTeams: number;
  activeTournamentSummaries: QuickStatsTournamentRow[];
}

function getIdString(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'object') {
    const obj = val as { _id?: unknown; id?: unknown; toString?: () => string };
    if (obj._id) return String(obj._id).trim();
    if (obj.id) return String(obj.id).trim();
    if (typeof obj.toString === 'function') {
      const s = obj.toString();
      if (s && s !== '[object Object]') return s.trim();
    }
  }
  return String(val).trim();
}

function dedupeById<T extends Record<string, any>>(docs: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const doc of Array.isArray(docs) ? docs : []) {
    if (!doc || typeof doc !== 'object') continue;
    const key = getIdString(doc._id ?? doc.id);
    if (key) {
      if (seen.has(key)) continue;
      seen.add(key);
    }
    out.push(doc);
  }
  return out;
}

export interface ComputeAdminQuickStatsInput {
  tournaments: Array<Record<string, any>>;
  teams: Array<Record<string, any>>;
  registrations: Array<Record<string, any>>;
}

export function computeAdminQuickStats({
  tournaments: rawTournaments,
  teams: rawTeams,
  registrations: rawRegistrations,
}: ComputeAdminQuickStatsInput): AdminQuickStatsSummary {
  const tournaments = dedupeById(rawTournaments || []);
  const teams = dedupeById(rawTeams || []);
  const registrations = dedupeById(rawRegistrations || []);

  const nonRejectedTournaments = tournaments.filter(
    (t) => String(t.approvalStatus || 'APPROVED').toUpperCase() !== 'REJECTED'
  );
  const nonRejectedIds = new Set(
    nonRejectedTournaments.map((t) => getIdString(t._id ?? t.id)).filter(Boolean)
  );

  const activeTournaments = nonRejectedTournaments.filter(
    (t) => String(t.status || 'UPCOMING').toUpperCase() !== 'COMPLETED'
  );
  const activeTournamentIds = new Set(
    activeTournaments.map((t) => getIdString(t._id ?? t.id)).filter(Boolean)
  );

  const openRegistrationTournamentsCount = activeTournaments.filter(
    (t) => t.registrationOpen !== false
  ).length;

  let activeTournamentRegistrationsCount = 0;
  let pendingRegistrationsCount = 0;
  let approvedRegistrationsCount = 0;

  const allParticipatingTeamKeys = new Set<string>();
  const activeParticipatingTeamKeys = new Set<string>();
  const perTournamentRegs = new Map<
    string,
    { total: number; pending: number; approved: number; teamKeys: Set<string> }
  >();

  for (const t of nonRejectedTournaments) {
    const tid = getIdString(t._id ?? t.id);
    if (!tid) continue;
    const isActive = activeTournamentIds.has(tid);
    const bucket = {
      total: 0,
      pending: 0,
      approved: 0,
      teamKeys: new Set<string>(),
    };

    const tTeamIds = Array.isArray(t.teamIds) ? t.teamIds : [];
    for (const rawTeamId of tTeamIds) {
      const teamKey = getIdString(rawTeamId);
      if (!teamKey) continue;
      allParticipatingTeamKeys.add(teamKey);
      bucket.teamKeys.add(teamKey);
      if (isActive) {
        activeParticipatingTeamKeys.add(teamKey);
      }
    }

    if (isActive) {
      perTournamentRegs.set(tid, bucket);
    }
  }

  for (const team of teams) {
    const teamId = getIdString(team._id ?? team.id);
    const linkedTournamentId = getIdString(team.tournamentId);
    if (!teamId || !linkedTournamentId || !nonRejectedIds.has(linkedTournamentId)) {
      continue;
    }
    allParticipatingTeamKeys.add(teamId);
    if (activeTournamentIds.has(linkedTournamentId)) {
      activeParticipatingTeamKeys.add(teamId);
      perTournamentRegs.get(linkedTournamentId)?.teamKeys.add(teamId);
    }
  }

  for (const reg of registrations) {
    const tid = getIdString(reg.tournamentId);
    const status = String(reg.status || '').toUpperCase();
    const isApproved = status === 'APPROVED';
    const isPending = status === 'PENDING' || status === 'PENDING_REAPPROVAL';
    const isActiveRegStatus = isApproved || isPending;

    if (isApproved && (!tid || nonRejectedIds.has(tid))) {
      const regTeamKey =
        getIdString(reg.teamId) || `reg_${getIdString(reg._id ?? reg.id)}`;
      if (regTeamKey) {
        allParticipatingTeamKeys.add(regTeamKey);
      }
    }

    if (!tid || !activeTournamentIds.has(tid) || !isActiveRegStatus) {
      continue;
    }

    activeTournamentRegistrationsCount += 1;
    if (isPending) pendingRegistrationsCount += 1;
    if (isApproved) approvedRegistrationsCount += 1;

    const bucket = perTournamentRegs.get(tid);
    if (bucket) {
      bucket.total += 1;
      if (isPending) bucket.pending += 1;
      if (isApproved) {
        bucket.approved += 1;
        const regTeamKey =
          getIdString(reg.teamId) || `reg_${getIdString(reg._id ?? reg.id)}`;
        if (regTeamKey) {
          bucket.teamKeys.add(regTeamKey);
          activeParticipatingTeamKeys.add(regTeamKey);
        }
      }
    }
  }

  const activeTournamentSummaries: QuickStatsTournamentRow[] = activeTournaments
    .map((t) => {
      const id = getIdString(t._id ?? t.id);
      const stats = perTournamentRegs.get(id);
      return {
        id,
        name: String(t.name || 'Untitled Tournament'),
        sportType: String(t.sportType || 'Other'),
        status: String(t.status || 'UPCOMING'),
        registrationOpen: t.registrationOpen !== false,
        totalRegistrations: stats?.total ?? 0,
        pendingCount: stats?.pending ?? 0,
        approvedCount: stats?.approved ?? 0,
        participatingTeamsCount: stats?.teamKeys.size ?? 0,
      };
    })
    .sort((a, b) => {
      if (b.pendingCount !== a.pendingCount) return b.pendingCount - a.pendingCount;
      if (b.totalRegistrations !== a.totalRegistrations) {
        return b.totalRegistrations - a.totalRegistrations;
      }
      if (b.participatingTeamsCount !== a.participatingTeamsCount) {
        return b.participatingTeamsCount - a.participatingTeamsCount;
      }
      const aOngoing = a.status === 'ONGOING' ? 1 : 0;
      const bOngoing = b.status === 'ONGOING' ? 1 : 0;
      if (bOngoing !== aOngoing) return bOngoing - aOngoing;
      return a.name.localeCompare(b.name);
    })
    .slice(0, 6);

  return {
    activeTournamentsCount: activeTournaments.length,
    openRegistrationTournamentsCount,
    activeTournamentRegistrationsCount,
    pendingRegistrationsCount,
    approvedRegistrationsCount,
    totalParticipatingTeams: allParticipatingTeamKeys.size,
    activeParticipatingTeamsCount: activeParticipatingTeamKeys.size,
    totalRegisteredTeams: teams.length,
    activeTournamentSummaries,
  };
}

export interface RecentPlayerRegistrationSummary {
  id: string;
  fullName: string;
  uniquePlayerId: string | null;
  profilePhotoUrl: string;
  city: string;
  state: string;
  sports: string[];
  approvalStatus: string;
  verificationMethod: string;
  submittedAt: string;
  hasUnverifiedUpdates: boolean;
  lastUpdatedFieldsCount: number;
}

export function buildRecentPlayerRegistrationsSummary(
  rawProfiles: Array<Record<string, any>>,
  rawSports: Array<Record<string, any>> = [],
  limit = 5
): RecentPlayerRegistrationSummary[] {
  const dedupedProfiles = dedupeById(rawProfiles || []);
  const sportsByProfile = new Map<string, string[]>();

  for (const sportDoc of Array.isArray(rawSports) ? rawSports : []) {
    if (!sportDoc || typeof sportDoc !== 'object') continue;
    const pid = getIdString(sportDoc.playerProfileId);
    const sportName = String(sportDoc.sportName || '').trim();
    if (!pid || !sportName) continue;
    const existing = sportsByProfile.get(pid) || [];
    if (!existing.includes(sportName)) {
      existing.push(sportName);
      sportsByProfile.set(pid, existing);
    }
  }

  return [...dedupedProfiles]
    .sort((a, b) => {
      const aTime = new Date(a.submittedAt || a.createdAt || 0).getTime() || 0;
      const bTime = new Date(b.submittedAt || b.createdAt || 0).getTime() || 0;
      return bTime - aTime;
    })
    .slice(0, Math.max(1, limit))
    .map((p) => {
      const id = getIdString(p._id ?? p.id);
      const submittedRaw = p.submittedAt || p.createdAt || '';
      const submittedAt = submittedRaw ? new Date(submittedRaw).toISOString() : '';
      return {
        id,
        fullName: String(p.fullName || 'Unnamed Athlete'),
        uniquePlayerId: p.uniquePlayerId ? String(p.uniquePlayerId) : null,
        profilePhotoUrl: String(p.profilePhotoUrl || ''),
        city: String(p.city || ''),
        state: String(p.state || ''),
        sports: sportsByProfile.get(id) || [],
        approvalStatus: String(p.approvalStatus || 'PENDING_APPROVAL'),
        verificationMethod: String(p.identityVerification?.verificationMethod || 'AADHAAR'),
        submittedAt,
        hasUnverifiedUpdates: Boolean(p.hasUnverifiedUpdates),
        lastUpdatedFieldsCount: Array.isArray(p.lastUpdatedFields)
          ? p.lastUpdatedFields.length
          : 0,
      };
    });
}

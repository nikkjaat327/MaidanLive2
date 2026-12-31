import { customerApi, getViewerApi, publicApi } from '../api/client';
import type { LiveStreamData } from '../types/models';

export interface TeamItem {
  id: string;
  _id?: string;
  name: string;
  shortName?: string;
  logoUrl?: string;
  sportType?: string;
  city?: string;
  captainName?: string;
  bio?: string;
  tournamentId?: string | { id?: string; _id?: string; name?: string } | null;
  recruitingOpen?: boolean;
  recruitingNote?: string;
  recruitingRoles?: string[];
  hasStartingLineup?: boolean;
  startingLineup?: TeamStartingLineup | null;
  followersCount?: number;
  playerCount?: number;
  maxSquadSize?: number;
  slotsAvailable?: number;
  status?: 'ACTIVE' | 'ARCHIVED' | 'DELETED';
  deletedAt?: string | null;
  scheduledPermanentDeleteAt?: string | null;
}

export interface TeamLineupSlot {
  slotKey: string;
  positionLabel: string;
  row: number;
  col: number;
  membershipId?: string;
  playerId?: string;
  playerName: string;
  jerseyNumber?: number | null;
  avatarUrl?: string;
  isCaptain?: boolean;
  isKeeper?: boolean;
}

export interface TeamStartingLineup {
  formationLabel?: string;
  updatedAt?: string | null;
  updatedByName?: string;
  slots: TeamLineupSlot[];
}

export interface TeamPlayerItem {
  id: string;
  _id?: string;
  name: string;
  role?: string;
  position?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  jerseyNumber?: number | null;
  avatarUrl?: string;
  isVerified?: boolean;
}

export interface TeamFixtureItem {
  id?: string;
  _id?: string;
  teamAName?: string;
  teamBName?: string;
  roundName?: string;
  scheduledAt?: string | null;
  liveStreamId?: string | null;
  resultSummary?: string;
}

export interface TeamDetailResponse {
  team: TeamItem;
  players: TeamPlayerItem[];
  streams: LiveStreamData[];
  fixtures: TeamFixtureItem[];
  record: { played: number; won: number; lost: number; drawn: number };
}

export interface MyTeamItem {
  id: string;
  name: string;
  shortName?: string;
  logoUrl?: string;
  sportType?: string;
  city?: string;
  captainName?: string;
  tournamentName?: string;
  myRoleInTeam?: string;
  memberCount?: number;
  playerCount?: number;
  maxSquadSize?: number;
  slotsAvailable?: number;
  hasStartingLineup?: boolean;
  lineupCount?: number;
  lineupLabel?: string;
  recruitingOpen?: boolean;
  followersCount?: number;
  status?: 'ACTIVE' | 'ARCHIVED' | 'DELETED';
  deletedAt?: string | null;
  scheduledPermanentDeleteAt?: string | null;
}

function getDefaultMaxSquad(sportType?: string): number {
  const s = (sportType || '').toLowerCase();
  if (s === 'cricket') return 18;
  if (s === 'football') return 22;
  if (s === 'kabaddi') return 12;
  if (s === 'volleyball') return 12;
  return 18;
}

export function getTeamMaxSquadSize(team: {
  sportType?: string;
  maxSquadSize?: number;
}): number {
  return team.maxSquadSize && team.maxSquadSize > 0
    ? team.maxSquadSize
    : getDefaultMaxSquad(team.sportType);
}

function dedupeById<T extends { id?: string; _id?: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const id = String(item.id || item._id || '');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(item.id ? item : { ...item, id });
  }
  return out;
}

export const teamsApi = {
  async listTeams(params?: {
    sportType?: string;
    tournamentId?: string;
    search?: string;
    recruiting?: boolean;
  }): Promise<TeamItem[]> {
    const { data } = await publicApi.get<{ teams?: TeamItem[] }>('/teams', {
      params: {
        ...params,
        ...(params?.recruiting ? { recruiting: 'true' } : {}),
      },
    });
    return dedupeById(Array.isArray(data?.teams) ? data.teams : []);
  },

  async getTeamProfile(id: string): Promise<TeamDetailResponse> {
    const client = await getViewerApi();
    const { data } = await client.get<TeamDetailResponse>(
      `/teams/${encodeURIComponent(id)}`
    );
    const rawTeam = data.team;
    const team: TeamItem = rawTeam?.id
      ? rawTeam
      : { ...rawTeam, id: String(rawTeam?._id || id) };
    return {
      team,
      players: dedupeById(Array.isArray(data.players) ? data.players : []),
      streams: dedupeById(Array.isArray(data.streams) ? data.streams : []),
      fixtures: dedupeById(Array.isArray(data.fixtures) ? data.fixtures : []),
      record: data.record ?? { played: 0, won: 0, lost: 0, drawn: 0 },
    };
  },

  async getMyTeams(): Promise<{
    teams: MyTeamItem[];
    archivedTeams: MyTeamItem[];
    deletedTeams: MyTeamItem[];
  }> {
    const { data } = await customerApi.get<{
      teams?: MyTeamItem[];
      archivedTeams?: MyTeamItem[];
      deletedTeams?: MyTeamItem[];
    }>('/teams/my');
    return {
      teams: Array.isArray(data?.teams) ? data.teams : [],
      archivedTeams: Array.isArray(data?.archivedTeams) ? data.archivedTeams : [],
      deletedTeams: Array.isArray(data?.deletedTeams) ? data.deletedTeams : [],
    };
  },

  async archiveTeam(teamId: string, reason?: string): Promise<void> {
    await customerApi.post(`/teams/${encodeURIComponent(teamId)}/archive`, {
      ...(reason ? { reason } : {}),
    });
  },

  async unarchiveTeam(teamId: string): Promise<void> {
    await customerApi.post(`/teams/${encodeURIComponent(teamId)}/unarchive`);
  },

  async deleteTeam(
    teamId: string,
    reason?: string
  ): Promise<{ ok: boolean; status: 'DELETED'; deletedAt: string; scheduledPermanentDeleteAt: string }> {
    const { data } = await customerApi.post<{
      ok: boolean;
      status: 'DELETED';
      deletedAt: string;
      scheduledPermanentDeleteAt: string;
    }>(`/teams/${encodeURIComponent(teamId)}/delete`, {
      ...(reason ? { reason } : {}),
    });
    return data;
  },

  async restoreTeam(teamId: string): Promise<{ ok: boolean; status: 'ACTIVE' | 'ARCHIVED' }> {
    const { data } = await customerApi.post<{ ok: boolean; status: 'ACTIVE' | 'ARCHIVED' }>(
      `/teams/${encodeURIComponent(teamId)}/restore`
    );
    return data;
  },

  async createMyTeam(payload: {
    name: string;
    shortName?: string;
    sportType: string;
    city?: string;
    captainName?: string;
    bio?: string;
    logoUrl?: string;
  }): Promise<{ team: { id: string; name: string; sportType: string; logoUrl?: string } }> {
    const { data } = await customerApi.post<{
      team: { id: string; name: string; sportType: string; logoUrl?: string };
    }>('/teams/my', payload);
    return data;
  },

  async updateTeamDetails(
    teamId: string,
    payload: {
      name?: string;
      shortName?: string;
      city?: string;
      bio?: string;
      logoUrl?: string;
      sportType?: string;
    }
  ): Promise<{ ok: boolean; team: TeamItem }> {
    const { data } = await customerApi.patch<{ ok: boolean; team: TeamItem }>(
      `/teams/${encodeURIComponent(teamId)}/details`,
      payload
    );
    return data;
  },

  async saveStartingLineup(
    teamId: string,
    payload: { formationLabel: string; slots: TeamLineupSlot[] }
  ): Promise<{ ok: boolean; team?: TeamItem }> {
    const { data } = await customerApi.put<{ ok: boolean; team?: TeamItem }>(
      `/teams/${encodeURIComponent(teamId)}/lineup`,
      payload
    );
    return data;
  },

  async addSquadPlayer(
    teamId: string,
    payload: {
      name: string;
      position?: string;
      jerseyNumber?: number | null;
      avatarUrl?: string;
      avatarPublicId?: string;
    }
  ): Promise<{ player: TeamPlayerItem }> {
    const { data } = await customerApi.post<{ player: TeamPlayerItem }>(
      `/teams/${encodeURIComponent(teamId)}/squad-players`,
      payload
    );
    return data;
  },

  async updateSquadPlayer(
    teamId: string,
    playerId: string,
    payload: {
      name?: string;
      position?: string;
      jerseyNumber?: number | null;
      avatarUrl?: string;
      avatarPublicId?: string;
    }
  ): Promise<{ player: TeamPlayerItem }> {
    const { data } = await customerApi.patch<{ player: TeamPlayerItem }>(
      `/teams/${encodeURIComponent(teamId)}/squad-players/${encodeURIComponent(playerId)}`,
      payload
    );
    return data;
  },

  async followTeam(
    teamId: string
  ): Promise<{ followed: boolean; followersCount: number; followedTeamIds: string[] }> {
    const { data } = await customerApi.post(`/teams/${encodeURIComponent(teamId)}/follow`);
    return data;
  },

  async unfollowTeam(
    teamId: string
  ): Promise<{ followed: boolean; followersCount: number; followedTeamIds: string[] }> {
    const { data } = await customerApi.delete(`/teams/${encodeURIComponent(teamId)}/follow`);
    return data;
  },

  async requestToJoinTeam(
    teamId: string,
    message?: string
  ): Promise<{ ok: boolean; status: string; membershipId: string; message: string }> {
    const { data } = await customerApi.post(
      `/teams/${encodeURIComponent(teamId)}/join-request`,
      message?.trim() ? { message: message.trim() } : {}
    );
    return data;
  },

  async leaveTeam(teamId: string, reason?: string): Promise<void> {
    await customerApi.post(
      `/teams/${encodeURIComponent(teamId)}/leave`,
      reason !== undefined ? { reason } : undefined
    );
  },

  async previewTeamInvite(token: string): Promise<TeamInvitePreviewPayload> {
    const client = await getViewerApi();
    const { data } = await client.get<TeamInvitePreviewPayload>(
      `/team-invites/${encodeURIComponent(token)}`
    );
    return data;
  },

  async respondToTeamInvite(
    token: string,
    action: 'JOIN' | 'DECLINE',
    viaQr = false
  ): Promise<{ status: string; membershipStatus: string; teamId: string }> {
    const { data } = await customerApi.post(
      `/team-invites/${encodeURIComponent(token)}/respond`,
      { action, viaQr }
    );
    return data;
  },
};

export interface TeamInvitePreviewPayload {
  isValid: boolean;
  invalidReason?: string;
  isWrongUser?: boolean;
  viewerHasPlayerId?: boolean;
  viewerMembership?: {
    status: string;
    roleInTeam?: string;
  } | null;
  invite: {
    id: string;
    inviteType: 'DIRECT_USER' | 'LINK_OR_QR';
    requiresCaptainApproval: boolean;
    requirePlayerId?: boolean;
    status: string;
    expiresAt?: string | null;
    maxUses?: number | null;
    usesCount?: number;
  };
  invitedBy?: {
    id: string;
    name: string;
    username?: string;
    avatarUrl?: string;
  } | null;
  team: {
    id: string;
    name: string;
    shortName?: string;
    logoUrl?: string;
    sportType?: string;
    city?: string;
    captainName?: string;
    bio?: string;
    tournamentName?: string;
  };
  members: Array<{
    userId: string;
    name: string;
    username?: string;
    avatarUrl?: string;
    roleInTeam?: string;
    uniquePlayerId?: string | null;
    isVerifiedPlayer?: boolean;
  }>;
}

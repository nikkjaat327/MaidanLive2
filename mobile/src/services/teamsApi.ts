import { customerApi, publicApi } from '../api/client';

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
  followersCount?: number;
  playerCount?: number;
  maxSquadSize?: number;
  slotsAvailable?: number;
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
    const list = Array.isArray(data?.teams) ? data.teams : [];
    const seen = new Set<string>();
    const out: TeamItem[] = [];
    for (const item of list) {
      const id = String(item.id || item._id || '');
      if (!id || seen.has(id)) continue;
      seen.add(id);
      out.push(item.id ? item : { ...item, id });
    }
    return out;
  },

  async getMyTeams(): Promise<{
    teams: MyTeamItem[];
  }> {
    const { data } = await customerApi.get<{ teams?: MyTeamItem[] }>('/teams/my');
    return {
      teams: Array.isArray(data?.teams) ? data.teams : [],
    };
  },

  async createMyTeam(payload: {
    name: string;
    shortName?: string;
    sportType: string;
    city?: string;
    captainName?: string;
    bio?: string;
  }): Promise<{ team: { id: string; name: string; sportType: string } }> {
    const { data } = await customerApi.post<{
      team: { id: string; name: string; sportType: string };
    }>('/teams/my', payload);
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
};

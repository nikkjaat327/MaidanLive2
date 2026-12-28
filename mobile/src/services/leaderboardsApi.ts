import { publicApi } from '../api/client';

export interface LeaderboardEntry {
  playerId: string;
  playerName: string;
  avatarUrl?: string;
  teamId?: string | null;
  teamName?: string;
  teamShortName?: string;
  sportType?: string;
  matches: number;
  runs?: number;
  wickets?: number;
  raidPoints?: number;
  tacklePoints?: number;
  totalKabaddiPoints?: number;
  attackPoints?: number;
  blockPoints?: number;
  serveAces?: number;
  goals?: number;
  assists?: number;
  mvpAwards?: number;
}

export interface LeaderboardsResponse {
  entries: LeaderboardEntry[];
  insufficientData: boolean;
  message?: string;
}

export interface TeamSummary {
  id: string;
  _id?: string;
  name: string;
  shortName?: string;
  logoUrl?: string;
  sportType?: string;
  city?: string;
  captainName?: string;
  bio?: string;
  recruitingOpen?: boolean;
  followersCount?: number;
  playerCount?: number;
}

export const leaderboardsApi = {
  async getLeaderboards(params?: {
    sportType?: string;
    tournamentId?: string;
  }): Promise<LeaderboardsResponse> {
    const cleanParams: Record<string, string> = {};
    if (params?.sportType) cleanParams.sportType = params.sportType;
    if (params?.tournamentId) cleanParams.tournamentId = params.tournamentId;

    const { data } = await publicApi.get<LeaderboardsResponse>('/leaderboards', {
      params: Object.keys(cleanParams).length ? cleanParams : undefined,
    });
    return {
      entries: Array.isArray(data?.entries) ? data.entries : [],
      insufficientData: Boolean(data?.insufficientData),
      message: data?.message,
    };
  },

  async listTeams(params?: {
    sportType?: string;
    tournamentId?: string;
    search?: string;
    recruiting?: boolean;
  }): Promise<TeamSummary[]> {
    const { data } = await publicApi.get<{ teams?: TeamSummary[] }>('/teams', {
      params: {
        ...params,
        ...(params?.recruiting ? { recruiting: 'true' } : {}),
      },
    });
    const list = Array.isArray(data?.teams) ? data.teams : [];
    const seen = new Set<string>();
    const out: TeamSummary[] = [];
    for (const item of list) {
      const id = String(item.id || item._id || '');
      if (!id || seen.has(id)) continue;
      seen.add(id);
      out.push(item.id ? item : { ...item, id });
    }
    return out;
  },
};

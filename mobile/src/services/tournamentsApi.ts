import { customerApi, getViewerApi, publicApi } from '../api/client';
import { LiveStreamData, TournamentData } from '../types/models';

export interface TournamentCreationConfig {
  feeEnabled: boolean;
  feeAmount: number;
  currency: string;
  instructions?: string;
  upiId?: string;
  requiresApproval?: boolean;
}

export interface TournamentTeamItem {
  id?: string;
  _id?: string;
  name: string;
  shortName?: string;
  logoUrl?: string;
  city?: string;
}

export interface TournamentFixtureItem {
  id?: string;
  _id?: string;
  roundNumber?: number;
  roundName?: string;
  stage?: string;
  groupName?: string;
  matchNumber?: number;
  teamAName: string;
  teamBName: string;
  teamALogo?: string;
  teamBLogo?: string;
  location?: string;
  scheduledAt?: string | null;
  liveStreamId?: string | { id?: string; _id?: string } | null;
  status: 'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'BYE' | 'CANCELLED';
  winnerTeamName?: string;
  resultSummary?: string;
}

export interface PointsTableRow {
  teamId?: string;
  teamName: string;
  shortName?: string;
  logoUrl?: string;
  groupName?: string;
  played: number;
  won: number;
  lost: number;
  drawn?: number;
  tied?: number;
  points: number;
  scoreDiff?: number;
  netRunRate?: number | null;
}

export interface TournamentDetailResponse {
  tournament: TournamentData;
  streams: LiveStreamData[];
  teams: TournamentTeamItem[];
  fixtures: TournamentFixtureItem[];
  pointsTable: PointsTableRow[];
  venue: { name?: string; city?: string; address?: string } | null;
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

export const tournamentsApi = {
  async listTournaments(params?: {
    sportType?: string;
    status?: string;
    search?: string;
  }): Promise<TournamentData[]> {
    const { data } = await publicApi.get<{ tournaments?: TournamentData[] }>('/tournaments', {
      params,
    });
    return dedupeById(Array.isArray(data?.tournaments) ? data.tournaments : []);
  },

  async getTournamentDetail(id: string): Promise<TournamentDetailResponse> {
    const cleanId = id.trim();
    const client = await getViewerApi();
    const { data } = await client.get<TournamentDetailResponse>(
      `/tournaments/${encodeURIComponent(cleanId)}`
    );
    return {
      tournament: data.tournament?.id
        ? data.tournament
        : { ...data.tournament, id: cleanId },
      streams: dedupeById(Array.isArray(data?.streams) ? data.streams : []),
      teams: dedupeById(Array.isArray(data?.teams) ? data.teams : []),
      fixtures: dedupeById(Array.isArray(data?.fixtures) ? data.fixtures : []),
      pointsTable: Array.isArray(data?.pointsTable) ? data.pointsTable : [],
      venue: data?.venue || null,
    };
  },

  async getCreationConfig(): Promise<TournamentCreationConfig> {
    const { data } = await publicApi.get<TournamentCreationConfig>(
      '/v1/tournaments/creation-config'
    );
    return {
      feeEnabled: Boolean(data?.feeEnabled),
      feeAmount: Number(data?.feeAmount || 0),
      currency: data?.currency || 'INR',
      instructions: data?.instructions,
      upiId: data?.upiId,
      requiresApproval: data?.requiresApproval !== false,
    };
  },

  async applyForTournament(
    payload: Record<string, unknown>
  ): Promise<{ tournament: TournamentData; message: string }> {
    const { data } = await customerApi.post<{
      tournament: TournamentData;
      message: string;
    }>('/v1/tournaments/apply', payload);
    return data;
  },

  async listMyApplications(): Promise<TournamentData[]> {
    const { data } = await customerApi.get<{ applications: TournamentData[] }>(
      '/v1/tournaments/my-applications'
    );
    return dedupeById(Array.isArray(data?.applications) ? data.applications : []);
  },

  async registerTeamForTournament(
    tournamentId: string,
    payload: {
      teamName: string;
      teamShortName?: string;
      city?: string;
      captainName: string;
      captainPhone: string;
      teamId?: string;
      notes?: string;
    }
  ): Promise<{ registration: Record<string, unknown>; message?: string }> {
    const { data } = await customerApi.post<{
      registration: Record<string, unknown>;
      message?: string;
    }>(`/v1/tournaments/${encodeURIComponent(tournamentId)}/register`, payload);
    return data;
  },
};

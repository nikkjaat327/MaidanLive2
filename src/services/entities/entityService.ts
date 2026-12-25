import {
  ActivityLogItem,
  AuthUser,
  DashboardStats,
  FixtureData,
  LiveStreamData,
  PlayerData,
  PlayerMatchStatRecord,
  PointsTableRow,
  RecentPlayerRegistrationSummary,
  SearchResultsPayload,
  TeamData,
  TournamentData,
  TournamentTemplateData,
  VenueData,
} from '../../types/index.ts';
import { adminApi, customerApi, getViewerApi, publicApi } from '../api/httpClient.ts';
import { dedupeEntitiesById } from '../../utils/dedupe.ts';

export const entityService = {
  async getDashboardStats(): Promise<{
    stats: DashboardStats;
    recentActivity: ActivityLogItem[];
    recentPlayerRegistrations: RecentPlayerRegistrationSummary[];
  }> {
    const { data } = await adminApi.get<{
      stats: DashboardStats;
      recentActivity: ActivityLogItem[];
      recentPlayerRegistrations?: RecentPlayerRegistrationSummary[];
    }>('/admin/dashboard-stats');
    return {
      stats: data.stats,
      recentActivity: data.recentActivity || [],
      recentPlayerRegistrations:
        data.recentPlayerRegistrations ?? data.stats?.recentPlayerRegistrations ?? [],
    };
  },

  async getActivityLogs(params?: {
    action?: string;
    resourceType?: string;
    search?: string;
    limit?: number;
  }): Promise<ActivityLogItem[]> {
    const { data } = await adminApi.get<{ logs: ActivityLogItem[] }>('/admin/activity-logs', {
      params,
    });
    return data.logs;
  },

  // Tournaments
  async listTournaments(params?: {
    sportType?: string;
    status?: string;
    search?: string;
    publishedOnly?: boolean;
    adminView?: boolean;
  }): Promise<TournamentData[]> {
    const client = params?.adminView ? adminApi : publicApi;
    const queryParams = params?.adminView
      ? {
          sportType: params.sportType,
          status: params.status,
          search: params.search,
          publishedOnly: params.publishedOnly,
          includeAll: 'true',
        }
      : params;
    const { data } = await client.get<{ tournaments: TournamentData[] }>('/tournaments', {
      params: queryParams,
    });
    return dedupeEntitiesById(data.tournaments || []);
  },

  async getTournamentDetail(id: string): Promise<{
    tournament: TournamentData;
    streams: LiveStreamData[];
    teams: TeamData[];
    players?: PlayerData[];
    fixtures: FixtureData[];
    pointsTable: PointsTableRow[];
    venue: VenueData | null;
  }> {
    const { data } = await getViewerApi().get(`/tournaments/${id}`);
    return {
      ...data,
      streams: dedupeEntitiesById(data.streams || []),
      teams: dedupeEntitiesById(data.teams || []),
      ...(Array.isArray(data.players) ? { players: dedupeEntitiesById(data.players) } : {}),
      fixtures: dedupeEntitiesById(data.fixtures || []),
    };
  },

  async createTournament(payload: Partial<TournamentData>): Promise<TournamentData> {
    const { data } = await adminApi.post<{ tournament: TournamentData }>('/tournaments', payload);
    return data.tournament;
  },

  async updateTournament(id: string, payload: Partial<TournamentData>): Promise<TournamentData> {
    const { data } = await adminApi.patch<{ tournament: TournamentData }>(
      `/tournaments/${id}`,
      payload
    );
    return data.tournament;
  },

  async updateTournamentStatus(
    id: string,
    payload: {
      mode?: 'MANUAL' | 'AUTO';
      status?: 'UPCOMING' | 'ONGOING' | 'COMPLETED';
      reason: string;
    },
    portal: 'admin' | 'customer' = 'admin'
  ): Promise<TournamentData> {
    const client = portal === 'customer' ? customerApi : adminApi;
    const { data } = await client.patch<{ tournament: TournamentData }>(
      `/tournaments/${id}/status`,
      payload
    );
    return data.tournament;
  },

  async updateTournamentResultsAwards(
    id: string,
    payload: {
      positions?: TournamentData['positions'];
      bestPlayer?: TournamentData['bestPlayer'];
      customAwardFields?: TournamentData['customAwardFields'];
      status?: TournamentData['status'];
    }
  ): Promise<TournamentData> {
    const { data } = await adminApi.patch<{ tournament: TournamentData }>(
      `/tournaments/${id}/results-awards`,
      payload
    );
    return data.tournament;
  },

  async deleteTournament(id: string): Promise<void> {
    await adminApi.delete(`/tournaments/${id}`);
  },

  // Teams
  async listTeams(params?: {
    sportType?: string;
    tournamentId?: string;
    search?: string;
    recruiting?: boolean;
    includeUnderReview?: boolean;
  }): Promise<TeamData[]> {
    const client = params?.includeUnderReview ? adminApi : publicApi;
    const { data } = await client.get<{ teams: TeamData[] }>('/teams', {
      params: {
        ...params,
        ...(params?.recruiting ? { recruiting: 'true' } : {}),
        ...(params?.includeUnderReview ? { includeUnderReview: 'true' } : {}),
      },
    });
    return dedupeEntitiesById(data.teams || []);
  },

  async getTeamProfile(id: string): Promise<{
    team: TeamData;
    players: PlayerData[];
    streams: LiveStreamData[];
    fixtures: FixtureData[];
    record: { played: number; won: number; lost: number; drawn: number };
  }> {
    const { data } = await getViewerApi().get(`/teams/${id}`);
    return {
      ...data,
      players: dedupeEntitiesById(data.players || []),
      streams: dedupeEntitiesById(data.streams || []),
      fixtures: dedupeEntitiesById(data.fixtures || []),
    };
  },

  async createTeam(payload: Record<string, unknown>): Promise<TeamData> {
    const { data } = await adminApi.post<{ team: TeamData }>('/teams', payload);
    return data.team;
  },

  async updateTeam(id: string, payload: Record<string, unknown>): Promise<TeamData> {
    const { data } = await adminApi.patch<{ team: TeamData }>(`/teams/${id}`, payload);
    return data.team;
  },

  async deleteTeam(id: string): Promise<void> {
    await adminApi.delete(`/teams/${id}`);
  },

  async setTeamReviewStatus(
    id: string,
    status: 'UNDER_REVIEW' | 'ACTIVE'
  ): Promise<{ team: TeamData; message: string }> {
    const { data } = await adminApi.patch<{ team: TeamData; message: string }>(
      `/admin/teams/${id}/review-status`,
      { status }
    );
    return data;
  },

  // Players
  async listPlayers(
    teamIdOrParams?: string | { teamId?: string; sportType?: string; search?: string }
  ): Promise<PlayerData[]> {
    const params =
      typeof teamIdOrParams === 'string' ? { teamId: teamIdOrParams } : teamIdOrParams;
    const { data } = await publicApi.get<{ players: PlayerData[] }>('/players', { params });
    return dedupeEntitiesById(data.players || []);
  },

  async getPlayerProfile(id: string): Promise<{
    player: PlayerData;
    totals: Record<string, number>;
    matchStats: PlayerMatchStatRecord[];
  }> {
    const { data } = await publicApi.get(`/players/${id}`);
    return data;
  },

  async createPlayer(payload: Record<string, unknown>): Promise<PlayerData> {
    const { data } = await adminApi.post<{ player: PlayerData }>('/players', payload);
    return data.player;
  },

  async updatePlayer(id: string, payload: Record<string, unknown>): Promise<PlayerData> {
    const { data } = await adminApi.patch<{ player: PlayerData }>(`/players/${id}`, payload);
    return data.player;
  },

  async deletePlayer(id: string): Promise<void> {
    await adminApi.delete(`/players/${id}`);
  },

  // Admin User Management (Super Admin only)
  async listUsers(): Promise<AuthUser[]> {
    const { data } = await adminApi.get<{ users: AuthUser[] }>('/admin/users');
    return data.users;
  },
  async createUser(payload: Record<string, unknown>): Promise<AuthUser> {
    const { data } = await adminApi.post<{ user: AuthUser }>('/admin/users', payload);
    return data.user;
  },
  async updateUser(id: string, payload: Record<string, unknown>): Promise<AuthUser> {
    const { data } = await adminApi.patch<{ user: AuthUser }>(`/admin/users/${id}`, payload);
    return data.user;
  },
  async deleteUser(id: string): Promise<void> {
    await adminApi.delete(`/admin/users/${id}`);
  },

  // Global Unified Search
  async globalSearch(
    q: string,
    type = 'all',
    signal?: AbortSignal
  ): Promise<SearchResultsPayload> {
    const { data } = await getViewerApi().get<SearchResultsPayload>('/search', {
      params: { q, type },
      signal,
    });
    return data;
  },

  // Tournament Templates
  async listTournamentTemplates(): Promise<TournamentTemplateData[]> {
    const { data } = await adminApi.get<{ templates: TournamentTemplateData[] }>(
      '/tournament-templates'
    );
    return data.templates;
  },
  async createTournamentTemplate(
    payload: Partial<TournamentTemplateData>
  ): Promise<TournamentTemplateData> {
    const { data } = await adminApi.post<{ template: TournamentTemplateData }>(
      '/tournament-templates',
      payload
    );
    return data.template;
  },
  async deleteTournamentTemplate(id: string): Promise<void> {
    await adminApi.delete(`/tournament-templates/${id}`);
  },
};

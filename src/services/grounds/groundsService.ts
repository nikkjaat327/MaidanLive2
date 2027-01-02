import { customerApi, getViewerApi } from '../api/httpClient.ts';

export type ChallengePostType = 'OPPONENT_WANTED' | 'NEED_PLAYERS';

export interface GroundChallengeRequestItem {
  userId: string;
  userName: string;
  teamName: string;
  message: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  createdAt: string;
}

export interface GroundChallengeItem {
  id: string;
  postType: ChallengePostType;
  createdBy: string;
  creatorName: string;
  teamId: string | null;
  teamName: string;
  sport: string;
  city: string;
  groundName: string;
  locationLabel?: string;
  latitude?: number | null;
  longitude?: number | null;
  matchDate: string;
  timeWindow: string;
  skillLevel: string;
  spotsNeeded: number;
  acceptedCount: number;
  spotsLeft: number;
  notes: string;
  status: 'OPEN' | 'FULL' | 'CLOSED';
  isOwner: boolean;
  myRequestStatus: 'PENDING' | 'ACCEPTED' | 'DECLINED' | null;
  pendingCount: number;
  surfaceType?: 'TURF' | 'MAT' | 'GRASS' | 'CONCRETE' | 'INDOOR' | 'OTHER';
  hasFloodlights?: boolean;
  feePerPlayer?: number;
  availabilityTag?: 'AVAILABLE_NOW' | 'FILLING_FAST' | 'BOOKED';
  requests?: GroundChallengeRequestItem[];
  createdAt: string;
}

export const groundsService = {
  async listChallenges(params?: {
    type?: ChallengePostType | 'ALL';
    sport?: string;
    city?: string;
    surface?: string;
    floodlights?: boolean;
    mine?: boolean;
  }): Promise<GroundChallengeItem[]> {
    const client = params?.mine ? customerApi : getViewerApi();
    const { data } = await client.get<{ challenges: GroundChallengeItem[] }>(
      '/grounds/challenges',
      {
        params: {
          type: params?.type && params.type !== 'ALL' ? params.type : undefined,
          sport: params?.sport && params.sport !== 'All' ? params.sport : undefined,
          city: params?.city?.trim() || undefined,
          surface: params?.surface && params.surface !== 'ALL' ? params.surface : undefined,
          floodlights: params?.floodlights ? 'true' : undefined,
          mine: params?.mine ? 'true' : undefined,
        },
      }
    );
    return data.challenges || [];
  },

  async createChallenge(payload: {
    postType: ChallengePostType;
    sport: string;
    city?: string;
    groundName?: string;
    locationLabel?: string;
    latitude?: number | null;
    longitude?: number | null;
    matchDate: string;
    timeWindow: string;
    teamName?: string;
    skillLevel?: string;
    spotsNeeded?: number;
    notes?: string;
    surfaceType?: string;
    hasFloodlights?: boolean;
    feePerPlayer?: number;
  }): Promise<GroundChallengeItem> {
    const { data } = await customerApi.post<{ challenge: GroundChallengeItem }>(
      '/grounds/challenges',
      payload
    );
    return data.challenge;
  },

  async sendRequest(
    id: string,
    payload?: { teamName?: string; message?: string }
  ): Promise<GroundChallengeItem> {
    const { data } = await customerApi.post<{ challenge: GroundChallengeItem }>(
      `/grounds/challenges/${encodeURIComponent(id)}/request`,
      payload || {}
    );
    return data.challenge;
  },

  async respondRequest(
    id: string,
    reqUserId: string,
    action: 'ACCEPT' | 'DECLINE'
  ): Promise<GroundChallengeItem> {
    const { data } = await customerApi.patch<{ challenge: GroundChallengeItem }>(
      `/grounds/challenges/${encodeURIComponent(id)}/requests/${encodeURIComponent(reqUserId)}`,
      { action }
    );
    return data.challenge;
  },

  async closeChallenge(id: string): Promise<GroundChallengeItem> {
    const { data } = await customerApi.patch<{ challenge: GroundChallengeItem }>(
      `/grounds/challenges/${encodeURIComponent(id)}/close`
    );
    return data.challenge;
  },
};

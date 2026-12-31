import { customerApi, getViewerApi } from '../api/client';

export interface VerifiedPlayerStatsSnapshot {
  playerId?: string;
  playerName: string;
  sport: string;
  isVerified?: boolean;
  stats: Array<{ label: string; value: string | number }>;
  summary?: string;
}

export interface AchievementSuggestionItem {
  id: string;
  title: string;
  subtitle?: string;
  sport?: string;
  badgeText?: string;
  metricValue?: string;
  earnedAt?: string;
  kind?: string;
}

export interface AcademySpotlightOption {
  id: string;
  name: string;
  logoUrl?: string;
  city?: string;
  sportType?: string;
  verified?: boolean;
  studentsCount?: number;
}

export interface TeamHuddleItem {
  id: string;
  teamId?: string;
  teamName?: string;
  title: string;
  status?: string;
  contributionsCount?: number;
  createdAt?: string;
  contributions?: Array<{
    id: string;
    authorName?: string;
    mediaUrl?: string;
    caption?: string;
    status?: string;
  }>;
}

export interface MatchMemoryItem {
  id: string;
  matchId?: string;
  title: string;
  sportType?: string;
  date?: string;
  scoreSummary?: string;
  thumbnailUrl?: string;
}

export interface HuddleChallengeItem {
  id: string;
  title: string;
  prompt?: string;
  sportType?: string;
  responsesCount?: number;
  creatorName?: string;
  expiresAt?: string;
}

export interface ReplayClipItem {
  id: string;
  matchId?: string;
  title: string;
  eventType?: string;
  timestampSeconds?: number;
  thumbnailUrl?: string;
  sportType?: string;
}

export const huddleEcosystemApi = {
  async getMyPlayerStats(sport?: string): Promise<{ stats: VerifiedPlayerStatsSnapshot | null; message?: string }> {
    const { data } = await customerApi.get('/community/huddles/player-stats/me', {
      params: sport ? { sport } : undefined,
    });
    return {
      stats: data?.stats || null,
      message: data?.message,
    };
  },

  async getAchievementSuggestions(): Promise<AchievementSuggestionItem[]> {
    const { data } = await customerApi.get('/community/huddles/achievements/suggestions');
    return Array.isArray(data?.suggestions) ? data.suggestions : [];
  },

  async getAcademySpotlightOptions(): Promise<AcademySpotlightOption[]> {
    const { data } = await customerApi.get('/community/huddles/academy-spotlight/options');
    return Array.isArray(data?.options)
      ? data.options
      : Array.isArray(data?.academies)
      ? data.academies
      : [];
  },

  async getTeamHuddles(): Promise<TeamHuddleItem[]> {
    const { data } = await customerApi.get('/community/huddles/team');
    return Array.isArray(data?.teamHuddles)
      ? data.teamHuddles
      : Array.isArray(data?.items)
      ? data.items
      : [];
  },

  async createTeamHuddle(payload: { teamId: string; title: string }): Promise<TeamHuddleItem> {
    const { data } = await customerApi.post('/community/huddles/team', payload);
    return data?.teamHuddle || data;
  },

  async publishTeamHuddle(id: string): Promise<unknown> {
    const { data } = await customerApi.post(`/community/huddles/team/${encodeURIComponent(id)}/publish`);
    return data;
  },

  async getMemories(): Promise<MatchMemoryItem[]> {
    const client = await getViewerApi();
    const { data } = await client.get('/community/huddles/memories');
    return Array.isArray(data?.memories) ? data.memories : [];
  },

  async createMemory(payload: { matchId?: string; title: string; sportType?: string }): Promise<MatchMemoryItem> {
    const { data } = await customerApi.post('/community/huddles/memories', payload);
    return data?.memory || data;
  },

  async getChallenges(): Promise<HuddleChallengeItem[]> {
    const client = await getViewerApi();
    const { data } = await client.get('/community/huddles/challenges');
    return Array.isArray(data?.challenges) ? data.challenges : [];
  },

  async createChallenge(payload: { title: string; prompt?: string; sportType?: string }): Promise<HuddleChallengeItem> {
    const { data } = await customerApi.post('/community/huddles/challenges', payload);
    return data?.challenge || data;
  },

  async respondChallenge(challengeId: string, caption: string): Promise<unknown> {
    const { data } = await customerApi.post(
      `/community/huddles/challenges/${encodeURIComponent(challengeId)}/respond`,
      { caption }
    );
    return data;
  },

  async getReplayClips(): Promise<ReplayClipItem[]> {
    const { data } = await customerApi.get('/community/huddles/replay/clips');
    return Array.isArray(data?.clips) ? data.clips : [];
  },

  async publishReplayClip(payload: { clipId?: string; matchId?: string; title?: string }): Promise<unknown> {
    const { data } = await customerApi.post('/community/huddles/replay', payload);
    return data;
  },
};

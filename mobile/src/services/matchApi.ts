import { customerApi, getViewerApi } from '../api/client';
import { MatchDetailBundleResponse } from '../types/models';

export interface MatchChatMessage {
  id: string;
  liveStreamId: string;
  userId?: string;
  userName: string;
  userRole?: string;
  message: string;
  createdAt: string;
}

export interface MatchPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface MatchPollItem {
  id: string;
  liveStreamId: string;
  question: string;
  options: MatchPollOption[];
  status: 'OPEN' | 'CLOSED' | string;
  totalVotes: number;
  myVoteOptionId?: string | null;
  hasVoted?: boolean;
  isPredictionPoll?: boolean;
  correctOptionId?: string;
  resolvedAt?: string | null;
  createdAt?: string;
}

export interface PredictionStreakSummary {
  correctPicks: number;
  totalResolved: number;
  currentStreak: number;
}

export const matchApi = {
  async getMatchDetail(id: string): Promise<MatchDetailBundleResponse> {
    const cleanId = id.trim();
    const client = await getViewerApi();
    const { data } = await client.get<MatchDetailBundleResponse>(
      `/live/${encodeURIComponent(cleanId)}/detail`
    );
    return {
      ...data,
      stream: data.stream?.id ? data.stream : { ...data.stream, id: cleanId },
      history: Array.isArray(data?.history) ? data.history : [],
      highlights: Array.isArray(data?.highlights) ? data.highlights : [],
      publicSponsors: Array.isArray(data?.publicSponsors) ? data.publicSponsors : [],
      playerStats: Array.isArray(data?.playerStats) ? data.playerStats : [],
      lineupPlayers: data?.lineupPlayers || { teamA: [], teamB: [] },
    };
  },

  async getMatchChat(id: string): Promise<MatchChatMessage[]> {
    const client = await getViewerApi();
    const { data } = await client.get<{ messages?: MatchChatMessage[] }>(
      `/live/${encodeURIComponent(id.trim())}/chat`
    );
    return Array.isArray(data?.messages) ? data.messages : [];
  },

  async sendMatchChatMessage(id: string, message: string): Promise<MatchChatMessage> {
    const { data } = await customerApi.post<{ message: MatchChatMessage }>(
      `/live/${encodeURIComponent(id.trim())}/chat`,
      { message: message.trim() }
    );
    return data.message;
  },

  async reportChatMessage(messageId: string, reason = 'Abuse / Spam'): Promise<{ reportedCount?: number; message?: string }> {
    const { data } = await customerApi.post<{ reportedCount?: number; message?: string }>(
      `/chat/${encodeURIComponent(messageId)}/report`,
      { reason }
    );
    return data;
  },

  async getMatchPolls(id: string): Promise<MatchPollItem[]> {
    const client = await getViewerApi();
    const { data } = await client.get<{ polls?: MatchPollItem[] }>(
      `/live/${encodeURIComponent(id.trim())}/polls`
    );
    return Array.isArray(data?.polls) ? data.polls : [];
  },

  async voteMatchPoll(pollId: string, optionId: string): Promise<MatchPollItem> {
    const { data } = await customerApi.post<{ poll: MatchPollItem }>(
      `/polls/${encodeURIComponent(pollId)}/vote`,
      { optionId }
    );
    return data.poll;
  },

  async getMyPredictionStreak(): Promise<PredictionStreakSummary> {
    const { data } = await customerApi.get<Partial<PredictionStreakSummary>>('/polls/my-streak');
    return {
      correctPicks: Number(data?.correctPicks) || 0,
      totalResolved: Number(data?.totalResolved) || 0,
      currentStreak: Number(data?.currentStreak) || 0,
    };
  },

  async getPredictionLeaderboard(
    period: 'weekly' | 'monthly' | 'all' = 'weekly'
  ): Promise<{
    period: 'weekly' | 'monthly' | 'all';
    totalPolls: number;
    leaders: Array<{
      rank: number;
      userId: string;
      name: string;
      username: string;
      avatarUrl: string;
      correctPicks: number;
      totalResolved: number;
      accuracy: number;
    }>;
    me: {
      rank: number;
      userId: string;
      name: string;
      username: string;
      avatarUrl: string;
      correctPicks: number;
      totalResolved: number;
      accuracy: number;
    } | null;
  }> {
    const client = await getViewerApi();
    const { data } = await client.get('/polls/prediction-leaderboard', {
      params: { period },
    });
    return {
      period: data?.period || period,
      totalPolls: Number(data?.totalPolls) || 0,
      leaders: Array.isArray(data?.leaders) ? data.leaders : [],
      me: data?.me || null,
    };
  },

  async getReminders(): Promise<{
    remindedStreamIds: string[];
    remindedTournamentIds: string[];
  }> {
    const { data } = await customerApi.get('/reminders');
    return {
      remindedStreamIds: Array.isArray(data?.remindedStreamIds) ? data.remindedStreamIds : [],
      remindedTournamentIds: Array.isArray(data?.remindedTournamentIds) ? data.remindedTournamentIds : [],
    };
  },

  async toggleReminder(
    targetType: 'match' | 'tournament',
    targetId: string
  ): Promise<{ reminded: boolean; remindedStreamIds: string[]; remindedTournamentIds: string[] }> {
    const { data } = await customerApi.post('/reminders/toggle', { targetType, targetId });
    return {
      reminded: Boolean(data?.reminded),
      remindedStreamIds: Array.isArray(data?.remindedStreamIds) ? data.remindedStreamIds : [],
      remindedTournamentIds: Array.isArray(data?.remindedTournamentIds) ? data.remindedTournamentIds : [],
    };
  },
};

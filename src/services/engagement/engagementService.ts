import {
  ChatMessageData,
  LiveStreamData,
  MatchHighlightData,
  PlayerData,
  PollData,
  TeamData,
  TournamentData,
} from '../../types/index.ts';
import type { SocialPostData } from '../community/communityService.ts';
import { adminApi, customerApi, getViewerApi, publicApi } from '../api/httpClient.ts';

export interface FollowingFeedPayload {
  teams: TeamData[];
  players: PlayerData[];
  tournaments: TournamentData[];
  liveMatches: LiveStreamData[];
  upcomingMatches: LiveStreamData[];
  recentResults: LiveStreamData[];
}

export const engagementService = {
  // Highlights
  async listHighlights(streamId: string): Promise<MatchHighlightData[]> {
    const { data } = await getViewerApi().get<{ highlights: MatchHighlightData[] }>(
      `/live/${streamId}/highlights`
    );
    return data.highlights;
  },

  async createHighlight(
    streamId: string,
    payload: {
      eventType: string;
      videoTimestampSeconds: number;
      description?: string;
      teamSide?: 'A' | 'B' | '';
      playerId?: string | null;
      playerName?: string;
    }
  ): Promise<MatchHighlightData> {
    const { data } = await adminApi.post<{ highlight: MatchHighlightData }>(
      `/live/${streamId}/highlights`,
      payload
    );
    return data.highlight;
  },

  async updateHighlight(
    highlightId: string,
    payload: Partial<MatchHighlightData>
  ): Promise<MatchHighlightData> {
    const { data } = await adminApi.patch<{ highlight: MatchHighlightData }>(
      `/highlights/${highlightId}`,
      payload
    );
    return data.highlight;
  },

  async deleteHighlight(highlightId: string): Promise<void> {
    await adminApi.delete(`/highlights/${highlightId}`);
  },

  async publishHighlightToCommunity(
    highlightId: string,
    payload?: { caption?: string; location?: string }
  ): Promise<{ post: SocialPostData; alreadyPublished?: boolean }> {
    const { data } = await adminApi.post<{ post: SocialPostData; alreadyPublished?: boolean }>(
      `/highlights/${encodeURIComponent(highlightId)}/publish-community`,
      payload || {}
    );
    return data;
  },

  // Live Match Chat
  async listChatMessages(streamId: string): Promise<ChatMessageData[]> {
    const { data } = await publicApi.get<{ messages: ChatMessageData[] }>(
      `/live/${streamId}/chat`
    );
    return data.messages;
  },

  async sendChatMessage(
    streamId: string,
    message: string,
    useAdminPortal = false
  ): Promise<ChatMessageData> {
    const client = useAdminPortal ? adminApi : customerApi;
    const { data } = await client.post<{ message: ChatMessageData }>(`/live/${streamId}/chat`, {
      message,
    });
    return data.message;
  },

  async reportChatMessage(messageId: string, reason?: string): Promise<{ reportedCount: number }> {
    const { data } = await customerApi.post<{ reportedCount: number }>(
      `/chat/${messageId}/report`,
      { reason }
    );
    return data;
  },

  async deleteChatMessage(messageId: string): Promise<void> {
    await adminApi.delete(`/chat/${messageId}`);
  },

  async muteChatUser(
    userId: string,
    payload: { minutes?: number; reason?: string; unmute?: boolean }
  ): Promise<void> {
    await adminApi.post(`/chat/mute/${userId}`, payload);
  },

  async getChatModerationQueue(): Promise<{
    flaggedMessages: ChatMessageData[];
    recentMessages: ChatMessageData[];
    mutedUsers: Array<{
      id: string;
      name: string;
      email: string;
      role: string;
      chatMutedUntil?: string;
      chatMutedReason?: string;
    }>;
  }> {
    const { data } = await adminApi.get('/admin/chat/moderation');
    return data;
  },

  // Polls
  async listPolls(streamId: string): Promise<PollData[]> {
    const { data } = await publicApi.get<{ polls: PollData[] }>(`/live/${streamId}/polls`);
    return data.polls;
  },

  async createPoll(
    streamId: string,
    payload: { question: string; options: string[] }
  ): Promise<PollData> {
    const { data } = await adminApi.post<{ poll: PollData }>(`/live/${streamId}/polls`, payload);
    return data.poll;
  },

  async votePoll(pollId: string, optionId: string): Promise<PollData> {
    const { data } = await customerApi.post<{ poll: PollData }>(`/polls/${pollId}/vote`, {
      optionId,
    });
    return data.poll;
  },

  async closePoll(pollId: string): Promise<PollData> {
    const { data } = await adminApi.patch<{ poll: PollData }>(`/polls/${pollId}/close`);
    return data.poll;
  },

  async getPredictionPoll(streamId: string): Promise<PollData | null> {
    const { data } = await getViewerApi().get<{ poll: PollData | null }>(
      `/live/${encodeURIComponent(streamId)}/prediction-poll`
    );
    return data.poll;
  },

  async votePredictionPoll(
    streamId: string,
    choice: { optionId?: string; side?: 'A' | 'B' }
  ): Promise<PollData> {
    const { data } = await customerApi.post<{ poll: PollData }>(
      `/live/${encodeURIComponent(streamId)}/prediction-poll/vote`,
      choice
    );
    return data.poll;
  },

  async resolvePoll(pollId: string, correctOptionId: string): Promise<PollData> {
    const { data } = await adminApi.patch<{ poll: PollData }>(
      `/polls/${encodeURIComponent(pollId)}/resolve`,
      { correctOptionId }
    );
    return data.poll;
  },

  async getMyPredictionStreak(): Promise<{
    correctPicks: number;
    totalResolved: number;
    currentStreak: number;
  }> {
    const { data } = await customerApi.get<{
      correctPicks: number;
      totalResolved: number;
      currentStreak: number;
    }>('/polls/my-streak');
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
    const { data } = await getViewerApi().get('/polls/prediction-leaderboard', {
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

  // Team Following
  async followTeam(
    teamId: string
  ): Promise<{ followed: boolean; followersCount: number; followedTeamIds: string[] }> {
    const { data } = await customerApi.post(`/teams/${teamId}/follow`);
    return data;
  },

  async unfollowTeam(
    teamId: string
  ): Promise<{ followed: boolean; followersCount: number; followedTeamIds: string[] }> {
    const { data } = await customerApi.delete(`/teams/${teamId}/follow`);
    return data;
  },

  async followPlayer(
    playerId: string
  ): Promise<{ followed: boolean; followersCount: number; followedPlayerIds: string[] }> {
    const { data } = await customerApi.post(`/players/${playerId}/follow`);
    return data;
  },

  async unfollowPlayer(
    playerId: string
  ): Promise<{ followed: boolean; followersCount: number; followedPlayerIds: string[] }> {
    const { data } = await customerApi.delete(`/players/${playerId}/follow`);
    return data;
  },

  async followTournament(
    tournamentId: string
  ): Promise<{ followed: boolean; followersCount: number; followedTournamentIds: string[] }> {
    const { data } = await customerApi.post(`/tournaments/${tournamentId}/follow`);
    return data;
  },

  async unfollowTournament(
    tournamentId: string
  ): Promise<{ followed: boolean; followersCount: number; followedTournamentIds: string[] }> {
    const { data } = await customerApi.delete(`/tournaments/${tournamentId}/follow`);
    return data;
  },

  async getFollowingFeed(): Promise<FollowingFeedPayload> {
    const { data } = await customerApi.get<FollowingFeedPayload>('/customer/following');
    return data;
  },
};

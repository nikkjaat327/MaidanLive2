import { customerApi } from '../api/client';
import type { LiveStreamData, TournamentData } from '../types/models';
import type { TeamItem } from './teamsApi';
import type { RosterPlayerItem } from './playersApi';

export interface FollowingFeedPayload {
  teams: TeamItem[];
  players: RosterPlayerItem[];
  tournaments: TournamentData[];
  liveMatches: LiveStreamData[];
  upcomingMatches: LiveStreamData[];
  recentResults: LiveStreamData[];
}

export const followingApi = {
  async getFollowingFeed(): Promise<FollowingFeedPayload> {
    const { data } = await customerApi.get<FollowingFeedPayload>('/customer/following');
    return {
      teams: Array.isArray(data?.teams) ? data.teams : [],
      players: Array.isArray(data?.players) ? data.players : [],
      tournaments: Array.isArray(data?.tournaments) ? data.tournaments : [],
      liveMatches: Array.isArray(data?.liveMatches) ? data.liveMatches : [],
      upcomingMatches: Array.isArray(data?.upcomingMatches) ? data.upcomingMatches : [],
      recentResults: Array.isArray(data?.recentResults) ? data.recentResults : [],
    };
  },

  async unfollowTeam(
    teamId: string
  ): Promise<{ followed: boolean; followersCount: number; followedTeamIds: string[] }> {
    const { data } = await customerApi.delete(`/teams/${encodeURIComponent(teamId)}/follow`);
    return data;
  },

  async unfollowPlayer(
    playerId: string
  ): Promise<{ followed: boolean; followersCount: number; followedPlayerIds: string[] }> {
    const { data } = await customerApi.delete(
      `/players/${encodeURIComponent(playerId)}/follow`
    );
    return data;
  },

  async followTournament(
    tournamentId: string
  ): Promise<{
    followed: boolean;
    followersCount: number;
    followedTournamentIds: string[];
  }> {
    const { data } = await customerApi.post(
      `/tournaments/${encodeURIComponent(tournamentId)}/follow`
    );
    return data;
  },

  async unfollowTournament(
    tournamentId: string
  ): Promise<{
    followed: boolean;
    followersCount: number;
    followedTournamentIds: string[];
  }> {
    const { data } = await customerApi.delete(
      `/tournaments/${encodeURIComponent(tournamentId)}/follow`
    );
    return data;
  },
};

import { getViewerApi } from '../api/client';
import { LiveStreamData, TournamentData, VenueData } from '../types/models';

export interface SearchTeamResult {
  id?: string;
  _id?: string;
  name: string;
  shortName?: string;
  logoUrl?: string;
  city?: string;
  sportType?: string;
}

export interface SearchPlayerResult {
  id?: string;
  _id?: string;
  name: string;
  uniquePlayerId?: string;
  primaryRole?: string;
  city?: string;
  photoUrl?: string;
  isVerified?: boolean;
}

export interface SearchUserResult {
  id: string;
  name: string;
  username: string;
  avatarUrl?: string;
  city?: string;
  favoriteSport?: string;
  followStatus?: 'NONE' | 'PENDING' | 'ACCEPTED';
  isFollowedByMe?: boolean;
  followsMe?: boolean;
  isMutual?: boolean;
}

export interface SearchAcademyResult {
  id: string;
  name: string;
  city?: string;
  sports?: string[];
  logoUrl?: string;
}

export interface SearchPostResult {
  id: string;
  caption?: string;
  sportType?: string;
  createdAt?: string;
  author?: {
    id?: string;
    name?: string;
    username?: string;
    avatarUrl?: string;
  };
}

export interface SearchOrganizerResult {
  id: string;
  name: string;
  city?: string;
  organizationName?: string;
  avatarUrl?: string;
}

export interface SearchResultsPayload {
  query: string;
  matches: LiveStreamData[];
  tournaments: TournamentData[];
  teams: SearchTeamResult[];
  players: SearchPlayerResult[];
  venues: VenueData[];
  users: SearchUserResult[];
  academies: SearchAcademyResult[];
  posts: SearchPostResult[];
  organizers: SearchOrganizerResult[];
}

export const searchApi = {
  async globalSearch(
    q: string,
    type = 'all',
    signal?: AbortSignal
  ): Promise<SearchResultsPayload> {
    const client = await getViewerApi();
    const { data } = await client.get<Partial<SearchResultsPayload>>('/search', {
      params: { q: q.trim(), type },
      signal,
    });
    return {
      query: data?.query || q.trim(),
      matches: Array.isArray(data?.matches)
        ? data.matches.map((m) => (m.id ? m : { ...m, id: String(m._id || '') }))
        : [],
      tournaments: Array.isArray(data?.tournaments)
        ? data.tournaments.map((t) => (t.id ? t : { ...t, id: String(t._id || '') }))
        : [],
      teams: Array.isArray(data?.teams) ? data.teams : [],
      players: Array.isArray(data?.players) ? data.players : [],
      venues: Array.isArray(data?.venues) ? data.venues : [],
      users: Array.isArray(data?.users) ? data.users : [],
      academies: Array.isArray(data?.academies) ? data.academies : [],
      posts: Array.isArray(data?.posts) ? data.posts : [],
      organizers: Array.isArray(data?.organizers) ? data.organizers : [],
    };
  },
};

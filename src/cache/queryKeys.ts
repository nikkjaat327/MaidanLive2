export const CACHE_POLICIES = {
  liveStreams: { staleTime: 15_000, gcTime: 5 * 60_000 },
  matchDetail: { staleTime: 10_000, gcTime: 5 * 60_000 },
  replays: { staleTime: 2 * 60_000, gcTime: 15 * 60_000 },
  tournaments: { staleTime: 2 * 60_000, gcTime: 15 * 60_000 },
  teams: { staleTime: 3 * 60_000, gcTime: 20 * 60_000 },
  players: { staleTime: 3 * 60_000, gcTime: 20 * 60_000 },
  academies: { staleTime: 5 * 60_000, gcTime: 30 * 60_000 },
  leaderboards: { staleTime: 60_000, gcTime: 10 * 60_000 },
  sponsors: { staleTime: 5 * 60_000, gcTime: 30 * 60_000 },
  venues: { staleTime: 5 * 60_000, gcTime: 30 * 60_000 },
  communityFeed: { staleTime: 30_000, gcTime: 10 * 60_000 },
  huddles: { staleTime: 30_000, gcTime: 10 * 60_000 },
  chatThreads: { staleTime: 15_000, gcTime: 5 * 60_000 },
  notifications: { staleTime: 15_000, gcTime: 5 * 60_000 },
  userProfile: { staleTime: 60_000, gcTime: 15 * 60_000 },
  following: { staleTime: 45_000, gcTime: 10 * 60_000 },
  adminDashboard: { staleTime: 30_000, gcTime: 10 * 60_000 },
  adminDirectory: { staleTime: 60_000, gcTime: 15 * 60_000 },
  search: { staleTime: 45_000, gcTime: 5 * 60_000 },
} as const;

export type AuthScopePortal = 'customer' | 'admin' | 'public';

export function getAuthScopeKey(portal: AuthScopePortal, userId?: string | null): string {
  const cleanId = typeof userId === 'string' ? userId.trim() : '';
  if (portal === 'customer' && cleanId) return `cust:${cleanId}`;
  if (portal === 'admin' && cleanId) return `admin:${cleanId}`;
  return 'pub';
}

export const queryKeys = {
  // Matches & Streams
  matchesRoot: ['matches'] as const,
  streamsList: (scope = 'pub', params?: Record<string, unknown>) =>
    ['matches', 'list', scope, params ?? {}] as const,
  replaysList: (all = false, gameName = '') =>
    ['matches', 'replays', { all, gameName }] as const,
  matchDetail: (id: string, scope = 'pub') =>
    ['matches', 'detail', id, scope] as const,

  // Tournaments
  tournamentsRoot: ['tournaments'] as const,
  tournamentsList: (params?: Record<string, unknown>) =>
    ['tournaments', 'list', params ?? {}] as const,
  tournamentDetail: (id: string, scope = 'pub') =>
    ['tournaments', 'detail', id, scope] as const,
  tournamentFixtures: (id: string) => ['tournaments', 'fixtures', id] as const,
  tournamentStandings: (id: string) => ['tournaments', 'standings', id] as const,

  // Teams
  teamsRoot: ['teams'] as const,
  teamsList: (params?: Record<string, unknown>) => ['teams', 'list', params ?? {}] as const,
  teamDetail: (id: string, scope = 'pub') => ['teams', 'detail', id, scope] as const,
  teamRoster: (id: string, scope: string) => ['teams', 'roster', id, scope] as const,
  myTeams: (scope: string) => ['teams', 'mine', scope] as const,

  // Players
  playersRoot: ['players'] as const,
  playersList: (params?: Record<string, unknown>) => ['players', 'list', params ?? {}] as const,
  playerDetail: (id: string) => ['players', 'detail', id] as const,
  verifiedPlayersList: (params?: Record<string, unknown>) =>
    ['players', 'verifiedList', params ?? {}] as const,
  verifiedPlayerDetail: (identifier: string) =>
    ['players', 'verifiedDetail', identifier] as const,
  myPlayerSummary: (scope: string) => ['userPrivate', 'playerSummary', scope] as const,
  myPlayerProfile: (scope: string) => ['userPrivate', 'playerProfile', scope] as const,

  // Academies
  academiesRoot: ['academies'] as const,
  academiesList: (params?: Record<string, unknown>) =>
    ['academies', 'list', params ?? {}] as const,
  academyDetail: (id: string, scope = 'pub') =>
    ['academies', 'detail', id, scope] as const,
  myAcademySummary: (scope: string) => ['userPrivate', 'academySummary', scope] as const,
  myAcademies: (scope: string) => ['userPrivate', 'myAcademies', scope] as const,
  academyBookmarks: (scope: string) => ['userPrivate', 'academyBookmarks', scope] as const,
  myEnquiries: (scope: string) => ['userPrivate', 'enquiries', scope] as const,
  enquiryMessages: (threadId: string, scope: string) =>
    ['userPrivate', 'enquiryMessages', threadId, scope] as const,

  // Leaderboards, Sponsors, Venues, Search, Following
  leaderboards: (params?: Record<string, unknown>) => ['leaderboards', params ?? {}] as const,
  sponsors: (params?: Record<string, unknown>) => ['sponsors', params ?? {}] as const,
  venues: () => ['venues', 'list'] as const,
  followingFeed: (scope: string) => ['following', scope] as const,
  search: (q: string, type = 'all', scope = 'pub') =>
    ['search', q, type, scope] as const,

  // Community & Profiles
  communityRoot: ['community'] as const,
  postsFeed: (scope: string, filters: Record<string, unknown>) =>
    ['community', 'posts', scope, filters] as const,
  postDetail: (postId: string, scope: string) =>
    ['community', 'post', postId, scope] as const,
  postComments: (postId: string) => ['community', 'comments', postId] as const,
  reelsRoot: ['reels'] as const,
  reelsConfig: () => ['reels', 'config'] as const,
  reelsFeed: (scope: string, filters: Record<string, unknown>) =>
    ['reels', 'feed', scope, filters] as const,
  reelDetail: (reelId: string, scope: string) =>
    ['reels', 'detail', reelId, scope] as const,
  reelComments: (reelId: string) => ['reels', 'comments', reelId] as const,
  huddles: (scope: string) => ['community', 'huddles', scope] as const,
  entityOptions: (q = '') => ['community', 'entityOptions', q] as const,
  userProfile: (identifier: string, scope: string) =>
    ['userProfile', identifier, scope] as const,
  followList: (kind: 'followers' | 'following', userId: string, scope: string) =>
    ['userProfile', kind, userId, scope] as const,
  followRequests: (scope: string) => ['userPrivate', 'followRequests', scope] as const,
  blockedUsers: (scope: string) => ['userPrivate', 'blockedUsers', scope] as const,

  // Notifications & Chat (in-memory only, never persisted to IndexedDB)
  notifications: (portal: 'customer' | 'admin', scope: string) =>
    ['notifications', portal, scope] as const,
  chatRoot: ['chat'] as const,
  conversationsList: (scope: string, tab: string, search = '') =>
    ['chat', 'conversations', scope, tab, search] as const,
  conversationMessages: (conversationId: string, scope: string) =>
    ['chat', 'messages', conversationId, scope] as const,
  unreadDmCount: (scope: string) => ['chat', 'unreadCount', scope] as const,

  // Admin Console (in-memory only, never persisted to IndexedDB)
  adminRoot: ['admin'] as const,
  adminDashboard: (adminId: string) => ['admin', 'dashboard', adminId] as const,
  adminUsers: (adminId: string) => ['admin', 'users', adminId] as const,
  adminAcademies: (adminId: string, status: string, search: string) =>
    ['admin', 'academies', adminId, status, search] as const,
  adminAcademyDetail: (adminId: string, id: string) =>
    ['admin', 'academies', 'detail', adminId, id] as const,
  adminPlayerProfiles: (adminId: string, status: string, search: string) =>
    ['admin', 'playerProfiles', adminId, status, search] as const,
  adminPlayerProfileDetail: (adminId: string, id: string) =>
    ['admin', 'playerProfiles', 'detail', adminId, id] as const,
  adminTournamentTemplates: (adminId: string) =>
    ['admin', 'tournamentTemplates', adminId] as const,
  adminTournamentApplications: (adminId: string) =>
    ['admin', 'tournamentApplications', adminId] as const,
} as const;

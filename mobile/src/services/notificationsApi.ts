import { customerApi } from '../api/client';

export interface NotificationData {
  id: string;
  _id?: string;
  userId?: string;
  type: string;
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
  link?: string;
  metadata?: Record<string, string>;
  isRead: boolean;
  createdAt: string;
}

export type NotificationCategory =
  | 'all'
  | 'matches'
  | 'teams'
  | 'social'
  | 'tournament';

export function getNotificationId(n: NotificationData): string {
  return String(n.id || n._id || '');
}

export function normalizeNotification(n: NotificationData): NotificationData {
  return {
    ...n,
    id: getNotificationId(n),
    isRead: Boolean(n.isRead),
  };
}

export function classifyNotificationCategory(
  n: NotificationData
): Exclude<NotificationCategory, 'all'> {
  const type = String(n.type || '').toUpperCase();
  const entity = String(n.entityType || '').toUpperCase();
  const text = `${n.title || ''} ${n.message || ''}`.toLowerCase();

  if (
    type.includes('TOURNAMENT') ||
    type.includes('ROSTER_') ||
    type.includes('BRACKET') ||
    type.includes('FIXTURE') ||
    entity === 'TOURNAMENT'
  ) {
    return 'tournament';
  }

  if (
    type === 'STORY_MENTION' ||
    type === 'POST_MENTION' ||
    type === 'MATCH_HIGHLIGHT_MENTION' ||
    type === 'TEAM_UPDATE_MENTION' ||
    type === 'TOURNAMENT_UPDATE_MENTION'
  ) {
    return 'social';
  }

  if (
    type.includes('TEAM') ||
    type.includes('SQUAD') ||
    type.includes('GROUP_INVITE') ||
    type.includes('GROUP_JOIN') ||
    type.includes('PLAYER_ID') ||
    type.includes('PLAYER_VERIF') ||
    type.includes('ACADEMY') ||
    type.includes('APPROVAL_CELEBRATION') ||
    entity === 'TEAM' ||
    entity === 'PLAYER' ||
    entity === 'PLAYERPROFILE' ||
    entity === 'ACADEMY'
  ) {
    return 'teams';
  }

  if (
    type.includes('MATCH') ||
    type.includes('LIVE') ||
    type.includes('SCORE') ||
    type.includes('STREAM') ||
    entity === 'MATCH' ||
    entity === 'LIVESTREAM' ||
    entity === 'STREAM' ||
    text.includes('match is live') ||
    text.includes('upcoming match')
  ) {
    return 'matches';
  }

  if (
    type.includes('LIKE') ||
    type.includes('COMMENT') ||
    type.includes('REPLY') ||
    type.includes('FOLLOW') ||
    type.includes('MENTION') ||
    type.includes('POST') ||
    type.includes('REEL') ||
    type.includes('SKILL') ||
    entity === 'POST' ||
    entity === 'SOCIALPOST' ||
    entity === 'REEL' ||
    entity === 'USER'
  ) {
    return 'social';
  }

  return 'social';
}

function mapWebLinkToMobileRoute(rawLink: string): string {
  const trimmed = rawLink.trim();
  if (!trimmed.startsWith('/')) return '';

  const [pathPart, queryPart] = trimmed.split('?');
  const path = pathPart.replace(/\/+$/, '') || '/';
  const qs = queryPart ? `?${queryPart}` : '';

  if (path === '/') return `/(tabs)${qs}`;
  if (path === '/live') return `/(tabs)/live${qs}`;
  if (path.startsWith('/live/')) {
    const id = path.slice('/live/'.length);
    return id ? `/match/${encodeURIComponent(id)}${qs}` : '/(tabs)/live';
  }
  if (path === '/tournaments') return `/(tabs)/tournaments${qs}`;
  if (path.startsWith('/tournaments/')) {
    const id = path.slice('/tournaments/'.length);
    return id ? `/tournament/${encodeURIComponent(id)}${qs}` : '/(tabs)/tournaments';
  }
  if (path === '/messages') return `/messages${qs}`;
  if (path.startsWith('/messages/')) {
    const id = path.slice('/messages/'.length);
    return id ? `/messages?conversationId=${encodeURIComponent(id)}` : '/messages';
  }
  if (path.startsWith('/u/')) {
    const id = path.slice('/u/'.length);
    return id ? `/users/${encodeURIComponent(id)}${qs}` : '/updates';
  }
  if (
    path === '/teams' ||
    path.startsWith('/teams/') ||
    path === '/players' ||
    path.startsWith('/players/') ||
    path === '/my-player-id' ||
    path.startsWith('/verified-player/') ||
    path === '/academies' ||
    path.startsWith('/academies/') ||
    path === '/my-academy' ||
    path === '/following' ||
    path === '/updates' ||
    path.startsWith('/updates/') ||
    path.startsWith('/groups/invite/') ||
    path === '/users' ||
    path.startsWith('/users/') ||
    path === '/calendar' ||
    path === '/leaderboards' ||
    path === '/replays' ||
    path === '/search' ||
    path === '/notifications'
  ) {
    return `${path}${qs}`;
  }

  return '';
}

export function resolveNotificationMobileRoute(n: NotificationData): string {
  const meta = n.metadata || {};
  const link = (n.link || '').trim();

  if (n.type === 'NOTE_REMINDER_INVITE') {
    return '/messages?openNotes=1&notesTab=notifications&notesSub=received';
  }

  if (n.type === 'NOTE_REMINDER_APPROVED' || n.type === 'NOTE_REMINDER_DECLINED') {
    return '/messages?openNotes=1&notesTab=notifications&notesSub=sending';
  }

  if (n.entityType === 'note_reminder') {
    return '/messages?openNotes=1&notesTab=notifications&notesSub=received';
  }

  if (n.type === 'STORY_MENTION') {
    const huddleId = meta.huddleId || meta.originalStoryId || n.entityId || '';
    if (huddleId) {
      return `/updates?huddle=${encodeURIComponent(huddleId)}`;
    }
    if (meta.conversationId) {
      return `/messages?conversationId=${encodeURIComponent(meta.conversationId)}`;
    }
    return '/updates';
  }

  if (
    n.type === 'POST_MENTION' ||
    n.type === 'TEAM_UPDATE_MENTION' ||
    n.type === 'TOURNAMENT_UPDATE_MENTION'
  ) {
    const postId = meta.postId || meta.originalPostId || n.entityId || '';
    return postId ? `/updates/${encodeURIComponent(postId)}` : '/updates';
  }

  if (n.type === 'MATCH_HIGHLIGHT_MENTION') {
    const streamId = meta.streamId || meta.liveStreamId || meta.matchId || '';
    const highlightId = meta.highlightId || n.entityId || '';
    if (streamId) {
      const params: string[] = [];
      if (highlightId) params.push(`highlight=${encodeURIComponent(highlightId)}`);
      if (meta.timestampSeconds) params.push(`t=${encodeURIComponent(meta.timestampSeconds)}`);
      return `/match/${encodeURIComponent(streamId)}${params.length ? `?${params.join('&')}` : ''}`;
    }
    return '/(tabs)/live';
  }

  if (
    n.type === 'TOURNAMENT_APPLICATION_REJECTED' ||
    n.type === 'TOURNAMENT_APPLICATION_UNDER_REVIEW' ||
    n.type === 'TOURNAMENT_FEE_REFUNDED'
  ) {
    const appId = meta.applicationId || meta.tournamentId || n.entityId || '';
    return appId
      ? `/(tabs)/tournaments?tab=my-applications&highlight=${encodeURIComponent(appId)}`
      : '/(tabs)/tournaments?tab=my-applications';
  }

  if (n.type === 'TOURNAMENT_APPLICATION_APPROVED') {
    const tid = meta.tournamentId || n.entityId || '';
    return tid ? `/tournament/${encodeURIComponent(tid)}` : '/(tabs)/tournaments';
  }

  if (n.type === 'ACADEMY_CONNECTION_REQUEST') {
    const mapped = link ? mapWebLinkToMobileRoute(link) : '';
    if (mapped) return mapped;
    if (meta.direction === 'ACADEMY_TO_PLAYER') {
      return '/my-player-id?tab=academies';
    }
    return meta.academyId
      ? `/my-academy?tab=connections&academyId=${encodeURIComponent(meta.academyId)}`
      : '/my-academy?tab=connections';
  }

  if (
    n.type === 'ACADEMY_CONNECTION_APPROVED' ||
    n.type === 'ACADEMY_CONNECTION_REJECTED' ||
    n.type === 'ACADEMY_MEMBER_REMOVED' ||
    n.type === 'ACADEMY_MEMBER_LEFT'
  ) {
    const mapped = link ? mapWebLinkToMobileRoute(link) : '';
    if (mapped) return mapped;
    if (n.type === 'ACADEMY_MEMBER_LEFT') {
      return meta.academyId
        ? `/my-academy?tab=connections&academyId=${encodeURIComponent(meta.academyId)}`
        : '/my-academy?tab=connections';
    }
    return '/my-player-id?tab=academies';
  }

  if (link) {
    let target = link;
    if (
      n.type === 'FIXTURE_UPDATED' &&
      !target.includes('tab=') &&
      target.startsWith('/tournaments/')
    ) {
      target = `${target}?tab=bracket`;
    } else if (
      (n.type === 'PAYMENT_APPROVED' ||
        n.type === 'PAYMENT_REJECTED' ||
        n.type === 'REGISTRATION_REVIEWED') &&
      !target.includes('tab=') &&
      target.startsWith('/tournaments/')
    ) {
      target = `${target}?tab=register`;
    }
    const mapped = mapWebLinkToMobileRoute(target);
    if (mapped) return mapped;
  }

  if (meta.tournamentId) {
    return meta.tab
      ? `/tournament/${encodeURIComponent(meta.tournamentId)}?tab=${encodeURIComponent(meta.tab)}`
      : `/tournament/${encodeURIComponent(meta.tournamentId)}`;
  }

  switch (n.entityType) {
    case 'LiveStream':
    case 'Match':
      return n.entityId ? `/match/${encodeURIComponent(n.entityId)}` : '/(tabs)';
    case 'Tournament':
      return n.entityId ? `/tournament/${encodeURIComponent(n.entityId)}` : '/(tabs)/tournaments';
    case 'Fixture':
      return meta.tournamentId
        ? `/tournament/${encodeURIComponent(meta.tournamentId)}?tab=bracket`
        : '/(tabs)/tournaments';
    case 'Team':
      return n.entityId ? `/teams/${encodeURIComponent(n.entityId)}` : '/teams';
    case 'Player':
      return n.entityId ? `/players/${encodeURIComponent(n.entityId)}` : '/leaderboards';
    case 'PlayerProfile':
      return n.type === 'PLAYER_PROFILE_APPROVED' ? '/my-player-id' : '/players/register';
    case 'Academy':
      return n.entityId ? `/academies/${encodeURIComponent(n.entityId)}` : '/academies';
    case 'AcademyEnquiryThread':
      return '/my-academy?tab=enquiries';
    case 'TournamentRegistration':
      return meta.tournamentId
        ? `/tournament/${encodeURIComponent(meta.tournamentId)}?tab=register`
        : '/(tabs)/tournaments';
    case 'SocialPost':
      return n.entityId ? `/updates/${encodeURIComponent(n.entityId)}` : '/updates';
    case 'DirectConversation':
      return n.entityId
        ? `/messages?conversationId=${encodeURIComponent(n.entityId)}`
        : '/messages';
    case 'TeamInvitation':
      return meta.inviteToken
        ? `/teams/invite/${encodeURIComponent(meta.inviteToken)}`
        : '/teams?tab=my-teams';
    case 'User':
      return n.entityId ? `/users/${encodeURIComponent(n.entityId)}` : '/updates';
    case 'ContentReport':
      return '/notifications';
    default:
      return '/(tabs)/tournaments';
  }
}

export const notificationsApi = {
  async list(): Promise<{ notifications: NotificationData[]; unreadCount: number }> {
    const { data } = await customerApi.get<{
      notifications: NotificationData[];
      unreadCount: number;
    }>('/notifications');
    return {
      notifications: Array.isArray(data?.notifications)
        ? data.notifications.map(normalizeNotification)
        : [],
      unreadCount: typeof data?.unreadCount === 'number' ? data.unreadCount : 0,
    };
  },

  async markRead(id: string): Promise<{ unreadCount?: number }> {
    const { data } = await customerApi.patch<{ unreadCount?: number }>(
      `/notifications/${encodeURIComponent(id)}/read`
    );
    return data || {};
  },

  async markAllRead(): Promise<{ unreadCount?: number }> {
    const { data } = await customerApi.post<{ unreadCount?: number }>('/notifications/read-all');
    return data || {};
  },

  async remove(id: string): Promise<{ ok: boolean; id: string; unreadCount?: number }> {
    const { data } = await customerApi.delete<{ ok: boolean; id: string; unreadCount?: number }>(
      `/notifications/${encodeURIComponent(id)}`
    );
    return data;
  },

  async updatePreferences(
    prefs: Partial<NotificationPreferences>
  ): Promise<NotificationPreferences> {
    const { data } = await customerApi.patch<{
      notificationPreferences: NotificationPreferences;
    }>('/notifications/preferences', prefs);
    return data.notificationPreferences;
  },
};

export interface NotificationPreferences {
  matchStart: boolean;
  matchLive: boolean;
  matchDelayed: boolean;
  matchResumed: boolean;
  followedTeams: boolean;
  favoritePlayers: boolean;
  scoreUpdates: boolean;
  matchResults: boolean;
  tournamentUpdates: boolean;
  browserPushEnabled: boolean;
  socialFollows: boolean;
  socialLikes: boolean;
  socialComments: boolean;
  socialMentions: boolean;
  followedUserPosts: boolean;
  teamInvites: boolean;
  directMessages: boolean;
}

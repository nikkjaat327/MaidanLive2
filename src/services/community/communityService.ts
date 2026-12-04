import { adminApi, customerApi, publicApi } from '../api/httpClient.ts';
import type { SportOption } from '../../constants/sports.ts';
import type { TeamSquadLimits } from '../../types/index.ts';

export type TeamRoleInTeam = 'CAPTAIN' | 'VICE_CAPTAIN' | 'PLAYER' | 'MANAGER' | 'COACH';

export type SocialPostCategory =
  | 'SPORTS_POST'
  | 'TEAM_UPDATE'
  | 'PLAYER_UPDATE'
  | 'TOURNAMENT_ANNOUNCEMENT'
  | 'ACADEMY_ANNOUNCEMENT'
  | 'MATCH_MEDIA'
  | 'SPORTS_EVENT'
  | 'GENERAL';

export interface SocialMediaItem {
  type: 'image' | 'video';
  url: string;
  publicId?: string;
  resourceType?: string;
  thumbnailUrl?: string;
  durationSeconds?: number | null;
  width?: number | null;
  height?: number | null;
}

export interface SocialAuthorSummary {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  city?: string;
  favoriteSport?: string;
  isFollowedByMe?: boolean;
  followsMe?: boolean;
}

export interface SocialPostData {
  id: string;
  _id?: string;
  authorUserId: string;
  author: SocialAuthorSummary | null;
  category: SocialPostCategory;
  sportType: string;
  caption: string;
  location: string;
  mediaItems: SocialMediaItem[];
  linkedTournament?: {
    id: string;
    name: string;
    sportType: SportOption | string;
    location: string;
    logoUrl: string;
    startDate?: string | null;
    endDate?: string | null;
    status: string;
    registrationOpen: boolean;
    organizerName: string;
  } | null;
  linkedAcademy?: {
    id: string;
    name: string;
    city: string;
    state: string;
    logoUrl: string;
    admissionOpen: boolean;
  } | null;
  linkedTeam?: {
    id: string;
    name: string;
    shortName: string;
    logoUrl: string;
    sportType: string;
    city: string;
    captainName: string;
  } | null;
  linkedPlayer?: {
    id: string;
    uniquePlayerId?: string | null;
    name: string;
    sportType: string;
    role: string;
    jerseyNumber?: number | null;
    avatarUrl: string;
    isVerified: boolean;
  } | null;
  tournamentMeta?: {
    pamphletTitle?: string;
    scheduleSummary?: string;
    registrationNote?: string;
    matchDate?: string;
    city?: string;
  };
  targetRoute: string;
  hashtags: string[];
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  bookmarksCount: number;
  likedByMe: boolean;
  bookmarkedByMe: boolean;
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SocialCommentData {
  id: string;
  postId: string;
  userId: string;
  author: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  } | null;
  parentCommentId: string | null;
  text: string;
  createdAt: string;
}

export interface EntityTagOptionsPayload {
  tournaments: Array<{ id: string; name: string; sportType: string; location: string; status: string; logoUrl?: string }>;
  academies: Array<{ id: string; name: string; city: string; state: string; logoUrl?: string }>;
  teams: Array<{ id: string; name: string; shortName: string; sportType: string; city: string; logoUrl?: string }>;
  players: Array<{ id: string; name: string; sportType: string; role: string; avatarUrl?: string; jerseyNumber?: number | null }>;
}

function authClientOrPublic(isLoggedIn: boolean) {
  return isLoggedIn ? customerApi : publicApi;
}

export const communityService = {
  async uploadMedia(
    file: File,
    context: 'post' | 'huddle' | 'chat' | 'avatar' = 'post',
    durationSeconds?: number
  ): Promise<SocialMediaItem> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('context', context);
    if (typeof durationSeconds === 'number' && Number.isFinite(durationSeconds)) {
      formData.append('durationSeconds', String(durationSeconds));
    }
    const { data } = await customerApi.post<{ media: SocialMediaItem }>(
      '/community/media/upload',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 90000 }
    );
    return data.media;
  },

  async getEntityOptions(q = ''): Promise<EntityTagOptionsPayload> {
    const { data } = await customerApi.get<EntityTagOptionsPayload>('/community/entity-options', {
      params: q ? { q } : undefined,
    });
    return data;
  },

  async listPosts(
    params: {
      category?: string;
      sportType?: string;
      followingOnly?: boolean;
      savedOnly?: boolean;
      authorId?: string;
      includePending?: boolean;
      entityType?: 'tournament' | 'academy' | 'team' | 'player';
      entityId?: string;
      sort?: 'recent' | 'popular';
      page?: number;
      limit?: number;
    },
    isLoggedIn: boolean
  ): Promise<{ posts: SocialPostData[]; total: number; page: number; hasMore: boolean }> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{
      posts: SocialPostData[];
      total: number;
      page: number;
      hasMore: boolean;
    }>('/community/posts', { params });
    return data;
  },

  async getPost(postId: string, isLoggedIn: boolean): Promise<SocialPostData> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ post: SocialPostData }>(`/community/posts/${postId}`);
    return data.post;
  },

  async createPost(payload: {
    category: SocialPostCategory;
    sportType?: string;
    caption: string;
    location?: string;
    mediaItems: SocialMediaItem[];
    linkedTournamentId?: string | null;
    linkedAcademyId?: string | null;
    linkedTeamId?: string | null;
    linkedPlayerId?: string | null;
    linkedPlayerProfileId?: string | null;
    tournamentMeta?: SocialPostData['tournamentMeta'];
  }): Promise<SocialPostData> {
    const { data } = await customerApi.post<{ post: SocialPostData }>('/community/posts', payload);
    return data.post;
  },

  async updatePost(
    postId: string,
    payload: {
      category?: SocialPostCategory;
      sportType?: string;
      caption?: string;
      location?: string;
      tournamentMeta?: SocialPostData['tournamentMeta'];
    }
  ): Promise<SocialPostData> {
    const { data } = await customerApi.patch<{ post: SocialPostData }>(
      `/community/posts/${postId}`,
      payload
    );
    return data.post;
  },

  async deletePost(postId: string): Promise<void> {
    await customerApi.delete(`/community/posts/${postId}`);
  },

  async toggleLike(postId: string): Promise<{ liked: boolean; likesCount: number }> {
    const { data } = await customerApi.post<{ liked: boolean; likesCount: number }>(
      `/community/posts/${postId}/like`
    );
    return data;
  },

  async toggleBookmark(postId: string): Promise<{ bookmarked: boolean; bookmarksCount: number }> {
    const { data } = await customerApi.post<{ bookmarked: boolean; bookmarksCount: number }>(
      `/community/posts/${postId}/bookmark`
    );
    return data;
  },

  async recordShare(postId: string): Promise<{ sharesCount: number }> {
    const { data } = await publicApi.post<{ sharesCount: number }>(
      `/community/posts/${postId}/share`
    );
    return data;
  },

  async listComments(postId: string): Promise<SocialCommentData[]> {
    const { data } = await publicApi.get<{ comments: SocialCommentData[] }>(
      `/community/posts/${postId}/comments`
    );
    return data.comments;
  },

  async addComment(
    postId: string,
    payload: { text: string; parentCommentId?: string | null }
  ): Promise<{ comment: SocialCommentData; commentsCount: number }> {
    const { data } = await customerApi.post<{
      comment: SocialCommentData;
      commentsCount: number;
    }>(`/community/posts/${postId}/comments`, payload);
    return data;
  },

  async deleteComment(postId: string, commentId: string): Promise<{ commentsCount: number }> {
    const { data } = await customerApi.delete<{ ok: boolean; commentsCount: number }>(
      `/community/posts/${postId}/comments/${commentId}`
    );
    return { commentsCount: data.commentsCount };
  },

  async listHuddles(isLoggedIn: boolean): Promise<{ groups: HuddleGroup[]; totalHuddles: number }> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ groups: HuddleGroup[]; totalHuddles: number }>(
      '/community/huddles'
    );
    return data;
  },

  async createHuddle(payload: {
    mediaType: 'image' | 'video' | 'text';
    mediaUrl?: string;
    mediaPublicId?: string;
    thumbnailUrl?: string;
    durationSeconds?: number | null;
    caption?: string;
    textCard?: { text: string; bgStyle: string };
    sportType?: string;
    privacy?: 'public' | 'followers' | 'team_only';
    teamId?: string | null;
    linkedTournamentId?: string | null;
    linkedAcademyId?: string | null;
  }): Promise<HuddleItem> {
    const { data } = await customerApi.post<{ huddle: HuddleItem }>('/community/huddles', payload);
    return data.huddle;
  },

  async viewHuddle(huddleId: string): Promise<{ viewsCount: number }> {
    const { data } = await customerApi.post<{ ok: boolean; viewsCount: number }>(
      `/community/huddles/${huddleId}/view`
    );
    return { viewsCount: data.viewsCount };
  },

  async getHuddleViewers(huddleId: string): Promise<HuddleViewer[]> {
    const { data } = await customerApi.get<{ viewers: HuddleViewer[] }>(
      `/community/huddles/${huddleId}/viewers`
    );
    return data.viewers;
  },

  async deleteHuddle(huddleId: string): Promise<void> {
    await customerApi.delete(`/community/huddles/${huddleId}`);
  },

  async getPublicProfile(identifier: string, isLoggedIn: boolean): Promise<PublicUserProfile> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ profile: PublicUserProfile }>(
      `/community/users/${encodeURIComponent(identifier)}`
    );
    return data.profile;
  },

  async toggleFollowUser(userId: string): Promise<{
    followStatus: 'NONE' | 'PENDING' | 'ACCEPTED';
    followsMe?: boolean;
    isMutual?: boolean;
    followersCount: number;
  }> {
    const { data } = await customerApi.post(`/community/users/${encodeURIComponent(userId)}/follow`);
    return data;
  },

  async listFollowRequests(): Promise<FollowRequestItem[]> {
    const { data } = await customerApi.get<{ requests: FollowRequestItem[] }>(
      '/community/me/follow-requests'
    );
    return data.requests;
  },

  async respondFollowRequest(followerUserId: string, action: 'ACCEPT' | 'REJECT'): Promise<void> {
    await customerApi.post(`/community/follow-requests/${encodeURIComponent(followerUserId)}/respond`, {
      action,
    });
  },

  async listFollowers(userId: string, isLoggedIn: boolean): Promise<FollowUserItem[]> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ users: FollowUserItem[] }>(
      `/community/users/${encodeURIComponent(userId)}/followers`
    );
    return data.users;
  },

  async listFollowing(userId: string, isLoggedIn: boolean): Promise<FollowUserItem[]> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<{ users: FollowUserItem[] }>(
      `/community/users/${encodeURIComponent(userId)}/following`
    );
    return data.users;
  },

  async toggleBlockUser(userId: string): Promise<{ blocked: boolean }> {
    const { data } = await customerApi.post<{ blocked: boolean }>(
      `/community/users/${encodeURIComponent(userId)}/block`
    );
    return data;
  },

  async toggleMuteUser(userId: string): Promise<{ muted: boolean }> {
    const { data } = await customerApi.post<{ muted: boolean }>(
      `/community/users/${encodeURIComponent(userId)}/mute`
    );
    return data;
  },

  async listBlockedUsers(): Promise<FollowUserItem[]> {
    const { data } = await customerApi.get<{ users: FollowUserItem[] }>('/community/me/blocked');
    return data.users;
  },

  async discover(
    params: {
      q?: string;
      type?: 'all' | 'users' | 'players' | 'teams' | 'academies' | 'tournaments' | 'posts';
      sport?: string;
      city?: string;
      sort?: 'popular' | 'recent';
    },
    isLoggedIn: boolean
  ): Promise<CommunityDiscoverResult> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<CommunityDiscoverResult>('/community/discover', { params });
    return data;
  },

  async getUnreadDmSummary(): Promise<{ unreadCount: number; unreadUsersCount: number }> {
    const { data } = await customerApi.get<{
      unreadCount: number;
      unreadUsersCount?: number;
    }>('/messages/unread-count');
    return {
      unreadCount: data.unreadCount || 0,
      unreadUsersCount: data.unreadUsersCount ?? (data.unreadCount || 0),
    };
  },

  async getUnreadDmCount(): Promise<number> {
    const summary = await this.getUnreadDmSummary();
    return summary.unreadUsersCount;
  },

  async listConversations(
    tab: 'inbox' | 'requests' | 'archived' = 'inbox',
    q = ''
  ): Promise<{ conversations: DirectConversationItem[]; requestCount: number; archivedCount?: number }> {
    const { data } = await customerApi.get<{
      conversations: DirectConversationItem[];
      requestCount: number;
      archivedCount?: number;
    }>('/messages/conversations', { params: { tab, q: q || undefined } });
    return data;
  },

  async openDirectConversation(targetUserId: string): Promise<DirectConversationItem> {
    const { data } = await customerApi.post<{ conversation: DirectConversationItem }>(
      '/messages/conversations/direct',
      { targetUserId }
    );
    return data.conversation;
  },

  async acceptMessageRequest(conversationId: string): Promise<void> {
    await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/accept-request`);
  },

  async declineMessageRequest(conversationId: string): Promise<void> {
    await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/decline-request`);
  },

  async getConversationMessages(conversationId: string): Promise<{
    conversation: DirectConversationItem;
    messages: DirectMessageItem[];
  }> {
    const { data } = await customerApi.get<{
      conversation: DirectConversationItem;
      messages: DirectMessageItem[];
    }>(`/messages/conversations/${encodeURIComponent(conversationId)}/messages`);
    return data;
  },

  async sendDirectMessage(
    conversationId: string,
    payload: {
      messageType: 'text' | 'image' | 'video';
      text?: string;
      mediaUrl?: string;
      mediaPublicId?: string;
      thumbnailUrl?: string;
      durationSeconds?: number | null;
      replyToMessageId?: string | null;
    }
  ): Promise<DirectMessageItem> {
    const { data } = await customerApi.post<{ message: DirectMessageItem }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
      payload
    );
    return data.message;
  },

  async deleteDirectMessage(
    conversationId: string,
    messageId: string,
    scope: 'everyone' | 'me' = 'everyone'
  ): Promise<{ ok: boolean; scope: 'everyone' | 'me'; messageId: string }> {
    const { data } = await customerApi.delete<{
      ok: boolean;
      scope: 'everyone' | 'me';
      messageId: string;
    }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`,
      { params: { scope } }
    );
    return data;
  },

  async reactDirectMessage(
    conversationId: string,
    messageId: string,
    emoji: string
  ): Promise<{ ok: boolean; reactions: Array<{ userId: string; emoji: string }> }> {
    const { data } = await customerApi.post<{
      ok: boolean;
      reactions: Array<{ userId: string; emoji: string }>;
    }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/react`,
      { emoji }
    );
    return data;
  },

  async updateConversationPreferences(
    conversationId: string,
    payload: {
      isMuted?: boolean;
      muteDuration?: '8h' | '1w' | 'always';
      isPinned?: boolean;
      isArchived?: boolean;
      isMarkedUnread?: boolean;
    }
  ): Promise<{
    ok: boolean;
    preferences: {
      isMuted: boolean;
      mutedUntil?: string | null;
      isPinned: boolean;
      isArchived: boolean;
      isMarkedUnread: boolean;
    };
    unreadCount: number;
    unreadUsersCount: number;
  }> {
    const { data } = await customerApi.patch<{
      ok: boolean;
      preferences: {
        isMuted: boolean;
        mutedUntil?: string | null;
        isPinned: boolean;
        isArchived: boolean;
        isMarkedUnread: boolean;
      };
      unreadCount: number;
      unreadUsersCount: number;
    }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/preferences`,
      payload
    );
    return data;
  },

  async clearConversation(conversationId: string): Promise<void> {
    await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/clear`);
  },

  async deleteConversation(conversationId: string): Promise<void> {
    await customerApi.delete(`/messages/conversations/${encodeURIComponent(conversationId)}`);
  },

  async markConversationSeen(conversationId: string): Promise<void> {
    await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/seen`);
  },

  async getMyTeams(): Promise<{
    teams: MyTeamItem[];
    pendingInvites: PendingTeamInviteItem[];
    pendingRequests: PendingTeamRequestItem[];
  }> {
    const { data } = await customerApi.get<{
      teams: MyTeamItem[];
      pendingInvites: PendingTeamInviteItem[];
      pendingRequests: PendingTeamRequestItem[];
    }>('/teams/my');
    return data;
  },

  async getTeamRosterManagement(
    teamId: string,
    isLoggedIn: boolean
  ): Promise<TeamRosterManagementPayload> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<TeamRosterManagementPayload>(
      `/teams/${encodeURIComponent(teamId)}/roster-management`
    );
    return data;
  },

  async searchTeamInviteCandidates(
    teamId: string,
    q: string
  ): Promise<TeamInviteCandidateItem[]> {
    const { data } = await customerApi.get<{ candidates: TeamInviteCandidateItem[] }>(
      `/teams/${encodeURIComponent(teamId)}/invite-candidates`,
      { params: { q } }
    );
    return data.candidates;
  },

  async inviteUserToTeam(
    teamId: string,
    payload: {
      targetUserId?: string;
      username?: string;
      uniquePlayerId?: string;
      roleInTeam?: TeamRoleInTeam;
    }
  ): Promise<{ invite: TeamActiveInviteItem }> {
    const { data } = await customerApi.post<{ invite: TeamActiveInviteItem }>(
      `/teams/${encodeURIComponent(teamId)}/invites/user`,
      payload
    );
    return data;
  },

  async createTeamInviteLink(
    teamId: string,
    payload: {
      requiresCaptainApproval?: boolean;
      expiresInDays?: number;
      maxUses?: number | null;
    }
  ): Promise<TeamActiveInviteItem> {
    const { data } = await customerApi.post<{ invite: TeamActiveInviteItem }>(
      `/teams/${encodeURIComponent(teamId)}/invites/link`,
      payload
    );
    return data.invite;
  },

  async revokeTeamInvite(teamId: string, inviteId: string): Promise<void> {
    await customerApi.delete(
      `/teams/${encodeURIComponent(teamId)}/invites/${encodeURIComponent(inviteId)}`
    );
  },

  async previewTeamInvite(token: string, isLoggedIn: boolean): Promise<TeamInvitePreviewPayload> {
    const client = authClientOrPublic(isLoggedIn);
    const { data } = await client.get<TeamInvitePreviewPayload>(
      `/team-invites/${encodeURIComponent(token)}`
    );
    return data;
  },

  async respondToTeamInvite(
    token: string,
    action: 'JOIN' | 'DECLINE',
    viaQr = false
  ): Promise<{ status: string; membershipStatus: string; teamId: string }> {
    const { data } = await customerApi.post<{
      status: string;
      membershipStatus: string;
      teamId: string;
    }>(`/team-invites/${encodeURIComponent(token)}/respond`, { action, viaQr });
    return data;
  },

  async updateTeamMembership(
    teamId: string,
    membershipId: string,
    payload: {
      action: 'APPROVE' | 'REJECT' | 'REMOVE' | 'SET_ROLE';
      roleInTeam?: TeamRoleInTeam;
    }
  ): Promise<void> {
    await customerApi.patch(
      `/teams/${encodeURIComponent(teamId)}/memberships/${encodeURIComponent(membershipId)}`,
      payload
    );
  },

  async requestToJoinTeam(
    teamId: string,
    message?: string
  ): Promise<{ ok: boolean; status: string; membershipId: string; message: string }> {
    const { data } = await customerApi.post<{
      ok: boolean;
      status: string;
      membershipId: string;
      message: string;
    }>(`/teams/${encodeURIComponent(teamId)}/join-request`, {
      ...(message?.trim() ? { message: message.trim() } : {}),
    });
    return data;
  },

  async cancelTeamJoinRequest(teamId: string): Promise<void> {
    await customerApi.delete(`/teams/${encodeURIComponent(teamId)}/join-request`);
  },

  async leaveTeam(teamId: string): Promise<void> {
    await customerApi.post(`/teams/${encodeURIComponent(teamId)}/leave`);
  },

  async submitContentReport(payload: {
    targetType: 'post' | 'comment' | 'huddle' | 'user' | 'direct_message' | 'team_invite';
    targetId: string;
    reason: string;
    details?: string;
  }): Promise<{ report: { id: string; status: string }; message: string }> {
    const { data } = await customerApi.post<{
      report: { id: string; status: string };
      message: string;
    }>('/community/reports', payload);
    return data;
  },

  async listAdminSocialReports(
    params: { status?: string; targetType?: string } = {}
  ): Promise<ContentReportItem[]> {
    const { data } = await adminApi.get<{ reports: ContentReportItem[] }>(
      '/admin/social/reports',
      { params }
    );
    return data.reports || [];
  },

  async actionAdminSocialReport(
    reportId: string,
    payload: {
      action: 'DISMISS' | 'HIDE_CONTENT' | 'DELETE_CONTENT' | 'WARN_USER' | 'SUSPEND_USER';
      adminNotes?: string;
      suspendDays?: number;
    }
  ): Promise<{ ok: boolean; status: string; actionTaken: string }> {
    const { data } = await adminApi.post<{ ok: boolean; status: string; actionTaken: string }>(
      `/admin/social/reports/${encodeURIComponent(reportId)}/action`,
      payload
    );
    return data;
  },

  async listAdminSocialPosts(status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL' = 'ALL'): Promise<SocialPostData[]> {
    const { data } = await adminApi.get<{ posts: SocialPostData[] }>('/admin/social/posts', {
      params: { status },
    });
    return data.posts || [];
  },

  async deleteAdminSocialPost(postId: string): Promise<void> {
    await adminApi.delete(`/admin/social/posts/${encodeURIComponent(postId)}`);
  },

  async listAdminSocialHuddles(): Promise<AdminHuddleItem[]> {
    const { data } = await adminApi.get<{ huddles: AdminHuddleItem[] }>('/admin/social/huddles');
    return data.huddles || [];
  },

  async deleteAdminSocialHuddle(huddleId: string): Promise<void> {
    await adminApi.delete(`/admin/social/huddles/${encodeURIComponent(huddleId)}`);
  },

  async reviewAdminSocialPost(
    postId: string,
    payload: { action: 'APPROVE' | 'REJECT'; rejectionReason?: string }
  ): Promise<{ ok: boolean; approvalStatus: 'APPROVED' | 'REJECTED'; post: SocialPostData }> {
    const { data } = await adminApi.post<{
      ok: boolean;
      approvalStatus: 'APPROVED' | 'REJECTED';
      post: SocialPostData;
    }>(`/admin/social/posts/${encodeURIComponent(postId)}/review`, payload);
    return data;
  },
};

export interface DirectConversationItem {
  id: string;
  status: 'ACTIVE' | 'REQUEST';
  requestedByUserId: string | null;
  isIncomingRequest: boolean;
  peer: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
    favoriteSport: string;
    city: string;
    isOnline: boolean;
    lastSeenAt?: string | null;
  } | null;
  lastMessageText: string;
  lastMessageType: 'text' | 'image' | 'video';
  lastMessageSenderId: string | null;
  lastMessageAt: string;
  unreadCount: number;
  isMuted?: boolean;
  mutedUntil?: string | null;
  isPinned?: boolean;
  isArchived?: boolean;
  isMarkedUnread?: boolean;
}

export interface DirectMessageItem {
  id: string;
  conversationId: string;
  senderUserId: string;
  recipientUserId: string;
  messageType: 'text' | 'image' | 'video';
  text: string;
  mediaUrl: string;
  thumbnailUrl: string;
  durationSeconds?: number | null;
  replyTo?: {
    id: string;
    senderUserId: string;
    senderName: string;
    messageType: 'text' | 'image' | 'video';
    text: string;
  } | null;
  reactions?: Array<{ userId: string; emoji: string }>;
  deliveredAt: string | null;
  seenAt: string | null;
  createdAt: string;
}

export interface PublicUserProfile {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  bio: string;
  city: string;
  favoriteSport: string;
  isPrivateProfile: boolean;
  chatPrivacy: 'everyone' | 'followers' | 'mutuals';
  followersCount: number;
  followingCount: number;
  postsCount: number;
  isSelf: boolean;
  followStatus: 'NONE' | 'PENDING' | 'ACCEPTED';
  followsMe: boolean;
  isMutual: boolean;
  isBlockedByMe: boolean;
  hasBlockedMe: boolean;
  isMutedByMe: boolean;
  canViewContent: boolean;
  linkedPlayerProfile?: {
    id?: string;
    uniquePlayerId?: string | null;
    fullName: string;
    avatarUrl: string;
    city?: string;
    sportType?: string;
  } | null;
  teams: Array<{
    id: string;
    name: string;
    shortName: string;
    logoUrl: string;
    sportType: string;
    city: string;
  }>;
}

export interface FollowUserItem {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  bio?: string;
  favoriteSport?: string;
  city?: string;
  followStatus?: 'NONE' | 'PENDING' | 'ACCEPTED';
  isFollowedByMe?: boolean;
  followsMe?: boolean;
  isMutual?: boolean;
}

export interface FollowRequestItem {
  userId: string;
  name: string;
  username: string;
  avatarUrl: string;
  favoriteSport: string;
  city: string;
  requestedAt: string;
}

export interface CommunityDiscoverResult {
  query: string;
  users: Array<FollowUserItem & { followersCount: number }>;
  players: Array<{
    id: string;
    uniquePlayerId?: string | null;
    name: string;
    avatarUrl: string;
    city: string;
    sports: string[];
    isVerified: boolean;
  }>;
  teams: Array<{
    id: string;
    name: string;
    shortName: string;
    logoUrl: string;
    sportType: string;
    city: string;
  }>;
  academies: Array<{
    id: string;
    name: string;
    logoUrl: string;
    city: string;
    state: string;
    admissionOpen: boolean;
  }>;
  tournaments: Array<{
    id: string;
    name: string;
    sportType: string;
    location: string;
    status: string;
    logoUrl: string;
  }>;
  posts: Array<{
    id: string;
    caption: string;
    category: string;
    sportType: string;
    mediaItems: SocialMediaItem[];
    likesCount: number;
    commentsCount: number;
    author: { id: string; name: string; username: string; avatarUrl: string } | null;
    createdAt: string;
  }>;
}

export interface HuddleItem {
  id: string;
  authorUserId: string;
  mediaType: 'image' | 'video' | 'text';
  mediaUrl: string;
  thumbnailUrl: string;
  durationSeconds?: number | null;
  caption: string;
  textCard?: { text: string; bgStyle: string } | null;
  sportType: string;
  privacy: 'public' | 'followers' | 'team_only';
  teamId?: string | null;
  linkedTournamentId?: string | null;
  linkedAcademyId?: string | null;
  viewsCount: number;
  viewedByMe?: boolean;
  createdAt: string;
  expiresAt: string;
}

export interface HuddleGroup {
  author: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  };
  isOwn: boolean;
  isFollowedByMe?: boolean;
  hasUnseen: boolean;
  latestAt: string;
  items: HuddleItem[];
}

export interface HuddleViewer {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  viewedAt: string;
}

export function readClientVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const dur = video.duration;
      URL.revokeObjectURL(url);
      if (!Number.isFinite(dur) || dur <= 0) {
        resolve(0);
      } else {
        resolve(dur);
      }
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read video duration. Please use a valid MP4, WEBM, or MOV clip.'));
    };
    video.src = url;
  });
}

export interface MyTeamItem {
  id: string;
  name: string;
  shortName: string;
  logoUrl: string;
  sportType: string;
  city: string;
  captainName: string;
  tournamentName: string;
  myRoleInTeam: TeamRoleInTeam;
  joinedVia: string;
  joinedAt: string;
  memberCount: number;
  playerCount: number;
  maxSquadSize?: number;
  slotsAvailable?: number;
  isFull?: boolean;
  squadLimits?: TeamSquadLimits;
  membersPreview: Array<{
    userId: string;
    name: string;
    username: string;
    avatarUrl: string;
    roleInTeam: string;
  }>;
}

export interface PendingTeamInviteItem {
  membershipId: string;
  teamId: string;
  teamName: string;
  teamLogoUrl: string;
  sportType: string;
  city: string;
  roleInTeam: string;
  token: string;
  inviteId: string;
  invitedBy: { id: string; name: string; username: string } | null;
  createdAt: string;
}

export interface PendingTeamRequestItem {
  membershipId: string;
  teamId: string;
  teamName: string;
  teamLogoUrl: string;
  sportType: string;
  city: string;
  requestedAt: string;
}

export interface TeamMembershipRow {
  id: string;
  teamId: string;
  userId: string;
  name: string;
  username: string;
  avatarUrl: string;
  city: string;
  favoriteSport: string;
  uniquePlayerId: string | null;
  isVerifiedPlayer: boolean;
  roleInTeam: TeamRoleInTeam;
  status: string;
  joinedVia: string;
  requestMessage?: string;
  playerId: string | null;
  joinedAt: string;
  isCreator: boolean;
}

export interface TeamActiveInviteItem {
  id: string;
  teamId?: string;
  inviteType: 'DIRECT_USER' | 'LINK_OR_QR';
  token: string;
  inviteUrl: string;
  requiresCaptainApproval?: boolean;
  maxUses?: number | null;
  usesCount?: number;
  expiresAt: string | null;
  targetUser?: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  } | null;
  targetUniquePlayerId?: string;
  createdAt?: string;
}

export interface TeamRosterManagementPayload {
  isCaptainOrManager: boolean;
  squadLimits?: TeamSquadLimits;
  myMembership: {
    id: string;
    status: string;
    roleInTeam: string;
    isCreator: boolean;
  } | null;
  members: TeamMembershipRow[];
  pendingRequests: TeamMembershipRow[];
  invitedMembers: TeamMembershipRow[];
  activeInvites: TeamActiveInviteItem[];
}

export interface TeamInviteCandidateItem {
  userId: string;
  name: string;
  username: string;
  avatarUrl: string;
  favoriteSport: string;
  city: string;
  uniquePlayerId: string | null;
  isVerifiedPlayer: boolean;
  membershipStatus: string;
}

export interface TeamInvitePreviewPayload {
  isValid: boolean;
  invalidReason: string;
  isWrongUser: boolean;
  invite: {
    id: string;
    inviteType: 'DIRECT_USER' | 'LINK_OR_QR';
    requiresCaptainApproval: boolean;
    status: string;
    expiresAt: string | null;
    maxUses: number | null;
    usesCount: number;
  };
  invitedBy: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  } | null;
  team: {
    id: string;
    name: string;
    shortName: string;
    logoUrl: string;
    sportType: string;
    city: string;
    captainName: string;
    bio: string;
    tournamentName: string;
  };
  members: Array<{
    userId: string;
    name: string;
    username: string;
    avatarUrl: string;
    roleInTeam: string;
    uniquePlayerId: string | null;
    isVerifiedPlayer: boolean;
  }>;
  viewerMembership: {
    status: string;
    roleInTeam: string;
  } | null;
}

export interface ContentReportItem {
  id: string;
  targetType: 'post' | 'comment' | 'huddle' | 'user' | 'direct_message' | 'team_invite';
  targetId: string;
  reason: string;
  details: string;
  contextSnapshot: Record<string, any>;
  status: 'OPEN' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED';
  actionTaken: string;
  adminNotes: string;
  createdAt: string;
  reviewedAt: string | null;
  reporter: { id: string; name: string; username: string } | null;
  reportedUser: {
    id: string;
    name: string;
    username: string;
    warningCount: number;
    suspendedUntil: string | null;
  } | null;
}

export interface AdminHuddleItem {
  id: string;
  authorUserId: string;
  author: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
  } | null;
  mediaType: 'image' | 'video' | 'text';
  mediaUrl: string;
  thumbnailUrl: string;
  caption: string;
  textCard?: { text: string; bgStyle: string } | null;
  sportType: string;
  privacy: 'public' | 'followers' | 'team_only';
  viewsCount: number;
  isHidden: boolean;
  expiresAt: string;
  createdAt: string;
}




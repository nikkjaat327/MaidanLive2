import { customerApi } from '../api/client';

export type DirectMessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'shared_huddle'
  | 'huddle_mention'
  | 'post_mention'
  | 'story_reshare'
  | 'post_share'
  | 'shared_post'
  | 'shared_reel'
  | 'shared_match'
  | 'shared_tournament'
  | 'shared_academy'
  | 'shared_player'
  | 'group_invite'
  | 'team_alarm'
  | 'system';

export interface GroupChatSettings {
  editInfoPermission: 'all' | 'admins';
  sendMessagePermission: 'all' | 'admins';
  addMemberPermission: 'all' | 'admins';
  requireAdminApproval: boolean;
}

export interface GroupMemberItem {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  favoriteSport?: string;
  city?: string;
  isOnline?: boolean;
  lastSeenAt?: string | null;
  role: 'ADMIN' | 'MEMBER';
  isCreator: boolean;
}

export interface DirectMessageUserMini {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
}

export interface DirectMessageReactionItem {
  userId: string;
  emoji: string;
  user?: DirectMessageUserMini | null;
}

export interface DirectConversationItem {
  id: string;
  conversationType?: 'direct' | 'group';
  status: 'ACTIVE' | 'REQUEST';
  requestedByUserId: string | null;
  isIncomingRequest: boolean;
  isGroupInvitePending?: boolean;
  peer: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
    favoriteSport: string;
    city: string;
    isOnline: boolean;
    isVerifiedPlayer?: boolean;
    lastSeenAt?: string | null;
  } | null;
  group?: {
    name: string;
    description: string;
    avatarUrl: string;
    isVerified?: boolean;
    creatorUserId: string | null;
    adminIds: string[];
    memberCount: number;
    myRole: 'ADMIN' | 'MEMBER' | null;
    inviteToken?: string;
    settings?: GroupChatSettings;
    members?: GroupMemberItem[];
  } | null;
  lastMessageText: string;
  lastMessageType: DirectMessageType;
  lastMessageSenderId: string | null;
  lastMessageSenderName?: string | null;
  lastMessageSeen?: boolean;
  lastMessageAt: string;
  unreadCount: number;
  isMuted?: boolean;
  isPinned?: boolean;
  isArchived?: boolean;
  isMarkedUnread?: boolean;
}

export interface DirectMessageItem {
  id: string;
  conversationId: string;
  senderUserId: string;
  sender?: DirectMessageUserMini | null;
  recipientUserId: string | null;
  messageType: DirectMessageType;
  text: string;
  mediaUrl: string;
  thumbnailUrl: string;
  durationSeconds?: number | null;
  sharedPayload?: Record<string, unknown> | null;
  replyTo?: {
    id: string;
    senderUserId: string;
    senderName: string;
    messageType: DirectMessageType;
    text: string;
  } | null;
  reactions?: DirectMessageReactionItem[];
  deliveredAt: string | null;
  seenAt: string | null;
  createdAt: string;
}

export interface DiscoverUserItem {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  favoriteSport?: string;
  city?: string;
}

export type MessagesTab = 'all' | 'inbox' | 'groups' | 'requests' | 'archived';

export const messagesApi = {
  async getUnreadDmSummary(): Promise<{ unreadCount: number; unreadUsersCount: number }> {
    const { data } = await customerApi.get<{
      unreadCount?: number;
      unreadUsersCount?: number;
    }>('/messages/unread-count');
    return {
      unreadCount: Number(data?.unreadCount || 0),
      unreadUsersCount: Number(data?.unreadUsersCount || 0),
    };
  },

  async listConversations(
    tab: MessagesTab = 'all',
    q = ''
  ): Promise<{
    conversations: DirectConversationItem[];
    groupCount: number;
    requestCount: number;
    archivedCount: number;
    allUnreadCount: number;
    inboxUnreadCount: number;
    groupUnreadCount: number;
    requestUnreadCount: number;
    archivedUnreadCount: number;
  }> {
    const { data } = await customerApi.get<{
      conversations?: DirectConversationItem[];
      groupCount?: number;
      requestCount?: number;
      archivedCount?: number;
      allUnreadCount?: number;
      inboxUnreadCount?: number;
      groupUnreadCount?: number;
      requestUnreadCount?: number;
      archivedUnreadCount?: number;
    }>('/messages/conversations', { params: { tab, q: q || undefined } });
    return {
      conversations: Array.isArray(data?.conversations) ? data.conversations : [],
      groupCount: Number(data?.groupCount || 0),
      requestCount: Number(data?.requestCount || 0),
      archivedCount: Number(data?.archivedCount || 0),
      allUnreadCount: Number(data?.allUnreadCount || 0),
      inboxUnreadCount: Number(data?.inboxUnreadCount || 0),
      groupUnreadCount: Number(data?.groupUnreadCount || 0),
      requestUnreadCount: Number(data?.requestUnreadCount || 0),
      archivedUnreadCount: Number(data?.archivedUnreadCount || 0),
    };
  },

  async openDirectConversation(targetUserId: string): Promise<DirectConversationItem> {
    const { data } = await customerApi.post<{ conversation: DirectConversationItem }>(
      '/messages/conversations/direct',
      { targetUserId }
    );
    return data.conversation;
  },

  async getConversationMessages(conversationId: string): Promise<{
    conversation: DirectConversationItem;
    messages: DirectMessageItem[];
  }> {
    const { data } = await customerApi.get<{
      conversation: DirectConversationItem;
      messages?: DirectMessageItem[];
    }>(`/messages/conversations/${encodeURIComponent(conversationId)}/messages`);
    return {
      conversation: data.conversation,
      messages: Array.isArray(data?.messages) ? data.messages : [],
    };
  },

  async sendDirectMessage(
    conversationId: string,
    payload: {
      messageType: DirectMessageType;
      text?: string;
      mediaUrl?: string;
      replyToMessageId?: string | null;
      clientTempId?: string;
    }
  ): Promise<DirectMessageItem> {
    const { data } = await customerApi.post<{ message: DirectMessageItem }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
      payload
    );
    return data.message;
  },

  async markConversationSeen(conversationId: string): Promise<void> {
    await customerApi.post(
      `/messages/conversations/${encodeURIComponent(conversationId)}/seen`
    );
  },

  async acceptMessageRequest(conversationId: string): Promise<void> {
    await customerApi.post(
      `/messages/conversations/${encodeURIComponent(conversationId)}/accept-request`
    );
  },

  async declineMessageRequest(conversationId: string): Promise<void> {
    await customerApi.post(
      `/messages/conversations/${encodeURIComponent(conversationId)}/decline-request`
    );
  },

  async createGroupConversation(payload: {
    name: string;
    description?: string;
    inviteUserIds?: string[];
  }): Promise<DirectConversationItem> {
    const { data } = await customerApi.post<{ conversation: DirectConversationItem }>(
      '/messages/conversations/group',
      payload
    );
    return data.conversation;
  },

  async acceptGroupInvite(conversationId: string): Promise<DirectConversationItem> {
    const { data } = await customerApi.post<{ conversation: DirectConversationItem }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/accept-invite`
    );
    return data.conversation;
  },

  async declineGroupInvite(conversationId: string): Promise<void> {
    await customerApi.post(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/decline-invite`
    );
  },

  async leaveGroup(conversationId: string): Promise<void> {
    await customerApi.post(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/leave`
    );
  },

  async reactDirectMessage(
    conversationId: string,
    messageId: string,
    emoji: string
  ): Promise<{ reactions: DirectMessageReactionItem[] }> {
    const { data } = await customerApi.post<{ reactions?: DirectMessageReactionItem[] }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/react`,
      { emoji }
    );
    return { reactions: Array.isArray(data?.reactions) ? data.reactions : [] };
  },

  async deleteDirectMessage(
    conversationId: string,
    messageId: string,
    scope: 'everyone' | 'me' = 'everyone'
  ): Promise<void> {
    await customerApi.delete(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`,
      { params: { scope } }
    );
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
  ): Promise<void> {
    await customerApi.patch(
      `/messages/conversations/${encodeURIComponent(conversationId)}/preferences`,
      payload
    );
  },

  async updateGroupInfo(
    conversationId: string,
    payload: {
      name?: string;
      description?: string;
      avatarUrl?: string;
      settings?: Partial<GroupChatSettings>;
    }
  ): Promise<DirectConversationItem> {
    const { data } = await customerApi.patch<{ conversation: DirectConversationItem }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group`,
      payload
    );
    return data.conversation;
  },

  async inviteGroupMembers(
    conversationId: string,
    inviteUserIds: string[]
  ): Promise<void> {
    await customerApi.post(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/invites`,
      { inviteUserIds }
    );
  },

  async removeGroupMember(conversationId: string, userId: string): Promise<void> {
    await customerApi.delete(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/members/${encodeURIComponent(userId)}`
    );
  },

  async setGroupMemberRole(
    conversationId: string,
    userId: string,
    role: 'ADMIN' | 'MEMBER'
  ): Promise<void> {
    await customerApi.post(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/members/${encodeURIComponent(userId)}/role`,
      { role }
    );
  },

  async clearConversation(conversationId: string): Promise<void> {
    await customerApi.post(
      `/messages/conversations/${encodeURIComponent(conversationId)}/clear`
    );
  },

  async deleteConversation(conversationId: string): Promise<void> {
    await customerApi.delete(
      `/messages/conversations/${encodeURIComponent(conversationId)}`
    );
  },

  async pinMessage(conversationId: string, messageId: string): Promise<void> {
    await customerApi.post(
      `/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/pin`
    );
  },

  async resetGroupInviteLink(conversationId: string): Promise<string> {
    const { data } = await customerApi.post<{ inviteToken: string }>(
      `/messages/conversations/${encodeURIComponent(conversationId)}/group/invite-link/reset`
    );
    return String(data?.inviteToken || '');
  },

  async searchUsers(q: string): Promise<DiscoverUserItem[]> {
    const { data } = await customerApi.get<{ users?: DiscoverUserItem[] }>(
      '/community/discover',
      { params: { q, type: 'users' } }
    );
    return Array.isArray(data?.users) ? data.users : [];
  },
};

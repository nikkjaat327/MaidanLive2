import type { MatchDetailBundleResponse } from '../services/liveStream/liveStreamService.ts';
import type {
  DirectConversationItem,
  DirectMessageItem,
  FollowUserItem,
  HuddleGroup,
  PublicUserProfile,
  SocialCommentData,
  SocialPostData,
} from '../services/community/communityService.ts';
import { getSocketClient } from '../services/socket/socketClient.ts';
import type { LiveScoreData, LiveStreamData } from '../types/index.ts';
import { invalidateCachedImageUrl } from '../utils/imageCache.ts';
import { pickFresherScore } from '../utils/viewerCache.ts';
import { markNotificationDeleted } from '../utils/deletedNotifications.ts';
import { appQueryClient } from './queryClient.ts';
import { queryKeys } from './queryKeys.ts';

let socketSyncAttached = false;

export interface UserProfileUpdatePayload {
  userId?: string;
  name?: string;
  username?: string;
  avatarUrl?: string;
  previousAvatarUrl?: string;
  updatedAt?: string;
}

function patchPostAuthor(
  post: SocialPostData,
  uid: string,
  patch: { name?: string; username?: string; avatarUrl?: string }
): SocialPostData {
  if (String(post.authorUserId || post.author?.id || '') !== uid || !post.author) {
    return post;
  }
  return {
    ...post,
    author: {
      ...post.author,
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.username !== undefined ? { username: patch.username } : {}),
      ...(patch.avatarUrl !== undefined ? { avatarUrl: patch.avatarUrl } : {}),
    },
  };
}

function patchConversationParticipants(
  conv: DirectConversationItem,
  uid: string,
  patch: { name?: string; username?: string; avatarUrl?: string }
): DirectConversationItem {
  let changed = false;
  let nextPeer = conv.peer;
  if (conv.peer && String(conv.peer.id) === uid) {
    changed = true;
    nextPeer = {
      ...conv.peer,
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.username !== undefined ? { username: patch.username } : {}),
      ...(patch.avatarUrl !== undefined ? { avatarUrl: patch.avatarUrl } : {}),
    };
  }

  let nextGroup = conv.group;
  if (conv.group) {
    const patchUserEntry = <T extends { id: string; name: string; username: string; avatarUrl: string }>(
      entry: T
    ): T =>
      String(entry.id) === uid
        ? {
            ...entry,
            ...(patch.name !== undefined ? { name: patch.name } : {}),
            ...(patch.username !== undefined ? { username: patch.username } : {}),
            ...(patch.avatarUrl !== undefined ? { avatarUrl: patch.avatarUrl } : {}),
          }
        : entry;

    const hasMember = conv.group.members?.some((m) => String(m.id) === uid);
    const hasInvite = conv.group.invitedUsers?.some((m) => String(m.id) === uid);
    const hasJoinReq = conv.group.joinRequests?.some((m) => String(m.id) === uid);
    const hasInvitedBy = conv.group.invitedBy && String(conv.group.invitedBy.id) === uid;

    if (hasMember || hasInvite || hasJoinReq || hasInvitedBy) {
      changed = true;
      nextGroup = {
        ...conv.group,
        ...(conv.group.members ? { members: conv.group.members.map(patchUserEntry) } : {}),
        ...(conv.group.invitedUsers ? { invitedUsers: conv.group.invitedUsers.map(patchUserEntry) } : {}),
        ...(conv.group.joinRequests ? { joinRequests: conv.group.joinRequests.map(patchUserEntry) } : {}),
        ...(conv.group.invitedBy ? { invitedBy: patchUserEntry(conv.group.invitedBy) } : {}),
      };
    }
  }

  return changed ? { ...conv, peer: nextPeer, group: nextGroup } : conv;
}

export function syncUserAvatarInQueryCaches(payload: UserProfileUpdatePayload): void {
  const uid = String(payload?.userId || '').trim();
  if (!uid) return;

  if (payload.previousAvatarUrl && payload.previousAvatarUrl !== payload.avatarUrl) {
    invalidateCachedImageUrl(payload.previousAvatarUrl);
  }
  if (payload.avatarUrl) {
    invalidateCachedImageUrl(payload.avatarUrl);
  }

  const patch = {
    ...(typeof payload.name === 'string' && payload.name.trim() ? { name: payload.name.trim() } : {}),
    ...(typeof payload.username === 'string' && payload.username.trim()
      ? { username: payload.username.trim() }
      : {}),
    ...(typeof payload.avatarUrl === 'string' ? { avatarUrl: payload.avatarUrl } : {}),
  };

  // 1. Posts feeds (supports both useInfiniteQuery pages and single-page objects)
  appQueryClient.setQueriesData<any>({ queryKey: ['community', 'posts'] }, (old: any) => {
    if (!old) return old;
    if (Array.isArray(old.pages)) {
      return {
        ...old,
        pages: old.pages.map((page: any) =>
          page && Array.isArray(page.posts)
            ? { ...page, posts: page.posts.map((p: SocialPostData) => patchPostAuthor(p, uid, patch)) }
            : page
        ),
      };
    }
    if (Array.isArray(old.posts)) {
      return {
        ...old,
        posts: old.posts.map((p: SocialPostData) => patchPostAuthor(p, uid, patch)),
      };
    }
    if (Array.isArray(old)) {
      return old.map((p: SocialPostData) => patchPostAuthor(p, uid, patch));
    }
    return old;
  });

  // 2. Single post detail
  appQueryClient.setQueriesData<SocialPostData>({ queryKey: ['community', 'post'] }, (old) => {
    if (!old) return old;
    return patchPostAuthor(old, uid, patch);
  });

  // 3. Post comments
  appQueryClient.setQueriesData<SocialCommentData[] | { comments: SocialCommentData[] }>(
    { queryKey: ['community', 'comments'] },
    (old) => {
      if (!old) return old;
      const mapComment = (c: SocialCommentData): SocialCommentData =>
        String(c.userId || c.author?.id || '') === uid && c.author
          ? { ...c, author: { ...c.author, ...patch } }
          : c;
      if (Array.isArray(old)) return old.map(mapComment);
      if (Array.isArray(old.comments)) return { ...old, comments: old.comments.map(mapComment) };
      return old;
    }
  );

  // 4. Huddles strip
  appQueryClient.setQueriesData<{ groups: HuddleGroup[]; totalHuddles: number }>(
    { queryKey: ['community', 'huddles'] },
    (old) => {
      if (!old || !Array.isArray(old.groups)) return old;
      return {
        ...old,
        groups: old.groups.map((grp) =>
          grp.author && String(grp.author.id) === uid
            ? { ...grp, author: { ...grp.author, ...patch } }
            : grp
        ),
      };
    }
  );

  // 5. Public user profiles & followers/following lists
  appQueryClient.setQueriesData<PublicUserProfile | FollowUserItem[]>(
    { queryKey: ['userProfile'] },
    (old) => {
      if (!old) return old;
      if (Array.isArray(old)) {
        return old.map((u) => (String(u.id) === uid ? { ...u, ...patch } : u));
      }
      if (typeof old === 'object' && 'id' in old && String(old.id) === uid) {
        return { ...old, ...patch };
      }
      return old;
    }
  );

  // 6. Direct/Group conversation list
  appQueryClient.setQueriesData<{ conversations: DirectConversationItem[] }>(
    { queryKey: ['chat', 'conversations'] },
    (old) => {
      if (!old || !Array.isArray(old.conversations)) return old;
      return {
        ...old,
        conversations: old.conversations.map((c) => patchConversationParticipants(c, uid, patch)),
      };
    }
  );

  // 7. Active conversation message threads
  appQueryClient.setQueriesData<{
    conversation: DirectConversationItem;
    messages: DirectMessageItem[];
  }>({ queryKey: ['chat', 'messages'] }, (old) => {
    if (!old) return old;
    return {
      conversation: old.conversation
        ? patchConversationParticipants(old.conversation, uid, patch)
        : old.conversation,
      messages: Array.isArray(old.messages)
        ? old.messages.map((m) =>
            m.sender && String(m.senderUserId || m.sender.id) === uid
              ? { ...m, sender: { ...m.sender, ...patch } }
              : m
          )
        : old.messages,
    };
  });
}

function extractStreamId(payload: any): string {
  if (!payload || typeof payload !== 'object') return '';
  return String(payload.streamId || payload.id || payload._id || payload.stream?.id || payload.stream?._id || '');
}

function patchStreamObject(
  current: LiveStreamData,
  incoming: Partial<LiveStreamData>,
  forceEnded = false
): LiveStreamData {
  const mergedScore = incoming.score
    ? pickFresherScore(current.score || null, incoming.score) || incoming.score
    : forceEnded && current.score && current.score.matchStatus === 'Live'
      ? { ...current.score, matchStatus: 'Completed' }
      : current.score;

  return {
    ...current,
    ...incoming,
    ...(forceEnded
      ? {
          status: 'ENDED' as const,
          broadcastPublished: false,
          broadcastPhase: 'BROADCAST_ENDED' as const,
        }
      : {}),
    ...(mergedScore ? { score: mergedScore } : {}),
  };
}

function patchStreamLists(
  eventType: 'started' | 'updated' | 'ended' | 'deleted',
  payload: any
) {
  const targetId = extractStreamId(payload);
  if (!targetId) return;

  const incomingStream: Partial<LiveStreamData> =
    payload?.stream && typeof payload.stream === 'object' ? payload.stream : payload;

  let shouldInvalidateLists = false;
  appQueryClient.setQueriesData<LiveStreamData[]>(
    { queryKey: ['matches', 'list'] },
    (old) => {
      if (!Array.isArray(old)) return old;
      if (eventType === 'deleted') {
        return old.filter((s) => String(s.id || s._id) !== targetId);
      }
      const forceEnded = eventType === 'ended';
      const exists = old.some((s) => String(s.id || s._id) === targetId);
      if (!exists) {
        if (eventType === 'started' && incomingStream.broadcastPublished !== false) {
          shouldInvalidateLists = true;
        }
        return old;
      }
      return old.map((s) =>
        String(s.id || s._id) === targetId ? patchStreamObject(s, incomingStream, forceEnded) : s
      );
    }
  );
  if (shouldInvalidateLists) {
    void appQueryClient.invalidateQueries({ queryKey: ['matches', 'list'] });
  }

  if (eventType === 'deleted') {
    appQueryClient.removeQueries({ queryKey: ['matches', 'detail', targetId] });
  } else {
    const forceEnded = eventType === 'ended';
    appQueryClient.setQueriesData<MatchDetailBundleResponse>(
      { queryKey: ['matches', 'detail', targetId] },
      (old) => {
        if (!old || !old.stream) return old;
        const nextStream = patchStreamObject(old.stream, incomingStream, forceEnded);
        const nextScore = incomingStream.score
          ? pickFresherScore(old.score || null, incomingStream.score) || incomingStream.score
          : forceEnded && old.score && old.score.matchStatus === 'Live'
            ? { ...old.score, matchStatus: 'Completed' }
            : old.score;
        return {
          ...old,
          stream: nextStream,
          score: nextScore,
        };
      }
    );
  }
}

function patchScoreInQueries(payload: any, allowOlder = false) {
  if (!payload || typeof payload !== 'object') return;
  const incomingScore: LiveScoreData | null =
    payload.score && typeof payload.score === 'object'
      ? (payload.score as LiveScoreData)
      : typeof payload.liveStreamId === 'string' || typeof payload.sportType === 'string'
        ? (payload as LiveScoreData)
        : null;
  const targetId = String(
    payload.streamId || incomingScore?.liveStreamId || payload.id || ''
  );
  if (!targetId || !incomingScore) return;

  appQueryClient.setQueriesData<LiveStreamData[]>(
    { queryKey: ['matches', 'list'] },
    (old) => {
      if (!Array.isArray(old)) return old;
      let changed = false;
      const next = old.map((s) => {
        if (String(s.id || s._id) !== targetId) return s;
        changed = true;
        return {
          ...s,
          score: pickFresherScore(s.score || null, incomingScore, { allowOlder }) || incomingScore,
        };
      });
      return changed ? next : old;
    }
  );

  appQueryClient.setQueriesData<MatchDetailBundleResponse>(
    { queryKey: ['matches', 'detail', targetId] },
    (old) => {
      if (!old) return old;
      const fresher = pickFresherScore(old.score || null, incomingScore, { allowOlder }) || incomingScore;
      return {
        ...old,
        score: fresher,
        stream: old.stream ? { ...old.stream, score: fresher } : old.stream,
      };
    }
  );
}

export function attachSocketQueryCacheSync(): () => void {
  if (typeof window === 'undefined' || socketSyncAttached) {
    return () => {};
  }
  socketSyncAttached = true;

  const socket = getSocketClient();

  const onLiveStarted = (payload: any) => {
    patchStreamLists('started', payload);
    void appQueryClient.invalidateQueries({ queryKey: queryKeys.adminRoot, exact: false });
  };

  const onLiveUpdated = (payload: any) => {
    patchStreamLists('updated', payload);
    if (payload?.replayPublished !== undefined) {
      void appQueryClient.invalidateQueries({ queryKey: ['matches', 'replays'] });
    }
  };

  const onLiveEnded = (payload: any) => {
    patchStreamLists('ended', payload);
    void appQueryClient.invalidateQueries({ queryKey: ['matches', 'replays'] });
    void appQueryClient.invalidateQueries({ queryKey: queryKeys.adminRoot });
  };

  const onLiveDeleted = (payload: any) => {
    patchStreamLists('deleted', payload);
    void appQueryClient.invalidateQueries({ queryKey: ['matches', 'replays'] });
    void appQueryClient.invalidateQueries({ queryKey: queryKeys.adminRoot });
  };

  const onScoreFresh = (payload: any) => patchScoreInQueries(payload, false);
  const onScoreUndoOrReset = (payload: any) => patchScoreInQueries(payload, true);

  const onTournamentUpdated = () => {
    void appQueryClient.invalidateQueries({ queryKey: queryKeys.tournamentsRoot });
    void appQueryClient.invalidateQueries({ queryKey: queryKeys.leaderboards() });
  };

  const onNotificationNew = () => {
    void appQueryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const onNotificationDeleted = (payload?: { id?: string; unreadCount?: number }) => {
    const deletedId = payload?.id ? String(payload.id) : '';
    if (!deletedId) {
      void appQueryClient.invalidateQueries({ queryKey: ['notifications'] });
      return;
    }
    markNotificationDeleted(deletedId);
    void appQueryClient.cancelQueries({ queryKey: ['notifications'] });
    appQueryClient.setQueriesData<{
      notifications?: Array<{ id?: string; _id?: string; isRead?: boolean }>;
      unreadCount?: number;
    }>({ queryKey: ['notifications'] }, (prev) => {
      if (!prev) return prev;
      const prevList = prev.notifications || [];
      const target = prevList.find((n) => String(n.id || n._id || '') === deletedId);
      const nextList = prevList.filter((n) => String(n.id || n._id || '') !== deletedId);
      const nextUnread =
        typeof payload?.unreadCount === 'number'
          ? Math.max(0, payload.unreadCount)
          : target && !target.isRead && typeof prev.unreadCount === 'number'
            ? Math.max(0, prev.unreadCount - 1)
            : prev.unreadCount;
      return { ...prev, notifications: nextList, unreadCount: nextUnread };
    });
  };

  const onDmActivity = (payload?: { conversationId?: string }) => {
    void appQueryClient.invalidateQueries({ queryKey: ['chat', 'unreadCount'] });
    void appQueryClient.invalidateQueries({ queryKey: ['chat', 'conversations'] });
    if (payload?.conversationId) {
      void appQueryClient.invalidateQueries({
        queryKey: ['chat', 'messages', String(payload.conversationId)],
      });
    }
  };

  const onCommunityPostChanged = (payload?: { postId?: string; post?: { id?: string } }) => {
    void appQueryClient.invalidateQueries({ queryKey: ['community', 'posts'] });
    const pid = payload?.postId || payload?.post?.id;
    if (pid) {
      void appQueryClient.invalidateQueries({ queryKey: ['community', 'post', String(pid)] });
    }
  };

  const onHuddleNew = () => {
    void appQueryClient.invalidateQueries({ queryKey: ['community', 'huddles'] });
  };

  const onSkillReelChanged = () => {
    void appQueryClient.invalidateQueries({ queryKey: queryKeys.reelsRoot });
  };

  const onUserProfileUpdated = (payload?: UserProfileUpdatePayload) => {
    if (!payload?.userId) return;
    syncUserAvatarInQueryCaches(payload);
  };

  socket.on('live:started', onLiveStarted);
  socket.on('live:updated', onLiveUpdated);
  socket.on('stream:created', onLiveStarted);
  socket.on('stream:updated', onLiveUpdated);
  socket.on('streaming_provider_changed', onLiveUpdated);
  socket.on('live:ended', onLiveEnded);
  socket.on('live:deleted', onLiveDeleted);

  socket.on('score:updated', onScoreFresh);
  socket.on('score:event:created', onScoreFresh);
  socket.on('kabaddi:state', onScoreFresh);
  socket.on('live:score_updated', onScoreFresh);
  socket.on('match:result:declared', onScoreFresh);
  socket.on('match:result:updated', onScoreFresh);
  socket.on('score:undo', onScoreUndoOrReset);
  socket.on('score:reset', onScoreUndoOrReset);

  socket.on('tournament:updated', onTournamentUpdated);
  socket.on('notification:new', onNotificationNew);
  socket.on('notification:deleted', onNotificationDeleted);

  const onDmUnreadUpdate = () => {
    void appQueryClient.invalidateQueries({ queryKey: ['chat', 'unreadCount'] });
  };

  socket.on('dm:message', onDmActivity);
  socket.on('dm:seen', onDmActivity);
  socket.on('dm:group-invite', onDmActivity);
  socket.on('dm:group-removed', onDmActivity);
  socket.on('dm:unread-update', onDmUnreadUpdate);

  socket.on('community:post:approved', onCommunityPostChanged);
  socket.on('community:post:deleted', onCommunityPostChanged);
  socket.on('community:huddle:new', onHuddleNew);
  socket.on('community:reel:created', onSkillReelChanged);
  socket.on('community:reel:deleted', onSkillReelChanged);
  socket.on('user:profile-updated', onUserProfileUpdated);

  return () => {
    socketSyncAttached = false;
    socket.off('live:started', onLiveStarted);
    socket.off('live:updated', onLiveUpdated);
    socket.off('stream:created', onLiveStarted);
    socket.off('stream:updated', onLiveUpdated);
    socket.off('streaming_provider_changed', onLiveUpdated);
    socket.off('live:ended', onLiveEnded);
    socket.off('live:deleted', onLiveDeleted);
    socket.off('score:updated', onScoreFresh);
    socket.off('score:event:created', onScoreFresh);
    socket.off('kabaddi:state', onScoreFresh);
    socket.off('live:score_updated', onScoreFresh);
    socket.off('match:result:declared', onScoreFresh);
    socket.off('match:result:updated', onScoreFresh);
    socket.off('score:undo', onScoreUndoOrReset);
    socket.off('score:reset', onScoreUndoOrReset);
    socket.off('tournament:updated', onTournamentUpdated);
    socket.off('notification:new', onNotificationNew);
    socket.off('notification:deleted', onNotificationDeleted);
    socket.off('dm:message', onDmActivity);
    socket.off('dm:seen', onDmActivity);
    socket.off('dm:group-invite', onDmActivity);
    socket.off('dm:group-removed', onDmActivity);
    socket.off('dm:unread-update', onDmUnreadUpdate);
    socket.off('community:post:approved', onCommunityPostChanged);
    socket.off('community:post:deleted', onCommunityPostChanged);
    socket.off('community:huddle:new', onHuddleNew);
    socket.off('community:reel:created', onSkillReelChanged);
    socket.off('community:reel:deleted', onSkillReelChanged);
    socket.off('user:profile-updated', onUserProfileUpdated);
  };
}

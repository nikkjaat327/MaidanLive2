import mongoose from 'mongoose';
import { DirectConversation, DirectMessage } from '../models/DirectChat.ts';
import { Huddle } from '../models/Huddle.ts';
import { SocialPost } from '../models/SocialPost.ts';
import { Team } from '../models/Team.ts';
import { TeamMembership } from '../models/TeamSocial.ts';
import { User } from '../models/User.ts';
import { UserFollow } from '../models/UserFollow.ts';
import {
  emitCommunityEvent,
  emitDirectChatEvent,
  isUserInDmConversation,
} from '../socket/index.ts';
import { deriveServerVideoThumbnailUrl } from '../services/communityMediaStorage.ts';
import { notifyUser } from './notifications.ts';
import { sendWebPushToUser } from './webPush.ts';

export type DmCardContentStatus =
  | 'available'
  | 'expired'
  | 'deleted'
  | 'mention_removed'
  | 'restricted';

function makeDmParticipantKey(idA: string, idB: string): string {
  return [idA, idB].sort().join('__');
}

function isBlockedEitherWay(
  userA: { blockedUserIds?: any[] } | null | undefined,
  idA: string,
  userB: { blockedUserIds?: any[] } | null | undefined,
  idB: string
): boolean {
  const aBlocksB = Array.isArray(userA?.blockedUserIds)
    ? userA!.blockedUserIds.some((id: any) => String(id) === idB)
    : false;
  const bBlocksA = Array.isArray(userB?.blockedUserIds)
    ? userB!.blockedUserIds.some((id: any) => String(id) === idA)
    : false;
  return aBlocksB || bBlocksA;
}

export function extractMentionHandles(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/@([a-zA-Z0-9._]{2,30})/g) || [];
  return Array.from(
    new Set(matches.map((m) => m.slice(1).toLowerCase()))
  ).slice(0, 20);
}

export function mapPostCategoryToMentionType(
  category?: string
): 'POST_MENTION' | 'TEAM_UPDATE_MENTION' | 'TOURNAMENT_UPDATE_MENTION' {
  const upper = String(category || '').toUpperCase();
  if (upper === 'TEAM_UPDATE') return 'TEAM_UPDATE_MENTION';
  if (upper === 'TOURNAMENT_ANNOUNCEMENT') return 'TOURNAMENT_UPDATE_MENTION';
  return 'POST_MENTION';
}

export function buildMentionCopy(
  authorHandle: string,
  type:
    | 'STORY_MENTION'
    | 'POST_MENTION'
    | 'MATCH_HIGHLIGHT_MENTION'
    | 'TEAM_UPDATE_MENTION'
    | 'TOURNAMENT_UPDATE_MENTION'
): { title: string; message: string } {
  const actor = authorHandle || 'Someone';
  switch (type) {
    case 'STORY_MENTION':
      return {
        title: `${actor} mentioned you`,
        message: `${actor} mentioned you in their story.`,
      };
    case 'TEAM_UPDATE_MENTION':
      return {
        title: `${actor} mentioned you`,
        message: `${actor} mentioned you in a team update.`,
      };
    case 'TOURNAMENT_UPDATE_MENTION':
      return {
        title: `${actor} mentioned you`,
        message: `${actor} mentioned you in a tournament update.`,
      };
    case 'MATCH_HIGHLIGHT_MENTION':
      return {
        title: `${actor} mentioned you`,
        message: `${actor} mentioned you in a match highlight.`,
      };
    case 'POST_MENTION':
    default:
      return {
        title: `${actor} mentioned you`,
        message: `${actor} mentioned you in a post.`,
      };
  }
}

export async function computeDmUnreadSummary(userId: string): Promise<{
  unreadCount: number;
  unreadUsersCount: number;
}> {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return { unreadCount: 0, unreadUsersCount: 0 };
  }
  const convs: any[] = await DirectConversation.find({
    participantIds: new mongoose.Types.ObjectId(userId),
  })
    .select('unreadByUser deletedForUser archivedByUser')
    .limit(500)
    .lean();
  let unreadCount = 0;
  let unreadUsersCount = 0;
  for (const c of convs) {
    if (c.deletedForUser?.[userId] || c.archivedByUser?.[userId]) continue;
    const count = Number(c.unreadByUser?.[userId] || 0);
    if (count > 0) {
      unreadCount += count;
      unreadUsersCount += 1;
    }
  }
  return { unreadCount, unreadUsersCount };
}

export async function resolveEligibleMentionUsers(params: {
  authorUserId: string;
  handles?: string[];
  explicitUserIds?: string[];
  limit?: number;
}): Promise<Array<{ _id: mongoose.Types.ObjectId; name: string; username: string; avatarUrl: string }>> {
  const { authorUserId, limit = 20 } = params;
  if (!mongoose.Types.ObjectId.isValid(authorUserId)) return [];

  const authorDoc: any = await User.findById(authorUserId)
    .select('blockedUserIds')
    .lean();

  const handles = Array.from(
    new Set((params.handles || []).map((h) => String(h || '').trim().toLowerCase()).filter(Boolean))
  ).slice(0, limit);
  const explicitIds = Array.from(
    new Set(
      (params.explicitUserIds || [])
        .map((id) => String(id || '').trim())
        .filter((id) => mongoose.Types.ObjectId.isValid(id) && id !== authorUserId)
    )
  ).slice(0, limit);

  const orClauses: any[] = [];
  if (handles.length > 0) {
    orClauses.push({ usernameNormalized: { $in: handles } });
  }
  if (explicitIds.length > 0) {
    orClauses.push({ _id: { $in: explicitIds.map((id) => new mongoose.Types.ObjectId(id)) } });
  }
  if (orClauses.length === 0) return [];

  const candidates: any[] = await User.find({
    $or: orClauses,
    isActive: true,
    _id: { $ne: new mongoose.Types.ObjectId(authorUserId) },
  })
    .select('_id name username avatarUrl blockedUserIds suspendedUntil')
    .limit(limit)
    .lean();

  const nowMs = Date.now();
  return candidates
    .filter((u) => {
      if (u.suspendedUntil && new Date(u.suspendedUntil).getTime() > nowMs) return false;
      if (isBlockedEitherWay(authorDoc, authorUserId, u, String(u._id))) return false;
      return true;
    })
    .map((u) => ({
      _id: u._id,
      name: String(u.name || 'Athlete'),
      username: String(u.username || ''),
      avatarUrl: String(u.avatarUrl || ''),
    }));
}

async function getOrCreateDirectConversation(authorId: string, targetUserId: string): Promise<any> {
  const participantKey = makeDmParticipantKey(authorId, targetUserId);
  let conv: any = await DirectConversation.findOne({ participantKey });
  if (conv) return conv;

  const [meFollows, targetFollows] = await Promise.all([
    UserFollow.findOne({
      followerUserId: authorId,
      followingUserId: targetUserId,
      status: 'ACCEPTED',
    }).lean(),
    UserFollow.findOne({
      followerUserId: targetUserId,
      followingUserId: authorId,
      status: 'ACCEPTED',
    }).lean(),
  ]);
  const isRequest = !meFollows && !targetFollows;
  const now = new Date();
  const nowIso = now.toISOString();

  conv = await DirectConversation.create({
    conversationType: 'direct',
    participantIds: [
      new mongoose.Types.ObjectId(authorId),
      new mongoose.Types.ObjectId(targetUserId),
    ],
    participantKey,
    status: isRequest ? 'REQUEST' : 'ACTIVE',
    requestedByUserId: isRequest ? new mongoose.Types.ObjectId(authorId) : null,
    lastMessageText: '',
    lastMessageType: 'text',
    lastMessageSenderId: new mongoose.Types.ObjectId(authorId),
    lastMessageAt: now,
    unreadByUser: { [authorId]: 0, [targetUserId]: 0 },
    lastReadAtByUser: { [authorId]: nowIso },
    mutedByUser: {},
    mutedUntilByUser: {},
    pinnedByUser: {},
    archivedByUser: {},
    markedUnreadByUser: {},
    clearedAtByUser: {},
    deletedForUser: {},
  });
  return conv;
}

export async function dispatchPostMentionDmAndNotify(params: {
  post: any;
  author: any;
  mentionedUsers: Array<{ _id: any; name?: string; username?: string; avatarUrl?: string }>;
  skipNotifyIds?: Set<string>;
}): Promise<void> {
  const { post, author, mentionedUsers, skipNotifyIds } = params;
  const authorId = String(author._id);
  const postId = String(post._id);
  const authorUsername = String(author.username || '').trim();
  const handleLabel = authorUsername ? `@${authorUsername}` : String(author.name || 'Someone');
  const notifType = mapPostCategoryToMentionType(post.category);
  const copy = buildMentionCopy(handleLabel, notifType);
  const firstMedia = Array.isArray(post.mediaItems) && post.mediaItems.length > 0 ? post.mediaItems[0] : null;
  const thumbUrl = firstMedia
    ? firstMedia.thumbnailUrl ||
      (firstMedia.type === 'video' ? deriveServerVideoThumbnailUrl(firstMedia.url) : firstMedia.url) ||
      ''
    : '';
  const isPrivateAuthor = Boolean(author.isPrivateProfile);
  const uniqueRecipients = Array.from(
    new Map(
      mentionedUsers
        .map((m) => [String(m._id), m] as const)
        .filter(([uid]) => uid && uid !== authorId && mongoose.Types.ObjectId.isValid(uid) && !skipNotifyIds?.has(uid))
    ).values()
  );
  if (uniqueRecipients.length === 0) return;

  for (const target of uniqueRecipients) {
    const targetUserId = String(target._id);
    try {
      // Check follow permission when author is private before sending thumbnail/card
      let canAccess = !isPrivateAuthor;
      if (isPrivateAuthor) {
        const follows = await UserFollow.findOne({
          followerUserId: targetUserId,
          followingUserId: authorId,
          status: 'ACCEPTED',
        })
          .select('_id')
          .lean();
        canAccess = Boolean(follows);
      }

      const idempotencyKey = `post-mention:${postId}:${targetUserId}`;
      const existing = await DirectMessage.findOne({ idempotencyKey }).select('_id').lean();
      const conv = await getOrCreateDirectConversation(authorId, targetUserId);
      const convIdStr = String(conv._id);

      if (!existing) {
        const now = new Date();
        const nowIso = now.toISOString();
        const perRecipientPayload = {
          kind: 'post_mention',
          postId,
          originalPostId: postId,
          originalCreatorId: authorId,
          authorUserId: authorId,
          authorName: author.name || 'Athlete',
          authorUsername,
          authorAvatarUrl: author.avatarUrl || '',
          mentionedUserId: targetUserId,
          mentionedUsername: String(target.username || '').trim(),
          mentionedName: String(target.name || '').trim(),
          category: post.category || 'SPORTS_POST',
          caption: canAccess ? String(post.caption || '').slice(0, 280) : '',
          mediaItems:
            canAccess && Array.isArray(post.mediaItems)
              ? post.mediaItems.slice(0, 4).map((m: any) => ({
                  type: m.type === 'video' ? 'video' : 'image',
                  url: m.url || '',
                  thumbnailUrl:
                    m.thumbnailUrl || (m.type === 'video' ? deriveServerVideoThumbnailUrl(m.url) : ''),
                }))
              : [],
          mediaCount: Array.isArray(post.mediaItems) ? post.mediaItems.length : 0,
          thumbnailUrl: canAccess ? thumbUrl : '',
          allowShareToStory: post.allowShareToStory !== false,
          contentStatus: canAccess ? 'available' : 'restricted',
          createdAt: post.createdAt || now,
        };

        let createdMsg: any = null;
        try {
          createdMsg = await DirectMessage.create({
            conversationId: conv._id,
            senderUserId: new mongoose.Types.ObjectId(authorId),
            recipientUserId: new mongoose.Types.ObjectId(targetUserId),
            messageType: 'post_mention',
            text: copy.message,
            sharedPayload: perRecipientPayload,
            reactions: [],
            deletedForUserIds: [],
            deliveredByUser: { [authorId]: nowIso },
            seenByUser: { [authorId]: nowIso },
            deliveredAt: now,
            idempotencyKey,
          });
        } catch (dupErr: any) {
          if (dupErr?.code === 11000) {
            createdMsg = null;
          } else {
            throw dupErr;
          }
        }

        if (createdMsg) {
          const nextUnread = {
            ...(conv.unreadByUser || {}),
            [authorId]: Number(conv.unreadByUser?.[authorId] || 0),
            [targetUserId]: Number(conv.unreadByUser?.[targetUserId] || 0) + 1,
          };
          const nextDeleted = { ...(conv.deletedForUser || {}) };
          delete nextDeleted[targetUserId];

          conv.lastMessageText = copy.message;
          conv.lastMessageType = 'post_mention';
          conv.lastMessageSenderId = new mongoose.Types.ObjectId(authorId);
          conv.lastMessageAt = now;
          conv.unreadByUser = nextUnread;
          conv.deletedForUser = nextDeleted;
          conv.markModified?.('unreadByUser');
          conv.markModified?.('deletedForUser');
          await conv.save();

          const serializedMsg = {
            id: String(createdMsg._id),
            conversationId: convIdStr,
            senderUserId: authorId,
            sender: {
              id: authorId,
              name: author.name || 'Athlete',
              username: authorUsername,
              avatarUrl: author.avatarUrl || '',
            },
            recipientUserId: targetUserId,
            messageType: 'post_mention',
            text: copy.message,
            mediaUrl: '',
            thumbnailUrl: '',
            durationSeconds: null,
            sharedPayload: perRecipientPayload,
            replyTo: null,
            reactions: [],
            deliveredByUser: createdMsg.deliveredByUser || {},
            seenByUser: createdMsg.seenByUser || {},
            deliveredAt: now,
            seenAt: null,
            createdAt: createdMsg.createdAt,
          };

          const targetInConv = isUserInDmConversation(targetUserId, convIdStr);
          emitDirectChatEvent(
            { userIds: [authorId, targetUserId], conversationId: convIdStr },
            'dm:message',
            {
              conversationId: convIdStr,
              message: serializedMsg,
              senderName: author.name || 'Athlete',
              conversationStatus: conv.status || 'ACTIVE',
              lastMessageText: copy.message,
              lastMessageType: 'post_mention',
              lastMessageAt: nowIso,
              unreadByUser: nextUnread,
              shouldNotifyPeer: !targetInConv,
            }
          );

          const summary = await computeDmUnreadSummary(targetUserId);
          emitDirectChatEvent({ userIds: [targetUserId] }, 'dm:unread-update', {
            userId: targetUserId,
            unreadCount: summary.unreadCount,
            unreadUsersCount: summary.unreadUsersCount,
          });

          if (!targetInConv && canAccess) {
            sendWebPushToUser(targetUserId, {
              title: copy.title,
              body: copy.message,
              url: `/updates/${postId}`,
            }).catch(() => {});
          }
        }
      }

      if (canAccess) {
        await notifyUser({
          userId: targetUserId,
          type: notifType,
          title: copy.title,
          message: copy.message,
          entityType: 'SocialPost',
          entityId: postId,
          link: `/updates/${postId}`,
          dedupeKey: `mention-post-${postId}-${targetUserId}`,
          respectPreference: true,
          metadata: {
            contentType: notifType,
            referenceId: postId,
            postId,
            conversationId: convIdStr,
            actorUserId: authorId,
            actorName: String(author.name || 'Athlete'),
            actorUsername: authorUsername,
            actorAvatarUrl: String(author.avatarUrl || ''),
            thumbnailUrl: thumbUrl,
          },
        });
      }
    } catch (err) {
      console.warn('[UnifiedMentions] Post mention dispatch failed:', err);
    }
  }
}

export async function dispatchMatchHighlightMentions(params: {
  highlight: any;
  stream: any;
  actor: any;
  mentionedUsers: Array<{ _id: any; name?: string; username?: string; avatarUrl?: string }>;
}): Promise<void> {
  const { highlight, stream, actor, mentionedUsers } = params;
  const actorId = String(actor._id);
  const highlightId = String(highlight._id);
  const streamId = String(stream._id);
  const actorHandle = actor.username ? `@${actor.username}` : String(actor.name || 'Someone');
  const copy = buildMentionCopy(actorHandle, 'MATCH_HIGHLIGHT_MENTION');
  const ts = Math.max(0, Math.floor(Number(highlight.videoTimestampSeconds || 0)));
  const link = `/live/${streamId}?t=${ts}&highlight=${highlightId}`;
  const thumb = String(stream.thumbnailUrl || stream.bannerUrl || '');

  for (const target of mentionedUsers) {
    const targetUserId = String(target._id);
    if (!targetUserId || targetUserId === actorId) continue;
    await notifyUser({
      userId: targetUserId,
      type: 'MATCH_HIGHLIGHT_MENTION',
      title: copy.title,
      message: `${copy.message} ${highlight.eventType ? `(${highlight.eventType})` : ''}`.trim(),
      entityType: 'MatchHighlight',
      entityId: highlightId,
      link,
      dedupeKey: `mention-highlight-${highlightId}-${targetUserId}`,
      respectPreference: true,
      metadata: {
        contentType: 'MATCH_HIGHLIGHT_MENTION',
        referenceId: highlightId,
        highlightId,
        streamId,
        videoTimestampSeconds: String(ts),
        actorUserId: actorId,
        actorName: String(actor.name || 'Athlete'),
        actorUsername: String(actor.username || ''),
        actorAvatarUrl: String(actor.avatarUrl || ''),
        thumbnailUrl: thumb,
      },
    });
  }
}

export async function notifyContentAvailabilityChanged(payload: {
  contentType: 'story' | 'post';
  contentId: string;
  status: DmCardContentStatus;
  removedMentionUserIds?: string[];
}): Promise<void> {
  emitCommunityEvent('content:availability_changed', {
    ...payload,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Live server-side availability check & private-media redaction for DM cards.
 * Never deletes DM history; downgrades expired, deleted, mention-removed, or blocked previews.
 */
export async function hydrateDmMessagesAvailability(
  messages: any[],
  viewerId: string
): Promise<any[]> {
  if (!Array.isArray(messages) || messages.length === 0) return messages;

  const huddleIds = new Set<string>();
  const postIds = new Set<string>();
  for (const m of messages) {
    const sp = m.sharedPayload || {};
    if (
      (m.messageType === 'huddle_mention' ||
        m.messageType === 'shared_huddle' ||
        m.messageType === 'story_reshare') &&
      typeof sp.huddleId === 'string' &&
      mongoose.Types.ObjectId.isValid(sp.huddleId)
    ) {
      huddleIds.add(sp.huddleId);
    }
    if (
      (m.messageType === 'post_mention' ||
        m.messageType === 'shared_post' ||
        m.messageType === 'post_share') &&
      typeof sp.postId === 'string' &&
      mongoose.Types.ObjectId.isValid(sp.postId)
    ) {
      postIds.add(sp.postId);
    }
  }

  if (huddleIds.size === 0 && postIds.size === 0) return messages;

  const [huddles, posts, viewerDoc] = await Promise.all([
    huddleIds.size > 0
      ? Huddle.find({ _id: { $in: Array.from(huddleIds) } })
          .select(
            'authorUserId mediaType mediaUrl thumbnailUrl privacy teamId allowedUserIds hiddenFromUserIds allowReshare mentionedUsers expiresAt cleanupStatus isHidden isDeleted'
          )
          .lean()
      : Promise.resolve([]),
    postIds.size > 0
      ? SocialPost.find({ _id: { $in: Array.from(postIds) } })
          .select(
            'authorUserId caption mediaItems taggedUserIds captionMentions mediaTags allowShareToStory approvalStatus isHidden isDeleted'
          )
          .lean()
      : Promise.resolve([]),
    User.findById(viewerId).select('blockedUserIds').lean(),
  ]);

  const huddleMap = new Map<string, any>();
  const authorIds = new Set<string>();
  const teamIds = new Set<string>();
  for (const h of huddles as any[]) {
    huddleMap.set(String(h._id), h);
    if (h.authorUserId) authorIds.add(String(h.authorUserId));
    if (h.teamId) teamIds.add(String(h.teamId));
  }
  const postMap = new Map<string, any>();
  for (const p of posts as any[]) {
    postMap.set(String(p._id), p);
    if (p.authorUserId) authorIds.add(String(p.authorUserId));
  }

  const authorIdList = Array.from(authorIds).filter((id) => mongoose.Types.ObjectId.isValid(id));
  const [authors, follows, teamOwns, teamMems] = await Promise.all([
    authorIdList.length > 0
      ? User.find({ _id: { $in: authorIdList } })
          .select('isActive isPrivateProfile blockedUserIds suspendedUntil storySettings')
          .lean()
      : Promise.resolve([]),
    authorIdList.length > 0
      ? UserFollow.find({
          followerUserId: viewerId,
          followingUserId: { $in: authorIdList },
          status: 'ACCEPTED',
        })
          .select('followingUserId')
          .lean()
      : Promise.resolve([]),
    teamIds.size > 0
      ? Team.find({ _id: { $in: Array.from(teamIds) }, createdBy: viewerId })
          .select('_id')
          .lean()
      : Promise.resolve([]),
    teamIds.size > 0
      ? TeamMembership.find({
          teamId: { $in: Array.from(teamIds) },
          userId: viewerId,
          status: 'APPROVED',
        })
          .select('teamId')
          .lean()
      : Promise.resolve([]),
  ]);

  const authorMap = new Map<string, any>((authors as any[]).map((a) => [String(a._id), a]));
  const followingSet = new Set<string>((follows as any[]).map((f) => String(f.followingUserId)));
  const memberTeamSet = new Set<string>([
    ...(teamOwns as any[]).map((t) => String(t._id)),
    ...(teamMems as any[]).map((m) => String(m.teamId)),
  ]);
  const nowMs = Date.now();

  return messages.map((m) => {
    const sp = m.sharedPayload;
    if (!sp || typeof sp !== 'object') return m;

    if (
      m.messageType === 'huddle_mention' ||
      m.messageType === 'shared_huddle' ||
      m.messageType === 'story_reshare'
    ) {
      const h = huddleMap.get(String(sp.huddleId || ''));
      let contentStatus: DmCardContentStatus = 'available';
      let canReshare = false;
      let unavailableReason = '';

      if (!h || h.isDeleted || h.isHidden || h.cleanupStatus !== 'active') {
        contentStatus = 'deleted';
        unavailableReason = 'This story is no longer available.';
      } else if (new Date(h.expiresAt).getTime() <= nowMs) {
        contentStatus = 'expired';
        unavailableReason = 'This story has expired.';
      } else {
        const aid = String(h.authorUserId);
        const author = authorMap.get(aid);
        if (
          !author ||
          !author.isActive ||
          (author.suspendedUntil && new Date(author.suspendedUntil).getTime() > nowMs)
        ) {
          contentStatus = 'deleted';
          unavailableReason = 'This story is no longer available.';
        } else if (aid !== viewerId) {
          if (isBlockedEitherWay(author, aid, viewerDoc as any, viewerId)) {
            contentStatus = 'restricted';
            unavailableReason = 'This story is unavailable.';
          } else {
            const hideList = [
              ...(Array.isArray(h.hiddenFromUserIds) ? h.hiddenFromUserIds : []),
              ...(Array.isArray(author.storySettings?.hideStoryFromUserIds)
                ? author.storySettings.hideStoryFromUserIds
                : []),
            ];
            const isHiddenFromMe = hideList.some((id: any) => String(id) === viewerId);
            const isMentioned = Array.isArray(h.mentionedUsers)
              ? h.mentionedUsers.some((mu: any) => mu.userId && String(mu.userId) === viewerId)
              : false;
            if (isHiddenFromMe) {
              contentStatus = 'restricted';
              unavailableReason = 'This story is unavailable.';
            } else if (!isMentioned) {
              if (h.privacy === 'team_only' && (!h.teamId || !memberTeamSet.has(String(h.teamId)))) {
                contentStatus = 'restricted';
                unavailableReason = 'Restricted to team members.';
              } else if (
                (h.privacy === 'followers' || author.isPrivateProfile) &&
                !followingSet.has(aid)
              ) {
                contentStatus = 'restricted';
                unavailableReason = 'Private story.';
              } else if (h.privacy === 'close_friends' || h.privacy === 'custom') {
                const allowed = Array.isArray(h.allowedUserIds) ? h.allowedUserIds : [];
                if (!allowed.some((id: any) => String(id) === viewerId)) {
                  contentStatus = 'restricted';
                  unavailableReason = 'Private story.';
                }
              }
            }
            if (contentStatus === 'available') {
              canReshare =
                h.allowReshare !== false &&
                author.storySettings?.allowResharing !== false &&
                (m.messageType === 'huddle_mention' ? isMentioned || h.privacy === 'public' : true);
            }
          }
        } else {
          canReshare = h.allowReshare !== false;
        }
      }

      const hideMedia = contentStatus !== 'available';
      return {
        ...m,
        sharedPayload: {
          ...sp,
          mediaUrl: hideMedia ? '' : sp.mediaUrl,
          thumbnailUrl: hideMedia ? '' : sp.thumbnailUrl,
          contentStatus,
          canReshare,
          unavailableReason,
        },
      };
    }

    if (
      m.messageType === 'post_mention' ||
      m.messageType === 'shared_post' ||
      m.messageType === 'post_share'
    ) {
      const p = postMap.get(String(sp.postId || ''));
      let contentStatus: DmCardContentStatus = 'available';
      let canReshare = false;
      let unavailableReason = '';

      if (!p || p.isDeleted || p.isHidden || p.approvalStatus === 'REJECTED') {
        contentStatus = 'deleted';
        unavailableReason = 'This post is no longer available.';
      } else {
        const aid = String(p.authorUserId);
        const author = authorMap.get(aid);
        if (
          !author ||
          !author.isActive ||
          (author.suspendedUntil && new Date(author.suspendedUntil).getTime() > nowMs)
        ) {
          contentStatus = 'deleted';
          unavailableReason = 'This post is no longer available.';
        } else if (aid !== viewerId) {
          if (isBlockedEitherWay(author, aid, viewerDoc as any, viewerId)) {
            contentStatus = 'restricted';
            unavailableReason = 'This post is unavailable.';
          } else if (author.isPrivateProfile && !followingSet.has(aid)) {
            contentStatus = 'restricted';
            unavailableReason = 'This post is private.';
          } else if (m.messageType === 'post_mention' && String(sp.mentionedUserId || '') === viewerId) {
            const stillTagged =
              (Array.isArray(p.taggedUserIds) && p.taggedUserIds.some((id: any) => String(id) === viewerId)) ||
              (Array.isArray(p.captionMentions) &&
                p.captionMentions.some((cm: any) => cm.entityType === 'user' && String(cm.entityId) === viewerId)) ||
              (Array.isArray(p.mediaTags) &&
                p.mediaTags.some((mt: any) => mt.entityType === 'user' && String(mt.entityId) === viewerId));
            if (!stillTagged) {
              contentStatus = 'mention_removed';
              unavailableReason = 'Mention was removed from this post.';
            }
          }
        }
        if (contentStatus === 'available') {
          canReshare = p.allowShareToStory !== false;
        }
      }

      const hideMedia = contentStatus === 'deleted' || contentStatus === 'restricted';
      return {
        ...m,
        sharedPayload: {
          ...sp,
          caption: hideMedia ? '' : sp.caption,
          mediaItems: hideMedia ? [] : sp.mediaItems,
          thumbnailUrl: hideMedia ? '' : sp.thumbnailUrl,
          contentStatus,
          canReshare,
          unavailableReason,
        },
      };
    }

    return m;
  });
}

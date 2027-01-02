import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Router } from 'express';
import type { Response } from 'express';
import {
  authenticate,
  optionalAuthenticate,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import {
  DirectConversation,
  DirectMessage,
  type DirectMessageType,
  type GroupSettings,
} from '../models/DirectChat.ts';
import { User } from '../models/User.ts';
import { UserFollow } from '../models/UserFollow.ts';
import { Huddle } from '../models/Huddle.ts';
import { SocialPost } from '../models/SocialPost.ts';
import { Reel } from '../models/Reel.ts';
import { Tournament } from '../models/Tournament.ts';
import { Academy } from '../models/Academy.ts';
import { Team } from '../models/Team.ts';
import { TeamMembership } from '../models/TeamSocial.ts';
import { LiveStream } from '../models/LiveStream.ts';
import { LiveScore } from '../models/LiveScore.ts';
import { PlayerProfile, PlayerSportProfile } from '../models/PlayerProfile.ts';
import {
  emitCommunityEvent,
  emitDirectChatEvent,
  isUserInDmConversation,
  isUserOnline,
} from '../socket/index.ts';
import { notifyUser } from '../utils/notifications.ts';
import { sendWebPushToUser } from '../utils/webPush.ts';
import { sanitizeImageUrl, sanitizeText } from '../utils/sanitize.ts';
import { MAX_SHORT_VIDEO_TOLERANCE_SECONDS } from '../utils/videoDuration.ts';
import {
  cleanupReplacedMediaUrl,
  deleteStoredCommunityMedia,
  deriveServerVideoThumbnailUrl,
} from '../services/communityMediaStorage.ts';
import { hydrateDmMessagesAvailability } from '../utils/unifiedMentions.ts';

const router = Router();

async function cleanupDirectMessagesMedia(
  messages: Array<{
    _id?: any;
    messageType?: string;
    mediaUrl?: string;
    mediaPublicId?: string;
    thumbnailUrl?: string;
  }>,
  excludeIds: string[] = []
): Promise<void> {
  const mediaMsgs = messages.filter(
    (m) =>
      (m.messageType === 'image' || m.messageType === 'video' || m.messageType === 'audio') &&
      (String(m.mediaUrl || '').trim() ||
        String(m.mediaPublicId || '').trim() ||
        String(m.thumbnailUrl || '').trim())
  );
  if (mediaMsgs.length === 0) return;

  const excludeOids = excludeIds
    .filter((id) => mongoose.Types.ObjectId.isValid(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  await Promise.all(
    mediaMsgs.map(async (m) => {
      const url = String(m.mediaUrl || '').trim();
      const publicId = String(m.mediaPublicId || '').trim();
      const thumbnailUrl = String(m.thumbnailUrl || '').trim();

      const orClauses: Record<string, any>[] = [];
      if (url) orClauses.push({ mediaUrl: url }, { thumbnailUrl: url });
      if (publicId) orClauses.push({ mediaPublicId: publicId });

      if (orClauses.length > 0) {
        const stillReferenced = await DirectMessage.exists({
          ...(excludeOids.length > 0 ? { _id: { $nin: excludeOids } } : {}),
          $or: orClauses,
        }).catch(() => false);
        if (!stillReferenced) {
          await deleteStoredCommunityMedia({
            url,
            publicId,
            resourceType:
              m.messageType === 'video' ? 'video' : m.messageType === 'audio' ? 'audio' : 'image',
          }).catch(() => false);
        }
      }

      if (thumbnailUrl && thumbnailUrl !== url) {
        const thumbStillReferenced = await DirectMessage.exists({
          ...(excludeOids.length > 0 ? { _id: { $nin: excludeOids } } : {}),
          $or: [{ thumbnailUrl }, { mediaUrl: thumbnailUrl }],
        }).catch(() => false);
        if (!thumbStillReferenced) {
          await deleteStoredCommunityMedia({
            url: thumbnailUrl,
            resourceType: 'image',
          }).catch(() => false);
        }
      }
    })
  );
}

export function makeParticipantKey(userA: string, userB: string): string {
  return [userA, userB].sort().join('_');
}

function idStrings(arr: any): string[] {
  if (!Array.isArray(arr)) return [];
  return arr.map((id) => String(id)).filter(Boolean);
}

function isGroupConv(conv: any): boolean {
  return conv?.conversationType === 'group';
}

function isParticipant(conv: any, userId: string): boolean {
  return idStrings(conv?.participantIds).includes(userId);
}

function isInvited(conv: any, userId: string): boolean {
  return idStrings(conv?.invitedUserIds).includes(userId);
}

function isGroupAdmin(conv: any, userId: string): boolean {
  if (!isGroupConv(conv)) return false;
  if (conv?.creatorUserId && String(conv.creatorUserId) === userId) return true;
  return idStrings(conv?.groupAdminIds).includes(userId);
}

function defaultGroupSettings(): GroupSettings {
  return {
    editInfoPermission: 'admins',
    sendMessagePermission: 'all',
    addMemberPermission: 'admins',
    requireAdminApproval: false,
  };
}

function normalizeGroupSettings(raw: any, base?: GroupSettings): GroupSettings {
  const current = base || defaultGroupSettings();
  if (!raw || typeof raw !== 'object') return current;
  return {
    editInfoPermission:
      raw.editInfoPermission === 'all' || raw.editInfoPermission === 'admins'
        ? raw.editInfoPermission
        : current.editInfoPermission,
    sendMessagePermission:
      raw.sendMessagePermission === 'all' || raw.sendMessagePermission === 'admins'
        ? raw.sendMessagePermission
        : current.sendMessagePermission,
    addMemberPermission:
      raw.addMemberPermission === 'all' || raw.addMemberPermission === 'admins'
        ? raw.addMemberPermission
        : current.addMemberPermission,
    requireAdminApproval:
      typeof raw.requireAdminApproval === 'boolean'
        ? raw.requireAdminApproval
        : current.requireAdminApproval,
  };
}

function generateGroupInviteToken(): string {
  return crypto.randomBytes(12).toString('hex');
}

function messageSummaryLabel(msg: { messageType?: string; text?: string }, forReply = false): string {
  const cleanText = String(msg?.text || '').trim();
  if (cleanText) return cleanText;
  switch (msg?.messageType) {
    case 'image':
      return forReply ? 'Photo' : 'Sent a photo';
    case 'video':
      return forReply ? 'Short video' : 'Sent a short video';
    case 'audio':
      return forReply ? 'Voice note' : 'Sent a voice note';
    case 'shared_huddle':
      return 'Shared a story';
    case 'huddle_mention':
      return 'Mentioned you in their story';
    case 'post_mention':
      return 'Mentioned you in a post';
    case 'story_reshare':
      return 'Reshared a story';
    case 'post_share':
      return 'Shared a post';
    case 'shared_post':
      return 'Shared a post';
    case 'shared_reel':
      return 'Shared a Skill';
    case 'shared_match':
      return 'Shared a match';
    case 'shared_tournament':
      return 'Shared a tournament';
    case 'shared_academy':
      return 'Shared an academy';
    case 'shared_player':
      return 'Shared a player profile';
    case 'group_invite':
      return 'Shared a group invite';
    case 'system':
      return 'Group update';
    default:
      return '';
  }
}

function isConversationMuted(
  conv: any,
  userId: string
): { isMuted: boolean; mutedUntil: string | null } {
  if (!conv?.mutedByUser?.[userId]) {
    return { isMuted: false, mutedUntil: null };
  }
  const rawUntil = conv?.mutedUntilByUser?.[userId];
  if (rawUntil) {
    const untilMs = new Date(rawUntil).getTime();
    if (Number.isFinite(untilMs)) {
      if (untilMs <= Date.now()) {
        return { isMuted: false, mutedUntil: null };
      }
      return { isMuted: true, mutedUntil: new Date(untilMs).toISOString() };
    }
  }
  return { isMuted: true, mutedUntil: null };
}

async function computeUserDmUnreadSummary(userId: string): Promise<{
  unreadCount: number;
  unreadUsersCount: number;
}> {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return { unreadCount: 0, unreadUsersCount: 0 };
  }
  const oid = new mongoose.Types.ObjectId(userId);
  const convs = await DirectConversation.find({
    $or: [{ participantIds: oid }, { invitedUserIds: oid }],
  })
    .select(
      'conversationType status requestedByUserId participantIds invitedUserIds archivedByUser unreadByUser markedUnreadByUser deletedForUser'
    )
    .lean();

  let unreadCount = 0;
  let unreadUsersCount = 0;
  for (const c of convs as any[]) {
    if (c.deletedForUser?.[userId]) continue;
    if (c.archivedByUser?.[userId]) continue;

    if (isGroupConv(c)) {
      if (!isParticipant(c, userId) && isInvited(c, userId)) {
        unreadCount += 1;
        unreadUsersCount += 1;
        continue;
      }
      if (!isParticipant(c, userId)) continue;
    } else {
      const isVisibleInInboxOrIncomingRequests =
        c.status === 'ACTIVE' ||
        (c.status === 'REQUEST' &&
          Boolean(c.requestedByUserId) &&
          String(c.requestedByUserId) !== userId);
      if (!isVisibleInInboxOrIncomingRequests) continue;
    }

    const count = Number(c.unreadByUser?.[userId] || 0);
    const markedUnread = Boolean(c.markedUnreadByUser?.[userId]);
    if (count > 0 || markedUnread) {
      unreadCount += count > 0 ? count : 1;
      unreadUsersCount += 1;
    }
  }
  return { unreadCount, unreadUsersCount };
}

function serializeUserMini(u: any) {
  if (!u) return null;
  const uid = String(u._id);
  return {
    id: uid,
    name: u.name || 'MaidanLive User',
    username: u.username || '',
    avatarUrl: u.avatarUrl || '',
    favoriteSport: u.favoriteSport || '',
    city: u.city || '',
    isOnline: isUserOnline(uid),
    isVerifiedPlayer: Boolean(u.isVerifiedPlayer),
    lastSeenAt: u.lastSeenAt || u.lastLoginAt || u.updatedAt || null,
  };
}

function serializeMessage(m: any, userMap?: Map<string, any>) {
  const senderId = String(m.senderUserId);
  const senderDoc = userMap?.get(senderId) || null;
  return {
    id: String(m._id),
    conversationId: String(m.conversationId),
    senderUserId: senderId,
    sender: senderDoc
      ? {
          id: senderId,
          name: senderDoc.name || 'MaidanLive User',
          username: senderDoc.username || '',
          avatarUrl: senderDoc.avatarUrl || '',
        }
      : null,
    recipientUserId: m.recipientUserId ? String(m.recipientUserId) : null,
    messageType: m.messageType || 'text',
    text: m.text || '',
    mediaUrl: m.mediaUrl || '',
    thumbnailUrl:
      m.thumbnailUrl || (m.messageType === 'video' ? deriveServerVideoThumbnailUrl(m.mediaUrl) : ''),
    durationSeconds: m.durationSeconds ?? null,
    sharedPayload: m.sharedPayload || null,
    replyTo: m.replyToSnapshot || null,
    reactions: Array.isArray(m.reactions)
      ? m.reactions.map((r: any) => {
          const rid = String(r.userId);
          const u = userMap?.get(rid);
          return {
            userId: rid,
            emoji: String(r.emoji || ''),
            user: u
              ? {
                  id: rid,
                  name: u.name || 'MaidanLive User',
                  username: u.username || '',
                  avatarUrl: u.avatarUrl || '',
                }
              : null,
          };
        })
      : [],
    deliveredByUser: m.deliveredByUser && typeof m.deliveredByUser === 'object' ? m.deliveredByUser : {},
    seenByUser: m.seenByUser && typeof m.seenByUser === 'object' ? m.seenByUser : {},
    deliveredAt: m.deliveredAt || null,
    seenAt: m.seenAt || null,
    createdAt: m.createdAt,
  };
}

function serializeConversation(
  conv: any,
  viewerId: string,
  userMap: Map<string, any>,
  includeGroupDetails = false
) {
  const isGroup = isGroupConv(conv);
  const clearedAtIso = conv.clearedAtByUser?.[viewerId] || '';
  const lastMsgTime = conv.lastMessageAt ? new Date(conv.lastMessageAt).getTime() : 0;
  const clearedTime = clearedAtIso ? new Date(clearedAtIso).getTime() : 0;
  const wasClearedAfterLast = clearedTime > 0 && clearedTime >= lastMsgTime;
  const muteState = isConversationMuted(conv, viewerId);

  const participantIdList = idStrings(conv.participantIds);
  const viewerIsMember = participantIdList.includes(viewerId);
  const viewerIsInvited = isGroup && !viewerIsMember && isInvited(conv, viewerId);

  let peer: ReturnType<typeof serializeUserMini> = null;
  let peerId: string | undefined;
  if (!isGroup) {
    peerId = participantIdList.find((id) => id !== viewerId);
    peer = peerId ? serializeUserMini(userMap.get(peerId)) : null;
  }

  const lastSenderIdStr = conv.lastMessageSenderId ? String(conv.lastMessageSenderId) : null;
  const lastSenderDoc = lastSenderIdStr ? userMap.get(lastSenderIdStr) : null;
  let lastMessageSeen = false;
  if (!wasClearedAfterLast && lastSenderIdStr === viewerId && lastMsgTime > 0) {
    if (!isGroup && peerId) {
      const peerReadRaw = conv.lastReadAtByUser?.[peerId];
      const peerReadMs = peerReadRaw ? new Date(peerReadRaw).getTime() : 0;
      lastMessageSeen = Number.isFinite(peerReadMs) && peerReadMs >= lastMsgTime;
    } else if (isGroup) {
      lastMessageSeen = participantIdList.some((pid) => {
        if (pid === viewerId) return false;
        const readRaw = conv.lastReadAtByUser?.[pid];
        const readMs = readRaw ? new Date(readRaw).getTime() : 0;
        return Number.isFinite(readMs) && readMs >= lastMsgTime;
      });
    }
  }

  let groupPayload: Record<string, any> | null = null;
  if (isGroup) {
    const adminSet = new Set<string>(idStrings(conv.groupAdminIds));
    if (conv.creatorUserId) adminSet.add(String(conv.creatorUserId));
    const creatorId = conv.creatorUserId ? String(conv.creatorUserId) : null;
    const settings = normalizeGroupSettings(conv.groupSettings);

    const inviteMeta = Array.isArray(conv.groupInvites)
      ? conv.groupInvites.find((inv: any) => String(inv.userId) === viewerId)
      : null;
    const invitedByDoc = inviteMeta?.invitedByUserId
      ? userMap.get(String(inviteMeta.invitedByUserId))
      : null;

    groupPayload = {
      name: conv.groupName || 'Sports Team',
      description: conv.groupDescription || '',
      avatarUrl: conv.groupAvatarUrl || '',
      isVerified: Boolean(conv.isVerified),
      verifiedType: conv.verifiedType || null,
      creatorUserId: creatorId,
      adminIds: Array.from(adminSet),
      memberCount: participantIdList.length,
      myRole: viewerIsMember ? (adminSet.has(viewerId) ? 'ADMIN' : 'MEMBER') : null,
      settings,
      pinnedMessage: conv.pinnedMessageSnapshot || null,
      invitedBy: invitedByDoc
        ? {
            id: String(invitedByDoc._id),
            name: invitedByDoc.name,
            username: invitedByDoc.username || '',
            avatarUrl: invitedByDoc.avatarUrl || '',
          }
        : null,
      // Only expose full member rosters, invites, approval queues, and inviteToken to active group members
      inviteToken: viewerIsMember ? conv.groupInviteToken || '' : '',
      members:
        includeGroupDetails && viewerIsMember
          ? participantIdList
              .map((uid) => {
                const u = userMap.get(uid);
                if (!u) return null;
                return {
                  ...serializeUserMini(u)!,
                  role: adminSet.has(uid) ? 'ADMIN' : 'MEMBER',
                  isCreator: creatorId === uid,
                };
              })
              .filter(Boolean)
          : undefined,
      invitedUsers:
        includeGroupDetails && viewerIsMember
          ? (Array.isArray(conv.groupInvites) ? conv.groupInvites : [])
              .map((inv: any) => {
                const u = userMap.get(String(inv.userId));
                if (!u) return null;
                const inviter = userMap.get(String(inv.invitedByUserId));
                return {
                  id: String(u._id),
                  name: u.name,
                  username: u.username || '',
                  avatarUrl: u.avatarUrl || '',
                  invitedByName: inviter?.name || '',
                  createdAt: inv.createdAt || null,
                };
              })
              .filter(Boolean)
          : undefined,
      joinRequests:
        includeGroupDetails && viewerIsMember && adminSet.has(viewerId)
          ? (Array.isArray(conv.groupJoinRequests) ? conv.groupJoinRequests : [])
              .map((reqEntry: any) => {
                const u = userMap.get(String(reqEntry.userId));
                if (!u) return null;
                return {
                  id: String(u._id),
                  name: u.name,
                  username: u.username || '',
                  avatarUrl: u.avatarUrl || '',
                  requestedAt: reqEntry.requestedAt || null,
                };
              })
              .filter(Boolean)
          : undefined,
    };
  }

  return {
    id: String(conv._id),
    conversationType: isGroup ? 'group' : 'direct',
    status: conv.status || 'ACTIVE',
    requestedByUserId: conv.requestedByUserId ? String(conv.requestedByUserId) : null,
    isIncomingRequest:
      !isGroup &&
      conv.status === 'REQUEST' &&
      Boolean(conv.requestedByUserId) &&
      String(conv.requestedByUserId) !== viewerId,
    isGroupInvitePending: viewerIsInvited,
    peer,
    group: groupPayload,
    lastMessageText: wasClearedAfterLast ? '' : conv.lastMessageText || '',
    lastMessageType: conv.lastMessageType || 'text',
    lastMessageSenderId: lastSenderIdStr,
    lastMessageSenderName: lastSenderDoc?.name || null,
    lastMessageSeen,
    lastMessageAt: conv.lastMessageAt || conv.updatedAt || conv.createdAt,
    unreadCount: viewerIsInvited ? 1 : Number(conv.unreadByUser?.[viewerId] || 0),
    isMuted: muteState.isMuted,
    mutedUntil: muteState.mutedUntil,
    isPinned: Boolean(conv.pinnedByUser?.[viewerId]),
    isArchived: Boolean(conv.archivedByUser?.[viewerId]),
    isMarkedUnread: Boolean(conv.markedUnreadByUser?.[viewerId]),
  };
}

async function loadConversationUserMap(convs: any[]): Promise<Map<string, any>> {
  const userIds = new Set<string>();
  for (const c of convs) {
    if (c.lastMessageSenderId) userIds.add(String(c.lastMessageSenderId));
    for (const id of idStrings(c.participantIds)) userIds.add(id);
    for (const id of idStrings(c.invitedUserIds)) userIds.add(id);
    for (const id of idStrings(c.pendingApprovalUserIds)) userIds.add(id);
    if (Array.isArray(c.groupInvites)) {
      for (const inv of c.groupInvites) {
        if (inv?.userId) userIds.add(String(inv.userId));
        if (inv?.invitedByUserId) userIds.add(String(inv.invitedByUserId));
      }
    }
    if (Array.isArray(c.groupJoinRequests)) {
      for (const r of c.groupJoinRequests) {
        if (r?.userId) userIds.add(String(r.userId));
      }
    }
  }
  const ids = Array.from(userIds).filter((id) => mongoose.Types.ObjectId.isValid(id));
  const [users, verifiedProfiles] = ids.length
    ? await Promise.all([
        User.find({ _id: { $in: ids }, isActive: true })
          .select('name username avatarUrl favoriteSport city lastSeenAt lastLoginAt updatedAt')
          .lean(),
        PlayerProfile.find({ userId: { $in: ids }, approvalStatus: 'APPROVED' })
          .select('userId')
          .lean(),
      ])
    : [[], []];
  const verifiedPlayerIds = new Set<string>(
    (verifiedProfiles as any[]).map((p) => String(p.userId))
  );
  return new Map<string, any>(
    (users as any[]).map((u) => [
      String(u._id),
      { ...u, isVerifiedPlayer: verifiedPlayerIds.has(String(u._id)) },
    ])
  );
}

async function emitUnreadUpdates(userIds: string[]) {
  const unique = Array.from(new Set(userIds.filter(Boolean)));
  await Promise.all(
    unique.map(async (uid) => {
      const summary = await computeUserDmUnreadSummary(uid);
      emitDirectChatEvent({ userIds: [uid] }, 'dm:unread-update', {
        userId: uid,
        unreadCount: summary.unreadCount,
        unreadUsersCount: summary.unreadUsersCount,
      });
    })
  );
}

// Unread DM + Group invite count for nav badges
router.get('/messages/unread-count', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meId = String(req.user!._id);
    const summary = await computeUserDmUnreadSummary(meId);
    res.json(summary);
  } catch (err) {
    console.error('[DirectChat] Unread count error:', err);
    res.json({ unreadCount: 0, unreadUsersCount: 0 });
  }
});

// List user's inbox / message & group requests / archived conversations
router.get('/messages/conversations', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meId = String(req.user!._id);
    const meOid = req.user!._id;
    const tab = String(req.query.tab || 'inbox').toLowerCase();
    const q = sanitizeText(req.query.q, 80).toLowerCase().replace(/^@/, '');

    const allConvs: any[] = await DirectConversation.find({
      $or: [{ participantIds: meOid }, { invitedUserIds: meOid }],
    })
      .sort({ lastMessageAt: -1 })
      .limit(150)
      .lean();

    const visibleConvs = allConvs.filter((c) => {
      if (c.deletedForUser?.[meId]) return false;
      if (isGroupConv(c)) {
        return isParticipant(c, meId) || isInvited(c, meId);
      }
      return isParticipant(c, meId);
    });

    const filteredConvs = visibleConvs.filter((c) => {
      const isArchived = Boolean(c.archivedByUser?.[meId]);
      const isGroup = isGroupConv(c);
      const isPendingGroupInvite = isGroup && !isParticipant(c, meId) && isInvited(c, meId);
      const isIncomingDmRequest =
        !isGroup && c.status === 'REQUEST' && String(c.requestedByUserId || '') !== meId;

      if (tab === 'all') {
        return true;
      }
      if (tab === 'requests') {
        return (isIncomingDmRequest || isPendingGroupInvite) && !isArchived;
      }
      if (tab === 'archived') {
        return isArchived && !isPendingGroupInvite;
      }
      if (tab === 'groups') {
        return isGroup && isParticipant(c, meId) && !isArchived;
      }
      if (isPendingGroupInvite) return false;
      return (c.status === 'ACTIVE' || String(c.requestedByUserId || '') === meId) && !isArchived;
    });

    const userMap = await loadConversationUserMap(filteredConvs);

    let items = filteredConvs
      .map((c) => {
        if (!isGroupConv(c)) {
          const peerId = idStrings(c.participantIds).find((id) => id !== meId);
          if (!peerId || !userMap.get(peerId)) return null;
        }
        return serializeConversation(c, meId, userMap, false);
      })
      .filter(Boolean) as ReturnType<typeof serializeConversation>[];

    items.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
    });

    if (q) {
      items = items.filter((it) => {
        if (it.conversationType === 'group') {
          return (
            (it.group?.name || '').toLowerCase().includes(q) ||
            it.lastMessageText.toLowerCase().includes(q)
          );
        }
        return (
          (it.peer?.name || '').toLowerCase().includes(q) ||
          (it.peer?.username || '').toLowerCase().includes(q) ||
          it.lastMessageText.toLowerCase().includes(q)
        );
      });
    }

    const isConvUnread = (c: any): boolean => {
      const isGroup = isGroupConv(c);
      if (isGroup && !isParticipant(c, meId) && isInvited(c, meId)) return true;
      const count = Number(c.unreadByUser?.[meId] || 0);
      const markedUnread = Boolean(c.markedUnreadByUser?.[meId]);
      return count > 0 || markedUnread;
    };

    const requestCount = visibleConvs.filter((c) => {
      const isArchived = Boolean(c.archivedByUser?.[meId]);
      if (isArchived) return false;
      if (isGroupConv(c)) {
        if (!isParticipant(c, meId) && isInvited(c, meId)) return true;
        const isCreator = c.creatorUserId && String(c.creatorUserId) === meId;
        const isAdmin = isCreator || idStrings(c.groupAdminIds).includes(meId);
        if (isAdmin && Array.isArray(c.groupJoinRequests) && c.groupJoinRequests.length > 0) {
          return true;
        }
        return false;
      }
      return c.status === 'REQUEST' && String(c.requestedByUserId || '') !== meId;
    }).length;

    const groupCount = visibleConvs.filter(
      (c) => isGroupConv(c) && isParticipant(c, meId) && !Boolean(c.archivedByUser?.[meId])
    ).length;

    const archivedCount = visibleConvs.filter(
      (c) => Boolean(c.archivedByUser?.[meId]) && !(isGroupConv(c) && !isParticipant(c, meId))
    ).length;

    let allUnreadCount = 0;
    let inboxUnreadCount = 0;
    let groupUnreadCount = 0;
    let requestUnreadCount = 0;
    let archivedUnreadCount = 0;

    for (const c of visibleConvs) {
      if (!isConvUnread(c)) continue;
      const isArchived = Boolean(c.archivedByUser?.[meId]);
      const isGroup = isGroupConv(c);
      const isPendingGroupInvite = isGroup && !isParticipant(c, meId) && isInvited(c, meId);
      const isIncomingDmRequest =
        !isGroup && c.status === 'REQUEST' && String(c.requestedByUserId || '') !== meId;

      allUnreadCount += 1;
      if (isArchived && !isPendingGroupInvite) {
        archivedUnreadCount += 1;
        continue;
      }
      if (!isArchived && (isIncomingDmRequest || isPendingGroupInvite)) {
        requestUnreadCount += 1;
      }
      if (!isArchived && isGroup && isParticipant(c, meId)) {
        groupUnreadCount += 1;
      }
      if (
        !isArchived &&
        !isPendingGroupInvite &&
        (c.status === 'ACTIVE' || String(c.requestedByUserId || '') === meId)
      ) {
        inboxUnreadCount += 1;
      }
    }

    res.json({
      conversations: items,
      groupCount,
      requestCount,
      archivedCount,
      allUnreadCount,
      inboxUnreadCount,
      groupUnreadCount,
      requestUnreadCount,
      archivedUnreadCount,
    });
  } catch (err) {
    console.error('[DirectChat] Conversations list error:', err);
    res.status(500).json({ message: 'Failed to load messages.' });
  }
});

// Start or open a 1-to-1 DM conversation
router.post('/messages/conversations/direct', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meId = String(req.user!._id);
    const targetUserId = String(req.body.targetUserId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(targetUserId) || targetUserId === meId) {
      res.status(400).json({ message: 'Valid target user ID is required.' });
      return;
    }

    const [me, target]: any[] = await Promise.all([
      User.findById(meId).select('isActive name username avatarUrl blockedUserIds').lean(),
      User.findById(targetUserId)
        .select('isActive name username avatarUrl favoriteSport city blockedUserIds chatPrivacy suspendedUntil lastSeenAt lastLoginAt updatedAt')
        .lean(),
    ]);

    if (!target || !target.isActive) {
      res.status(404).json({ message: 'Recipient account not found.' });
      return;
    }
    if (target.suspendedUntil && new Date(target.suspendedUntil).getTime() > Date.now()) {
      res.status(403).json({ message: 'This user account is temporarily unavailable.' });
      return;
    }

    const blocked =
      (me?.blockedUserIds || []).some((id: any) => String(id) === targetUserId) ||
      (target.blockedUserIds || []).some((id: any) => String(id) === meId);
    if (blocked) {
      res.status(403).json({ message: 'Direct messages are blocked between these accounts.' });
      return;
    }

    const participantKey = makeParticipantKey(meId, targetUserId);
    const existing: any = await DirectConversation.findOne({ participantKey });
    if (existing) {
      if (existing.deletedForUser?.[meId]) {
        const nextDeleted = { ...(existing.deletedForUser || {}) };
        delete nextDeleted[meId];
        existing.deletedForUser = nextDeleted;
        existing.markModified?.('deletedForUser');
        await existing.save();
      }
      const plain = existing.toObject ? existing.toObject() : existing;
      const isTargetVerified = Boolean(
        await PlayerProfile.exists({ userId: targetUserId, approvalStatus: 'APPROVED' })
      );
      const userMap = new Map<string, any>([
        [targetUserId, { ...target, isVerifiedPlayer: isTargetVerified }],
      ]);
      res.json({ conversation: serializeConversation(plain, meId, userMap, false) });
      return;
    }

    const [meFollowsTarget, targetFollowsMe] = await Promise.all([
      UserFollow.findOne({ followerUserId: meId, followingUserId: targetUserId, status: 'ACCEPTED' }).lean(),
      UserFollow.findOne({ followerUserId: targetUserId, followingUserId: meId, status: 'ACCEPTED' }).lean(),
    ]);

    const chatPrivacy = target.chatPrivacy || 'everyone';
    if (chatPrivacy === 'mutuals' && (!meFollowsTarget || !targetFollowsMe)) {
      res.status(403).json({
        message: 'This user only accepts direct messages from mutual followers.',
      });
      return;
    }
    if (chatPrivacy === 'followers' && !meFollowsTarget && !targetFollowsMe) {
      res.status(403).json({
        message: 'Follow this user before sending a direct message.',
      });
      return;
    }

    const isRequest = !meFollowsTarget && !targetFollowsMe;
    const created: any = await DirectConversation.create({
      conversationType: 'direct',
      participantIds: [new mongoose.Types.ObjectId(meId), new mongoose.Types.ObjectId(targetUserId)],
      participantKey,
      status: isRequest ? 'REQUEST' : 'ACTIVE',
      requestedByUserId: isRequest ? new mongoose.Types.ObjectId(meId) : null,
      lastMessageAt: new Date(),
      unreadByUser: { [meId]: 0, [targetUserId]: 0 },
      lastReadAtByUser: {},
      mutedByUser: {},
      mutedUntilByUser: {},
      pinnedByUser: {},
      archivedByUser: {},
      markedUnreadByUser: {},
      clearedAtByUser: {},
      deletedForUser: {},
    });

    const createdId = String(created._id);
    if (isRequest) {
      notifyUser({
        userId: targetUserId,
        type: 'DIRECT_MESSAGE',
        title: `Message request: ${me?.name || 'MaidanLive User'}`,
        message: `${me?.name || 'Someone'} sent you a message request.`,
        entityType: 'DirectConversation',
        entityId: createdId,
        link: `/messages/${createdId}`,
        dedupeKey: `dm-request-${createdId}-${targetUserId}`,
        metadata: { conversationId: createdId, kind: 'dm_request' },
      }).catch(() => {});
      emitDirectChatEvent({ userIds: [targetUserId] }, 'dm:request', {
        conversationId: createdId,
        fromName: me?.name || 'MaidanLive User',
        kind: 'dm_request',
      });
      await emitUnreadUpdates([targetUserId]);
    }

    const isTargetVerified = Boolean(
      await PlayerProfile.exists({ userId: targetUserId, approvalStatus: 'APPROVED' })
    );
    const userMap = new Map<string, any>([
      [targetUserId, { ...target, isVerifiedPlayer: isTargetVerified }],
    ]);
    res.status(201).json({
      conversation: serializeConversation(created.toObject ? created.toObject() : created, meId, userMap, false),
    });
  } catch (err) {
    console.error('[DirectChat] Direct open error:', err);
    res.status(500).json({ message: 'Failed to open conversation.' });
  }
});

// Create a Group Chat (selected users receive an invite request — they join only after accepting)
router.post('/messages/conversations/group', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meId = String(req.user!._id);
    const groupName = sanitizeText(req.body.name, 80);
    const groupDescription = sanitizeText(req.body.description, 320);
    const groupAvatarUrl = req.body.avatarUrl ? sanitizeImageUrl(req.body.avatarUrl) : '';
    const settings = normalizeGroupSettings(req.body.settings, defaultGroupSettings());

    if (!groupName || groupName.length < 2) {
      res.status(400).json({ message: 'Group name must be at least 2 characters.' });
      return;
    }

    const rawInviteIds: string[] = Array.isArray(req.body.inviteUserIds)
      ? Array.from(
          new Set<string>(
            req.body.inviteUserIds
              .map((id: any) => String(id || '').trim())
              .filter((id: string) => mongoose.Types.ObjectId.isValid(id) && id !== meId)
          )
        ).slice(0, 50)
      : [];

    const me: any = await User.findById(meId).select('name username blockedUserIds').lean();
    const myBlockedSet = new Set(idStrings(me?.blockedUserIds));

    const validInvitees: any[] = rawInviteIds.length
      ? await User.find({ _id: { $in: rawInviteIds }, isActive: true })
          .select('name username avatarUrl blockedUserIds suspendedUntil')
          .lean()
      : [];

    const eligibleInvitees = validInvitees.filter((u: any) => {
      const uid = String(u._id);
      if (myBlockedSet.has(uid)) return false;
      if ((u.blockedUserIds || []).some((bid: any) => String(bid) === meId)) return false;
      if (u.suspendedUntil && new Date(u.suspendedUntil).getTime() > Date.now()) return false;
      return true;
    });

    const oid = new mongoose.Types.ObjectId();
    const now = new Date();
    const nowIso = now.toISOString();
    const groupInviteToken = generateGroupInviteToken();

    const created: any = await DirectConversation.create({
      _id: oid,
      conversationType: 'group',
      participantIds: [new mongoose.Types.ObjectId(meId)],
      participantKey: `group_${String(oid)}`,
      status: 'ACTIVE',
      requestedByUserId: null,
      groupName,
      groupDescription,
      groupAvatarUrl,
      creatorUserId: new mongoose.Types.ObjectId(meId),
      groupAdminIds: [new mongoose.Types.ObjectId(meId)],
      invitedUserIds: eligibleInvitees.map((u: any) => new mongoose.Types.ObjectId(String(u._id))),
      groupInvites: eligibleInvitees.map((u: any) => ({
        userId: String(u._id),
        invitedByUserId: meId,
        createdAt: nowIso,
      })),
      pendingApprovalUserIds: [],
      groupJoinRequests: [],
      groupInviteToken,
      groupSettings: settings,
      lastMessageText: `${me?.name || 'Admin'} created group "${groupName}"`,
      lastMessageType: 'system',
      lastMessageSenderId: req.user!._id,
      lastMessageAt: now,
      unreadByUser: { [meId]: 0 },
      lastReadAtByUser: { [meId]: nowIso },
      mutedByUser: {},
      mutedUntilByUser: {},
      pinnedByUser: {},
      archivedByUser: {},
      markedUnreadByUser: {},
      clearedAtByUser: {},
      deletedForUser: {},
    });

    await DirectMessage.create({
      conversationId: created._id,
      senderUserId: req.user!._id,
      recipientUserId: null,
      messageType: 'system',
      text: `${me?.name || 'Creator'} created "${groupName}"`,
      reactions: [],
      deletedForUserIds: [],
      deliveredAt: now,
      seenAt: now,
    });

    const convIdStr = String(created._id);
    const inviteeIds = eligibleInvitees.map((u: any) => String(u._id));

    for (const invUser of eligibleInvitees) {
      const uid = String(invUser._id);
      notifyUser({
        userId: uid,
        type: 'GROUP_INVITE',
        title: `Team invite: ${groupName}`,
        message: `${me?.name || 'Someone'} invited you to join "${groupName}". Tap to accept or decline.`,
        entityType: 'DirectConversation',
        entityId: convIdStr,
        link: `/messages/${convIdStr}`,
        dedupeKey: `group-invite-${convIdStr}-${uid}-${Date.now()}`,
        metadata: { conversationId: convIdStr, groupName },
      }).catch(() => {});
    }

    if (inviteeIds.length > 0) {
      emitDirectChatEvent({ userIds: inviteeIds }, 'dm:group-invite', {
        conversationId: convIdStr,
        groupName,
        invitedByName: me?.name || 'MaidanLive User',
      });
      await emitUnreadUpdates(inviteeIds);
    }

    const plain = created.toObject ? created.toObject() : created;
    const userMap = await loadConversationUserMap([plain]);
    res.status(201).json({
      conversation: serializeConversation(plain, meId, userMap, true),
    });
  } catch (err) {
    console.error('[DirectChat] Create group error:', err);
    res.status(500).json({ message: 'Failed to create group.' });
  }
});

// Preview group invite link metadata
router.get('/messages/group-invites/:token', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const token = sanitizeText(req.params.token, 80);
    if (!token) {
      res.status(404).json({ message: 'Invite link is invalid.' });
      return;
    }
    const conv: any = await DirectConversation.findOne({
      conversationType: 'group',
      groupInviteToken: token,
    }).lean();
    if (!conv) {
      res.status(404).json({ message: 'This group invite link is invalid or was reset.' });
      return;
    }

    const viewerId = req.user ? String(req.user._id) : '';
    const participantIdList = idStrings(conv.participantIds);
    const previewMemberIds = participantIdList.slice(0, 8);
    const members = previewMemberIds.length
      ? await User.find({ _id: { $in: previewMemberIds }, isActive: true })
          .select('name username avatarUrl')
          .lean()
      : [];

    res.json({
      group: {
        id: String(conv._id),
        name: conv.groupName || 'Sports Group',
        description: conv.groupDescription || '',
        avatarUrl: conv.groupAvatarUrl || '',
        memberCount: participantIdList.length,
        requireAdminApproval: Boolean(conv.groupSettings?.requireAdminApproval),
        isMember: Boolean(viewerId && participantIdList.includes(viewerId)),
        isInvited: Boolean(viewerId && idStrings(conv.invitedUserIds).includes(viewerId)),
        isPendingApproval: Boolean(viewerId && idStrings(conv.pendingApprovalUserIds).includes(viewerId)),
        membersPreview: members.map((m: any) => ({
          id: String(m._id),
          name: m.name,
          username: m.username || '',
          avatarUrl: m.avatarUrl || '',
        })),
      },
    });
  } catch (err) {
    console.error('[DirectChat] Preview group link error:', err);
    res.status(500).json({ message: 'Failed to load group invite.' });
  }
});

// Join group via invite link
router.post('/messages/group-invites/:token/join', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const token = sanitizeText(req.params.token, 80);
    const meId = String(req.user!._id);
    const conv: any = token
      ? await DirectConversation.findOne({ conversationType: 'group', groupInviteToken: token })
      : null;
    if (!conv) {
      res.status(404).json({ message: 'This group invite link is invalid or was reset.' });
      return;
    }

    const me: any = await User.findById(meId).select('name username').lean();
    const convIdStr = String(conv._id);

    if (isParticipant(conv, meId)) {
      const plain = conv.toObject ? conv.toObject() : conv;
      const userMap = await loadConversationUserMap([plain]);
      res.json({
        status: 'JOINED',
        conversation: serializeConversation(plain, meId, userMap, true),
      });
      return;
    }

    const invited = isInvited(conv, meId);
    const settings = normalizeGroupSettings(conv.groupSettings);

    if (!invited && settings.requireAdminApproval) {
      const pendingIds = idStrings(conv.pendingApprovalUserIds);
      if (!pendingIds.includes(meId)) {
        conv.pendingApprovalUserIds = [
          ...(conv.pendingApprovalUserIds || []),
          new mongoose.Types.ObjectId(meId),
        ];
        conv.groupJoinRequests = [
          ...(Array.isArray(conv.groupJoinRequests) ? conv.groupJoinRequests : []),
          { userId: meId, requestedAt: new Date().toISOString(), via: 'invite_link' },
        ];
        conv.markModified?.('pendingApprovalUserIds');
        conv.markModified?.('groupJoinRequests');
        await conv.save();

        const adminIds = Array.from(
          new Set([
            ...(conv.creatorUserId ? [String(conv.creatorUserId)] : []),
            ...idStrings(conv.groupAdminIds),
          ])
        );
        for (const aid of adminIds) {
          notifyUser({
            userId: aid,
            type: 'GROUP_JOIN_REQUEST',
            title: `Team join request: ${conv.groupName}`,
            message: `${me?.name || 'A user'} requested to join "${conv.groupName}" via invite link.`,
            entityType: 'DirectConversation',
            entityId: convIdStr,
            link: `/messages/${convIdStr}`,
            dedupeKey: `group-join-req-${convIdStr}-${meId}-${aid}`,
          }).catch(() => {});
        }
        emitDirectChatEvent({ userIds: adminIds }, 'dm:request', {
          conversationId: convIdStr,
          groupName: conv.groupName || '',
          fromName: me?.name || 'MaidanLive User',
          kind: 'team_join_request',
        });
        emitDirectChatEvent(
          { userIds: idStrings(conv.participantIds), conversationId: convIdStr },
          'dm:group-updated',
          { conversationId: convIdStr }
        );
      }
      res.json({ status: 'PENDING_APPROVAL' });
      return;
    }

    const now = new Date();
    const nowIso = now.toISOString();
    conv.participantIds = [...(conv.participantIds || []), new mongoose.Types.ObjectId(meId)];
    conv.invitedUserIds = idStrings(conv.invitedUserIds)
      .filter((id) => id !== meId)
      .map((id) => new mongoose.Types.ObjectId(id));
    conv.groupInvites = (Array.isArray(conv.groupInvites) ? conv.groupInvites : []).filter(
      (inv: any) => String(inv.userId) !== meId
    );
    conv.pendingApprovalUserIds = idStrings(conv.pendingApprovalUserIds)
      .filter((id) => id !== meId)
      .map((id) => new mongoose.Types.ObjectId(id));
    conv.groupJoinRequests = (Array.isArray(conv.groupJoinRequests) ? conv.groupJoinRequests : []).filter(
      (r: any) => String(r.userId) !== meId
    );

    const joinText = invited
      ? `${me?.name || 'Member'} accepted the invite and joined`
      : `${me?.name || 'Member'} joined via invite link`;

    const sysMsg: any = await DirectMessage.create({
      conversationId: conv._id,
      senderUserId: req.user!._id,
      recipientUserId: null,
      messageType: 'system',
      text: joinText,
      reactions: [],
      deletedForUserIds: [],
      deliveredAt: now,
      seenAt: now,
    });

    const nextUnread = { ...(conv.unreadByUser || {}), [meId]: 0 };
    const nextDeleted = { ...(conv.deletedForUser || {}) };
    delete nextDeleted[meId];

    conv.deletedForUser = nextDeleted;
    conv.unreadByUser = nextUnread;
    conv.lastReadAtByUser = { ...(conv.lastReadAtByUser || {}), [meId]: nowIso };
    conv.lastMessageText = joinText;
    conv.lastMessageType = 'system';
    conv.lastMessageSenderId = req.user!._id;
    conv.lastMessageAt = now;
    conv.markModified?.('invitedUserIds');
    conv.markModified?.('groupInvites');
    conv.markModified?.('pendingApprovalUserIds');
    conv.markModified?.('groupJoinRequests');
    conv.markModified?.('deletedForUser');
    conv.markModified?.('unreadByUser');
    conv.markModified?.('lastReadAtByUser');
    await conv.save();

    const plain = conv.toObject ? conv.toObject() : conv;
    const userMap = await loadConversationUserMap([plain]);
    const serializedMsg = serializeMessage(sysMsg, userMap);
    const participantList = idStrings(plain.participantIds);

    emitDirectChatEvent(
      { userIds: participantList, conversationId: convIdStr },
      'dm:message',
      {
        conversationId: convIdStr,
        message: serializedMsg,
        senderName: me?.name || 'MaidanLive User',
        conversationStatus: 'ACTIVE',
        lastMessageText: joinText,
        lastMessageType: 'system',
        lastMessageAt: nowIso,
        unreadByUser: nextUnread,
        shouldNotifyPeer: false,
      }
    );
    emitDirectChatEvent({ userIds: participantList, conversationId: convIdStr }, 'dm:group-updated', {
      conversationId: convIdStr,
    });
    await emitUnreadUpdates([meId]);

    res.json({
      status: 'JOINED',
      conversation: serializeConversation(plain, meId, userMap, true),
    });
  } catch (err) {
    console.error('[DirectChat] Join group link error:', err);
    res.status(500).json({ message: 'Failed to join group.' });
  }
});

// Accept / Decline DM Message Request
router.post('/messages/conversations/:id/accept-request', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Conversation not found.' });
      return;
    }
    if (conv.status === 'REQUEST' && String(conv.requestedByUserId || '') === meId) {
      res.status(403).json({ message: 'Only the recipient can accept a message request.' });
      return;
    }
    conv.status = 'ACTIVE';
    await conv.save();
    res.json({ ok: true, status: 'ACTIVE' });
  } catch (err) {
    console.error('[DirectChat] Accept request error:', err);
    res.status(500).json({ message: 'Failed to accept message request.' });
  }
});

router.post('/messages/conversations/:id/decline-request', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId).lean()
      : null;
    if (!conv || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Conversation not found.' });
      return;
    }
    const msgsToClean: any[] = await DirectMessage.find({
      conversationId: convId,
      messageType: { $in: ['image', 'video', 'audio'] },
    })
      .select('_id messageType mediaUrl mediaPublicId thumbnailUrl')
      .lean();
    await DirectMessage.deleteMany({ conversationId: convId });
    await DirectConversation.deleteOne({ _id: convId });
    if (msgsToClean.length > 0) {
      void cleanupDirectMessagesMedia(
        msgsToClean,
        msgsToClean.map((m) => String(m._id))
      );
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('[DirectChat] Decline request error:', err);
    res.status(500).json({ message: 'Failed to decline message request.' });
  }
});

// Accept / Decline Group Invite
router.post('/messages/conversations/:id/group/accept-invite', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !isGroupConv(conv)) {
      res.status(404).json({ message: 'Group not found.' });
      return;
    }

    if (isParticipant(conv, meId)) {
      const plain = conv.toObject ? conv.toObject() : conv;
      const userMap = await loadConversationUserMap([plain]);
      res.json({ ok: true, conversation: serializeConversation(plain, meId, userMap, true) });
      return;
    }

    if (!isInvited(conv, meId)) {
      res.status(403).json({ message: 'No active invite found for this group.' });
      return;
    }

    const me: any = await User.findById(meId).select('name username').lean();
    const now = new Date();
    const nowIso = now.toISOString();

    conv.participantIds = [...(conv.participantIds || []), new mongoose.Types.ObjectId(meId)];
    conv.invitedUserIds = idStrings(conv.invitedUserIds)
      .filter((id) => id !== meId)
      .map((id) => new mongoose.Types.ObjectId(id));
    conv.groupInvites = (Array.isArray(conv.groupInvites) ? conv.groupInvites : []).filter(
      (inv: any) => String(inv.userId) !== meId
    );
    conv.pendingApprovalUserIds = idStrings(conv.pendingApprovalUserIds)
      .filter((id) => id !== meId)
      .map((id) => new mongoose.Types.ObjectId(id));
    conv.groupJoinRequests = (Array.isArray(conv.groupJoinRequests) ? conv.groupJoinRequests : []).filter(
      (r: any) => String(r.userId) !== meId
    );

    const joinText = `${me?.name || 'Member'} joined the group`;
    const sysMsg: any = await DirectMessage.create({
      conversationId: conv._id,
      senderUserId: req.user!._id,
      recipientUserId: null,
      messageType: 'system',
      text: joinText,
      reactions: [],
      deletedForUserIds: [],
      deliveredAt: now,
      seenAt: now,
    });

    const nextUnread = { ...(conv.unreadByUser || {}), [meId]: 0 };
    const nextDeleted = { ...(conv.deletedForUser || {}) };
    delete nextDeleted[meId];

    conv.deletedForUser = nextDeleted;
    conv.unreadByUser = nextUnread;
    conv.lastReadAtByUser = { ...(conv.lastReadAtByUser || {}), [meId]: nowIso };
    conv.lastMessageText = joinText;
    conv.lastMessageType = 'system';
    conv.lastMessageSenderId = req.user!._id;
    conv.lastMessageAt = now;
    conv.markModified?.('invitedUserIds');
    conv.markModified?.('groupInvites');
    conv.markModified?.('pendingApprovalUserIds');
    conv.markModified?.('groupJoinRequests');
    conv.markModified?.('deletedForUser');
    conv.markModified?.('unreadByUser');
    conv.markModified?.('lastReadAtByUser');
    await conv.save();

    const plain = conv.toObject ? conv.toObject() : conv;
    const userMap = await loadConversationUserMap([plain]);
    const participantList = idStrings(plain.participantIds);
    const serializedMsg = serializeMessage(sysMsg, userMap);

    emitDirectChatEvent({ userIds: participantList, conversationId: convId }, 'dm:message', {
      conversationId: convId,
      message: serializedMsg,
      senderName: me?.name || 'MaidanLive User',
      conversationStatus: 'ACTIVE',
      lastMessageText: joinText,
      lastMessageType: 'system',
      lastMessageAt: nowIso,
      unreadByUser: nextUnread,
      shouldNotifyPeer: false,
    });
    emitDirectChatEvent({ userIds: participantList, conversationId: convId }, 'dm:group-updated', {
      conversationId: convId,
    });
    await emitUnreadUpdates([meId]);

    res.json({ ok: true, conversation: serializeConversation(plain, meId, userMap, true) });
  } catch (err) {
    console.error('[DirectChat] Accept group invite error:', err);
    res.status(500).json({ message: 'Failed to join group.' });
  }
});

router.post('/messages/conversations/:id/group/decline-invite', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !isGroupConv(conv) || !isInvited(conv, meId)) {
      res.status(404).json({ message: 'Group invite not found.' });
      return;
    }

    conv.invitedUserIds = idStrings(conv.invitedUserIds)
      .filter((id) => id !== meId)
      .map((id) => new mongoose.Types.ObjectId(id));
    conv.groupInvites = (Array.isArray(conv.groupInvites) ? conv.groupInvites : []).filter(
      (inv: any) => String(inv.userId) !== meId
    );
    conv.markModified?.('invitedUserIds');
    conv.markModified?.('groupInvites');
    await conv.save();

    emitDirectChatEvent(
      { userIds: idStrings(conv.participantIds), conversationId: convId },
      'dm:group-updated',
      { conversationId: convId }
    );
    await emitUnreadUpdates([meId]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[DirectChat] Decline group invite error:', err);
    res.status(500).json({ message: 'Failed to decline group invite.' });
  }
});

// Update group info and permissions
router.patch('/messages/conversations/:id/group', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !isGroupConv(conv) || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Group not found.' });
      return;
    }

    const admin = isGroupAdmin(conv, meId);
    const settings = normalizeGroupSettings(conv.groupSettings);
    const canEditInfo = admin || settings.editInfoPermission === 'all';
    if (!canEditInfo) {
      res.status(403).json({ message: 'Only group admins can edit group details.' });
      return;
    }

    const me: any = await User.findById(meId).select('name').lean();
    let changedSummary = '';
    const prevGroupAvatarUrl = String(conv.groupAvatarUrl || '');

    if (typeof req.body.name === 'string') {
      const nextName = sanitizeText(req.body.name, 80);
      if (nextName.length < 2) {
        res.status(400).json({ message: 'Group name must be at least 2 characters.' });
        return;
      }
      if (nextName !== conv.groupName) {
        conv.groupName = nextName;
        changedSummary = `${me?.name || 'Member'} renamed the group to "${nextName}"`;
      }
    }
    if (typeof req.body.description === 'string') {
      conv.groupDescription = sanitizeText(req.body.description, 320);
    }
    if (typeof req.body.avatarUrl === 'string') {
      conv.groupAvatarUrl = req.body.avatarUrl ? sanitizeImageUrl(req.body.avatarUrl) : '';
      if (!changedSummary) {
        changedSummary = `${me?.name || 'Member'} updated the group photo`;
      }
    }
    if (req.body.settings && typeof req.body.settings === 'object') {
      if (!admin) {
        res.status(403).json({ message: 'Only group admins can change group permissions.' });
        return;
      }
      conv.groupSettings = normalizeGroupSettings(req.body.settings, settings);
      conv.markModified?.('groupSettings');
    }

    const now = new Date();
    const nowIso = now.toISOString();
    let sysMsg: any = null;
    if (changedSummary) {
      sysMsg = await DirectMessage.create({
        conversationId: conv._id,
        senderUserId: req.user!._id,
        recipientUserId: null,
        messageType: 'system',
        text: changedSummary,
        reactions: [],
        deletedForUserIds: [],
        deliveredAt: now,
        seenAt: now,
      });
      conv.lastMessageText = changedSummary;
      conv.lastMessageType = 'system';
      conv.lastMessageSenderId = req.user!._id;
      conv.lastMessageAt = now;
    }

    await conv.save();
    if (
      typeof req.body.avatarUrl === 'string' &&
      prevGroupAvatarUrl &&
      prevGroupAvatarUrl !== (conv.groupAvatarUrl || '')
    ) {
      void cleanupReplacedMediaUrl({
        prevUrl: prevGroupAvatarUrl,
        nextUrl: conv.groupAvatarUrl || '',
        resourceType: 'image',
      });
    }
    const plain = conv.toObject ? conv.toObject() : conv;
    const userMap = await loadConversationUserMap([plain]);
    const participantList = idStrings(plain.participantIds);

    if (sysMsg) {
      emitDirectChatEvent({ userIds: participantList, conversationId: convId }, 'dm:message', {
        conversationId: convId,
        message: serializeMessage(sysMsg, userMap),
        senderName: me?.name || 'MaidanLive User',
        conversationStatus: 'ACTIVE',
        lastMessageText: conv.lastMessageText,
        lastMessageType: 'system',
        lastMessageAt: nowIso,
        unreadByUser: conv.unreadByUser || {},
        shouldNotifyPeer: false,
      });
    }
    emitDirectChatEvent({ userIds: participantList, conversationId: convId }, 'dm:group-updated', {
      conversationId: convId,
    });

    res.json({ conversation: serializeConversation(plain, meId, userMap, true) });
  } catch (err) {
    console.error('[DirectChat] Update group error:', err);
    res.status(500).json({ message: 'Failed to update group.' });
  }
});

// Invite users to an existing group (requires their acceptance to join)
router.post('/messages/conversations/:id/group/invites', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !isGroupConv(conv) || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Group not found.' });
      return;
    }

    const settings = normalizeGroupSettings(conv.groupSettings);
    if (!isGroupAdmin(conv, meId) && settings.addMemberPermission !== 'all') {
      res.status(403).json({ message: 'Only group admins can invite new members.' });
      return;
    }

    const candidateIds: string[] = Array.isArray(req.body.userIds)
      ? Array.from(
          new Set<string>(
            req.body.userIds
              .map((id: any) => String(id || '').trim())
              .filter((id: string) => mongoose.Types.ObjectId.isValid(id))
          )
        ).slice(0, 30)
      : [];

    const existingMemberSet = new Set(idStrings(conv.participantIds));
    const existingInviteSet = new Set(idStrings(conv.invitedUserIds));
    const freshIds = candidateIds.filter(
      (id) => !existingMemberSet.has(id) && !existingInviteSet.has(id)
    );

    if (freshIds.length === 0) {
      const plain = conv.toObject ? conv.toObject() : conv;
      const userMap = await loadConversationUserMap([plain]);
      res.json({
        invitedCount: 0,
        conversation: serializeConversation(plain, meId, userMap, true),
      });
      return;
    }

    const me: any = await User.findById(meId).select('name blockedUserIds').lean();
    const myBlocked = new Set(idStrings(me?.blockedUserIds));
    const targetUsers = await User.find({ _id: { $in: freshIds }, isActive: true })
      .select('name username avatarUrl blockedUserIds suspendedUntil')
      .lean();

    const eligible = targetUsers.filter((u: any) => {
      const uid = String(u._id);
      if (myBlocked.has(uid)) return false;
      if ((u.blockedUserIds || []).some((bid: any) => String(bid) === meId)) return false;
      if (u.suspendedUntil && new Date(u.suspendedUntil).getTime() > Date.now()) return false;
      return true;
    });

    const nowIso = new Date().toISOString();
    conv.invitedUserIds = [
      ...(conv.invitedUserIds || []),
      ...eligible.map((u: any) => new mongoose.Types.ObjectId(String(u._id))),
    ];
    conv.groupInvites = [
      ...(Array.isArray(conv.groupInvites) ? conv.groupInvites : []),
      ...eligible.map((u: any) => ({
        userId: String(u._id),
        invitedByUserId: meId,
        createdAt: nowIso,
      })),
    ];
    conv.markModified?.('invitedUserIds');
    conv.markModified?.('groupInvites');
    await conv.save();

    const newInviteeIds = eligible.map((u: any) => String(u._id));
    for (const u of eligible) {
      const uid = String(u._id);
      notifyUser({
        userId: uid,
        type: 'GROUP_INVITE',
        title: `Team invite: ${conv.groupName}`,
        message: `${me?.name || 'Someone'} invited you to join "${conv.groupName}". Tap to respond.`,
        entityType: 'DirectConversation',
        entityId: convId,
        link: `/messages/${convId}`,
        dedupeKey: `group-invite-${convId}-${uid}-${Date.now()}`,
        metadata: { conversationId: convId, groupName: conv.groupName || '' },
      }).catch(() => {});
    }

    if (newInviteeIds.length > 0) {
      emitDirectChatEvent({ userIds: newInviteeIds }, 'dm:group-invite', {
        conversationId: convId,
        groupName: conv.groupName || '',
        invitedByName: me?.name || 'MaidanLive User',
      });
      await emitUnreadUpdates(newInviteeIds);
    }

    emitDirectChatEvent(
      { userIds: idStrings(conv.participantIds), conversationId: convId },
      'dm:group-updated',
      { conversationId: convId }
    );

    const plain = conv.toObject ? conv.toObject() : conv;
    const userMap = await loadConversationUserMap([plain]);
    res.json({
      invitedCount: eligible.length,
      conversation: serializeConversation(plain, meId, userMap, true),
    });
  } catch (err) {
    console.error('[DirectChat] Invite to group error:', err);
    res.status(500).json({ message: 'Failed to invite members.' });
  }
});

// Cancel a pending group invite (Admin or inviter)
router.delete('/messages/conversations/:id/group/invites/:userId', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const targetId = String(req.params.userId || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !isGroupConv(conv) || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Group not found.' });
      return;
    }

    const inviteMeta = (Array.isArray(conv.groupInvites) ? conv.groupInvites : []).find(
      (inv: any) => String(inv.userId) === targetId
    );
    if (!isGroupAdmin(conv, meId) && String(inviteMeta?.invitedByUserId || '') !== meId) {
      res.status(403).json({ message: 'Only admins can cancel this invite.' });
      return;
    }

    conv.invitedUserIds = idStrings(conv.invitedUserIds)
      .filter((id) => id !== targetId)
      .map((id) => new mongoose.Types.ObjectId(id));
    conv.groupInvites = (Array.isArray(conv.groupInvites) ? conv.groupInvites : []).filter(
      (inv: any) => String(inv.userId) !== targetId
    );
    conv.markModified?.('invitedUserIds');
    conv.markModified?.('groupInvites');
    await conv.save();

    emitDirectChatEvent(
      { userIds: idStrings(conv.participantIds), conversationId: convId },
      'dm:group-updated',
      { conversationId: convId }
    );
    await emitUnreadUpdates([targetId]);

    const plain = conv.toObject ? conv.toObject() : conv;
    const userMap = await loadConversationUserMap([plain]);
    res.json({ conversation: serializeConversation(plain, meId, userMap, true) });
  } catch (err) {
    console.error('[DirectChat] Cancel group invite error:', err);
    res.status(500).json({ message: 'Failed to cancel invite.' });
  }
});

// Reset group invite link (Admin only)
router.post('/messages/conversations/:id/group/invite-link/reset', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !isGroupConv(conv) || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Group not found.' });
      return;
    }
    if (!isGroupAdmin(conv, meId)) {
      res.status(403).json({ message: 'Only group admins can reset the invite link.' });
      return;
    }
    conv.groupInviteToken = generateGroupInviteToken();
    await conv.save();

    emitDirectChatEvent(
      { userIds: idStrings(conv.participantIds), conversationId: convId },
      'dm:group-updated',
      { conversationId: convId }
    );
    res.json({ inviteToken: conv.groupInviteToken });
  } catch (err) {
    console.error('[DirectChat] Reset invite link error:', err);
    res.status(500).json({ message: 'Failed to reset invite link.' });
  }
});

// Approve or Reject pending link-join request (Admin only)
router.post('/messages/conversations/:id/group/requests/:userId', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const targetId = String(req.params.userId || '').trim();
    const action = String(req.body.action || '').toUpperCase();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !isGroupConv(conv) || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Group not found.' });
      return;
    }
    if (!isGroupAdmin(conv, meId)) {
      res.status(403).json({ message: 'Only group admins can review join requests.' });
      return;
    }
    if (action !== 'APPROVE' && action !== 'REJECT') {
      res.status(400).json({ message: 'Action must be APPROVE or REJECT.' });
      return;
    }

    conv.pendingApprovalUserIds = idStrings(conv.pendingApprovalUserIds)
      .filter((id) => id !== targetId)
      .map((id) => new mongoose.Types.ObjectId(id));
    conv.groupJoinRequests = (Array.isArray(conv.groupJoinRequests) ? conv.groupJoinRequests : []).filter(
      (r: any) => String(r.userId) !== targetId
    );
    conv.markModified?.('pendingApprovalUserIds');
    conv.markModified?.('groupJoinRequests');

    if (action === 'APPROVE' && mongoose.Types.ObjectId.isValid(targetId) && !isParticipant(conv, targetId)) {
      const targetUser: any = await User.findById(targetId).select('name isActive').lean();
      if (targetUser?.isActive) {
        const now = new Date();
        const nowIso = now.toISOString();
        conv.participantIds = [...(conv.participantIds || []), new mongoose.Types.ObjectId(targetId)];
        const msgText = `${targetUser.name} was approved to join the group`;
        const sysMsg: any = await DirectMessage.create({
          conversationId: conv._id,
          senderUserId: req.user!._id,
          recipientUserId: null,
          messageType: 'system',
          text: msgText,
          reactions: [],
          deletedForUserIds: [],
          deliveredAt: now,
          seenAt: now,
        });
        conv.unreadByUser = { ...(conv.unreadByUser || {}), [targetId]: 0 };
        conv.lastMessageText = msgText;
        conv.lastMessageType = 'system';
        conv.lastMessageSenderId = req.user!._id;
        conv.lastMessageAt = now;
        conv.markModified?.('unreadByUser');
        await conv.save();

        const plain = conv.toObject ? conv.toObject() : conv;
        const userMap = await loadConversationUserMap([plain]);
        const participantList = idStrings(plain.participantIds);

        notifyUser({
          userId: targetId,
          type: 'GROUP_JOIN_APPROVED',
          title: `Joined ${conv.groupName}`,
          message: `An admin approved your request to join "${conv.groupName}".`,
          entityType: 'DirectConversation',
          entityId: convId,
          link: `/messages/${convId}`,
          dedupeKey: `group-join-approved-${convId}-${targetId}-${Date.now()}`,
        }).catch(() => {});

        emitDirectChatEvent({ userIds: participantList, conversationId: convId }, 'dm:message', {
          conversationId: convId,
          message: serializeMessage(sysMsg, userMap),
          senderName: targetUser.name,
          conversationStatus: 'ACTIVE',
          lastMessageText: msgText,
          lastMessageType: 'system',
          lastMessageAt: nowIso,
          unreadByUser: conv.unreadByUser || {},
          shouldNotifyPeer: false,
        });
        emitDirectChatEvent({ userIds: participantList, conversationId: convId }, 'dm:group-updated', {
          conversationId: convId,
        });
        await emitUnreadUpdates([targetId]);

        res.json({ ok: true, conversation: serializeConversation(plain, meId, userMap, true) });
        return;
      }
    }

    await conv.save();
    emitDirectChatEvent(
      { userIds: idStrings(conv.participantIds), conversationId: convId },
      'dm:group-updated',
      { conversationId: convId }
    );
    const plain = conv.toObject ? conv.toObject() : conv;
    const userMap = await loadConversationUserMap([plain]);
    res.json({ ok: true, conversation: serializeConversation(plain, meId, userMap, true) });
  } catch (err) {
    console.error('[DirectChat] Review group request error:', err);
    res.status(500).json({ message: 'Failed to process join request.' });
  }
});

// Promote / Demote member role (Admin only)
router.post('/messages/conversations/:id/group/members/:userId/role', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const targetId = String(req.params.userId || '').trim();
    const role = String(req.body.role || '').toUpperCase();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !isGroupConv(conv) || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Group not found.' });
      return;
    }
    if (!isGroupAdmin(conv, meId)) {
      res.status(403).json({ message: 'Only group admins can manage roles.' });
      return;
    }
    if (!isParticipant(conv, targetId)) {
      res.status(404).json({ message: 'Member not found in group.' });
      return;
    }
    if (conv.creatorUserId && String(conv.creatorUserId) === targetId && role !== 'ADMIN') {
      res.status(400).json({ message: 'Group creator cannot be demoted.' });
      return;
    }

    const adminIds = new Set(idStrings(conv.groupAdminIds));
    if (role === 'ADMIN') adminIds.add(targetId);
    else adminIds.delete(targetId);

    conv.groupAdminIds = Array.from(adminIds).map((id) => new mongoose.Types.ObjectId(id));
    conv.markModified?.('groupAdminIds');
    await conv.save();

    emitDirectChatEvent(
      { userIds: idStrings(conv.participantIds), conversationId: convId },
      'dm:group-updated',
      { conversationId: convId }
    );
    const plain = conv.toObject ? conv.toObject() : conv;
    const userMap = await loadConversationUserMap([plain]);
    res.json({ conversation: serializeConversation(plain, meId, userMap, true) });
  } catch (err) {
    console.error('[DirectChat] Set group role error:', err);
    res.status(500).json({ message: 'Failed to update member role.' });
  }
});

// Remove member from group (Admin only)
router.delete('/messages/conversations/:id/group/members/:userId', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const targetId = String(req.params.userId || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !isGroupConv(conv) || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Group not found.' });
      return;
    }
    if (!isGroupAdmin(conv, meId)) {
      res.status(403).json({ message: 'Only group admins can remove members.' });
      return;
    }
    if (conv.creatorUserId && String(conv.creatorUserId) === targetId) {
      res.status(400).json({ message: 'Cannot remove the group creator.' });
      return;
    }
    if (!isParticipant(conv, targetId)) {
      res.status(404).json({ message: 'Member not found in group.' });
      return;
    }

    const [me, target]: any[] = await Promise.all([
      User.findById(meId).select('name').lean(),
      User.findById(targetId).select('name').lean(),
    ]);
    const now = new Date();
    const nowIso = now.toISOString();

    conv.participantIds = idStrings(conv.participantIds)
      .filter((id) => id !== targetId)
      .map((id) => new mongoose.Types.ObjectId(id));
    conv.groupAdminIds = idStrings(conv.groupAdminIds)
      .filter((id) => id !== targetId)
      .map((id) => new mongoose.Types.ObjectId(id));

    const nextUnread = { ...(conv.unreadByUser || {}) };
    delete nextUnread[targetId];
    conv.unreadByUser = nextUnread;

    const sysText = `${me?.name || 'Admin'} removed ${target?.name || 'a member'}`;
    const sysMsg: any = await DirectMessage.create({
      conversationId: conv._id,
      senderUserId: req.user!._id,
      recipientUserId: null,
      messageType: 'system',
      text: sysText,
      reactions: [],
      deletedForUserIds: [],
      deliveredAt: now,
      seenAt: now,
    });
    conv.lastMessageText = sysText;
    conv.lastMessageType = 'system';
    conv.lastMessageSenderId = req.user!._id;
    conv.lastMessageAt = now;
    conv.markModified?.('participantIds');
    conv.markModified?.('groupAdminIds');
    conv.markModified?.('unreadByUser');
    await conv.save();

    const plain = conv.toObject ? conv.toObject() : conv;
    const userMap = await loadConversationUserMap([plain]);
    const remaining = idStrings(plain.participantIds);

    emitDirectChatEvent({ userIds: remaining, conversationId: convId }, 'dm:message', {
      conversationId: convId,
      message: serializeMessage(sysMsg, userMap),
      senderName: me?.name || 'Admin',
      conversationStatus: 'ACTIVE',
      lastMessageText: sysText,
      lastMessageType: 'system',
      lastMessageAt: nowIso,
      unreadByUser: nextUnread,
      shouldNotifyPeer: false,
    });
    emitDirectChatEvent({ userIds: remaining, conversationId: convId }, 'dm:group-updated', {
      conversationId: convId,
    });
    emitDirectChatEvent({ userIds: [targetId], conversationId: convId }, 'dm:group-removed', {
      conversationId: convId,
    });
    await emitUnreadUpdates([targetId]);

    res.json({ conversation: serializeConversation(plain, meId, userMap, true) });
  } catch (err) {
    console.error('[DirectChat] Remove group member error:', err);
    res.status(500).json({ message: 'Failed to remove member.' });
  }
});

// Leave a group
router.post('/messages/conversations/:id/group/leave', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !isGroupConv(conv) || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Group not found.' });
      return;
    }

    const me: any = await User.findById(meId).select('name').lean();
    const remainingIds = idStrings(conv.participantIds).filter((id) => id !== meId);

    if (remainingIds.length === 0) {
      const inviteeIds = idStrings(conv.invitedUserIds);
      const msgsToClean: any[] = await DirectMessage.find({
        conversationId: convId,
        messageType: { $in: ['image', 'video', 'audio'] },
      })
        .select('_id messageType mediaUrl mediaPublicId thumbnailUrl')
        .lean();
      const groupAvatarToClean = String(conv.groupAvatarUrl || '');
      await DirectMessage.deleteMany({ conversationId: convId });
      await DirectConversation.deleteOne({ _id: convId });
      if (msgsToClean.length > 0) {
        void cleanupDirectMessagesMedia(
          msgsToClean,
          msgsToClean.map((m) => String(m._id))
        );
      }
      if (groupAvatarToClean) {
        void deleteStoredCommunityMedia({ url: groupAvatarToClean, resourceType: 'image' }).catch(
          () => false
        );
      }
      emitDirectChatEvent({ userIds: [meId, ...inviteeIds], conversationId: convId }, 'dm:group-removed', {
        conversationId: convId,
      });
      await emitUnreadUpdates([meId, ...inviteeIds]);
      res.json({ ok: true, disbanded: true });
      return;
    }

    let nextAdmins = idStrings(conv.groupAdminIds).filter((id) => id !== meId);
    if (nextAdmins.length === 0) {
      nextAdmins = [remainingIds[0]];
    }
    if (conv.creatorUserId && String(conv.creatorUserId) === meId) {
      conv.creatorUserId = new mongoose.Types.ObjectId(nextAdmins[0]);
    }

    const now = new Date();
    const nowIso = now.toISOString();
    conv.participantIds = remainingIds.map((id) => new mongoose.Types.ObjectId(id));
    conv.groupAdminIds = nextAdmins.map((id) => new mongoose.Types.ObjectId(id));

    const nextUnread = { ...(conv.unreadByUser || {}) };
    delete nextUnread[meId];
    conv.unreadByUser = nextUnread;

    const sysText = `${me?.name || 'Member'} left the group`;
    const sysMsg: any = await DirectMessage.create({
      conversationId: conv._id,
      senderUserId: req.user!._id,
      recipientUserId: null,
      messageType: 'system',
      text: sysText,
      reactions: [],
      deletedForUserIds: [],
      deliveredAt: now,
      seenAt: now,
    });
    conv.lastMessageText = sysText;
    conv.lastMessageType = 'system';
    conv.lastMessageSenderId = req.user!._id;
    conv.lastMessageAt = now;
    conv.markModified?.('participantIds');
    conv.markModified?.('groupAdminIds');
    conv.markModified?.('unreadByUser');
    await conv.save();

    const plain = conv.toObject ? conv.toObject() : conv;
    const userMap = await loadConversationUserMap([plain]);

    emitDirectChatEvent({ userIds: remainingIds, conversationId: convId }, 'dm:message', {
      conversationId: convId,
      message: serializeMessage(sysMsg, userMap),
      senderName: me?.name || 'Member',
      conversationStatus: 'ACTIVE',
      lastMessageText: sysText,
      lastMessageType: 'system',
      lastMessageAt: nowIso,
      unreadByUser: nextUnread,
      shouldNotifyPeer: false,
    });
    emitDirectChatEvent({ userIds: remainingIds, conversationId: convId }, 'dm:group-updated', {
      conversationId: convId,
    });
    emitDirectChatEvent({ userIds: [meId], conversationId: convId }, 'dm:group-removed', {
      conversationId: convId,
    });
    await emitUnreadUpdates([meId]);

    res.json({ ok: true, disbanded: false });
  } catch (err) {
    console.error('[DirectChat] Leave group error:', err);
    res.status(500).json({ message: 'Failed to leave group.' });
  }
});

// Disband group permanently (Admin / Creator only)
router.delete('/messages/conversations/:id/group', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId).lean()
      : null;
    if (!conv || !isGroupConv(conv) || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Group not found.' });
      return;
    }
    if (!isGroupAdmin(conv, meId)) {
      res.status(403).json({ message: 'Only group admins can disband this group.' });
      return;
    }

    const notifyTargets = Array.from(
      new Set([...idStrings(conv.participantIds), ...idStrings(conv.invitedUserIds)])
    );
    const msgsToClean: any[] = await DirectMessage.find({
      conversationId: convId,
      messageType: { $in: ['image', 'video', 'audio'] },
    })
      .select('_id messageType mediaUrl mediaPublicId thumbnailUrl')
      .lean();
    await DirectMessage.deleteMany({ conversationId: convId });
    await DirectConversation.deleteOne({ _id: convId });
    if (msgsToClean.length > 0) {
      void cleanupDirectMessagesMedia(
        msgsToClean,
        msgsToClean.map((m) => String(m._id))
      );
    }
    if (conv.groupAvatarUrl) {
      void deleteStoredCommunityMedia({ url: conv.groupAvatarUrl, resourceType: 'image' }).catch(
        () => false
      );
    }

    emitDirectChatEvent({ userIds: notifyTargets, conversationId: convId }, 'dm:group-removed', {
      conversationId: convId,
    });
    await emitUnreadUpdates(notifyTargets);
    res.json({ ok: true });
  } catch (err) {
    console.error('[DirectChat] Disband group error:', err);
    res.status(500).json({ message: 'Failed to disband group.' });
  }
});

// Pin / unpin a message in a conversation
router.post('/messages/conversations/:id/messages/:messageId/pin', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const messageId = String(req.params.messageId || '').trim();
    const meId = String(req.user!._id);
    if (!mongoose.Types.ObjectId.isValid(convId) || !mongoose.Types.ObjectId.isValid(messageId)) {
      res.status(400).json({ message: 'Invalid conversation or message ID.' });
      return;
    }
    const conv: any = await DirectConversation.findById(convId);
    if (!conv || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Conversation not found.' });
      return;
    }
    if (isGroupConv(conv) && !isGroupAdmin(conv, meId)) {
      res.status(403).json({ message: 'Only group admins can pin or unpin messages.' });
      return;
    }

    const msg: any = await DirectMessage.findOne({ _id: messageId, conversationId: conv._id, isDeleted: { $ne: true } }).lean();
    if (!msg) {
      res.status(404).json({ message: 'Message not found.' });
      return;
    }

    const currentlyPinned = String(conv.pinnedMessageId || '') === messageId;
    if (currentlyPinned || req.body?.unpin === true) {
      conv.pinnedMessageId = null;
      conv.pinnedMessageSnapshot = null;
    } else {
      const senderDoc: any = await User.findById(msg.senderUserId).select('name').lean();
      conv.pinnedMessageId = msg._id;
      conv.pinnedMessageSnapshot = {
        id: String(msg._id),
        senderUserId: String(msg.senderUserId),
        senderName: senderDoc?.name || 'Member',
        messageType: msg.messageType || 'text',
        text: messageSummaryLabel(msg, true),
      };
    }
    conv.markModified?.('pinnedMessageSnapshot');
    await conv.save();

    emitDirectChatEvent(
      { userIds: idStrings(conv.participantIds), conversationId: convId },
      'dm:group-updated',
      { conversationId: convId }
    );
    res.json({ ok: true, pinnedMessage: conv.pinnedMessageSnapshot || null });
  } catch (err) {
    console.error('[DirectChat] Pin message error:', err);
    res.status(500).json({ message: 'Failed to pin message.' });
  }
});

// Load conversation messages
router.get('/messages/conversations/:id/messages', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId).lean()
      : null;

    if (!conv) {
      res.status(404).json({ message: 'Conversation not found.' });
      return;
    }

    const member = isParticipant(conv, meId);
    const invited = isGroupConv(conv) && !member && isInvited(conv, meId);
    if (!member && !invited) {
      res.status(404).json({ message: 'Conversation not found.' });
      return;
    }

    const convUserMap = await loadConversationUserMap([conv]);

    // Pending group invitees only see group overview & Accept/Decline banner before joining
    if (invited) {
      res.json({
        conversation: serializeConversation(conv, meId, convUserMap, false),
        messages: [],
      });
      return;
    }

    const rawMessages: any[] = await DirectMessage.find({
      conversationId: convId,
      isDeleted: { $ne: true },
    })
      .sort({ createdAt: 1 })
      .limit(250)
      .lean();

    const clearedAtIso = conv.clearedAtByUser?.[meId];
    const clearedAtMs = clearedAtIso ? new Date(clearedAtIso).getTime() : 0;

    const messages = rawMessages.filter((m) => {
      if (Array.isArray(m.deletedForUserIds) && m.deletedForUserIds.includes(meId)) {
        return false;
      }
      if (clearedAtMs > 0 && new Date(m.createdAt).getTime() <= clearedAtMs) {
        return false;
      }
      return true;
    });

    const extraUserIdSet = new Set<string>();
    for (const m of messages) {
      const sid = String(m.senderUserId);
      if (!convUserMap.has(sid)) extraUserIdSet.add(sid);
      if (Array.isArray(m.reactions)) {
        for (const r of m.reactions) {
          const rid = String(r?.userId || '');
          if (rid && !convUserMap.has(rid)) extraUserIdSet.add(rid);
        }
      }
    }
    const extraUserIds = Array.from(extraUserIdSet).filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (extraUserIds.length > 0) {
      const extraUsers = await User.find({ _id: { $in: extraUserIds } })
        .select('name username avatarUrl')
        .lean();
      for (const u of extraUsers as any[]) {
        convUserMap.set(String(u._id), u);
      }
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const undeliveredMsgs = messages.filter(
      (m) =>
        String(m.senderUserId) !== meId &&
        (!m.deliveredAt || !m.deliveredByUser?.[meId])
    );
    if (undeliveredMsgs.length > 0) {
      const undeliveredIds = undeliveredMsgs.map((m) => m._id);
      const docsToMark: any[] = await DirectMessage.find({ _id: { $in: undeliveredIds } }).limit(250);
      await Promise.all(
        docsToMark.map(async (doc) => {
          const nextDelivered = { ...(doc.deliveredByUser || {}) };
          if (!nextDelivered[meId]) {
            nextDelivered[meId] = nowIso;
          }
          doc.deliveredByUser = nextDelivered;
          doc.markModified?.('deliveredByUser');
          if (!doc.deliveredAt) {
            doc.deliveredAt = now;
          }
          await doc.save();
        })
      );
    }

    const serializedMessages = messages.map((m) => {
      if (String(m.senderUserId) !== meId && (!m.deliveredAt || !m.deliveredByUser?.[meId])) {
        return serializeMessage(
          {
            ...m,
            deliveredAt: m.deliveredAt || now,
            deliveredByUser: { ...(m.deliveredByUser || {}), [meId]: m.deliveredByUser?.[meId] || nowIso },
          },
          convUserMap
        );
      }
      return serializeMessage(m, convUserMap);
    });
    const hydratedMessages = await hydrateDmMessagesAvailability(serializedMessages, meId);

    res.json({
      conversation: serializeConversation(conv, meId, convUserMap, true),
      messages: hydratedMessages,
    });
  } catch (err) {
    console.error('[DirectChat] Messages list error:', err);
    res.status(500).json({ message: 'Failed to load conversation messages.' });
  }
});

type ShareableCardMessageType =
  | 'shared_huddle'
  | 'story_reshare'
  | 'shared_post'
  | 'post_share'
  | 'shared_reel'
  | 'shared_match'
  | 'shared_tournament'
  | 'shared_academy'
  | 'shared_player'
  | 'group_invite';

async function buildVerifiedSharedPayload(
  messageType: ShareableCardMessageType,
  rawPayload: any,
  meId: string
): Promise<{ ok: true; payload: Record<string, any>; summaryText: string } | { ok: false; status: number; message: string }> {
  if (!rawPayload || typeof rawPayload !== 'object') {
    return { ok: false, status: 400, message: 'Shared content reference is required.' };
  }

  if (messageType === 'shared_huddle' || messageType === 'story_reshare') {
    const huddleId = String(rawPayload.huddleId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(huddleId)) {
      return { ok: false, status: 400, message: 'Valid Huddle ID is required.' };
    }
    const h: any = await Huddle.findById(huddleId).lean();
    if (!h || h.isDeleted || h.isHidden || h.cleanupStatus !== 'active') {
      return { ok: false, status: 404, message: 'This Huddle is no longer available.' };
    }
    const authorId = String(h.authorUserId);
    const author: any = await User.findById(authorId)
      .select('name username avatarUrl isActive isPrivateProfile blockedUserIds')
      .lean();
    if (!author || !author.isActive) {
      return { ok: false, status: 404, message: 'Huddle author is unavailable.' };
    }
    if (authorId !== meId) {
      if ((author.blockedUserIds || []).some((id: any) => String(id) === meId)) {
        return { ok: false, status: 403, message: 'Cannot share this Huddle.' };
      }
      if (h.privacy === 'team_only') {
        const [teamOwn, mem] = h.teamId
          ? await Promise.all([
              Team.findOne({ _id: h.teamId, createdBy: meId }).select('_id').lean(),
              TeamMembership.findOne({ teamId: h.teamId, userId: meId, status: 'APPROVED' }).select('_id').lean(),
            ])
          : [null, null];
        if (!teamOwn && !mem) {
          return { ok: false, status: 403, message: 'You cannot share a team-only Huddle you are not in.' };
        }
      } else if (h.privacy === 'followers' || author.isPrivateProfile) {
        const follows = await UserFollow.findOne({
          followerUserId: meId,
          followingUserId: authorId,
          status: 'ACCEPTED',
        }).lean();
        if (!follows) {
          return { ok: false, status: 403, message: 'Cannot share a private Huddle you do not follow.' };
        }
      }
    }

    return {
      ok: true,
      summaryText: 'Shared a Huddle',
      payload: {
        kind: 'huddle',
        huddleId: String(h._id),
        authorUserId: authorId,
        authorName: author.name || 'Athlete',
        authorUsername: author.username || '',
        authorAvatarUrl: author.avatarUrl || '',
        mediaType: h.mediaType,
        mediaUrl: h.mediaUrl || '',
        thumbnailUrl:
          h.thumbnailUrl || (h.mediaType === 'video' ? deriveServerVideoThumbnailUrl(h.mediaUrl) : ''),
        caption: h.caption || '',
        textCard: h.textCard || null,
        sportType: h.sportType || '',
        mediaWidth: h.mediaWidth ?? null,
        mediaHeight: h.mediaHeight ?? null,
        aspectRatio: h.aspectRatio || (h.mediaType === 'text' ? '9:16' : ''),
        expiresAt: h.expiresAt,
      },
    };
  }

  if (messageType === 'shared_post' || messageType === 'post_share') {
    const postId = String(rawPayload.postId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return { ok: false, status: 400, message: 'Valid post ID is required.' };
    }
    const postDoc: any = await SocialPost.findById(postId);
    if (!postDoc || postDoc.isDeleted || postDoc.isHidden || postDoc.approvalStatus === 'REJECTED') {
      return { ok: false, status: 404, message: 'This post is no longer available.' };
    }
    const authorId = String(postDoc.authorUserId);
    const author: any = await User.findById(authorId)
      .select('name username avatarUrl isActive isPrivateProfile blockedUserIds')
      .lean();
    if (!author || !author.isActive) {
      return { ok: false, status: 404, message: 'Post author is unavailable.' };
    }
    if (authorId !== meId) {
      if ((author.blockedUserIds || []).some((id: any) => String(id) === meId)) {
        return { ok: false, status: 403, message: 'Cannot share this post.' };
      }
      if (author.isPrivateProfile) {
        const follows = await UserFollow.findOne({
          followerUserId: meId,
          followingUserId: authorId,
          status: 'ACCEPTED',
        }).lean();
        if (!follows) {
          return { ok: false, status: 403, message: 'Cannot share a private post you do not follow.' };
        }
      }
    }

    let linkedLabel = '';
    if (postDoc.linkedTournamentId) {
      const tr: any = await Tournament.findById(postDoc.linkedTournamentId).select('name').lean();
      if (tr?.name) linkedLabel = `Tournament · ${tr.name}`;
    } else if (postDoc.linkedAcademyId) {
      const ac: any = await Academy.findById(postDoc.linkedAcademyId).select('name').lean();
      if (ac?.name) linkedLabel = `Academy · ${ac.name}`;
    } else if (postDoc.linkedTeamId) {
      const tm: any = await Team.findById(postDoc.linkedTeamId).select('name').lean();
      if (tm?.name) linkedLabel = `Team · ${tm.name}`;
    }

    postDoc.sharesCount = Number(postDoc.sharesCount || 0) + 1;
    await postDoc.save();
    emitCommunityEvent('community:post:shared', { postId, sharesCount: postDoc.sharesCount });

    return {
      ok: true,
      summaryText: 'Shared a post',
      payload: {
        kind: 'post',
        postId: String(postDoc._id),
        authorUserId: authorId,
        authorName: author.name || 'Athlete',
        authorUsername: author.username || '',
        authorAvatarUrl: author.avatarUrl || '',
        category: postDoc.category || 'SPORTS_POST',
        sportType: postDoc.sportType || '',
        caption: String(postDoc.caption || '').slice(0, 500),
        location: postDoc.location || '',
        mediaItems: Array.isArray(postDoc.mediaItems)
          ? postDoc.mediaItems.slice(0, 4).map((m: any) => ({
              type: m.type === 'video' ? 'video' : 'image',
              url: m.url || '',
              thumbnailUrl:
                m.thumbnailUrl || (m.type === 'video' ? deriveServerVideoThumbnailUrl(m.url) : ''),
              durationSeconds: m.durationSeconds ?? null,
              width: m.width ?? null,
              height: m.height ?? null,
            }))
          : [],
        linkedLabel,
        likesCount: Number(postDoc.likesCount || 0),
        commentsCount: Number(postDoc.commentsCount || 0),
        createdAt: postDoc.createdAt,
      },
    };
  }

  if (messageType === 'shared_reel') {
    const reelId = String(rawPayload.reelId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(reelId)) {
      return { ok: false, status: 400, message: 'Valid Skill ID is required.' };
    }
    const reelDoc: any = await Reel.findById(reelId);
    if (!reelDoc || reelDoc.isDeleted || reelDoc.isHidden) {
      return { ok: false, status: 404, message: 'This Skill is no longer available.' };
    }
    const authorId = String(reelDoc.authorUserId);
    const author: any = await User.findById(authorId)
      .select('name username avatarUrl isActive isPrivateProfile blockedUserIds')
      .lean();
    if (!author || !author.isActive) {
      return { ok: false, status: 404, message: 'Skill creator is unavailable.' };
    }
    if (authorId !== meId) {
      if ((author.blockedUserIds || []).some((id: any) => String(id) === meId)) {
        return { ok: false, status: 403, message: 'Cannot share this Skill.' };
      }
      if (author.isPrivateProfile) {
        const follows = await UserFollow.findOne({
          followerUserId: meId,
          followingUserId: authorId,
          status: 'ACCEPTED',
        }).lean();
        if (!follows) {
          return { ok: false, status: 403, message: 'Cannot share a private Skill you do not follow.' };
        }
      }
    }

    reelDoc.sharesCount = Number(reelDoc.sharesCount || 0) + 1;
    await reelDoc.save();
    emitCommunityEvent('community:reel:shared', { reelId, sharesCount: reelDoc.sharesCount });

    return {
      ok: true,
      summaryText: 'Shared a Skill',
      payload: {
        kind: 'reel',
        reelId: String(reelDoc._id),
        authorUserId: authorId,
        authorName: author.name || 'Athlete',
        authorUsername: author.username || '',
        authorAvatarUrl: author.avatarUrl || '',
        caption: String(reelDoc.caption || '').slice(0, 500),
        sportType: reelDoc.sportType || '',
        playbackUrl: reelDoc.playbackUrl || '',
        thumbnailUrl:
          reelDoc.thumbnailUrl ||
          deriveServerVideoThumbnailUrl(reelDoc.playbackUrl || reelDoc.rawUrl),
        durationSeconds: Number(reelDoc.durationSeconds || 0),
        likesCount: Number(reelDoc.likesCount || 0),
        commentsCount: Number(reelDoc.commentsCount || 0),
        createdAt: reelDoc.createdAt,
      },
    };
  }

  if (messageType === 'shared_match') {
    const matchId = String(rawPayload.matchId || rawPayload.streamId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(matchId)) {
      return { ok: false, status: 400, message: 'Valid match ID is required.' };
    }
    const stream: any = await LiveStream.findById(matchId).lean();
    if (!stream || stream.isPublished === false) {
      return { ok: false, status: 404, message: 'Match not found or unavailable.' };
    }
    const score: any = await LiveScore.findOne({ liveStreamId: stream._id }).lean();
    const matchTitle =
      stream.matchTitle ||
      [stream.teamAName, stream.teamBName].filter(Boolean).join(' vs ') ||
      'Live Match';
    return {
      ok: true,
      summaryText: `Shared match · ${matchTitle}`,
      payload: {
        kind: 'match',
        matchId: String(stream._id),
        matchTitle,
        gameName: stream.gameName || 'Sports',
        teamAName: stream.teamAName || 'Team A',
        teamBName: stream.teamBName || 'Team B',
        teamALogoUrl: stream.teamALogoUrl || '',
        teamBLogoUrl: stream.teamBLogoUrl || '',
        status: stream.status || 'UPCOMING',
        teamAScore: score?.teamAScore ?? null,
        teamBScore: score?.teamBScore ?? null,
        matchDate: stream.matchDate || null,
        location: stream.location || '',
        thumbnailUrl: stream.thumbnailUrl || '',
      },
    };
  }

  if (messageType === 'shared_tournament') {
    const tournamentId = String(rawPayload.tournamentId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(tournamentId)) {
      return { ok: false, status: 400, message: 'Valid tournament ID is required.' };
    }
    const tour: any = await Tournament.findById(tournamentId).lean();
    if (!tour || tour.isPublished === false || (tour.approvalStatus && tour.approvalStatus !== 'APPROVED')) {
      return { ok: false, status: 404, message: 'Tournament not found or unavailable.' };
    }
    return {
      ok: true,
      summaryText: `Shared tournament · ${tour.name}`,
      payload: {
        kind: 'tournament',
        tournamentId: String(tour._id),
        name: tour.name || 'Tournament',
        sportType: tour.sportType || 'Cricket',
        format: tour.format || 'LEAGUE',
        status: tour.status || 'UPCOMING',
        location: tour.location || '',
        logoUrl: tour.logoUrl || '',
        startDate: tour.startDate || null,
        endDate: tour.endDate || null,
        prizeMoney: tour.prizeMoney || '',
      },
    };
  }

  if (messageType === 'shared_academy') {
    const academyId = String(rawPayload.academyId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(academyId)) {
      return { ok: false, status: 400, message: 'Valid academy ID is required.' };
    }
    const ac: any = await Academy.findById(academyId).lean();
    if (!ac || ac.approvalStatus !== 'APPROVED') {
      return { ok: false, status: 404, message: 'Academy not found or unavailable.' };
    }
    return {
      ok: true,
      summaryText: `Shared academy · ${ac.name}`,
      payload: {
        kind: 'academy',
        academyId: String(ac._id),
        name: ac.name || 'Sports Academy',
        city: ac.city || '',
        state: ac.state || '',
        logoUrl: ac.logoUrl || '',
        coverImageUrl: ac.coverImageUrl || ac.images?.[0]?.url || '',
        admissionOpen: ac.admissionOpen !== false,
      },
    };
  }

  if (messageType === 'shared_player') {
    const rawId = String(rawPayload.playerProfileId || rawPayload.uniquePlayerId || '').trim();
    if (!rawId) {
      return { ok: false, status: 400, message: 'Valid player ID is required.' };
    }
    const profile: any = mongoose.Types.ObjectId.isValid(rawId)
      ? await PlayerProfile.findById(rawId).lean()
      : await PlayerProfile.findOne({ uniquePlayerId: rawId.toUpperCase() }).lean();
    if (!profile || profile.approvalStatus !== 'APPROVED') {
      return { ok: false, status: 404, message: 'Verified player profile not found.' };
    }
    const sports: any[] = await PlayerSportProfile.find({ playerProfileId: profile._id })
      .select('sportName playingRole')
      .lean();
    const showCity = profile.privacySettings?.showCity !== false;
    return {
      ok: true,
      summaryText: `Shared player ID · ${profile.fullName}`,
      payload: {
        kind: 'player',
        playerProfileId: String(profile._id),
        uniquePlayerId: profile.uniquePlayerId || '',
        fullName: profile.fullName || 'Verified Athlete',
        profilePhotoUrl: profile.profilePhotoUrl || '',
        city: showCity ? profile.city || '' : '',
        state: showCity ? profile.state || '' : '',
        primarySport: sports[0]?.sportName || '',
        playingRole: sports[0]?.playingRole || '',
      },
    };
  }

  // group_invite
  const inviteToken = sanitizeText(rawPayload.inviteToken, 80);
  if (!inviteToken) {
    return { ok: false, status: 400, message: 'Group invite token is required.' };
  }
  const targetGroup: any = await DirectConversation.findOne({
    conversationType: 'group',
    groupInviteToken: inviteToken,
  }).lean();
  if (!targetGroup) {
    return { ok: false, status: 404, message: 'Group invite link not found.' };
  }
  if (!isParticipant(targetGroup, meId)) {
    return { ok: false, status: 403, message: 'You must be a member of the group to share its invite.' };
  }
  const gSettings = normalizeGroupSettings(targetGroup.groupSettings);
  if (gSettings.addMemberPermission === 'admins' && !isGroupAdmin(targetGroup, meId)) {
    return { ok: false, status: 403, message: 'Only group admins can share this group invite.' };
  }

  return {
    ok: true,
    summaryText: `Shared invite to ${targetGroup.groupName || 'group'}`,
    payload: {
      kind: 'group_invite',
      inviteToken: targetGroup.groupInviteToken,
      conversationId: String(targetGroup._id),
      groupName: targetGroup.groupName || 'Sports Group',
      groupDescription: targetGroup.groupDescription || '',
      groupAvatarUrl: targetGroup.groupAvatarUrl || '',
      memberCount: idStrings(targetGroup.participantIds).length,
      requireAdminApproval: Boolean(gSettings.requireAdminApproval),
    },
  };
}

// Send a message (DM or Group: Text / Photo / <= 15s Video / Shared Huddle / Shared Post / Group Invite)
router.post('/messages/conversations/:id/messages', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Conversation not found.' });
      return;
    }

    const isGroup = isGroupConv(conv);
    const participantList = idStrings(conv.participantIds);
    const recipientIds = participantList.filter((id) => id !== meId);

    if (isGroup) {
      const settings = normalizeGroupSettings(conv.groupSettings);
      if (settings.sendMessagePermission === 'admins' && !isGroupAdmin(conv, meId)) {
        res.status(403).json({ message: 'Only group admins can send messages in this group.' });
        return;
      }
    }

    const me: any = await User.findById(meId).select('name username avatarUrl blockedUserIds').lean();

    let singlePeerId: string | null = null;
    if (!isGroup) {
      singlePeerId = recipientIds[0] || null;
      if (!singlePeerId) {
        res.status(400).json({ message: 'Invalid conversation participants.' });
        return;
      }
      const peer: any = await User.findById(singlePeerId).select('name isActive blockedUserIds').lean();
      if (!peer || !peer.isActive) {
        res.status(404).json({ message: 'Recipient is no longer active.' });
        return;
      }
      const blocked =
        (me?.blockedUserIds || []).some((id: any) => String(id) === singlePeerId) ||
        (peer.blockedUserIds || []).some((id: any) => String(id) === meId);
      if (blocked) {
        res.status(403).json({ message: 'Cannot message a blocked account.' });
        return;
      }
    }

    const allowedTypes: DirectMessageType[] = [
      'text',
      'image',
      'video',
      'audio',
      'shared_huddle',
      'story_reshare',
      'shared_post',
      'post_share',
      'shared_reel',
      'shared_match',
      'shared_tournament',
      'shared_academy',
      'shared_player',
      'group_invite',
    ];
    const messageType: DirectMessageType = allowedTypes.includes(req.body.messageType)
      ? req.body.messageType
      : 'text';

    const text = sanitizeText(req.body.text, 2000);
    const rawClientTempId =
      typeof req.body.clientTempId === 'string' ? req.body.clientTempId.trim() : '';
    const clientTempId =
      rawClientTempId && /^[a-zA-Z0-9._:-]{1,80}$/.test(rawClientTempId)
        ? rawClientTempId
        : undefined;
    const isMediaType =
      messageType === 'image' || messageType === 'video' || messageType === 'audio';
    const isSharedType =
      messageType === 'shared_huddle' ||
      messageType === 'story_reshare' ||
      messageType === 'shared_post' ||
      messageType === 'post_share' ||
      messageType === 'shared_reel' ||
      messageType === 'shared_match' ||
      messageType === 'shared_tournament' ||
      messageType === 'shared_academy' ||
      messageType === 'shared_player' ||
      messageType === 'group_invite';

    const mediaUrl = isMediaType ? sanitizeImageUrl(req.body.mediaUrl) : '';
    const mediaPublicId = isMediaType ? sanitizeText(req.body.mediaPublicId, 200) : '';
    const explicitThumb = isMediaType ? sanitizeImageUrl(req.body.thumbnailUrl || '') : '';
    const thumbnailUrl = isMediaType
      ? messageType === 'video'
        ? deriveServerVideoThumbnailUrl(mediaUrl, explicitThumb)
        : explicitThumb
      : '';
    const durationSeconds =
      isMediaType && typeof req.body.durationSeconds === 'number' && Number.isFinite(req.body.durationSeconds)
        ? Number(req.body.durationSeconds)
        : null;

    if (messageType === 'text' && !text) {
      res.status(400).json({ message: 'Message text cannot be empty.' });
      return;
    }
    if (isMediaType && !mediaUrl) {
      res.status(400).json({ message: 'Media attachment is required.' });
      return;
    }
    if (
      messageType === 'video' &&
      durationSeconds !== null &&
      durationSeconds > MAX_SHORT_VIDEO_TOLERANCE_SECONDS
    ) {
      res.status(400).json({ message: 'Chat short videos must be 15 seconds or less.' });
      return;
    }
    if (messageType === 'audio' && durationSeconds !== null && durationSeconds > 63) {
      res.status(400).json({ message: 'Voice notes must be 60 seconds or less.' });
      return;
    }

    let verifiedSharedPayload: Record<string, any> | null = null;
    let sharedSummary = '';
    if (isSharedType) {
      const checked = await buildVerifiedSharedPayload(
        messageType as ShareableCardMessageType,
        req.body.sharedPayload,
        meId
      );
      if (!checked.ok) {
        res.status(checked.status).json({ message: checked.message });
        return;
      }
      verifiedSharedPayload = checked.payload;
      sharedSummary = checked.summaryText;
    }

    let replyToMessageId: mongoose.Types.ObjectId | null = null;
    let replyToSnapshot: any = null;
    const rawReplyId = String(req.body.replyToMessageId || '').trim();
    if (rawReplyId && mongoose.Types.ObjectId.isValid(rawReplyId)) {
      const targetReply: any = await DirectMessage.findOne({
        _id: rawReplyId,
        conversationId: conv._id,
        isDeleted: { $ne: true },
      }).lean();
      if (targetReply) {
        replyToMessageId = targetReply._id;
        const replySender: any =
          String(targetReply.senderUserId) === meId
            ? me
            : await User.findById(targetReply.senderUserId).select('name').lean();
        replyToSnapshot = {
          id: String(targetReply._id),
          senderUserId: String(targetReply.senderUserId),
          senderName: replySender?.name || 'Member',
          messageType: targetReply.messageType || 'text',
          text: messageSummaryLabel(targetReply, true),
        };
      }
    }

    const now = new Date();
    const anyRecipientOnline = recipientIds.some((rid) => isUserOnline(rid));
    const allRecipientsViewing =
      recipientIds.length > 0 && recipientIds.every((rid) => isUserInDmConversation(rid, convId));

    const msg: any = await DirectMessage.create({
      conversationId: conv._id,
      senderUserId: req.user!._id,
      recipientUserId: singlePeerId ? new mongoose.Types.ObjectId(singlePeerId) : null,
      messageType,
      text,
      mediaUrl,
      mediaPublicId,
      thumbnailUrl,
      durationSeconds,
      sharedPayload: verifiedSharedPayload,
      replyToMessageId,
      replyToSnapshot,
      reactions: [],
      deletedForUserIds: [],
      deliveredAt: anyRecipientOnline ? now : null,
      seenAt: allRecipientsViewing ? now : null,
    });

    const summaryText =
      text ||
      sharedSummary ||
      (messageType === 'image'
        ? 'Sent a photo'
        : messageType === 'video'
          ? 'Sent a short video'
          : messageType === 'audio'
            ? 'Sent a voice note'
            : '');

    const prevUnread = { ...(conv.unreadByUser || {}) };
    const prevMarkedUnread = { ...(conv.markedUnreadByUser || {}) };
    prevUnread[meId] = 0;
    delete prevMarkedUnread[meId];

    const mutedUserIds: string[] = [];
    const archivedUserIds: string[] = [];
    for (const rid of recipientIds) {
      const viewing = isUserInDmConversation(rid, convId);
      prevUnread[rid] = viewing ? 0 : Number(prevUnread[rid] || 0) + 1;
      if (viewing) delete prevMarkedUnread[rid];
      if (isConversationMuted(conv, rid).isMuted) mutedUserIds.push(rid);
      if (conv.archivedByUser?.[rid]) archivedUserIds.push(rid);
    }

    conv.deletedForUser = {};
    conv.lastMessageText = summaryText.slice(0, 280);
    conv.lastMessageType = messageType;
    conv.lastMessageSenderId = req.user!._id;
    conv.lastMessageAt = now;
    conv.unreadByUser = prevUnread;
    conv.markedUnreadByUser = prevMarkedUnread;
    conv.markModified?.('deletedForUser');
    conv.markModified?.('unreadByUser');
    conv.markModified?.('markedUnreadByUser');
    await conv.save();

    const senderMap = new Map<string, any>([[meId, me]]);
    const serialized = serializeMessage(msg, senderMap);
    const messagePayload = clientTempId ? { ...serialized, clientTempId } : serialized;
    User.updateOne({ _id: meId }, { $set: { lastSeenAt: now } }).catch(() => {});

    const singlePeerMuted = singlePeerId ? mutedUserIds.includes(singlePeerId) : false;
    const singlePeerArchived = singlePeerId ? archivedUserIds.includes(singlePeerId) : false;
    const singlePeerViewing = singlePeerId ? isUserInDmConversation(singlePeerId, convId) : false;

    emitDirectChatEvent(
      { userIds: participantList, conversationId: convId },
      'dm:message',
      {
        conversationId: convId,
        conversationType: isGroup ? 'group' : 'direct',
        groupName: isGroup ? conv.groupName || 'Sports Group' : '',
        message: messagePayload,
        senderName: me?.name || 'MaidanLive User',
        senderUsername: me?.username || '',
        senderAvatar: me?.avatarUrl || '',
        conversationStatus: conv.status || 'ACTIVE',
        lastMessageText: conv.lastMessageText,
        lastMessageType: messageType,
        lastMessageAt: now.toISOString(),
        unreadByUser: prevUnread,
        mutedUserIds,
        archivedUserIds,
        peerViewingChat: singlePeerViewing,
        isArchivedForPeer: singlePeerArchived,
        isMutedForPeer: singlePeerMuted,
        shouldNotifyPeer: isGroup ? true : !singlePeerArchived && !singlePeerMuted,
      }
    );

    await emitUnreadUpdates(recipientIds);

    for (const rid of recipientIds) {
      if (isUserInDmConversation(rid, convId)) continue;
      if (conv.status === 'REQUEST' && !isGroup) {
        emitDirectChatEvent({ userIds: [rid] }, 'dm:request', {
          conversationId: convId,
          fromName: me?.name || 'MaidanLive User',
          kind: 'dm_request',
        });
      }
      if (mutedUserIds.includes(rid) || archivedUserIds.includes(rid)) continue;
      void (async () => {
        try {
          const targetUser: any = await User.findById(rid)
            .select('isActive notificationPreferences')
            .lean();
          if (
            !targetUser ||
            !targetUser.isActive ||
            targetUser.notificationPreferences?.directMessages === false ||
            targetUser.notificationPreferences?.browserPushEnabled === false
          ) {
            return;
          }
          await sendWebPushToUser(rid, {
            title: isGroup
              ? `${me?.name || 'Member'} in ${conv.groupName || 'Sports Team'}`
              : me?.name || 'New Message',
            body: conv.lastMessageText || 'Sent a new message',
            icon: (!isGroup && me?.avatarUrl) || (isGroup && conv.groupAvatarUrl) || undefined,
            url: `/messages/${encodeURIComponent(convId)}`,
            tag: `dm-${convId}`,
            data: {
              entityType: 'DirectConversation',
              entityId: convId,
              conversationId: convId,
              senderName: me?.name || 'MaidanLive User',
              senderAvatar: (!isGroup && me?.avatarUrl) || (isGroup && conv.groupAvatarUrl) || '',
              type: 'DIRECT_MESSAGE',
            },
          });
        } catch {
          // Non-critical push delivery failure
        }
      })();
    }

    res.status(201).json({ message: messagePayload });
  } catch (err) {
    console.error('[DirectChat] Send message error:', err);
    res.status(500).json({ message: 'Failed to send message.' });
  }
});

// Permanently delete a message (Unsend for everyone on own message, or delete permanently from user's chat)
router.delete(
  '/messages/conversations/:id/messages/:messageId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const convId = String(req.params.id || '').trim();
      const messageId = String(req.params.messageId || '').trim();
      const requestedScope = String(req.query.scope || req.body?.scope || 'everyone').toLowerCase();
      const meId = String(req.user!._id);

      if (!mongoose.Types.ObjectId.isValid(convId) || !mongoose.Types.ObjectId.isValid(messageId)) {
        res.status(400).json({ message: 'Invalid conversation or message ID.' });
        return;
      }

      const conv: any = await DirectConversation.findById(convId);
      if (!conv || !isParticipant(conv, meId)) {
        res.status(404).json({ message: 'Conversation not found.' });
        return;
      }

      const msg: any = await DirectMessage.findOne({ _id: messageId, conversationId: conv._id });
      if (!msg) {
        res.status(404).json({ message: 'Message not found.' });
        return;
      }

      const isSender = String(msg.senderUserId) === meId;
      const canGroupAdminUnsend = isGroupConv(conv) && isGroupAdmin(conv, meId);
      if (
        String(req.query.scope || req.body?.scope || '').toLowerCase() === 'everyone' &&
        !isSender &&
        !canGroupAdminUnsend
      ) {
        res.status(403).json({ message: 'Only the sender can unsend a message for everyone.' });
        return;
      }

      if ((isSender || canGroupAdminUnsend) && requestedScope !== 'me') {
        const msgSnapshot = {
          _id: msg._id,
          messageType: msg.messageType,
          mediaUrl: msg.mediaUrl,
          mediaPublicId: msg.mediaPublicId,
          thumbnailUrl: msg.thumbnailUrl,
        };
        await DirectMessage.deleteOne({ _id: messageId });
        if (
          msgSnapshot.messageType === 'image' ||
          msgSnapshot.messageType === 'video' ||
          msgSnapshot.messageType === 'audio'
        ) {
          void cleanupDirectMessagesMedia([msgSnapshot], [messageId]);
        }

        if (String(conv.pinnedMessageId || '') === messageId) {
          conv.pinnedMessageId = null;
          conv.pinnedMessageSnapshot = null;
        }

        const latestMsg: any = await DirectMessage.findOne({
          conversationId: conv._id,
          isDeleted: { $ne: true },
        })
          .sort({ createdAt: -1 })
          .lean();

        if (latestMsg) {
          conv.lastMessageText = messageSummaryLabel(latestMsg, false);
          conv.lastMessageType = latestMsg.messageType || 'text';
          conv.lastMessageSenderId = latestMsg.senderUserId;
          conv.lastMessageAt = latestMsg.createdAt;
        } else {
          conv.lastMessageText = '';
          conv.lastMessageType = 'text';
          conv.lastMessageSenderId = null;
        }
        await conv.save();

        emitDirectChatEvent(
          { userIds: idStrings(conv.participantIds), conversationId: convId },
          'dm:message-deleted',
          {
            conversationId: convId,
            messageId,
            scope: 'everyone',
            lastMessageText: conv.lastMessageText,
            lastMessageType: conv.lastMessageType,
            lastMessageAt: conv.lastMessageAt ? new Date(conv.lastMessageAt).toISOString() : null,
          }
        );

        res.json({ ok: true, scope: 'everyone', messageId });
        return;
      }

      const prevDeletedFor = Array.isArray(msg.deletedForUserIds)
        ? msg.deletedForUserIds.map(String)
        : [];
      const nextDeletedFor = prevDeletedFor.includes(meId)
        ? prevDeletedFor
        : [...prevDeletedFor, meId];
      const nextDeletedSet = new Set(nextDeletedFor);
      const deletedForAllParticipants =
        idStrings(conv.participantIds).length > 0 &&
        idStrings(conv.participantIds).every((id) => nextDeletedSet.has(id));

      if (deletedForAllParticipants) {
        const msgSnapshot = {
          _id: msg._id,
          messageType: msg.messageType,
          mediaUrl: msg.mediaUrl,
          mediaPublicId: msg.mediaPublicId,
          thumbnailUrl: msg.thumbnailUrl,
        };
        await DirectMessage.deleteOne({ _id: messageId });
        if (
          msgSnapshot.messageType === 'image' ||
          msgSnapshot.messageType === 'video' ||
          msgSnapshot.messageType === 'audio'
        ) {
          void cleanupDirectMessagesMedia([msgSnapshot], [messageId]);
        }
      } else if (!prevDeletedFor.includes(meId)) {
        msg.deletedForUserIds = nextDeletedFor;
        msg.markModified?.('deletedForUserIds');
        await msg.save();
      }

      res.json({ ok: true, scope: 'me', messageId });
    } catch (err) {
      console.error('[DirectChat] Delete message error:', err);
      res.status(500).json({ message: 'Failed to delete message.' });
    }
  }
);

// React / toggle emoji on a DM or group message
router.post(
  '/messages/conversations/:id/messages/:messageId/react',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const convId = String(req.params.id || '').trim();
      const messageId = String(req.params.messageId || '').trim();
      const emoji = sanitizeText(req.body.emoji, 16);
      const meId = String(req.user!._id);

      if (!mongoose.Types.ObjectId.isValid(convId) || !mongoose.Types.ObjectId.isValid(messageId)) {
        res.status(400).json({ message: 'Invalid conversation or message ID.' });
        return;
      }

      const conv: any = await DirectConversation.findById(convId).lean();
      if (!conv || !isParticipant(conv, meId)) {
        res.status(404).json({ message: 'Conversation not found.' });
        return;
      }

      const msg: any = await DirectMessage.findOne({ _id: messageId, conversationId: convId });
      if (!msg) {
        res.status(404).json({ message: 'Message not found.' });
        return;
      }

      const existing: Array<{ userId: string; emoji: string }> = Array.isArray(msg.reactions)
        ? msg.reactions.map((r: any) => ({ userId: String(r.userId), emoji: String(r.emoji || '') }))
        : [];
      const currentMine = existing.find((r) => r.userId === meId);
      let nextReactions: Array<{ userId: string; emoji: string }>;
      if (!emoji || (currentMine && currentMine.emoji === emoji)) {
        nextReactions = existing.filter((r) => r.userId !== meId);
      } else {
        nextReactions = [...existing.filter((r) => r.userId !== meId), { userId: meId, emoji }];
      }

      msg.reactions = nextReactions;
      msg.markModified?.('reactions');
      await msg.save();

      const reactorIds = Array.from(
        new Set(nextReactions.map((r) => r.userId).filter((id) => mongoose.Types.ObjectId.isValid(id)))
      );
      const reactorUsers = reactorIds.length
        ? await User.find({ _id: { $in: reactorIds } })
            .select('name username avatarUrl')
            .lean()
        : [];
      const reactorMap = new Map<string, any>(reactorUsers.map((u: any) => [String(u._id), u]));
      const enrichedReactions = nextReactions.map((r) => {
        const u = reactorMap.get(r.userId);
        return {
          userId: r.userId,
          emoji: r.emoji,
          user: u
            ? {
                id: r.userId,
                name: u.name || 'MaidanLive User',
                username: u.username || '',
                avatarUrl: u.avatarUrl || '',
              }
            : null,
        };
      });

      emitDirectChatEvent(
        { userIds: idStrings(conv.participantIds), conversationId: convId },
        'dm:message-reacted',
        {
          conversationId: convId,
          messageId,
          reactions: enrichedReactions,
        }
      );

      res.json({ ok: true, reactions: enrichedReactions });
    } catch (err) {
      console.error('[DirectChat] React message error:', err);
      res.status(500).json({ message: 'Failed to update reaction.' });
    }
  }
);

// Per-message receipt & reaction info (Seen / Delivered / Pending lists + reactors)
router.get(
  '/messages/conversations/:id/messages/:messageId/info',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const convId = String(req.params.id || '').trim();
      const messageId = String(req.params.messageId || '').trim();
      const meId = String(req.user!._id);

      if (!mongoose.Types.ObjectId.isValid(convId) || !mongoose.Types.ObjectId.isValid(messageId)) {
        res.status(400).json({ message: 'Invalid conversation or message ID.' });
        return;
      }

      const conv: any = await DirectConversation.findById(convId).lean();
      if (!conv || !isParticipant(conv, meId)) {
        res.status(404).json({ message: 'Conversation not found.' });
        return;
      }

      const msg: any = await DirectMessage.findOne({ _id: messageId, conversationId: convId }).lean();
      if (!msg) {
        res.status(404).json({ message: 'Message not found.' });
        return;
      }

      const participantIds = idStrings(conv.participantIds);
      const senderId = String(msg.senderUserId);
      if (senderId !== meId) {
        res.status(403).json({ message: 'You can only view message info for messages you sent.' });
        return;
      }
      const reactorIds = Array.isArray(msg.reactions)
        ? msg.reactions.map((r: any) => String(r?.userId || '')).filter(Boolean)
        : [];
      const userIdSet = new Set<string>([...participantIds, senderId, ...reactorIds]);
      const validIds = Array.from(userIdSet).filter((id) => mongoose.Types.ObjectId.isValid(id));
      const users = validIds.length
        ? await User.find({ _id: { $in: validIds } })
            .select('name username avatarUrl')
            .lean()
        : [];
      const userMap = new Map<string, any>(users.map((u: any) => [String(u._id), u]));

      const toMini = (uid: string) => {
        const u = userMap.get(uid);
        return {
          id: uid,
          name: u?.name || 'MaidanLive User',
          username: u?.username || '',
          avatarUrl: u?.avatarUrl || '',
        };
      };

      const msgCreatedMs = msg.createdAt ? new Date(msg.createdAt).getTime() : 0;
      const seenMap: Record<string, string> =
        msg.seenByUser && typeof msg.seenByUser === 'object' ? msg.seenByUser : {};
      const deliveredMap: Record<string, string> =
        msg.deliveredByUser && typeof msg.deliveredByUser === 'object' ? msg.deliveredByUser : {};
      const isGroup = isGroupConv(conv);

      const seenBy: Array<{ id: string; name: string; username: string; avatarUrl: string; at: string }> = [];
      const deliveredBy: Array<{ id: string; name: string; username: string; avatarUrl: string; at: string }> = [];
      const pending: Array<{ id: string; name: string; username: string; avatarUrl: string }> = [];

      for (const uid of participantIds) {
        if (uid === senderId) continue;

        const readAtRaw = seenMap[uid] || conv.lastReadAtByUser?.[uid] || (!isGroup ? msg.seenAt : null);
        const readAtMs = readAtRaw ? new Date(readAtRaw).getTime() : 0;
        const hasSeen = Boolean(readAtRaw && Number.isFinite(readAtMs) && readAtMs >= msgCreatedMs);

        if (hasSeen) {
          seenBy.push({ ...toMini(uid), at: new Date(readAtMs).toISOString() });
          continue;
        }

        const delivRaw = deliveredMap[uid] || (!isGroup ? msg.deliveredAt : null);
        const delivMs = delivRaw ? new Date(delivRaw).getTime() : 0;
        const hasDelivered = Boolean(delivRaw && Number.isFinite(delivMs) && delivMs >= msgCreatedMs);

        if (hasDelivered) {
          deliveredBy.push({ ...toMini(uid), at: new Date(delivMs).toISOString() });
        } else if (isUserOnline(uid)) {
          deliveredBy.push({ ...toMini(uid), at: msg.createdAt ? new Date(msg.createdAt).toISOString() : new Date().toISOString() });
        } else {
          pending.push(toMini(uid));
        }
      }

      seenBy.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
      deliveredBy.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
      pending.sort((a, b) => a.name.localeCompare(b.name));

      const reactions = Array.isArray(msg.reactions)
        ? msg.reactions.map((r: any) => {
            const rid = String(r.userId);
            return {
              userId: rid,
              emoji: String(r.emoji || ''),
              user: toMini(rid),
            };
          })
        : [];

      res.json({
        messageId,
        conversationType: isGroup ? 'group' : 'direct',
        senderUserId: senderId,
        createdAt: msg.createdAt,
        seenBy,
        deliveredBy,
        pending,
        reactions,
      });
    } catch (err) {
      console.error('[DirectChat] Message info error:', err);
      res.status(500).json({ message: 'Failed to load message info.' });
    }
  }
);

// Update per-user conversation preferences (mute, pin, archive, mark unread/read)
router.patch(
  '/messages/conversations/:id/preferences',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const convId = String(req.params.id || '').trim();
      const meId = String(req.user!._id);
      const conv: any = mongoose.Types.ObjectId.isValid(convId)
        ? await DirectConversation.findById(convId)
        : null;
      if (!conv || !isParticipant(conv, meId)) {
        res.status(404).json({ message: 'Conversation not found.' });
        return;
      }

      const rawMuteDuration =
        typeof req.body.muteDuration === 'string' ? req.body.muteDuration.toLowerCase() : '';
      if (rawMuteDuration === '8h' || rawMuteDuration === '1w' || rawMuteDuration === 'always') {
        const nextUntil =
          rawMuteDuration === '8h'
            ? new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString()
            : rawMuteDuration === '1w'
              ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
              : null;
        conv.mutedByUser = { ...(conv.mutedByUser || {}), [meId]: true };
        conv.mutedUntilByUser = { ...(conv.mutedUntilByUser || {}), [meId]: nextUntil };
        conv.markModified?.('mutedByUser');
        conv.markModified?.('mutedUntilByUser');
      } else if (typeof req.body.isMuted === 'boolean') {
        conv.mutedByUser = { ...(conv.mutedByUser || {}), [meId]: req.body.isMuted };
        conv.mutedUntilByUser = { ...(conv.mutedUntilByUser || {}), [meId]: null };
        conv.markModified?.('mutedByUser');
        conv.markModified?.('mutedUntilByUser');
      }
      if (typeof req.body.isPinned === 'boolean') {
        conv.pinnedByUser = { ...(conv.pinnedByUser || {}), [meId]: req.body.isPinned };
        conv.markModified?.('pinnedByUser');
      }
      if (typeof req.body.isArchived === 'boolean') {
        conv.archivedByUser = { ...(conv.archivedByUser || {}), [meId]: req.body.isArchived };
        conv.markModified?.('archivedByUser');
      }
      if (typeof req.body.isMarkedUnread === 'boolean') {
        conv.markedUnreadByUser = {
          ...(conv.markedUnreadByUser || {}),
          [meId]: req.body.isMarkedUnread,
        };
        conv.markModified?.('markedUnreadByUser');
        if (!req.body.isMarkedUnread) {
          conv.unreadByUser = { ...(conv.unreadByUser || {}), [meId]: 0 };
          conv.markModified?.('unreadByUser');
        }
      }

      await conv.save();
      const myUnreadSummary = await computeUserDmUnreadSummary(meId);
      emitDirectChatEvent(
        { userIds: [meId] },
        'dm:unread-update',
        {
          userId: meId,
          unreadCount: myUnreadSummary.unreadCount,
          unreadUsersCount: myUnreadSummary.unreadUsersCount,
        }
      );

      const muteState = isConversationMuted(conv, meId);
      res.json({
        ok: true,
        preferences: {
          isMuted: muteState.isMuted,
          mutedUntil: muteState.mutedUntil,
          isPinned: Boolean(conv.pinnedByUser?.[meId]),
          isArchived: Boolean(conv.archivedByUser?.[meId]),
          isMarkedUnread: Boolean(conv.markedUnreadByUser?.[meId]),
        },
        ...myUnreadSummary,
      });
    } catch (err) {
      console.error('[DirectChat] Preferences error:', err);
      res.status(500).json({ message: 'Failed to update chat settings.' });
    }
  }
);

// Clear chat history for caller
router.post(
  '/messages/conversations/:id/clear',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const convId = String(req.params.id || '').trim();
      const meId = String(req.user!._id);
      const conv: any = mongoose.Types.ObjectId.isValid(convId)
        ? await DirectConversation.findById(convId)
        : null;
      if (!conv || !isParticipant(conv, meId)) {
        res.status(404).json({ message: 'Conversation not found.' });
        return;
      }

      const nowIso = new Date().toISOString();
      conv.clearedAtByUser = { ...(conv.clearedAtByUser || {}), [meId]: nowIso };
      conv.unreadByUser = { ...(conv.unreadByUser || {}), [meId]: 0 };
      conv.markedUnreadByUser = { ...(conv.markedUnreadByUser || {}), [meId]: false };
      conv.markModified?.('clearedAtByUser');
      conv.markModified?.('unreadByUser');
      conv.markModified?.('markedUnreadByUser');
      await conv.save();

      const myUnreadSummary = await computeUserDmUnreadSummary(meId);
      res.json({ ok: true, clearedAt: nowIso, ...myUnreadSummary });
    } catch (err) {
      console.error('[DirectChat] Clear chat error:', err);
      res.status(500).json({ message: 'Failed to clear chat.' });
    }
  }
);

// Delete conversation for caller
router.delete(
  '/messages/conversations/:id',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const convId = String(req.params.id || '').trim();
      const meId = String(req.user!._id);
      const conv: any = mongoose.Types.ObjectId.isValid(convId)
        ? await DirectConversation.findById(convId)
        : null;
      if (!conv || !isParticipant(conv, meId)) {
        res.status(404).json({ message: 'Conversation not found.' });
        return;
      }

      const nowIso = new Date().toISOString();
      const nextDeletedFor = { ...(conv.deletedForUser || {}), [meId]: true };
      const allDeleted = idStrings(conv.participantIds).every((id) => Boolean(nextDeletedFor[id]));

      if (allDeleted && !isGroupConv(conv)) {
        const msgsToClean: any[] = await DirectMessage.find({
          conversationId: convId,
          messageType: { $in: ['image', 'video', 'audio'] },
        })
          .select('_id messageType mediaUrl mediaPublicId thumbnailUrl')
          .lean();
        await DirectMessage.deleteMany({ conversationId: convId });
        await DirectConversation.deleteOne({ _id: convId });
        if (msgsToClean.length > 0) {
          void cleanupDirectMessagesMedia(
            msgsToClean,
            msgsToClean.map((m) => String(m._id))
          );
        }
      } else {
        conv.deletedForUser = nextDeletedFor;
        conv.clearedAtByUser = { ...(conv.clearedAtByUser || {}), [meId]: nowIso };
        conv.unreadByUser = { ...(conv.unreadByUser || {}), [meId]: 0 };
        conv.markedUnreadByUser = { ...(conv.markedUnreadByUser || {}), [meId]: false };
        conv.pinnedByUser = { ...(conv.pinnedByUser || {}), [meId]: false };
        conv.archivedByUser = { ...(conv.archivedByUser || {}), [meId]: false };
        conv.markModified?.('deletedForUser');
        conv.markModified?.('clearedAtByUser');
        conv.markModified?.('unreadByUser');
        conv.markModified?.('markedUnreadByUser');
        conv.markModified?.('pinnedByUser');
        conv.markModified?.('archivedByUser');
        await conv.save();
      }

      const myUnreadSummary = await computeUserDmUnreadSummary(meId);
      emitDirectChatEvent(
        { userIds: [meId] },
        'dm:unread-update',
        {
          userId: meId,
          unreadCount: myUnreadSummary.unreadCount,
          unreadUsersCount: myUnreadSummary.unreadUsersCount,
        }
      );

      res.json({ ok: true, ...myUnreadSummary });
    } catch (err) {
      console.error('[DirectChat] Delete conversation error:', err);
      res.status(500).json({ message: 'Failed to delete chat.' });
    }
  }
);

// Mark conversation seen / read
router.post('/messages/conversations/:id/seen', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !isParticipant(conv, meId)) {
      res.status(404).json({ message: 'Conversation not found.' });
      return;
    }

    const otherIds = idStrings(conv.participantIds).filter((id) => id !== meId);
    const now = new Date();

    const nowIso = now.toISOString();
    const unseenMsgs: any[] = await DirectMessage.find({
      conversationId: convId,
      senderUserId: { $ne: req.user!._id },
    })
      .sort({ createdAt: -1 })
      .limit(250);

    await Promise.all(
      unseenMsgs.map(async (m) => {
        const nextSeen = { ...(m.seenByUser || {}) };
        const nextDelivered = { ...(m.deliveredByUser || {}) };
        let dirty = false;
        if (!nextSeen[meId]) {
          nextSeen[meId] = nowIso;
          dirty = true;
        }
        if (!nextDelivered[meId]) {
          nextDelivered[meId] = nowIso;
          dirty = true;
        }
        if (!m.seenAt) {
          m.seenAt = now;
          dirty = true;
        }
        if (!m.deliveredAt) {
          m.deliveredAt = now;
          dirty = true;
        }
        if (dirty) {
          m.seenByUser = nextSeen;
          m.deliveredByUser = nextDelivered;
          m.markModified?.('seenByUser');
          m.markModified?.('deliveredByUser');
          await m.save();
        }
      })
    );

    const prevUnread = { ...(conv.unreadByUser || {}), [meId]: 0 };
    const prevReadAt = { ...(conv.lastReadAtByUser || {}), [meId]: now.toISOString() };
    const prevMarkedUnread = { ...(conv.markedUnreadByUser || {}), [meId]: false };
    conv.unreadByUser = prevUnread;
    conv.lastReadAtByUser = prevReadAt;
    conv.markedUnreadByUser = prevMarkedUnread;
    conv.markModified?.('unreadByUser');
    conv.markModified?.('lastReadAtByUser');
    conv.markModified?.('markedUnreadByUser');
    await conv.save();

    if (otherIds.length > 0) {
      emitDirectChatEvent(
        { userIds: otherIds, conversationId: convId },
        'dm:seen',
        {
          conversationId: convId,
          seenByUserId: meId,
          seenAt: now.toISOString(),
        }
      );
    }

    const myUnreadSummary = await computeUserDmUnreadSummary(meId);
    emitDirectChatEvent(
      { userIds: [meId] },
      'dm:unread-update',
      {
        userId: meId,
        unreadCount: myUnreadSummary.unreadCount,
        unreadUsersCount: myUnreadSummary.unreadUsersCount,
      }
    );

    res.json({ ok: true, seenAt: now.toISOString(), ...myUnreadSummary });
  } catch (err) {
    console.error('[DirectChat] Mark seen error:', err);
    res.status(500).json({ message: 'Failed to mark messages as seen.' });
  }
});

export default router;

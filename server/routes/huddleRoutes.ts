import mongoose from 'mongoose';
import { Router } from 'express';
import type { Response } from 'express';
import {
  authenticate,
  optionalAuthenticate,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { Huddle, HuddleView, type HuddlePrivacy, type IHuddleMentionedUser } from '../models/Huddle.ts';
import { HuddleReaction } from '../models/HuddleEcosystem.ts';
import { Reel } from '../models/Reel.ts';
import { SocialPost } from '../models/SocialPost.ts';
import { UserFollow } from '../models/UserFollow.ts';
import { User } from '../models/User.ts';
import { PlayerProfile } from '../models/PlayerProfile.ts';
import { Team } from '../models/Team.ts';
import { TeamMembership } from '../models/TeamSocial.ts';
import { DirectConversation, DirectMessage } from '../models/DirectChat.ts';
import { deleteHuddleWithMedia } from '../services/huddleCleanupWorker.ts';
import { deriveServerVideoThumbnailUrl } from '../services/communityMediaStorage.ts';
import {
  emitCommunityEvent,
  emitDirectChatEvent,
  isUserInDmConversation,
} from '../socket/index.ts';
import { notifyUser } from '../utils/notifications.ts';
import { sendWebPushToUser } from '../utils/webPush.ts';
import { sanitizeImageUrl, sanitizeText } from '../utils/sanitize.ts';
import { MAX_SHORT_VIDEO_TOLERANCE_SECONDS } from '../utils/videoDuration.ts';
import {
  resolveVerifiedEntityMentions,
  resolveAndSanitizeInteractiveStickers,
  notifyEntityMentionAdmins,
} from '../services/huddleEcosystemService.ts';
import { notifyContentAvailabilityChanged } from '../utils/unifiedMentions.ts';

const router = Router();
const HUDDLE_TTL_MS = 24 * 60 * 60 * 1000;

function setNoStoreHeaders(res: Response) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
}

function resolveHuddleAspectRatio(
  width?: number | null,
  height?: number | null,
  rawAspect?: unknown,
  mediaType?: string
): string {
  if (mediaType === 'text') return '9:16';
  const w = typeof width === 'number' && Number.isFinite(width) && width > 0 ? width : null;
  const h = typeof height === 'number' && Number.isFinite(height) && height > 0 ? height : null;
  if (w && h) {
    const ratio = w / h;
    if (h / w >= 1.55) return '9:16';
    if (ratio >= 1.55) return '16:9';
    if (Math.abs(ratio - 0.8) <= 0.14) return '4:5';
    if (Math.abs(ratio - 1) <= 0.12) return '1:1';
    return h > w ? '4:5' : '16:9';
  }
  const clean = typeof rawAspect === 'string' ? rawAspect.trim() : '';
  if (['9:16', '16:9', '4:5', '1:1', 'text'].includes(clean)) return clean;
  return '';
}

function makeDmParticipantKey(userA: string, userB: string): string {
  return [userA, userB].sort().join('_');
}

function sanitizeReshareTransform(raw: any): { scale: number; panX: number; panY: number } | null {
  if (!raw || typeof raw !== 'object') return null;
  const scale = Number(raw.scale);
  const panX = Number(raw.panX);
  const panY = Number(raw.panY);
  if (!Number.isFinite(scale)) return null;
  return {
    scale: Math.max(0.35, Math.min(4, Number(scale.toFixed(4)))),
    panX: Number.isFinite(panX) ? Math.max(-120, Math.min(120, Number(panX.toFixed(3)))) : 0,
    panY: Number.isFinite(panY) ? Math.max(-120, Math.min(120, Number(panY.toFixed(3)))) : 0,
  };
}

function sanitizeHttpUrl(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (!s) return '';
  try {
    const parsed = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.toString().slice(0, 500);
  } catch {
    return '';
  }
}

function serializeHuddleItem(
  h: any,
  viewedByMe: boolean,
  viewerId = '',
  extras?: {
    reactions?: Array<{ emoji: string; count: number; reactedByMe: boolean }>;
    canReply?: boolean;
    canShare?: boolean;
  }
) {
  const isOwner = Boolean(viewerId && String(h.authorUserId) === viewerId);
  const showMentionedPeople = h.showMentionedPeople !== false;
  const rawMentions: any[] = Array.isArray(h.mentionedUsers) ? h.mentionedUsers : [];
  const exposedMentions = rawMentions
    .filter((m) => {
      if (!m) return false;
      if (isOwner) return true;
      return showMentionedPeople && m.isVisible !== false;
    })
    .map((m) => ({
      id: m.userId ? String(m.userId) : String(m.playerProfileId || ''),
      userId: m.userId ? String(m.userId) : null,
      playerProfileId: m.playerProfileId ? String(m.playerProfileId) : null,
      name: m.name || 'Athlete',
      username: m.username || '',
      avatarUrl: m.avatarUrl || '',
      isVisible: m.isVisible !== false,
      ...(typeof m.x === 'number' && Number.isFinite(m.x) ? { x: m.x } : {}),
      ...(typeof m.y === 'number' && Number.isFinite(m.y) ? { y: m.y } : {}),
      ...(typeof m.scale === 'number' && Number.isFinite(m.scale) ? { scale: m.scale } : {}),
      ...(typeof m.rotation === 'number' && Number.isFinite(m.rotation) ? { rotation: m.rotation } : {}),
      ...(m.styleVariant ? { styleVariant: String(m.styleVariant) } : {}),
    }));

  const rawEntityMentions: any[] = Array.isArray(h.entityMentions) ? h.entityMentions : [];
  const exposedEntityMentions = rawEntityMentions
    .filter((em: any) => {
      if (!em || !(em.entityId || em.id)) return false;
      if (!['team', 'academy', 'tournament'].includes(String(em.entityType || '').toLowerCase())) {
        return false;
      }
      if (isOwner) return true;
      return em.isVisible !== false;
    })
    .map((em: any) => {
      const xNum = Number(em.x);
      const yNum = Number(em.y);
      const scaleNum = Number(em.scale);
      const rotNum = Number(em.rotation);
      return {
        entityType: String(em.entityType).toLowerCase() as 'team' | 'academy' | 'tournament',
        entityId: String(em.entityId || em.id),
        name: em.name || '',
        logoUrl: em.logoUrl || '',
        subtitle: em.subtitle || '',
        sportType: em.sportType || '',
        isVerified: Boolean(em.isVerified),
        isVisible: em.isVisible !== false,
        x: Number.isFinite(xNum) ? xNum : 50,
        y: Number.isFinite(yNum) ? yNum : 58,
        scale: Number.isFinite(scaleNum) && scaleNum > 0 ? scaleNum : 1,
        rotation: Number.isFinite(rotNum) ? rotNum : 0,
        styleVariant: em.styleVariant || 'glass-dark',
      };
    });

  return {
    id: String(h._id),
    authorUserId: String(h.authorUserId),
    mediaType: h.mediaType,
    mediaUrl: h.mediaUrl || '',
    thumbnailUrl:
      h.thumbnailUrl || (h.mediaType === 'video' ? deriveServerVideoThumbnailUrl(h.mediaUrl) : ''),
    durationSeconds: h.durationSeconds ?? null,
    mediaWidth: h.mediaWidth ?? null,
    mediaHeight: h.mediaHeight ?? null,
    aspectRatio: resolveHuddleAspectRatio(h.mediaWidth, h.mediaHeight, h.aspectRatio, h.mediaType),
    muteOriginalAudio: Boolean(h.muteOriginalAudio),
    audioUrl: h.audioUrl ? sanitizeImageUrl(h.audioUrl) : '',
    caption: h.caption || '',
    textCard: h.textCard || null,
    sportType: h.sportType || '',
    privacy: h.privacy || 'public',
    teamId: h.teamId ? String(h.teamId) : null,
    linkedTournamentId: h.linkedTournamentId ? String(h.linkedTournamentId) : null,
    linkedAcademyId: h.linkedAcademyId ? String(h.linkedAcademyId) : null,
    showMentionedPeople,
    mentionedUsers: exposedMentions,
    entityMentions: exposedEntityMentions,
    interactiveStickers: Array.isArray(h.interactiveStickers) ? h.interactiveStickers : [],
    replayGroupId: h.replayGroupId || '',
    replayOrder: h.replayOrder ?? null,
    replayTotal: h.replayTotal ?? null,
    teamHuddleId: h.teamHuddleId ? String(h.teamHuddleId) : null,
    teamHuddleContributor: h.teamHuddleContributor || null,
    matchMemoryId: h.matchMemoryId ? String(h.matchMemoryId) : null,
    challengeId: h.challengeId ? String(h.challengeId) : null,
    academySpotlight: h.academySpotlight || null,
    achievementMeta: h.achievementMeta || null,
    sharedFromReel:
      h.sharedFromReel &&
      (h.sharedFromReel.reelId ||
        h.sharedFromReel.creatorUsername ||
        h.sharedFromReel.creatorName)
        ? {
            reelId: h.sharedFromReel.reelId ? String(h.sharedFromReel.reelId) : null,
            creatorUserId: h.sharedFromReel.creatorUserId
              ? String(h.sharedFromReel.creatorUserId)
              : null,
            creatorName: h.sharedFromReel.creatorName || '',
            creatorUsername: h.sharedFromReel.creatorUsername || '',
            creatorAvatarUrl: h.sharedFromReel.creatorAvatarUrl || '',
          }
        : null,
    sharedFromHuddle:
      h.sharedFromHuddle &&
      (h.sharedFromHuddle.huddleId ||
        h.sharedFromHuddle.creatorUsername ||
        h.sharedFromHuddle.creatorName)
        ? {
            huddleId: h.sharedFromHuddle.huddleId ? String(h.sharedFromHuddle.huddleId) : null,
            creatorUserId: h.sharedFromHuddle.creatorUserId
              ? String(h.sharedFromHuddle.creatorUserId)
              : null,
            creatorName: h.sharedFromHuddle.creatorName || '',
            creatorUsername: h.sharedFromHuddle.creatorUsername || '',
            creatorAvatarUrl: h.sharedFromHuddle.creatorAvatarUrl || '',
          }
        : null,
    sharedFromPost:
      h.sharedFromPost &&
      (h.sharedFromPost.postId ||
        h.sharedFromPost.creatorUsername ||
        h.sharedFromPost.creatorName)
        ? {
            postId: h.sharedFromPost.postId ? String(h.sharedFromPost.postId) : null,
            creatorUserId: h.sharedFromPost.creatorUserId
              ? String(h.sharedFromPost.creatorUserId)
              : null,
            creatorName: h.sharedFromPost.creatorName || '',
            creatorUsername: h.sharedFromPost.creatorUsername || '',
            creatorAvatarUrl: h.sharedFromPost.creatorAvatarUrl || '',
            captionPreview: h.sharedFromPost.captionPreview || '',
            mediaPreviewUrl: h.sharedFromPost.mediaPreviewUrl || '',
            mediaType: h.sharedFromPost.mediaType || 'text',
          }
        : null,
    reshareTransform:
      h.reshareTransform && typeof h.reshareTransform.scale === 'number'
        ? {
            scale: Number(h.reshareTransform.scale),
            panX: Number(h.reshareTransform.panX || 0),
            panY: Number(h.reshareTransform.panY || 0),
          }
        : null,
    isCloseFriends: h.privacy === 'close_friends',
    allowReshare: h.allowReshare !== false,
    linkSticker:
      h.linkSticker && h.linkSticker.url
        ? {
            url: sanitizeHttpUrl(h.linkSticker.url),
            label: sanitizeText(h.linkSticker.label || '', 60),
            x: typeof h.linkSticker.x === 'number' ? h.linkSticker.x : 50,
            y: typeof h.linkSticker.y === 'number' ? h.linkSticker.y : 78,
          }
        : null,
    reactions: extras?.reactions ?? [],
    canReply: extras?.canReply ?? true,
    canShare: extras?.canShare ?? h.allowReshare !== false,
    viewsCount: Number(h.viewsCount || 0),
    viewedByMe,
    createdAt: h.createdAt,
    expiresAt: h.expiresAt,
  };
}

async function resolveVerifiedHuddleMentions(
  rawMentions: unknown,
  authorId: string,
  authorBlockedIds: string[]
): Promise<IHuddleMentionedUser[]> {
  if (!Array.isArray(rawMentions) || rawMentions.length === 0) return [];
  const authorBlockedSet = new Set(authorBlockedIds.map(String));

  const userIds = new Set<string>();
  const playerIds = new Set<string>();
  const metaByKey = new Map<string, {
    isVisible: boolean;
    x?: number;
    y?: number;
    scale?: number;
    rotation?: number;
    styleVariant?: string;
  }>();

  const extractMeta = (item: any) => {
    const x = Number(item.x);
    const y = Number(item.y);
    const scale = Number(item.scale);
    const rotation = Number(item.rotation);
    const isVisFlag =
      typeof item.isVisible === 'boolean'
        ? item.isVisible
        : typeof item.visible === 'boolean'
          ? item.visible
          : true;
    return {
      isVisible: isVisFlag,
      ...(Number.isFinite(x) ? { x: Math.max(5, Math.min(95, Number(x.toFixed(3)))) } : {}),
      ...(Number.isFinite(y) ? { y: Math.max(8, Math.min(92, Number(y.toFixed(3)))) } : {}),
      ...(Number.isFinite(scale) && scale > 0 ? { scale: Math.max(0.5, Math.min(2.5, Number(scale.toFixed(3)))) } : {}),
      ...(Number.isFinite(rotation) ? { rotation: Math.max(-180, Math.min(180, Number(rotation.toFixed(2)))) } : {}),
      ...(typeof item.styleVariant === 'string' && item.styleVariant.trim()
        ? { styleVariant: sanitizeText(item.styleVariant, 40) }
        : {}),
    };
  };

  for (const item of rawMentions.slice(0, 30)) {
    if (!item || typeof item !== 'object') continue;
    const rawId = String((item as any).id || (item as any).userId || '').trim();
    const kind = (item as any).kind === 'player' ? 'player' : 'user';
    if (!mongoose.Types.ObjectId.isValid(rawId)) continue;
    if (kind === 'player') {
      playerIds.add(rawId);
      metaByKey.set(`player:${rawId}`, extractMeta(item));
    } else {
      userIds.add(rawId);
      metaByKey.set(`user:${rawId}`, extractMeta(item));
    }
  }

  const resolved: IHuddleMentionedUser[] = [];
  const seenUserIds = new Set<string>();
  const seenPlayerIds = new Set<string>();

  if (playerIds.size > 0) {
    const profiles: any[] = await PlayerProfile.find({ _id: { $in: Array.from(playerIds) } })
      .select('userId fullName profilePhotoUrl')
      .lean();
    for (const p of profiles) {
      const pid = String(p._id);
      const pMeta = metaByKey.get(`player:${pid}`);
      if (p.userId && mongoose.Types.ObjectId.isValid(String(p.userId))) {
        const linkedUid = String(p.userId);
        userIds.add(linkedUid);
        if (pMeta && !metaByKey.has(`user:${linkedUid}`)) {
          metaByKey.set(`user:${linkedUid}`, pMeta);
        }
      } else {
        if (!seenPlayerIds.has(pid)) {
          seenPlayerIds.add(pid);
          resolved.push({
            userId: null,
            playerProfileId: new mongoose.Types.ObjectId(pid),
            name: sanitizeText(p.fullName || 'Player', 120),
            username: '',
            avatarUrl: p.profilePhotoUrl ? sanitizeImageUrl(p.profilePhotoUrl) : '',
            isVisible: pMeta?.isVisible ?? true,
            ...(pMeta?.x !== undefined ? { x: pMeta.x } : {}),
            ...(pMeta?.y !== undefined ? { y: pMeta.y } : {}),
            ...(pMeta?.scale !== undefined ? { scale: pMeta.scale } : {}),
            ...(pMeta?.rotation !== undefined ? { rotation: pMeta.rotation } : {}),
            ...(pMeta?.styleVariant ? { styleVariant: pMeta.styleVariant } : {}),
          });
        }
      }
    }
  }

  if (userIds.size > 0) {
    const users: any[] = await User.find({
      _id: { $in: Array.from(userIds) },
      isActive: true,
    })
      .select('name username avatarUrl blockedUserIds suspendedUntil storySettings')
      .lean();
    const userMap = new Map<string, any>(users.map((u) => [String(u._id), u]));

    const authorFollowingDocs: any[] = await UserFollow.find({
      followerUserId: authorId,
      followingUserId: { $in: Array.from(userIds) },
      status: 'ACCEPTED',
    })
      .select('followingUserId')
      .lean();
    const authorFollowingSet = new Set<string>(
      authorFollowingDocs.map((f) => String(f.followingUserId))
    );

    for (const uid of userIds) {
      if (uid === authorId || seenUserIds.has(uid)) continue;
      if (authorBlockedSet.has(uid)) continue;
      const u = userMap.get(uid);
      if (!u) continue;
      if (u.suspendedUntil && new Date(u.suspendedUntil).getTime() > Date.now()) continue;
      if ((u.blockedUserIds || []).some((bid: any) => String(bid) === authorId)) continue;
      const mentionPref = u.storySettings?.whoCanMention || 'everyone';
      if (mentionPref === 'nobody') continue;
      if (mentionPref === 'following' && !authorFollowingSet.has(uid)) continue;
      seenUserIds.add(uid);
      const uMeta = metaByKey.get(`user:${uid}`);
      resolved.push({
        userId: new mongoose.Types.ObjectId(uid),
        playerProfileId: null,
        name: sanitizeText(u.name || u.username || 'Athlete', 120),
        username: sanitizeText(u.username || '', 60),
        avatarUrl: u.avatarUrl ? sanitizeImageUrl(u.avatarUrl) : '',
        isVisible: uMeta?.isVisible ?? true,
        ...(uMeta?.x !== undefined ? { x: uMeta.x } : {}),
        ...(uMeta?.y !== undefined ? { y: uMeta.y } : {}),
        ...(uMeta?.scale !== undefined ? { scale: uMeta.scale } : {}),
        ...(uMeta?.rotation !== undefined ? { rotation: uMeta.rotation } : {}),
        ...(uMeta?.styleVariant ? { styleVariant: uMeta.styleVariant } : {}),
      });
    }
  }

  return resolved.slice(0, 20);
}

async function computeDmUnreadSummaryForUser(userId: string): Promise<{
  unreadCount: number;
  unreadUsersCount: number;
}> {
  if (!mongoose.Types.ObjectId.isValid(userId)) return { unreadCount: 0, unreadUsersCount: 0 };
  const oid = new mongoose.Types.ObjectId(userId);
  const convs: any[] = await DirectConversation.find({
    $or: [{ participantIds: oid }, { invitedUserIds: oid }],
  })
    .select(
      'conversationType status requestedByUserId participantIds invitedUserIds archivedByUser unreadByUser markedUnreadByUser deletedForUser'
    )
    .lean();

  let unreadCount = 0;
  let unreadUsersCount = 0;
  for (const c of convs) {
    if (c.deletedForUser?.[userId] || c.archivedByUser?.[userId]) continue;
    const participantList = Array.isArray(c.participantIds) ? c.participantIds.map(String) : [];
    const invitedList = Array.isArray(c.invitedUserIds) ? c.invitedUserIds.map(String) : [];
    if (c.conversationType === 'group') {
      if (!participantList.includes(userId) && invitedList.includes(userId)) {
        unreadCount += 1;
        unreadUsersCount += 1;
        continue;
      }
      if (!participantList.includes(userId)) continue;
    } else {
      const visible =
        c.status === 'ACTIVE' ||
        (c.status === 'REQUEST' &&
          Boolean(c.requestedByUserId) &&
          String(c.requestedByUserId) !== userId);
      if (!visible) continue;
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

async function sendHuddleMentionChatMessages(params: {
  huddle: any;
  author: any;
  mentionedEntries: IHuddleMentionedUser[];
}): Promise<void> {
  const { huddle, author, mentionedEntries } = params;
  const authorId = String(author._id);
  const authorUsername = String(author.username || '').trim();
  const handleLabel = authorUsername ? `@${authorUsername}` : author.name || 'Someone';
  const mentionText = `${handleLabel} mentioned you in their story.`;
  const recipientUserIds = Array.from(
    new Set(
      mentionedEntries
        .map((m) => (m.userId ? String(m.userId) : ''))
        .filter((uid) => uid && uid !== authorId && mongoose.Types.ObjectId.isValid(uid))
    )
  );
  if (recipientUserIds.length === 0) return;

  const sharedPayload = {
    kind: 'huddle_mention',
    huddleId: String(huddle._id),
    authorUserId: authorId,
    authorName: author.name || 'Athlete',
    authorUsername,
    authorAvatarUrl: author.avatarUrl || '',
    mediaType: huddle.mediaType,
    mediaUrl: huddle.mediaUrl || '',
    thumbnailUrl:
      huddle.thumbnailUrl ||
      (huddle.mediaType === 'video' ? deriveServerVideoThumbnailUrl(huddle.mediaUrl) : ''),
    caption: huddle.caption || '',
    textCard: huddle.textCard || null,
    sportType: huddle.sportType || '',
    mediaWidth: huddle.mediaWidth ?? null,
    mediaHeight: huddle.mediaHeight ?? null,
    aspectRatio: resolveHuddleAspectRatio(
      huddle.mediaWidth,
      huddle.mediaHeight,
      huddle.aspectRatio,
      huddle.mediaType
    ),
    createdAt: huddle.createdAt,
    expiresAt: huddle.expiresAt,
  };

  for (const targetUserId of recipientUserIds) {
    try {
      const targetEntry = mentionedEntries.find((m) => m.userId && String(m.userId) === targetUserId);
      const perRecipientPayload = {
        ...sharedPayload,
        mentionedUserId: targetUserId,
        mentionedUsername: String(targetEntry?.username || '').trim(),
        mentionedName: String(targetEntry?.name || '').trim(),
      };
      const participantKey = makeDmParticipantKey(authorId, targetUserId);
      let conv: any = await DirectConversation.findOne({ participantKey });
      const now = new Date();
      const nowIso = now.toISOString();

      if (!conv) {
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
        conv = await DirectConversation.create({
          conversationType: 'direct',
          participantIds: [
            new mongoose.Types.ObjectId(authorId),
            new mongoose.Types.ObjectId(targetUserId),
          ],
          participantKey,
          status: isRequest ? 'REQUEST' : 'ACTIVE',
          requestedByUserId: isRequest ? new mongoose.Types.ObjectId(authorId) : null,
          lastMessageText: mentionText,
          lastMessageType: 'huddle_mention',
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
      }

      const convIdStr = String(conv._id);
      const idempotencyKey = `huddle-mention:${String(huddle._id)}:${targetUserId}`;
      const alreadySent = await DirectMessage.findOne({ idempotencyKey }).select('_id').lean();
      if (alreadySent) {
        continue;
      }

      let createdMsg: any = null;
      try {
        createdMsg = await DirectMessage.create({
          conversationId: conv._id,
          senderUserId: new mongoose.Types.ObjectId(authorId),
          recipientUserId: new mongoose.Types.ObjectId(targetUserId),
          messageType: 'huddle_mention',
          text: mentionText,
          sharedPayload: {
            ...perRecipientPayload,
            originalStoryId: String(huddle._id),
            originalCreatorId: authorId,
            contentStatus: 'available',
            canReshare: huddle.allowReshare !== false,
          },
          reactions: [],
          deletedForUserIds: [],
          deliveredByUser: { [authorId]: nowIso },
          seenByUser: { [authorId]: nowIso },
          deliveredAt: now,
          idempotencyKey,
        });
      } catch (dupErr: any) {
        if (dupErr?.code === 11000) continue;
        throw dupErr;
      }

      const nextUnread = {
        ...(conv.unreadByUser || {}),
        [authorId]: Number(conv.unreadByUser?.[authorId] || 0),
        [targetUserId]: Number(conv.unreadByUser?.[targetUserId] || 0) + 1,
      };
      const nextDeleted = { ...(conv.deletedForUser || {}) };
      delete nextDeleted[targetUserId];

      conv.lastMessageText = mentionText;
      conv.lastMessageType = 'huddle_mention';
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
        messageType: 'huddle_mention',
        text: mentionText,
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
          lastMessageText: mentionText,
          lastMessageType: 'huddle_mention',
          lastMessageAt: nowIso,
          unreadByUser: nextUnread,
          shouldNotifyPeer: !targetInConv,
        }
      );

      const summary = await computeDmUnreadSummaryForUser(targetUserId);
      emitDirectChatEvent({ userIds: [targetUserId] }, 'dm:unread-update', {
        userId: targetUserId,
        unreadCount: summary.unreadCount,
        unreadUsersCount: summary.unreadUsersCount,
      });

      notifyUser({
        userId: targetUserId,
        type: 'STORY_MENTION',
        title: `${handleLabel} mentioned you`,
        message: mentionText,
        entityType: 'Huddle',
        entityId: String(huddle._id),
        link: `/updates?huddle=${encodeURIComponent(String(huddle._id))}&author=${encodeURIComponent(authorId)}`,
        dedupeKey: `huddle-mention-${String(huddle._id)}-${targetUserId}`,
        respectPreference: true,
        metadata: {
          contentType: 'STORY_MENTION',
          referenceId: String(huddle._id),
          huddleId: String(huddle._id),
          conversationId: convIdStr,
          actorUserId: authorId,
          actorName: String(author.name || 'Athlete'),
          actorUsername: authorUsername,
          actorAvatarUrl: String(author.avatarUrl || ''),
          thumbnailUrl: String(sharedPayload.thumbnailUrl || sharedPayload.mediaUrl || ''),
        },
      }).catch(() => {});

      if (!targetInConv) {
        sendWebPushToUser(targetUserId, {
          title: `${handleLabel} mentioned you`,
          body: mentionText,
          url: `/messages/${convIdStr}`,
        }).catch(() => {});
      }
    } catch (err) {
      console.warn('[Huddles] Failed sending mention chat message:', err);
    }
  }
}

// List active (< 24h) Huddles grouped by author
router.get('/community/huddles', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStoreHeaders(res);
  try {
    const now = new Date();
    const viewerId = req.user ? String(req.user._id) : '';

    const activeDocs = await Huddle.find({
      expiresAt: { $gt: now },
      cleanupStatus: 'active',
      isDeleted: { $ne: true },
      isHidden: { $ne: true },
    })
      .sort({ createdAt: 1 })
      .limit(300)
      .lean();

    if (activeDocs.length === 0) {
      res.json({ groups: [], totalHuddles: 0 });
      return;
    }

    let followingSet = new Set<string>();
    let blockedSet = new Set<string>();
    let mutedAuthorSet = new Set<string>();
    let viewerTeamIds = new Set<string>();

    if (viewerId) {
      const [follows, viewerDoc, reverseBlocks, createdTeams] = await Promise.all([
        UserFollow.find({ followerUserId: viewerId, status: 'ACCEPTED' })
          .select('followingUserId')
          .lean(),
        User.findById(viewerId)
          .select('blockedUserIds mutedUserIds followedTeamIds storySettings.mutedStoryAuthorIds')
          .lean(),
        User.find({ blockedUserIds: viewerId }).select('_id').lean(),
        Team.find({ createdBy: viewerId }).select('_id').lean(),
      ]);
      followingSet = new Set(follows.map((f: any) => String(f.followingUserId)));
      for (const b of viewerDoc?.blockedUserIds || []) blockedSet.add(String(b));
      for (const m of viewerDoc?.mutedUserIds || []) blockedSet.add(String(m));
      for (const ma of (viewerDoc as any)?.storySettings?.mutedStoryAuthorIds || []) {
        mutedAuthorSet.add(String(ma));
      }
      for (const rb of reverseBlocks) blockedSet.add(String((rb as any)._id));
      for (const ct of createdTeams) viewerTeamIds.add(String((ct as any)._id));
      const mems: any[] = await TeamMembership.find({
        userId: viewerId,
        status: 'APPROVED',
      })
        .select('teamId')
        .lean()
        .catch(() => []);
      for (const m of mems) {
        if (m.teamId) viewerTeamIds.add(String(m.teamId));
      }
    }

    const authorIds = Array.from(new Set(activeDocs.map((h: any) => String(h.authorUserId))));
    const authors = await User.find({ _id: { $in: authorIds }, isActive: true })
      .select('name username avatarUrl isPrivateProfile suspendedUntil storySettings')
      .lean();
    const authorMap = new Map<string, any>(authors.map((a: any) => [String(a._id), a]));

    const visibleDocs = activeDocs.filter((h: any) => {
      if (new Date(h.expiresAt).getTime() <= Date.now()) return false;
      const aid = String(h.authorUserId);
      if (blockedSet.has(aid)) return false;
      const author = authorMap.get(aid);
      if (!author) return false;
      if (author.suspendedUntil && new Date(author.suspendedUntil).getTime() > Date.now()) {
        return false;
      }

      if (aid === viewerId) return true;

      if (viewerId) {
        const hiddenFrom = Array.isArray(h.hiddenFromUserIds) ? h.hiddenFromUserIds : [];
        const authorHideList = Array.isArray(author.storySettings?.hideStoryFromUserIds)
          ? author.storySettings.hideStoryFromUserIds
          : [];
        if (
          hiddenFrom.some((id: any) => String(id) === viewerId) ||
          authorHideList.some((id: any) => String(id) === viewerId)
        ) {
          return false;
        }
      }

      if (h.privacy === 'close_friends') {
        if (!viewerId) return false;
        const allowed = Array.isArray(h.allowedUserIds) ? h.allowedUserIds : [];
        const closeFriends = Array.isArray(author.storySettings?.closeFriendsIds)
          ? author.storySettings.closeFriendsIds
          : [];
        return (
          allowed.some((id: any) => String(id) === viewerId) ||
          closeFriends.some((id: any) => String(id) === viewerId)
        );
      }
      if (h.privacy === 'custom') {
        if (!viewerId) return false;
        const allowed = Array.isArray(h.allowedUserIds) ? h.allowedUserIds : [];
        const customList = Array.isArray(author.storySettings?.customAllowedUserIds)
          ? author.storySettings.customAllowedUserIds
          : [];
        return (
          allowed.some((id: any) => String(id) === viewerId) ||
          customList.some((id: any) => String(id) === viewerId)
        );
      }
      if (h.privacy === 'followers') {
        return Boolean(viewerId && followingSet.has(aid));
      }
      if (h.privacy === 'team_only') {
        return Boolean(viewerId && h.teamId && viewerTeamIds.has(String(h.teamId)));
      }
      if (author.isPrivateProfile) {
        return Boolean(viewerId && followingSet.has(aid));
      }
      return true;
    });

    const visibleIds = visibleDocs.map((h: any) => String(h._id));
    const [myViews, reactionDocs] = await Promise.all([
      viewerId && visibleIds.length
        ? HuddleView.find({ huddleId: { $in: visibleIds }, viewerUserId: viewerId })
            .select('huddleId')
            .lean()
        : Promise.resolve([]),
      visibleIds.length
        ? HuddleReaction.find({ huddleId: { $in: visibleIds } })
            .select('huddleId userId emoji')
            .lean()
        : Promise.resolve([]),
    ]);
    const viewedSet = new Set(myViews.map((v: any) => String(v.huddleId)));

    const reactionsByHuddle = new Map<string, Map<string, { count: number; reactedByMe: boolean }>>();
    for (const r of reactionDocs as any[]) {
      const hid = String(r.huddleId);
      let emojiMap = reactionsByHuddle.get(hid);
      if (!emojiMap) {
        emojiMap = new Map();
        reactionsByHuddle.set(hid, emojiMap);
      }
      const entry = emojiMap.get(r.emoji) || { count: 0, reactedByMe: false };
      entry.count += 1;
      if (viewerId && String(r.userId) === viewerId) entry.reactedByMe = true;
      emojiMap.set(r.emoji, entry);
    }

    const groupMap = new Map<
      string,
      {
        author: { id: string; name: string; username: string; avatarUrl: string };
        isOwn: boolean;
        isFollowedByMe: boolean;
        isMuted: boolean;
        hasCloseFriends: boolean;
        hasUnseen: boolean;
        latestAt: string;
        items: any[];
      }
    >();

    for (const h of visibleDocs) {
      const aid = String(h.authorUserId);
      const author = authorMap.get(aid);
      if (!author) continue;
      const hid = String(h._id);
      const viewedByMe = aid === viewerId ? true : viewedSet.has(hid);

      let group = groupMap.get(aid);
      if (!group) {
        group = {
          author: {
            id: aid,
            name: author.name,
            username: author.username || '',
            avatarUrl: author.avatarUrl || '',
          },
          isOwn: aid === viewerId,
          isFollowedByMe: aid !== viewerId && followingSet.has(aid),
          isMuted: aid !== viewerId && mutedAuthorSet.has(aid),
          hasCloseFriends: false,
          hasUnseen: false,
          latestAt: new Date(h.createdAt).toISOString(),
          items: [],
        };
        groupMap.set(aid, group);
      }

      if (h.privacy === 'close_friends') group.hasCloseFriends = true;
      if (!viewedByMe) group.hasUnseen = true;
      const itemIso = new Date(h.createdAt).toISOString();
      if (itemIso > group.latestAt) group.latestAt = itemIso;

      const emojiMap = reactionsByHuddle.get(hid);
      const reactions = emojiMap
        ? Array.from(emojiMap.entries()).map(([emoji, v]) => ({
            emoji,
            count: v.count,
            reactedByMe: v.reactedByMe,
          }))
        : [];
      const ss = author.storySettings || {};
      const whoCanReply = ss.whoCanReply || 'everyone';
      const canReply =
        aid !== viewerId &&
        ss.enableReplies !== false &&
        whoCanReply !== 'off' &&
        (whoCanReply === 'everyone' || followingSet.has(aid));
      const canShare =
        aid === viewerId ||
        (h.allowReshare !== false && ss.allowResharing !== false && ss.enableSharing !== false);

      group.items.push(serializeHuddleItem(h, viewedByMe, viewerId, { reactions, canReply, canShare }));
    }

    const groups = Array.from(groupMap.values()).sort((a, b) => {
      if (a.isOwn !== b.isOwn) return a.isOwn ? -1 : 1;
      if (a.isMuted !== b.isMuted) return a.isMuted ? 1 : -1;
      if (a.isFollowedByMe !== b.isFollowedByMe) return a.isFollowedByMe ? -1 : 1;
      if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
      return b.latestAt.localeCompare(a.latestAt);
    });

    res.json({ groups, totalHuddles: visibleDocs.length });
  } catch (err) {
    console.error('[Huddles] List error:', err);
    res.status(500).json({ message: 'Failed to load Huddles.' });
  }
});

// Fetch a single active Huddle (for opening shared Huddles directly in Huddle Viewer)
router.get('/community/huddles/:id', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStoreHeaders(res);
  try {
    const huddleId = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(huddleId)) {
      res.status(404).json({ message: 'Huddle not found.' });
      return;
    }

    const h: any = await Huddle.findById(huddleId).lean();
    if (
      !h ||
      h.isDeleted ||
      h.isHidden ||
      h.cleanupStatus !== 'active' ||
      new Date(h.expiresAt).getTime() <= Date.now()
    ) {
      res.status(404).json({ message: 'This Huddle has expired or is no longer available.', expired: true });
      return;
    }

    const viewerId = req.user ? String(req.user._id) : '';
    const aid = String(h.authorUserId);
    const author: any = await User.findById(aid)
      .select('name username avatarUrl isActive isPrivateProfile blockedUserIds mutedUserIds suspendedUntil storySettings')
      .lean();
    if (
      !author ||
      !author.isActive ||
      (author.suspendedUntil && new Date(author.suspendedUntil).getTime() > Date.now())
    ) {
      res.status(404).json({ message: 'This Huddle is no longer available.', expired: true });
      return;
    }

    let isMutedByMe = false;
    if (viewerId && viewerId !== aid) {
      const viewerDoc: any = await User.findById(viewerId)
        .select('blockedUserIds storySettings.mutedStoryAuthorIds')
        .lean();
      const blocked =
        (author.blockedUserIds || []).some((id: any) => String(id) === viewerId) ||
        (viewerDoc?.blockedUserIds || []).some((id: any) => String(id) === aid);
      if (blocked) {
        res.status(403).json({ message: 'You cannot view this Huddle.', restricted: true });
        return;
      }
      isMutedByMe = ((viewerDoc as any)?.storySettings?.mutedStoryAuthorIds || []).some(
        (id: any) => String(id) === aid
      );
      const hiddenFrom = Array.isArray(h.hiddenFromUserIds) ? h.hiddenFromUserIds : [];
      const authorHideList = Array.isArray(author.storySettings?.hideStoryFromUserIds)
        ? author.storySettings.hideStoryFromUserIds
        : [];
      if (
        hiddenFrom.some((id: any) => String(id) === viewerId) ||
        authorHideList.some((id: any) => String(id) === viewerId)
      ) {
        res.status(403).json({ message: 'You cannot view this Huddle.', restricted: true });
        return;
      }
    }

    let isFollowedByMe = false;
    if (viewerId && viewerId !== aid) {
      const follow = await UserFollow.findOne({
        followerUserId: viewerId,
        followingUserId: aid,
        status: 'ACCEPTED',
      }).lean();
      isFollowedByMe = Boolean(follow);
    }

    if (viewerId !== aid) {
      if (h.privacy === 'close_friends') {
        const allowed = Array.isArray(h.allowedUserIds) ? h.allowedUserIds : [];
        const closeFriends = Array.isArray(author.storySettings?.closeFriendsIds)
          ? author.storySettings.closeFriendsIds
          : [];
        const ok =
          Boolean(viewerId) &&
          (allowed.some((id: any) => String(id) === viewerId) ||
            closeFriends.some((id: any) => String(id) === viewerId));
        if (!ok) {
          res.status(403).json({
            message: 'This Huddle is shared with Close Friends only.',
            restricted: true,
          });
          return;
        }
      } else if (h.privacy === 'custom') {
        const allowed = Array.isArray(h.allowedUserIds) ? h.allowedUserIds : [];
        const customList = Array.isArray(author.storySettings?.customAllowedUserIds)
          ? author.storySettings.customAllowedUserIds
          : [];
        const ok =
          Boolean(viewerId) &&
          (allowed.some((id: any) => String(id) === viewerId) ||
            customList.some((id: any) => String(id) === viewerId));
        if (!ok) {
          res.status(403).json({
            message: 'You do not have permission to view this Huddle.',
            restricted: true,
          });
          return;
        }
      } else if (h.privacy === 'followers' || author.isPrivateProfile) {
        if (!isFollowedByMe) {
          res.status(403).json({
            message: 'Follow this account to view their private Huddle.',
            restricted: true,
          });
          return;
        }
      } else if (h.privacy === 'team_only') {
        let onTeam = false;
        if (viewerId && h.teamId) {
          const [teamOwn, mem] = await Promise.all([
            Team.findOne({ _id: h.teamId, createdBy: viewerId }).select('_id').lean(),
            TeamMembership.findOne({
              teamId: h.teamId,
              userId: viewerId,
              status: 'APPROVED',
            })
              .select('_id')
              .lean(),
          ]);
          onTeam = Boolean(teamOwn || mem);
        }
        if (!onTeam) {
          res.status(403).json({
            message: 'This Huddle is restricted to team squad members.',
            restricted: true,
          });
          return;
        }
      }
    }

    const [myView, reactionDocs] = await Promise.all([
      viewerId
        ? HuddleView.findOne({ huddleId, viewerUserId: viewerId }).select('_id').lean()
        : Promise.resolve(null),
      HuddleReaction.find({ huddleId }).select('userId emoji').lean(),
    ]);
    const emojiCounts = new Map<string, { count: number; reactedByMe: boolean }>();
    for (const r of reactionDocs as any[]) {
      const entry = emojiCounts.get(r.emoji) || { count: 0, reactedByMe: false };
      entry.count += 1;
      if (viewerId && String(r.userId) === viewerId) entry.reactedByMe = true;
      emojiCounts.set(r.emoji, entry);
    }
    const reactions = Array.from(emojiCounts.entries()).map(([emoji, v]) => ({
      emoji,
      count: v.count,
      reactedByMe: v.reactedByMe,
    }));
    const ss = author.storySettings || {};
    const whoCanReply = ss.whoCanReply || 'everyone';
    const canReply =
      aid !== viewerId &&
      ss.enableReplies !== false &&
      whoCanReply !== 'off' &&
      (whoCanReply === 'everyone' || isFollowedByMe);
    const canShare =
      aid === viewerId ||
      (h.allowReshare !== false && ss.allowResharing !== false && ss.enableSharing !== false);

    const viewedByMe = aid === viewerId ? true : Boolean(myView);
    const serialized = serializeHuddleItem(h, viewedByMe, viewerId, { reactions, canReply, canShare });

    res.json({
      huddle: serialized,
      group: {
        author: {
          id: aid,
          name: author.name,
          username: author.username || '',
          avatarUrl: author.avatarUrl || '',
        },
        isOwn: aid === viewerId,
        isFollowedByMe,
        isMuted: isMutedByMe,
        hasCloseFriends: h.privacy === 'close_friends',
        hasUnseen: !viewedByMe,
        latestAt: new Date(h.createdAt).toISOString(),
        items: [serialized],
      },
    });
  } catch (err) {
    console.error('[Huddles] Get single error:', err);
    res.status(500).json({ message: 'Failed to load Huddle.' });
  }
});

// Validate & return reshare info for "Add to Your Huddle"
router.get('/community/huddles/:id/reshare-info', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStoreHeaders(res);
  try {
    const huddleId = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(huddleId)) {
      res.status(404).json({ message: 'This Huddle is no longer available.', expired: true });
      return;
    }

    const h: any = await Huddle.findById(huddleId).lean();
    if (
      !h ||
      h.isDeleted ||
      h.isHidden ||
      h.cleanupStatus !== 'active' ||
      new Date(h.expiresAt).getTime() <= Date.now()
    ) {
      res.status(404).json({
        message: 'This Huddle has expired or is no longer available.',
        expired: true,
      });
      return;
    }

    const viewerId = String(req.user!._id);
    const aid = String(h.authorUserId);
    const author: any = await User.findById(aid)
      .select('name username avatarUrl isActive isPrivateProfile blockedUserIds mutedUserIds suspendedUntil storySettings')
      .lean();
    if (
      !author ||
      !author.isActive ||
      (author.suspendedUntil && new Date(author.suspendedUntil).getTime() > Date.now())
    ) {
      res.status(404).json({ message: 'This Huddle is no longer available.', expired: true });
      return;
    }

    if (viewerId !== aid) {
      if (h.allowReshare === false || author.storySettings?.allowResharing === false) {
        res.status(403).json({
          message: 'The creator has turned off resharing for this Huddle.',
          restricted: true,
        });
        return;
      }
      const viewerDoc: any = await User.findById(viewerId).select('blockedUserIds').lean();
      const blocked =
        (author.blockedUserIds || []).some((id: any) => String(id) === viewerId) ||
        (viewerDoc?.blockedUserIds || []).some((id: any) => String(id) === aid);
      if (blocked) {
        res.status(403).json({ message: 'You cannot reshare this Huddle.', restricted: true });
        return;
      }
      const hiddenFrom = Array.isArray(h.hiddenFromUserIds) ? h.hiddenFromUserIds : [];
      const authorHideList = Array.isArray(author.storySettings?.hideStoryFromUserIds)
        ? author.storySettings.hideStoryFromUserIds
        : [];
      if (
        hiddenFrom.some((id: any) => String(id) === viewerId) ||
        authorHideList.some((id: any) => String(id) === viewerId)
      ) {
        res.status(403).json({ message: 'You cannot reshare this Huddle.', restricted: true });
        return;
      }

      const isMentioned = Array.isArray(h.mentionedUsers)
        ? h.mentionedUsers.some((m: any) => m.userId && String(m.userId) === viewerId)
        : false;

      if (!isMentioned) {
        if (h.privacy === 'close_friends') {
          const allowed = Array.isArray(h.allowedUserIds) ? h.allowedUserIds : [];
          const cf = Array.isArray(author.storySettings?.closeFriendsIds)
            ? author.storySettings.closeFriendsIds
            : [];
          if (
            !allowed.some((id: any) => String(id) === viewerId) &&
            !cf.some((id: any) => String(id) === viewerId)
          ) {
            res.status(403).json({
              message: 'You do not have permission to reshare this Close Friends Huddle.',
              restricted: true,
            });
            return;
          }
        } else if (h.privacy === 'custom') {
          const allowed = Array.isArray(h.allowedUserIds) ? h.allowedUserIds : [];
          const custom = Array.isArray(author.storySettings?.customAllowedUserIds)
            ? author.storySettings.customAllowedUserIds
            : [];
          if (
            !allowed.some((id: any) => String(id) === viewerId) &&
            !custom.some((id: any) => String(id) === viewerId)
          ) {
            res.status(403).json({
              message: 'You do not have permission to reshare this private Huddle.',
              restricted: true,
            });
            return;
          }
        } else if (h.privacy === 'followers' || author.isPrivateProfile) {
          const follow = await UserFollow.findOne({
            followerUserId: viewerId,
            followingUserId: aid,
            status: 'ACCEPTED',
          }).lean();
          if (!follow) {
            res.status(403).json({
              message: 'You do not have permission to reshare this private Huddle.',
              restricted: true,
            });
            return;
          }
        } else if (h.privacy === 'team_only') {
          const [teamOwn, mem] = h.teamId
            ? await Promise.all([
                Team.findOne({ _id: h.teamId, createdBy: viewerId }).select('_id').lean(),
                TeamMembership.findOne({ teamId: h.teamId, userId: viewerId, status: 'APPROVED' })
                  .select('_id')
                  .lean(),
              ])
            : [null, null];
          if (!teamOwn && !mem) {
            res.status(403).json({
              message: 'This Huddle is restricted to team squad members.',
              restricted: true,
            });
            return;
          }
        }
      }
    }

    if (h.mediaType !== 'text' && !h.mediaUrl) {
      res.status(404).json({
        message: 'Original media for this Huddle is no longer available.',
        expired: true,
      });
      return;
    }

    // Preserve root creator attribution when resharing a reshared Huddle
    const rootCreator =
      h.sharedFromHuddle && h.sharedFromHuddle.creatorUserId
        ? {
            id: String(h.sharedFromHuddle.creatorUserId),
            name: h.sharedFromHuddle.creatorName || author.name || 'Athlete',
            username: h.sharedFromHuddle.creatorUsername || author.username || '',
            avatarUrl: h.sharedFromHuddle.creatorAvatarUrl || author.avatarUrl || '',
          }
        : {
            id: aid,
            name: author.name || 'Athlete',
            username: author.username || '',
            avatarUrl: author.avatarUrl || '',
          };

    res.json({
      huddle: {
        id: String(h._id),
        mediaType: h.mediaType,
        mediaUrl: h.mediaUrl || '',
        thumbnailUrl:
          h.thumbnailUrl || (h.mediaType === 'video' ? deriveServerVideoThumbnailUrl(h.mediaUrl) : ''),
        durationSeconds: h.durationSeconds ?? null,
        mediaWidth: h.mediaWidth ?? null,
        mediaHeight: h.mediaHeight ?? null,
        aspectRatio: resolveHuddleAspectRatio(h.mediaWidth, h.mediaHeight, h.aspectRatio, h.mediaType),
        textCard: h.textCard || null,
        sportType: h.sportType || '',
        expiresAt: h.expiresAt,
      },
      creator: rootCreator,
    });
  } catch (err) {
    console.error('[Huddles] Reshare info error:', err);
    res.status(500).json({ message: 'Failed to load Huddle for resharing.' });
  }
});

// Publish a 24h Huddle
router.post('/community/huddles', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const mediaType = ['image', 'video', 'text'].includes(req.body.mediaType)
      ? (req.body.mediaType as 'image' | 'video' | 'text')
      : 'image';
    const caption = sanitizeText(req.body.caption, 400);
    const sportType = sanitizeText(req.body.sportType, 50);
    const privacy: HuddlePrivacy = [
      'public',
      'followers',
      'team_only',
      'close_friends',
      'custom',
    ].includes(req.body.privacy)
      ? (req.body.privacy as HuddlePrivacy)
      : 'public';
    const teamId =
      req.body.teamId && mongoose.Types.ObjectId.isValid(String(req.body.teamId))
        ? String(req.body.teamId)
        : null;
    const authorSettings = (user as any).storySettings || {};
    const allowReshare =
      typeof req.body.allowReshare === 'boolean'
        ? req.body.allowReshare
        : authorSettings.allowResharing !== false;
    const rawLink = req.body.linkSticker;
    const cleanLinkUrl = rawLink && typeof rawLink === 'object' ? sanitizeHttpUrl(rawLink.url) : '';
    const linkSticker = cleanLinkUrl
      ? {
          url: cleanLinkUrl,
          label: sanitizeText(rawLink.label || 'Open Link', 60),
          x: typeof rawLink.x === 'number' && Number.isFinite(rawLink.x) ? Math.max(10, Math.min(90, rawLink.x)) : 50,
          y: typeof rawLink.y === 'number' && Number.isFinite(rawLink.y) ? Math.max(15, Math.min(85, rawLink.y)) : 78,
        }
      : null;
    const hiddenFromUserIds = Array.isArray(authorSettings.hideStoryFromUserIds)
      ? authorSettings.hideStoryFromUserIds
          .map(String)
          .filter((id: string) => mongoose.Types.ObjectId.isValid(id))
          .map((id: string) => new mongoose.Types.ObjectId(id))
      : [];
    const allowedUserIds =
      privacy === 'close_friends' && Array.isArray(authorSettings.closeFriendsIds)
        ? authorSettings.closeFriendsIds
            .map(String)
            .filter((id: string) => mongoose.Types.ObjectId.isValid(id))
            .map((id: string) => new mongoose.Types.ObjectId(id))
        : privacy === 'custom' && Array.isArray(authorSettings.customAllowedUserIds)
          ? authorSettings.customAllowedUserIds
              .map(String)
              .filter((id: string) => mongoose.Types.ObjectId.isValid(id))
              .map((id: string) => new mongoose.Types.ObjectId(id))
          : [];

    if (privacy === 'team_only') {
      if (!teamId) {
        res.status(400).json({ message: 'Please select a team for a team-only Huddle.' });
        return;
      }
      const userId = String(user._id);
      const [teamOwn, mem] = await Promise.all([
        Team.findOne({ _id: teamId, createdBy: userId }).select('_id').lean(),
        TeamMembership.findOne({ teamId, userId, status: 'APPROVED' }).select('_id').lean(),
      ]);
      if (!teamOwn && !mem) {
        res.status(403).json({ message: 'You can only share team-only Huddles to your own teams.' });
        return;
      }
    }

    let mediaUrl = '';
    let mediaPublicId = '';
    let mediaResourceType: 'image' | 'video' | '' = '';
    let thumbnailUrl = '';
    let durationSeconds: number | null = null;
    const rawWidth = Number(req.body.mediaWidth);
    const rawHeight = Number(req.body.mediaHeight);
    const mediaWidth = Number.isFinite(rawWidth) && rawWidth > 0 ? Math.round(rawWidth) : null;
    const mediaHeight = Number.isFinite(rawHeight) && rawHeight > 0 ? Math.round(rawHeight) : null;
    const aspectRatio = resolveHuddleAspectRatio(
      mediaWidth,
      mediaHeight,
      req.body.aspectRatio,
      mediaType
    );
    let textCard: { text: string; bgStyle: string } | undefined;

    const rawSharedReelId = String(req.body.sharedReelId || '').trim();
    const rawSharedHuddleId = String(req.body.sharedHuddleId || '').trim();
    const rawSharedPostId = String(req.body.sharedPostId || '').trim();
    const showMentionedPeople = req.body.showMentionedPeople !== false;
    const authorBlockedIds = Array.isArray((user as any).blockedUserIds)
      ? (user as any).blockedUserIds.map(String)
      : [];
    const verifiedMentions = await resolveVerifiedHuddleMentions(
      req.body.mentionedUsers,
      String(user._id),
      authorBlockedIds
    );
    const verifiedEntityMentions = await resolveVerifiedEntityMentions(req.body.entityMentions);
    const sanitizedInteractiveStickers = await resolveAndSanitizeInteractiveStickers(
      req.body.interactiveStickers,
      String(user._id)
    );
    const reshareTransform =
      rawSharedHuddleId || rawSharedPostId
        ? sanitizeReshareTransform(req.body.reshareTransform)
        : null;

    let sharedFromReel: {
      reelId: any;
      creatorUserId: any;
      creatorName: string;
      creatorUsername: string;
      creatorAvatarUrl: string;
    } | null = null;
    let sharedFromHuddle: {
      huddleId: any;
      creatorUserId: any;
      creatorName: string;
      creatorUsername: string;
      creatorAvatarUrl: string;
    } | null = null;
    let sharedFromPost: {
      postId: any;
      creatorUserId: any;
      creatorName: string;
      creatorUsername: string;
      creatorAvatarUrl: string;
      captionPreview: string;
      mediaPreviewUrl: string;
      mediaType: 'image' | 'video' | 'text';
    } | null = null;
    let resolvedMediaType: 'image' | 'video' | 'text' = mediaType;

    if (rawSharedHuddleId) {
      if (!mongoose.Types.ObjectId.isValid(rawSharedHuddleId)) {
        res.status(400).json({ message: 'Invalid Huddle ID for reshare.' });
        return;
      }
      const sourceHuddle: any = await Huddle.findById(rawSharedHuddleId).lean();
      if (
        !sourceHuddle ||
        sourceHuddle.isDeleted ||
        sourceHuddle.isHidden ||
        sourceHuddle.cleanupStatus !== 'active' ||
        new Date(sourceHuddle.expiresAt).getTime() <= Date.now()
      ) {
        res.status(404).json({
          message: 'This Huddle has expired or is no longer available to reshare.',
          expired: true,
        });
        return;
      }

      const meId = String(user._id);
      const sourceAuthorId = String(sourceHuddle.authorUserId);
      const sourceAuthor: any = await User.findById(sourceAuthorId)
        .select('name username avatarUrl isActive isPrivateProfile blockedUserIds suspendedUntil')
        .lean();
      if (
        !sourceAuthor ||
        sourceAuthor.isActive === false ||
        (sourceAuthor.suspendedUntil && new Date(sourceAuthor.suspendedUntil).getTime() > Date.now())
      ) {
        res.status(404).json({ message: 'Original creator is unavailable.', expired: true });
        return;
      }

      if (meId !== sourceAuthorId) {
        const blocked =
          (sourceAuthor.blockedUserIds || []).some((id: any) => String(id) === meId) ||
          authorBlockedIds.includes(sourceAuthorId);
        if (blocked) {
          res.status(403).json({ message: 'You cannot reshare this Huddle.' });
          return;
        }
        const isMentioned = Array.isArray(sourceHuddle.mentionedUsers)
          ? sourceHuddle.mentionedUsers.some((m: any) => m.userId && String(m.userId) === meId)
          : false;
        if (!isMentioned) {
          if (sourceHuddle.privacy === 'followers' || sourceAuthor.isPrivateProfile) {
            const follows = await UserFollow.findOne({
              followerUserId: meId,
              followingUserId: sourceAuthorId,
              status: 'ACCEPTED',
            }).lean();
            if (!follows) {
              res.status(403).json({ message: 'You cannot reshare this private Huddle.' });
              return;
            }
          } else if (sourceHuddle.privacy === 'team_only') {
            const [teamOwn, mem] = sourceHuddle.teamId
              ? await Promise.all([
                  Team.findOne({ _id: sourceHuddle.teamId, createdBy: meId }).select('_id').lean(),
                  TeamMembership.findOne({ teamId: sourceHuddle.teamId, userId: meId, status: 'APPROVED' })
                    .select('_id')
                    .lean(),
                ])
              : [null, null];
            if (!teamOwn && !mem) {
              res.status(403).json({ message: 'You cannot reshare a team-only Huddle you are not in.' });
              return;
            }
          }
        }
      }

      // Preserve root creator attribution even if resharing an already-reshared Huddle
      sharedFromHuddle =
        sourceHuddle.sharedFromHuddle && sourceHuddle.sharedFromHuddle.creatorUserId
          ? {
              huddleId: sourceHuddle._id,
              creatorUserId: sourceHuddle.sharedFromHuddle.creatorUserId,
              creatorName: sanitizeText(sourceHuddle.sharedFromHuddle.creatorName || 'Athlete', 120),
              creatorUsername: sanitizeText(sourceHuddle.sharedFromHuddle.creatorUsername || '', 60),
              creatorAvatarUrl: sourceHuddle.sharedFromHuddle.creatorAvatarUrl
                ? sanitizeImageUrl(sourceHuddle.sharedFromHuddle.creatorAvatarUrl)
                : '',
            }
          : {
              huddleId: sourceHuddle._id,
              creatorUserId: sourceAuthor._id,
              creatorName: sanitizeText(sourceAuthor.name || 'Athlete', 120),
              creatorUsername: sanitizeText(sourceAuthor.username || '', 60),
              creatorAvatarUrl: sourceAuthor.avatarUrl ? sanitizeImageUrl(sourceAuthor.avatarUrl) : '',
            };

      const suppliedEditedUrl = req.body.mediaUrl ? sanitizeImageUrl(req.body.mediaUrl) : '';
      if (suppliedEditedUrl && suppliedEditedUrl !== sourceHuddle.mediaUrl) {
        // User baked visual edits (filters/stickers/draw/text) into a fresh image
        mediaUrl = suppliedEditedUrl;
        mediaPublicId = sanitizeText(req.body.mediaPublicId, 200);
        resolvedMediaType = mediaType;
        mediaResourceType = mediaType === 'video' ? 'video' : 'image';
        thumbnailUrl = req.body.thumbnailUrl ? sanitizeImageUrl(req.body.thumbnailUrl) : '';
      } else {
        // Reuse original media directly without duplicating storage!
        resolvedMediaType = sourceHuddle.mediaType;
        mediaUrl = sourceHuddle.mediaUrl || '';
        mediaPublicId = ''; // Never let reshared Huddle delete the original asset
        mediaResourceType =
          resolvedMediaType === 'video' ? 'video' : resolvedMediaType === 'image' ? 'image' : '';
        thumbnailUrl =
          sourceHuddle.thumbnailUrl ||
          (resolvedMediaType === 'video' ? deriveServerVideoThumbnailUrl(mediaUrl) : '');
        durationSeconds = sourceHuddle.durationSeconds ?? null;
        if (resolvedMediaType === 'text') {
          textCard = {
            text: sanitizeText(sourceHuddle.textCard?.text || caption || 'Huddle', 260),
            bgStyle: sanitizeText(sourceHuddle.textCard?.bgStyle || 'ember', 40) || 'ember',
          };
        } else if (!mediaUrl) {
          res.status(404).json({ message: 'Original Huddle media is unavailable.', expired: true });
          return;
        }
      }
    } else if (rawSharedPostId) {
      if (!mongoose.Types.ObjectId.isValid(rawSharedPostId)) {
        res.status(400).json({ message: 'Invalid Post ID for story share.' });
        return;
      }
      const sourcePost: any = await SocialPost.findById(rawSharedPostId).lean();
      if (
        !sourcePost ||
        sourcePost.isDeleted ||
        sourcePost.isHidden ||
        sourcePost.approvalStatus === 'REJECTED'
      ) {
        res.status(404).json({
          message: 'This post is no longer available to share.',
          deleted: true,
        });
        return;
      }
      const meId = String(user._id);
      const sourceAuthorId = String(sourcePost.authorUserId);
      const sourceAuthor: any = await User.findById(sourceAuthorId)
        .select('name username avatarUrl isActive isPrivateProfile blockedUserIds suspendedUntil')
        .lean();
      if (
        !sourceAuthor ||
        !sourceAuthor.isActive ||
        (sourceAuthor.suspendedUntil && new Date(sourceAuthor.suspendedUntil).getTime() > Date.now())
      ) {
        res.status(404).json({ message: 'Original post author is unavailable.' });
        return;
      }
      if (meId !== sourceAuthorId) {
        if (sourcePost.allowShareToStory === false) {
          res.status(403).json({ message: 'The creator has turned off story sharing for this post.' });
          return;
        }
        const blocked =
          (sourceAuthor.blockedUserIds || []).some((id: any) => String(id) === meId) ||
          authorBlockedIds.includes(sourceAuthorId);
        if (blocked) {
          res.status(403).json({ message: 'You cannot share this post to your story.' });
          return;
        }
        if (sourceAuthor.isPrivateProfile) {
          const follow = await UserFollow.findOne({
            followerUserId: meId,
            followingUserId: sourceAuthorId,
            status: 'ACCEPTED',
          }).lean();
          if (!follow) {
            res.status(403).json({ message: 'Cannot share a private post to your story.' });
            return;
          }
        }
      }

      const firstItem =
        Array.isArray(sourcePost.mediaItems) && sourcePost.mediaItems.length > 0
          ? sourcePost.mediaItems[0]
          : null;
      const postMediaType: 'image' | 'video' | 'text' = firstItem
        ? firstItem.type === 'video'
          ? 'video'
          : 'image'
        : 'text';
      const postPreviewUrl = firstItem
        ? firstItem.thumbnailUrl ||
          (firstItem.type === 'video' ? deriveServerVideoThumbnailUrl(firstItem.url) : firstItem.url) ||
          ''
        : '';

      sharedFromPost = {
        postId: sourcePost._id,
        creatorUserId: sourceAuthor._id,
        creatorName: sanitizeText(sourceAuthor.name || 'Athlete', 120),
        creatorUsername: sanitizeText(sourceAuthor.username || '', 60),
        creatorAvatarUrl: sourceAuthor.avatarUrl ? sanitizeImageUrl(sourceAuthor.avatarUrl) : '',
        captionPreview: sanitizeText(sourcePost.caption || '', 260),
        mediaPreviewUrl: postPreviewUrl ? sanitizeImageUrl(postPreviewUrl) : '',
        mediaType: postMediaType,
      };

      const suppliedEditedUrl = req.body.mediaUrl ? sanitizeImageUrl(req.body.mediaUrl) : '';
      if (suppliedEditedUrl) {
        mediaUrl = suppliedEditedUrl;
        mediaPublicId = sanitizeText(req.body.mediaPublicId, 200);
        resolvedMediaType = mediaType;
        mediaResourceType = mediaType === 'video' ? 'video' : 'image';
        thumbnailUrl = req.body.thumbnailUrl ? sanitizeImageUrl(req.body.thumbnailUrl) : '';
      } else {
        // Reuse original post media reference without duplicating files
        resolvedMediaType = postMediaType;
        mediaUrl = firstItem?.url ? sanitizeImageUrl(firstItem.url) : '';
        mediaPublicId = ''; // Never let 24h cleanup delete original post asset
        mediaResourceType =
          postMediaType === 'video' ? 'video' : postMediaType === 'image' ? 'image' : '';
        thumbnailUrl = postPreviewUrl ? sanitizeImageUrl(postPreviewUrl) : '';
        if (postMediaType === 'text') {
          textCard = {
            text: sanitizeText(sourcePost.caption || caption || 'Shared post', 260),
            bgStyle: sanitizeText(req.body.textCard?.bgStyle || 'ember', 40) || 'ember',
          };
        }
      }
    } else if (mediaType === 'text') {
      const cardText = sanitizeText(req.body.textCard?.text || caption, 260);
      if (!cardText) {
        res.status(400).json({ message: 'Please enter text for your Huddle card.' });
        return;
      }
      textCard = {
        text: cardText,
        bgStyle: sanitizeText(req.body.textCard?.bgStyle || 'ember', 40) || 'ember',
      };
    } else if (rawSharedReelId) {
      if (!mongoose.Types.ObjectId.isValid(rawSharedReelId)) {
        res.status(400).json({ message: 'Invalid Skill ID for Huddle share.' });
        return;
      }
      const sourceReel: any = await Reel.findById(rawSharedReelId).lean();
      if (!sourceReel || sourceReel.isDeleted || sourceReel.isHidden) {
        res.status(404).json({ message: 'This Skill video is no longer available.' });
        return;
      }
      const creator: any = await User.findById(sourceReel.authorUserId)
        .select('name username avatarUrl isActive isPrivateProfile blockedUserIds suspendedUntil')
        .lean();
      if (
        !creator ||
        creator.isActive === false ||
        (creator.suspendedUntil && new Date(creator.suspendedUntil).getTime() > Date.now())
      ) {
        res.status(404).json({ message: 'Original creator is unavailable.' });
        return;
      }
      const meId = String(user._id);
      const creatorId = String(sourceReel.authorUserId);
      if (meId !== creatorId) {
        const blocked =
          (creator.blockedUserIds || []).some((id: any) => String(id) === meId) ||
          authorBlockedIds.includes(creatorId);
        if (blocked) {
          res.status(403).json({ message: 'You cannot share this Skill video.' });
          return;
        }
        if (creator.isPrivateProfile) {
          const follows = await UserFollow.findOne({
            followerUserId: meId,
            followingUserId: creatorId,
            status: 'ACCEPTED',
          })
            .select('_id')
            .lean();
          if (!follows) {
            res.status(403).json({ message: 'You cannot share a private account Skill video.' });
            return;
          }
        }
      }
      mediaUrl = sanitizeImageUrl(sourceReel.playbackUrl || sourceReel.rawUrl);
      if (!mediaUrl) {
        res.status(400).json({ message: 'Skill video URL is unavailable.' });
        return;
      }
      // Keep mediaPublicId empty on reshared Skill Huddles so 24h cleanup never deletes the source Skill media
      mediaPublicId = '';
      mediaResourceType = 'video';
      thumbnailUrl = deriveServerVideoThumbnailUrl(
        mediaUrl,
        sourceReel.thumbnailUrl ? sanitizeImageUrl(sourceReel.thumbnailUrl) : ''
      );
      durationSeconds =
        typeof sourceReel.durationSeconds === 'number' && Number.isFinite(sourceReel.durationSeconds)
          ? Number(sourceReel.durationSeconds)
          : null;
      sharedFromReel = {
        reelId: sourceReel._id,
        creatorUserId: creator._id,
        creatorName: sanitizeText(creator.name || 'Athlete', 120),
        creatorUsername: sanitizeText(creator.username || '', 60),
        creatorAvatarUrl: creator.avatarUrl ? sanitizeImageUrl(creator.avatarUrl) : '',
      };
    } else {
      mediaUrl = sanitizeImageUrl(req.body.mediaUrl);
      if (!mediaUrl) {
        res.status(400).json({ message: 'Media URL is required for image/video Huddles.' });
        return;
      }
      mediaPublicId = sanitizeText(req.body.mediaPublicId, 200);
      mediaResourceType = mediaType === 'video' ? 'video' : 'image';
      const explicitThumb = req.body.thumbnailUrl ? sanitizeImageUrl(req.body.thumbnailUrl) : '';
      thumbnailUrl =
        mediaType === 'video'
          ? deriveServerVideoThumbnailUrl(mediaUrl, explicitThumb)
          : explicitThumb;
      durationSeconds =
        typeof req.body.durationSeconds === 'number' && Number.isFinite(req.body.durationSeconds)
          ? Number(req.body.durationSeconds)
          : null;
      if (
        mediaType === 'video' &&
        durationSeconds !== null &&
        durationSeconds > MAX_SHORT_VIDEO_TOLERANCE_SECONDS
      ) {
        res.status(400).json({ message: 'Huddle videos must be 15 seconds or less.' });
        return;
      }
    }

    const nowMs = Date.now();
    const expiresAt = new Date(nowMs + HUDDLE_TTL_MS);

    const created: any = await Huddle.create({
      authorUserId: user._id,
      mediaType: resolvedMediaType,
      mediaUrl,
      mediaPublicId,
      mediaResourceType,
      thumbnailUrl,
      durationSeconds,
      mediaWidth,
      mediaHeight,
      aspectRatio: resolveHuddleAspectRatio(mediaWidth, mediaHeight, req.body.aspectRatio, resolvedMediaType),
      muteOriginalAudio: Boolean(req.body.muteOriginalAudio),
      audioUrl:
        typeof req.body.audioUrl === 'string' && req.body.audioUrl.trim()
          ? sanitizeImageUrl(req.body.audioUrl.trim())
          : '',
      audioPublicId:
        typeof req.body.audioPublicId === 'string'
          ? sanitizeText(req.body.audioPublicId, 200)
          : '',
      caption,
      textCard,
      sportType,
      privacy,
      teamId: privacy === 'team_only' ? teamId : null,
      hiddenFromUserIds,
      allowedUserIds,
      allowReshare,
      linkSticker,
      isArchived: authorSettings.archiveEnabled !== false,
      linkedTournamentId:
        req.body.linkedTournamentId &&
        mongoose.Types.ObjectId.isValid(String(req.body.linkedTournamentId))
          ? String(req.body.linkedTournamentId)
          : null,
      linkedAcademyId:
        req.body.linkedAcademyId &&
        mongoose.Types.ObjectId.isValid(String(req.body.linkedAcademyId))
          ? String(req.body.linkedAcademyId)
          : null,
      mentionedUsers: verifiedMentions,
      showMentionedPeople,
      entityMentions: verifiedEntityMentions,
      interactiveStickers: sanitizedInteractiveStickers,
      ...(req.body.challengeId && mongoose.Types.ObjectId.isValid(String(req.body.challengeId))
        ? { challengeId: new mongoose.Types.ObjectId(String(req.body.challengeId)) }
        : {}),
      ...(req.body.matchMemoryId && mongoose.Types.ObjectId.isValid(String(req.body.matchMemoryId))
        ? { matchMemoryId: new mongoose.Types.ObjectId(String(req.body.matchMemoryId)) }
        : {}),
      ...(req.body.academySpotlight && typeof req.body.academySpotlight === 'object'
        ? {
            academySpotlight: {
              academyId:
                req.body.academySpotlight.academyId &&
                mongoose.Types.ObjectId.isValid(String(req.body.academySpotlight.academyId))
                  ? new mongoose.Types.ObjectId(String(req.body.academySpotlight.academyId))
                  : null,
              templateId: sanitizeText(req.body.academySpotlight.templateId || '', 50),
              ctaType: sanitizeText(req.body.academySpotlight.ctaType || 'view_academy', 40),
              ctaLabel: sanitizeText(req.body.academySpotlight.ctaLabel || 'View Academy', 40),
            },
          }
        : {}),
      ...(req.body.achievementMeta && typeof req.body.achievementMeta === 'object'
        ? {
            achievementMeta: {
              sourceMatchId: sanitizeText(req.body.achievementMeta.sourceMatchId || '', 60),
              milestoneKey: sanitizeText(req.body.achievementMeta.milestoneKey || '', 80),
              title: sanitizeText(req.body.achievementMeta.title || '', 120),
              sport: sanitizeText(req.body.achievementMeta.sport || '', 40),
              verified: true,
            },
          }
        : {}),
      ...(sharedFromReel ? { sharedFromReel } : {}),
      ...(sharedFromHuddle ? { sharedFromHuddle } : {}),
      ...(sharedFromPost ? { sharedFromPost } : {}),
      ...(reshareTransform ? { reshareTransform } : {}),
      expiresAt,
      cleanupStatus: 'active',
    });

    const createdPlain = created.toObject ? created.toObject() : created;

    emitCommunityEvent('community:huddle:new', {
      huddleId: String(created._id),
      authorUserId: String(user._id),
      privacy: created.privacy,
      isPrivateAuthor: Boolean(user.isPrivateProfile),
    });

    if (verifiedMentions.length > 0) {
      void sendHuddleMentionChatMessages({
        huddle: createdPlain,
        author: user,
        mentionedEntries: verifiedMentions,
      });
    }
    if (verifiedEntityMentions.length > 0) {
      void notifyEntityMentionAdmins({
        huddle: createdPlain,
        author: user,
        entityMentions: verifiedEntityMentions,
      });
    }
    // Notify original creator when a Huddle or Post is reshared to Story
    if (
      sharedFromHuddle?.creatorUserId &&
      String(sharedFromHuddle.creatorUserId) !== String(user._id)
    ) {
      const resharerHandle = user.username ? `@${user.username}` : user.name || 'Someone';
      void notifyUser({
        userId: String(sharedFromHuddle.creatorUserId),
        type: 'STORY_MENTION',
        title: `${resharerHandle} reshared your story`,
        message: `${resharerHandle} added your story to their story.`,
        entityType: 'Huddle',
        entityId: String(created._id),
        link: `/updates?huddle=${encodeURIComponent(String(created._id))}&author=${encodeURIComponent(String(user._id))}`,
        dedupeKey: `story-reshare-${String(created._id)}-${String(sharedFromHuddle.creatorUserId)}`,
        respectPreference: true,
        metadata: {
          contentType: 'STORY_MENTION',
          reshareType: 'story_reshare',
          referenceId: String(created._id),
          originalStoryId: String(sharedFromHuddle.huddleId || ''),
          actorUserId: String(user._id),
          actorName: String(user.name || 'Athlete'),
          actorUsername: String(user.username || ''),
          actorAvatarUrl: String(user.avatarUrl || ''),
          thumbnailUrl: String(thumbnailUrl || mediaUrl || ''),
        },
      });
    }
    if (
      sharedFromPost?.creatorUserId &&
      String(sharedFromPost.creatorUserId) !== String(user._id)
    ) {
      const resharerHandle = user.username ? `@${user.username}` : user.name || 'Someone';
      void notifyUser({
        userId: String(sharedFromPost.creatorUserId),
        type: 'POST_MENTION',
        title: `${resharerHandle} shared your post`,
        message: `${resharerHandle} shared your post to their story.`,
        entityType: 'Huddle',
        entityId: String(created._id),
        link: `/updates?huddle=${encodeURIComponent(String(created._id))}&author=${encodeURIComponent(String(user._id))}`,
        dedupeKey: `post-to-story-${String(created._id)}-${String(sharedFromPost.creatorUserId)}`,
        respectPreference: true,
        metadata: {
          contentType: 'POST_MENTION',
          reshareType: 'post_share',
          referenceId: String(created._id),
          originalPostId: String(sharedFromPost.postId || ''),
          actorUserId: String(user._id),
          actorName: String(user.name || 'Athlete'),
          actorUsername: String(user.username || ''),
          actorAvatarUrl: String(user.avatarUrl || ''),
          thumbnailUrl: String(sharedFromPost.mediaPreviewUrl || thumbnailUrl || ''),
        },
      });
    }

    res.status(201).json({
      huddle: serializeHuddleItem(createdPlain, true, String(user._id)),
    });
  } catch (err) {
    console.error('[Huddles] Create error:', err);
    res.status(500).json({ message: 'Failed to publish Huddle.' });
  }
});

// Record unique view on an active (< 24h) Huddle
router.post('/community/huddles/:id/view', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const huddleId = String(req.params.id || '').trim();
    const viewerId = String(req.user!._id);
    if (!mongoose.Types.ObjectId.isValid(huddleId)) {
      res.status(404).json({ message: 'Huddle not found.' });
      return;
    }

    const huddle: any = await Huddle.findById(huddleId);
    if (
      !huddle ||
      huddle.isDeleted ||
      huddle.isHidden ||
      huddle.cleanupStatus !== 'active' ||
      new Date(huddle.expiresAt).getTime() <= Date.now()
    ) {
      res.status(404).json({ message: 'Huddle has expired or is unavailable.' });
      return;
    }

    const aid = String(huddle.authorUserId);
    if (aid !== viewerId) {
      const [author, viewerDoc]: [any, any] = await Promise.all([
        User.findById(aid)
          .select('isActive isPrivateProfile blockedUserIds suspendedUntil')
          .lean(),
        User.findById(viewerId).select('blockedUserIds').lean(),
      ]);
      if (
        !author ||
        !author.isActive ||
        (author.suspendedUntil && new Date(author.suspendedUntil).getTime() > Date.now())
      ) {
        res.status(404).json({ message: 'Huddle has expired or is unavailable.' });
        return;
      }
      const blocked =
        (author.blockedUserIds || []).some((id: any) => String(id) === viewerId) ||
        (viewerDoc?.blockedUserIds || []).some((id: any) => String(id) === aid);
      if (blocked) {
        res.status(403).json({ message: 'You cannot view this Huddle.' });
        return;
      }
      if (huddle.privacy === 'followers' || author.isPrivateProfile) {
        const follows = await UserFollow.findOne({
          followerUserId: viewerId,
          followingUserId: aid,
          status: 'ACCEPTED',
        })
          .select('_id')
          .lean();
        if (!follows) {
          res.status(403).json({ message: 'Follow this account to view their private Huddle.' });
          return;
        }
      } else if (huddle.privacy === 'team_only') {
        const [teamOwn, mem] = huddle.teamId
          ? await Promise.all([
              Team.findOne({ _id: huddle.teamId, createdBy: viewerId }).select('_id').lean(),
              TeamMembership.findOne({ teamId: huddle.teamId, userId: viewerId, status: 'APPROVED' })
                .select('_id')
                .lean(),
            ])
          : [null, null];
        if (!teamOwn && !mem) {
          res.status(403).json({ message: 'This Huddle is restricted to team squad members.' });
          return;
        }
      }
    }

    let isNewView = false;
    if (aid !== viewerId) {
      const existing = await HuddleView.findOne({ huddleId, viewerUserId: viewerId }).lean();
      if (!existing) {
        try {
          await HuddleView.create({ huddleId, viewerUserId: viewerId, viewedAt: new Date() });
          isNewView = true;
        } catch (dupErr: any) {
          if (dupErr?.code !== 11000) throw dupErr;
        }
        const viewsCount = await HuddleView.countDocuments({ huddleId });
        huddle.viewsCount = viewsCount;
        await huddle.save();
        if (isNewView) {
          emitCommunityEvent('community:huddle:viewed', {
            huddleId,
            authorUserId: String(huddle.authorUserId),
            viewerUserId: viewerId,
            viewsCount,
          });
        }
      }
    }

    res.json({ ok: true, viewsCount: Number(huddle.viewsCount || 0), isNewView });
  } catch (err) {
    console.error('[Huddles] View error:', err);
    res.status(500).json({ message: 'Failed to record view.' });
  }
});

// Owner-only viewers list
router.get('/community/huddles/:id/viewers', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStoreHeaders(res);
  try {
    const huddleId = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(huddleId)) {
      res.status(404).json({ message: 'Huddle not found.' });
      return;
    }

    const huddle: any = await Huddle.findById(huddleId).lean();
    if (!huddle || new Date(huddle.expiresAt).getTime() <= Date.now()) {
      res.status(404).json({ message: 'Huddle not found or expired.' });
      return;
    }

    if (String(huddle.authorUserId) !== String(req.user!._id)) {
      res.status(403).json({ message: 'Only the author can view the Huddle viewer list.' });
      return;
    }

    const views = await HuddleView.find({ huddleId }).sort({ viewedAt: -1 }).limit(200).lean();
    const viewerIds = views.map((v: any) => String(v.viewerUserId));
    const users = viewerIds.length
      ? await User.find({ _id: { $in: viewerIds } })
          .select('name username avatarUrl')
          .lean()
      : [];
    const userMap = new Map<string, any>(users.map((u: any) => [String(u._id), u]));

    res.json({
      viewers: views.map((v: any) => {
        const u = userMap.get(String(v.viewerUserId));
        return {
          id: String(v.viewerUserId),
          name: u?.name || 'Member',
          username: u?.username || '',
          avatarUrl: u?.avatarUrl || '',
          viewedAt: v.viewedAt,
        };
      }),
    });
  } catch (err) {
    console.error('[Huddles] Viewers list error:', err);
    res.status(500).json({ message: 'Failed to load viewers.' });
  }
});

// Owner-only: update individual mention visibility or hide/show all mentions
router.patch(
  '/community/huddles/:id/mentions-visibility',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    setNoStoreHeaders(res);
    try {
      const huddleId = String(req.params.id || '').trim();
      if (!mongoose.Types.ObjectId.isValid(huddleId)) {
        res.status(404).json({ message: 'Huddle not found.' });
        return;
      }

      const huddle: any = await Huddle.findById(huddleId);
      if (!huddle || huddle.isDeleted) {
        res.status(404).json({ message: 'Huddle not found.' });
        return;
      }
      if (String(huddle.authorUserId) !== String(req.user!._id)) {
        res.status(403).json({ message: 'Only the story owner can manage mention visibility.' });
        return;
      }

      const action = typeof req.body.action === 'string' ? req.body.action.trim() : '';
      const targetKind = typeof req.body.targetKind === 'string' ? req.body.targetKind.trim() : '';
      const targetId = typeof req.body.targetId === 'string' ? req.body.targetId.trim() : '';
      const entityType = typeof req.body.entityType === 'string' ? req.body.entityType.trim().toLowerCase() : '';

      const nextMentionedUsers = Array.isArray(huddle.mentionedUsers)
        ? huddle.mentionedUsers.map((m: any) => (m.toObject ? m.toObject() : { ...m }))
        : [];
      const nextEntityMentions = Array.isArray(huddle.entityMentions)
        ? huddle.entityMentions.map((em: any) => (em.toObject ? em.toObject() : { ...em }))
        : [];

      let nextShowPeople = huddle.showMentionedPeople !== false;
      let changed = false;

      if (action === 'hide_all' || action === 'show_all') {
        const flag = action === 'show_all';
        nextShowPeople = flag;
        for (const m of nextMentionedUsers) m.isVisible = flag;
        for (const em of nextEntityMentions) em.isVisible = flag;
        changed = true;
      } else {
        if (typeof req.body.showMentionedPeople === 'boolean') {
          nextShowPeople = req.body.showMentionedPeople;
          changed = true;
        }
        if (targetId && typeof req.body.isVisible === 'boolean') {
          if (targetKind === 'entity') {
            for (const em of nextEntityMentions) {
              const matchesId = String(em.entityId || '') === targetId;
              const matchesType = !entityType || String(em.entityType || '').toLowerCase() === entityType;
              if (matchesId && matchesType) {
                em.isVisible = req.body.isVisible;
                changed = true;
              }
            }
          } else {
            for (const m of nextMentionedUsers) {
              const uid = m.userId ? String(m.userId) : '';
              const pid = m.playerProfileId ? String(m.playerProfileId) : '';
              if (uid === targetId || pid === targetId) {
                m.isVisible = req.body.isVisible;
                if (req.body.isVisible && !nextShowPeople) {
                  nextShowPeople = true;
                }
                changed = true;
              }
            }
          }
        }
      }

      if (!changed) {
        res.status(400).json({ message: 'No valid mention visibility change provided.' });
        return;
      }

      huddle.showMentionedPeople = nextShowPeople;
      huddle.mentionedUsers = nextMentionedUsers;
      huddle.entityMentions = nextEntityMentions;
      huddle.markModified?.('mentionedUsers');
      huddle.markModified?.('entityMentions');
      await huddle.save();

      const plain = huddle.toObject ? huddle.toObject() : huddle;
      const viewerId = String(req.user!._id);
      emitCommunityEvent('community:huddle:updated', {
        huddleId: String(huddle._id),
        authorUserId: viewerId,
      });

      res.json({
        ok: true,
        huddle: serializeHuddleItem(plain, true, viewerId),
      });
    } catch (err) {
      console.error('[Huddles] Mention visibility update error:', err);
      res.status(500).json({ message: 'Failed to update mention visibility.' });
    }
  }
);

// Manual delete Huddle (immediate cloud media deletion + DB cleanup)
router.delete('/community/huddles/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const huddleId = String(req.params.id || '').trim();
    const huddle: any = mongoose.Types.ObjectId.isValid(huddleId)
      ? await Huddle.findById(huddleId).lean()
      : null;
    if (!huddle) {
      res.status(404).json({ message: 'Huddle not found.' });
      return;
    }
    const isOwner = String(huddle.authorUserId) === String(req.user!._id);
    const isMod = ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(req.user!.role);
    if (!isOwner && !isMod) {
      res.status(403).json({ message: 'Forbidden: cannot delete this Huddle.' });
      return;
    }

    const result = await deleteHuddleWithMedia(huddleId);
    emitCommunityEvent('community:huddle:deleted', {
      huddleId,
      authorUserId: String(huddle.authorUserId),
    });
    void notifyContentAvailabilityChanged({
      contentType: 'story',
      contentId: huddleId,
      status: 'deleted',
    });
    res.json({ ok: true, mediaDeleted: result.mediaDeleted });
  } catch (err) {
    console.error('[Huddles] Delete error:', err);
    res.status(500).json({ message: 'Failed to delete Huddle.' });
  }
});

export default router;

import mongoose from 'mongoose';
import { Router } from 'express';
import type { Response } from 'express';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.ts';
import { DirectConversation, DirectMessage } from '../models/DirectChat.ts';
import { User } from '../models/User.ts';
import { UserFollow } from '../models/UserFollow.ts';
import { emitDirectChatEvent, isUserInDmConversation, isUserOnline } from '../socket/index.ts';
import { sanitizeImageUrl, sanitizeText } from '../utils/sanitize.ts';
import { MAX_SHORT_VIDEO_TOLERANCE_SECONDS } from '../utils/videoDuration.ts';

const router = Router();

export function makeParticipantKey(userA: string, userB: string): string {
  return [userA, userB].sort().join('_');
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
  const convs = await DirectConversation.find({
    participantIds: new mongoose.Types.ObjectId(userId),
  })
    .select('status requestedByUserId archivedByUser unreadByUser markedUnreadByUser deletedForUser')
    .lean();
  let unreadCount = 0;
  let unreadUsersCount = 0;
  for (const c of convs as any[]) {
    if (c.deletedForUser?.[userId]) continue;
    // Archived chats do not trigger notifications or active unread badge counts
    if (c.archivedByUser?.[userId]) continue;
    const isVisibleInInboxOrIncomingRequests =
      c.status === 'ACTIVE' ||
      (c.status === 'REQUEST' &&
        Boolean(c.requestedByUserId) &&
        String(c.requestedByUserId) !== userId);
    if (!isVisibleInInboxOrIncomingRequests) continue;
    const count = Number(c.unreadByUser?.[userId] || 0);
    const markedUnread = Boolean(c.markedUnreadByUser?.[userId]);
    if (count > 0 || markedUnread) {
      unreadCount += count > 0 ? count : 1;
      unreadUsersCount += 1;
    }
  }
  return { unreadCount, unreadUsersCount };
}

function serializeMessage(m: any) {
  return {
    id: String(m._id),
    conversationId: String(m.conversationId),
    senderUserId: String(m.senderUserId),
    recipientUserId: String(m.recipientUserId),
    messageType: m.messageType || 'text',
    text: m.text || '',
    mediaUrl: m.mediaUrl || '',
    thumbnailUrl: m.thumbnailUrl || '',
    durationSeconds: m.durationSeconds ?? null,
    replyTo: m.replyToSnapshot || null,
    reactions: Array.isArray(m.reactions)
      ? m.reactions.map((r: any) => ({
          userId: String(r.userId),
          emoji: String(r.emoji || ''),
        }))
      : [],
    deliveredAt: m.deliveredAt || null,
    seenAt: m.seenAt || null,
    createdAt: m.createdAt,
  };
}

function serializeConversation(conv: any, viewerId: string, peerUser: any) {
  const peerId = peerUser ? String(peerUser._id) : '';
  const clearedAtIso = conv.clearedAtByUser?.[viewerId] || '';
  const lastMsgTime = conv.lastMessageAt ? new Date(conv.lastMessageAt).getTime() : 0;
  const clearedTime = clearedAtIso ? new Date(clearedAtIso).getTime() : 0;
  const wasClearedAfterLast = clearedTime > 0 && clearedTime >= lastMsgTime;
  const muteState = isConversationMuted(conv, viewerId);

  return {
    id: String(conv._id),
    status: conv.status || 'ACTIVE',
    requestedByUserId: conv.requestedByUserId ? String(conv.requestedByUserId) : null,
    isIncomingRequest:
      conv.status === 'REQUEST' &&
      Boolean(conv.requestedByUserId) &&
      String(conv.requestedByUserId) !== viewerId,
    peer: peerUser
      ? {
          id: peerId,
          name: peerUser.name,
          username: peerUser.username || '',
          avatarUrl: peerUser.avatarUrl || '',
          favoriteSport: peerUser.favoriteSport || '',
          city: peerUser.city || '',
          isOnline: isUserOnline(peerId),
          lastSeenAt: peerUser.lastSeenAt || peerUser.lastLoginAt || peerUser.updatedAt || null,
        }
      : null,
    lastMessageText: wasClearedAfterLast ? '' : conv.lastMessageText || '',
    lastMessageType: conv.lastMessageType || 'text',
    lastMessageSenderId: conv.lastMessageSenderId ? String(conv.lastMessageSenderId) : null,
    lastMessageAt: conv.lastMessageAt || conv.updatedAt || conv.createdAt,
    unreadCount: Number(conv.unreadByUser?.[viewerId] || 0),
    isMuted: muteState.isMuted,
    mutedUntil: muteState.mutedUntil,
    isPinned: Boolean(conv.pinnedByUser?.[viewerId]),
    isArchived: Boolean(conv.archivedByUser?.[viewerId]),
    isMarkedUnread: Boolean(conv.markedUnreadByUser?.[viewerId]),
  };
}

// Unread DM count for nav badges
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

// List user's inbox / message requests / archived conversations
router.get('/messages/conversations', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meId = String(req.user!._id);
    const tab = String(req.query.tab || 'inbox').toLowerCase();
    const q = sanitizeText(req.query.q, 80).toLowerCase().replace(/^@/, '');

    const allConvs: any[] = await DirectConversation.find({
      participantIds: req.user!._id,
    })
      .sort({ lastMessageAt: -1 })
      .limit(120)
      .lean();

    const visibleConvs = allConvs.filter((c) => !c.deletedForUser?.[meId]);

    const filteredConvs = visibleConvs.filter((c) => {
      const isArchived = Boolean(c.archivedByUser?.[meId]);
      if (tab === 'requests') {
        return c.status === 'REQUEST' && String(c.requestedByUserId || '') !== meId && !isArchived;
      }
      if (tab === 'archived') {
        return isArchived;
      }
      // In primary inbox, show unarchived ACTIVE plus requests the user themselves initiated
      return (c.status === 'ACTIVE' || String(c.requestedByUserId || '') === meId) && !isArchived;
    });

    const peerIds = Array.from(
      new Set(
        filteredConvs
          .map((c) => (c.participantIds || []).map((id: any) => String(id)).find((id: string) => id !== meId))
          .filter(Boolean) as string[]
      )
    );

    const peers = peerIds.length
      ? await User.find({ _id: { $in: peerIds }, isActive: true })
          .select('name username avatarUrl favoriteSport city lastSeenAt lastLoginAt updatedAt')
          .lean()
      : [];
    const peerMap = new Map<string, any>(peers.map((u: any) => [String(u._id), u]));

    let items = filteredConvs
      .map((c) => {
        const peerId = (c.participantIds || [])
          .map((id: any) => String(id))
          .find((id: string) => id !== meId);
        const peer = peerId ? peerMap.get(peerId) : null;
        if (!peer) return null;
        return serializeConversation(c, meId, peer);
      })
      .filter(Boolean) as ReturnType<typeof serializeConversation>[];

    // Sort pinned conversations first while preserving recent message order
    items.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
    });

    if (q) {
      items = items.filter(
        (it) =>
          it.peer?.name.toLowerCase().includes(q) ||
          it.peer?.username.toLowerCase().includes(q) ||
          it.lastMessageText.toLowerCase().includes(q)
      );
    }

    const requestCount = visibleConvs.filter(
      (c) =>
        c.status === 'REQUEST' &&
        String(c.requestedByUserId || '') !== meId &&
        !c.archivedByUser?.[meId]
    ).length;

    const archivedCount = visibleConvs.filter((c) => Boolean(c.archivedByUser?.[meId])).length;

    res.json({ conversations: items, requestCount, archivedCount });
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
      User.findById(meId).select('isActive blockedUserIds').lean(),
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
      res.json({ conversation: serializeConversation(plain, meId, target) });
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

    res.status(201).json({
      conversation: serializeConversation(created.toObject ? created.toObject() : created, meId, target),
    });
  } catch (err) {
    console.error('[DirectChat] Direct open error:', err);
    res.status(500).json({ message: 'Failed to open conversation.' });
  }
});

// Accept / Decline Message Request
router.post('/messages/conversations/:id/accept-request', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !(conv.participantIds || []).some((id: any) => String(id) === meId)) {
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
    if (!conv || !(conv.participantIds || []).some((id: any) => String(id) === meId)) {
      res.status(404).json({ message: 'Conversation not found.' });
      return;
    }
    await DirectMessage.deleteMany({ conversationId: convId });
    await DirectConversation.deleteOne({ _id: convId });
    res.json({ ok: true });
  } catch (err) {
    console.error('[DirectChat] Decline request error:', err);
    res.status(500).json({ message: 'Failed to decline message request.' });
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
    if (!conv || !(conv.participantIds || []).some((id: any) => String(id) === meId)) {
      res.status(404).json({ message: 'Conversation not found.' });
      return;
    }

    const peerId = (conv.participantIds || [])
      .map((id: any) => String(id))
      .find((id: string) => id !== meId);
    const peer = peerId
      ? await User.findById(peerId)
          .select('name username avatarUrl favoriteSport city lastSeenAt lastLoginAt updatedAt')
          .lean()
      : null;

    const rawMessages: any[] = await DirectMessage.find({
      conversationId: convId,
      isDeleted: { $ne: true },
    })
      .sort({ createdAt: 1 })
      .limit(200)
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

    // Mark undelivered incoming messages as delivered
    const now = new Date();
    const undeliveredIds = messages
      .filter((m) => String(m.recipientUserId) === meId && !m.deliveredAt)
      .map((m) => m._id);
    if (undeliveredIds.length > 0) {
      await DirectMessage.updateMany(
        { _id: { $in: undeliveredIds } },
        { $set: { deliveredAt: now } }
      );
    }

    res.json({
      conversation: serializeConversation(conv, meId, peer),
      messages: messages.map((m) =>
        serializeMessage(
          String(m.recipientUserId) === meId && !m.deliveredAt ? { ...m, deliveredAt: now } : m
        )
      ),
    });
  } catch (err) {
    console.error('[DirectChat] Messages list error:', err);
    res.status(500).json({ message: 'Failed to load conversation messages.' });
  }
});

// Send a DM (Text / Photo / <= 15s Short Video) with optional reply reference
router.post('/messages/conversations/:id/messages', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = String(req.params.id || '').trim();
    const meId = String(req.user!._id);
    const conv: any = mongoose.Types.ObjectId.isValid(convId)
      ? await DirectConversation.findById(convId)
      : null;
    if (!conv || !(conv.participantIds || []).some((id: any) => String(id) === meId)) {
      res.status(404).json({ message: 'Conversation not found.' });
      return;
    }

    const peerId = (conv.participantIds || [])
      .map((id: any) => String(id))
      .find((id: string) => id !== meId);
    if (!peerId) {
      res.status(400).json({ message: 'Invalid conversation participants.' });
      return;
    }

    const [me, peer]: any[] = await Promise.all([
      User.findById(meId).select('name username blockedUserIds').lean(),
      User.findById(peerId).select('name isActive blockedUserIds').lean(),
    ]);
    if (!peer || !peer.isActive) {
      res.status(404).json({ message: 'Recipient is no longer active.' });
      return;
    }
    const blocked =
      (me?.blockedUserIds || []).some((id: any) => String(id) === peerId) ||
      (peer.blockedUserIds || []).some((id: any) => String(id) === meId);
    if (blocked) {
      res.status(403).json({ message: 'Cannot message a blocked account.' });
      return;
    }

    const messageType = ['text', 'image', 'video'].includes(req.body.messageType)
      ? (req.body.messageType as 'text' | 'image' | 'video')
      : 'text';
    const text = sanitizeText(req.body.text, 2000);
    const mediaUrl = messageType === 'text' ? '' : sanitizeImageUrl(req.body.mediaUrl);
    const mediaPublicId = messageType === 'text' ? '' : sanitizeText(req.body.mediaPublicId, 200);
    const thumbnailUrl = messageType === 'text' ? '' : sanitizeImageUrl(req.body.thumbnailUrl || '');
    const durationSeconds =
      typeof req.body.durationSeconds === 'number' && Number.isFinite(req.body.durationSeconds)
        ? Number(req.body.durationSeconds)
        : null;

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
        const replySenderName =
          String(targetReply.senderUserId) === meId
            ? me?.name || 'You'
            : peer?.name || 'Athlete';
        replyToSnapshot = {
          id: String(targetReply._id),
          senderUserId: String(targetReply.senderUserId),
          senderName: replySenderName,
          messageType: targetReply.messageType || 'text',
          text:
            targetReply.text ||
            (targetReply.messageType === 'image' ? 'Photo' : 'Video'),
        };
      }
    }

    if (messageType === 'text' && !text) {
      res.status(400).json({ message: 'Message text cannot be empty.' });
      return;
    }
    if (messageType !== 'text' && !mediaUrl) {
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

    const now = new Date();
    const peerViewingChat = isUserInDmConversation(peerId, convId);
    const deliveredAt = isUserOnline(peerId) ? now : null;
    const msg: any = await DirectMessage.create({
      conversationId: conv._id,
      senderUserId: req.user!._id,
      recipientUserId: new mongoose.Types.ObjectId(peerId),
      messageType,
      text,
      mediaUrl,
      mediaPublicId,
      thumbnailUrl,
      durationSeconds,
      replyToMessageId,
      replyToSnapshot,
      reactions: [],
      deletedForUserIds: [],
      deliveredAt,
      seenAt: peerViewingChat ? now : null,
    });

    const summaryText =
      text || (messageType === 'image' ? 'Sent a photo' : 'Sent a short video');
    const prevUnread = { ...(conv.unreadByUser || {}) };
    prevUnread[peerId] = peerViewingChat ? 0 : Number(prevUnread[peerId] || 0) + 1;
    prevUnread[meId] = 0;

    const prevMarkedUnread = { ...(conv.markedUnreadByUser || {}) };
    delete prevMarkedUnread[meId];
    if (peerViewingChat) delete prevMarkedUnread[peerId];

    // Reopen deleted chat when new message arrives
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

    const serialized = serializeMessage(msg);
    User.updateOne({ _id: meId }, { $set: { lastSeenAt: now } }).catch(() => {});

    const peerMute = isConversationMuted(conv, peerId);
    const isArchivedForPeer = Boolean(conv.archivedByUser?.[peerId]);
    const shouldNotifyPeer = !isArchivedForPeer && !peerMute.isMuted;

    emitDirectChatEvent(
      { userIds: [meId, peerId], conversationId: convId },
      'dm:message',
      {
        conversationId: convId,
        message: serialized,
        senderName: me?.name || 'MaidanLive User',
        senderUsername: me?.username || '',
        conversationStatus: conv.status || 'ACTIVE',
        lastMessageText: conv.lastMessageText,
        lastMessageType: messageType,
        lastMessageAt: now.toISOString(),
        unreadByUser: prevUnread,
        peerViewingChat,
        isArchivedForPeer,
        isMutedForPeer: peerMute.isMuted,
        shouldNotifyPeer,
      }
    );

    const peerUnreadSummary = await computeUserDmUnreadSummary(peerId);
    emitDirectChatEvent(
      { userIds: [peerId] },
      'dm:unread-update',
      {
        userId: peerId,
        unreadCount: peerUnreadSummary.unreadCount,
        unreadUsersCount: peerUnreadSummary.unreadUsersCount,
      }
    );

    res.status(201).json({ message: serialized });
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
      if (!conv || !(conv.participantIds || []).some((id: any) => String(id) === meId)) {
        res.status(404).json({ message: 'Conversation not found.' });
        return;
      }

      const msg: any = await DirectMessage.findOne({ _id: messageId, conversationId: conv._id });
      if (!msg) {
        res.status(404).json({ message: 'Message not found.' });
        return;
      }

      const isSender = String(msg.senderUserId) === meId;
      if (String(req.query.scope || req.body?.scope || '').toLowerCase() === 'everyone' && !isSender) {
        res.status(403).json({ message: 'Only the sender can unsend a message for everyone.' });
        return;
      }
      const peerId = (conv.participantIds || [])
        .map((id: any) => String(id))
        .find((id: string) => id !== meId);

      // Sender can permanently unsend/delete for everyone; or anyone can permanently remove for themselves
      if (isSender && requestedScope !== 'me') {
        await DirectMessage.deleteOne({ _id: messageId });

        const latestMsg: any = await DirectMessage.findOne({
          conversationId: conv._id,
          isDeleted: { $ne: true },
        })
          .sort({ createdAt: -1 })
          .lean();

        if (latestMsg) {
          conv.lastMessageText =
            latestMsg.text ||
            (latestMsg.messageType === 'image' ? 'Sent a photo' : 'Sent a short video');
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
          { userIds: [meId, ...(peerId ? [peerId] : [])], conversationId: convId },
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

      // Delete permanently for this user
      const prevDeletedFor = Array.isArray(msg.deletedForUserIds)
        ? msg.deletedForUserIds.map(String)
        : [];
      if (!prevDeletedFor.includes(meId)) {
        msg.deletedForUserIds = [...prevDeletedFor, meId];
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

// React / toggle emoji on a DM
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
      if (!conv || !(conv.participantIds || []).some((id: any) => String(id) === meId)) {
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

      const peerId = (conv.participantIds || [])
        .map((id: any) => String(id))
        .find((id: string) => id !== meId);

      emitDirectChatEvent(
        { userIds: [meId, ...(peerId ? [peerId] : [])], conversationId: convId },
        'dm:message-reacted',
        {
          conversationId: convId,
          messageId,
          reactions: nextReactions,
        }
      );

      res.json({ ok: true, reactions: nextReactions });
    } catch (err) {
      console.error('[DirectChat] React message error:', err);
      res.status(500).json({ message: 'Failed to update reaction.' });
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
      if (!conv || !(conv.participantIds || []).some((id: any) => String(id) === meId)) {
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
      if (!conv || !(conv.participantIds || []).some((id: any) => String(id) === meId)) {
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

// Delete conversation for caller (permanently deletes DB docs if both participants deleted)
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
      if (!conv || !(conv.participantIds || []).some((id: any) => String(id) === meId)) {
        res.status(404).json({ message: 'Conversation not found.' });
        return;
      }

      const nowIso = new Date().toISOString();
      const nextDeletedFor = { ...(conv.deletedForUser || {}), [meId]: true };
      const allDeleted = (conv.participantIds || []).every((id: any) =>
        Boolean(nextDeletedFor[String(id)])
      );

      if (allDeleted) {
        await DirectMessage.deleteMany({ conversationId: convId });
        await DirectConversation.deleteOne({ _id: convId });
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
    if (!conv || !(conv.participantIds || []).some((id: any) => String(id) === meId)) {
      res.status(404).json({ message: 'Conversation not found.' });
      return;
    }

    const peerId = (conv.participantIds || [])
      .map((id: any) => String(id))
      .find((id: string) => id !== meId);
    const now = new Date();

    await DirectMessage.updateMany(
      {
        conversationId: convId,
        recipientUserId: meId,
        seenAt: null,
      },
      { $set: { seenAt: now, deliveredAt: now } }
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

    if (peerId) {
      emitDirectChatEvent(
        { userIds: [peerId], conversationId: convId },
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

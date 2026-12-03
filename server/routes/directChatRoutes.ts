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

async function computeUserDmUnreadSummary(userId: string): Promise<{
  unreadCount: number;
  unreadUsersCount: number;
}> {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return { unreadCount: 0, unreadUsersCount: 0 };
  }
  const convs = await DirectConversation.find({
    participantIds: new mongoose.Types.ObjectId(userId),
    status: 'ACTIVE',
  })
    .select('unreadByUser')
    .lean();
  let unreadCount = 0;
  let unreadUsersCount = 0;
  for (const c of convs as any[]) {
    const count = Number(c.unreadByUser?.[userId] || 0);
    if (count > 0) {
      unreadCount += count;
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
    deliveredAt: m.deliveredAt || null,
    seenAt: m.seenAt || null,
    createdAt: m.createdAt,
  };
}

function serializeConversation(conv: any, viewerId: string, peerUser: any) {
  const peerId = peerUser ? String(peerUser._id) : '';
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
        }
      : null,
    lastMessageText: conv.lastMessageText || '',
    lastMessageType: conv.lastMessageType || 'text',
    lastMessageSenderId: conv.lastMessageSenderId ? String(conv.lastMessageSenderId) : null,
    lastMessageAt: conv.lastMessageAt || conv.updatedAt || conv.createdAt,
    unreadCount: Number(conv.unreadByUser?.[viewerId] || 0),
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

// List user's inbox / message requests conversations
router.get('/messages/conversations', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meId = String(req.user!._id);
    const tab = String(req.query.tab || 'inbox').toLowerCase();
    const q = sanitizeText(req.query.q, 80).toLowerCase().replace(/^@/, '');

    const allConvs: any[] = await DirectConversation.find({
      participantIds: req.user!._id,
    })
      .sort({ lastMessageAt: -1 })
      .limit(100)
      .lean();

    const filteredConvs = allConvs.filter((c) => {
      if (tab === 'requests') {
        return c.status === 'REQUEST' && String(c.requestedByUserId || '') !== meId;
      }
      // In primary inbox, show ACTIVE plus requests the user themselves initiated
      return c.status === 'ACTIVE' || String(c.requestedByUserId || '') === meId;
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
          .select('name username avatarUrl favoriteSport city')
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

    if (q) {
      items = items.filter(
        (it) =>
          it.peer?.name.toLowerCase().includes(q) ||
          it.peer?.username.toLowerCase().includes(q) ||
          it.lastMessageText.toLowerCase().includes(q)
      );
    }

    const requestCount = allConvs.filter(
      (c) => c.status === 'REQUEST' && String(c.requestedByUserId || '') !== meId
    ).length;

    res.json({ conversations: items, requestCount });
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
        .select('isActive name username avatarUrl favoriteSport city blockedUserIds chatPrivacy suspendedUntil')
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
    const existing: any = await DirectConversation.findOne({ participantKey }).lean();
    if (existing) {
      res.json({ conversation: serializeConversation(existing, meId, target) });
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
          .select('name username avatarUrl favoriteSport city')
          .lean()
      : null;

    const messages: any[] = await DirectMessage.find({
      conversationId: convId,
      isDeleted: { $ne: true },
    })
      .sort({ createdAt: 1 })
      .limit(150)
      .lean();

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

// Send a DM (Text / Photo / <= 15s Short Video)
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
      User.findById(peerId).select('isActive blockedUserIds').lean(),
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
      deliveredAt,
      seenAt: peerViewingChat ? now : null,
    });

    const summaryText =
      text || (messageType === 'image' ? 'Sent a photo' : 'Sent a short video');
    const prevUnread = { ...(conv.unreadByUser || {}) };
    prevUnread[peerId] = peerViewingChat ? 0 : Number(prevUnread[peerId] || 0) + 1;
    prevUnread[meId] = 0;

    conv.lastMessageText = summaryText.slice(0, 280);
    conv.lastMessageType = messageType;
    conv.lastMessageSenderId = req.user!._id;
    conv.lastMessageAt = now;
    conv.unreadByUser = prevUnread;
    conv.markModified?.('unreadByUser');
    await conv.save();

    const serialized = serializeMessage(msg);
    emitDirectChatEvent(
      { userIds: [meId, peerId], conversationId: convId },
      'dm:message',
      {
        conversationId: convId,
        message: serialized,
        lastMessageText: conv.lastMessageText,
        lastMessageType: messageType,
        lastMessageAt: now.toISOString(),
        unreadByUser: prevUnread,
        peerViewingChat,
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
    conv.unreadByUser = prevUnread;
    conv.lastReadAtByUser = prevReadAt;
    conv.markModified?.('unreadByUser');
    conv.markModified?.('lastReadAtByUser');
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

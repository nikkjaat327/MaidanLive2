import { Router } from 'express';
import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { LiveStream } from '../models/LiveStream.ts';
import { MatchHighlight } from '../models/MatchHighlight.ts';
import { ChatMessage } from '../models/ChatMessage.ts';
import { Poll } from '../models/Poll.ts';
import { Team } from '../models/Team.ts';
import { Player } from '../models/Player.ts';
import { Tournament } from '../models/Tournament.ts';
import { LiveScore } from '../models/LiveScore.ts';
import { ADMIN_PORTAL_ROLES, User } from '../models/User.ts';
import { SocialPost } from '../models/SocialPost.ts';
import {
  authenticate,
  optionalAuthenticate,
  canManageStream,
  canModerateChat,
  requireAdminPortal,
} from '../middleware/auth.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { sanitizeText } from '../utils/sanitize.ts';
import { recordActivity } from '../utils/audit.ts';
import { emitCommunityEvent, emitStreamEvent } from '../socket/index.ts';
import { hydratePosts } from './communityRoutes.ts';
import {
  dispatchMatchHighlightMentions,
  extractMentionHandles,
  resolveEligibleMentionUsers,
} from '../utils/unifiedMentions.ts';
import { isStreamVisibleToPublic } from '../utils/streamVisibility.ts';

const router = Router();

// Simple in-memory rate limiter for chat spam prevention (max 5 msgs per 15 seconds per user)
const chatRateMap = new Map<string, number[]>();

function isAdminPortalUser(req: AuthenticatedRequest): boolean {
  return Boolean(
    req.user && req.authPortal === 'admin' && ADMIN_PORTAL_ROLES.includes(req.user.role)
  );
}

// ==================== MATCH HIGHLIGHTS (MODULE 1 & 11) ====================
router.get('/live/:id/highlights', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid stream ID.' });
      return;
    }
    const stream = await LiveStream.findById(id).lean();
    if (!stream) {
      res.status(404).json({ message: 'Match stream not found.' });
      return;
    }
    if (!isAdminPortalUser(req) && !isStreamVisibleToPublic(stream)) {
      res.status(404).json({ message: 'Broadcast has not been published yet.' });
      return;
    }
    const highlights = await MatchHighlight.find({ liveStreamId: id })
      .sort({ videoTimestampSeconds: 1, createdAt: 1 })
      .lean();
    res.json({
      highlights: highlights.map((h) => ({ ...h, id: h._id.toString() })),
    });
  } catch (err) {
    console.error('[Highlights] List error:', err);
    res.status(500).json({ message: 'Failed to load match highlights.' });
  }
});

router.post(
  '/live/:id/highlights',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid stream ID.' });
        return;
      }

      const allowed = await canManageStream(req.user!, id, 'score');
      if (!allowed) {
        res.status(403).json({ message: 'Forbidden: Not authorized to create highlights.' });
        return;
      }

      const stream = await LiveStream.findById(id);
      if (!stream) {
        res.status(404).json({ message: 'Stream not found.' });
        return;
      }

      const eventType = sanitizeText(req.body.eventType, 80);
      const seconds = Number(req.body.videoTimestampSeconds);
      if (!eventType || !Number.isFinite(seconds) || seconds < 0) {
        res.status(400).json({
          message: 'Event type and valid timestamp (seconds >= 0) are required.',
        });
        return;
      }

      const descClean = sanitizeText(req.body.description, 300);
      const explicitMentionIds = Array.isArray(req.body.mentionedUserIds)
        ? req.body.mentionedUserIds.map((m: any) => String(m || '').trim())
        : [];
      const resolvedMentions = await resolveEligibleMentionUsers({
        authorUserId: String(req.user!._id),
        handles: extractMentionHandles(descClean),
        explicitUserIds: explicitMentionIds,
        limit: 15,
      });

      const highlight = await MatchHighlight.create({
        liveStreamId: stream._id,
        eventType,
        videoTimestampSeconds: Math.floor(seconds),
        description: descClean,
        teamSide: req.body.teamSide === 'A' || req.body.teamSide === 'B' ? req.body.teamSide : '',
        playerId:
          req.body.playerId && mongoose.Types.ObjectId.isValid(req.body.playerId)
            ? req.body.playerId
            : null,
        playerName: sanitizeText(req.body.playerName, 120),
        mentionedUserIds: resolvedMentions.map((m) => m._id),
        mentionedUsers: resolvedMentions.map((m) => ({
          userId: String(m._id),
          name: m.name,
          username: m.username,
          avatarUrl: m.avatarUrl,
        })),
        createdBy: req.user!._id,
        updatedBy: req.user!._id,
        auditTrail: [
          {
            action: 'CREATED',
            actorId: req.user!._id,
            actorName: req.user!.name,
            at: new Date(),
            note: `${eventType} @ ${Math.floor(seconds)}s`,
          },
        ],
      });

      if (resolvedMentions.length > 0) {
        void dispatchMatchHighlightMentions({
          highlight,
          stream,
          actor: req.user!,
          mentionedUsers: resolvedMentions,
        });
      }

      const payload = { ...highlight.toObject(), id: highlight._id.toString() };
      await recordActivity(
        req.user!,
        'CREATE_HIGHLIGHT',
        'MatchHighlight',
        highlight._id.toString(),
        `${eventType} @ ${Math.floor(seconds)}s`
      );
      emitStreamEvent(id, 'highlight:added', { streamId: id, highlight: payload });
      res.status(201).json({ highlight: payload });
    } catch (err) {
      console.error('[Highlights] Create error:', err);
      res.status(500).json({ message: 'Failed to create highlight.' });
    }
  }
);

router.patch(
  '/highlights/:highlightId',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { highlightId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(highlightId)) {
        res.status(400).json({ message: 'Invalid highlight ID.' });
        return;
      }
      const highlight = await MatchHighlight.findById(highlightId);
      if (!highlight) {
        res.status(404).json({ message: 'Highlight not found.' });
        return;
      }

      const streamId = highlight.liveStreamId.toString();
      const allowed = await canManageStream(req.user!, streamId, 'score');
      if (!allowed) {
        res.status(403).json({ message: 'Forbidden: Not authorized to edit this highlight.' });
        return;
      }

      if (req.body.eventType !== undefined) {
        const clean = sanitizeText(req.body.eventType, 80);
        if (clean) highlight.eventType = clean;
      }
      if (req.body.videoTimestampSeconds !== undefined) {
        const sec = Number(req.body.videoTimestampSeconds);
        if (Number.isFinite(sec) && sec >= 0) {
          highlight.videoTimestampSeconds = Math.floor(sec);
        }
      }
      if (req.body.description !== undefined) {
        highlight.description = sanitizeText(req.body.description, 300);
      }
      if (req.body.playerName !== undefined) {
        highlight.playerName = sanitizeText(req.body.playerName, 120);
      }
      if (req.body.teamSide === 'A' || req.body.teamSide === 'B' || req.body.teamSide === '') {
        highlight.teamSide = req.body.teamSide;
      }

      const prevMentionIds = new Set<string>(
        Array.isArray(highlight.mentionedUserIds)
          ? highlight.mentionedUserIds.map((id: any) => String(id))
          : []
      );
      let newHighlightMentions: Array<{ _id: any; name: string; username: string; avatarUrl: string }> = [];
      if (req.body.description !== undefined || req.body.mentionedUserIds !== undefined) {
        const nextExplicit = Array.isArray(req.body.mentionedUserIds)
          ? req.body.mentionedUserIds.map((m: any) => String(m || '').trim())
          : Array.from(prevMentionIds);
        const resolvedNext = await resolveEligibleMentionUsers({
          authorUserId: String(req.user!._id),
          handles: extractMentionHandles(highlight.description || ''),
          explicitUserIds: nextExplicit,
          limit: 15,
        });
        newHighlightMentions = resolvedNext.filter((u) => !prevMentionIds.has(String(u._id)));
        highlight.mentionedUserIds = resolvedNext.map((u) => u._id);
        highlight.mentionedUsers = resolvedNext.map((u) => ({
          userId: String(u._id),
          name: u.name,
          username: u.username,
          avatarUrl: u.avatarUrl,
        }));
      }

      highlight.updatedBy = req.user!._id as mongoose.Types.ObjectId;
      highlight.auditTrail.push({
        action: 'UPDATED',
        actorId: req.user!._id as mongoose.Types.ObjectId,
        actorName: req.user!.name,
        at: new Date(),
        note: `${highlight.eventType} @ ${highlight.videoTimestampSeconds}s`,
      });
      await highlight.save();

      if (newHighlightMentions.length > 0) {
        const streamDoc: any = await LiveStream.findById(streamId)
          .select('thumbnailUrl bannerUrl')
          .lean();
        void dispatchMatchHighlightMentions({
          highlight,
          stream: streamDoc || { _id: streamId },
          actor: req.user!,
          mentionedUsers: newHighlightMentions,
        });
      }

      const payload = { ...highlight.toObject(), id: highlight._id.toString() };
      await recordActivity(
        req.user!,
        'UPDATE_HIGHLIGHT',
        'MatchHighlight',
        highlightId,
        `${highlight.eventType} @ ${highlight.videoTimestampSeconds}s`
      );
      emitStreamEvent(streamId, 'highlight:updated', { streamId, highlight: payload });
      res.json({ highlight: payload });
    } catch (err) {
      console.error('[Highlights] Update error:', err);
      res.status(500).json({ message: 'Failed to update highlight.' });
    }
  }
);

router.delete(
  '/highlights/:highlightId',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { highlightId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(highlightId)) {
        res.status(400).json({ message: 'Invalid highlight ID.' });
        return;
      }
      const highlight = await MatchHighlight.findById(highlightId);
      if (!highlight) {
        res.status(404).json({ message: 'Highlight not found.' });
        return;
      }
      const streamId = highlight.liveStreamId.toString();
      const allowed = await canManageStream(req.user!, streamId, 'score');
      if (!allowed) {
        res.status(403).json({ message: 'Forbidden: Not authorized to delete highlight.' });
        return;
      }

      await MatchHighlight.deleteOne({ _id: highlightId });
      await recordActivity(
        req.user!,
        'DELETE_HIGHLIGHT',
        'MatchHighlight',
        highlightId,
        `${highlight.eventType} @ ${highlight.videoTimestampSeconds}s`
      );
      emitStreamEvent(streamId, 'highlight:deleted', { streamId, highlightId });
      res.json({ message: 'Highlight deleted.' });
    } catch (err) {
      console.error('[Highlights] Delete error:', err);
      res.status(500).json({ message: 'Failed to delete highlight.' });
    }
  }
);

router.post(
  '/highlights/:highlightId/publish-community',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { highlightId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(highlightId)) {
        res.status(400).json({ message: 'Invalid highlight ID.' });
        return;
      }

      const highlight: any = await MatchHighlight.findById(highlightId);
      if (!highlight) {
        res.status(404).json({ message: 'Highlight not found.' });
        return;
      }

      const streamId = highlight.liveStreamId.toString();
      const allowed = await canManageStream(req.user!, streamId, 'score');
      if (!allowed) {
        res.status(403).json({
          message: 'Forbidden: Not authorized to publish this highlight to Updates.',
        });
        return;
      }

      if (highlight.publishedPostId && mongoose.Types.ObjectId.isValid(String(highlight.publishedPostId))) {
        const existingPost: any = await SocialPost.findOne({
          _id: highlight.publishedPostId,
          isDeleted: { $ne: true },
        }).lean();
        if (existingPost) {
          const [hydratedExisting] = await hydratePosts([existingPost], req.user!._id.toString());
          res.json({
            post: hydratedExisting,
            highlight: {
              ...(highlight.toObject ? highlight.toObject() : highlight),
              id: highlight._id.toString(),
            },
            alreadyPublished: true,
          });
          return;
        }
      }

      const stream: any = await LiveStream.findById(streamId).lean();
      if (!stream) {
        res.status(404).json({ message: 'Associated match stream not found.' });
        return;
      }

      const secs = Math.max(0, Math.floor(Number(highlight.videoTimestampSeconds || 0)));
      const mm = Math.floor(secs / 60);
      const ss = String(secs % 60).padStart(2, '0');
      const matchLabel =
        stream.matchTitle ||
        `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`;

      const teamTag =
        highlight.teamSide === 'A'
          ? stream.teamAName
          : highlight.teamSide === 'B'
            ? stream.teamBName
            : '';

      const customCaption = sanitizeText(req.body?.caption, 1800);
      const captionLines = [
        `[${highlight.eventType}] ${highlight.playerName ? `${highlight.playerName} · ` : ''}${teamTag ? `(${teamTag}) · ` : ''}${matchLabel}`,
        highlight.description ? highlight.description : '',
        `Key Moment at ${mm}:${ss}`,
      ].filter(Boolean);

      const finalCaption = customCaption || captionLines.join('\n\n').slice(0, 2100);
      const ytId =
        typeof stream.youtubeVideoId === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(stream.youtubeVideoId.trim())
          ? stream.youtubeVideoId.trim()
          : '';
      const ytThumb = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '';

      const hashtags = Array.from(
        new Set(
          [stream.gameName, highlight.eventType, 'MaidanLive', 'Highlight']
            .map((v) => String(v || '').replace(/[^a-zA-Z0-9_]/g, '').toLowerCase())
            .filter((v) => v.length >= 2)
        )
      ).slice(0, 10);

      const postDoc: any = await SocialPost.create({
        authorUserId: req.user!._id,
        category: 'MATCH_MEDIA',
        sportType: stream.gameName || 'Other',
        caption: finalCaption,
        location: sanitizeText(req.body?.location || '', 140),
        mediaItems: ytThumb
          ? [
              {
                type: 'image',
                url: ytThumb,
                publicId: '',
                resourceType: 'image',
                thumbnailUrl: ytThumb,
                durationSeconds: null,
                width: 480,
                height: 360,
              },
            ]
          : [],
        linkedTournamentId: stream.tournamentId || null,
        linkedTeamId:
          highlight.teamSide === 'A'
            ? stream.teamAId || null
            : highlight.teamSide === 'B'
              ? stream.teamBId || null
              : null,
        linkedPlayerId: highlight.playerId || null,
        tournamentMeta: {
          pamphletTitle: `Match Highlight · ${highlight.eventType}`,
          scheduleSummary: `/live/${streamId}?t=${secs}`,
          registrationNote: matchLabel,
          matchDate: stream.matchDate || '',
          city: '',
        },
        hashtags,
        approvalStatus: 'APPROVED',
        reviewedBy: req.user!._id,
        reviewedAt: new Date(),
      });

      highlight.publishedPostId = postDoc._id;
      highlight.updatedBy = req.user!._id;
      highlight.auditTrail.push({
        action: 'UPDATED',
        actorId: req.user!._id as mongoose.Types.ObjectId,
        actorName: req.user!.name,
        at: new Date(),
        note: `Published to Community Updates (Post ${postDoc._id.toString()})`,
      });
      await highlight.save();

      const plainPost = postDoc.toObject ? postDoc.toObject() : postDoc;
      const [hydratedPost] = await hydratePosts([plainPost], req.user!._id.toString());
      const highlightPayload = {
        ...(highlight.toObject ? highlight.toObject() : highlight),
        id: highlight._id.toString(),
      };

      await recordActivity(
        req.user!,
        'PUBLISH_HIGHLIGHT_TO_COMMUNITY',
        'MatchHighlight',
        highlightId,
        `Post ${postDoc._id.toString()}`
      );
      emitCommunityEvent('community:post:approved', {
        postId: postDoc._id.toString(),
        post: hydratedPost,
      });
      emitStreamEvent(streamId, 'highlight:updated', {
        streamId,
        highlight: highlightPayload,
      });

      res.status(201).json({ post: hydratedPost, highlight: highlightPayload });
    } catch (err) {
      console.error('[Highlights] Publish community error:', err);
      res.status(500).json({ message: 'Failed to publish highlight to Community Updates.' });
    }
  }
);

// ==================== LIVE MATCH CHAT & MODERATION (MODULE 6) ====================
router.get('/live/:id/chat', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid stream ID.' });
      return;
    }
    const stream = await LiveStream.findById(id).lean();
    if (!stream) {
      res.status(404).json({ message: 'Match stream not found.' });
      return;
    }
    if (!isAdminPortalUser(req) && !isStreamVisibleToPublic(stream)) {
      res.status(404).json({ message: 'Broadcast has not been published yet.' });
      return;
    }
    const messages = await ChatMessage.find({ liveStreamId: id, isDeleted: false })
      .sort({ createdAt: -1 })
      .limit(80)
      .lean();
    res.json({
      messages: messages.reverse().map((m) => ({ ...m, id: m._id.toString() })),
    });
  } catch (err) {
    console.error('[Chat] List error:', err);
    res.status(500).json({ message: 'Failed to load live chat.' });
  }
});

router.post(
  '/live/:id/chat',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid stream ID.' });
        return;
      }

      const stream = await LiveStream.findById(id);
      if (!stream) {
        res.status(404).json({ message: 'Match stream not found.' });
        return;
      }
      if (!isAdminPortalUser(req) && !isStreamVisibleToPublic(stream)) {
        res.status(403).json({ message: 'Broadcast has not been published yet.' });
        return;
      }
      if (!stream.chatEnabled) {
        res.status(403).json({ message: 'Live chat is disabled for this match.' });
        return;
      }

      const user = req.user!;
      if (user.chatMutedUntil && new Date(user.chatMutedUntil).getTime() > Date.now()) {
        res.status(403).json({
          message: `You are currently muted from chat${
            user.chatMutedReason ? `: ${user.chatMutedReason}` : '.'
          }`,
        });
        return;
      }

      // Rate-limit spam protection: 5 messages per 15s (bounded map cleanup)
      const uid = user._id.toString();
      const now = Date.now();
      if (chatRateMap.size > 2000) {
        for (const [k, list] of chatRateMap.entries()) {
          const fresh = list.filter((t) => now - t < 15000);
          if (fresh.length === 0) chatRateMap.delete(k);
          else chatRateMap.set(k, fresh);
        }
      }
      const timestamps = (chatRateMap.get(uid) || []).filter((t) => now - t < 15000);
      if (timestamps.length >= 5) {
        res.status(429).json({
          message: 'You are sending messages too fast. Please wait a few seconds.',
        });
        return;
      }
      timestamps.push(now);
      chatRateMap.set(uid, timestamps);

      const text = sanitizeText(req.body.message, 400);
      if (!text) {
        res.status(400).json({ message: 'Chat message cannot be empty.' });
        return;
      }

      const msg = await ChatMessage.create({
        liveStreamId: stream._id,
        userId: user._id,
        userName: user.name,
        userRole: user.role,
        message: text,
      });

      const payload = { ...msg.toObject(), id: msg._id.toString() };
      emitStreamEvent(id, 'chat:message', { streamId: id, message: payload });
      res.status(201).json({ message: payload });
    } catch (err) {
      console.error('[Chat] Post error:', err);
      res.status(500).json({ message: 'Failed to send chat message.' });
    }
  }
);

router.post(
  '/chat/:messageId/report',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { messageId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(messageId)) {
        res.status(400).json({ message: 'Invalid chat message ID.' });
        return;
      }
      const msg = await ChatMessage.findById(messageId);
      if (!msg || msg.isDeleted) {
        res.status(404).json({ message: 'Message not found.' });
        return;
      }

      const alreadyReported = msg.reports.some(
        (r) => r.userId.toString() === req.user!._id.toString()
      );
      if (alreadyReported) {
        res.json({ message: 'You have already reported this message.', reportedCount: msg.reportedCount });
        return;
      }

      msg.reports.push({
        userId: req.user!._id as mongoose.Types.ObjectId,
        reason: sanitizeText(req.body.reason, 200) || 'Abuse / Spam',
        createdAt: new Date(),
      });
      msg.reportedCount = msg.reports.length;
      await msg.save();

      res.json({ message: 'Message flagged for moderation.', reportedCount: msg.reportedCount });
    } catch (err) {
      console.error('[Chat] Report error:', err);
      res.status(500).json({ message: 'Failed to report message.' });
    }
  }
);

router.delete(
  '/chat/:messageId',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!canModerateChat(req.user!)) {
        res.status(403).json({ message: 'Forbidden: Moderation permissions required.' });
        return;
      }
      const { messageId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(messageId)) {
        res.status(400).json({ message: 'Invalid chat message ID.' });
        return;
      }
      const msg = await ChatMessage.findById(messageId);
      if (!msg) {
        res.status(404).json({ message: 'Message not found.' });
        return;
      }
      msg.isDeleted = true;
      msg.deletedBy = req.user!._id as mongoose.Types.ObjectId;
      await msg.save();

      const streamId = msg.liveStreamId.toString();
      await recordActivity(
        req.user!,
        'MODERATE_DELETE_CHAT',
        'ChatMessage',
        messageId,
        `Deleted message by ${msg.userName}: ${msg.message.slice(0, 80)}`
      );
      emitStreamEvent(streamId, 'chat:deleted', { streamId, messageId });
      res.json({ message: 'Chat message removed.' });
    } catch (err) {
      console.error('[Chat] Delete error:', err);
      res.status(500).json({ message: 'Failed to delete chat message.' });
    }
  }
);

router.post(
  '/chat/mute/:userId',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!canModerateChat(req.user!)) {
        res.status(403).json({ message: 'Forbidden: Moderation permissions required.' });
        return;
      }
      const { userId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        res.status(400).json({ message: 'Invalid user ID.' });
        return;
      }
      const target = await User.findById(userId);
      if (!target) {
        res.status(404).json({ message: 'User not found.' });
        return;
      }
      if (target.role === 'SUPER_ADMIN') {
        res.status(403).json({ message: 'Cannot mute a Super Admin account.' });
        return;
      }

      const minutes = Number(req.body.minutes);
      if (req.body.unmute === true || minutes === 0) {
        target.chatMutedUntil = null;
        target.chatMutedReason = '';
      } else {
        const durMins = Number.isFinite(minutes) && minutes > 0 ? Math.min(43200, minutes) : 60;
        target.chatMutedUntil = new Date(Date.now() + durMins * 60 * 1000);
        target.chatMutedReason = sanitizeText(req.body.reason, 240) || 'Chat guideline violation';
      }
      await target.save();

      await recordActivity(
        req.user!,
        target.chatMutedUntil ? 'MUTE_CHAT_USER' : 'UNMUTE_CHAT_USER',
        'User',
        userId,
        target.email
      );
      res.json({
        userId,
        chatMutedUntil: target.chatMutedUntil,
        chatMutedReason: target.chatMutedReason,
      });
    } catch (err) {
      console.error('[Chat] Mute error:', err);
      res.status(500).json({ message: 'Failed to update user mute status.' });
    }
  }
);

router.get(
  '/admin/chat/moderation',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!canModerateChat(req.user!)) {
        res.status(403).json({ message: 'Forbidden: Moderation permissions required.' });
        return;
      }
      const [flaggedMessages, recentMessages, mutedUsers] = await Promise.all([
        ChatMessage.find({ reportedCount: { $gt: 0 }, isDeleted: false })
          .populate('liveStreamId', 'matchTitle teamAName teamBName')
          .sort({ reportedCount: -1, createdAt: -1 })
          .limit(50)
          .lean(),
        ChatMessage.find({ isDeleted: false })
          .populate('liveStreamId', 'matchTitle teamAName teamBName')
          .sort({ createdAt: -1 })
          .limit(60)
          .lean(),
        User.find({ chatMutedUntil: { $gt: new Date() } })
          .select('name email role chatMutedUntil chatMutedReason')
          .lean(),
      ]);

      res.json({
        flaggedMessages: flaggedMessages.map((m) => ({ ...m, id: m._id.toString() })),
        recentMessages: recentMessages.map((m) => ({ ...m, id: m._id.toString() })),
        mutedUsers: mutedUsers.map((u) => ({ ...u, id: u._id.toString() })),
      });
    } catch (err) {
      console.error('[Chat] Moderation queue error:', err);
      res.status(500).json({ message: 'Failed to load moderation queue.' });
    }
  }
);

// ==================== LIVE POLLS (MODULE 6) ====================
router.get('/live/:id/polls', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid stream ID.' });
      return;
    }
    const stream = await LiveStream.findById(id).lean();
    if (!stream) {
      res.status(404).json({ message: 'Match stream not found.' });
      return;
    }
    const isAdmin = isAdminPortalUser(req);
    if (!isAdmin && !isStreamVisibleToPublic(stream)) {
      res.status(404).json({ message: 'Broadcast has not been published yet.' });
      return;
    }
    const viewerUid = req.user?._id ? String(req.user._id) : '';
    const polls = await Poll.find({ liveStreamId: id }).sort({ createdAt: -1 }).lean();
    res.json({
      polls: polls.map((p) => serializePollPayload(p, viewerUid, isAdmin)),
    });
  } catch (err) {
    console.error('[Polls] List error:', err);
    res.status(500).json({ message: 'Failed to load polls.' });
  }
});

router.post(
  '/live/:id/polls',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid stream ID.' });
        return;
      }

      const allowed = await canManageStream(req.user!, id, 'score');
      if (!allowed && !canModerateChat(req.user!)) {
        res.status(403).json({ message: 'Forbidden: Not authorized to create match polls.' });
        return;
      }

      const question = sanitizeText(req.body.question, 240);
      const rawOptions = Array.isArray(req.body.options) ? req.body.options : [];
      const cleanOptions = rawOptions
        .map((opt: unknown) => sanitizeText(typeof opt === 'string' ? opt : (opt as any)?.label, 120))
        .filter(Boolean);

      if (!question || cleanOptions.length < 2) {
        res.status(400).json({ message: 'Poll question and at least 2 options are required.' });
        return;
      }

      const poll = await Poll.create({
        liveStreamId: id,
        question,
        options: cleanOptions.slice(0, 6).map((label: string, idx: number) => ({
          id: `opt_${idx + 1}_${Date.now()}`,
          label,
          votes: 0,
        })),
        voters: [],
        status: 'OPEN',
        createdBy: req.user!._id,
      });

      const payload = {
        id: poll._id.toString(),
        liveStreamId: id,
        question: poll.question,
        options: poll.options,
        status: poll.status,
        totalVotes: 0,
        voters: [],
        createdAt: poll.createdAt,
      };
      await recordActivity(req.user!, 'CREATE_POLL', 'Poll', poll._id.toString(), question);
      emitStreamEvent(id, 'poll:updated', { streamId: id, poll: payload });
      res.status(201).json({ poll: payload });
    } catch (err) {
      console.error('[Polls] Create error:', err);
      res.status(500).json({ message: 'Failed to create poll.' });
    }
  }
);

router.post(
  '/polls/:pollId/vote',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { pollId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(pollId)) {
        res.status(400).json({ message: 'Invalid poll ID.' });
        return;
      }
      const optionId = typeof req.body.optionId === 'string' ? req.body.optionId.trim() : '';
      if (!optionId) {
        res.status(400).json({ message: 'Option selection is required.' });
        return;
      }

      const poll = await Poll.findById(pollId);
      if (!poll) {
        res.status(404).json({ message: 'Poll not found.' });
        return;
      }
      if (poll.status !== 'OPEN') {
        res.status(400).json({ message: 'This poll is closed.' });
        return;
      }

      const optionExists = poll.options.some((o) => o.id === optionId);
      if (!optionExists) {
        res.status(400).json({ message: 'Invalid poll option.' });
        return;
      }

      const updated = await Poll.findOneAndUpdate(
        {
          _id: pollId,
          status: 'OPEN',
          'voters.userId': { $ne: req.user!._id },
          'options.id': optionId,
        },
        {
          $inc: { 'options.$.votes': 1 },
          $push: {
            voters: { userId: req.user!._id, optionId, votedAt: new Date() },
          },
        },
        { new: true }
      ).lean();

      if (!updated) {
        res.status(409).json({ message: 'You have already voted in this poll.' });
        return;
      }

      const streamId = updated.liveStreamId.toString();
      const broadcastPayload = serializePollPayload(updated, '', false);
      const responsePayload = serializePollPayload(updated, req.user!._id.toString(), false);
      emitStreamEvent(streamId, 'poll:updated', { streamId, poll: broadcastPayload });
      res.json({ poll: responsePayload });
    } catch (err) {
      console.error('[Polls] Vote error:', err);
      res.status(500).json({ message: 'Failed to submit vote.' });
    }
  }
);

router.patch(
  '/polls/:pollId/close',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { pollId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(pollId)) {
        res.status(400).json({ message: 'Invalid poll ID.' });
        return;
      }
      const poll = await Poll.findById(pollId);
      if (!poll) {
        res.status(404).json({ message: 'Poll not found.' });
        return;
      }
      const streamId = poll.liveStreamId.toString();
      const allowed = await canManageStream(req.user!, streamId, 'score');
      if (!allowed && !canModerateChat(req.user!)) {
        res.status(403).json({ message: 'Forbidden: Not authorized to close this poll.' });
        return;
      }

      poll.status = 'CLOSED';
      await poll.save();

      const payload = serializePollPayload(poll.toObject ? poll.toObject() : poll, req.user!._id.toString());
      emitStreamEvent(streamId, 'poll:updated', { streamId, poll: payload });
      res.json({ poll: payload });
    } catch (err) {
      console.error('[Polls] Close error:', err);
      res.status(500).json({ message: 'Failed to close poll.' });
    }
  }
);

router.patch(
  '/polls/:pollId/resolve',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { pollId } = req.params;
      const winningOptionId = typeof req.body?.correctOptionId === 'string' ? req.body.correctOptionId.trim() : '';
      if (!mongoose.Types.ObjectId.isValid(pollId) || !winningOptionId) {
        res.status(400).json({ message: 'Valid poll ID and correctOptionId are required.' });
        return;
      }
      const poll = await Poll.findById(pollId);
      if (!poll) {
        res.status(404).json({ message: 'Poll not found.' });
        return;
      }
      const streamId = poll.liveStreamId.toString();
      const allowed = await canManageStream(req.user!, streamId, 'score');
      if (!allowed && !canModerateChat(req.user!)) {
        res.status(403).json({ message: 'Forbidden: Not authorized to resolve this poll.' });
        return;
      }
      if (!(poll.options || []).some((o: any) => String(o.id) === winningOptionId)) {
        res.status(400).json({ message: 'Winning option does not belong to this poll.' });
        return;
      }
      poll.correctOptionId = winningOptionId;
      poll.resolvedAt = new Date();
      poll.status = 'CLOSED';
      await poll.save();

      const payload = serializePollPayload(poll.toObject ? poll.toObject() : poll, req.user!._id.toString());
      emitStreamEvent(streamId, 'poll:updated', { streamId, poll: payload });
      res.json({ poll: payload });
    } catch (err) {
      console.error('[Polls] Resolve error:', err);
      res.status(500).json({ message: 'Failed to resolve poll.' });
    }
  }
);

router.get(
  '/polls/my-streak',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userObjId = new mongoose.Types.ObjectId(String(req.user!._id));
      const userIdStr = String(req.user!._id);
      const resolved = await Poll.find({
        correctOptionId: { $ne: '' },
        'voters.userId': userObjId,
      })
        .select('correctOptionId resolvedAt voters createdAt')
        .sort({ resolvedAt: -1, createdAt: -1 })
        .limit(50)
        .lean();

      let correctPicks = 0;
      let currentStreak = 0;
      let streakBroken = false;
      for (const p of resolved) {
        const vote = (p.voters || []).find((v: any) => String(v.userId) === userIdStr);
        const won = Boolean(vote && p.correctOptionId && String(vote.optionId) === String(p.correctOptionId));
        if (won) {
          correctPicks += 1;
          if (!streakBroken) currentStreak += 1;
        } else {
          streakBroken = true;
        }
      }
      res.json({
        correctPicks,
        totalResolved: resolved.length,
        currentStreak,
      });
    } catch (err) {
      console.error('[Polls] Streak error:', err);
      res.status(500).json({ message: 'Failed to load prediction streak.' });
    }
  }
);

export function serializePollPayload(p: any, viewerUserId = '', includeVoters = false) {
  if (!p) return null;
  const voters = Array.isArray(p.voters) ? p.voters : [];
  const viewerVote = viewerUserId
    ? voters.find((v: any) => String(v?.userId) === String(viewerUserId))
    : null;
  return {
    id: String(p._id || p.id),
    liveStreamId: String(p.liveStreamId),
    question: p.question,
    options: Array.isArray(p.options) ? p.options : [],
    status: p.status || 'OPEN',
    isPredictionPoll: Boolean(p.isPredictionPoll),
    correctOptionId: p.correctOptionId ? String(p.correctOptionId) : '',
    resolvedAt: p.resolvedAt ? new Date(p.resolvedAt).toISOString() : null,
    totalVotes: (Array.isArray(p.options) ? p.options : []).reduce(
      (acc: number, o: any) => acc + Number(o?.votes || 0),
      0
    ),
    ...(includeVoters
      ? {
          voterUserIds: voters.map((v: any) => String(v.userId)),
          voters,
        }
      : {}),
    userVotedOptionId: viewerVote ? String(viewerVote.optionId) : null,
    createdAt: p.createdAt,
  };
}

export async function buildPredictionPollMap(
  streamIds: Array<mongoose.Types.ObjectId | string>,
  viewerUserId = ''
): Promise<Map<string, any>> {
  const result = new Map<string, any>();
  if (!streamIds.length) return result;
  const polls = await Poll.find({
    liveStreamId: { $in: streamIds },
    isPredictionPoll: true,
  })
    .sort({ createdAt: -1 })
    .lean();

  for (const p of polls) {
    const sid = String(p.liveStreamId);
    if (!result.has(sid)) {
      result.set(sid, serializePollPayload(p, viewerUserId));
    }
  }
  return result;
}

async function ensurePredictionPollForStream(stream: any, fallbackUserId?: any) {
  const streamId = stream._id;
  const existing = await Poll.findOne({
    liveStreamId: streamId,
    isPredictionPoll: true,
  })
    .sort({ createdAt: -1 })
    .lean();
  if (existing) return existing;

  const teamALabel = sanitizeText(stream.teamAName, 120) || 'Team A';
  const teamBLabel = sanitizeText(stream.teamBName, 120) || 'Team B';
  const creatorId = stream.createdBy || fallbackUserId || stream._id;

  const created = await Poll.create({
    liveStreamId: streamId,
    question: `Who will win? ${teamALabel} vs ${teamBLabel}`,
    options: [
      { id: 'opt_team_a', label: teamALabel, votes: 0 },
      { id: 'opt_team_b', label: teamBLabel, votes: 0 },
    ],
    voters: [],
    status: stream.status === 'ENDED' ? 'CLOSED' : 'OPEN',
    isPredictionPoll: true,
    createdBy: creatorId,
  });
  return created.toObject ? created.toObject() : created;
}

router.get(
  '/live/:id/prediction-poll',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid stream ID.' });
        return;
      }
      const stream: any = await LiveStream.findById(id).lean();
      if (!stream) {
        res.status(404).json({ message: 'Match stream not found.' });
        return;
      }
      if (!isAdminPortalUser(req) && !isStreamVisibleToPublic(stream)) {
        res.status(404).json({ message: 'Broadcast has not been published yet.' });
        return;
      }
      const pollDoc = await ensurePredictionPollForStream(stream, req.user?._id);
      res.json({
        poll: serializePollPayload(pollDoc, req.user?._id ? String(req.user._id) : '', false),
      });
    } catch (err) {
      console.error('[PredictionPoll] Get error:', err);
      res.status(500).json({ message: 'Failed to load match prediction poll.' });
    }
  }
);

router.post(
  '/live/:id/prediction-poll/vote',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid stream ID.' });
        return;
      }
      const stream: any = await LiveStream.findById(id).lean();
      if (!stream) {
        res.status(404).json({ message: 'Match stream not found.' });
        return;
      }
      if (!isAdminPortalUser(req) && !isStreamVisibleToPublic(stream)) {
        res.status(403).json({ message: 'Broadcast has not been published yet.' });
        return;
      }

      const pollDoc: any = await ensurePredictionPollForStream(stream, req.user!._id);
      if (pollDoc.status !== 'OPEN') {
        res.status(400).json({ message: 'Prediction voting is closed for this match.' });
        return;
      }

      const side = String(req.body?.side || '').trim().toUpperCase();
      let optionId =
        typeof req.body?.optionId === 'string' ? req.body.optionId.trim() : '';
      if (!optionId && side === 'A') {
        optionId = pollDoc.options?.[0]?.id || 'opt_team_a';
      } else if (!optionId && side === 'B') {
        optionId = pollDoc.options?.[1]?.id || 'opt_team_b';
      }

      const optionExists = (pollDoc.options || []).some((o: any) => o.id === optionId);
      if (!optionId || !optionExists) {
        res.status(400).json({ message: 'Valid prediction choice is required.' });
        return;
      }

      const updated = await Poll.findOneAndUpdate(
        {
          _id: pollDoc._id,
          status: 'OPEN',
          'voters.userId': { $ne: req.user!._id },
          'options.id': optionId,
        },
        {
          $inc: { 'options.$.votes': 1 },
          $push: {
            voters: { userId: req.user!._id, optionId, votedAt: new Date() },
          },
        },
        { new: true }
      ).lean();

      if (!updated) {
        res.status(409).json({ message: 'You have already submitted your match prediction.' });
        return;
      }

      const payload = serializePollPayload(updated, req.user!._id.toString());
      emitStreamEvent(id, 'poll:updated', { streamId: id, poll: payload });
      res.json({ poll: payload });
    } catch (err) {
      console.error('[PredictionPoll] Vote error:', err);
      res.status(500).json({ message: 'Failed to submit prediction vote.' });
    }
  }
);

// ==================== TEAM FOLLOWING (MODULE 6) ====================
router.post('/teams/:id/follow', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid team ID.' });
      return;
    }
    const team = await Team.findById(id);
    if (!team) {
      res.status(404).json({ message: 'Team not found.' });
      return;
    }

    const userUpdate = await User.updateOne(
      { _id: req.user!._id, followedTeamIds: { $ne: team._id } },
      { $addToSet: { followedTeamIds: team._id } }
    );
    if (userUpdate.modifiedCount > 0) {
      team.followersCount = (team.followersCount || 0) + 1;
      await team.save();
    }

    const updatedUser = await User.findById(req.user!._id).select('followedTeamIds').lean();
    res.json({
      followed: true,
      followersCount: team.followersCount,
      followedTeamIds: (updatedUser?.followedTeamIds || []).map((tid) => tid.toString()),
    });
  } catch (err) {
    console.error('[Follow] Follow team error:', err);
    res.status(500).json({ message: 'Failed to follow team.' });
  }
});

router.delete(
  '/teams/:id/follow',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid team ID.' });
        return;
      }
      const team = await Team.findById(id);
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }

      const userUpdate = await User.updateOne(
        { _id: req.user!._id, followedTeamIds: team._id },
        { $pull: { followedTeamIds: team._id } }
      );
      if (userUpdate.modifiedCount > 0) {
        team.followersCount = Math.max(0, (team.followersCount || 0) - 1);
        await team.save();
      }

      const updatedUser = await User.findById(req.user!._id).select('followedTeamIds').lean();
      res.json({
        followed: false,
        followersCount: team.followersCount,
        followedTeamIds: (updatedUser?.followedTeamIds || []).map((tid) => tid.toString()),
      });
    } catch (err) {
      console.error('[Follow] Unfollow team error:', err);
      res.status(500).json({ message: 'Failed to unfollow team.' });
    }
  }
);

// ==================== PLAYER & TOURNAMENT FOLLOWING ====================
router.post('/players/:id/follow', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid player ID.' });
      return;
    }
    const player = await Player.findById(id);
    if (!player) {
      res.status(404).json({ message: 'Player not found.' });
      return;
    }

    const userUpdate = await User.updateOne(
      { _id: req.user!._id, followedPlayerIds: { $ne: player._id } },
      { $addToSet: { followedPlayerIds: player._id } }
    );
    if (userUpdate.modifiedCount > 0) {
      player.followersCount = (player.followersCount || 0) + 1;
      await player.save();
    }

    const updatedUser = await User.findById(req.user!._id).select('followedPlayerIds').lean();
    res.json({
      followed: true,
      followersCount: player.followersCount || 0,
      followedPlayerIds: (updatedUser?.followedPlayerIds || []).map((pid) => pid.toString()),
    });
  } catch (err) {
    console.error('[Follow] Follow player error:', err);
    res.status(500).json({ message: 'Failed to follow player.' });
  }
});

router.delete(
  '/players/:id/follow',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid player ID.' });
        return;
      }
      const player = await Player.findById(id);
      if (!player) {
        res.status(404).json({ message: 'Player not found.' });
        return;
      }

      const userUpdate = await User.updateOne(
        { _id: req.user!._id, followedPlayerIds: player._id },
        { $pull: { followedPlayerIds: player._id } }
      );
      if (userUpdate.modifiedCount > 0) {
        player.followersCount = Math.max(0, (player.followersCount || 0) - 1);
        await player.save();
      }

      const updatedUser = await User.findById(req.user!._id).select('followedPlayerIds').lean();
      res.json({
        followed: false,
        followersCount: player.followersCount || 0,
        followedPlayerIds: (updatedUser?.followedPlayerIds || []).map((pid) => pid.toString()),
      });
    } catch (err) {
      console.error('[Follow] Unfollow player error:', err);
      res.status(500).json({ message: 'Failed to unfollow player.' });
    }
  }
);

router.post(
  '/tournaments/:id/follow',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid tournament ID.' });
        return;
      }
      const tournament = await Tournament.findById(id);
      if (!tournament) {
        res.status(404).json({ message: 'Tournament not found.' });
        return;
      }

      const userUpdate = await User.updateOne(
        { _id: req.user!._id, followedTournamentIds: { $ne: tournament._id } },
        { $addToSet: { followedTournamentIds: tournament._id } }
      );
      if (userUpdate.modifiedCount > 0) {
        tournament.followersCount = (tournament.followersCount || 0) + 1;
        await tournament.save();
      }

      const updatedUser = await User.findById(req.user!._id)
        .select('followedTournamentIds')
        .lean();
      res.json({
        followed: true,
        followersCount: tournament.followersCount || 0,
        followedTournamentIds: (updatedUser?.followedTournamentIds || []).map((tid) =>
          tid.toString()
        ),
      });
    } catch (err) {
      console.error('[Follow] Follow tournament error:', err);
      res.status(500).json({ message: 'Failed to follow tournament.' });
    }
  }
);

router.delete(
  '/tournaments/:id/follow',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid tournament ID.' });
        return;
      }
      const tournament = await Tournament.findById(id);
      if (!tournament) {
        res.status(404).json({ message: 'Tournament not found.' });
        return;
      }

      const userUpdate = await User.updateOne(
        { _id: req.user!._id, followedTournamentIds: tournament._id },
        { $pull: { followedTournamentIds: tournament._id } }
      );
      if (userUpdate.modifiedCount > 0) {
        tournament.followersCount = Math.max(0, (tournament.followersCount || 0) - 1);
        await tournament.save();
      }

      const updatedUser = await User.findById(req.user!._id)
        .select('followedTournamentIds')
        .lean();
      res.json({
        followed: false,
        followersCount: tournament.followersCount || 0,
        followedTournamentIds: (updatedUser?.followedTournamentIds || []).map((tid) =>
          tid.toString()
        ),
      });
    } catch (err) {
      console.error('[Follow] Unfollow tournament error:', err);
      res.status(500).json({ message: 'Failed to unfollow tournament.' });
    }
  }
);

router.get('/customer/following', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const teamIds = req.user!.followedTeamIds || [];
    const playerIds = req.user!.followedPlayerIds || [];
    const tournamentIds = req.user!.followedTournamentIds || [];

    if (teamIds.length === 0 && playerIds.length === 0 && tournamentIds.length === 0) {
      res.json({
        teams: [],
        players: [],
        tournaments: [],
        upcomingMatches: [],
        liveMatches: [],
        recentResults: [],
      });
      return;
    }

    const [teams, players, tournaments] = await Promise.all([
      teamIds.length > 0 ? Team.find({ _id: { $in: teamIds } }).sort({ name: 1 }).lean() : Promise.resolve([]),
      playerIds.length > 0
        ? Player.find({ _id: { $in: playerIds } })
            .populate('teamId', 'name shortName logoUrl')
            .sort({ name: 1 })
            .lean()
        : Promise.resolve([]),
      tournamentIds.length > 0
        ? Tournament.find({ _id: { $in: tournamentIds } }).sort({ startDate: 1, name: 1 }).lean()
        : Promise.resolve([]),
    ]);

    const playerTeamIds = players
      .map((p: any) => (p.teamId?._id ? p.teamId._id : p.teamId))
      .filter(Boolean);
    const combinedTeamIds = [...teamIds, ...playerTeamIds];

    const streamOr: Record<string, unknown>[] = [];
    if (combinedTeamIds.length > 0) {
      streamOr.push({ teamAId: { $in: combinedTeamIds } }, { teamBId: { $in: combinedTeamIds } });
    }
    if (tournamentIds.length > 0) {
      streamOr.push({ tournamentId: { $in: tournamentIds } });
    }

    const rawStreams =
      streamOr.length > 0
        ? await LiveStream.find({ $or: streamOr })
            .sort({ startedAt: -1, matchDate: 1, createdAt: -1 })
            .limit(50)
            .lean()
        : [];
    const streams = rawStreams.filter((s) => isStreamVisibleToPublic(s));

    const streamIds = streams.map((s) => s._id);
    const scores =
      streamIds.length > 0
        ? await LiveScore.find({ liveStreamId: { $in: streamIds } }).lean()
        : [];
    const scoreMap = new Map(scores.map((sc) => [sc.liveStreamId.toString(), sc]));
    const enrichedStreams = streams.map((s) => ({
      ...s,
      id: s._id.toString(),
      score: scoreMap.get(s._id.toString()) || null,
    }));

    res.json({
      teams: teams.map((t) => ({ ...t, id: t._id.toString() })),
      players: players.map((p) => ({ ...p, id: p._id.toString() })),
      tournaments: tournaments.map((tr) => ({ ...tr, id: tr._id.toString() })),
      liveMatches: enrichedStreams.filter((s) => s.status === 'LIVE'),
      upcomingMatches: enrichedStreams.filter((s) => s.status === 'UPCOMING'),
      recentResults: enrichedStreams.filter((s) => s.status === 'ENDED'),
    });
  } catch (err) {
    console.error('[Follow] Following feed error:', err);
    res.status(500).json({ message: 'Failed to load favorites feed.' });
  }
});

// ─── Prediction Leaderboard (Weekly / Monthly / All-Time) ───────────────────
router.get(
  '/polls/prediction-leaderboard',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const rawPeriod = typeof req.query.period === 'string' ? req.query.period.toLowerCase() : 'weekly';
      const period = rawPeriod === 'monthly' ? 'monthly' : rawPeriod === 'all' ? 'all' : 'weekly';
      const filter: Record<string, any> = { correctOptionId: { $ne: '' } };
      if (period === 'weekly') {
        filter.resolvedAt = { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) };
      } else if (period === 'monthly') {
        filter.resolvedAt = { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) };
      }

      const resolved = await Poll.find(filter)
        .select('correctOptionId voters resolvedAt')
        .sort({ resolvedAt: -1 })
        .limit(400)
        .lean();

      const stats = new Map<string, { correctPicks: number; totalPicks: number }>();
      for (const p of resolved as any[]) {
        const winId = String(p.correctOptionId || '');
        if (!winId) continue;
        for (const v of Array.isArray(p.voters) ? p.voters : []) {
          const uid = String(v?.userId || '');
          if (!uid) continue;
          const entry = stats.get(uid) || { correctPicks: 0, totalPicks: 0 };
          entry.totalPicks += 1;
          if (String(v.optionId) === winId) entry.correctPicks += 1;
          stats.set(uid, entry);
        }
      }

      const sortedIds = Array.from(stats.entries())
        .sort((a, b) => {
          if (b[1].correctPicks !== a[1].correctPicks) return b[1].correctPicks - a[1].correctPicks;
          const accA = a[1].totalPicks ? a[1].correctPicks / a[1].totalPicks : 0;
          const accB = b[1].totalPicks ? b[1].correctPicks / b[1].totalPicks : 0;
          return accB - accA;
        });

      const topIds = sortedIds.slice(0, 25).map(([uid]) => uid);
      const viewerId = req.user?._id ? String(req.user._id) : '';
      const fetchIds = viewerId && !topIds.includes(viewerId) ? [...topIds, viewerId] : topIds;
      const userDocs: any[] = fetchIds.length
        ? await User.find({ _id: { $in: fetchIds }, isActive: { $ne: false } })
            .select('name username avatarUrl')
            .lean()
        : [];
      const userMap = new Map<string, any>();
      for (const u of userDocs) userMap.set(String(u._id), u);

      const leaders = sortedIds.slice(0, 25).map(([uid, st], idx) => {
        const u = userMap.get(uid);
        return {
          rank: idx + 1,
          userId: uid,
          name: u?.name || 'Fan',
          username: u?.username || '',
          avatarUrl: u?.avatarUrl || '',
          correctPicks: st.correctPicks,
          totalPicks: st.totalPicks,
          accuracy: st.totalPicks > 0 ? Math.round((st.correctPicks / st.totalPicks) * 100) : 0,
        };
      });

      let me: any = null;
      if (viewerId && stats.has(viewerId)) {
        const rankIdx = sortedIds.findIndex(([uid]) => uid === viewerId);
        const st = stats.get(viewerId)!;
        const u = userMap.get(viewerId);
        me = {
          rank: rankIdx >= 0 ? rankIdx + 1 : 0,
          userId: viewerId,
          name: u?.name || req.user?.name || 'You',
          username: u?.username || '',
          avatarUrl: u?.avatarUrl || '',
          correctPicks: st.correctPicks,
          totalPicks: st.totalPicks,
          accuracy: st.totalPicks > 0 ? Math.round((st.correctPicks / st.totalPicks) * 100) : 0,
        };
      }

      res.json({ period, leaders, me, totalPolls: resolved.length });
    } catch (err) {
      console.error('[Polls] Leaderboard error:', err);
      res.status(500).json({ message: 'Failed to load prediction leaderboard.' });
    }
  }
);

// ─── Match & Tournament Reminders ────────────────────────────────────────────
router.get('/reminders', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user: any = await User.findById(req.user!._id)
      .select('remindedStreamIds remindedTournamentIds')
      .lean();
    res.json({
      streamIds: (user?.remindedStreamIds || []).map((id: any) => String(id)),
      tournamentIds: (user?.remindedTournamentIds || []).map((id: any) => String(id)),
    });
  } catch (err) {
    console.error('[Reminders] GET error:', err);
    res.status(500).json({ message: 'Failed to load reminders.' });
  }
});

router.post('/reminders/toggle', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetType = req.body?.targetType === 'tournament' ? 'tournament' : req.body?.targetType === 'match' ? 'match' : null;
    const targetId = typeof req.body?.targetId === 'string' ? req.body.targetId.trim() : '';
    if (!targetType || !mongoose.Types.ObjectId.isValid(targetId)) {
      res.status(400).json({ message: 'Valid targetType (match|tournament) and targetId are required.' });
      return;
    }
    const field = targetType === 'tournament' ? 'remindedTournamentIds' : 'remindedStreamIds';
    if (targetType === 'match') {
      const exists = await LiveStream.findById(targetId).select('_id').lean();
      if (!exists) {
        res.status(404).json({ message: 'Match not found.' });
        return;
      }
    } else {
      const exists = await Tournament.findById(targetId).select('_id').lean();
      if (!exists) {
        res.status(404).json({ message: 'Tournament not found.' });
        return;
      }
    }

    const user: any = await User.findById(req.user!._id).select(field);
    if (!user) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    const list: mongoose.Types.ObjectId[] = Array.isArray(user[field]) ? user[field] : [];
    const idx = list.findIndex((id) => String(id) === targetId);
    let reminded = false;
    if (idx >= 0) {
      list.splice(idx, 1);
      reminded = false;
    } else {
      list.push(new mongoose.Types.ObjectId(targetId));
      reminded = true;
    }
    user[field] = list;
    await user.save();
    res.json({ ok: true, targetType, targetId, reminded });
  } catch (err) {
    console.error('[Reminders] Toggle error:', err);
    res.status(500).json({ message: 'Failed to update reminder.' });
  }
});

export default router;


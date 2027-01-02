import mongoose from 'mongoose';
import { Router } from 'express';
import type { Response } from 'express';
import {
  authenticate,
  invalidateAuthUserCache,
  requireAdminPortal,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import {
  ContentReport,
  type ReportReason,
  type ReportStatus,
  type ReportTargetType,
} from '../models/ContentReport.ts';
import { SocialPost } from '../models/SocialPost.ts';
import { PostComment } from '../models/PostComment.ts';
import { Reel, ReelComment } from '../models/Reel.ts';
import { Huddle } from '../models/Huddle.ts';
import { DirectConversation, DirectMessage } from '../models/DirectChat.ts';
import { TeamInvitation } from '../models/TeamSocial.ts';
import { User } from '../models/User.ts';
import { UserFollow } from '../models/UserFollow.ts';
import { UserSession } from '../models/UserSession.ts';
import { deleteHuddleWithMedia } from '../services/huddleCleanupWorker.ts';
import { deleteStoredCommunityMedia } from '../services/communityMediaStorage.ts';
import { notifyUser } from '../utils/notifications.ts';
import { recordActivity } from '../utils/audit.ts';
import { sanitizeText } from '../utils/sanitize.ts';
import { emitCommunityEvent } from '../socket/index.ts';
import { checkAuthorPostAccess, hydratePosts } from './communityRoutes.ts';
import { checkReelAuthorAccess } from './reelRoutes.ts';

const router = Router();

const VALID_TARGET_TYPES: ReportTargetType[] = [
  'post',
  'comment',
  'reel',
  'reel_comment',
  'huddle',
  'user',
  'direct_message',
  'team_invite',
];

const VALID_REASONS: ReportReason[] = [
  'SPAM',
  'HARASSMENT',
  'HATE_SPEECH',
  'INAPPROPRIATE_MEDIA',
  'IMPERSONATION',
  'SCAM',
  'OTHER',
];

// Simple in-memory report rate limiter (max 10 reports per 5 mins per user)
const reportRateMap = new Map<string, number[]>();

function checkReportRateLimit(userId: string): boolean {
  const now = Date.now();
  const windowMs = 5 * 60 * 1000;
  if (reportRateMap.size > 2000) {
    for (const [key, timestamps] of reportRateMap.entries()) {
      const alive = timestamps.filter((ts) => now - ts < windowMs);
      if (alive.length === 0) {
        reportRateMap.delete(key);
      } else if (alive.length !== timestamps.length) {
        reportRateMap.set(key, alive);
      }
    }
  }
  const recent = (reportRateMap.get(userId) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 10) return false;
  recent.push(now);
  reportRateMap.set(userId, recent);
  return true;
}

function canModerateSocial(user: any): boolean {
  if (!user) return false;
  return (
    user.role === 'SUPER_ADMIN' ||
    user.role === 'ADMIN' ||
    user.role === 'MODERATOR' ||
    Boolean(user.permissions?.moderateChat)
  );
}

// Customer submits a content / safety report
router.post('/community/reports', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const uid = String(req.user!._id);
    if (!checkReportRateLimit(uid)) {
      res.status(429).json({ message: 'Too many reports submitted recently. Please wait a few minutes.' });
      return;
    }

    const targetType = String(req.body.targetType || '').trim() as ReportTargetType;
    const targetId = String(req.body.targetId || '').trim();
    const reason = String(req.body.reason || 'OTHER').trim().toUpperCase() as ReportReason;
    const details = sanitizeText(req.body.details, 600);

    if (!VALID_TARGET_TYPES.includes(targetType) || !targetId) {
      res.status(400).json({ message: 'Valid targetType and targetId are required.' });
      return;
    }
    if (!VALID_REASONS.includes(reason)) {
      res.status(400).json({ message: 'Invalid report reason.' });
      return;
    }

    const existingOpen = await ContentReport.findOne({
      reporterUserId: uid,
      targetType,
      targetId,
      status: 'OPEN',
    }).lean();
    if (existingOpen) {
      res.status(200).json({
        report: { id: String(existingOpen._id), status: existingOpen.status },
        message: 'You already submitted a report for this item. Our moderation team will review it.',
      });
      return;
    }

    let reportedUserId: mongoose.Types.ObjectId | null = null;
    const contextSnapshot: Record<string, unknown> = {};

    if (targetType === 'post') {
      if (!mongoose.Types.ObjectId.isValid(targetId)) {
        res.status(400).json({ message: 'Invalid post ID.' });
        return;
      }
      const post: any = await SocialPost.findById(targetId).lean();
      if (!post || post.isDeleted || post.isHidden) {
        res.status(404).json({ message: 'Post not found.' });
        return;
      }
      const access = await checkAuthorPostAccess(String(post.authorUserId), uid);
      if (access === 'not_found') {
        res.status(404).json({ message: 'Post not found.' });
        return;
      }
      if (access === 'forbidden') {
        res.status(403).json({ message: 'You do not have permission to access this post.' });
        return;
      }
      reportedUserId = post.authorUserId;
      contextSnapshot.contentOwnerUserId = String(post.authorUserId);
      contextSnapshot.captionPreview = String(post.caption || '').slice(0, 260);
      contextSnapshot.category = post.category;
      contextSnapshot.mediaCount = Array.isArray(post.mediaItems) ? post.mediaItems.length : 0;
    } else if (targetType === 'comment') {
      if (!mongoose.Types.ObjectId.isValid(targetId)) {
        res.status(400).json({ message: 'Invalid comment ID.' });
        return;
      }
      const comment: any = await PostComment.findById(targetId).lean();
      if (!comment || comment.isDeleted || comment.isHidden) {
        res.status(404).json({ message: 'Comment not found.' });
        return;
      }
      const parentPost: any = comment.postId
        ? await SocialPost.findById(comment.postId)
            .select('_id authorUserId isDeleted isHidden')
            .lean()
        : null;
      if (!parentPost || parentPost.isDeleted || parentPost.isHidden) {
        res.status(404).json({ message: 'Parent post not found.' });
        return;
      }
      if (String(parentPost.authorUserId) !== uid) {
        const access = await checkAuthorPostAccess(String(parentPost.authorUserId), uid);
        if (access === 'not_found') {
          res.status(404).json({ message: 'Comment not found.' });
          return;
        }
        if (access === 'forbidden') {
          res.status(403).json({ message: 'You do not have permission to access this comment.' });
          return;
        }
      }
      reportedUserId = comment.userId;
      contextSnapshot.commentPreview = String(comment.text || '').slice(0, 260);
      contextSnapshot.postId = String(comment.postId || '');
      contextSnapshot.contentOwnerUserId = String(parentPost.authorUserId);
    } else if (targetType === 'reel') {
      if (!mongoose.Types.ObjectId.isValid(targetId)) {
        res.status(400).json({ message: 'Invalid Skill ID.' });
        return;
      }
      const reel: any = await Reel.findById(targetId).lean();
      if (!reel || reel.isDeleted || reel.isHidden) {
        res.status(404).json({ message: 'Skill video not found.' });
        return;
      }
      const access = await checkReelAuthorAccess(String(reel.authorUserId), uid);
      if (access === 'not_found') {
        res.status(404).json({ message: 'Skill video not found.' });
        return;
      }
      if (access === 'forbidden') {
        res.status(403).json({ message: 'You do not have permission to access this Skill video.' });
        return;
      }
      reportedUserId = reel.authorUserId;
      contextSnapshot.contentOwnerUserId = String(reel.authorUserId);
      contextSnapshot.captionPreview = String(reel.caption || '').slice(0, 260);
      contextSnapshot.sportType = reel.sportType || '';
    } else if (targetType === 'reel_comment') {
      if (!mongoose.Types.ObjectId.isValid(targetId)) {
        res.status(400).json({ message: 'Invalid comment ID.' });
        return;
      }
      const rComment: any = await ReelComment.findById(targetId).lean();
      if (!rComment || rComment.isDeleted || rComment.isHidden) {
        res.status(404).json({ message: 'Comment not found.' });
        return;
      }
      const parentReel: any = rComment.reelId
        ? await Reel.findById(rComment.reelId)
            .select('_id authorUserId isDeleted isHidden')
            .lean()
        : null;
      if (!parentReel || parentReel.isDeleted || parentReel.isHidden) {
        res.status(404).json({ message: 'Parent Skill video not found.' });
        return;
      }
      if (String(parentReel.authorUserId) !== uid) {
        const access = await checkReelAuthorAccess(String(parentReel.authorUserId), uid);
        if (access === 'not_found') {
          res.status(404).json({ message: 'Comment not found.' });
          return;
        }
        if (access === 'forbidden') {
          res.status(403).json({ message: 'You do not have permission to access this comment.' });
          return;
        }
      }
      reportedUserId = rComment.userId;
      contextSnapshot.commentPreview = String(rComment.text || '').slice(0, 260);
      contextSnapshot.reelId = String(rComment.reelId || '');
      contextSnapshot.contentOwnerUserId = String(parentReel.authorUserId);
    } else if (targetType === 'huddle') {
      if (!mongoose.Types.ObjectId.isValid(targetId)) {
        res.status(400).json({ message: 'Invalid Huddle ID.' });
        return;
      }
      const huddle: any = await Huddle.findById(targetId).lean();
      if (!huddle || huddle.isDeleted) {
        res.status(404).json({ message: 'Huddle not found.' });
        return;
      }
      reportedUserId = huddle.authorUserId;
      contextSnapshot.mediaType = huddle.mediaType;
      contextSnapshot.captionPreview = String(
        huddle.caption || huddle.textCard?.text || ''
      ).slice(0, 260);
    } else if (targetType === 'user') {
      if (!mongoose.Types.ObjectId.isValid(targetId)) {
        res.status(400).json({ message: 'Invalid user ID.' });
        return;
      }
      const u: any = await User.findById(targetId).select('_id name username bio').lean();
      if (!u) {
        res.status(404).json({ message: 'User not found.' });
        return;
      }
      reportedUserId = u._id;
      contextSnapshot.userName = u.name;
      contextSnapshot.username = u.username || '';
      contextSnapshot.bioPreview = String(u.bio || '').slice(0, 200);
    } else if (targetType === 'direct_message') {
      if (!mongoose.Types.ObjectId.isValid(targetId)) {
        res.status(400).json({ message: 'Invalid message ID.' });
        return;
      }
      const msg: any = await DirectMessage.findById(targetId).lean();
      if (!msg) {
        res.status(404).json({ message: 'Direct message not found.' });
        return;
      }
      const isDirectParticipant =
        String(msg.senderUserId) === uid ||
        (msg.recipientUserId && String(msg.recipientUserId) === uid);
      let isGroupParticipant = false;
      if (!isDirectParticipant && msg.conversationId) {
        const conv: any = await DirectConversation.findById(msg.conversationId)
          .select('participantIds')
          .lean();
        isGroupParticipant = Boolean(
          conv && (conv.participantIds || []).some((pid: any) => String(pid) === uid)
        );
      }
      if (!isDirectParticipant && !isGroupParticipant) {
        res.status(403).json({ message: 'You are not a participant of this message.' });
        return;
      }
      reportedUserId = msg.senderUserId;
      contextSnapshot.messageType = msg.messageType;
      contextSnapshot.messagePreview = String(msg.text || `[${msg.messageType}]`).slice(0, 300);
      contextSnapshot.sentAt = msg.createdAt;
    } else if (targetType === 'team_invite') {
      if (mongoose.Types.ObjectId.isValid(targetId)) {
        const inv: any = await TeamInvitation.findById(targetId).lean();
        if (inv) {
          reportedUserId = inv.createdByUserId;
          contextSnapshot.teamId = String(inv.teamId);
        }
      }
    }

    const created: any = await ContentReport.create({
      reporterUserId: req.user!._id,
      targetType,
      targetId,
      reportedUserId,
      reason,
      details,
      contextSnapshot,
      status: 'OPEN',
    });

    res.status(201).json({
      report: {
        id: String(created._id),
        status: created.status,
      },
      message: 'Report submitted. Thank you for helping keep MaidanLive safe.',
    });
  } catch (err) {
    console.error('[SocialModeration] POST /community/reports error:', err);
    res.status(500).json({ message: 'Failed to submit report.' });
  }
});

// Admin moderation queue for reported social content & explicitly flagged DM messages
router.get(
  '/admin/social/reports',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!canModerateSocial(req.user)) {
        res.status(403).json({ message: 'Forbidden: Moderation permission required.' });
        return;
      }

      const statusParam = String(req.query.status || 'OPEN').toUpperCase();
      const targetTypeParam = String(req.query.targetType || '').trim();
      const query: Record<string, unknown> = {};
      if (statusParam !== 'ALL' && ['OPEN', 'REVIEWED', 'RESOLVED', 'DISMISSED'].includes(statusParam)) {
        query.status = statusParam as ReportStatus;
      }
      if (VALID_TARGET_TYPES.includes(targetTypeParam as ReportTargetType)) {
        query.targetType = targetTypeParam;
      }

      const reports: any[] = await ContentReport.find(query)
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

      const userIds = Array.from(
        new Set(
          reports.flatMap((r) => [
            r.reporterUserId ? String(r.reporterUserId) : '',
            r.reportedUserId ? String(r.reportedUserId) : '',
          ])
        )
      ).filter((id) => mongoose.Types.ObjectId.isValid(id));

      const users: any[] =
        userIds.length > 0
          ? await User.find({ _id: { $in: userIds } })
              .select('name username email warningCount suspendedUntil')
              .lean()
          : [];
      const userMap = new Map<string, any>(users.map((u) => [String(u._id), u]));

      res.json({
        reports: reports.map((r) => {
          const rep = r.reporterUserId ? userMap.get(String(r.reporterUserId)) : null;
          const targetU = r.reportedUserId ? userMap.get(String(r.reportedUserId)) : null;
          return {
            id: String(r._id),
            targetType: r.targetType,
            targetId: r.targetId,
            reason: r.reason,
            details: r.details || '',
            contextSnapshot: r.contextSnapshot || {},
            status: r.status,
            actionTaken: r.actionTaken || '',
            adminNotes: r.adminNotes || '',
            createdAt: r.createdAt,
            reviewedAt: r.reviewedAt || null,
            reporter: rep
              ? {
                  id: String(rep._id),
                  name: rep.name,
                  username: rep.username || '',
                }
              : null,
            reportedUser: targetU
              ? {
                  id: String(targetU._id),
                  name: targetU.name,
                  username: targetU.username || '',
                  warningCount: targetU.warningCount || 0,
                  suspendedUntil: targetU.suspendedUntil || null,
                }
              : null,
          };
        }),
      });
    } catch (err) {
      console.error('[SocialModeration] GET /admin/social/reports error:', err);
      res.status(500).json({ message: 'Failed to load social moderation queue.' });
    }
  }
);

// Admin moderation action on a report
router.post(
  '/admin/social/reports/:id/action',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!canModerateSocial(req.user)) {
        res.status(403).json({ message: 'Forbidden: Moderation permission required.' });
        return;
      }

      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid report ID.' });
        return;
      }

      const report: any = await ContentReport.findById(id).lean();
      if (!report) {
        res.status(404).json({ message: 'Report not found.' });
        return;
      }

      const action = String(req.body.action || '').toUpperCase();
      const adminNotes = sanitizeText(req.body.adminNotes, 400);

      if (
        !['DISMISS', 'HIDE_CONTENT', 'DELETE_CONTENT', 'WARN_USER', 'SUSPEND_USER'].includes(
          action
        )
      ) {
        res.status(400).json({ message: 'Invalid moderation action.' });
        return;
      }

      if (action === 'HIDE_CONTENT' || action === 'DELETE_CONTENT') {
        const isDelete = action === 'DELETE_CONTENT';
        if (report.targetType === 'post' && mongoose.Types.ObjectId.isValid(report.targetId)) {
          const targetPost: any = await SocialPost.findById(report.targetId);
          if (targetPost) {
            targetPost.isHidden = true;
            if (isDelete) targetPost.isDeleted = true;
            await targetPost.save();
            if (isDelete && Array.isArray(targetPost.mediaItems)) {
              await Promise.all(
                targetPost.mediaItems.map((m: any) =>
                  deleteStoredCommunityMedia({
                    url: m.url,
                    publicId: m.publicId,
                    resourceType: m.resourceType || (m.type === 'video' ? 'video' : 'image'),
                  }).catch(() => false)
                )
              );
              emitCommunityEvent('community:post:deleted', { postId: report.targetId });
            }
          }
        } else if (
          report.targetType === 'comment' &&
          mongoose.Types.ObjectId.isValid(report.targetId)
        ) {
          const targetComment: any = await PostComment.findById(report.targetId).lean();
          if (targetComment) {
            const postId = String(targetComment.postId || '');
            const children: any[] = postId
              ? await PostComment.find({
                  postId,
                  parentCommentId: report.targetId,
                  isDeleted: { $ne: true },
                })
                  .select('_id')
                  .lean()
              : [];
            const deletedCommentIds = [report.targetId, ...children.map((c) => String(c._id))];
            await PostComment.updateMany(
              { _id: { $in: deletedCommentIds } },
              { $set: isDelete ? { isDeleted: true } : { isHidden: true } }
            );
            if (postId && mongoose.Types.ObjectId.isValid(postId)) {
              const commentsCount = await PostComment.countDocuments({
                postId,
                isDeleted: { $ne: true },
                isHidden: { $ne: true },
              });
              await SocialPost.updateOne({ _id: postId }, { $set: { commentsCount } });
              emitCommunityEvent('community:post:commented', {
                postId,
                commentsCount,
                deletedCommentIds,
                version: Date.now(),
              });
            }
          }
        } else if (
          report.targetType === 'reel' &&
          mongoose.Types.ObjectId.isValid(report.targetId)
        ) {
          const targetReel: any = await Reel.findById(report.targetId);
          if (targetReel) {
            targetReel.isHidden = true;
            if (isDelete) targetReel.isDeleted = true;
            await targetReel.save();
            if (isDelete) {
              emitCommunityEvent('community:reel:deleted', { reelId: report.targetId });
            }
          }
        } else if (
          report.targetType === 'reel_comment' &&
          mongoose.Types.ObjectId.isValid(report.targetId)
        ) {
          const targetComment: any = await ReelComment.findById(report.targetId).lean();
          if (targetComment) {
            const reelId = String(targetComment.reelId || '');
            const children: any[] = reelId
              ? await ReelComment.find({
                  reelId,
                  parentCommentId: report.targetId,
                  isDeleted: { $ne: true },
                })
                  .select('_id')
                  .lean()
              : [];
            const deletedCommentIds = [report.targetId, ...children.map((c) => String(c._id))];
            await ReelComment.updateMany(
              { _id: { $in: deletedCommentIds } },
              { $set: isDelete ? { isDeleted: true } : { isHidden: true } }
            );
            if (reelId && mongoose.Types.ObjectId.isValid(reelId)) {
              const commentsCount = await ReelComment.countDocuments({
                reelId,
                isDeleted: { $ne: true },
                isHidden: { $ne: true },
              });
              await Reel.updateOne({ _id: reelId }, { $set: { commentsCount } });
              emitCommunityEvent('community:reel:commented', {
                reelId,
                commentsCount,
                deletedCommentIds,
                version: Date.now(),
              });
            }
          }
        } else if (
          report.targetType === 'huddle' &&
          mongoose.Types.ObjectId.isValid(report.targetId)
        ) {
          if (isDelete) {
            await deleteHuddleWithMedia(report.targetId).catch(() => {});
          } else {
            await Huddle.updateOne({ _id: report.targetId }, { $set: { isHidden: true } });
          }
        }
      } else if (action === 'WARN_USER' && report.reportedUserId) {
        const targetUid = String(report.reportedUserId);
        await User.updateOne({ _id: targetUid }, { $inc: { warningCount: 1 } });
        await notifyUser({
          userId: targetUid,
          type: 'MODERATION_WARNING',
          title: 'Community Guidelines Warning',
          message:
            adminNotes ||
            'Your recent community activity violated MaidanLive guidelines. Please keep interactions respectful.',
          entityType: 'ContentReport',
          entityId: id,
          link: '/notifications',
          dedupeKey: `mod-warn-${id}-${Date.now()}`,
        });
      } else if (action === 'SUSPEND_USER' && report.reportedUserId) {
        const targetUid = String(report.reportedUserId);
        const daysRaw = Number(req.body.suspendDays);
        const suspendDays = Number.isFinite(daysRaw) && daysRaw >= 1 && daysRaw <= 365 ? daysRaw : 7;
        const until = new Date(Date.now() + suspendDays * 24 * 60 * 60 * 1000);
        await User.updateOne(
          { _id: targetUid },
          {
            $set: {
              suspendedUntil: until,
              suspensionReason: adminNotes || `Suspended for ${suspendDays} day(s) due to reported violation.`,
            },
          }
        );
        await UserSession.updateMany({ userId: targetUid }, { $set: { revokedAt: new Date() } }).catch(
          () => {}
        );
        invalidateAuthUserCache(targetUid);
        await notifyUser({
          userId: targetUid,
          type: 'MODERATION_WARNING',
          title: `Account Suspended (${suspendDays}d)`,
          message:
            adminNotes ||
            `Your community access has been suspended until ${until.toLocaleDateString()}.`,
          entityType: 'ContentReport',
          entityId: id,
          link: '/notifications',
          dedupeKey: `mod-suspend-${id}-${Date.now()}`,
        });
      }

      const nextStatus: ReportStatus = action === 'DISMISS' ? 'DISMISSED' : 'RESOLVED';
      await ContentReport.updateOne(
        { _id: id },
        {
          $set: {
            status: nextStatus,
            actionTaken: action,
            adminNotes,
            reviewedBy: req.user!._id,
            reviewedAt: new Date(),
          },
        }
      );

      await recordActivity(
        req.user!,
        `SOCIAL_MOD_${action}`,
        'ContentReport',
        id,
        `${report.targetType}:${report.targetId} -> ${nextStatus}`
      );

      res.json({ ok: true, status: nextStatus, actionTaken: action });
    } catch (err) {
      console.error('[SocialModeration] POST /admin/social/reports/:id/action error:', err);
      res.status(500).json({ message: 'Failed to process moderation action.' });
    }
  }
);

// Admin Posts Feed (All posts sorted latest on top)
router.get(
  '/admin/social/posts',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!canModerateSocial(req.user)) {
        res.status(403).json({ message: 'Forbidden: Moderation permission required.' });
        return;
      }

      const statusParam = String(req.query.status || 'ALL').toUpperCase();
      const query: Record<string, unknown> = {
        isDeleted: { $ne: true },
      };
      if (statusParam === 'PENDING') {
        query.approvalStatus = 'PENDING';
      } else if (statusParam === 'REJECTED') {
        query.approvalStatus = 'REJECTED';
      } else if (statusParam === 'APPROVED') {
        query.approvalStatus = { $nin: ['PENDING', 'REJECTED'] };
      }

      const rawPosts = await SocialPost.find(query).sort({ createdAt: -1 }).limit(150).lean();
      const hydrated = await hydratePosts(rawPosts, '');
      res.json({ posts: hydrated });
    } catch (err) {
      console.error('[SocialModeration] GET /admin/social/posts error:', err);
      res.status(500).json({ message: 'Failed to load community posts.' });
    }
  }
);

router.delete(
  '/admin/social/posts/:id',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!canModerateSocial(req.user)) {
        res.status(403).json({ message: 'Forbidden: Moderation permission required.' });
        return;
      }
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid post ID.' });
        return;
      }
      const post: any = await SocialPost.findById(id);
      if (!post || post.isDeleted) {
        res.status(404).json({ message: 'Post not found.' });
        return;
      }
      post.isDeleted = true;
      post.isHidden = true;
      await post.save();
      if (Array.isArray(post.mediaItems)) {
        await Promise.all(
          post.mediaItems.map((m: any) =>
            deleteStoredCommunityMedia({
              url: m.url,
              publicId: m.publicId,
              resourceType: m.resourceType || (m.type === 'video' ? 'video' : 'image'),
            }).catch(() => false)
          )
        );
      }
      await recordActivity(req.user!, 'SOCIAL_POST_DELETED', 'SocialPost', id, 'Deleted by admin');
      emitCommunityEvent('community:post:deleted', { postId: id });
      res.json({ ok: true, postId: id });
    } catch (err) {
      console.error('[SocialModeration] DELETE /admin/social/posts/:id error:', err);
      res.status(500).json({ message: 'Failed to delete post.' });
    }
  }
);

// Admin Huddles Feed (All huddles sorted latest on top)
router.get(
  '/admin/social/huddles',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!canModerateSocial(req.user)) {
        res.status(403).json({ message: 'Forbidden: Moderation permission required.' });
        return;
      }

      const rawHuddles: any[] = await Huddle.find({
        isDeleted: { $ne: true },
        cleanupStatus: { $ne: 'deleted' },
      })
        .sort({ createdAt: -1 })
        .limit(150)
        .lean();

      const authorIds = Array.from(
        new Set(rawHuddles.map((h) => String(h.authorUserId)).filter((id) => mongoose.Types.ObjectId.isValid(id)))
      );
      const authors: any[] = authorIds.length
        ? await User.find({ _id: { $in: authorIds } })
            .select('name username avatarUrl')
            .lean()
        : [];
      const authorMap = new Map<string, any>(authors.map((a) => [String(a._id), a]));

      res.json({
        huddles: rawHuddles.map((h) => {
          const author = authorMap.get(String(h.authorUserId));
          return {
            id: String(h._id),
            authorUserId: String(h.authorUserId),
            author: author
              ? {
                  id: String(author._id),
                  name: author.name,
                  username: author.username || '',
                  avatarUrl: author.avatarUrl || '',
                }
              : null,
            mediaType: h.mediaType,
            mediaUrl: h.mediaUrl || '',
            thumbnailUrl: h.thumbnailUrl || '',
            caption: h.caption || '',
            textCard: h.textCard || null,
            sportType: h.sportType || '',
            privacy: h.privacy || 'public',
            viewsCount: Number(h.viewsCount || 0),
            isHidden: Boolean(h.isHidden),
            expiresAt: h.expiresAt,
            createdAt: h.createdAt,
          };
        }),
      });
    } catch (err) {
      console.error('[SocialModeration] GET /admin/social/huddles error:', err);
      res.status(500).json({ message: 'Failed to load community huddles.' });
    }
  }
);

router.delete(
  '/admin/social/huddles/:id',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!canModerateSocial(req.user)) {
        res.status(403).json({ message: 'Forbidden: Moderation permission required.' });
        return;
      }
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid huddle ID.' });
        return;
      }
      const huddle: any = await Huddle.findById(id).lean();
      if (!huddle || huddle.isDeleted) {
        res.status(404).json({ message: 'Huddle not found.' });
        return;
      }
      await deleteHuddleWithMedia(id);
      await recordActivity(req.user!, 'SOCIAL_HUDDLE_DELETED', 'Huddle', id, 'Deleted by admin');
      emitCommunityEvent('community:huddle:deleted', { huddleId: id });
      res.json({ ok: true, huddleId: id });
    } catch (err) {
      console.error('[SocialModeration] DELETE /admin/social/huddles/:id error:', err);
      res.status(500).json({ message: 'Failed to delete huddle.' });
    }
  }
);

router.post(
  '/admin/social/posts/:id/review',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!canModerateSocial(req.user)) {
        res.status(403).json({ message: 'Forbidden: Moderation permission required.' });
        return;
      }

      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid post ID.' });
        return;
      }

      const post: any = await SocialPost.findById(id);
      if (!post || post.isDeleted) {
        res.status(404).json({ message: 'Post not found.' });
        return;
      }

      const action = String(req.body.action || '').toUpperCase();
      if (action !== 'APPROVE' && action !== 'REJECT') {
        res.status(400).json({ message: 'Action must be APPROVE or REJECT.' });
        return;
      }

      const reason = sanitizeText(req.body.rejectionReason, 300);
      const nextStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';

      post.approvalStatus = nextStatus;
      post.reviewedBy = req.user!._id;
      post.reviewedAt = new Date();
      post.rejectionReason = action === 'REJECT' ? reason : '';
      await post.save();

      const plain = post.toObject ? post.toObject() : post;
      const [hydrated] = await hydratePosts([plain], '');
      const authorId = String(post.authorUserId);
      const postId = String(post._id);

      await recordActivity(
        req.user!,
        `SOCIAL_POST_${nextStatus}`,
        'SocialPost',
        postId,
        reason || `Post ${nextStatus.toLowerCase()}`
      );

      if (nextStatus === 'APPROVED') {
        emitCommunityEvent('community:post:approved', {
          post: hydrated,
          postId,
          authorUserId: authorId,
        });

        // Dispatch mention & follower notifications only after Admin approval
        void (async () => {
          try {
            const authorDoc: any = await User.findById(authorId)
              .select('name username isActive')
              .lean();
            if (!authorDoc || !authorDoc.isActive) return;

            const authorHandle = authorDoc.username ? `@${authorDoc.username}` : authorDoc.name;
            const preview = post.caption
              ? String(post.caption).slice(0, 90)
              : `Shared a new ${String(post.category || 'sports_post')
                  .replace(/_/g, ' ')
                  .toLowerCase()}`;

            const mentionedIds = new Set<string>();
            for (const tid of post.taggedUserIds || []) {
              const mid = String(tid);
              if (!mid || mid === authorId) continue;
              mentionedIds.add(mid);
              await notifyUser({
                userId: mid,
                type: 'USER_MENTION',
                title: `${authorHandle} mentioned you`,
                message: preview,
                entityType: 'SocialPost',
                entityId: postId,
                link: `/updates/${postId}`,
                dedupeKey: `mention-post-${postId}-${mid}`,
                respectPreference: true,
              });
            }

            const followers = await UserFollow.find({
              followingUserId: authorId,
              status: 'ACCEPTED',
            })
              .select('followerUserId')
              .limit(400)
              .lean();

            const CHUNK = 25;
            for (let i = 0; i < followers.length; i += CHUNK) {
              const batch = followers.slice(i, i + CHUNK);
              await Promise.all(
                batch.map((f: any) => {
                  const fid = String(f.followerUserId);
                  if (fid === authorId || mentionedIds.has(fid)) return Promise.resolve();
                  return notifyUser({
                    userId: fid,
                    type: 'FOLLOWED_USER_POST',
                    title: `${authorDoc.name} posted an update`,
                    message: preview,
                    entityType: 'SocialPost',
                    entityId: postId,
                    link: `/updates/${postId}`,
                    dedupeKey: `follower-post-${postId}-${fid}`,
                    respectPreference: true,
                  });
                })
              );
            }
          } catch (err) {
            console.warn('[SocialModeration] Post approval notification dispatch warning:', err);
          }
        })();
      } else {
        emitCommunityEvent('community:post:rejected', {
          postId,
          authorUserId: authorId,
          rejectionReason: reason,
        });
      }

      res.json({ ok: true, post: hydrated, approvalStatus: nextStatus });
    } catch (err) {
      console.error('[SocialModeration] POST /admin/social/posts/:id/review error:', err);
      res.status(500).json({ message: 'Failed to review post.' });
    }
  }
);

export default router;

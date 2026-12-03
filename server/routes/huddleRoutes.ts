import mongoose from 'mongoose';
import { Router } from 'express';
import type { Response } from 'express';
import {
  authenticate,
  optionalAuthenticate,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { Huddle, HuddleView, type HuddlePrivacy } from '../models/Huddle.ts';
import { UserFollow } from '../models/UserFollow.ts';
import { User } from '../models/User.ts';
import { Team } from '../models/Team.ts';
import { TeamMembership } from '../models/TeamSocial.ts';
import { deleteHuddleWithMedia } from '../services/huddleCleanupWorker.ts';
import { emitCommunityEvent } from '../socket/index.ts';
import { sanitizeImageUrl, sanitizeText } from '../utils/sanitize.ts';
import { MAX_SHORT_VIDEO_TOLERANCE_SECONDS } from '../utils/videoDuration.ts';

const router = Router();
const HUDDLE_TTL_MS = 24 * 60 * 60 * 1000;

function setNoStoreHeaders(res: Response) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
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
    let viewerTeamIds = new Set<string>();

    if (viewerId) {
      const [follows, viewerDoc, reverseBlocks, createdTeams] = await Promise.all([
        UserFollow.find({ followerUserId: viewerId, status: 'ACCEPTED' })
          .select('followingUserId')
          .lean(),
        User.findById(viewerId).select('blockedUserIds mutedUserIds followedTeamIds').lean(),
        User.find({ blockedUserIds: viewerId }).select('_id').lean(),
        Team.find({ createdBy: viewerId }).select('_id').lean(),
      ]);
      followingSet = new Set(follows.map((f: any) => String(f.followingUserId)));
      for (const b of viewerDoc?.blockedUserIds || []) blockedSet.add(String(b));
      for (const m of viewerDoc?.mutedUserIds || []) blockedSet.add(String(m));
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
      .select('name username avatarUrl isPrivateProfile suspendedUntil')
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
    const myViews =
      viewerId && visibleIds.length
        ? await HuddleView.find({ huddleId: { $in: visibleIds }, viewerUserId: viewerId })
            .select('huddleId')
            .lean()
        : [];
    const viewedSet = new Set(myViews.map((v: any) => String(v.huddleId)));

    const groupMap = new Map<
      string,
      {
        author: { id: string; name: string; username: string; avatarUrl: string };
        isOwn: boolean;
        isFollowedByMe: boolean;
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
          hasUnseen: false,
          latestAt: new Date(h.createdAt).toISOString(),
          items: [],
        };
        groupMap.set(aid, group);
      }

      if (!viewedByMe) group.hasUnseen = true;
      const itemIso = new Date(h.createdAt).toISOString();
      if (itemIso > group.latestAt) group.latestAt = itemIso;

      group.items.push({
        id: hid,
        authorUserId: aid,
        mediaType: h.mediaType,
        mediaUrl: h.mediaUrl || '',
        thumbnailUrl: h.thumbnailUrl || '',
        durationSeconds: h.durationSeconds ?? null,
        caption: h.caption || '',
        textCard: h.textCard || null,
        sportType: h.sportType || '',
        privacy: h.privacy || 'public',
        teamId: h.teamId ? String(h.teamId) : null,
        linkedTournamentId: h.linkedTournamentId ? String(h.linkedTournamentId) : null,
        linkedAcademyId: h.linkedAcademyId ? String(h.linkedAcademyId) : null,
        viewsCount: Number(h.viewsCount || 0),
        viewedByMe,
        createdAt: h.createdAt,
        expiresAt: h.expiresAt,
      });
    }

    const groups = Array.from(groupMap.values()).sort((a, b) => {
      if (a.isOwn !== b.isOwn) return a.isOwn ? -1 : 1;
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

// Publish a 24h Huddle
router.post('/community/huddles', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const mediaType = ['image', 'video', 'text'].includes(req.body.mediaType)
      ? (req.body.mediaType as 'image' | 'video' | 'text')
      : 'image';
    const caption = sanitizeText(req.body.caption, 400);
    const sportType = sanitizeText(req.body.sportType, 50);
    const privacy: HuddlePrivacy = ['public', 'followers', 'team_only'].includes(req.body.privacy)
      ? (req.body.privacy as HuddlePrivacy)
      : 'public';
    const teamId =
      req.body.teamId && mongoose.Types.ObjectId.isValid(String(req.body.teamId))
        ? String(req.body.teamId)
        : null;

    let mediaUrl = '';
    let mediaPublicId = '';
    let mediaResourceType: 'image' | 'video' | '' = '';
    let thumbnailUrl = '';
    let durationSeconds: number | null = null;
    let textCard: { text: string; bgStyle: string } | undefined;

    if (mediaType === 'text') {
      const cardText = sanitizeText(req.body.textCard?.text || caption, 260);
      if (!cardText) {
        res.status(400).json({ message: 'Please enter text for your Huddle card.' });
        return;
      }
      textCard = {
        text: cardText,
        bgStyle: sanitizeText(req.body.textCard?.bgStyle || 'ember', 40) || 'ember',
      };
    } else {
      mediaUrl = sanitizeImageUrl(req.body.mediaUrl);
      if (!mediaUrl) {
        res.status(400).json({ message: 'Media URL is required for image/video Huddles.' });
        return;
      }
      mediaPublicId = sanitizeText(req.body.mediaPublicId, 200);
      mediaResourceType = mediaType === 'video' ? 'video' : 'image';
      thumbnailUrl = req.body.thumbnailUrl ? sanitizeImageUrl(req.body.thumbnailUrl) : '';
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
      mediaType,
      mediaUrl,
      mediaPublicId,
      mediaResourceType,
      thumbnailUrl,
      durationSeconds,
      caption,
      textCard,
      sportType,
      privacy,
      teamId: privacy === 'team_only' ? teamId : null,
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
      expiresAt,
      cleanupStatus: 'active',
    });

    emitCommunityEvent('community:huddle:new', {
      huddleId: String(created._id),
      authorUserId: String(user._id),
      privacy: created.privacy,
      isPrivateAuthor: Boolean(user.isPrivateProfile),
    });

    res.status(201).json({
      huddle: {
        id: String(created._id),
        authorUserId: String(user._id),
        mediaType: created.mediaType,
        mediaUrl: created.mediaUrl,
        thumbnailUrl: created.thumbnailUrl,
        durationSeconds: created.durationSeconds,
        caption: created.caption,
        textCard: created.textCard || null,
        sportType: created.sportType,
        privacy: created.privacy,
        viewsCount: 0,
        createdAt: created.createdAt,
        expiresAt: created.expiresAt,
      },
    });
  } catch (err) {
    console.error('[Huddles] Create error:', err);
    res.status(500).json({ message: 'Failed to publish Huddle.' });
  }
});

// Record view on an active (< 24h) Huddle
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
      huddle.cleanupStatus !== 'active' ||
      new Date(huddle.expiresAt).getTime() <= Date.now()
    ) {
      res.status(404).json({ message: 'Huddle has expired or is unavailable.' });
      return;
    }

    if (String(huddle.authorUserId) !== viewerId) {
      const existing = await HuddleView.findOne({ huddleId, viewerUserId: viewerId }).lean();
      if (!existing) {
        await HuddleView.create({ huddleId, viewerUserId: viewerId, viewedAt: new Date() });
        const viewsCount = await HuddleView.countDocuments({ huddleId });
        huddle.viewsCount = viewsCount;
        await huddle.save();
        emitCommunityEvent('community:huddle:viewed', {
          huddleId,
          authorUserId: String(huddle.authorUserId),
          viewerUserId: viewerId,
          viewsCount,
        });
      }
    }

    res.json({ ok: true, viewsCount: Number(huddle.viewsCount || 0) });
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
    res.json({ ok: true, mediaDeleted: result.mediaDeleted });
  } catch (err) {
    console.error('[Huddles] Delete error:', err);
    res.status(500).json({ message: 'Failed to delete Huddle.' });
  }
});

export default router;

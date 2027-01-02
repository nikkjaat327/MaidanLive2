import mongoose from 'mongoose';
import { Router } from 'express';
import type { Response } from 'express';
import {
  authenticate,
  optionalAuthenticate,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { Huddle } from '../models/Huddle.ts';
import {
  HuddleStickerVote,
  HuddleQuestionReply,
  TeamHuddleSession,
  TeamHuddleContribution,
  MatchMemory,
  SportsChallenge,
  ChallengeResponse,
  HuddleReaction,
  StoryHighlight,
} from '../models/HuddleEcosystem.ts';
import { User } from '../models/User.ts';
import { UserFollow } from '../models/UserFollow.ts';
import { PlayerProfile, PlayerSportProfile } from '../models/PlayerProfile.ts';
import { Team } from '../models/Team.ts';
import { TeamMembership } from '../models/TeamSocial.ts';
import { Academy, AcademyMembership } from '../models/Academy.ts';
import { Tournament } from '../models/Tournament.ts';
import { LiveStream } from '../models/LiveStream.ts';
import { MatchHighlight } from '../models/MatchHighlight.ts';
import { Reel } from '../models/Reel.ts';
import { SocialPost } from '../models/SocialPost.ts';
import {
  buildAuthoritativeLiveScoreSnapshot,
  computeVerifiedPlayerStats,
  detectVerifiedAchievements,
} from '../services/huddleEcosystemService.ts';
import { emitCommunityEvent } from '../socket/index.ts';
import { notifyUser } from '../utils/notifications.ts';
import { sanitizeImageUrl, sanitizeText } from '../utils/sanitize.ts';
import { deriveServerVideoThumbnailUrl } from '../services/communityMediaStorage.ts';

const router = Router();

function escapeRx(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function setNoStore(res: Response) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
}

async function isTeamLeaderOrCreator(teamId: string, userId: string): Promise<boolean> {
  if (!mongoose.Types.ObjectId.isValid(teamId) || !mongoose.Types.ObjectId.isValid(userId)) return false;
  const [team, mem] = await Promise.all([
    Team.findOne({ _id: teamId, createdBy: userId }).select('_id').lean(),
    TeamMembership.findOne({
      teamId,
      userId,
      status: 'APPROVED',
      roleInTeam: { $in: ['CAPTAIN', 'VICE_CAPTAIN', 'MANAGER', 'COACH'] },
    })
      .select('_id')
      .lean(),
  ]);
  return Boolean(team || mem);
}

// 1. UNIVERSAL SMART MENTION SEARCH (Users/Players, Teams, Academies, Tournaments)
router.get('/community/huddles/mention-search', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const qRaw = String(req.query.q || '').trim().slice(0, 80);
    const filterType = String(req.query.type || 'all').toLowerCase();
    const rx = qRaw ? new RegExp(escapeRx(qRaw), 'i') : null;
    const meId = String(req.user!._id);
    const limitPer = filterType === 'all' ? 8 : 20;

    const results: Array<{
      key: string;
      entityType: 'user' | 'player' | 'team' | 'academy' | 'tournament';
      entityId: string;
      name: string;
      username?: string;
      subtitle: string;
      sportType: string;
      avatarUrl: string;
      isVerified: boolean;
    }> = [];

    if (filterType === 'all' || filterType === 'players' || filterType === 'users') {
      const userQuery: any = { isActive: true, _id: { $ne: req.user!._id } };
      if (rx) {
        userQuery.$or = [{ name: rx }, { username: rx }];
      }
      const [users, profiles]: [any[], any[]] = await Promise.all([
        User.find(userQuery)
          .select('name username avatarUrl city')
          .limit(limitPer)
          .lean(),
        PlayerProfile.find({
          approvalStatus: 'APPROVED',
          ...(rx ? { fullName: rx } : {}),
        })
          .select('userId fullName profilePhotoUrl city approvalStatus')
          .limit(limitPer)
          .lean(),
      ]);

      const profileByUserId = new Map<string, any>();
      const profileIds = profiles.map((p) => p._id);
      const sportRows: any[] = profileIds.length
        ? await PlayerSportProfile.find({ playerProfileId: { $in: profileIds } })
            .select('playerProfileId sportName')
            .lean()
        : [];
      const sportByProfileId = new Map<string, string>();
      for (const s of sportRows) {
        const pid = String(s.playerProfileId);
        if (!sportByProfileId.has(pid) && s.sportName) {
          sportByProfileId.set(pid, String(s.sportName));
        }
      }

      const seenUserIds = new Set<string>();
      for (const p of profiles) {
        const uid = p.userId ? String(p.userId) : '';
        if (uid === meId) continue;
        if (uid) {
          profileByUserId.set(uid, p);
          seenUserIds.add(uid);
        }
        const sport = sportByProfileId.get(String(p._id)) || 'Sports';
        results.push({
          key: uid ? `user:${uid}` : `player:${String(p._id)}`,
          entityType: 'player',
          entityId: uid || String(p._id),
          name: String(p.fullName || 'Verified Player'),
          subtitle: `Player · ${sport}`,
          sportType: sport,
          avatarUrl: p.profilePhotoUrl ? sanitizeImageUrl(p.profilePhotoUrl) : '',
          isVerified: true,
        });
      }

      for (const u of users) {
        const uid = String(u._id);
        if (seenUserIds.has(uid)) continue;
        results.push({
          key: `user:${uid}`,
          entityType: 'user',
          entityId: uid,
          name: String(u.name || u.username || 'Athlete'),
          username: String(u.username || ''),
          subtitle: u.username ? `@${u.username}` : u.city ? `Athlete · ${u.city}` : 'Athlete',
          sportType: '',
          avatarUrl: u.avatarUrl ? sanitizeImageUrl(u.avatarUrl) : '',
          isVerified: false,
        });
      }
    }

    if (filterType === 'all' || filterType === 'teams') {
      const teamQuery: any = { status: { $ne: 'DELETED' } };
      if (rx) teamQuery.$or = [{ name: rx }, { shortName: rx }, { city: rx }];
      const teams: any[] = await Team.find(teamQuery)
        .select('name logoUrl sportType city')
        .sort({ followersCount: -1, createdAt: -1 })
        .limit(limitPer)
        .lean();
      for (const t of teams) {
        results.push({
          key: `team:${String(t._id)}`,
          entityType: 'team',
          entityId: String(t._id),
          name: String(t.name),
          subtitle: `Team${t.sportType ? ` · ${t.sportType}` : ''}`,
          sportType: String(t.sportType || ''),
          avatarUrl: t.logoUrl ? sanitizeImageUrl(t.logoUrl) : '',
          isVerified: false,
        });
      }
    }

    if (filterType === 'all' || filterType === 'academies') {
      const acQuery: any = { approvalStatus: 'APPROVED' };
      if (rx) acQuery.$or = [{ name: rx }, { city: rx }, { state: rx }];
      const academies: any[] = await Academy.find(acQuery)
        .select('name logoUrl city')
        .sort({ viewsCount: -1, createdAt: -1 })
        .limit(limitPer)
        .lean();
      for (const a of academies) {
        results.push({
          key: `academy:${String(a._id)}`,
          entityType: 'academy',
          entityId: String(a._id),
          name: String(a.name),
          subtitle: `Academy${a.city ? ` · ${a.city}` : ' · Multi-Sport'}`,
          sportType: 'Multi-Sport',
          avatarUrl: a.logoUrl ? sanitizeImageUrl(a.logoUrl) : '',
          isVerified: true,
        });
      }
    }

    if (filterType === 'all' || filterType === 'tournaments') {
      const trQuery: any = { isPublished: true, approvalStatus: 'APPROVED' };
      if (rx) trQuery.$or = [{ name: rx }, { location: rx }, { sportType: rx }];
      const tournaments: any[] = await Tournament.find(trQuery)
        .select('name logoUrl sportType status')
        .sort({ createdAt: -1 })
        .limit(limitPer)
        .lean();
      for (const t of tournaments) {
        results.push({
          key: `tournament:${String(t._id)}`,
          entityType: 'tournament',
          entityId: String(t._id),
          name: String(t.name),
          subtitle: `Tournament${t.sportType ? ` · ${t.sportType}` : ''}`,
          sportType: String(t.sportType || ''),
          avatarUrl: t.logoUrl ? sanitizeImageUrl(t.logoUrl) : '',
          isVerified: true,
        });
      }
    }

    res.json({ results: results.slice(0, 40) });
  } catch (err) {
    console.error('[HuddleEcosystem] mention-search error:', err);
    res.status(500).json({ message: 'Failed to search mentions.' });
  }
});

// 2. LIVE SCORE PICKER & AUTHORITATIVE SNAPSHOT
router.get('/community/huddles/matches', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const qRaw = String(req.query.q || '').trim().slice(0, 80);
    const statusFilter = String(req.query.status || 'all').toLowerCase();
    const query: any = { broadcastPublished: true };
    if (statusFilter === 'live') query.status = 'LIVE';
    else if (statusFilter === 'completed' || statusFilter === 'ended') query.status = 'ENDED';
    else if (statusFilter === 'upcoming') query.status = 'UPCOMING';
    if (qRaw) {
      const rx = new RegExp(escapeRx(qRaw), 'i');
      query.$or = [
        { matchTitle: rx },
        { tournamentName: rx },
        { teamAName: rx },
        { teamBName: rx },
        { location: rx },
      ];
    }

    const streams: any[] = await LiveStream.find(query)
      .sort({ status: 1, startedAt: -1, createdAt: -1 })
      .limit(30)
      .lean();

    // Put LIVE matches first
    streams.sort((a, b) => {
      const rank = (s: string) => (s === 'LIVE' ? 0 : s === 'UPCOMING' ? 1 : 2);
      const d = rank(a.status) - rank(b.status);
      if (d !== 0) return d;
      return new Date(b.startedAt || b.createdAt).getTime() - new Date(a.startedAt || a.createdAt).getTime();
    });

    const snapshots = await Promise.all(
      streams.map((s) => buildAuthoritativeLiveScoreSnapshot(String(s._id)))
    );

    res.json({ matches: snapshots.filter(Boolean) });
  } catch (err) {
    console.error('[HuddleEcosystem] matches error:', err);
    res.status(500).json({ message: 'Failed to load matches.' });
  }
});

router.get('/community/huddles/live-score/:matchId', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const snapshot = await buildAuthoritativeLiveScoreSnapshot(String(req.params.matchId || '').trim());
    if (!snapshot) {
      res.status(404).json({ message: 'Match not found.' });
      return;
    }
    res.json({ snapshot });
  } catch (err) {
    console.error('[HuddleEcosystem] live-score error:', err);
    res.status(500).json({ message: 'Failed to load live score.' });
  }
});

// 3. VERIFIED PLAYER STATS
router.get('/community/huddles/player-stats/me', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const sport = req.query.sport ? String(req.query.sport).trim() : undefined;
    const stats = await computeVerifiedPlayerStats(String(req.user!._id), sport);
    if (!stats) {
      res.json({ stats: null, message: 'Register and verify your Player Profile to use Verified Player Stats.' });
      return;
    }
    res.json({ stats });
  } catch (err) {
    console.error('[HuddleEcosystem] player-stats/me error:', err);
    res.status(500).json({ message: 'Failed to load player stats.' });
  }
});

// 4. SPORTS MOMENTS (Auto Achievement Suggestions — NEVER auto-published)
router.get('/community/huddles/achievements/suggestions', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const suggestions = await detectVerifiedAchievements(String(req.user!._id));
    res.json({ suggestions });
  } catch (err) {
    console.error('[HuddleEcosystem] achievements/suggestions error:', err);
    res.status(500).json({ message: 'Failed to load achievement suggestions.' });
  }
});

async function checkHuddleAccess(
  huddle: any,
  viewerId: string
): Promise<'ok' | 'not_found' | 'forbidden'> {
  if (!huddle || huddle.isDeleted || huddle.isHidden) return 'not_found';
  const aid = String(huddle.authorUserId);
  const author: any = await User.findById(aid)
    .select('isActive isPrivateProfile blockedUserIds suspendedUntil storySettings')
    .lean();
  if (!author || !author.isActive) return 'not_found';
  if (
    author.suspendedUntil &&
    new Date(author.suspendedUntil).getTime() > Date.now() &&
    viewerId !== aid
  ) {
    return 'not_found';
  }
  if (viewerId === aid) return 'ok';
  if (viewerId) {
    const viewerDoc: any = await User.findById(viewerId).select('blockedUserIds').lean();
    const blocked =
      (author.blockedUserIds || []).some((id: any) => String(id) === viewerId) ||
      (viewerDoc?.blockedUserIds || []).some((id: any) => String(id) === aid);
    if (blocked) return 'forbidden';
    const hiddenFrom = Array.isArray(huddle.hiddenFromUserIds) ? huddle.hiddenFromUserIds : [];
    const authorHideList = Array.isArray(author.storySettings?.hideStoryFromUserIds)
      ? author.storySettings.hideStoryFromUserIds
      : [];
    if (
      hiddenFrom.some((id: any) => String(id) === viewerId) ||
      authorHideList.some((id: any) => String(id) === viewerId)
    ) {
      return 'forbidden';
    }
  }
  if (huddle.privacy === 'close_friends') {
    if (!viewerId) return 'forbidden';
    const allowed = Array.isArray(huddle.allowedUserIds) ? huddle.allowedUserIds : [];
    const closeFriends = Array.isArray(author.storySettings?.closeFriendsIds)
      ? author.storySettings.closeFriendsIds
      : [];
    const ok =
      allowed.some((id: any) => String(id) === viewerId) ||
      closeFriends.some((id: any) => String(id) === viewerId);
    if (!ok) return 'forbidden';
  } else if (huddle.privacy === 'custom') {
    if (!viewerId) return 'forbidden';
    const allowed = Array.isArray(huddle.allowedUserIds) ? huddle.allowedUserIds : [];
    const customList = Array.isArray(author.storySettings?.customAllowedUserIds)
      ? author.storySettings.customAllowedUserIds
      : [];
    const ok =
      allowed.some((id: any) => String(id) === viewerId) ||
      customList.some((id: any) => String(id) === viewerId);
    if (!ok) return 'forbidden';
  } else if (huddle.privacy === 'followers' || author.isPrivateProfile) {
    const follows = viewerId
      ? await UserFollow.findOne({
          followerUserId: viewerId,
          followingUserId: aid,
          status: 'ACCEPTED',
        })
          .select('_id')
          .lean()
      : null;
    if (!follows) return 'forbidden';
  } else if (huddle.privacy === 'team_only') {
    const [teamOwn, mem] =
      viewerId && huddle.teamId
        ? await Promise.all([
            Team.findOne({ _id: huddle.teamId, createdBy: viewerId }).select('_id').lean(),
            TeamMembership.findOne({ teamId: huddle.teamId, userId: viewerId, status: 'APPROVED' })
              .select('_id')
              .lean(),
          ])
        : [null, null];
    if (!teamOwn && !mem) return 'forbidden';
  }
  return 'ok';
}

// 5. INTERACTIVE STICKER VOTING (Polls & Match Predictions) & QUESTION REPLIES
router.get('/community/huddles/:id/sticker-votes', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const huddleId = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(huddleId)) {
      res.status(404).json({ message: 'Huddle not found.' });
      return;
    }
    const viewerId = req.user ? String(req.user._id) : '';
    const huddle: any = await Huddle.findById(huddleId).lean();
    if (!huddle || huddle.isDeleted || huddle.isHidden || new Date(huddle.expiresAt).getTime() <= Date.now()) {
      res.status(404).json({ message: 'Huddle not found.' });
      return;
    }
    const access = await checkHuddleAccess(huddle, viewerId);
    if (access === 'not_found') {
      res.status(404).json({ message: 'Huddle not found.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This Huddle is private.' });
      return;
    }
    const votes: any[] = await HuddleStickerVote.find({ huddleId }).lean();
    const tallies: Record<string, { countA: number; countB: number; total: number; myChoice: 'A' | 'B' | null }> = {};
    for (const v of votes) {
      const sid = String(v.stickerId);
      if (!tallies[sid]) tallies[sid] = { countA: 0, countB: 0, total: 0, myChoice: null };
      if (v.choice === 'A') tallies[sid].countA += 1;
      else if (v.choice === 'B') tallies[sid].countB += 1;
      tallies[sid].total += 1;
      if (viewerId && String(v.userId) === viewerId) {
        tallies[sid].myChoice = v.choice;
      }
    }
    res.json({ tallies });
  } catch (err) {
    console.error('[HuddleEcosystem] sticker-votes GET error:', err);
    res.status(500).json({ message: 'Failed to load votes.' });
  }
});

router.post('/community/huddles/:id/stickers/:stickerId/vote', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const huddleId = String(req.params.id || '').trim();
    const stickerId = String(req.params.stickerId || '').trim().slice(0, 80);
    const rawChoice = String(req.body.choice || req.body.optionId || '').trim().toUpperCase();
    const choice = rawChoice === 'A' ? 'A' : rawChoice === 'B' ? 'B' : '';
    if (!mongoose.Types.ObjectId.isValid(huddleId) || !stickerId || !choice) {
      res.status(400).json({ message: 'Invalid vote request.' });
      return;
    }

    const huddle: any = await Huddle.findById(huddleId).lean();
    if (!huddle || huddle.isDeleted || new Date(huddle.expiresAt).getTime() <= Date.now()) {
      res.status(404).json({ message: 'Huddle not found or expired.' });
      return;
    }
    const access = await checkHuddleAccess(huddle, String(req.user!._id));
    if (access === 'not_found') {
      res.status(404).json({ message: 'Huddle not found or expired.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This Huddle is private.' });
      return;
    }

    const userId = new mongoose.Types.ObjectId(String(req.user!._id));
    await HuddleStickerVote.findOneAndUpdate(
      { huddleId: new mongoose.Types.ObjectId(huddleId), stickerId, userId },
      { $set: { choice } },
      { upsert: true, new: true }
    );

    const allVotes: any[] = await HuddleStickerVote.find({ huddleId, stickerId }).lean();
    let countA = 0;
    let countB = 0;
    for (const v of allVotes) {
      if (v.choice === 'A') countA += 1;
      else if (v.choice === 'B') countB += 1;
    }
    const result = { countA, countB, total: countA + countB, myChoice: choice as 'A' | 'B' };
    emitCommunityEvent('community:huddle:sticker-vote', { huddleId, stickerId, countA, countB, total: result.total });
    res.json({ ok: true, tally: result });
  } catch (err) {
    console.error('[HuddleEcosystem] vote error:', err);
    res.status(500).json({ message: 'Failed to submit vote.' });
  }
});

router.post('/community/huddles/:id/stickers/:stickerId/reply', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const huddleId = String(req.params.id || '').trim();
    const stickerId = String(req.params.stickerId || '').trim().slice(0, 80);
    const text = sanitizeText(req.body.text, 260);
    if (!mongoose.Types.ObjectId.isValid(huddleId) || !stickerId || !text) {
      res.status(400).json({ message: 'Please write a reply.' });
      return;
    }
    const huddle: any = await Huddle.findById(huddleId).lean();
    if (!huddle || huddle.isDeleted || new Date(huddle.expiresAt).getTime() <= Date.now()) {
      res.status(404).json({ message: 'Huddle not found or expired.' });
      return;
    }
    const access = await checkHuddleAccess(huddle, String(req.user!._id));
    if (access === 'not_found') {
      res.status(404).json({ message: 'Huddle not found or expired.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This Huddle is private.' });
      return;
    }
    const reply = await HuddleQuestionReply.create({
      huddleId: huddle._id,
      stickerId,
      authorUserId: huddle.authorUserId,
      senderUserId: req.user!._id,
      text,
    });
    if (String(huddle.authorUserId) !== String(req.user!._id)) {
      await notifyUser({
        userId: String(huddle.authorUserId),
        type: 'COMMENT_REPLY',
        title: 'New reply on your Huddle question',
        message: `${req.user!.name || 'Someone'}: "${text.slice(0, 120)}"`,
        entityType: 'huddle',
        entityId: huddleId,
        link: `/updates`,
        dedupeKey: `huddle-q-reply:${String(reply._id)}`,
      });
    }
    res.status(201).json({ ok: true, replyId: String(reply._id) });
  } catch (err) {
    console.error('[HuddleEcosystem] question reply error:', err);
    res.status(500).json({ message: 'Failed to send reply.' });
  }
});

// 6. HUDDLE REPLAY (Multi-clip chronological sequence)
router.get('/community/huddles/replay/clips', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const uid = req.user!._id;
    const [reels, posts, activeHuddles] = await Promise.all([
      Reel.find({ authorUserId: uid, isDeleted: { $ne: true } })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
      SocialPost.find({ authorUserId: uid, isDeleted: { $ne: true }, 'mediaItems.0': { $exists: true } })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
      Huddle.find({ authorUserId: uid, isDeleted: false, cleanupStatus: 'active', expiresAt: { $gt: new Date() } })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
    ]);

    const clips: Array<{
      id: string;
      source: 'skill' | 'post' | 'huddle';
      mediaType: 'image' | 'video';
      mediaUrl: string;
      thumbnailUrl: string;
      durationSeconds?: number | null;
      caption: string;
      createdAt: string;
    }> = [];

    for (const r of reels as any[]) {
      const url = r.playbackUrl || r.rawUrl;
      if (!url) continue;
      clips.push({
        id: `skill:${String(r._id)}`,
        source: 'skill',
        mediaType: 'video',
        mediaUrl: url,
        thumbnailUrl: r.thumbnailUrl || deriveServerVideoThumbnailUrl(url),
        durationSeconds: r.durationSeconds ?? null,
        caption: String(r.caption || 'Skill clip'),
        createdAt: new Date(r.createdAt).toISOString(),
      });
    }
    for (const p of posts as any[]) {
      const first = p.mediaItems?.[0];
      if (!first?.url) continue;
      clips.push({
        id: `post:${String(p._id)}`,
        source: 'post',
        mediaType: first.type === 'video' ? 'video' : 'image',
        mediaUrl: first.url,
        thumbnailUrl: first.thumbnailUrl || (first.type === 'video' ? deriveServerVideoThumbnailUrl(first.url) : first.url),
        durationSeconds: first.durationSeconds ?? null,
        caption: String(p.caption || 'Community moment'),
        createdAt: new Date(p.createdAt).toISOString(),
      });
    }
    for (const h of activeHuddles as any[]) {
      if (!h.mediaUrl || h.mediaType === 'text') continue;
      clips.push({
        id: `huddle:${String(h._id)}`,
        source: 'huddle',
        mediaType: h.mediaType,
        mediaUrl: h.mediaUrl,
        thumbnailUrl: h.thumbnailUrl || (h.mediaType === 'video' ? deriveServerVideoThumbnailUrl(h.mediaUrl) : h.mediaUrl),
        durationSeconds: h.durationSeconds ?? null,
        caption: String(h.caption || 'Huddle clip'),
        createdAt: new Date(h.createdAt).toISOString(),
      });
    }

    clips.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ clips: clips.slice(0, 30) });
  } catch (err) {
    console.error('[HuddleEcosystem] replay clips error:', err);
    res.status(500).json({ message: 'Failed to load clips.' });
  }
});

router.post('/community/huddles/replay', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rawItems: any[] = Array.isArray(req.body.items) ? req.body.items.slice(0, 10) : [];
    const validItems = rawItems
      .map((it) => ({
        mediaType: it.mediaType === 'video' ? 'video' : 'image',
        mediaUrl: sanitizeImageUrl(it.mediaUrl),
        thumbnailUrl: it.thumbnailUrl ? sanitizeImageUrl(it.thumbnailUrl) : '',
        caption: sanitizeText(it.caption || '', 260),
        durationSeconds:
          typeof it.durationSeconds === 'number' && Number.isFinite(it.durationSeconds)
            ? Math.min(15, Math.max(1, it.durationSeconds))
            : null,
      }))
      .filter((it) => Boolean(it.mediaUrl));

    if (validItems.length < 2) {
      res.status(400).json({ message: 'Select at least 2 clips or photos to publish a Huddle Replay.' });
      return;
    }

    const replayGroupId = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const privacy = ['public', 'followers', 'team_only'].includes(req.body.privacy)
      ? req.body.privacy
      : 'public';
    const sportType = sanitizeText(req.body.sportType || '', 50);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const createdIds: string[] = [];

    for (let i = 0; i < validItems.length; i++) {
      const it = validItems[i];
      const doc: any = await Huddle.create({
        authorUserId: req.user!._id,
        mediaType: it.mediaType as 'image' | 'video' | 'text',
        mediaUrl: it.mediaUrl,
        mediaPublicId: '', // Do not delete source library asset on expiry
        mediaResourceType: (it.mediaType === 'video' ? 'video' : it.mediaType === 'image' ? 'image' : '') as '' | 'image' | 'video',
        thumbnailUrl: it.thumbnailUrl || (it.mediaType === 'video' ? deriveServerVideoThumbnailUrl(it.mediaUrl) : ''),
        durationSeconds: it.durationSeconds,
        caption: it.caption,
        sportType,
        privacy,
        replayGroupId,
        replayOrder: i + 1,
        replayTotal: validItems.length,
        expiresAt,
        cleanupStatus: 'active',
      });
      createdIds.push(String(doc._id));
    }

    emitCommunityEvent('community:huddle:new', {
      huddleId: createdIds[0],
      authorUserId: String(req.user!._id),
      privacy,
      replayGroupId,
    });
    res.status(201).json({ ok: true, replayGroupId, huddleIds: createdIds });
  } catch (err) {
    console.error('[HuddleEcosystem] replay create error:', err);
    res.status(500).json({ message: 'Failed to publish Huddle Replay.' });
  }
});

// 7. TEAM HUDDLES (Collaborative Team Stories)
router.get('/community/huddles/team', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const uid = String(req.user!._id);
    const [ownedTeams, memberships] = await Promise.all([
      Team.find({ createdBy: uid, status: { $ne: 'DELETED' } }).select('name logoUrl sportType').lean(),
      TeamMembership.find({ userId: uid, status: 'APPROVED' }).select('teamId roleInTeam').lean(),
    ]);
    const myTeamIds = new Set<string>();
    const leaderTeamIds = new Set<string>();
    for (const t of ownedTeams as any[]) {
      myTeamIds.add(String(t._id));
      leaderTeamIds.add(String(t._id));
    }
    for (const m of memberships as any[]) {
      const tid = String(m.teamId);
      myTeamIds.add(tid);
      if (['CAPTAIN', 'VICE_CAPTAIN', 'MANAGER', 'COACH'].includes(m.roleInTeam)) {
        leaderTeamIds.add(tid);
      }
    }

    const myTeamIdList = Array.from(myTeamIds);
    const teamsMeta = myTeamIdList.length
      ? await Team.find({ _id: { $in: myTeamIdList }, status: { $ne: 'DELETED' } })
          .select('name logoUrl sportType')
          .lean()
      : [];
    const teamMap = new Map((teamsMeta as any[]).map((t) => [String(t._id), t]));

    const sessions: any[] = myTeamIdList.length
      ? await TeamHuddleSession.find({ teamId: { $in: myTeamIdList } })
          .sort({ createdAt: -1 })
          .limit(20)
          .lean()
      : [];
    const sessionIds = sessions.map((s) => s._id);
    const contributions: any[] = sessionIds.length
      ? await TeamHuddleContribution.find({ sessionId: { $in: sessionIds } }).sort({ createdAt: -1 }).lean()
      : [];

    res.json({
      myTeams: (teamsMeta as any[]).map((t) => ({
        id: String(t._id),
        name: t.name,
        logoUrl: t.logoUrl || '',
        sportType: t.sportType || '',
        canManage: leaderTeamIds.has(String(t._id)),
      })),
      sessions: sessions.map((s) => {
        const tid = String(s.teamId);
        const t = teamMap.get(tid);
        const list = contributions
          .filter((c) => String(c.sessionId) === String(s._id))
          .map((c) => ({
            id: String(c._id),
            contributorUserId: String(c.contributorUserId),
            contributorName: c.contributorName,
            contributorUsername: c.contributorUsername,
            contributorAvatarUrl: c.contributorAvatarUrl,
            mediaType: c.mediaType,
            mediaUrl: c.mediaUrl,
            thumbnailUrl: c.thumbnailUrl,
            caption: c.caption,
            status: c.status,
            createdAt: c.createdAt,
          }));
        return {
          id: String(s._id),
          teamId: tid,
          teamName: t?.name || 'Team',
          teamLogo: t?.logoUrl || '',
          title: s.title,
          prompt: s.prompt || '',
          status: s.status,
          canManage: leaderTeamIds.has(tid),
          invitedCount: Array.isArray(s.invitedUserIds) ? s.invitedUserIds.length : 0,
          contributions: list,
          expiresAt: s.expiresAt,
          createdAt: s.createdAt,
        };
      }),
    });
  } catch (err) {
    console.error('[HuddleEcosystem] team list error:', err);
    res.status(500).json({ message: 'Failed to load Team Huddles.' });
  }
});

router.post('/community/huddles/team', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const uid = String(req.user!._id);
    const teamId = String(req.body.teamId || '').trim();
    const title = sanitizeText(req.body.title, 120);
    const prompt = sanitizeText(req.body.prompt || '', 240);
    if (!title || !(await isTeamLeaderOrCreator(teamId, uid))) {
      res.status(403).json({ message: 'Only a team captain or authorized admin can create a Team Huddle.' });
      return;
    }

    const team: any = await Team.findById(teamId).select('name').lean();
    const members: any[] = await TeamMembership.find({ teamId, status: 'APPROVED' })
      .select('userId')
      .lean();
    const invitedIds = Array.from(
      new Set(members.map((m) => String(m.userId)).filter((id) => mongoose.Types.ObjectId.isValid(id)))
    );

    const session: any = await TeamHuddleSession.create({
      teamId: new mongoose.Types.ObjectId(teamId),
      createdByUserId: req.user!._id,
      title,
      prompt,
      invitedUserIds: invitedIds.map((id) => new mongoose.Types.ObjectId(id)),
      status: 'OPEN',
    });

    for (const memberId of invitedIds) {
      if (memberId === uid) continue;
      await notifyUser({
        userId: memberId,
        type: 'TEAM_INVITE',
        title: `${team?.name || 'Team'} Huddle Invite`,
        message: `${req.user!.name || 'Captain'} invited you to add media to "${title}".`,
        entityType: 'team_huddle',
        entityId: String(session._id),
        link: '/updates',
        dedupeKey: `team-huddle-invite:${String(session._id)}:${memberId}`,
      });
    }

    res.status(201).json({ ok: true, sessionId: String(session._id) });
  } catch (err) {
    console.error('[HuddleEcosystem] team create error:', err);
    res.status(500).json({ message: 'Failed to create Team Huddle.' });
  }
});

router.post('/community/huddles/team/:id/contribute', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const uid = String(req.user!._id);
    const sessionId = String(req.params.id || '').trim();
    const session: any = mongoose.Types.ObjectId.isValid(sessionId)
      ? await TeamHuddleSession.findById(sessionId).lean()
      : null;
    if (!session || session.status !== 'OPEN') {
      res.status(404).json({ message: 'Team Huddle session is closed or unavailable.' });
      return;
    }

    const teamId = String(session.teamId);
    const [isMem, isLeader] = await Promise.all([
      TeamMembership.findOne({ teamId, userId: uid, status: 'APPROVED' }).select('_id').lean(),
      isTeamLeaderOrCreator(teamId, uid),
    ]);
    if (!isMem && !isLeader) {
      res.status(403).json({ message: 'Only approved squad members can contribute to this Team Huddle.' });
      return;
    }

    const mediaUrl = sanitizeImageUrl(req.body.mediaUrl);
    const mediaType = req.body.mediaType === 'video' ? 'video' : 'image';
    if (!mediaUrl) {
      res.status(400).json({ message: 'Media URL is required.' });
      return;
    }

    const created: any = await TeamHuddleContribution.create({
      sessionId: session._id,
      teamId: session.teamId,
      contributorUserId: req.user!._id,
      contributorName: sanitizeText(req.user!.name || 'Teammate', 120),
      contributorUsername: sanitizeText((req.user as any).username || '', 60),
      contributorAvatarUrl: (req.user as any).avatarUrl ? sanitizeImageUrl((req.user as any).avatarUrl) : '',
      mediaType,
      mediaUrl,
      thumbnailUrl: req.body.thumbnailUrl ? sanitizeImageUrl(req.body.thumbnailUrl) : '',
      caption: sanitizeText(req.body.caption || '', 240),
      status: isLeader ? 'APPROVED' : 'PENDING',
    });

    res.status(201).json({ ok: true, contributionId: String(created._id), status: created.status });
  } catch (err) {
    console.error('[HuddleEcosystem] team contribute error:', err);
    res.status(500).json({ message: 'Failed to submit contribution.' });
  }
});

router.patch('/community/huddles/team/:id/contributions/:cid', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const uid = String(req.user!._id);
    const sessionId = String(req.params.id || '').trim();
    const cid = String(req.params.cid || '').trim();
    const status = req.body.status === 'APPROVED' ? 'APPROVED' : req.body.status === 'REJECTED' ? 'REJECTED' : '';
    if (!status || !mongoose.Types.ObjectId.isValid(sessionId) || !mongoose.Types.ObjectId.isValid(cid)) {
      res.status(400).json({ message: 'Invalid review request.' });
      return;
    }
    const session: any = await TeamHuddleSession.findById(sessionId).lean();
    if (!session || !(await isTeamLeaderOrCreator(String(session.teamId), uid))) {
      res.status(403).json({ message: 'Only team captain/admin can review contributions.' });
      return;
    }
    await TeamHuddleContribution.findOneAndUpdate(
      { _id: cid, sessionId },
      { $set: { status, reviewedByUserId: req.user!._id, reviewedAt: new Date() } }
    );
    res.json({ ok: true, status });
  } catch (err) {
    console.error('[HuddleEcosystem] team review error:', err);
    res.status(500).json({ message: 'Failed to update contribution status.' });
  }
});

router.post('/community/huddles/team/:id/publish', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const uid = String(req.user!._id);
    const sessionId = String(req.params.id || '').trim();
    const session: any = mongoose.Types.ObjectId.isValid(sessionId)
      ? await TeamHuddleSession.findById(sessionId)
      : null;
    if (!session || !(await isTeamLeaderOrCreator(String(session.teamId), uid))) {
      res.status(403).json({ message: 'Only team captain/admin can publish the Team Huddle.' });
      return;
    }

    const approved: any[] = await TeamHuddleContribution.find({ sessionId, status: 'APPROVED' })
      .sort({ createdAt: 1 })
      .lean();
    if (!approved.length) {
      res.status(400).json({ message: 'Approve at least one contribution before publishing.' });
      return;
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const createdIds: string[] = [];
    for (const c of approved) {
      const h: any = await Huddle.create({
        authorUserId: req.user!._id,
        mediaType: c.mediaType,
        mediaUrl: c.mediaUrl,
        mediaResourceType: c.mediaType,
        thumbnailUrl: c.thumbnailUrl || (c.mediaType === 'video' ? deriveServerVideoThumbnailUrl(c.mediaUrl) : ''),
        caption: c.caption || session.title,
        privacy: 'public',
        teamId: session.teamId,
        teamHuddleId: session._id,
        teamHuddleContributor: {
          userId: c.contributorUserId,
          name: c.contributorName,
          username: c.contributorUsername,
          avatarUrl: c.contributorAvatarUrl,
        },
        expiresAt,
        cleanupStatus: 'active',
      });
      createdIds.push(String(h._id));
    }

    session.status = 'PUBLISHED';
    session.publishedHuddleIds = createdIds.map((id) => new mongoose.Types.ObjectId(id));
    await session.save();

    emitCommunityEvent('community:huddle:new', {
      huddleId: createdIds[0],
      authorUserId: uid,
      privacy: 'public',
    });
    res.json({ ok: true, huddleIds: createdIds });
  } catch (err) {
    console.error('[HuddleEcosystem] team publish error:', err);
    res.status(500).json({ message: 'Failed to publish Team Huddle.' });
  }
});

// 8. MATCH MEMORIES
router.get('/community/huddles/memories', optionalAuthenticate, async (_req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const memories: any[] = await MatchMemory.find({ isPublic: true })
      .sort({ createdAt: -1 })
      .limit(24)
      .lean();
    res.json({
      memories: memories.map((m) => ({
        id: String(m._id),
        matchId: m.matchId ? String(m.matchId) : null,
        tournamentId: m.tournamentId ? String(m.tournamentId) : null,
        title: m.title,
        coverUrl: m.coverUrl || '',
        date: m.date,
        venue: m.venue || '',
        sportType: m.sportType || '',
        teamAName: m.teamAName || '',
        teamALogo: m.teamALogo || '',
        teamAScoreLabel: m.teamAScoreLabel || '',
        teamBName: m.teamBName || '',
        teamBLogo: m.teamBLogo || '',
        teamBScoreLabel: m.teamBScoreLabel || '',
        resultSummary: m.resultSummary || '',
        mediaItems: Array.isArray(m.mediaItems) ? m.mediaItems : [],
        achievements: Array.isArray(m.achievements) ? m.achievements : [],
        createdAt: m.createdAt,
      })),
    });
  } catch (err) {
    console.error('[HuddleEcosystem] memories GET error:', err);
    res.status(500).json({ message: 'Failed to load match memories.' });
  }
});

router.post('/community/huddles/memories', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const matchId = String(req.body.matchId || '').trim();
    const snapshot = matchId ? await buildAuthoritativeLiveScoreSnapshot(matchId) : null;
    if (!snapshot) {
      res.status(400).json({ message: 'Please select a valid match to create a Match Memory.' });
      return;
    }

    const highlights: any[] = await MatchHighlight.find({ liveStreamId: matchId })
      .sort({ videoTimestampSeconds: 1 })
      .limit(20)
      .lean();
    const mediaItems = [
      ...(Array.isArray(req.body.extraMedia)
        ? req.body.extraMedia
            .slice(0, 8)
            .map((it: any) => ({
              mediaType: it.mediaType === 'video' ? 'video' : 'image',
              url: sanitizeImageUrl(it.url),
              thumbnailUrl: it.thumbnailUrl ? sanitizeImageUrl(it.thumbnailUrl) : '',
              caption: sanitizeText(it.caption || '', 160),
              uploadedAt: new Date().toISOString(),
            }))
            .filter((it: any) => Boolean(it.url))
        : []),
      ...highlights.map((hl) => ({
        mediaType: 'highlight',
        url: `/live/${matchId}?t=${Math.floor(Number(hl.videoTimestampSeconds || 0))}`,
        caption: `${hl.eventType}: ${hl.description || hl.playerName || ''}`.trim(),
        timestampSeconds: Number(hl.videoTimestampSeconds || 0),
        sourceHighlightId: String(hl._id),
        uploadedAt: new Date(hl.createdAt).toISOString(),
      })),
    ];

    const created: any = await MatchMemory.create({
      matchId: new mongoose.Types.ObjectId(matchId),
      tournamentId: snapshot.tournamentId ? new mongoose.Types.ObjectId(snapshot.tournamentId) : null,
      title: sanitizeText(req.body.title || snapshot.matchTitle, 160),
      coverUrl: sanitizeImageUrl(req.body.coverUrl || snapshot.teamALogo || ''),
      date: new Date(snapshot.updatedAt),
      venue: snapshot.venue,
      sportType: snapshot.sportType,
      teamAName: snapshot.teamAName,
      teamALogo: snapshot.teamALogo,
      teamAScoreLabel: `${snapshot.teamAScoreLabel} ${snapshot.teamASubLabel}`.trim(),
      teamBName: snapshot.teamBName,
      teamBLogo: snapshot.teamBLogo,
      teamBScoreLabel: `${snapshot.teamBScoreLabel} ${snapshot.teamBSubLabel}`.trim(),
      resultSummary: snapshot.statusFooter,
      createdByUserId: req.user!._id,
      mediaItems,
      achievements: [],
      isPublic: true,
    });

    res.status(201).json({ ok: true, memoryId: String(created._id) });
  } catch (err) {
    console.error('[HuddleEcosystem] memories POST error:', err);
    res.status(500).json({ message: 'Failed to create match memory.' });
  }
});

// 9. ACADEMY SPOTLIGHT OPTIONS (Only academies user owns/manages)
router.get('/community/huddles/academy-spotlight/options', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const uid = String(req.user!._id);
    const [owned, staff] = await Promise.all([
      Academy.find({ ownerUserId: uid }).select('name logoUrl city state approvalStatus').lean(),
      AcademyMembership.find({
        userId: uid,
        status: 'ACTIVE',
        roleInAcademy: { $in: ['OWNER', 'MANAGER', 'COACH'] },
      })
        .select('academyId')
        .lean(),
    ]);
    const staffIds = (staff as any[]).map((m) => String(m.academyId));
    const extraAcademies = staffIds.length
      ? await Academy.find({ _id: { $in: staffIds } }).select('name logoUrl city state approvalStatus').lean()
      : [];

    const map = new Map<string, any>();
    for (const a of [...(owned as any[]), ...(extraAcademies as any[])]) {
      map.set(String(a._id), {
        id: String(a._id),
        name: a.name,
        logoUrl: a.logoUrl || '',
        city: a.city || '',
        state: a.state || '',
        verified: a.approvalStatus === 'APPROVED',
      });
    }
    res.json({ academies: Array.from(map.values()) });
  } catch (err) {
    console.error('[HuddleEcosystem] academy spotlight options error:', err);
    res.status(500).json({ message: 'Failed to load academies.' });
  }
});

// 10. OPEN CHALLENGE BOARD
router.get('/community/huddles/challenges', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const tab = String(req.query.tab || 'trending').toLowerCase();
    const sport = String(req.query.sport || '').trim();
    const query: any = {};
    if (sport && sport.toLowerCase() !== 'all') {
      query.sportType = new RegExp(`^${escapeRx(sport)}$`, 'i');
    }
    if (tab === 'completed') {
      query.status = 'COMPLETED';
    } else if (tab === 'following' && req.user) {
      const follows: any[] = await UserFollow.find({
        followerUserId: req.user._id,
        status: 'ACCEPTED',
      })
        .select('followingUserId')
        .lean();
      query.creatorUserId = { $in: follows.map((f) => f.followingUserId) };
    }

    const sortSpec: Record<string, 1 | -1> =
      tab === 'new'
        ? { createdAt: -1 }
        : { responsesCount: -1, participantsCount: -1, createdAt: -1 };

    const viewerId = req.user ? String(req.user._id) : '';
    const acceptedFollows = viewerId
      ? await UserFollow.find({ followerUserId: viewerId, status: 'ACCEPTED' })
          .select('followingUserId')
          .lean()
      : [];
    const followingSet = new Set(acceptedFollows.map((f: any) => String(f.followingUserId)));

    const challenges: any[] = await SportsChallenge.find(query).sort(sortSpec).limit(60).lean();
    const creatorIds = Array.from(new Set(challenges.map((c) => String(c.creatorUserId))));
    const creators: any[] = creatorIds.length
      ? await User.find({ _id: { $in: creatorIds }, isActive: true })
          .select('name username avatarUrl isPrivateProfile suspendedUntil')
          .lean()
      : [];
    const creatorMap = new Map(creators.map((u) => [String(u._id), u]));

    const visibleChallenges = challenges
      .filter((c) => {
        const aid = String(c.creatorUserId);
        const u = creatorMap.get(aid);
        if (!u) return false;
        if (u.suspendedUntil && new Date(u.suspendedUntil).getTime() > Date.now() && aid !== viewerId) {
          return false;
        }
        if (u.isPrivateProfile && aid !== viewerId && !followingSet.has(aid)) {
          return false;
        }
        return true;
      })
      .slice(0, 30);

    res.json({
      challenges: visibleChallenges.map((c) => {
        const u = creatorMap.get(String(c.creatorUserId));
        return {
          id: String(c._id),
          title: c.title,
          sportType: c.sportType,
          description: c.description || '',
          rules: c.rules || '',
          difficulty: c.difficulty,
          timeLimitSeconds: c.timeLimitSeconds,
          mediaUrl: c.mediaUrl || '',
          thumbnailUrl: c.thumbnailUrl || '',
          status: c.status,
          participantsCount: Number(c.participantsCount || 0),
          responsesCount: Number(c.responsesCount || 0),
          creator: {
            id: String(c.creatorUserId),
            name: u?.name || 'Athlete',
            username: u?.username || '',
            avatarUrl: u?.avatarUrl || '',
          },
          createdAt: c.createdAt,
          expiresAt: c.expiresAt,
        };
      }),
    });
  } catch (err) {
    console.error('[HuddleEcosystem] challenges GET error:', err);
    res.status(500).json({ message: 'Failed to load challenges.' });
  }
});

router.post('/community/huddles/challenges', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const title = sanitizeText(req.body.title, 120);
    const sportType = sanitizeText(req.body.sportType || 'Cricket', 50);
    if (!title) {
      res.status(400).json({ message: 'Challenge title is required.' });
      return;
    }
    const difficulty = ['Beginner', 'Intermediate', 'Pro'].includes(req.body.difficulty)
      ? req.body.difficulty
      : 'Intermediate';
    const timeLimitSeconds = Math.min(60, Math.max(5, Number(req.body.timeLimitSeconds) || 15));

    const created: any = await SportsChallenge.create({
      creatorUserId: req.user!._id,
      title,
      sportType,
      description: sanitizeText(req.body.description || '', 500),
      rules: sanitizeText(req.body.rules || '', 500),
      difficulty,
      timeLimitSeconds,
      mediaUrl: req.body.mediaUrl ? sanitizeImageUrl(req.body.mediaUrl) : '',
      thumbnailUrl: req.body.thumbnailUrl ? sanitizeImageUrl(req.body.thumbnailUrl) : '',
      status: 'OPEN',
      participantsCount: 1,
      responsesCount: 0,
    });

    res.status(201).json({ ok: true, challengeId: String(created._id) });
  } catch (err) {
    console.error('[HuddleEcosystem] challenges POST error:', err);
    res.status(500).json({ message: 'Failed to create challenge.' });
  }
});

router.post('/community/huddles/challenges/:id/respond', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const cid = String(req.params.id || '').trim();
    const challenge: any = mongoose.Types.ObjectId.isValid(cid)
      ? await SportsChallenge.findById(cid)
      : null;
    if (!challenge) {
      res.status(404).json({ message: 'Challenge not found.' });
      return;
    }
    const videoUrl = sanitizeImageUrl(req.body.videoUrl || req.body.mediaUrl);
    if (!videoUrl) {
      res.status(400).json({ message: 'Video URL is required to respond to a challenge.' });
      return;
    }
    const already = await ChallengeResponse.findOne({ challengeId: cid, userId: req.user!._id })
      .select('_id')
      .lean();
    const resp: any = await ChallengeResponse.create({
      challengeId: challenge._id,
      userId: req.user!._id,
      videoUrl,
      thumbnailUrl: req.body.thumbnailUrl ? sanitizeImageUrl(req.body.thumbnailUrl) : '',
      caption: sanitizeText(req.body.caption || '', 240),
    });
    challenge.responsesCount = await ChallengeResponse.countDocuments({ challengeId: cid });
    if (!already) {
      const distinctUsers = await ChallengeResponse.find({ challengeId: cid }).select('userId').lean();
      challenge.participantsCount = new Set(
        [String(challenge.creatorUserId), ...distinctUsers.map((d: any) => String(d.userId))]
      ).size;
    }
    await challenge.save();
    res.status(201).json({
      ok: true,
      responseId: String(resp._id),
      responsesCount: challenge.responsesCount,
      participantsCount: challenge.participantsCount,
    });
  } catch (err) {
    console.error('[HuddleEcosystem] challenge respond error:', err);
    res.status(500).json({ message: 'Failed to submit challenge response.' });
  }
});

router.get('/community/huddles/challenges/:id', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const cid = String(req.params.id || '').trim();
    const challenge: any = mongoose.Types.ObjectId.isValid(cid)
      ? await SportsChallenge.findById(cid).lean()
      : null;
    if (!challenge) {
      res.status(404).json({ message: 'Challenge not found.' });
      return;
    }
    const viewerId = req.user ? String(req.user._id) : '';
    const acceptedFollows = viewerId
      ? await UserFollow.find({ followerUserId: viewerId, status: 'ACCEPTED' })
          .select('followingUserId')
          .lean()
      : [];
    const followingSet = new Set(acceptedFollows.map((f: any) => String(f.followingUserId)));

    const responses: any[] = await ChallengeResponse.find({ challengeId: cid })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    const userIds = Array.from(new Set([String(challenge.creatorUserId), ...responses.map((r) => String(r.userId))]));
    const users: any[] = await User.find({ _id: { $in: userIds }, isActive: true })
      .select('name username avatarUrl isPrivateProfile suspendedUntil')
      .lean();
    const uMap = new Map(users.map((u) => [String(u._id), u]));
    const creatorId = String(challenge.creatorUserId);
    const creatorDoc = uMap.get(creatorId);
    if (!creatorDoc) {
      res.status(404).json({ message: 'Challenge not found.' });
      return;
    }
    if (creatorDoc.isPrivateProfile && creatorId !== viewerId && !followingSet.has(creatorId)) {
      res.status(403).json({ message: 'This account is private.' });
      return;
    }

    const visibleResponses = responses.filter((r) => {
      const uid = String(r.userId);
      const u = uMap.get(uid);
      if (!u) return false;
      if (u.isPrivateProfile && uid !== viewerId && !followingSet.has(uid)) return false;
      return true;
    });

    res.json({
      challenge: {
        id: String(challenge._id),
        title: challenge.title,
        sportType: challenge.sportType,
        description: challenge.description || '',
        rules: challenge.rules || '',
        difficulty: challenge.difficulty,
        timeLimitSeconds: challenge.timeLimitSeconds,
        mediaUrl: challenge.mediaUrl || '',
        thumbnailUrl: challenge.thumbnailUrl || '',
        status: challenge.status,
        participantsCount: Number(challenge.participantsCount || 0),
        responsesCount: Number(challenge.responsesCount || 0),
        creator: {
          id: creatorId,
          name: creatorDoc?.name || 'Athlete',
          username: creatorDoc?.username || '',
          avatarUrl: creatorDoc?.avatarUrl || '',
        },
      },
      responses: visibleResponses.map((r) => {
        const u = uMap.get(String(r.userId));
        return {
          id: String(r._id),
          videoUrl: r.videoUrl,
          thumbnailUrl: r.thumbnailUrl || '',
          caption: r.caption || '',
          user: {
            id: String(r.userId),
            name: u?.name || 'Athlete',
            username: u?.username || '',
            avatarUrl: u?.avatarUrl || '',
          },
          createdAt: r.createdAt,
        };
      }),
    });
  } catch (err) {
    console.error('[HuddleEcosystem] challenge detail error:', err);
    res.status(500).json({ message: 'Failed to load challenge details.' });
  }
});

// 9. STORY SETTINGS, CLOSE FRIENDS, ARCHIVE, MUTE, REACTIONS & DIRECT REPLIES
const ALLOWED_STORY_REACTIONS = new Set(['❤️', '🔥', '👏', '😂', '😮', '💯', '🏏', '⚽']);
const ALLOWED_AUDIENCES = new Set(['public', 'followers', 'team_only', 'close_friends', 'custom']);
const ALLOWED_REPLY_PRIVACY = new Set(['everyone', 'followers', 'off']);
const ALLOWED_MENTION_PRIVACY = new Set(['everyone', 'following', 'nobody']);

function serializeStorySettings(raw: any) {
  const s = raw || {};
  return {
    defaultAudience: ALLOWED_AUDIENCES.has(s.defaultAudience) ? s.defaultAudience : 'public',
    whoCanReply: ALLOWED_REPLY_PRIVACY.has(s.whoCanReply) ? s.whoCanReply : 'everyone',
    whoCanMention: ALLOWED_MENTION_PRIVACY.has(s.whoCanMention) ? s.whoCanMention : 'everyone',
    allowResharing: s.allowResharing !== false,
    archiveEnabled: s.archiveEnabled !== false,
    autoPlayNextSlide: s.autoPlayNextSlide !== false,
    defaultMuted: Boolean(s.defaultMuted),
    showProgressBars: s.showProgressBars !== false,
    showProfileHeader: s.showProfileHeader !== false,
    enableEmojiReactions: s.enableEmojiReactions !== false,
    enableReplies: s.enableReplies !== false,
    enableSharing: s.enableSharing !== false,
    closeFriendsIds: Array.isArray(s.closeFriendsIds) ? s.closeFriendsIds.map(String) : [],
    hideStoryFromUserIds: Array.isArray(s.hideStoryFromUserIds) ? s.hideStoryFromUserIds.map(String) : [],
    customAllowedUserIds: Array.isArray(s.customAllowedUserIds) ? s.customAllowedUserIds.map(String) : [],
    mutedStoryAuthorIds: Array.isArray(s.mutedStoryAuthorIds) ? s.mutedStoryAuthorIds.map(String) : [],
  };
}

async function sanitizeUserIdList(raw: unknown, selfId: string): Promise<mongoose.Types.ObjectId[]> {
  if (!Array.isArray(raw)) return [];
  const uniqueIds = Array.from(
    new Set(
      raw
        .map((id) => String(id || '').trim())
        .filter((id) => id && id !== selfId && mongoose.Types.ObjectId.isValid(id))
    )
  ).slice(0, 200);
  if (uniqueIds.length === 0) return [];
  const activeUsers: any[] = await User.find({ _id: { $in: uniqueIds }, isActive: true })
    .select('_id')
    .lean();
  return activeUsers.map((u) => new mongoose.Types.ObjectId(String(u._id)));
}

router.get('/community/huddles/settings', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const me: any = await User.findById(req.user!._id).select('storySettings').lean();
    const settings = serializeStorySettings(me?.storySettings);
    const listIds = Array.from(
      new Set([
        ...settings.closeFriendsIds,
        ...settings.hideStoryFromUserIds,
        ...settings.customAllowedUserIds,
        ...settings.mutedStoryAuthorIds,
      ])
    ).filter((id) => mongoose.Types.ObjectId.isValid(id));
    const userDocs: any[] = listIds.length
      ? await User.find({ _id: { $in: listIds }, isActive: true })
          .select('name username avatarUrl')
          .lean()
      : [];
    const userMap = new Map<string, any>(
      userDocs.map((u) => [
        String(u._id),
        { id: String(u._id), name: u.name || 'Athlete', username: u.username || '', avatarUrl: u.avatarUrl || '' },
      ])
    );
    res.json({
      settings,
      users: {
        closeFriends: settings.closeFriendsIds.map((id: string) => userMap.get(id)).filter(Boolean),
        hideStoryFrom: settings.hideStoryFromUserIds.map((id: string) => userMap.get(id)).filter(Boolean),
        customAllowed: settings.customAllowedUserIds.map((id: string) => userMap.get(id)).filter(Boolean),
        mutedAuthors: settings.mutedStoryAuthorIds.map((id: string) => userMap.get(id)).filter(Boolean),
      },
    });
  } catch (err) {
    console.error('[HuddleEcosystem] settings GET error:', err);
    res.status(500).json({ message: 'Failed to load story settings.' });
  }
});

router.put('/community/huddles/settings', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const selfId = String(req.user!._id);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const me: any = await User.findById(selfId).select('storySettings').lean();
    if (!me) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    const current = serializeStorySettings(me.storySettings);
    const next: Record<string, any> = { ...current };

    if (typeof body.defaultAudience === 'string' && ALLOWED_AUDIENCES.has(body.defaultAudience)) {
      next.defaultAudience = body.defaultAudience;
    }
    if (typeof body.whoCanReply === 'string' && ALLOWED_REPLY_PRIVACY.has(body.whoCanReply)) {
      next.whoCanReply = body.whoCanReply;
    }
    if (typeof body.whoCanMention === 'string' && ALLOWED_MENTION_PRIVACY.has(body.whoCanMention)) {
      next.whoCanMention = body.whoCanMention;
    }
    for (const key of [
      'allowResharing',
      'archiveEnabled',
      'autoPlayNextSlide',
      'defaultMuted',
      'showProgressBars',
      'showProfileHeader',
      'enableEmojiReactions',
      'enableReplies',
      'enableSharing',
    ] as const) {
      if (typeof body[key] === 'boolean') next[key] = body[key];
    }

    if (Array.isArray(body.closeFriendsIds)) {
      next.closeFriendsIds = await sanitizeUserIdList(body.closeFriendsIds, selfId);
    }
    if (Array.isArray(body.hideStoryFromUserIds)) {
      next.hideStoryFromUserIds = await sanitizeUserIdList(body.hideStoryFromUserIds, selfId);
    }
    if (Array.isArray(body.customAllowedUserIds)) {
      next.customAllowedUserIds = await sanitizeUserIdList(body.customAllowedUserIds, selfId);
    }
    if (Array.isArray(body.mutedStoryAuthorIds)) {
      next.mutedStoryAuthorIds = await sanitizeUserIdList(body.mutedStoryAuthorIds, selfId);
    }

    await User.updateOne({ _id: selfId }, { $set: { storySettings: next } });

    res.json({ ok: true, settings: serializeStorySettings(next) });
  } catch (err) {
    console.error('[HuddleEcosystem] settings PUT error:', err);
    res.status(500).json({ message: 'Failed to save story settings.' });
  }
});

router.post('/community/huddles/authors/:authorId/mute', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const selfId = String(req.user!._id);
    const authorId = String(req.params.authorId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(authorId) || authorId === selfId) {
      res.status(400).json({ message: 'Invalid creator ID.' });
      return;
    }
    const targetExists = await User.findOne({ _id: authorId, isActive: true }).select('_id').lean();
    if (!targetExists) {
      res.status(404).json({ message: 'Creator not found.' });
      return;
    }
    const me: any = await User.findById(selfId).select('storySettings').lean();
    if (!me) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    const current = serializeStorySettings(me.storySettings);
    const existing = new Set<string>(current.mutedStoryAuthorIds);
    let muted: boolean;
    if (typeof req.body?.muted === 'boolean') {
      muted = req.body.muted;
      if (muted) existing.add(authorId);
      else existing.delete(authorId);
    } else {
      if (existing.has(authorId)) {
        existing.delete(authorId);
        muted = false;
      } else {
        existing.add(authorId);
        muted = true;
      }
    }
    const nextSettings = {
      ...current,
      mutedStoryAuthorIds: Array.from(existing)
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
        .map((id) => new mongoose.Types.ObjectId(id)),
    };
    await User.updateOne({ _id: selfId }, { $set: { storySettings: nextSettings } });

    res.json({ ok: true, muted, authorId });
  } catch (err) {
    console.error('[HuddleEcosystem] mute author error:', err);
    res.status(500).json({ message: 'Failed to update mute preference.' });
  }
});

router.get('/community/huddles/archive', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const selfId = String(req.user!._id);
    const docs: any[] = await Huddle.find({
      authorUserId: selfId,
      isDeleted: { $ne: true },
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({
      items: docs.map((h) => ({
        id: String(h._id),
        mediaType: h.mediaType,
        mediaUrl: h.mediaUrl || '',
        thumbnailUrl:
          h.thumbnailUrl || (h.mediaType === 'video' ? deriveServerVideoThumbnailUrl(h.mediaUrl) : ''),
        caption: h.caption || '',
        textCard: h.textCard || null,
        sportType: h.sportType || '',
        privacy: h.privacy || 'public',
        viewsCount: Number(h.viewsCount || 0),
        createdAt: h.createdAt,
        expiresAt: h.expiresAt,
        isExpired: new Date(h.expiresAt).getTime() <= Date.now(),
      })),
    });
  } catch (err) {
    console.error('[HuddleEcosystem] archive GET error:', err);
    res.status(500).json({ message: 'Failed to load story archive.' });
  }
});

router.post('/community/huddles/:id/react', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const huddleId = String(req.params.id || '').trim();
    const emoji = typeof req.body?.emoji === 'string' ? req.body.emoji.trim() : '';
    if (!mongoose.Types.ObjectId.isValid(huddleId) || !ALLOWED_STORY_REACTIONS.has(emoji)) {
      res.status(400).json({ message: 'Invalid reaction.' });
      return;
    }
    const huddle: any = await Huddle.findById(huddleId).lean();
    if (!huddle || huddle.isDeleted || new Date(huddle.expiresAt).getTime() <= Date.now()) {
      res.status(404).json({ message: 'Story not found or expired.' });
      return;
    }
    const viewerId = String(req.user!._id);
    const access = await checkHuddleAccess(huddle, viewerId);
    if (access === 'not_found') {
      res.status(404).json({ message: 'Story not found or expired.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'You cannot react to this story.' });
      return;
    }
    const author: any = await User.findById(huddle.authorUserId).select('storySettings').lean();
    if (author?.storySettings?.enableEmojiReactions === false && viewerId !== String(huddle.authorUserId)) {
      res.status(403).json({ message: 'Reactions are turned off for this story.' });
      return;
    }

    const hOid = new mongoose.Types.ObjectId(huddleId);
    const uOid = new mongoose.Types.ObjectId(viewerId);
    const existing = await HuddleReaction.findOne({ huddleId: hOid, userId: uOid, emoji }).lean();
    const forceAdd = Boolean(req.body?.keepIfExists);
    let reactedByMe = true;
    if (existing && !forceAdd) {
      await HuddleReaction.deleteOne({ _id: (existing as any)._id });
      reactedByMe = false;
    } else if (!existing) {
      await HuddleReaction.create({ huddleId: hOid, userId: uOid, emoji });
      if (viewerId !== String(huddle.authorUserId)) {
        void notifyUser({
          userId: String(huddle.authorUserId),
          type: 'SOCIAL_LIKE',
          title: `${req.user!.name} reacted ${emoji} to your Huddle`,
          message: huddle.caption || 'Tap to view your Huddle activity.',
          entityType: 'huddle',
          entityId: huddleId,
          link: '/updates',
          dedupeKey: `huddle-react:${huddleId}:${viewerId}:${emoji}`,
        });
      }
    }

    const allReactions: any[] = await HuddleReaction.find({ huddleId: hOid }).lean();
    const counts = new Map<string, { count: number; reactedByMe: boolean }>();
    for (const r of allReactions) {
      const entry = counts.get(r.emoji) || { count: 0, reactedByMe: false };
      entry.count += 1;
      if (String(r.userId) === viewerId) entry.reactedByMe = true;
      counts.set(r.emoji, entry);
    }
    const reactions = Array.from(counts.entries()).map(([e, v]) => ({
      emoji: e,
      count: v.count,
      reactedByMe: v.reactedByMe,
    }));

    emitCommunityEvent('community:huddle:reaction', {
      huddleId,
      emoji,
      count: counts.get(emoji)?.count || 0,
      userId: viewerId,
    });
    res.json({ ok: true, reactedByMe, reactions });
  } catch (err) {
    console.error('[HuddleEcosystem] react error:', err);
    res.status(500).json({ message: 'Failed to react to story.' });
  }
});

router.post('/community/huddles/:id/reply', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const huddleId = String(req.params.id || '').trim();
    const text = sanitizeText(req.body?.text, 300);
    if (!mongoose.Types.ObjectId.isValid(huddleId) || !text) {
      res.status(400).json({ message: 'Please write a reply.' });
      return;
    }
    const huddle: any = await Huddle.findById(huddleId).lean();
    if (!huddle || huddle.isDeleted || new Date(huddle.expiresAt).getTime() <= Date.now()) {
      res.status(404).json({ message: 'Story not found or expired.' });
      return;
    }
    const viewerId = String(req.user!._id);
    const authorId = String(huddle.authorUserId);
    if (viewerId === authorId) {
      res.status(400).json({ message: 'You cannot reply to your own story.' });
      return;
    }
    const access = await checkHuddleAccess(huddle, viewerId);
    if (access === 'not_found') {
      res.status(404).json({ message: 'Story not found or expired.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'You cannot reply to this story.' });
      return;
    }
    const author: any = await User.findById(authorId).select('storySettings').lean();
    const enableReplies = author?.storySettings?.enableReplies !== false;
    const whoCanReply = author?.storySettings?.whoCanReply || 'everyone';
    if (!enableReplies || whoCanReply === 'off') {
      res.status(403).json({ message: 'Replies are turned off for this story.' });
      return;
    }
    if (whoCanReply === 'followers') {
      const follows = await UserFollow.findOne({
        followerUserId: viewerId,
        followingUserId: authorId,
        status: 'ACCEPTED',
      })
        .select('_id')
        .lean();
      if (!follows) {
        res.status(403).json({ message: 'Only followers can reply to this story.' });
        return;
      }
    }

    const reply = await HuddleQuestionReply.create({
      huddleId: new mongoose.Types.ObjectId(huddleId),
      stickerId: 'direct_reply',
      authorUserId: new mongoose.Types.ObjectId(authorId),
      senderUserId: new mongoose.Types.ObjectId(viewerId),
      text,
    });

    void notifyUser({
      userId: authorId,
      type: 'SOCIAL_COMMENT',
      title: `${req.user!.name} replied to your Huddle`,
      message: text,
      entityType: 'huddle',
      entityId: huddleId,
      link: '/updates',
      dedupeKey: `huddle-reply:${String(reply._id)}`,
    });

    res.status(201).json({ ok: true, replyId: String(reply._id) });
  } catch (err) {
    console.error('[HuddleEcosystem] reply error:', err);
    res.status(500).json({ message: 'Failed to send reply.' });
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// Section 10: Owner Story Activity / Replies Inbox & Profile Story Highlights
// ═══════════════════════════════════════════════════════════════════════════

router.get('/community/huddles/:id/activity', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const huddleId = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(huddleId)) {
      res.status(400).json({ message: 'Invalid story ID.' });
      return;
    }
    const huddle: any = await Huddle.findById(huddleId).lean();
    if (!huddle || huddle.isDeleted) {
      res.status(404).json({ message: 'Story not found.' });
      return;
    }
    const viewerId = String(req.user!._id);
    if (String(huddle.authorUserId) !== viewerId) {
      res.status(403).json({ message: 'Only the story owner can view replies and activity.' });
      return;
    }
    const hOid = new mongoose.Types.ObjectId(huddleId);
    const [reactionsRaw, repliesRaw] = await Promise.all([
      HuddleReaction.find({ huddleId: hOid }).sort({ createdAt: -1 }).lean(),
      HuddleQuestionReply.find({ huddleId: hOid }).sort({ createdAt: -1 }).limit(100).lean(),
    ]);

    const userIdSet = new Set<string>();
    for (const r of reactionsRaw as any[]) userIdSet.add(String(r.userId));
    for (const rep of repliesRaw as any[]) userIdSet.add(String(rep.senderUserId));
    const userDocs: any[] = userIdSet.size
      ? await User.find({ _id: { $in: Array.from(userIdSet) } })
          .select('name username avatarUrl')
          .lean()
      : [];
    const userMap = new Map<string, any>();
    for (const u of userDocs) userMap.set(String(u._id), u);

    const emojiCounts = new Map<string, number>();
    const reactionItems = (reactionsRaw as any[]).map((r) => {
      const uid = String(r.userId);
      const u = userMap.get(uid);
      emojiCounts.set(r.emoji, (emojiCounts.get(r.emoji) || 0) + 1);
      return {
        id: String(r._id),
        emoji: r.emoji,
        userId: uid,
        name: u?.name || 'Player',
        username: u?.username || '',
        avatarUrl: u?.avatarUrl || '',
        createdAt: r.createdAt,
      };
    });

    const replies = (repliesRaw as any[]).map((rep) => {
      const uid = String(rep.senderUserId);
      const u = userMap.get(uid);
      return {
        id: String(rep._id),
        stickerId: rep.stickerId || 'direct_reply',
        text: rep.text || '',
        userId: uid,
        name: u?.name || 'Player',
        username: u?.username || '',
        avatarUrl: u?.avatarUrl || '',
        createdAt: rep.createdAt,
      };
    });

    res.json({
      huddleId,
      totalReactions: reactionItems.length,
      totalReplies: replies.length,
      emojiSummary: Array.from(emojiCounts.entries()).map(([emoji, count]) => ({ emoji, count })),
      reactions: reactionItems,
      replies,
    });
  } catch (err) {
    console.error('[HuddleEcosystem] activity GET error:', err);
    res.status(500).json({ message: 'Failed to load story activity.' });
  }
});

router.get('/community/huddles/highlights/:userId', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const ownerId = String(req.params.userId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(ownerId)) {
      res.status(400).json({ message: 'Invalid user ID.' });
      return;
    }
    const list: any[] = await StoryHighlight.find({ ownerUserId: new mongoose.Types.ObjectId(ownerId) })
      .sort({ order: 1, createdAt: -1 })
      .limit(20)
      .lean();
    const allHuddleIds = list.flatMap((h) => (Array.isArray(h.huddleIds) ? h.huddleIds : []));
    const huddlesRaw: any[] = allHuddleIds.length
      ? await Huddle.find({ _id: { $in: allHuddleIds }, isDeleted: { $ne: true } })
          .select('mediaType mediaUrl thumbnailUrl caption textCard sportType createdAt')
          .lean()
      : [];
    const huddleMap = new Map<string, any>();
    for (const h of huddlesRaw) huddleMap.set(String(h._id), h);

    res.json({
      highlights: list.map((hl) => {
        const items = (Array.isArray(hl.huddleIds) ? hl.huddleIds : [])
          .map((id: any) => huddleMap.get(String(id)))
          .filter(Boolean)
          .map((h: any) => ({
            id: String(h._id),
            mediaType: h.mediaType,
            mediaUrl: h.mediaUrl || '',
            thumbnailUrl: h.thumbnailUrl || '',
            caption: h.caption || '',
            textCard: h.textCard || null,
            sportType: h.sportType || '',
            createdAt: h.createdAt,
          }));
        const fallbackCover =
          hl.coverUrl || items[0]?.thumbnailUrl || (items[0]?.mediaType === 'image' ? items[0]?.mediaUrl : '');
        return {
          id: String(hl._id),
          ownerUserId: String(hl.ownerUserId),
          title: hl.title,
          coverUrl: fallbackCover || '',
          items,
          itemsCount: items.length,
          createdAt: hl.createdAt,
        };
      }),
    });
  } catch (err) {
    console.error('[HuddleEcosystem] highlights GET error:', err);
    res.status(500).json({ message: 'Failed to load story highlights.' });
  }
});

router.post('/community/huddles/highlights', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const ownerId = String(req.user!._id);
    const title = sanitizeText(req.body?.title, 40);
    if (!title) {
      res.status(400).json({ message: 'Highlight title is required.' });
      return;
    }
    const rawIds = Array.isArray(req.body?.huddleIds) ? req.body.huddleIds : [];
    const validIds = Array.from(
      new Set(
        rawIds
          .map((x: any) => String(x || '').trim())
          .filter((x: string) => mongoose.Types.ObjectId.isValid(x))
      )
    ).slice(0, 20) as string[];
    if (validIds.length === 0) {
      res.status(400).json({ message: 'Select at least one story for this highlight.' });
      return;
    }
    const ownedHuddles: any[] = await Huddle.find({
      _id: { $in: validIds.map((id) => new mongoose.Types.ObjectId(id)) },
      authorUserId: new mongoose.Types.ObjectId(ownerId),
      isDeleted: { $ne: true },
    })
      .select('_id thumbnailUrl mediaUrl mediaType')
      .lean();
    if (ownedHuddles.length === 0) {
      res.status(400).json({ message: 'No valid stories found from your account.' });
      return;
    }
    const coverInput = sanitizeImageUrl(req.body?.coverUrl || '');
    const autoCover =
      coverInput ||
      ownedHuddles[0].thumbnailUrl ||
      (ownedHuddles[0].mediaType === 'image' ? ownedHuddles[0].mediaUrl : '') ||
      '';
    const created = await StoryHighlight.create({
      ownerUserId: new mongoose.Types.ObjectId(ownerId),
      title,
      coverUrl: autoCover,
      huddleIds: ownedHuddles.map((h) => h._id),
      order: 0,
    });
    res.status(201).json({
      ok: true,
      highlight: {
        id: String(created._id),
        ownerUserId: ownerId,
        title: created.title,
        coverUrl: created.coverUrl,
        itemsCount: ownedHuddles.length,
        createdAt: created.createdAt,
      },
    });
  } catch (err) {
    console.error('[HuddleEcosystem] highlights POST error:', err);
    res.status(500).json({ message: 'Failed to create story highlight.' });
  }
});

router.patch('/community/huddles/highlights/:highlightId', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const ownerId = String(req.user!._id);
    const hlId = String(req.params.highlightId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(hlId)) {
      res.status(400).json({ message: 'Invalid highlight ID.' });
      return;
    }
    const existing: any = await StoryHighlight.findOne({
      _id: new mongoose.Types.ObjectId(hlId),
      ownerUserId: new mongoose.Types.ObjectId(ownerId),
    });
    if (!existing) {
      res.status(404).json({ message: 'Highlight not found.' });
      return;
    }
    if (typeof req.body?.title === 'string') {
      const nextTitle = sanitizeText(req.body.title, 40);
      if (nextTitle) existing.title = nextTitle;
    }
    if (typeof req.body?.coverUrl === 'string') {
      existing.coverUrl = sanitizeImageUrl(req.body.coverUrl);
    }
    if (Array.isArray(req.body?.huddleIds)) {
      const validIds = Array.from(
        new Set(
          req.body.huddleIds
            .map((x: any) => String(x || '').trim())
            .filter((x: string) => mongoose.Types.ObjectId.isValid(x))
        )
      ).slice(0, 20) as string[];
      if (validIds.length > 0) {
        const owned: any[] = await Huddle.find({
          _id: { $in: validIds.map((id) => new mongoose.Types.ObjectId(id)) },
          authorUserId: new mongoose.Types.ObjectId(ownerId),
          isDeleted: { $ne: true },
        })
          .select('_id')
          .lean();
        if (owned.length > 0) existing.huddleIds = owned.map((h) => h._id);
      }
    }
    await existing.save();
    res.json({ ok: true, id: String(existing._id), title: existing.title, coverUrl: existing.coverUrl });
  } catch (err) {
    console.error('[HuddleEcosystem] highlights PATCH error:', err);
    res.status(500).json({ message: 'Failed to update story highlight.' });
  }
});

router.delete('/community/huddles/highlights/:highlightId', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  setNoStore(res);
  try {
    const ownerId = String(req.user!._id);
    const hlId = String(req.params.highlightId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(hlId)) {
      res.status(400).json({ message: 'Invalid highlight ID.' });
      return;
    }
    const deleted = await StoryHighlight.findOneAndDelete({
      _id: new mongoose.Types.ObjectId(hlId),
      ownerUserId: new mongoose.Types.ObjectId(ownerId),
    });
    if (!deleted) {
      res.status(404).json({ message: 'Highlight not found.' });
      return;
    }
    res.json({ ok: true, deletedId: hlId });
  } catch (err) {
    console.error('[HuddleEcosystem] highlights DELETE error:', err);
    res.status(500).json({ message: 'Failed to delete story highlight.' });
  }
});

export default router;



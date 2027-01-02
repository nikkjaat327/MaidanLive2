import mongoose from 'mongoose';
import { Router } from 'express';
import type { Response } from 'express';
import {
  authenticate,
  optionalAuthenticate,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import {
  SocialPost,
  type ISocialCaptionMention,
  type ISocialMediaTag,
  type SocialPostCategory,
  type SocialTagEntityType,
} from '../models/SocialPost.ts';
import { PostBookmark, PostLike } from '../models/PostEngagement.ts';
import { PostComment } from '../models/PostComment.ts';
import { Notification } from '../models/Notification.ts';
import { UserFollow } from '../models/UserFollow.ts';
import { User } from '../models/User.ts';
import { Tournament } from '../models/Tournament.ts';
import { Academy } from '../models/Academy.ts';
import { Team } from '../models/Team.ts';
import { Player } from '../models/Player.ts';
import { PlayerProfile } from '../models/PlayerProfile.ts';
import { LiveStream } from '../models/LiveStream.ts';
import {
  cleanupRemovedOrReplacedMediaItems,
  deleteStoredCommunityMedia,
  deriveServerVideoThumbnailUrl,
} from '../services/communityMediaStorage.ts';
import { sanitizeImageUrl, sanitizeText } from '../utils/sanitize.ts';
import { notifyUser } from '../utils/notifications.ts';
import { emitCommunityEvent } from '../socket/index.ts';
import { MAX_SHORT_VIDEO_TOLERANCE_SECONDS } from '../utils/videoDuration.ts';
import { promotePostVideosToSkills } from '../utils/skillPromotion.ts';
import { Reel } from '../models/Reel.ts';
import { hydrateReels } from './reelRoutes.ts';
import {
  dispatchPostMentionDmAndNotify,
  notifyContentAvailabilityChanged,
  resolveEligibleMentionUsers,
} from '../utils/unifiedMentions.ts';

const router = Router();

const VALID_POST_CATEGORIES = new Set<SocialPostCategory>([
  'SPORTS_POST',
  'TEAM_UPDATE',
  'PLAYER_UPDATE',
  'TOURNAMENT_ANNOUNCEMENT',
  'ACADEMY_ANNOUNCEMENT',
  'MATCH_MEDIA',
  'SPORTS_EVENT',
  'GENERAL',
]);

function extractHashtags(text: string): string[] {
  const matches = text.match(/#([a-zA-Z0-9_]{2,40})/g) || [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase()))).slice(0, 15);
}

function extractMentions(text: string): string[] {
  const matches = text.match(/@([a-zA-Z0-9._]{3,30})/g) || [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase()))).slice(0, 15);
}

const VALID_TAG_ENTITY_TYPES = new Set<SocialTagEntityType>([
  'user',
  'player',
  'team',
  'tournament',
  'academy',
  'match',
]);

function clampTagNum(val: unknown, min: number, max: number, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Number(num.toFixed(2))));
}

function sanitizeCaptionMentions(raw: unknown): ISocialCaptionMention[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ISocialCaptionMention[] = [];
  for (const item of raw.slice(0, 25)) {
    if (!item || typeof item !== 'object') continue;
    const entityType = String((item as any).entityType || '').toLowerCase() as SocialTagEntityType;
    if (!VALID_TAG_ENTITY_TYPES.has(entityType)) continue;
    const entityId = sanitizeText((item as any).entityId || (item as any).id, 80);
    const displayName = sanitizeText((item as any).displayName || (item as any).name, 140);
    if (!entityId || !displayName) continue;
    const key = `${entityType}:${entityId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      entityType,
      entityId,
      displayName,
      username: sanitizeText((item as any).username || '', 60),
      avatarUrl: (item as any).avatarUrl ? sanitizeImageUrl((item as any).avatarUrl) : '',
      isVerified: Boolean((item as any).isVerified),
    });
  }
  return out;
}

function sanitizeMediaTags(
  raw: unknown,
  authorUserId: mongoose.Types.ObjectId,
  maxMediaIndex: number
): ISocialMediaTag[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ISocialMediaTag[] = [];
  for (const item of raw.slice(0, 40)) {
    if (!item || typeof item !== 'object') continue;
    const entityType = String((item as any).entityType || '').toLowerCase() as SocialTagEntityType;
    if (!VALID_TAG_ENTITY_TYPES.has(entityType)) continue;
    const entityId = sanitizeText((item as any).entityId, 80);
    const displayName = sanitizeText((item as any).displayName || (item as any).name, 140);
    if (!entityId || !displayName) continue;
    const rawIdx = Number((item as any).mediaIndex);
    const safeMediaIndex =
      Number.isInteger(rawIdx) && rawIdx >= 0 ? Math.min(Math.max(0, maxMediaIndex), rawIdx) : 0;
    const rawId = sanitizeText((item as any).id, 64);
    const tagId = rawId || `tag_${safeMediaIndex}_${entityType}_${entityId}`.slice(0, 64);
    const dedupeKey = `${safeMediaIndex}:${entityType}:${entityId}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    const approvalRaw = String((item as any).approvalStatus || 'approved').toLowerCase();
    const approvalStatus =
      approvalRaw === 'pending' || approvalRaw === 'rejected' ? approvalRaw : 'approved';
    out.push({
      id: tagId,
      mediaIndex: safeMediaIndex,
      entityType,
      entityId,
      displayName,
      username: sanitizeText((item as any).username || '', 60),
      avatarUrl: (item as any).avatarUrl ? sanitizeImageUrl((item as any).avatarUrl) : '',
      isVerified: Boolean((item as any).isVerified),
      x: clampTagNum((item as any).x, 6, 94, 50),
      y: clampTagNum((item as any).y, 8, 92, 50),
      scale: clampTagNum((item as any).scale, 0.5, 2.2, 1),
      rotation: clampTagNum((item as any).rotation, -180, 180, 0),
      styleVariant: sanitizeText((item as any).styleVariant || 'glass-dark', 40) || 'glass-dark',
      isVisible: (item as any).isVisible !== false,
      approvalStatus,
      taggedBy: authorUserId,
    });
  }
  return out;
}

function sanitizeMediaItems(rawItems: unknown): {
  valid: boolean;
  items: Array<{
    type: 'image' | 'video';
    url: string;
    publicId: string;
    resourceType: string;
    thumbnailUrl: string;
    durationSeconds: number | null;
    width: number | null;
    height: number | null;
    skillId?: string;
  }>;
  error?: string;
} {
  if (!Array.isArray(rawItems)) return { valid: true, items: [] };
  const items: Array<{
    type: 'image' | 'video';
    url: string;
    publicId: string;
    resourceType: string;
    thumbnailUrl: string;
    durationSeconds: number | null;
    width: number | null;
    height: number | null;
    skillId?: string;
  }> = [];

  for (const raw of rawItems.slice(0, 10)) {
    if (!raw || typeof raw !== 'object') continue;
    const type = raw.type === 'video' ? 'video' : 'image';
    const url = sanitizeImageUrl(raw.url);
    if (!url) continue;
    const dur =
      typeof raw.durationSeconds === 'number' && Number.isFinite(raw.durationSeconds)
        ? Number(raw.durationSeconds)
        : null;
    if (type === 'video' && dur !== null && dur > MAX_SHORT_VIDEO_TOLERANCE_SECONDS) {
      return {
        valid: false,
        items: [],
        error: 'Short videos in posts must be 15 seconds or less.',
      };
    }
    const existingSkillId =
      type === 'video' && typeof raw.skillId === 'string'
        ? sanitizeText(raw.skillId, 64)
        : '';
    items.push({
      type,
      url,
      publicId: sanitizeText(raw.publicId, 200),
      resourceType: type === 'video' ? 'video' : 'image',
      thumbnailUrl: raw.thumbnailUrl
        ? sanitizeImageUrl(raw.thumbnailUrl)
        : type === 'video'
          ? deriveServerVideoThumbnailUrl(url)
          : '',
      durationSeconds: type === 'video' ? dur : null,
      width: typeof raw.width === 'number' ? raw.width : null,
      height: typeof raw.height === 'number' ? raw.height : null,
      ...(existingSkillId ? { skillId: existingSkillId } : {}),
    });
  }
  return { valid: true, items };
}

async function resolveEntitySummaries(posts: any[]) {
  const authorIds = new Set<string>();
  const tournamentIds = new Set<string>();
  const academyIds = new Set<string>();
  const teamIds = new Set<string>();
  const playerIds = new Set<string>();
  const playerProfileIds = new Set<string>();

  for (const p of posts) {
    if (p.authorUserId) authorIds.add(String(p.authorUserId));
    if (Array.isArray(p.taggedUserIds)) {
      for (const tid of p.taggedUserIds) {
        if (tid && mongoose.Types.ObjectId.isValid(String(tid))) {
          authorIds.add(String(tid));
        }
      }
    }
    if (p.linkedTournamentId) tournamentIds.add(String(p.linkedTournamentId));
    if (p.linkedAcademyId) academyIds.add(String(p.linkedAcademyId));
    if (p.linkedTeamId) teamIds.add(String(p.linkedTeamId));
    if (p.linkedPlayerId) playerIds.add(String(p.linkedPlayerId));
    if (p.linkedPlayerProfileId) playerProfileIds.add(String(p.linkedPlayerProfileId));
  }

  const [users, tournaments, academies, teams, players, playerProfiles] = await Promise.all([
    authorIds.size
      ? User.find({ _id: { $in: Array.from(authorIds) } })
          .select('name username avatarUrl city favoriteSport isPrivateProfile role')
          .lean()
      : [],
    tournamentIds.size
      ? Tournament.find({ _id: { $in: Array.from(tournamentIds) } })
          .select('name sportType location logoUrl startDate endDate status registrationOpen organizerName')
          .lean()
      : [],
    academyIds.size
      ? Academy.find({ _id: { $in: Array.from(academyIds) } })
          .select('name city state logoUrl coverImageUrl admissionOpen')
          .lean()
      : [],
    teamIds.size
      ? Team.find({ _id: { $in: Array.from(teamIds) } })
          .select('name shortName logoUrl sportType city captainName')
          .lean()
      : [],
    playerIds.size
      ? Player.find({ _id: { $in: Array.from(playerIds) } })
          .select('name sportType role jerseyNumber avatarUrl isVerified teamId')
          .lean()
      : [],
    playerProfileIds.size
      ? PlayerProfile.find({ _id: { $in: Array.from(playerProfileIds) } })
          .select('fullName uniquePlayerId profilePhotoUrl city state approvalStatus')
          .lean()
      : [],
  ]);

  const userMap = new Map<string, any>(users.map((u: any) => [String(u._id), u]));
  const tournamentMap = new Map<string, any>(tournaments.map((t: any) => [String(t._id), t]));
  const academyMap = new Map<string, any>(academies.map((a: any) => [String(a._id), a]));
  const teamMap = new Map<string, any>(teams.map((tm: any) => [String(tm._id), tm]));
  const playerMap = new Map<string, any>(players.map((pl: any) => [String(pl._id), pl]));
  const profileMap = new Map<string, any>(playerProfiles.map((pp: any) => [String(pp._id), pp]));

  return { userMap, tournamentMap, academyMap, teamMap, playerMap, profileMap };
}

export async function hydratePosts(posts: any[], viewerUserId: string) {
  if (posts.length === 0) return [];
  const postIds = posts.map((p) => String(p._id));
  const authorIds = Array.from(
    new Set(posts.map((p) => String(p.authorUserId)).filter((id) => mongoose.Types.ObjectId.isValid(id)))
  );
  const [summaries, myLikes, myBookmarks, myFollowingRows, followersOfMeRows] = await Promise.all([
    resolveEntitySummaries(posts),
    viewerUserId
      ? PostLike.find({ postId: { $in: postIds }, userId: viewerUserId }).select('postId').lean()
      : [],
    viewerUserId
      ? PostBookmark.find({ postId: { $in: postIds }, userId: viewerUserId })
          .select('postId')
          .lean()
      : [],
    viewerUserId && authorIds.length
      ? UserFollow.find({
          followerUserId: viewerUserId,
          followingUserId: { $in: authorIds },
          status: 'ACCEPTED',
        })
          .select('followingUserId')
          .lean()
      : [],
    viewerUserId && authorIds.length
      ? UserFollow.find({
          followerUserId: { $in: authorIds },
          followingUserId: viewerUserId,
          status: 'ACCEPTED',
        })
          .select('followerUserId')
          .lean()
      : [],
  ]);

  const likedSet = new Set(myLikes.map((l: any) => String(l.postId)));
  const savedSet = new Set(myBookmarks.map((b: any) => String(b.postId)));
  const followingAuthorSet = new Set(myFollowingRows.map((f: any) => String(f.followingUserId)));
  const followerOfMeSet = new Set(followersOfMeRows.map((f: any) => String(f.followerUserId)));

  // Ensure <=15s video items on posts resolve their linked Skills ID cleanly (including legacy posts)
  for (const p of posts) {
    if (!Array.isArray(p.mediaItems) || p.approvalStatus === 'REJECTED') continue;
    const needsSkillLink = p.mediaItems.some(
      (m: any) => m?.type === 'video' && m?.url && !m?.skillId
    );
    if (needsSkillLink) {
      try {
        const promo = await promotePostVideosToSkills({
          authorUserId: String(p.authorUserId),
          caption: p.caption || '',
          sportType: p.sportType || '',
          mediaItems: p.mediaItems,
        });
        if (promo.changed && p._id) {
          void SocialPost.updateOne(
            { _id: p._id },
            { $set: { mediaItems: promo.mediaItems } }
          ).catch(() => {});
        }
      } catch {
        // Non-fatal fallback
      }
    }
  }

  return posts.map((p: any) => {
    const id = String(p._id);
    const author = summaries.userMap.get(String(p.authorUserId)) || null;
    const tour = p.linkedTournamentId
      ? summaries.tournamentMap.get(String(p.linkedTournamentId)) || null
      : null;
    const acad = p.linkedAcademyId
      ? summaries.academyMap.get(String(p.linkedAcademyId)) || null
      : null;
    const team = p.linkedTeamId ? summaries.teamMap.get(String(p.linkedTeamId)) || null : null;
    const player = p.linkedPlayerId
      ? summaries.playerMap.get(String(p.linkedPlayerId)) || null
      : null;
    const playerProfile = p.linkedPlayerProfileId
      ? summaries.profileMap.get(String(p.linkedPlayerProfileId)) || null
      : null;

    let targetRoute = `/updates/${id}`;
    if (p.category === 'TOURNAMENT_ANNOUNCEMENT' && tour) {
      targetRoute = `/tournaments/${String(tour._id)}`;
    } else if (p.category === 'ACADEMY_ANNOUNCEMENT' && acad) {
      targetRoute = `/academies/${String(acad._id)}`;
    } else if (p.category === 'TEAM_UPDATE' && team) {
      targetRoute = `/teams/${String(team._id)}`;
    } else if (p.category === 'PLAYER_UPDATE') {
      if (playerProfile?.uniquePlayerId) {
        targetRoute = `/players/id/${encodeURIComponent(playerProfile.uniquePlayerId)}`;
      } else if (player) {
        targetRoute = `/players/${String(player._id)}`;
      } else if (author?.username) {
        targetRoute = `/u/${encodeURIComponent(author.username)}`;
      }
    }

    const aid = String(p.authorUserId);
    return {
      id,
      _id: id,
      authorUserId: aid,
      author: author
        ? {
            id: String(author._id),
            name: author.name,
            username: author.username || '',
            avatarUrl: author.avatarUrl || '',
            city: author.city || '',
            favoriteSport: author.favoriteSport || '',
            isFollowedByMe: followingAuthorSet.has(aid),
            followsMe: followerOfMeSet.has(aid),
          }
        : null,
      category: p.category,
      sportType: p.sportType || '',
      caption: p.caption || '',
      location: p.location || '',
      mediaItems: Array.isArray(p.mediaItems)
        ? p.mediaItems.map((m: any) =>
            m?.type === 'video'
              ? { ...m, thumbnailUrl: m.thumbnailUrl || deriveServerVideoThumbnailUrl(m.url) }
              : m
          )
        : [],
      linkedTournament: tour
        ? {
            id: String(tour._id),
            name: tour.name,
            sportType: tour.sportType,
            location: tour.location || '',
            logoUrl: tour.logoUrl || '',
            startDate: tour.startDate || null,
            endDate: tour.endDate || null,
            status: tour.status,
            registrationOpen: Boolean(tour.registrationOpen),
            organizerName: tour.organizerName || '',
          }
        : null,
      linkedAcademy: acad
        ? {
            id: String(acad._id),
            name: acad.name,
            city: acad.city || '',
            state: acad.state || '',
            logoUrl: acad.logoUrl || acad.coverImageUrl || '',
            admissionOpen: Boolean(acad.admissionOpen),
          }
        : null,
      linkedTeam: team
        ? {
            id: String(team._id),
            name: team.name,
            shortName: team.shortName || '',
            logoUrl: team.logoUrl || '',
            sportType: team.sportType || '',
            city: team.city || '',
            captainName: team.captainName || '',
          }
        : null,
      linkedPlayer: player
        ? {
            id: String(player._id),
            name: player.name,
            sportType: player.sportType || '',
            role: player.role || '',
            jerseyNumber: player.jerseyNumber ?? null,
            avatarUrl: player.avatarUrl || '',
            isVerified: Boolean(player.isVerified),
          }
        : playerProfile
          ? {
              id: String(playerProfile._id),
              uniquePlayerId: playerProfile.uniquePlayerId || null,
              name: playerProfile.fullName,
              sportType: p.sportType || '',
              role: 'Verified Athlete',
              avatarUrl: playerProfile.profilePhotoUrl || '',
              isVerified: playerProfile.approvalStatus === 'APPROVED',
            }
          : null,
      tournamentMeta: p.tournamentMeta || {},
      targetRoute,
      hashtags: p.hashtags || [],
      taggedUsers: (Array.isArray(p.taggedUserIds) ? p.taggedUserIds : [])
        .map((tid: any) => summaries.userMap.get(String(tid)))
        .filter(Boolean)
        .map((u: any) => ({
          id: String(u._id),
          name: u.name || u.username || 'Athlete',
          username: u.username || '',
          avatarUrl: u.avatarUrl || '',
        })),
      captionMentions: Array.isArray(p.captionMentions)
        ? p.captionMentions.map((cm: any) => ({
            entityType: cm.entityType,
            entityId: String(cm.entityId || ''),
            displayName: cm.displayName || '',
            username: cm.username || '',
            avatarUrl: cm.avatarUrl || '',
            isVerified: Boolean(cm.isVerified),
          }))
        : [],
      showMediaTags: p.showMediaTags !== false,
      mediaTags: (() => {
        const isAuthorViewer = Boolean(viewerUserId && viewerUserId === aid);
        const showAllMediaTags = p.showMediaTags !== false;
        const rawTags: any[] = Array.isArray(p.mediaTags) ? p.mediaTags : [];
        return rawTags
          .filter((mt: any) => {
            if (!mt || !mt.entityId) return false;
            if (isAuthorViewer) return true;
            return (
              showAllMediaTags &&
              mt.isVisible !== false &&
              (mt.approvalStatus || 'approved') === 'approved'
            );
          })
          .map((mt: any) => ({
            id: String(mt.id || ''),
            mediaIndex: Number.isFinite(Number(mt.mediaIndex)) ? Number(mt.mediaIndex) : 0,
            entityType: mt.entityType,
            entityId: String(mt.entityId || ''),
            displayName: mt.displayName || '',
            username: mt.username || '',
            avatarUrl: mt.avatarUrl || '',
            isVerified: Boolean(mt.isVerified),
            x: typeof mt.x === 'number' ? mt.x : 50,
            y: typeof mt.y === 'number' ? mt.y : 50,
            scale: typeof mt.scale === 'number' ? mt.scale : 1,
            rotation: typeof mt.rotation === 'number' ? mt.rotation : 0,
            styleVariant: mt.styleVariant || 'glass-dark',
            isVisible: mt.isVisible !== false,
            approvalStatus: mt.approvalStatus || 'approved',
          }));
      })(),
      likesCount: Number(p.likesCount || 0),
      commentsCount: Number(p.commentsCount || 0),
      sharesCount: Number(p.sharesCount || 0),
      bookmarksCount: Number(p.bookmarksCount || 0),
      likedByMe: likedSet.has(id),
      bookmarkedByMe: savedSet.has(id),
      approvalStatus: p.approvalStatus || 'APPROVED',
      rejectionReason: p.rejectionReason || '',
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  });
}

// Helper search options for tagging Tournaments, Academies, Teams, Players in Post/Huddle composer
router.get('/community/entity-options', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const q = sanitizeText(req.query.q, 60);
    const regex = q ? new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : null;

    const [tournaments, academies, teams, players] = await Promise.all([
      Tournament.find(
        regex ? { isPublished: true, name: regex } : { isPublished: true }
      )
        .select('name sportType location status logoUrl')
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
      Academy.find(
        regex
          ? { approvalStatus: 'APPROVED', name: regex }
          : { approvalStatus: 'APPROVED' }
      )
        .select('name city state logoUrl')
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
      Team.find(
        regex ? { name: regex, status: { $ne: 'DELETED' } } : { status: { $ne: 'DELETED' } }
      )
        .select('name shortName sportType city logoUrl')
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
      Player.find(regex ? { name: regex } : {})
        .select('name sportType role avatarUrl jerseyNumber')
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
    ]);

    res.json({
      tournaments: tournaments.map((t: any) => ({ ...t, id: String(t._id) })),
      academies: academies.map((a: any) => ({ ...a, id: String(a._id) })),
      teams: teams.map((t: any) => ({ ...t, id: String(t._id) })),
      players: players.map((p: any) => ({ ...p, id: String(p._id) })),
    });
  } catch (err) {
    console.error('[Community] entity-options error:', err);
    res.status(500).json({ message: 'Failed to load entity options.' });
  }
});

// Unified real-DB search for universal sports entity tagging (Users, Players, Teams, Tournaments, Academies, Matches)
router.get('/community/entity-search', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const q = sanitizeText(req.query.q, 60);
    const category = String(req.query.category || 'all').trim().toLowerCase();
    const limit = Math.min(20, Math.max(4, Number(req.query.limit) || 12));
    const perBucket = category === 'all' ? Math.max(3, Math.ceil(limit / 4)) : limit;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = escaped ? new RegExp(escaped, 'i') : null;

    const viewerId = String(req.user!._id);
    const viewerDoc: any = await User.findById(viewerId).select('blockedUserIds').lean();
    const blockedByMe = new Set<string>((viewerDoc?.blockedUserIds || []).map(String));
    const reverseBlocks = await User.find({ blockedUserIds: viewerId }).select('_id').lean();
    for (const rb of reverseBlocks) blockedByMe.add(String((rb as any)._id));

    const wantAll = category === 'all' || !VALID_TAG_ENTITY_TYPES.has(category as SocialTagEntityType);
    const want = (t: SocialTagEntityType) => wantAll || category === t;

    const [users, players, teams, tournaments, academies, matches] = await Promise.all([
      want('user')
        ? User.find({
            isActive: true,
            _id: { $ne: req.user!._id },
            ...(regex
              ? { $or: [{ name: regex }, { username: regex }, { usernameNormalized: regex }] }
              : {}),
          })
            .select('name username avatarUrl city favoriteSport isPrivateProfile suspendedUntil')
            .sort({ createdAt: -1 })
            .limit(perBucket + 6)
            .lean()
        : [],
      want('player')
        ? PlayerProfile.find({
            approvalStatus: 'APPROVED',
            ...(regex ? { $or: [{ fullName: regex }, { uniquePlayerId: regex }, { city: regex }] } : {}),
          })
            .select('userId fullName uniquePlayerId profilePhotoUrl city state approvalStatus')
            .sort({ createdAt: -1 })
            .limit(perBucket)
            .lean()
        : [],
      want('team')
        ? Team.find({
            status: { $ne: 'DELETED' },
            ...(regex ? { $or: [{ name: regex }, { shortName: regex }, { city: regex }] } : {}),
          })
            .select('name shortName sportType city logoUrl')
            .sort({ createdAt: -1 })
            .limit(perBucket)
            .lean()
        : [],
      want('tournament')
        ? Tournament.find({
            isPublished: true,
            approvalStatus: 'APPROVED',
            ...(regex ? { $or: [{ name: regex }, { location: regex }, { sportType: regex }] } : {}),
          })
            .select('name sportType location status logoUrl')
            .sort({ createdAt: -1 })
            .limit(perBucket)
            .lean()
        : [],
      want('academy')
        ? Academy.find({
            approvalStatus: 'APPROVED',
            ...(regex ? { $or: [{ name: regex }, { city: regex }, { state: regex }] } : {}),
          })
            .select('name city state logoUrl coverImageUrl')
            .sort({ createdAt: -1 })
            .limit(perBucket)
            .lean()
        : [],
      want('match')
        ? LiveStream.find(
            regex
              ? {
                  $or: [
                    { matchTitle: regex },
                    { teamAName: regex },
                    { teamBName: regex },
                    { tournamentName: regex },
                  ],
                }
              : {}
          )
            .select('matchTitle teamAName teamBName teamALogo gameName status tournamentName')
            .sort({ status: -1, createdAt: -1 })
            .limit(perBucket)
            .lean()
        : [],
    ]);

    const results: Array<{
      key: string;
      entityType: SocialTagEntityType;
      entityId: string;
      displayName: string;
      username: string;
      subtitle: string;
      avatarUrl: string;
      isVerified: boolean;
    }> = [];

    for (const u of users as any[]) {
      const uid = String(u._id);
      if (blockedByMe.has(uid)) continue;
      if (u.suspendedUntil && new Date(u.suspendedUntil).getTime() > Date.now()) continue;
      results.push({
        key: `user:${uid}`,
        entityType: 'user',
        entityId: uid,
        displayName: u.name || u.username || 'Athlete',
        username: u.username || '',
        subtitle: u.username ? `@${u.username}${u.city ? ` · ${u.city}` : ''}` : u.favoriteSport || 'User',
        avatarUrl: u.avatarUrl || '',
        isVerified: false,
      });
    }

    for (const p of players as any[]) {
      const pid = String(p._id);
      results.push({
        key: `player:${pid}`,
        entityType: 'player',
        entityId: pid,
        displayName: p.fullName || 'Player',
        username: p.uniquePlayerId || '',
        subtitle: `Verified Player${p.city ? ` · ${p.city}` : ''}`,
        avatarUrl: p.profilePhotoUrl || '',
        isVerified: p.approvalStatus === 'APPROVED',
      });
    }

    for (const tm of teams as any[]) {
      const tid = String(tm._id);
      results.push({
        key: `team:${tid}`,
        entityType: 'team',
        entityId: tid,
        displayName: tm.name || tm.shortName || 'Team',
        username: '',
        subtitle: `Team${tm.sportType ? ` · ${tm.sportType}` : ''}${tm.city ? ` · ${tm.city}` : ''}`,
        avatarUrl: tm.logoUrl || '',
        isVerified: false,
      });
    }

    for (const tr of tournaments as any[]) {
      const trId = String(tr._id);
      results.push({
        key: `tournament:${trId}`,
        entityType: 'tournament',
        entityId: trId,
        displayName: tr.name || 'Tournament',
        username: '',
        subtitle: `Tournament${tr.sportType ? ` · ${tr.sportType}` : ''}${tr.location ? ` · ${tr.location}` : ''}`,
        avatarUrl: tr.logoUrl || '',
        isVerified: true,
      });
    }

    for (const ac of academies as any[]) {
      const acId = String(ac._id);
      results.push({
        key: `academy:${acId}`,
        entityType: 'academy',
        entityId: acId,
        displayName: ac.name || 'Academy',
        username: '',
        subtitle: `Academy${ac.city ? ` · ${ac.city}` : ''}`,
        avatarUrl: ac.logoUrl || ac.coverImageUrl || '',
        isVerified: true,
      });
    }

    for (const m of matches as any[]) {
      const mid = String(m._id);
      const label =
        m.matchTitle || `${m.teamAName || 'Team A'} vs ${m.teamBName || 'Team B'}`;
      results.push({
        key: `match:${mid}`,
        entityType: 'match',
        entityId: mid,
        displayName: label,
        username: '',
        subtitle: `Match${m.status ? ` · ${m.status}` : ''}${m.gameName ? ` · ${m.gameName}` : ''}`,
        avatarUrl: m.teamALogo || '',
        isVerified: m.status === 'LIVE',
      });
    }

    res.json({
      query: q,
      category,
      results: results.slice(0, limit * 2),
    });
  } catch (err) {
    console.error('[Community] entity-search error:', err);
    res.status(500).json({ message: 'Failed to search sports entities.' });
  }
});

// List Community Updates Feed
export async function checkAuthorPostAccess(
  authorUserId: string,
  viewerId: string
): Promise<'ok' | 'not_found' | 'forbidden'> {
  if (!mongoose.Types.ObjectId.isValid(authorUserId)) return 'not_found';
  const author: any = await User.findById(authorUserId)
    .select('isPrivateProfile isActive suspendedUntil blockedUserIds')
    .lean();
  if (!author || !author.isActive) return 'not_found';
  if (
    author.suspendedUntil &&
    new Date(author.suspendedUntil).getTime() > Date.now() &&
    viewerId !== authorUserId
  ) {
    return 'not_found';
  }
  if (viewerId && viewerId !== authorUserId) {
    const viewerDoc: any = await User.findById(viewerId)
      .select('blockedUserIds')
      .lean();
    const blocked =
      (author.blockedUserIds || []).some((id: any) => String(id) === viewerId) ||
      (viewerDoc?.blockedUserIds || []).some((id: any) => String(id) === authorUserId);
    if (blocked) return 'forbidden';
  }
  if (author.isPrivateProfile && viewerId !== authorUserId) {
    const follows = viewerId
      ? await UserFollow.findOne({
          followerUserId: viewerId,
          followingUserId: authorUserId,
          status: 'ACCEPTED',
        })
          .select('_id')
          .lean()
      : null;
    if (!follows) return 'forbidden';
  }
  return 'ok';
}

router.get('/community/posts', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const viewerId = req.user ? String(req.user._id) : '';
    const category = sanitizeText(req.query.category, 40);
    const sportType = sanitizeText(req.query.sportType, 40);
    const authorId = sanitizeText(req.query.authorId, 40);
    const entityType = sanitizeText(req.query.entityType, 30);
    const entityId = sanitizeText(req.query.entityId, 40);
    const followingOnly = req.query.followingOnly === 'true';
    const prioritizeFollowing = req.query.prioritizeFollowing === 'true';
    const includeDiscovery = req.query.includeDiscovery === 'true';
    const savedOnly = req.query.savedOnly === 'true';
    const sortMode = req.query.sort === 'popular' ? 'popular' : 'recent';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(30, Math.max(5, Number(req.query.limit) || 12));

    const includeOwnPending =
      Boolean(viewerId && authorId && authorId === viewerId && req.query.includePending === 'true');
    const filter: Record<string, any> = {
      isDeleted: { $ne: true },
      isHidden: { $ne: true },
      ...(includeOwnPending ? {} : { approvalStatus: { $nin: ['PENDING', 'REJECTED'] } }),
    };

    if (category && VALID_POST_CATEGORIES.has(category as SocialPostCategory)) {
      filter.category = category;
    }
    if (sportType && sportType !== 'All') {
      filter.sportType = sportType;
    }
    if (authorId && mongoose.Types.ObjectId.isValid(authorId)) {
      const access = await checkAuthorPostAccess(authorId, viewerId);
      if (access !== 'ok') {
        res.json({ posts: [], total: 0, page, hasMore: false });
        return;
      }
      filter.authorUserId = authorId;
    }
    if (entityId && mongoose.Types.ObjectId.isValid(entityId)) {
      if (entityType === 'tournament') filter.linkedTournamentId = entityId;
      else if (entityType === 'academy') filter.linkedAcademyId = entityId;
      else if (entityType === 'team') filter.linkedTeamId = entityId;
      else if (entityType === 'player') filter.linkedPlayerId = entityId;
    }

    let acceptedFollowingIds: Set<string> = new Set();
    let blockedSet = new Set<string>();
    if (viewerId) {
      const [follows, viewerDoc, reverseBlocks] = await Promise.all([
        UserFollow.find({ followerUserId: viewerId, status: 'ACCEPTED' })
          .select('followingUserId')
          .lean(),
        User.findById(viewerId).select('blockedUserIds mutedUserIds').lean(),
        User.find({ blockedUserIds: viewerId }).select('_id').lean(),
      ]);
      acceptedFollowingIds = new Set(follows.map((f: any) => String(f.followingUserId)));
      for (const b of viewerDoc?.blockedUserIds || []) blockedSet.add(String(b));
      for (const m of viewerDoc?.mutedUserIds || []) blockedSet.add(String(m));
      for (const rb of reverseBlocks) blockedSet.add(String((rb as any)._id));
    }

    if (savedOnly) {
      if (!viewerId) {
        res.json({ posts: [], total: 0, page, hasMore: false });
        return;
      }
      const bookmarks = await PostBookmark.find({ userId: viewerId }).select('postId').lean();
      const savedPostIds = bookmarks.map((b: any) => String(b.postId));
      if (savedPostIds.length === 0) {
        res.json({ posts: [], total: 0, page, hasMore: false });
        return;
      }
      filter._id = { $in: savedPostIds };
    }

    if (followingOnly && !includeDiscovery) {
      if (!viewerId) {
        res.json({ posts: [], total: 0, page, hasMore: false, followedPostsCount: 0 });
        return;
      }
      const targetAuthors = Array.from(new Set([...acceptedFollowingIds, viewerId]));
      filter.authorUserId = { $in: targetAuthors };
    }

    // Fetch posts and apply privacy + block filtering in JS for 100% SQLite/Mongo parity
    const rawPosts = await SocialPost.find(filter)
      .sort(sortMode === 'popular' ? { likesCount: -1, createdAt: -1 } : { createdAt: -1 })
      .limit(300)
      .lean();

    const uniqueAuthors = Array.from(
      new Set(rawPosts.map((p: any) => String(p.authorUserId)))
    );
    const authorPrivacyDocs = uniqueAuthors.length
      ? await User.find({ _id: { $in: uniqueAuthors } })
          .select('isPrivateProfile isActive suspendedUntil')
          .lean()
      : [];
    const authorAccessMap = new Map<string, any>(
      authorPrivacyDocs.map((u: any) => [String(u._id), u])
    );

    const visiblePosts = rawPosts.filter((p: any) => {
      const aid = String(p.authorUserId);
      if (blockedSet.has(aid)) return false;
      const authorMeta = authorAccessMap.get(aid);
      if (!authorMeta || !authorMeta.isActive) return false;
      if (
        authorMeta.suspendedUntil &&
        new Date(authorMeta.suspendedUntil).getTime() > Date.now() &&
        aid !== viewerId
      ) {
        return false;
      }
      if (
        authorMeta.isPrivateProfile &&
        aid !== viewerId &&
        !acceptedFollowingIds.has(aid)
      ) {
        return false;
      }
      return true;
    });

    const shouldPrioritizeFollowing = Boolean(
      viewerId &&
        !authorId &&
        !savedOnly &&
        (prioritizeFollowing || (followingOnly && includeDiscovery))
    );

    let orderedPosts = visiblePosts;
    let followedPostsCount = visiblePosts.length;
    if (shouldPrioritizeFollowing) {
      const followedBucket: any[] = [];
      const discoveryBucket: any[] = [];
      for (const p of visiblePosts) {
        const aid = String(p.authorUserId);
        if (aid === viewerId || acceptedFollowingIds.has(aid)) {
          followedBucket.push(p);
        } else {
          discoveryBucket.push(p);
        }
      }
      followedPostsCount = followedBucket.length;
      orderedPosts = [...followedBucket, ...discoveryBucket];
    }

    const total = orderedPosts.length;
    const startIdx = (page - 1) * limit;
    const slice = orderedPosts.slice(startIdx, startIdx + limit);
    const hydrated = await hydratePosts(slice, viewerId);
    const responsePosts = shouldPrioritizeFollowing
      ? hydrated.map((p: any) => {
          const aid = String(p.authorUserId || p.author?.id || '');
          const isSuggested = Boolean(
            aid && aid !== viewerId && !acceptedFollowingIds.has(aid)
          );
          return { ...p, isSuggested };
        })
      : hydrated;

    res.json({
      posts: responsePosts,
      total,
      page,
      hasMore: startIdx + slice.length < total,
      ...(shouldPrioritizeFollowing ? { followedPostsCount } : {}),
    });
  } catch (err) {
    console.error('[Community] List posts error:', err);
    res.status(500).json({ message: 'Failed to load updates feed.' });
  }
});

// Single Post Detail
router.get('/community/posts/:id', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }

    const post: any = await SocialPost.findById(postId).lean();
    if (!post || post.isDeleted || post.isHidden) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }

    const viewerId = req.user ? String(req.user._id) : '';
    const isAuthorOrMod =
      (viewerId && viewerId === String(post.authorUserId)) ||
      Boolean(req.user && ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(req.user.role));
    if (
      (post.approvalStatus === 'PENDING' || post.approvalStatus === 'REJECTED') &&
      !isAuthorOrMod
    ) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    const access = await checkAuthorPostAccess(String(post.authorUserId), viewerId);
    if (access === 'not_found') {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This account is private.' });
      return;
    }

    const [hydrated] = await hydratePosts([post], viewerId);
    res.json({ post: hydrated });
  } catch (err) {
    console.error('[Community] Get post error:', err);
    res.status(500).json({ message: 'Failed to load post.' });
  }
});

// Create Post (+ notify followers & mentioned users in real time)
// Validate & return reshare info for "Share Post to Story"
router.get(
  '/community/posts/:id/reshare-info',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const postId = String(req.params.id || '').trim();
      if (!mongoose.Types.ObjectId.isValid(postId)) {
        res.status(404).json({ message: 'This post is no longer available.', deleted: true });
        return;
      }
      const post: any = await SocialPost.findById(postId).lean();
      if (!post || post.isDeleted || post.isHidden || post.approvalStatus === 'REJECTED') {
        res.status(404).json({ message: 'This post is no longer available.', deleted: true });
        return;
      }
      const viewerId = String(req.user!._id);
      const authorId = String(post.authorUserId);
      const author: any = await User.findById(authorId)
        .select('name username avatarUrl isActive isPrivateProfile blockedUserIds suspendedUntil')
        .lean();
      if (
        !author ||
        !author.isActive ||
        (author.suspendedUntil && new Date(author.suspendedUntil).getTime() > Date.now())
      ) {
        res.status(404).json({ message: 'This post is no longer available.', deleted: true });
        return;
      }
      if (viewerId !== authorId) {
        if (post.allowShareToStory === false) {
          res.status(403).json({
            message: 'The creator has turned off story sharing for this post.',
            restricted: true,
          });
          return;
        }
        const viewerDoc: any = await User.findById(viewerId).select('blockedUserIds').lean();
        const blocked =
          (author.blockedUserIds || []).some((id: any) => String(id) === viewerId) ||
          (viewerDoc?.blockedUserIds || []).some((id: any) => String(id) === authorId);
        if (blocked) {
          res.status(403).json({ message: 'You cannot share this post.', restricted: true });
          return;
        }
        if (author.isPrivateProfile) {
          const follow = await UserFollow.findOne({
            followerUserId: viewerId,
            followingUserId: authorId,
            status: 'ACCEPTED',
          }).lean();
          if (!follow) {
            res.status(403).json({
              message: 'Cannot share a private post you do not follow.',
              restricted: true,
            });
            return;
          }
        }
      }
      const firstMedia =
        Array.isArray(post.mediaItems) && post.mediaItems.length > 0 ? post.mediaItems[0] : null;
      const mediaType: 'image' | 'video' | 'text' = firstMedia
        ? firstMedia.type === 'video'
          ? 'video'
          : 'image'
        : 'text';
      res.json({
        post: {
          id: String(post._id),
          mediaType,
          mediaUrl: firstMedia?.url || '',
          thumbnailUrl:
            firstMedia?.thumbnailUrl ||
            (firstMedia?.type === 'video' ? deriveServerVideoThumbnailUrl(firstMedia.url) : firstMedia?.url || ''),
          caption: String(post.caption || ''),
          sportType: String(post.sportType || ''),
          creatorUserId: authorId,
          creatorName: String(author.name || 'Athlete'),
          creatorUsername: String(author.username || ''),
          creatorAvatarUrl: String(author.avatarUrl || ''),
          createdAt: post.createdAt,
        },
      });
    } catch (err) {
      console.error('[Community] Post reshare-info error:', err);
      res.status(500).json({ message: 'Failed to load post sharing info.' });
    }
  }
);

router.post('/community/posts', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const rawCategory = String(req.body.category || 'SPORTS_POST').trim().toUpperCase();
    const category: SocialPostCategory = VALID_POST_CATEGORIES.has(rawCategory as SocialPostCategory)
      ? (rawCategory as SocialPostCategory)
      : 'SPORTS_POST';

    const caption = sanitizeText(req.body.caption, 2200);
    const sportType = sanitizeText(req.body.sportType, 50);
    const location = sanitizeText(req.body.location, 140);

    const mediaCheck = sanitizeMediaItems(req.body.mediaItems);
    if (!mediaCheck.valid) {
      res.status(400).json({ message: mediaCheck.error || 'Invalid media items.' });
      return;
    }

    const linkedTournamentId =
      req.body.linkedTournamentId && mongoose.Types.ObjectId.isValid(String(req.body.linkedTournamentId))
        ? String(req.body.linkedTournamentId)
        : null;
    const linkedAcademyId =
      req.body.linkedAcademyId && mongoose.Types.ObjectId.isValid(String(req.body.linkedAcademyId))
        ? String(req.body.linkedAcademyId)
        : null;
    const linkedTeamId =
      req.body.linkedTeamId && mongoose.Types.ObjectId.isValid(String(req.body.linkedTeamId))
        ? String(req.body.linkedTeamId)
        : null;
    const linkedPlayerId =
      req.body.linkedPlayerId && mongoose.Types.ObjectId.isValid(String(req.body.linkedPlayerId))
        ? String(req.body.linkedPlayerId)
        : null;
    const linkedPlayerProfileId =
      req.body.linkedPlayerProfileId &&
      mongoose.Types.ObjectId.isValid(String(req.body.linkedPlayerProfileId))
        ? String(req.body.linkedPlayerProfileId)
        : null;

    if (
      !caption &&
      mediaCheck.items.length === 0 &&
      !linkedTournamentId &&
      !linkedAcademyId &&
      !linkedTeamId &&
      !linkedPlayerId &&
      !linkedPlayerProfileId
    ) {
      res.status(400).json({ message: 'Please add a caption, photo/video, or linked sports update.' });
      return;
    }

    const hashtags = extractHashtags(caption);
    const mentionedHandles = extractMentions(caption);
    const explicitTagIds = Array.isArray(req.body.taggedUserIds)
      ? Array.from(
          new Set(
            req.body.taggedUserIds
              .map((id: any) => String(id || '').trim())
              .filter((id: string) => mongoose.Types.ObjectId.isValid(id) && id !== String(user._id))
          )
        ).slice(0, 20)
      : [];
    const tagOrClauses: any[] = [];
    if (mentionedHandles.length > 0) {
      tagOrClauses.push({ usernameNormalized: { $in: mentionedHandles } });
    }
    if (explicitTagIds.length > 0) {
      tagOrClauses.push({ _id: { $in: explicitTagIds } });
    }
    let mentionUsers: any[] = [];
    if (tagOrClauses.length > 0) {
      mentionUsers = await User.find({
        $or: tagOrClauses,
        isActive: true,
        _id: { $ne: user._id },
      })
        .select('_id username')
        .limit(20)
        .lean();
    }

    const tournamentMeta =
      req.body.tournamentMeta && typeof req.body.tournamentMeta === 'object'
        ? {
            pamphletTitle: sanitizeText(req.body.tournamentMeta.pamphletTitle, 160),
            scheduleSummary: sanitizeText(req.body.tournamentMeta.scheduleSummary, 400),
            registrationNote: sanitizeText(req.body.tournamentMeta.registrationNote, 240),
            matchDate: sanitizeText(req.body.tournamentMeta.matchDate, 80),
            city: sanitizeText(req.body.tournamentMeta.city, 100),
          }
        : undefined;

    const promoted = await promotePostVideosToSkills({
      authorUserId: String(user._id),
      caption,
      sportType,
      mediaItems: mediaCheck.items,
    });

    const captionMentions = sanitizeCaptionMentions(req.body.captionMentions);
    const mediaTags = sanitizeMediaTags(
      req.body.mediaTags,
      user._id,
      Math.max(0, promoted.mediaItems.length - 1)
    );
    const showMediaTags = req.body.showMediaTags !== false;
    const allowShareToStory = req.body.allowShareToStory !== false;

    const rawUnionUserIds = new Set<string>(explicitTagIds);
    for (const cm of captionMentions) {
      if (cm.entityType === 'user' && mongoose.Types.ObjectId.isValid(cm.entityId) && cm.entityId !== String(user._id)) {
        rawUnionUserIds.add(cm.entityId);
      }
    }
    for (const mt of mediaTags) {
      if (mt.entityType === 'user' && mongoose.Types.ObjectId.isValid(mt.entityId) && mt.entityId !== String(user._id)) {
        rawUnionUserIds.add(mt.entityId);
      }
    }

    const eligibleMentions = await resolveEligibleMentionUsers({
      authorUserId: String(user._id),
      handles: mentionedHandles,
      explicitUserIds: Array.from(rawUnionUserIds),
      limit: 20,
    });
    const taggedUserIdSet = new Set<string>(eligibleMentions.map((m) => String(m._id)));

    const created: any = await SocialPost.create({
      authorUserId: user._id,
      category,
      sportType,
      caption,
      location,
      mediaItems: promoted.mediaItems,
      linkedTournamentId,
      linkedAcademyId,
      linkedTeamId,
      linkedPlayerId,
      linkedPlayerProfileId,
      tournamentMeta,
      taggedUserIds: Array.from(taggedUserIdSet).map((id) => new mongoose.Types.ObjectId(id)),
      captionMentions,
      mediaTags,
      showMediaTags,
      allowShareToStory,
      hashtags,
      approvalStatus: 'APPROVED',
    });

    const isPrivateAuthor = Boolean((user as any).isPrivateProfile);
    if (promoted.createdReelIds.length > 0 && !isPrivateAuthor) {
      void (async () => {
        try {
          const createdReels = await Reel.find({
            _id: { $in: promoted.createdReelIds },
            isDeleted: { $ne: true },
          }).lean();
          const hydratedReels = await hydrateReels(createdReels, String(user._id));
          for (const hr of hydratedReels) {
            emitCommunityEvent('community:reel:created', { reel: hr, isPrivateAuthor: false });
          }
        } catch {
          // ignore
        }
      })();
    }

    const plain = created.toObject ? created.toObject() : created;
    const [hydrated] = await hydratePosts([plain], String(user._id));
    const authorId = String(user._id);
    const postId = String(created._id);

    emitCommunityEvent(
      'community:post:approved',
      isPrivateAuthor
        ? { postId, authorUserId: authorId, isPrivateAuthor: true }
        : { post: hydrated, postId, authorUserId: authorId, isPrivateAuthor: false }
    );

    // Dispatch mention & follower notifications immediately on publish
    void (async () => {
      try {
        const authorDoc: any = await User.findById(authorId)
          .select('name username isActive')
          .lean();
        if (!authorDoc || !authorDoc.isActive) return;

        const authorHandle = authorDoc.username ? `@${authorDoc.username}` : authorDoc.name;
        const preview = caption
          ? String(caption).slice(0, 90)
          : `Shared a new ${String(category || 'sports_post')
              .replace(/_/g, ' ')
              .toLowerCase()}`;

        const mentionedIds = new Set<string>(eligibleMentions.map((m) => String(m._id)));
        if (eligibleMentions.length > 0) {
          await dispatchPostMentionDmAndNotify({
            post: plain,
            author: {
              _id: authorId,
              name: authorDoc.name,
              username: authorDoc.username,
              avatarUrl: (user as any).avatarUrl || '',
              isPrivateProfile: isPrivateAuthor,
            },
            mentionedUsers: eligibleMentions,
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
        console.warn('[Community] Post publish notification dispatch warning:', err);
      }
    })();

    res.status(201).json({
      post: hydrated,
      message: 'Post published live!',
    });
  } catch (err) {
    console.error('[Community] Create post error:', err);
    res.status(500).json({ message: 'Failed to publish post.' });
  }
});

// Edit own post
router.patch('/community/posts/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id || '').trim();
    const post: any = mongoose.Types.ObjectId.isValid(postId)
      ? await SocialPost.findById(postId)
      : null;
    if (!post || post.isDeleted) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    if (String(post.authorUserId) !== String(req.user!._id)) {
      res.status(403).json({ message: 'You can only edit your own posts.' });
      return;
    }

    const prevMediaItems = Array.isArray(post.mediaItems)
      ? post.mediaItems.map((m: any) => ({
          url: m?.url,
          publicId: m?.publicId,
          resourceType: m?.resourceType,
          type: m?.type,
        }))
      : [];

    if (req.body.caption !== undefined) {
      post.caption = sanitizeText(req.body.caption, 2200);
      post.hashtags = extractHashtags(post.caption);
    }
    if (req.body.mediaItems !== undefined) {
      const mediaCheck = sanitizeMediaItems(req.body.mediaItems);
      if (!mediaCheck.valid) {
        res.status(400).json({ message: mediaCheck.error || 'Invalid post media.' });
        return;
      }
      const hasSharedRef = Boolean(
        post.sharedMatchStreamId ||
          post.sharedTournamentId ||
          post.sharedAcademyId ||
          post.sharedTeamId ||
          post.sharedPlayerId
      );
      if (!post.caption && mediaCheck.items.length === 0 && !hasSharedRef) {
        res.status(400).json({ message: 'Post must have a caption, media, or shared card.' });
        return;
      }
      const promoted = await promotePostVideosToSkills({
        authorUserId: String(post.authorUserId),
        caption: post.caption || '',
        sportType: post.sportType || '',
        mediaItems: mediaCheck.items,
      });
      post.mediaItems = promoted.mediaItems;
    }
    if (req.body.location !== undefined) {
      post.location = sanitizeText(req.body.location, 140);
    }
    if (req.body.sportType !== undefined) {
      post.sportType = sanitizeText(req.body.sportType, 50);
    }
    if (
      typeof req.body.category === 'string' &&
      VALID_POST_CATEGORIES.has(req.body.category.toUpperCase() as SocialPostCategory)
    ) {
      post.category = req.body.category.toUpperCase() as SocialPostCategory;
    }
    if (req.body.tournamentMeta && typeof req.body.tournamentMeta === 'object') {
      post.tournamentMeta = {
        pamphletTitle: sanitizeText(req.body.tournamentMeta.pamphletTitle, 160),
        scheduleSummary: sanitizeText(req.body.tournamentMeta.scheduleSummary, 400),
        registrationNote: sanitizeText(req.body.tournamentMeta.registrationNote, 240),
        matchDate: sanitizeText(req.body.tournamentMeta.matchDate, 80),
        city: sanitizeText(req.body.tournamentMeta.city, 100),
      };
    }
    const prevTaggedIds = new Set<string>(
      (Array.isArray(post.taggedUserIds) ? post.taggedUserIds : []).map((id: any) => String(id))
    );
    let newlyAddedMentions: Array<{ _id: any; name: string; username: string; avatarUrl: string }> = [];
    let removedMentionIds: string[] = [];

    if (
      req.body.taggedUserIds !== undefined ||
      req.body.caption !== undefined ||
      req.body.captionMentions !== undefined ||
      req.body.mediaTags !== undefined
    ) {
      const captionHandles = extractMentions(post.caption || '');
      const baseIds = new Set<string>(
        Array.isArray(req.body.taggedUserIds)
          ? req.body.taggedUserIds
              .map((id: any) => String(id || '').trim())
              .filter((id: string) => mongoose.Types.ObjectId.isValid(id) && id !== String(post.authorUserId))
          : (Array.isArray(post.taggedUserIds) ? post.taggedUserIds.map(String) : []).filter(
              (id: string) => mongoose.Types.ObjectId.isValid(id) && id !== String(post.authorUserId)
            )
      );
      if (Array.isArray(req.body.captionMentions)) {
        for (const cm of sanitizeCaptionMentions(req.body.captionMentions)) {
          if (cm.entityType === 'user' && mongoose.Types.ObjectId.isValid(cm.entityId)) {
            baseIds.add(cm.entityId);
          }
        }
      }
      if (Array.isArray(req.body.mediaTags)) {
        for (const mt of sanitizeMediaTags(
          req.body.mediaTags,
          req.user!._id,
          Math.max(0, (Array.isArray(post.mediaItems) ? post.mediaItems.length : 1) - 1)
        )) {
          if (mt.entityType === 'user' && mongoose.Types.ObjectId.isValid(mt.entityId)) {
            baseIds.add(mt.entityId);
          }
        }
      }
      const nextEligible = await resolveEligibleMentionUsers({
        authorUserId: String(post.authorUserId),
        handles: captionHandles,
        explicitUserIds: Array.from(baseIds),
        limit: 20,
      });
      const nextSet = new Set<string>(nextEligible.map((u) => String(u._id)));
      newlyAddedMentions = nextEligible.filter((u) => !prevTaggedIds.has(String(u._id)));
      removedMentionIds = Array.from(prevTaggedIds).filter((id) => !nextSet.has(id));
      post.taggedUserIds = nextEligible.map((u) => u._id);
    }
    if (req.body.captionMentions !== undefined) {
      post.captionMentions = sanitizeCaptionMentions(req.body.captionMentions);
    }
    if (req.body.mediaTags !== undefined) {
      post.mediaTags = sanitizeMediaTags(
        req.body.mediaTags,
        req.user!._id,
        Math.max(0, (Array.isArray(post.mediaItems) ? post.mediaItems.length : 1) - 1)
      );
      post.markModified?.('mediaTags');
    }
    if (typeof req.body.showMediaTags === 'boolean') {
      post.showMediaTags = req.body.showMediaTags;
    }
    if (typeof req.body.allowShareToStory === 'boolean') {
      post.allowShareToStory = req.body.allowShareToStory;
    }

    await post.save();
    if (req.body.mediaItems !== undefined) {
      await cleanupRemovedOrReplacedMediaItems(prevMediaItems, post.mediaItems || []).catch(
        () => {}
      );
    }
    const plain = post.toObject ? post.toObject() : post;
    if (newlyAddedMentions.length > 0) {
      void dispatchPostMentionDmAndNotify({
        post: plain,
        author: {
          _id: req.user!._id,
          name: req.user!.name,
          username: (req.user as any).username || '',
          avatarUrl: (req.user as any).avatarUrl || '',
          isPrivateProfile: Boolean((req.user as any).isPrivateProfile),
        },
        mentionedUsers: newlyAddedMentions,
      });
    }
    if (removedMentionIds.length > 0) {
      void notifyContentAvailabilityChanged({
        contentType: 'post',
        contentId: postId,
        status: 'mention_removed',
        removedMentionUserIds: removedMentionIds,
      });
    }
    const [hydrated] = await hydratePosts([plain], String(req.user!._id));
    emitCommunityEvent('community:post:updated', { postId, post: hydrated });
    res.json({ post: hydrated });
  } catch (err) {
    console.error('[Community] Update post error:', err);
    res.status(500).json({ message: 'Failed to update post.' });
  }
});

// Author-only: toggle individual media tag visibility OR hide/show all media tags combined
router.patch(
  '/community/posts/:id/tags-visibility',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const postId = String(req.params.id || '').trim();
      const post: any = mongoose.Types.ObjectId.isValid(postId)
        ? await SocialPost.findById(postId)
        : null;
      if (!post || post.isDeleted) {
        res.status(404).json({ message: 'Post not found.' });
        return;
      }
      if (String(post.authorUserId) !== String(req.user!._id)) {
        res.status(403).json({ message: 'Only the post author can manage media tag visibility.' });
        return;
      }

      const action = typeof req.body.action === 'string' ? req.body.action.trim() : '';
      const tagId = typeof req.body.tagId === 'string' ? req.body.tagId.trim() : '';
      const nextTags = Array.isArray(post.mediaTags)
        ? post.mediaTags.map((t: any) => (t.toObject ? t.toObject() : { ...t }))
        : [];
      let nextShowAll = post.showMediaTags !== false;
      let changed = false;

      if (action === 'hide_all' || action === 'show_all') {
        const flag = action === 'show_all';
        nextShowAll = flag;
        for (const t of nextTags) t.isVisible = flag;
        changed = true;
      } else {
        if (typeof req.body.showMediaTags === 'boolean') {
          nextShowAll = req.body.showMediaTags;
          changed = true;
        }
        if (tagId && typeof req.body.isVisible === 'boolean') {
          for (const t of nextTags) {
            if (String(t.id) === tagId) {
              t.isVisible = req.body.isVisible;
              if (req.body.isVisible && !nextShowAll) {
                nextShowAll = true;
              }
              changed = true;
            }
          }
        }
      }

      if (!changed) {
        res.status(400).json({ message: 'No valid tag visibility update provided.' });
        return;
      }

      post.showMediaTags = nextShowAll;
      post.mediaTags = nextTags;
      post.markModified?.('mediaTags');
      await post.save();

      const plain = post.toObject ? post.toObject() : post;
      const [hydrated] = await hydratePosts([plain], String(req.user!._id));
      const postAuthor: any = await User.findById(post.authorUserId)
        .select('isPrivateProfile')
        .lean();
      if (!postAuthor?.isPrivateProfile) {
        emitCommunityEvent('community:post:updated', { postId: String(post._id), post: hydrated });
      }
      res.json({ ok: true, post: hydrated });
    } catch (err) {
      console.error('[Community] Tag visibility update error:', err);
      res.status(500).json({ message: 'Failed to update media tag visibility.' });
    }
  }
);

// Delete own post (or moderator/admin) + clean up cloud media
router.delete('/community/posts/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id || '').trim();
    const post: any = mongoose.Types.ObjectId.isValid(postId)
      ? await SocialPost.findById(postId)
      : null;
    if (!post || post.isDeleted) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    const isOwner = String(post.authorUserId) === String(req.user!._id);
    const isMod = ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(req.user!.role);
    if (!isOwner && !isMod) {
      res.status(403).json({ message: 'Forbidden: cannot delete another user post.' });
      return;
    }

    post.isDeleted = true;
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

    emitCommunityEvent('community:post:deleted', { postId });
    void notifyContentAvailabilityChanged({
      contentType: 'post',
      contentId: postId,
      status: 'deleted',
    });
    res.json({ ok: true, id: postId });
  } catch (err) {
    console.error('[Community] Delete post error:', err);
    res.status(500).json({ message: 'Failed to delete post.' });
  }
});

// Like / Unlike post
router.post('/community/posts/:id/like', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id || '').trim();
    const userId = String(req.user!._id);
    const post: any = mongoose.Types.ObjectId.isValid(postId)
      ? await SocialPost.findById(postId)
      : null;
    if (!post || post.isDeleted || post.isHidden) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    const access = await checkAuthorPostAccess(String(post.authorUserId), userId);
    if (access === 'not_found') {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This account is private.' });
      return;
    }

    const existing = await PostLike.findOne({ postId, userId });
    let liked = false;
    if (existing) {
      await PostLike.deleteOne({ _id: existing._id });
      liked = false;
    } else {
      try {
        await PostLike.create({ postId, userId });
        liked = true;
      } catch (e: any) {
        if (e?.code !== 11000) throw e;
        liked = true;
      }
    }

    const likesCount = await PostLike.countDocuments({ postId });
    await SocialPost.updateOne({ _id: postId }, { $set: { likesCount } });
    emitCommunityEvent('community:post:liked', { postId, likesCount, version: Date.now() });

    if (liked && String(post.authorUserId) !== userId) {
      notifyUser({
        userId: String(post.authorUserId),
        type: 'POST_LIKE',
        title: `${req.user!.name} liked your post`,
        message: post.caption ? post.caption.slice(0, 80) : 'Liked your sports update',
        entityType: 'SocialPost',
        entityId: postId,
        link: `/updates/${postId}`,
        dedupeKey: `post-like-${postId}-${userId}`,
        respectPreference: true,
      }).catch(() => {});
    }

    res.json({ liked, likesCount });
  } catch (err) {
    console.error('[Community] Like post error:', err);
    res.status(500).json({ message: 'Failed to toggle like.' });
  }
});

// Idempotent desired-state post like
router.put('/community/posts/:id/like', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id || '').trim();
    const userId = String(req.user!._id);
    if (typeof req.body?.liked !== 'boolean') {
      res.status(400).json({ message: 'liked boolean is required.' });
      return;
    }
    const desiredLiked = req.body.liked;
    const post: any = mongoose.Types.ObjectId.isValid(postId)
      ? await SocialPost.findById(postId).select('_id authorUserId caption isDeleted isHidden').lean()
      : null;
    if (!post || post.isDeleted || post.isHidden) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    const access = await checkAuthorPostAccess(String(post.authorUserId), userId);
    if (access === 'not_found') {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This account is private.' });
      return;
    }

    let inserted = false;
    if (desiredLiked) {
      try {
        const upserted: any = await PostLike.updateOne(
          { postId, userId },
          { $setOnInsert: { postId, userId } },
          { upsert: true }
        );
        inserted = Boolean(upserted?.upsertedCount || upserted?.upsertedId);
      } catch (e: any) {
        if (e?.code !== 11000) throw e;
      }
    } else {
      await PostLike.deleteOne({ postId, userId });
    }

    const likesCount = await PostLike.countDocuments({ postId });
    await SocialPost.updateOne({ _id: postId }, { $set: { likesCount } });
    emitCommunityEvent('community:post:liked', { postId, likesCount, version: Date.now() });

    if (inserted && String(post.authorUserId) !== userId) {
      notifyUser({
        userId: String(post.authorUserId),
        type: 'POST_LIKE',
        title: `${req.user!.name} liked your post`,
        message: post.caption ? post.caption.slice(0, 80) : 'Liked your sports update',
        entityType: 'SocialPost',
        entityId: postId,
        link: `/updates/${postId}`,
        dedupeKey: `post-like-${postId}-${userId}`,
        respectPreference: true,
      }).catch(() => {});
    }

    res.json({ liked: desiredLiked, likesCount });
  } catch (err) {
    console.error('[Community] Like post desired-state error:', err);
    res.status(500).json({ message: 'Failed to update like state.' });
  }
});

// Bookmark / Unbookmark post
router.post('/community/posts/:id/bookmark', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id || '').trim();
    const userId = String(req.user!._id);
    const post: any = mongoose.Types.ObjectId.isValid(postId)
      ? await SocialPost.findById(postId)
      : null;
    if (!post || post.isDeleted || post.isHidden) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    const access = await checkAuthorPostAccess(String(post.authorUserId), userId);
    if (access === 'not_found') {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This account is private.' });
      return;
    }

    const existing = await PostBookmark.findOne({ postId, userId });
    let bookmarked = false;
    if (existing) {
      await PostBookmark.deleteOne({ _id: existing._id });
      bookmarked = false;
    } else {
      try {
        await PostBookmark.create({ postId, userId });
        bookmarked = true;
      } catch (e: any) {
        if (e?.code !== 11000) throw e;
        bookmarked = true;
      }
    }

    const bookmarksCount = await PostBookmark.countDocuments({ postId });
    await SocialPost.updateOne({ _id: postId }, { $set: { bookmarksCount } });
    emitCommunityEvent('community:post:bookmarked', { postId, bookmarksCount, version: Date.now() });

    res.json({ bookmarked, bookmarksCount });
  } catch (err) {
    console.error('[Community] Bookmark post error:', err);
    res.status(500).json({ message: 'Failed to update saved state.' });
  }
});

// Idempotent desired-state post bookmark
router.put('/community/posts/:id/bookmark', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id || '').trim();
    const userId = String(req.user!._id);
    if (typeof req.body?.bookmarked !== 'boolean') {
      res.status(400).json({ message: 'bookmarked boolean is required.' });
      return;
    }
    const desiredBookmarked = req.body.bookmarked;
    const post: any = mongoose.Types.ObjectId.isValid(postId)
      ? await SocialPost.findById(postId).select('_id authorUserId isDeleted isHidden').lean()
      : null;
    if (!post || post.isDeleted || post.isHidden) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    const access = await checkAuthorPostAccess(String(post.authorUserId), userId);
    if (access === 'not_found') {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This account is private.' });
      return;
    }

    if (desiredBookmarked) {
      try {
        await PostBookmark.updateOne(
          { postId, userId },
          { $setOnInsert: { postId, userId } },
          { upsert: true }
        );
      } catch (e: any) {
        if (e?.code !== 11000) throw e;
      }
    } else {
      await PostBookmark.deleteOne({ postId, userId });
    }

    const bookmarksCount = await PostBookmark.countDocuments({ postId });
    await SocialPost.updateOne({ _id: postId }, { $set: { bookmarksCount } });
    emitCommunityEvent('community:post:bookmarked', { postId, bookmarksCount, version: Date.now() });

    res.json({ bookmarked: desiredBookmarked, bookmarksCount });
  } catch (err) {
    console.error('[Community] Bookmark post desired-state error:', err);
    res.status(500).json({ message: 'Failed to update saved state.' });
  }
});

// Increment share count
router.post('/community/posts/:id/share', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    const post: any = await SocialPost.findById(postId);
    if (!post || post.isDeleted || post.isHidden) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    const viewerId = req.user ? String(req.user._id) : '';
    const access = await checkAuthorPostAccess(String(post.authorUserId), viewerId);
    if (access === 'not_found') {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This account is private.' });
      return;
    }
    post.sharesCount = Number(post.sharesCount || 0) + 1;
    await post.save();
    emitCommunityEvent('community:post:shared', { postId, sharesCount: post.sharesCount });
    res.json({ sharesCount: post.sharesCount });
  } catch (err) {
    console.error('[Community] Share post error:', err);
    res.status(500).json({ message: 'Failed to record share.' });
  }
});

// List post comments
router.get('/community/posts/:id/comments', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    const post: any = await SocialPost.findById(postId)
      .select('authorUserId isDeleted isHidden approvalStatus')
      .lean();
    if (!post || post.isDeleted || post.isHidden) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    const viewerId = req.user ? String(req.user._id) : '';
    const access = await checkAuthorPostAccess(String(post.authorUserId), viewerId);
    if (access === 'not_found') {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This account is private.' });
      return;
    }
    const comments = await PostComment.find({
      postId,
      isDeleted: { $ne: true },
      isHidden: { $ne: true },
    })
      .sort({ createdAt: 1 })
      .limit(200)
      .lean();

    const userIds = Array.from(new Set(comments.map((c: any) => String(c.userId))));
    const users = userIds.length
      ? await User.find({ _id: { $in: userIds } })
          .select('name username avatarUrl')
          .lean()
      : [];
    const userMap = new Map<string, any>(users.map((u: any) => [String(u._id), u]));

    res.json({
      comments: comments.map((c: any) => {
        const u = userMap.get(String(c.userId));
        return {
          id: String(c._id),
          postId: String(c.postId),
          userId: String(c.userId),
          author: u
            ? {
                id: String(u._id),
                name: u.name,
                username: u.username || '',
                avatarUrl: u.avatarUrl || '',
              }
            : null,
          parentCommentId: c.parentCommentId ? String(c.parentCommentId) : null,
          text: c.text,
          createdAt: c.createdAt,
        };
      }),
    });
  } catch (err) {
    console.error('[Community] List comments error:', err);
    res.status(500).json({ message: 'Failed to load comments.' });
  }
});

// Add comment (+ reply + @mention notifications)
router.post('/community/posts/:id/comments', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const postId = String(req.params.id || '').trim();
    const text = sanitizeText(req.body.text, 800);

    if (!text) {
      res.status(400).json({ message: 'Comment text cannot be empty.' });
      return;
    }

    const post: any = mongoose.Types.ObjectId.isValid(postId)
      ? await SocialPost.findById(postId)
      : null;
    if (!post || post.isDeleted || post.isHidden) {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    const access = await checkAuthorPostAccess(String(post.authorUserId), String(req.user!._id));
    if (access === 'not_found') {
      res.status(404).json({ message: 'Post not found.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This account is private.' });
      return;
    }

    let parentCommentId: string | null = null;
    const rawParent = req.body.parentCommentId ? String(req.body.parentCommentId).trim() : '';
    if (rawParent) {
      if (!mongoose.Types.ObjectId.isValid(rawParent)) {
        res.status(400).json({ message: 'Invalid parent comment ID.' });
        return;
      }
      const parent: any = await PostComment.findById(rawParent)
        .select('postId parentCommentId isDeleted')
        .lean();
      if (!parent || String(parent.postId) !== postId || parent.isDeleted) {
        res.status(404).json({ message: 'Parent comment not found.' });
        return;
      }
      parentCommentId = parent.parentCommentId ? String(parent.parentCommentId) : rawParent;
    }

    const mentionedHandles = extractMentions(text);
    const mentionUsers = mentionedHandles.length
      ? await User.find({ usernameNormalized: { $in: mentionedHandles }, isActive: true })
          .select('_id username')
          .lean()
      : [];

    const created: any = await PostComment.create({
      postId,
      userId: req.user!._id,
      parentCommentId,
      text,
      mentionUserIds: mentionUsers.map((u: any) => u._id),
    });

    const commentsCount = await PostComment.countDocuments({
      postId,
      isDeleted: { $ne: true },
      isHidden: { $ne: true },
    });
    await SocialPost.updateOne({ _id: postId }, { $set: { commentsCount } });

    const actorId = String(req.user!._id);
    const commentId = String(created._id);

    if (String(post.authorUserId) !== actorId) {
      notifyUser({
        userId: String(post.authorUserId),
        type: 'POST_COMMENT',
        title: `${req.user!.name} commented on your post`,
        message: text.slice(0, 100),
        entityType: 'SocialPost',
        entityId: postId,
        link: `/updates/${postId}`,
        dedupeKey: `post-comment-${commentId}-${String(post.authorUserId)}`,
        respectPreference: true,
      }).catch(() => {});
    }

    if (parentCommentId) {
      const parent: any = await PostComment.findById(parentCommentId).select('userId').lean();
      if (parent && String(parent.userId) !== actorId && String(parent.userId) !== String(post.authorUserId)) {
        notifyUser({
          userId: String(parent.userId),
          type: 'COMMENT_REPLY',
          title: `${req.user!.name} replied to your comment`,
          message: text.slice(0, 100),
          entityType: 'SocialPost',
          entityId: postId,
          link: `/updates/${postId}`,
          dedupeKey: `comment-reply-${commentId}-${String(parent.userId)}`,
          respectPreference: true,
        }).catch(() => {});
      }
    }

    for (const mu of mentionUsers) {
      const mid = String(mu._id);
      if (mid !== actorId) {
        notifyUser({
          userId: mid,
          type: 'USER_MENTION',
          title: `${req.user!.name} mentioned you in a comment`,
          message: text.slice(0, 100),
          entityType: 'SocialPost',
          entityId: postId,
          link: `/updates/${postId}`,
          dedupeKey: `comment-mention-${commentId}-${mid}`,
          respectPreference: true,
        }).catch(() => {});
      }
    }

    const commentPayload = {
      id: commentId,
      postId,
      userId: actorId,
      author: {
        id: actorId,
        name: req.user!.name,
        username: req.user!.username || '',
        avatarUrl: req.user!.avatarUrl || '',
      },
      parentCommentId,
      text: created.text,
      createdAt: created.createdAt,
    };

    emitCommunityEvent('community:post:commented', {
      postId,
      commentsCount,
      comment: commentPayload,
      version: Date.now(),
    });

    res.status(201).json({
      comment: commentPayload,
      commentsCount,
    });
  } catch (err) {
    console.error('[Community] Create comment error:', err);
    res.status(500).json({ message: 'Failed to post comment.' });
  }
});

// Delete comment
router.delete(
  '/community/posts/:postId/comments/:commentId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const postId = String(req.params.postId || '').trim();
      const commentId = String(req.params.commentId || '').trim();
      if (!mongoose.Types.ObjectId.isValid(postId) || !mongoose.Types.ObjectId.isValid(commentId)) {
        res.status(400).json({ message: 'Invalid ID.' });
        return;
      }

      const [post, comment]: [any, any] = await Promise.all([
        SocialPost.findById(postId),
        PostComment.findById(commentId),
      ]);
      if (
        !post ||
        post.isDeleted ||
        !comment ||
        String(comment.postId) !== postId ||
        comment.isDeleted
      ) {
        res.status(404).json({ message: 'Comment not found.' });
        return;
      }

      const actorId = String(req.user!._id);
      const isCommentOwner = String(comment.userId) === actorId;
      const isPostOwner = String(post.authorUserId) === actorId;
      const isMod =
        ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(req.user!.role) ||
        Boolean((req.user as any)?.permissions?.moderateChat);

      if (!isCommentOwner && !isPostOwner && !isMod) {
        res.status(403).json({ message: 'Forbidden: cannot delete this comment.' });
        return;
      }

      const childReplies: any[] = await PostComment.find({
        postId,
        parentCommentId: commentId,
        isDeleted: { $ne: true },
      })
        .select('_id')
        .lean();
      const deletedCommentIds = [commentId, ...childReplies.map((r) => String(r._id))];

      await PostComment.updateMany(
        { _id: { $in: deletedCommentIds } },
        { $set: { isDeleted: true } }
      );

      // Remove stale comment/reply/mention notifications tied to deleted comment(s)
      const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const keyRegex = new RegExp(
        `^(post-comment|comment-reply|comment-mention)-(${deletedCommentIds.map(escapeRe).join('|')})-`
      );
      await Notification.deleteMany({
        entityType: 'SocialPost',
        entityId: postId,
        dedupeKey: { $regex: keyRegex },
      }).catch(() => {});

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

      res.json({ ok: true, commentId, deletedCommentIds, commentsCount });
    } catch (err) {
      console.error('[Community] Delete comment error:', err);
      res.status(500).json({ message: 'Failed to delete comment.' });
    }
  }
);

export default router;

import mongoose from 'mongoose';
import { Router } from 'express';
import type { Response } from 'express';
import {
  authenticate,
  invalidateAuthUserCache,
  optionalAuthenticate,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { User } from '../models/User.ts';
import { UserFollow } from '../models/UserFollow.ts';
import { SocialPost } from '../models/SocialPost.ts';
import { Reel } from '../models/Reel.ts';
import { Player } from '../models/Player.ts';
import { PlayerProfile, PlayerSportProfile } from '../models/PlayerProfile.ts';
import { Team } from '../models/Team.ts';
import { TeamMembership } from '../models/TeamSocial.ts';
import { Academy } from '../models/Academy.ts';
import { Tournament } from '../models/Tournament.ts';
import { notifyUser, updateFollowRequestNotificationState } from '../utils/notifications.ts';
import { emitCommunityEvent } from '../socket/index.ts';
import { sanitizeText } from '../utils/sanitize.ts';
import { normalizeUsername } from '../utils/username.ts';

const router = Router();

async function getUserVerifiedMap(userIds: string[]): Promise<Set<string>> {
  const valid = userIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
  if (valid.length === 0) return new Set();
  const rows: any[] = await PlayerProfile.find({
    userId: { $in: valid },
    approvalStatus: 'APPROVED',
  })
    .select('userId')
    .lean()
    .catch(() => []);
  return new Set(rows.map((r) => String(r.userId)));
}

async function approvePendingFollowRequestsForOwner(ownerUserId: string, ownerUser: { name: string; username?: string }) {
  const pendingRows: any[] = await UserFollow.find({
    followingUserId: ownerUserId,
    status: 'PENDING',
  })
    .select('_id followerUserId')
    .limit(500)
    .lean();

  let approvedCount = 0;
  const affectedUserIds = [ownerUserId];
  const meHandle = ownerUser.username ? `@${ownerUser.username}` : ownerUser.name || 'Someone';
  const meLink = ownerUser.username
    ? `/u/${encodeURIComponent(ownerUser.username)}`
    : `/users/${ownerUserId}`;

  for (const row of pendingRows) {
    const followerId = String(row.followerUserId);
    const updated = await UserFollow.findOneAndUpdate(
      { _id: row._id, followingUserId: ownerUserId, status: 'PENDING' },
      { $set: { status: 'ACCEPTED', respondedAt: new Date() } },
      { new: true }
    );
    if (!updated) continue;
    approvedCount += 1;
    affectedUserIds.push(followerId);
    await updateFollowRequestNotificationState({
      recipientUserId: ownerUserId,
      requesterUserId: followerId,
      requestStatus: 'ACCEPTED',
    });
    await notifyUser({
      userId: followerId,
      type: 'FOLLOW_REQUEST_ACCEPTED',
      title: `${meHandle} accepted your follow request`,
      message: 'You can now see their updates and Huddles.',
      entityType: 'user',
      entityId: ownerUserId,
      link: meLink,
      dedupeKey: `follow-acc-${followerId}-${ownerUserId}-${Date.now()}`,
      respectPreference: true,
    });
  }

  if (approvedCount > 0) {
    await syncUserFollowCounts(affectedUserIds);
    const targetFollowersCount = await UserFollow.countDocuments({
      followingUserId: ownerUserId,
      status: 'ACCEPTED',
    });
    for (const fid of affectedUserIds.slice(1)) {
      const followerFollowingCount = await UserFollow.countDocuments({
        followerUserId: fid,
        status: 'ACCEPTED',
      });
      emitCommunityEvent('community:follow-changed', {
        followerUserId: fid,
        followingUserId: ownerUserId,
        targetUserId: ownerUserId,
        following: true,
        followStatus: 'ACCEPTED',
        targetFollowersCount,
        followerFollowingCount,
      });
    }
  }
  return approvedCount;
}

async function getActiveFollowCountsAndPruneOrphans(uid: string): Promise<{
  followersCount: number;
  followingCount: number;
}> {
  if (!mongoose.Types.ObjectId.isValid(uid)) {
    return { followersCount: 0, followingCount: 0 };
  }
  const [followerRows, followingRows]: any[][] = await Promise.all([
    UserFollow.find({ followingUserId: uid, status: 'ACCEPTED' })
      .select('_id followerUserId')
      .lean(),
    UserFollow.find({ followerUserId: uid, status: 'ACCEPTED' })
      .select('_id followingUserId')
      .lean(),
  ]);

  const peerIds = Array.from(
    new Set(
      [
        ...followerRows.map((r) => String(r.followerUserId)),
        ...followingRows.map((r) => String(r.followingUserId)),
      ].filter((id) => mongoose.Types.ObjectId.isValid(id))
    )
  );

  const peerDocs: any[] = peerIds.length
    ? await User.find({ _id: { $in: peerIds } })
        .select('_id isActive')
        .lean()
    : [];

  const existingIds = new Set(peerDocs.map((u) => String(u._id)));
  const activeIds = new Set(
    peerDocs.filter((u) => u.isActive !== false).map((u) => String(u._id))
  );

  const orphanRowIds: any[] = [];
  let followersCount = 0;
  for (const r of followerRows) {
    const fid = String(r.followerUserId);
    if (!existingIds.has(fid)) {
      orphanRowIds.push(r._id);
    } else if (activeIds.has(fid)) {
      followersCount += 1;
    }
  }

  let followingCount = 0;
  for (const r of followingRows) {
    const tid = String(r.followingUserId);
    if (!existingIds.has(tid)) {
      orphanRowIds.push(r._id);
    } else if (activeIds.has(tid)) {
      followingCount += 1;
    }
  }

  if (orphanRowIds.length > 0) {
    await UserFollow.deleteMany({ _id: { $in: orphanRowIds } }).catch(() => {});
  }

  return { followersCount, followingCount };
}

async function syncUserFollowCounts(userIds: string[]) {
  const uniqueIds = Array.from(new Set(userIds.filter((id) => mongoose.Types.ObjectId.isValid(id))));
  await Promise.all(
    uniqueIds.map(async (uid) => {
      const { followersCount, followingCount } = await getActiveFollowCountsAndPruneOrphans(uid);
      await User.findByIdAndUpdate(uid, { followersCount, followingCount });
      invalidateAuthUserCache(uid);
    })
  );
}

async function resolveTargetUser(identifier: string) {
  const clean = decodeURIComponent(String(identifier || '')).trim();
  if (!clean) return null;
  if (mongoose.Types.ObjectId.isValid(clean)) {
    const byId: any = await User.findById(clean).lean();
    if (byId) return byId;
  }
  const normalized = normalizeUsername(clean);
  if (!normalized) return null;
  return User.findOne({ usernameNormalized: normalized }).lean();
}

// Public Profile View (/u/:username or /users/:id)
router.get('/community/users/:identifier', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const target: any = await resolveTargetUser(String(req.params.identifier || ''));
    if (!target || !target.isActive) {
      res.status(404).json({ message: 'User profile not found.' });
      return;
    }

    const targetId = String(target._id);
    const viewerId = req.user ? String(req.user._id) : '';
    const isSelf = Boolean(viewerId && viewerId === targetId);

    const viewerDoc: any = viewerId
      ? await User.findById(viewerId).select('blockedUserIds mutedUserIds').lean()
      : null;

    const isBlockedByMe = Boolean(
      (viewerDoc?.blockedUserIds || []).some((id: any) => String(id) === targetId)
    );
    const hasBlockedMe = Boolean(
      viewerId && (target.blockedUserIds || []).some((id: any) => String(id) === viewerId)
    );
    const isMutedByMe = Boolean(
      (viewerDoc?.mutedUserIds || []).some((id: any) => String(id) === targetId)
    );

    if (hasBlockedMe || isBlockedByMe) {
      res.json({
        profile: {
          id: targetId,
          name: target.name,
          username: target.username || '',
          avatarUrl: '',
          coverPhotoUrl: '',
          bio: '',
          city: '',
          favoriteSport: '',
          isPrivateProfile: true,
          chatPrivacy: 'mutuals',
          followersCount: 0,
          followingCount: 0,
          postsCount: 0,
          skillsCount: 0,
          isSelf,
          followStatus: 'NONE',
          followsMe: false,
          isMutual: false,
          isBlockedByMe,
          hasBlockedMe,
          isMutedByMe,
          canViewContent: false,
          linkedPlayerProfile: null,
          teams: [],
        },
      });
      return;
    }

    let followStatus: 'NONE' | 'PENDING' | 'ACCEPTED' = 'NONE';
    let followsMe = false;
    let hasIncomingRequest = false;

    if (viewerId && !isSelf) {
      const [outgoing, incoming]: any[] = await Promise.all([
        UserFollow.findOne({ followerUserId: viewerId, followingUserId: targetId }).lean(),
        UserFollow.findOne({
          followerUserId: targetId,
          followingUserId: viewerId,
          status: { $in: ['ACCEPTED', 'PENDING'] },
        }).lean(),
      ]);
      if (outgoing) {
        followStatus =
          outgoing.status === 'PENDING'
            ? 'PENDING'
            : outgoing.status === 'ACCEPTED'
              ? 'ACCEPTED'
              : 'NONE';
      }
      followsMe = Boolean(incoming && incoming.status === 'ACCEPTED');
      hasIncomingRequest = Boolean(incoming && incoming.status === 'PENDING');
    }

    const canViewContent =
      isSelf || !target.isPrivateProfile || followStatus === 'ACCEPTED';

    const [followCounts, postsCount, skillsCount, playerProfile, playerRow, createdTeams] =
      await Promise.all([
        getActiveFollowCountsAndPruneOrphans(targetId),
        SocialPost.countDocuments({
          authorUserId: targetId,
          isDeleted: { $ne: true },
          isHidden: { $ne: true },
          approvalStatus: { $nin: ['PENDING', 'REJECTED'] },
        }),
        Reel.countDocuments({
          authorUserId: targetId,
          isDeleted: { $ne: true },
          isHidden: { $ne: true },
        }),
        PlayerProfile.findOne({ userId: targetId, approvalStatus: 'APPROVED' })
          .select('uniquePlayerId fullName profilePhotoUrl city')
          .lean()
          .catch(() => null),
        Player.findOne({ userId: targetId })
          .select('name sportType role jerseyNumber avatarUrl isVerified')
          .lean()
          .catch(() => null),
        Team.find({ createdBy: targetId, status: { $ne: 'DELETED' } })
          .select('name shortName logoUrl sportType city')
          .limit(20)
          .lean()
          .catch(() => []),
      ]);
    const { followersCount, followingCount } = followCounts;
    if (
      Number(target.followersCount || 0) !== followersCount ||
      Number(target.followingCount || 0) !== followingCount
    ) {
      void User.findByIdAndUpdate(targetId, { followersCount, followingCount }).catch(() => {});
      invalidateAuthUserCache(targetId);
    }

    const teamMap = new Map<string, any>();
    for (const tm of createdTeams) {
      teamMap.set(String((tm as any)._id), {
        id: String((tm as any)._id),
        name: (tm as any).name,
        shortName: (tm as any).shortName || '',
        logoUrl: (tm as any).logoUrl || '',
        sportType: (tm as any).sportType || 'Cricket',
        city: (tm as any).city || '',
      });
    }

    const mems: any[] = await TeamMembership.find({
      userId: targetId,
      status: 'APPROVED',
    })
      .select('teamId')
      .lean()
      .catch(() => []);
    const extraTeamIds = mems
      .map((m: any) => (m.teamId ? String(m.teamId) : ''))
      .filter((tid: string) => tid && !teamMap.has(tid) && mongoose.Types.ObjectId.isValid(tid));
    if (extraTeamIds.length > 0) {
      const extraTeams = await Team.find({ _id: { $in: extraTeamIds }, status: { $ne: 'DELETED' } })
        .select('name shortName logoUrl sportType city')
        .lean()
        .catch(() => []);
      for (const tm of extraTeams) {
        teamMap.set(String((tm as any)._id), {
          id: String((tm as any)._id),
          name: (tm as any).name,
          shortName: (tm as any).shortName || '',
          logoUrl: (tm as any).logoUrl || '',
          sportType: (tm as any).sportType || 'Cricket',
          city: (tm as any).city || '',
        });
      }
    }

    res.json({
      profile: {
        id: targetId,
        name: target.name,
        username: target.username || '',
        avatarUrl: target.avatarUrl || '',
        coverPhotoUrl: target.coverPhotoUrl || '',
        bio: target.bio || '',
        city: target.city || '',
        favoriteSport: target.favoriteSport || '',
        isPrivateProfile: Boolean(target.isPrivateProfile),
        chatPrivacy: target.chatPrivacy || 'everyone',
        followersCount,
        followingCount,
        postsCount,
        skillsCount,
        isSelf,
        followStatus,
        followsMe,
        hasIncomingRequest,
        isMutual: followStatus === 'ACCEPTED' && followsMe,
        isBlockedByMe: false,
        hasBlockedMe: false,
        isMutedByMe,
        canViewContent,
        isVerified: Boolean(playerProfile),
        linkedPlayerProfile: playerProfile
          ? {
              uniquePlayerId: (playerProfile as any).uniquePlayerId || null,
              fullName: (playerProfile as any).fullName,
              avatarUrl: (playerProfile as any).profilePhotoUrl || '',
              city: (playerProfile as any).city || '',
            }
          : playerRow
            ? {
                id: String((playerRow as any)._id),
                uniquePlayerId: null,
                fullName: (playerRow as any).name,
                avatarUrl: (playerRow as any).avatarUrl || '',
                sportType: (playerRow as any).sportType || '',
              }
            : null,
        teams: canViewContent ? Array.from(teamMap.values()) : [],
      },
    });
  } catch (err) {
    console.error('[SocialProfile] View error:', err);
    res.status(500).json({ message: 'Failed to load profile.' });
  }
});

// Relationship status check between current user and target user
router.get('/community/users/:userId/relationship', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetId = String(req.params.userId || '').trim();
    const viewerId = String(req.user!._id);
    if (!mongoose.Types.ObjectId.isValid(targetId)) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    const [target, me, outgoing, incoming]: any[] = await Promise.all([
      User.findById(targetId).select('isActive isPrivateProfile blockedUserIds suspendedUntil').lean(),
      User.findById(viewerId).select('blockedUserIds').lean(),
      UserFollow.findOne({ followerUserId: viewerId, followingUserId: targetId }).lean(),
      UserFollow.findOne({ followerUserId: targetId, followingUserId: viewerId, status: { $in: ['ACCEPTED', 'PENDING'] } }).lean(),
    ]);
    if (!target || !target.isActive) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    const isBlockedByMe = (me?.blockedUserIds || []).some((id: any) => String(id) === targetId);
    const hasBlockedMe = (target.blockedUserIds || []).some((id: any) => String(id) === viewerId);
    const followStatus: 'NONE' | 'PENDING' | 'ACCEPTED' =
      outgoing?.status === 'ACCEPTED'
        ? 'ACCEPTED'
        : outgoing?.status === 'PENDING'
          ? 'PENDING'
          : 'NONE';
    const followsMe = Boolean(incoming && incoming.status === 'ACCEPTED');
    const hasIncomingRequest = Boolean(incoming && incoming.status === 'PENDING');
    res.json({
      followStatus,
      followsMe,
      hasIncomingRequest,
      isMutual: followStatus === 'ACCEPTED' && followsMe,
      isPrivateProfile: Boolean(target.isPrivateProfile),
      isBlockedByMe,
      hasBlockedMe,
    });
  } catch (err) {
    console.error('[SocialProfile] Relationship check error:', err);
    res.status(500).json({ message: 'Failed to check relationship status.' });
  }
});

// Shared follow / unfollow / cancel logic
async function handleFollowMutation(
  req: AuthenticatedRequest,
  res: Response,
  mode: 'toggle' | 'follow' | 'unfollow' | 'cancel'
) {
  const targetId = String(req.params.userId || '').trim();
  const viewerId = String(req.user!._id);
  if (!mongoose.Types.ObjectId.isValid(targetId)) {
    res.status(404).json({ message: 'User not found.' });
    return;
  }
  if (targetId === viewerId) {
    res.status(400).json({ message: 'You cannot follow yourself.' });
    return;
  }

  const [target, me]: any[] = await Promise.all([
    User.findById(targetId)
      .select('isActive name username avatarUrl isPrivateProfile blockedUserIds suspendedUntil')
      .lean(),
    User.findById(viewerId)
      .select('isActive name username avatarUrl blockedUserIds suspendedUntil')
      .lean(),
  ]);
  if (!target || !target.isActive) {
    res.status(404).json({ message: 'User not found.' });
    return;
  }
  if (target.suspendedUntil && new Date(target.suspendedUntil).getTime() > Date.now()) {
    res.status(403).json({ message: 'This account is currently unavailable.' });
    return;
  }
  if (me?.suspendedUntil && new Date(me.suspendedUntil).getTime() > Date.now()) {
    res.status(403).json({ message: 'Your account is temporarily restricted.' });
    return;
  }

  const blockedEitherWay =
    (me?.blockedUserIds || []).some((id: any) => String(id) === targetId) ||
    (target.blockedUserIds || []).some((id: any) => String(id) === viewerId);
  if (blockedEitherWay) {
    res.status(403).json({ message: 'Follow is unavailable because of a block setting.' });
    return;
  }

  const existing: any = await UserFollow.findOne({
    followerUserId: viewerId,
    followingUserId: targetId,
  });

  if (existing && (existing.status === 'ACCEPTED' || existing.status === 'PENDING')) {
    const isPending = existing.status === 'PENDING';
    // Guard against accidental unfollow on explicit follow mode
    if (mode === 'follow' || (mode === 'cancel' && !isPending)) {
      const [followersCount, reverseFollow] = await Promise.all([
        UserFollow.countDocuments({ followingUserId: targetId, status: 'ACCEPTED' }),
        UserFollow.findOne({
          followerUserId: targetId,
          followingUserId: viewerId,
          status: 'ACCEPTED',
        }).lean(),
      ]);
      res.json({
        followStatus: existing.status,
        followsMe: Boolean(reverseFollow),
        isMutual: existing.status === 'ACCEPTED' && Boolean(reverseFollow),
        followersCount,
      });
      return;
    }

    if (isPending) {
      await UserFollow.findOneAndUpdate(
        { _id: existing._id, status: 'PENDING' },
        { $set: { status: 'CANCELLED', respondedAt: new Date() } },
        { new: true }
      );
      await updateFollowRequestNotificationState({
        recipientUserId: targetId,
        requesterUserId: viewerId,
        requestStatus: 'CANCELLED',
      });
    } else {
      await UserFollow.deleteOne({ _id: existing._id });
    }

    await syncUserFollowCounts([viewerId, targetId]);
    const [followersCount, followerFollowingCount, reverseFollow] = await Promise.all([
      UserFollow.countDocuments({ followingUserId: targetId, status: 'ACCEPTED' }),
      UserFollow.countDocuments({ followerUserId: viewerId, status: 'ACCEPTED' }),
      UserFollow.findOne({
        followerUserId: targetId,
        followingUserId: viewerId,
        status: 'ACCEPTED',
      }).lean(),
    ]);
    emitCommunityEvent('community:follow-changed', {
      followerUserId: viewerId,
      followingUserId: targetId,
      targetUserId: targetId,
      following: false,
      followStatus: 'NONE',
      cancelledRequest: isPending,
      targetFollowersCount: followersCount,
      followerFollowingCount,
    });
    res.json({
      followStatus: 'NONE',
      followsMe: Boolean(reverseFollow),
      isMutual: false,
      followersCount,
    });
    return;
  }

  // No active relationship (or previous REJECTED / CANCELLED row)
  if (mode === 'unfollow' || mode === 'cancel') {
    const [followersCount, reverseFollow] = await Promise.all([
      UserFollow.countDocuments({ followingUserId: targetId, status: 'ACCEPTED' }),
      UserFollow.findOne({
        followerUserId: targetId,
        followingUserId: viewerId,
        status: 'ACCEPTED',
      }).lean(),
    ]);
    res.json({
      followStatus: 'NONE',
      followsMe: Boolean(reverseFollow),
      isMutual: false,
      followersCount,
    });
    return;
  }

  const nextStatus: 'ACCEPTED' | 'PENDING' = target.isPrivateProfile ? 'PENDING' : 'ACCEPTED';
  if (existing) {
    // Reuse REJECTED / CANCELLED row cleanly inside unique index
    const updated = await UserFollow.findOneAndUpdate(
      { _id: existing._id, status: { $in: ['REJECTED', 'CANCELLED'] } },
      { $set: { status: nextStatus, respondedAt: null, createdAt: new Date() } },
      { new: true }
    );
    if (!updated) {
      const current: any = await UserFollow.findOne({
        followerUserId: viewerId,
        followingUserId: targetId,
      }).lean();
      const [followersCount, reverseFollow] = await Promise.all([
        UserFollow.countDocuments({ followingUserId: targetId, status: 'ACCEPTED' }),
        UserFollow.findOne({
          followerUserId: targetId,
          followingUserId: viewerId,
          status: 'ACCEPTED',
        }).lean(),
      ]);
      const curStatus =
        current?.status === 'ACCEPTED' || current?.status === 'PENDING'
          ? current.status
          : 'NONE';
      res.json({
        followStatus: curStatus,
        followsMe: Boolean(reverseFollow),
        isMutual: curStatus === 'ACCEPTED' && Boolean(reverseFollow),
        followersCount,
      });
      return;
    }
  } else {
    try {
      await UserFollow.create({
        followerUserId: viewerId,
        followingUserId: targetId,
        status: nextStatus,
        respondedAt: null,
      });
    } catch (createErr: any) {
      const msg = String(createErr?.message || '');
      if (createErr?.code === 11000 || msg.includes('SQLITE_CONSTRAINT')) {
        const current: any = await UserFollow.findOne({
          followerUserId: viewerId,
          followingUserId: targetId,
        }).lean();
        const [followersCount, reverseFollow] = await Promise.all([
          UserFollow.countDocuments({ followingUserId: targetId, status: 'ACCEPTED' }),
          UserFollow.findOne({
            followerUserId: targetId,
            followingUserId: viewerId,
            status: 'ACCEPTED',
          }).lean(),
        ]);
        const currentStatus =
          current?.status === 'PENDING'
            ? 'PENDING'
            : current?.status === 'ACCEPTED'
              ? 'ACCEPTED'
              : 'NONE';
        res.json({
          followStatus: currentStatus,
          followsMe: Boolean(reverseFollow),
          isMutual: currentStatus === 'ACCEPTED' && Boolean(reverseFollow),
          followersCount,
        });
        return;
      }
      throw createErr;
    }
  }

  await syncUserFollowCounts([viewerId, targetId]);

  const [reverseFollow, verifiedSet] = await Promise.all([
    UserFollow.findOne({
      followerUserId: targetId,
      followingUserId: viewerId,
      status: 'ACCEPTED',
    }).lean(),
    getUserVerifiedMap([viewerId]),
  ]);

  const viewerDisplayName = me?.name || 'Someone';
  const viewerHandle = me?.username ? `@${me.username}` : viewerDisplayName;
  const viewerLink = me?.username ? `/u/${encodeURIComponent(me.username)}` : `/users/${viewerId}`;

  if (nextStatus === 'ACCEPTED') {
    const notifType = reverseFollow ? 'FOLLOW_BACK' : 'NEW_FOLLOWER';
    await notifyUser({
      userId: targetId,
      type: notifType,
      title: reverseFollow
        ? `${viewerHandle} followed you back`
        : `${viewerHandle} started following you`,
      message: reverseFollow
        ? `You and ${viewerHandle} now follow each other on MaidanLive.`
        : `Tap to view ${viewerHandle}'s sports profile and updates.`,
      entityType: 'user',
      entityId: viewerId,
      link: viewerLink,
      dedupeKey: `follow-${viewerId}-${targetId}-${Date.now()}`,
      respectPreference: true,
    });
  } else {
    await notifyUser({
      userId: targetId,
      type: 'FOLLOW_REQUEST',
      title: `${viewerDisplayName} requested to follow you.`,
      message: me?.username ? `@${me.username}` : 'Tap Accept or Reject to respond.',
      entityType: 'user',
      entityId: viewerId,
      link: viewerLink,
      metadata: {
        requestStatus: 'PENDING',
        requesterId: viewerId,
        requesterName: viewerDisplayName,
        requesterUsername: me?.username || '',
        requesterAvatarUrl: me?.avatarUrl || '',
        isVerified: verifiedSet.has(viewerId) ? 'true' : 'false',
      },
      dedupeKey: `follow-req-${viewerId}-${targetId}-${Date.now()}`,
      respectPreference: true,
    });
  }

  const [followersCount, followerFollowingCount] = await Promise.all([
    UserFollow.countDocuments({ followingUserId: targetId, status: 'ACCEPTED' }),
    UserFollow.countDocuments({ followerUserId: viewerId, status: 'ACCEPTED' }),
  ]);

  emitCommunityEvent('community:follow-changed', {
    followerUserId: viewerId,
    followingUserId: targetId,
    targetUserId: targetId,
    following: nextStatus === 'ACCEPTED',
    followStatus: nextStatus,
    targetFollowersCount: followersCount,
    followerFollowingCount,
  });

  res.json({
    followStatus: nextStatus,
    followsMe: Boolean(reverseFollow),
    isMutual: nextStatus === 'ACCEPTED' && Boolean(reverseFollow),
    followersCount,
  });
}

// Toggle Follow / Unfollow / Cancel Request User
router.post('/community/users/:userId/follow', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rawMode = String(req.body?.mode || 'toggle').toLowerCase();
    const mode: 'toggle' | 'follow' | 'unfollow' | 'cancel' =
      rawMode === 'follow' || rawMode === 'unfollow' || rawMode === 'cancel' ? rawMode : 'toggle';
    await handleFollowMutation(req, res, mode);
  } catch (err) {
    console.error('[SocialProfile] Follow toggle error:', err);
    res.status(500).json({ message: 'Failed to update follow status.' });
  }
});

// Explicit Unfollow / Cancel Follow Request
router.delete('/community/users/:userId/follow', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await handleFollowMutation(req, res, 'unfollow');
  } catch (err) {
    console.error('[SocialProfile] Unfollow error:', err);
    res.status(500).json({ message: 'Failed to unfollow user.' });
  }
});

// Cancel Outgoing Follow Request
router.delete('/community/follow-requests/:targetUserId', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    (req.params as any).userId = req.params.targetUserId;
    await handleFollowMutation(req, res, 'cancel');
  } catch (err) {
    console.error('[SocialProfile] Cancel follow request error:', err);
    res.status(500).json({ message: 'Failed to cancel follow request.' });
  }
});

// Pending Incoming Follow Requests (paginated + mutual followers count + verified badge)
router.get('/community/me/follow-requests', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meId = String(req.user!._id);
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '50'), 10) || 50));
    const skip = (page - 1) * limit;

    const [pending, total, myFollowingRows] = await Promise.all([
      UserFollow.find({ followingUserId: meId, status: 'PENDING' })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      UserFollow.countDocuments({ followingUserId: meId, status: 'PENDING' }),
      UserFollow.find({ followerUserId: meId, status: 'ACCEPTED' })
        .select('followingUserId')
        .lean(),
    ]);

    const requesterIds = pending.map((p: any) => String(p.followerUserId));
    const myFollowingIds = myFollowingRows.map((r: any) => String(r.followingUserId));

    const [users, verifiedSet, mutualRows] = await Promise.all([
      requesterIds.length
        ? User.find({ _id: { $in: requesterIds }, isActive: true })
            .select('name username avatarUrl favoriteSport city')
            .lean()
        : Promise.resolve([]),
      getUserVerifiedMap(requesterIds),
      requesterIds.length && myFollowingIds.length
        ? UserFollow.find({
            followerUserId: { $in: myFollowingIds },
            followingUserId: { $in: requesterIds },
            status: 'ACCEPTED',
          })
            .select('followingUserId')
            .lean()
        : Promise.resolve([]),
    ]);

    const userMap = new Map<string, any>(users.map((u: any) => [String(u._id), u]));
    const mutualCountMap = new Map<string, number>();
    for (const row of mutualRows as any[]) {
      const k = String(row.followingUserId);
      mutualCountMap.set(k, (mutualCountMap.get(k) || 0) + 1);
    }

    const requests = pending
      .map((r: any) => {
        const uid = String(r.followerUserId);
        const u = userMap.get(uid);
        if (!u) return null;
        return {
          userId: uid,
          name: u.name,
          username: u.username || '',
          avatarUrl: u.avatarUrl || '',
          favoriteSport: u.favoriteSport || '',
          city: u.city || '',
          isVerified: verifiedSet.has(uid),
          mutualFollowersCount: mutualCountMap.get(uid) || 0,
          requestedAt: r.createdAt,
        };
      })
      .filter(Boolean);

    res.json({
      requests,
      total,
      page,
      limit,
      hasMore: skip + pending.length < total,
    });
  } catch (err) {
    console.error('[SocialProfile] Follow requests error:', err);
    res.status(500).json({ message: 'Failed to load follow requests.' });
  }
});

// Outgoing Pending Follow Requests
router.get('/community/me/follow-requests/outgoing', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meId = String(req.user!._id);
    const pending = await UserFollow.find({
      followerUserId: meId,
      status: 'PENDING',
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    const targetIds = pending.map((p: any) => String(p.followingUserId));
    const [users, verifiedSet] = await Promise.all([
      targetIds.length
        ? User.find({ _id: { $in: targetIds }, isActive: true })
            .select('name username avatarUrl favoriteSport city')
            .lean()
        : Promise.resolve([]),
      getUserVerifiedMap(targetIds),
    ]);
    const userMap = new Map<string, any>(users.map((u: any) => [String(u._id), u]));

    res.json({
      requests: pending
        .map((r: any) => {
          const uid = String(r.followingUserId);
          const u = userMap.get(uid);
          if (!u) return null;
          return {
            userId: uid,
            name: u.name,
            username: u.username || '',
            avatarUrl: u.avatarUrl || '',
            favoriteSport: u.favoriteSport || '',
            city: u.city || '',
            isVerified: verifiedSet.has(uid),
            requestedAt: r.createdAt,
          };
        })
        .filter(Boolean),
    });
  } catch (err) {
    console.error('[SocialProfile] Outgoing follow requests error:', err);
    res.status(500).json({ message: 'Failed to load outgoing requests.' });
  }
});

// Update Account Privacy (Public <-> Private)
router.patch('/community/me/privacy', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meId = String(req.user!._id);
    if (typeof req.body?.isPrivateProfile !== 'boolean') {
      res.status(400).json({ message: 'isPrivateProfile boolean is required.' });
      return;
    }
    const nextPrivate = req.body.isPrivateProfile;
    const approvePendingRequests = Boolean(req.body.approvePendingRequests);

    const me: any = await User.findById(meId);
    if (!me || !me.isActive) {
      res.status(404).json({ message: 'Account not found.' });
      return;
    }
    const wasPrivate = Boolean(me.isPrivateProfile);
    me.isPrivateProfile = nextPrivate;
    await me.save();
    invalidateAuthUserCache(meId);

    let approvedPendingCount = 0;
    if (wasPrivate && !nextPrivate && approvePendingRequests) {
      approvedPendingCount = await approvePendingFollowRequestsForOwner(meId, {
        name: me.name,
        username: me.username || '',
      });
    }

    const pendingRequestsCount = await UserFollow.countDocuments({
      followingUserId: meId,
      status: 'PENDING',
    });

    emitCommunityEvent('user:profile-updated', {
      userId: meId,
      isPrivateProfile: nextPrivate,
      updatedAt: new Date().toISOString(),
    });

    res.json({
      isPrivateProfile: nextPrivate,
      approvedPendingCount,
      pendingRequestsCount,
    });
  } catch (err) {
    console.error('[SocialProfile] Privacy update error:', err);
    res.status(500).json({ message: 'Failed to update account privacy.' });
  }
});

// Bulk Accept / Reject all incoming pending follow requests
router.post('/community/follow-requests/bulk-respond', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meId = String(req.user!._id);
    const action = String(req.body?.action || '').toUpperCase();
    if (!['ACCEPT_ALL', 'REJECT_ALL'].includes(action)) {
      res.status(400).json({ message: 'Action must be ACCEPT_ALL or REJECT_ALL.' });
      return;
    }

    if (action === 'ACCEPT_ALL') {
      const count = await approvePendingFollowRequestsForOwner(meId, {
        name: req.user!.name,
        username: req.user!.username || '',
      });
      res.json({ ok: true, action, processedCount: count });
      return;
    }

    const pendingRows: any[] = await UserFollow.find({
      followingUserId: meId,
      status: 'PENDING',
    })
      .select('_id followerUserId')
      .limit(500)
      .lean();

    let rejectedCount = 0;
    for (const row of pendingRows) {
      const followerId = String(row.followerUserId);
      const updated = await UserFollow.findOneAndUpdate(
        { _id: row._id, followingUserId: meId, status: 'PENDING' },
        { $set: { status: 'REJECTED', respondedAt: new Date() } },
        { new: true }
      );
      if (!updated) continue;
      rejectedCount += 1;
      await updateFollowRequestNotificationState({
        recipientUserId: meId,
        requesterUserId: followerId,
        requestStatus: 'REJECTED',
      });
      emitCommunityEvent('community:follow-changed', {
        followerUserId: followerId,
        followingUserId: meId,
        targetUserId: meId,
        following: false,
        followStatus: 'NONE',
      });
    }

    res.json({ ok: true, action, processedCount: rejectedCount });
  } catch (err) {
    console.error('[SocialProfile] Bulk respond follow requests error:', err);
    res.status(500).json({ message: 'Failed to process follow requests.' });
  }
});

// Accept / Reject follow request (atomic — prevents duplicate accepts/rejects/counts)
router.post('/community/follow-requests/:followerUserId/respond', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const followerUserId = String(req.params.followerUserId || '').trim();
    const action = String(req.body?.action || '').toUpperCase();
    const meId = String(req.user!._id);
    if (!mongoose.Types.ObjectId.isValid(followerUserId)) {
      res.status(404).json({ message: 'Follow request not found.' });
      return;
    }
    if (!['ACCEPT', 'REJECT'].includes(action)) {
      res.status(400).json({ message: 'Action must be ACCEPT or REJECT.' });
      return;
    }

    const nextStatus: 'ACCEPTED' | 'REJECTED' = action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';
    const updated: any = await UserFollow.findOneAndUpdate(
      {
        followerUserId,
        followingUserId: meId,
        status: 'PENDING',
      },
      {
        $set: {
          status: nextStatus,
          respondedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!updated) {
      const existingAny: any = await UserFollow.findOne({
        followerUserId,
        followingUserId: meId,
      })
        .select('status')
        .lean();
      if (existingAny) {
        res.status(409).json({
          message:
            existingAny.status === 'ACCEPTED'
              ? 'This follow request was already accepted.'
              : existingAny.status === 'REJECTED'
                ? 'This follow request was already rejected.'
                : 'This follow request was cancelled.',
          currentStatus: existingAny.status,
        });
        return;
      }
      res.status(404).json({
        message: 'Follow request not found or already cancelled.',
        currentStatus: 'CANCELLED',
      });
      return;
    }

    await updateFollowRequestNotificationState({
      recipientUserId: meId,
      requesterUserId: followerUserId,
      requestStatus: nextStatus,
    });

    if (action === 'ACCEPT') {
      await syncUserFollowCounts([meId, followerUserId]);
      const [targetFollowersCount, followerFollowingCount] = await Promise.all([
        UserFollow.countDocuments({ followingUserId: meId, status: 'ACCEPTED' }),
        UserFollow.countDocuments({ followerUserId, status: 'ACCEPTED' }),
      ]);
      emitCommunityEvent('community:follow-changed', {
        followerUserId,
        followingUserId: meId,
        targetUserId: meId,
        following: true,
        followStatus: 'ACCEPTED',
        targetFollowersCount,
        followerFollowingCount,
      });
      const meHandle = req.user!.username ? `@${req.user!.username}` : req.user!.name;
      await notifyUser({
        userId: followerUserId,
        type: 'FOLLOW_REQUEST_ACCEPTED',
        title: `${meHandle} accepted your follow request`,
        message: 'You can now see their updates and Huddles.',
        entityType: 'user',
        entityId: meId,
        link: req.user!.username ? `/u/${encodeURIComponent(req.user!.username)}` : `/users/${meId}`,
        dedupeKey: `follow-acc-${followerUserId}-${meId}-${Date.now()}`,
        respectPreference: true,
      });
      res.json({ ok: true, action, status: 'ACCEPTED', followersCount: targetFollowersCount });
      return;
    }

    emitCommunityEvent('community:follow-changed', {
      followerUserId,
      followingUserId: meId,
      targetUserId: meId,
      following: false,
      followStatus: 'NONE',
    });
    res.json({ ok: true, action, status: 'REJECTED' });
  } catch (err) {
    console.error('[SocialProfile] Respond follow request error:', err);
    res.status(500).json({ message: 'Failed to respond to follow request.' });
  }
});

// Remove a follower from the current user's followers list
router.delete('/community/me/followers/:followerUserId', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const followerUserId = String(req.params.followerUserId || '').trim();
    const meId = String(req.user!._id);
    if (!mongoose.Types.ObjectId.isValid(followerUserId)) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    if (followerUserId === meId) {
      res.status(400).json({ message: 'Invalid follower user ID.' });
      return;
    }

    const existing: any = await UserFollow.findOne({
      followerUserId,
      followingUserId: meId,
      status: 'ACCEPTED',
    });
    if (!existing) {
      res.status(404).json({ message: 'Follower not found.' });
      return;
    }

    await UserFollow.deleteOne({ _id: existing._id });
    await syncUserFollowCounts([meId, followerUserId]);

    const [followersCount, followerFollowingCount] = await Promise.all([
      UserFollow.countDocuments({ followingUserId: meId, status: 'ACCEPTED' }),
      UserFollow.countDocuments({ followerUserId, status: 'ACCEPTED' }),
    ]);

    emitCommunityEvent('community:follow-changed', {
      followerUserId,
      followingUserId: meId,
      targetUserId: meId,
      following: false,
      followStatus: 'NONE',
      removedByTarget: true,
      targetFollowersCount: followersCount,
      followerFollowingCount,
    });

    res.json({ removed: true, followersCount });
  } catch (err) {
    console.error('[SocialProfile] Remove follower error:', err);
    res.status(500).json({ message: 'Failed to remove follower.' });
  }
});

// Followers / Following Lists
router.get('/community/users/:userId/followers', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetId = String(req.params.userId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(targetId)) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    const target: any = await User.findById(targetId).select('isPrivateProfile isActive').lean();
    if (!target || !target.isActive) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    const viewerId = req.user ? String(req.user._id) : '';
    const isSelf = viewerId === targetId;
    if (target.isPrivateProfile && !isSelf) {
      const accepted = viewerId
        ? await UserFollow.findOne({
            followerUserId: viewerId,
            followingUserId: targetId,
            status: 'ACCEPTED',
          }).lean()
        : null;
      if (!accepted) {
        res.status(403).json({ message: 'This profile is private.' });
        return;
      }
    }

    const rows = await UserFollow.find({ followingUserId: targetId, status: 'ACCEPTED' })
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    const ids = rows.map((r: any) => String(r.followerUserId));
    const allUsers = ids.length
      ? await User.find({ _id: { $in: ids } })
          .select('name username avatarUrl bio favoriteSport city isActive')
          .lean()
      : [];
    const existingSet = new Set<string>(allUsers.map((u: any) => String(u._id)));
    const orphanIds = rows
      .filter((r: any) => !existingSet.has(String(r.followerUserId)))
      .map((r: any) => r._id);
    if (orphanIds.length > 0) {
      await UserFollow.deleteMany({ _id: { $in: orphanIds } }).catch(() => {});
      void syncUserFollowCounts([targetId]).catch(() => {});
    }
    const users = allUsers.filter((u: any) => u.isActive !== false);
    const userMap = new Map<string, any>(users.map((u: any) => [String(u._id), u]));

    const viewerFollowStatusMap = new Map<string, 'ACCEPTED' | 'PENDING'>();
    const followsViewerSet = new Set<string>();
    if (viewerId && ids.length > 0) {
      const [outgoingRows, incomingRows] = await Promise.all([
        UserFollow.find({
          followerUserId: viewerId,
          followingUserId: { $in: ids },
        })
          .select('followingUserId status')
          .lean(),
        isSelf
          ? Promise.resolve([])
          : UserFollow.find({
              followerUserId: { $in: ids },
              followingUserId: viewerId,
              status: 'ACCEPTED',
            })
              .select('followerUserId')
              .lean(),
      ]);
      for (const f of outgoingRows as any[]) {
        viewerFollowStatusMap.set(
          String(f.followingUserId),
          f.status === 'PENDING' ? 'PENDING' : 'ACCEPTED'
        );
      }
      for (const rf of incomingRows as any[]) {
        followsViewerSet.add(String(rf.followerUserId));
      }
    }

    const orderedUsers = ids
      .map((uid) => userMap.get(uid))
      .filter(Boolean)
      .map((u: any) => {
        const uid = String(u._id);
        const followStatus: 'NONE' | 'PENDING' | 'ACCEPTED' =
          viewerFollowStatusMap.get(uid) || 'NONE';
        const isFollowedByMe = followStatus === 'ACCEPTED';
        const followsMe = isSelf ? true : uid !== viewerId && followsViewerSet.has(uid);
        return {
          id: uid,
          name: u.name,
          username: u.username || '',
          avatarUrl: u.avatarUrl || '',
          bio: u.bio || '',
          favoriteSport: u.favoriteSport || '',
          city: u.city || '',
          followStatus,
          isFollowedByMe,
          followsMe,
          isMutual: isFollowedByMe && followsMe,
        };
      });

    res.json({ users: orderedUsers });
  } catch (err) {
    console.error('[SocialProfile] Followers list error:', err);
    res.status(500).json({ message: 'Failed to load followers.' });
  }
});

router.get('/community/users/:userId/following', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetId = String(req.params.userId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(targetId)) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    const target: any = await User.findById(targetId).select('isPrivateProfile isActive').lean();
    if (!target || !target.isActive) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    const viewerId = req.user ? String(req.user._id) : '';
    const isSelf = viewerId === targetId;
    if (target.isPrivateProfile && !isSelf) {
      const accepted = viewerId
        ? await UserFollow.findOne({
            followerUserId: viewerId,
            followingUserId: targetId,
            status: 'ACCEPTED',
          }).lean()
        : null;
      if (!accepted) {
        res.status(403).json({ message: 'This profile is private.' });
        return;
      }
    }

    const [rows, targetFollowsViewerDoc] = await Promise.all([
      UserFollow.find({ followerUserId: targetId, status: 'ACCEPTED' })
        .sort({ createdAt: -1 })
        .limit(200)
        .lean(),
      viewerId && !isSelf
        ? UserFollow.findOne({
            followerUserId: targetId,
            followingUserId: viewerId,
            status: 'ACCEPTED',
          }).lean()
        : Promise.resolve(null),
    ]);

    const targetFollowsMe = Boolean(targetFollowsViewerDoc);
    const rawIds = rows.map((r: any) => String(r.followingUserId));
    // When viewing someone else's Following list and they follow the current viewer,
    // pin the current viewer at index 0 even if the following list has >200 entries.
    const ids =
      viewerId && !isSelf && targetFollowsMe
        ? [viewerId, ...rawIds.filter((uid) => uid !== viewerId)]
        : rawIds;

    const allUsers = ids.length
      ? await User.find({ _id: { $in: ids } })
          .select('name username avatarUrl bio favoriteSport city isActive')
          .lean()
      : [];
    const existingSet = new Set<string>(allUsers.map((u: any) => String(u._id)));
    const orphanIds = rows
      .filter((r: any) => !existingSet.has(String(r.followingUserId)))
      .map((r: any) => r._id);
    if (orphanIds.length > 0) {
      await UserFollow.deleteMany({ _id: { $in: orphanIds } }).catch(() => {});
      void syncUserFollowCounts([targetId]).catch(() => {});
    }
    const users = allUsers.filter((u: any) => u.isActive !== false);
    const userMap = new Map<string, any>(users.map((u: any) => [String(u._id), u]));

    const viewerFollowStatusMap = new Map<string, 'ACCEPTED' | 'PENDING'>();
    const followsViewerSet = new Set<string>();
    const otherIds = ids.filter((uid) => uid !== viewerId);
    if (viewerId && otherIds.length > 0) {
      const [outgoingRows, incomingRows] = await Promise.all([
        UserFollow.find({
          followerUserId: viewerId,
          followingUserId: { $in: otherIds },
        })
          .select('followingUserId status')
          .lean(),
        UserFollow.find({
          followerUserId: { $in: otherIds },
          followingUserId: viewerId,
          status: 'ACCEPTED',
        })
          .select('followerUserId')
          .lean(),
      ]);
      for (const f of outgoingRows as any[]) {
        viewerFollowStatusMap.set(
          String(f.followingUserId),
          f.status === 'PENDING' ? 'PENDING' : 'ACCEPTED'
        );
      }
      for (const rf of incomingRows as any[]) {
        followsViewerSet.add(String(rf.followerUserId));
      }
    }

    const orderedUsers = ids
      .map((uid) => userMap.get(uid))
      .filter(Boolean)
      .map((u: any) => {
        const uid = String(u._id);
        const followStatus: 'NONE' | 'PENDING' | 'ACCEPTED' =
          uid === viewerId ? 'NONE' : viewerFollowStatusMap.get(uid) || 'NONE';
        const isFollowedByMe = followStatus === 'ACCEPTED';
        const followsMe = uid !== viewerId && followsViewerSet.has(uid);
        return {
          id: uid,
          name: u.name,
          username: u.username || '',
          avatarUrl: u.avatarUrl || '',
          bio: u.bio || '',
          favoriteSport: u.favoriteSport || '',
          city: u.city || '',
          followStatus,
          isFollowedByMe,
          followsMe,
          isMutual: isFollowedByMe && followsMe,
        };
      });

    res.json({ users: orderedUsers, targetFollowsMe });
  } catch (err) {
    console.error('[SocialProfile] Following list error:', err);
    res.status(500).json({ message: 'Failed to load following.' });
  }
});

// Block / Mute Users
router.post('/community/users/:userId/block', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetId = String(req.params.userId || '').trim();
    const meId = String(req.user!._id);
    if (!mongoose.Types.ObjectId.isValid(targetId) || targetId === meId) {
      res.status(400).json({ message: 'Invalid user ID.' });
      return;
    }

    const me: any = await User.findById(meId);
    if (!me) {
      res.status(404).json({ message: 'Account not found.' });
      return;
    }

    const existing = (me.blockedUserIds || []).map((id: any) => String(id));
    const isBlocked = existing.includes(targetId);

    if (isBlocked) {
      me.blockedUserIds = existing.filter((id: string) => id !== targetId);
    } else {
      me.blockedUserIds = [...existing, targetId];
      // Remove mutual follow relationships when blocking
      await UserFollow.deleteMany({
        $or: [
          { followerUserId: meId, followingUserId: targetId },
          { followerUserId: targetId, followingUserId: meId },
        ],
      });
      await Promise.all([
        updateFollowRequestNotificationState({
          recipientUserId: meId,
          requesterUserId: targetId,
          requestStatus: 'CANCELLED',
        }),
        updateFollowRequestNotificationState({
          recipientUserId: targetId,
          requesterUserId: meId,
          requestStatus: 'CANCELLED',
        }),
      ]);
    }
    await me.save();
    await syncUserFollowCounts([meId, targetId]);

    res.json({ blocked: !isBlocked });
  } catch (err) {
    console.error('[SocialProfile] Block toggle error:', err);
    res.status(500).json({ message: 'Failed to update block setting.' });
  }
});

router.post('/community/users/:userId/mute', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetId = String(req.params.userId || '').trim();
    const meId = String(req.user!._id);
    if (!mongoose.Types.ObjectId.isValid(targetId) || targetId === meId) {
      res.status(400).json({ message: 'Invalid user ID.' });
      return;
    }

    const me: any = await User.findById(meId);
    if (!me) {
      res.status(404).json({ message: 'Account not found.' });
      return;
    }

    const existing = (me.mutedUserIds || []).map((id: any) => String(id));
    const isMuted = existing.includes(targetId);
    me.mutedUserIds = isMuted
      ? existing.filter((id: string) => id !== targetId)
      : [...existing, targetId];
    await me.save();
    invalidateAuthUserCache(meId);

    res.json({ muted: !isMuted });
  } catch (err) {
    console.error('[SocialProfile] Mute toggle error:', err);
    res.status(500).json({ message: 'Failed to update mute setting.' });
  }
});

router.get('/community/me/blocked', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const me: any = await User.findById(req.user!._id).select('blockedUserIds').lean();
    const ids = (me?.blockedUserIds || []).map((id: any) => String(id));
    const users = ids.length
      ? await User.find({ _id: { $in: ids } })
          .select('name username avatarUrl city favoriteSport')
          .lean()
      : [];
    res.json({
      users: users.map((u: any) => ({
        id: String(u._id),
        name: u.name,
        username: u.username || '',
        avatarUrl: u.avatarUrl || '',
        city: u.city || '',
        favoriteSport: u.favoriteSport || '',
      })),
    });
  } catch (err) {
    console.error('[SocialProfile] Blocked users error:', err);
    res.status(500).json({ message: 'Failed to load blocked users.' });
  }
});

// Unified Community Search & Discovery
router.get('/community/discover', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const q = sanitizeText(req.query.q, 80);
    const type = String(req.query.type || 'all').trim().toLowerCase();
    const sport = sanitizeText(req.query.sport, 50);
    const city = sanitizeText(req.query.city, 80);
    const sort = String(req.query.sort || 'popular') === 'recent' ? 'recent' : 'popular';
    const viewerId = req.user ? String(req.user._id) : '';

    const escaped = q ? q.replace(/^@/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
    const regex = escaped ? new RegExp(escaped, 'i') : null;
    const sportRegex = sport ? new RegExp(`^${sport.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') : null;
    const cityRegex = city ? new RegExp(city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : null;

    let blockedSet = new Set<string>();
    let followingSet = new Set<string>();
    let pendingFollowingSet = new Set<string>();
    let followsMeSet = new Set<string>();
    if (viewerId) {
      const [meDoc, reverseBlocks, follows, reverseFollows] = await Promise.all([
        User.findById(viewerId).select('blockedUserIds').lean(),
        User.find({ blockedUserIds: viewerId }).select('_id').lean(),
        UserFollow.find({ followerUserId: viewerId }).select('followingUserId status').lean(),
        UserFollow.find({ followingUserId: viewerId, status: 'ACCEPTED' }).select('followerUserId').lean(),
      ]);
      for (const b of meDoc?.blockedUserIds || []) blockedSet.add(String(b));
      for (const rb of reverseBlocks) blockedSet.add(String((rb as any)._id));
      for (const f of follows) {
        if ((f as any).status === 'ACCEPTED') followingSet.add(String((f as any).followingUserId));
        else if ((f as any).status === 'PENDING') {
          pendingFollowingSet.add(String((f as any).followingUserId));
        }
      }
      for (const rf of reverseFollows) {
        followsMeSet.add(String((rf as any).followerUserId));
      }
    }

    const want = (k: string) => type === 'all' || type === k;

    const userFilter: Record<string, unknown> = { isActive: true };
    if (regex) {
      userFilter.$or = [{ name: regex }, { usernameNormalized: regex }, { city: regex }];
    }
    if (sportRegex) userFilter.favoriteSport = sportRegex;
    if (cityRegex) userFilter.city = cityRegex;

    const playerProfileFilter: Record<string, unknown> = {
      approvalStatus: 'APPROVED',
      'privacySettings.allowPublicSearch': { $ne: false },
    };
    if (regex) {
      playerProfileFilter.$or = [
        { fullName: regex },
        { uniquePlayerId: regex },
        { city: regex },
      ];
    }
    if (cityRegex) playerProfileFilter.city = cityRegex;

    const teamFilter: Record<string, unknown> = { status: { $nin: ['DELETED', 'UNDER_REVIEW'] } };
    if (regex) teamFilter.$or = [{ name: regex }, { shortName: regex }, { city: regex }];
    if (sportRegex) teamFilter.sportType = sportRegex;
    if (cityRegex) teamFilter.city = cityRegex;

    const academyFilter: Record<string, unknown> = { approvalStatus: 'APPROVED' };
    if (regex) academyFilter.$or = [{ name: regex }, { city: regex }, { state: regex }];
    if (cityRegex) academyFilter.city = cityRegex;

    const tournamentFilter: Record<string, unknown> = {
      isPublished: { $ne: false },
      approvalStatus: { $nin: ['PENDING_VERIFICATION', 'UNDER_REVIEW', 'REJECTED'] },
    };
    if (regex) tournamentFilter.$or = [{ name: regex }, { location: regex }, { organizerName: regex }];
    if (sportRegex) tournamentFilter.sportType = sportRegex;
    if (cityRegex) tournamentFilter.location = cityRegex;

    const postFilter: Record<string, unknown> = {
      isDeleted: { $ne: true },
      isHidden: { $ne: true },
      approvalStatus: { $nin: ['PENDING', 'REJECTED'] },
    };
    if (regex) postFilter.$or = [{ caption: regex }, { hashtags: regex }, { location: regex }];
    if (sportRegex) postFilter.sportType = sportRegex;
    if (cityRegex) postFilter.location = cityRegex;

    const [users, verifiedPlayers, rawPlayers, teams, academies, tournaments, posts] = await Promise.all([
      want('users')
        ? User.find(userFilter)
            .select('name username avatarUrl bio city favoriteSport followersCount suspendedUntil')
            .sort(sort === 'popular' ? { followersCount: -1, createdAt: -1 } : { createdAt: -1 })
            .limit(24)
            .lean()
        : Promise.resolve([]),
      want('players')
        ? PlayerProfile.find(playerProfileFilter)
            .select('userId uniquePlayerId fullName profilePhotoUrl city state')
            .sort({ approvedAt: -1, createdAt: -1 })
            .limit(20)
            .lean()
            .catch(() => [])
        : Promise.resolve([]),
      want('players') && (regex || sportRegex)
        ? Player.find({
            ...(regex ? { $or: [{ name: regex }, { role: regex }] } : {}),
            ...(sportRegex ? { sportType: sportRegex } : {}),
          })
            .select('name sportType role avatarUrl isVerified userId')
            .limit(15)
            .lean()
            .catch(() => [])
        : Promise.resolve([]),
      want('teams')
        ? Team.find(teamFilter)
            .select('name shortName logoUrl sportType city followersCount')
            .sort(sort === 'popular' ? { followersCount: -1, name: 1 } : { createdAt: -1 })
            .limit(20)
            .lean()
        : Promise.resolve([]),
      want('academies')
        ? Academy.find(academyFilter)
            .select('name logoUrl city state admissionOpen')
            .sort({ createdAt: -1 })
            .limit(20)
            .lean()
            .catch(() => [])
        : Promise.resolve([]),
      want('tournaments')
        ? Tournament.find(tournamentFilter)
            .select('name sportType location status logoUrl startDate followersCount')
            .sort(sort === 'popular' ? { followersCount: -1, createdAt: -1 } : { createdAt: -1 })
            .limit(20)
            .lean()
        : Promise.resolve([]),
      want('posts')
        ? SocialPost.find(postFilter)
            .sort(sort === 'popular' ? { likesCount: -1, createdAt: -1 } : { createdAt: -1 })
            .limit(20)
            .lean()
        : Promise.resolve([]),
    ]);

    // Filter out blocked/suspended users
    const filteredUsers = (users as any[]).filter((u) => {
      const uid = String(u._id);
      if (blockedSet.has(uid)) return false;
      if (u.suspendedUntil && new Date(u.suspendedUntil).getTime() > Date.now()) return false;
      return true;
    });

    // Hydrate post authors cleanly & enforce private account protection
    const postAuthorIds = Array.from(new Set((posts as any[]).map((p) => String(p.authorUserId))));
    const postAuthors = postAuthorIds.length
      ? await User.find({ _id: { $in: postAuthorIds }, isActive: true })
          .select('name username avatarUrl isPrivateProfile suspendedUntil')
          .lean()
      : [];
    const postAuthorMap = new Map<string, any>(postAuthors.map((u: any) => [String(u._id), u]));
    const visibleDiscoverPosts = (posts as any[]).filter((p) => {
      const aid = String(p.authorUserId);
      if (blockedSet.has(aid)) return false;
      const author = postAuthorMap.get(aid);
      if (!author) return false;
      if (author.suspendedUntil && new Date(author.suspendedUntil).getTime() > Date.now()) {
        return false;
      }
      if (author.isPrivateProfile && aid !== viewerId && !followingSet.has(aid)) {
        return false;
      }
      return true;
    });

    // Attach verified player sports if needed
    const vpIds = (verifiedPlayers as any[]).map((p) => p._id);
    const sportProfiles = vpIds.length
      ? await PlayerSportProfile.find({ playerProfileId: { $in: vpIds } })
          .select('playerProfileId sportName playingRole')
          .lean()
          .catch(() => [])
      : [];
    const sportMap = new Map<string, string[]>();
    for (const sp of sportProfiles as any[]) {
      const pid = String(sp.playerProfileId);
      const list = sportMap.get(pid) || [];
      if (sp.sportName && !list.includes(sp.sportName)) list.push(sp.sportName);
      sportMap.set(pid, list);
    }

    res.json({
      query: q,
      users: filteredUsers.map((u) => {
        const uid = String(u._id);
        const isFollowedByMe = followingSet.has(uid);
        const followStatus: 'NONE' | 'PENDING' | 'ACCEPTED' = isFollowedByMe
          ? 'ACCEPTED'
          : pendingFollowingSet.has(uid)
            ? 'PENDING'
            : 'NONE';
        const followsMe = followsMeSet.has(uid);
        return {
          id: uid,
          name: u.name,
          username: u.username || '',
          avatarUrl: u.avatarUrl || '',
          bio: u.bio || '',
          city: u.city || '',
          favoriteSport: u.favoriteSport || '',
          followersCount: Number(u.followersCount || 0),
          followStatus,
          isFollowedByMe,
          followsMe,
          isMutual: isFollowedByMe && followsMe,
        };
      }),
      players: [
        ...(verifiedPlayers as any[]).map((vp) => ({
          id: String(vp._id),
          uniquePlayerId: vp.uniquePlayerId || null,
          name: vp.fullName,
          avatarUrl: vp.profilePhotoUrl || '',
          city: vp.city || '',
          sports: sportMap.get(String(vp._id)) || [],
          isVerified: true,
        })),
        ...(rawPlayers as any[]).map((rp) => ({
          id: String(rp._id),
          uniquePlayerId: null,
          name: rp.name,
          avatarUrl: rp.avatarUrl || '',
          city: '',
          sports: rp.sportType ? [rp.sportType] : [],
          isVerified: Boolean(rp.isVerified),
        })),
      ],
      teams: (teams as any[]).map((tm) => ({
        id: String(tm._id),
        name: tm.name,
        shortName: tm.shortName || '',
        logoUrl: tm.logoUrl || '',
        sportType: tm.sportType,
        city: tm.city || '',
      })),
      academies: (academies as any[]).map((ac) => ({
        id: String(ac._id),
        name: ac.name,
        logoUrl: ac.logoUrl || '',
        city: ac.city || '',
        state: ac.state || '',
        admissionOpen: Boolean(ac.admissionOpen),
      })),
      tournaments: (tournaments as any[]).map((tr) => ({
        id: String(tr._id),
        name: tr.name,
        sportType: tr.sportType,
        location: tr.location || '',
        status: tr.status || '',
        logoUrl: tr.logoUrl || '',
      })),
      posts: visibleDiscoverPosts.map((p) => {
        const a = postAuthorMap.get(String(p.authorUserId));
        return {
          id: String(p._id),
          caption: p.caption || '',
          category: p.category,
          sportType: p.sportType || '',
          mediaItems: p.mediaItems || [],
          likesCount: Number(p.likesCount || 0),
          commentsCount: Number(p.commentsCount || 0),
          author: a
            ? { id: String(a._id), name: a.name, username: a.username || '', avatarUrl: a.avatarUrl || '' }
            : null,
          createdAt: p.createdAt,
        };
      }),
    });
  } catch (err) {
    console.error('[SocialProfile] Discover error:', err);
    res.status(500).json({ message: 'Failed to search community.' });
  }
});

export default router;

import crypto from 'crypto';
import mongoose from 'mongoose';
import { Router } from 'express';
import type { Response } from 'express';
import {
  ADMIN_PORTAL_ROLES,
  User,
} from '../models/User.ts';
import { Team } from '../models/Team.ts';
import { Player } from '../models/Player.ts';
import { PlayerProfile } from '../models/PlayerProfile.ts';
import { Tournament } from '../models/Tournament.ts';
import { TournamentRegistration } from '../models/TournamentRegistration.ts';
import {
  TeamInvitation,
  TeamMembership,
  type TeamRoleInTeam,
} from '../models/TeamSocial.ts';
import {
  authenticate,
  optionalAuthenticate,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { notifyUser } from '../utils/notifications.ts';
import { ensureCreatorMembership } from '../utils/teamMembershipBackfill.ts';
import { sanitizeText } from '../utils/sanitize.ts';
import { normalizeUsername } from '../utils/username.ts';
import { getTeamSquadLimits } from '../utils/teamSquadLimits.ts';

const router = Router();

const VALID_ROLES_IN_TEAM: TeamRoleInTeam[] = [
  'CAPTAIN',
  'VICE_CAPTAIN',
  'PLAYER',
  'MANAGER',
  'COACH',
];

function hashInviteToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function generateInviteToken(): string {
  return crypto.randomBytes(18).toString('base64url');
}

async function canManageTeamRoster(user: any, team: any): Promise<boolean> {
  if (!user || !team) return false;
  if (
    ADMIN_PORTAL_ROLES.includes(user.role) &&
    (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN' || user.permissions?.manageTeams)
  ) {
    return true;
  }
  const uid = String(user._id);
  if (team.createdBy && String(team.createdBy) === uid) return true;

  const membership: any = await TeamMembership.findOne({
    teamId: String(team._id),
    userId: uid,
    status: 'APPROVED',
  }).lean();
  if (membership && ['CAPTAIN', 'VICE_CAPTAIN', 'MANAGER', 'COACH'].includes(membership.roleInTeam)) {
    return true;
  }

  const reg = await TournamentRegistration.findOne({
    teamId: String(team._id),
    captainUserId: uid,
    status: { $in: ['APPROVED', 'PENDING_REAPPROVAL'] },
  })
    .select('_id')
    .lean();
  return Boolean(reg);
}

async function syncPlayerRosterEntryOnApproval(
  team: any,
  targetUser: any,
  actorId: mongoose.Types.ObjectId | string
): Promise<{ playerId: mongoose.Types.ObjectId | null; playerProfileId: mongoose.Types.ObjectId | null }> {
  const targetUid = String(targetUser._id);
  const profile: any = await PlayerProfile.findOne({ userId: targetUid })
    .select('_id uniquePlayerId fullName profilePhotoUrl dateOfBirth isMinor approvalStatus')
    .lean()
    .catch(() => null);

  const playerProfileId = profile?._id ? (profile._id as mongoose.Types.ObjectId) : null;
  const targetName = (profile?.fullName || targetUser.name || targetUser.username || 'Player').trim();
  const teamPlayers: any[] = await Player.find({ teamId: String(team._id) })
    .select('_id name avatarUrl')
    .lean();

  const norm = targetName.toLowerCase();
  const existingByName = teamPlayers.find((p) => String(p.name || '').trim().toLowerCase() === norm);
  if (existingByName) {
    return {
      playerId: existingByName._id as mongoose.Types.ObjectId,
      playerProfileId,
    };
  }

  // Also check if this user previously had a Player doc from leaving/rejoining
  const previousPlayer: any = await Player.findOne({
    createdBy: targetUid,
    sportType: team.sportType || 'Cricket',
    teamId: null,
  }).lean();

  if (previousPlayer) {
    await Player.updateOne(
      { _id: previousPlayer._id },
      {
        $set: {
          teamId: team._id,
          avatarUrl: targetUser.avatarUrl || profile?.profilePhotoUrl || previousPlayer.avatarUrl || '',
          isVerified: profile?.approvalStatus === 'APPROVED',
          updatedBy: actorId,
        },
      }
    );
    return {
      playerId: previousPlayer._id as mongoose.Types.ObjectId,
      playerProfileId,
    };
  }

  const createdPlayer: any = await Player.create({
    name: targetName.slice(0, 120),
    teamId: team._id,
    sportType: team.sportType || 'Cricket',
    role: 'Player',
    avatarUrl: targetUser.avatarUrl || profile?.profilePhotoUrl || '',
    dateOfBirth: profile?.dateOfBirth || '',
    isMinor: Boolean(profile?.isMinor),
    isVerified: profile?.approvalStatus === 'APPROVED',
    createdBy: targetUser._id,
    updatedBy: actorId,
  });

  return {
    playerId: createdPlayer._id as mongoose.Types.ObjectId,
    playerProfileId,
  };
}

async function getTeamCaptainUserIds(team: any): Promise<string[]> {
  const ids = new Set<string>();
  if (team?.createdBy) ids.add(String(team.createdBy));
  const managers: any[] = await TeamMembership.find({
    teamId: String(team._id),
    status: 'APPROVED',
    roleInTeam: { $in: ['CAPTAIN', 'VICE_CAPTAIN', 'MANAGER', 'COACH'] },
  })
    .select('userId')
    .lean();
  for (const m of managers) {
    if (m.userId) ids.add(String(m.userId));
  }
  return Array.from(ids);
}

// 1. Get caller's teams (both owned/captained and joined via approved TeamMembership) + pending invites/requests
router.get('/teams/my', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const uid = String(req.user!._id);
    // Ensure creator & registration captain memberships exist lazily
    const [ownedTeams, captainRegs]: any[] = await Promise.all([
      Team.find({ createdBy: uid }).select('_id').lean(),
      TournamentRegistration.find({
        captainUserId: uid,
        teamId: { $ne: null },
        status: { $in: ['APPROVED', 'PENDING_REAPPROVAL'] },
      })
        .select('teamId')
        .lean(),
    ]);

    for (const ot of ownedTeams) {
      await ensureCreatorMembership(ot._id, uid, 'CREATOR');
    }
    for (const cr of captainRegs) {
      if (cr.teamId) await ensureCreatorMembership(cr.teamId, uid, 'ROSTER_SYNC');
    }

    const myMemberships: any[] = await TeamMembership.find({ userId: uid })
      .sort({ updatedAt: -1 })
      .lean();

    const approvedMems = myMemberships.filter((m) => m.status === 'APPROVED');
    const invitedMems = myMemberships.filter((m) => m.status === 'INVITED');
    const pendingReqMems = myMemberships.filter((m) => m.status === 'PENDING_REQUEST');

    const allTeamIds = Array.from(
      new Set(myMemberships.map((m) => String(m.teamId)).filter((id) => mongoose.Types.ObjectId.isValid(id)))
    );

    const teamsDocs: any[] =
      allTeamIds.length > 0 ? await Team.find({ _id: { $in: allTeamIds } }).lean() : [];
    const teamMap = new Map<string, any>(teamsDocs.map((t) => [String(t._id), t]));

    const tournamentIds = Array.from(
      new Set(
        teamsDocs
          .map((t) => (t.tournamentId ? String(t.tournamentId) : ''))
          .filter((id) => mongoose.Types.ObjectId.isValid(id))
      )
    );
    const tournaments: any[] =
      tournamentIds.length > 0
        ? await Tournament.find({ _id: { $in: tournamentIds } }).select('name sportType').lean()
        : [];
    const tourMap = new Map<string, any>(tournaments.map((tr) => [String(tr._id), tr]));

    const approvedTeamIds = approvedMems.map((m) => String(m.teamId));
    const [allTeamApprovedMembers, teamPlayers]: any[] =
      approvedTeamIds.length > 0
        ? await Promise.all([
            TeamMembership.find({
              teamId: { $in: approvedTeamIds },
              status: 'APPROVED',
            })
              .sort({ joinedAt: 1 })
              .lean(),
            Player.find({ teamId: { $in: approvedTeamIds } }).select('_id teamId').lean(),
          ])
        : [[], []];

    const memberUserIds: string[] = Array.from(
      new Set<string>(allTeamApprovedMembers.map((m: any) => String(m.userId)).filter(Boolean))
    );
    const inviterIds: string[] = Array.from(
      new Set<string>(
        invitedMems.map((m: any) => (m.invitedByUserId ? String(m.invitedByUserId) : '')).filter(Boolean)
      )
    );
    const allUserIdsToFetch: string[] = Array.from(new Set<string>([...memberUserIds, ...inviterIds]));
    const usersDocs: any[] =
      allUserIdsToFetch.length > 0
        ? await User.find({ _id: { $in: allUserIdsToFetch } })
            .select('name username avatarUrl')
            .lean()
        : [];
    const userMap = new Map<string, any>(usersDocs.map((u: any) => [String(u._id), u]));

    const memberCountByTeam = new Map<string, number>();
    const membersPreviewByTeam = new Map<string, any[]>();
    for (const m of allTeamApprovedMembers) {
      const tid = String(m.teamId);
      memberCountByTeam.set(tid, (memberCountByTeam.get(tid) || 0) + 1);
      const list = membersPreviewByTeam.get(tid) || [];
      if (list.length < 6) {
        const u = userMap.get(String(m.userId));
        if (u) {
          list.push({
            userId: String(u._id),
            name: u.name,
            username: u.username || '',
            avatarUrl: u.avatarUrl || '',
            roleInTeam: m.roleInTeam,
          });
          membersPreviewByTeam.set(tid, list);
        }
      }
    }

    const playerCountByTeam = new Map<string, number>();
    for (const p of teamPlayers) {
      const tid = p.teamId ? String(p.teamId) : '';
      if (tid) playerCountByTeam.set(tid, (playerCountByTeam.get(tid) || 0) + 1);
    }

    const myTeams = (
      await Promise.all(
        approvedMems.map(async (m) => {
          const t = teamMap.get(String(m.teamId));
          if (!t) return null;
          const tr = t.tournamentId ? tourMap.get(String(t.tournamentId)) : null;
          const squadLimits = await getTeamSquadLimits(t);
          return {
            id: String(t._id),
            name: t.name,
            shortName: t.shortName || '',
            logoUrl: t.logoUrl || '',
            sportType: t.sportType || 'Cricket',
            city: t.city || '',
            captainName: t.captainName || '',
            tournamentName: tr?.name || '',
            myRoleInTeam: m.roleInTeam || 'PLAYER',
            joinedVia: m.joinedVia || 'CREATOR',
            joinedAt: m.joinedAt || m.createdAt,
            memberCount: memberCountByTeam.get(String(t._id)) || 1,
            playerCount: squadLimits.currentCount,
            maxSquadSize: squadLimits.maxSquadSize,
            slotsAvailable: squadLimits.slotsAvailable,
            isFull: squadLimits.isFull,
            squadLimits,
            membersPreview: membersPreviewByTeam.get(String(t._id)) || [],
          };
        })
      )
    ).filter(Boolean);

    // Fetch active direct invitations for invitedMems
    const activeDirectInvites: any[] =
      invitedMems.length > 0
        ? await TeamInvitation.find({
            targetUserId: uid,
            inviteType: 'DIRECT_USER',
            status: 'ACTIVE',
          })
            .sort({ createdAt: -1 })
            .lean()
        : [];
    const inviteByTeamId = new Map<string, any>();
    for (const inv of activeDirectInvites) {
      const tid = String(inv.teamId);
      if (!inviteByTeamId.has(tid)) inviteByTeamId.set(tid, inv);
    }

    const pendingInvites = invitedMems
      .map((m) => {
        const tid = String(m.teamId);
        const t = teamMap.get(tid);
        if (!t) return null;
        const inv = inviteByTeamId.get(tid);
        const inviter = m.invitedByUserId ? userMap.get(String(m.invitedByUserId)) : null;
        return {
          membershipId: String(m._id),
          teamId: tid,
          teamName: t.name,
          teamLogoUrl: t.logoUrl || '',
          sportType: t.sportType || 'Cricket',
          city: t.city || '',
          roleInTeam: m.roleInTeam || 'PLAYER',
          token: inv?.token || '',
          inviteId: inv ? String(inv._id) : '',
          invitedBy: inviter
            ? { id: String(inviter._id), name: inviter.name, username: inviter.username || '' }
            : null,
          createdAt: inv?.createdAt || m.updatedAt,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x && x.token));

    const pendingRequests = pendingReqMems
      .map((m) => {
        const tid = String(m.teamId);
        const t = teamMap.get(tid);
        if (!t) return null;
        return {
          membershipId: String(m._id),
          teamId: tid,
          teamName: t.name,
          teamLogoUrl: t.logoUrl || '',
          sportType: t.sportType || 'Cricket',
          city: t.city || '',
          requestedAt: m.updatedAt || m.createdAt,
        };
      })
      .filter(Boolean);

    res.json({ teams: myTeams, pendingInvites, pendingRequests });
  } catch (err) {
    console.error('[TeamSocial] GET /teams/my error:', err);
    res.status(500).json({ message: 'Failed to load your teams.' });
  }
});

// 2. Get approved squad memberships + (for captains/managers) pending join requests & active invites
router.get(
  '/teams/:teamId/roster-management',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(teamId)) {
        res.status(400).json({ message: 'Invalid team ID.' });
        return;
      }

      const team: any = await Team.findById(teamId).lean();
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }

      if (team.createdBy) {
        await ensureCreatorMembership(team._id, team.createdBy, 'CREATOR');
      }

      const viewerId = req.user ? String(req.user._id) : '';
      const isCaptainOrManager = viewerId ? await canManageTeamRoster(req.user, team) : false;

      const allMemberships: any[] = await TeamMembership.find({ teamId })
        .sort({ joinedAt: 1, createdAt: 1 })
        .lean();

      const approved = allMemberships.filter((m) => m.status === 'APPROVED');
      const pendingRequestsRaw = isCaptainOrManager
        ? allMemberships.filter((m) => m.status === 'PENDING_REQUEST')
        : [];
      const invitedRaw = isCaptainOrManager
        ? allMemberships.filter((m) => m.status === 'INVITED')
        : [];

      const relevantUserIds = Array.from(
        new Set([
          ...approved.map((m) => String(m.userId)),
          ...pendingRequestsRaw.map((m) => String(m.userId)),
          ...invitedRaw.map((m) => String(m.userId)),
        ])
      ).filter((id) => mongoose.Types.ObjectId.isValid(id));

      const [usersDocs, profilesDocs]: any[] =
        relevantUserIds.length > 0
          ? await Promise.all([
              User.find({ _id: { $in: relevantUserIds } })
                .select('name username avatarUrl favoriteSport city')
                .lean(),
              PlayerProfile.find({ userId: { $in: relevantUserIds } })
                .select('userId uniquePlayerId approvalStatus')
                .lean(),
            ])
          : [[], []];

      const userMap = new Map<string, any>(usersDocs.map((u: any) => [String(u._id), u]));
      const profileByUid = new Map<string, any>(profilesDocs.map((p: any) => [String(p.userId), p]));

      const mapMember = (m: any) => {
        const uid = String(m.userId);
        const u = userMap.get(uid);
        const prof = profileByUid.get(uid);
        return {
          id: String(m._id),
          teamId: String(m.teamId),
          userId: uid,
          name: u?.name || 'Player',
          username: u?.username || '',
          avatarUrl: u?.avatarUrl || '',
          city: u?.city || '',
          favoriteSport: u?.favoriteSport || '',
          uniquePlayerId: prof?.uniquePlayerId || null,
          isVerifiedPlayer: prof?.approvalStatus === 'APPROVED',
          roleInTeam: m.roleInTeam,
          status: m.status,
          joinedVia: m.joinedVia,
          requestMessage: m.requestMessage || '',
          playerId: m.playerId ? String(m.playerId) : null,
          joinedAt: m.joinedAt || m.createdAt,
          isCreator: Boolean(team.createdBy && String(team.createdBy) === uid),
        };
      };

      let activeInvites: any[] = [];
      if (isCaptainOrManager) {
        const now = Date.now();
        const rawInvites: any[] = await TeamInvitation.find({
          teamId,
          status: 'ACTIVE',
        })
          .sort({ createdAt: -1 })
          .limit(30)
          .lean();

        const inviteTargetIds = rawInvites
          .map((inv) => (inv.targetUserId ? String(inv.targetUserId) : ''))
          .filter((id) => mongoose.Types.ObjectId.isValid(id));
        const inviteTargetUsers: any[] =
          inviteTargetIds.length > 0
            ? await User.find({ _id: { $in: inviteTargetIds } })
                .select('name username avatarUrl')
                .lean()
            : [];
        const inviteTargetMap = new Map<string, any>(
          inviteTargetUsers.map((u) => [String(u._id), u])
        );

        activeInvites = rawInvites
          .filter((inv) => {
            if (inv.expiresAt && new Date(inv.expiresAt).getTime() <= now) return false;
            if (inv.maxUses && inv.usesCount >= inv.maxUses) return false;
            return true;
          })
          .map((inv) => {
            const tu = inv.targetUserId ? inviteTargetMap.get(String(inv.targetUserId)) : null;
            return {
              id: String(inv._id),
              teamId: String(inv.teamId),
              inviteType: inv.inviteType,
              token: inv.token,
              inviteUrl: `/teams/invite/${inv.token}`,
              requiresCaptainApproval: Boolean(inv.requiresCaptainApproval),
              maxUses: inv.maxUses ?? null,
              usesCount: inv.usesCount || 0,
              expiresAt: inv.expiresAt || null,
              targetUser: tu
                ? {
                    id: String(tu._id),
                    name: tu.name,
                    username: tu.username || '',
                    avatarUrl: tu.avatarUrl || '',
                  }
                : null,
              targetUniquePlayerId: inv.targetUniquePlayerId || '',
              createdAt: inv.createdAt,
            };
          });
      }

      const myMem = viewerId
        ? allMemberships.find((m) => String(m.userId) === viewerId) || null
        : null;
      const squadLimits = await getTeamSquadLimits(team);

      res.json({
        isCaptainOrManager,
        squadLimits,
        myMembership: myMem
          ? {
              id: String(myMem._id),
              status: myMem.status,
              roleInTeam: myMem.roleInTeam,
              isCreator: Boolean(team.createdBy && String(team.createdBy) === viewerId),
            }
          : null,
        members: approved.map(mapMember),
        pendingRequests: pendingRequestsRaw.map(mapMember),
        invitedMembers: invitedRaw.map(mapMember),
        activeInvites,
      });
    } catch (err) {
      console.error('[TeamSocial] GET /teams/:teamId/roster-management error:', err);
      res.status(500).json({ message: 'Failed to load squad management details.' });
    }
  }
);

// 3. Search users by @username, name, or uniquePlayerId (ML-PLY-...) to invite to team
router.get(
  '/teams/:teamId/invite-candidates',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(teamId)) {
        res.status(400).json({ message: 'Invalid team ID.' });
        return;
      }

      const team: any = await Team.findById(teamId).lean();
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }
      if (!(await canManageTeamRoster(req.user, team))) {
        res.status(403).json({ message: 'Only team captains or managers can invite players.' });
        return;
      }

      const rawQ = sanitizeText(req.query.q, 80).replace(/^@/, '').trim();
      if (!rawQ) {
        res.json({ candidates: [] });
        return;
      }

      const escaped = rawQ.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');

      const [matchedUsers, matchedProfiles]: any[] = await Promise.all([
        User.find({
          isActive: true,
          $or: [{ name: regex }, { username: regex }, { usernameNormalized: regex }],
        })
          .select('name username avatarUrl favoriteSport city')
          .limit(20)
          .lean(),
        PlayerProfile.find({
          $or: [{ uniquePlayerId: regex }, { fullName: regex }],
        })
          .select('userId uniquePlayerId fullName profilePhotoUrl approvalStatus')
          .limit(20)
          .lean(),
      ]);

      const extraProfileUserIds: string[] = matchedProfiles
        .map((p: any) => String(p.userId))
        .filter((uid: string) => mongoose.Types.ObjectId.isValid(uid));

      const extraUsers: any[] =
        extraProfileUserIds.length > 0
          ? await User.find({ _id: { $in: extraProfileUserIds }, isActive: true })
              .select('name username avatarUrl favoriteSport city')
              .lean()
          : [];

      const userMap = new Map<string, any>();
      for (const u of [...matchedUsers, ...extraUsers]) {
        userMap.set(String(u._id), u);
      }

      const allCandidateIds = Array.from(userMap.keys());
      const [existingMemberships, allProfiles]: any[] =
        allCandidateIds.length > 0
          ? await Promise.all([
              TeamMembership.find({ teamId, userId: { $in: allCandidateIds } }).lean(),
              PlayerProfile.find({ userId: { $in: allCandidateIds } })
                .select('userId uniquePlayerId approvalStatus')
                .lean(),
            ])
          : [[], []];

      const memByUid = new Map<string, any>(
        existingMemberships.map((m: any) => [String(m.userId), m])
      );
      const profByUid = new Map<string, any>(
        allProfiles.map((p: any) => [String(p.userId), p])
      );

      const candidates = allCandidateIds.slice(0, 20).map((uid) => {
        const u = userMap.get(uid);
        const mem = memByUid.get(uid);
        const prof = profByUid.get(uid);
        return {
          userId: uid,
          name: u.name,
          username: u.username || '',
          avatarUrl: u.avatarUrl || '',
          favoriteSport: u.favoriteSport || '',
          city: u.city || '',
          uniquePlayerId: prof?.uniquePlayerId || null,
          isVerifiedPlayer: prof?.approvalStatus === 'APPROVED',
          membershipStatus: mem?.status || 'NONE',
        };
      });

      res.json({ candidates });
    } catch (err) {
      console.error('[TeamSocial] GET /invite-candidates error:', err);
      res.status(500).json({ message: 'Failed to search players.' });
    }
  }
);

// 4. Invite registered user directly by userId, @username, or uniquePlayerId
router.post(
  '/teams/:teamId/invites/user',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(teamId)) {
        res.status(400).json({ message: 'Invalid team ID.' });
        return;
      }

      const team: any = await Team.findById(teamId).lean();
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }
      if (!(await canManageTeamRoster(req.user, team))) {
        res.status(403).json({ message: 'Only team captains, managers, or coaches can send team invites.' });
        return;
      }

      const squadLimits = await getTeamSquadLimits(team);
      if (squadLimits.isFull) {
        res.status(409).json({
          message: `${team.name} has reached the maximum ${team.sportType || 'sport'} squad size (${squadLimits.maxSquadSize} players).`,
        });
        return;
      }

      let targetUser: any = null;
      let resolvedPlayerIdStr = '';

      if (req.body.targetUserId && mongoose.Types.ObjectId.isValid(String(req.body.targetUserId))) {
        targetUser = await User.findOne({ _id: String(req.body.targetUserId), isActive: true })
          .select('_id name username avatarUrl')
          .lean();
      } else if (typeof req.body.uniquePlayerId === 'string' && req.body.uniquePlayerId.trim()) {
        const upid = req.body.uniquePlayerId.trim().toUpperCase();
        const prof: any = await PlayerProfile.findOne({ uniquePlayerId: upid }).lean();
        if (prof?.userId) {
          resolvedPlayerIdStr = upid;
          targetUser = await User.findOne({ _id: prof.userId, isActive: true })
            .select('_id name username avatarUrl')
            .lean();
        }
      } else if (typeof req.body.username === 'string' && req.body.username.trim()) {
        const norm = normalizeUsername(req.body.username);
        if (norm) {
          targetUser = await User.findOne({
            $or: [{ usernameNormalized: norm }, { username: norm }],
            isActive: true,
          })
            .select('_id name username avatarUrl')
            .lean();
        }
      }

      if (!targetUser) {
        res.status(404).json({ message: 'Player account not found.' });
        return;
      }

      const targetUid = String(targetUser._id);
      if (targetUid === String(req.user!._id)) {
        res.status(400).json({ message: 'You are already managing this team.' });
        return;
      }

      const existingMem: any = await TeamMembership.findOne({
        teamId,
        userId: targetUid,
      }).lean();

      if (existingMem && existingMem.status === 'APPROVED') {
        res.status(400).json({ message: 'This player is already a member of your team.' });
        return;
      }

      const profile: any = await PlayerProfile.findOne({ userId: targetUid })
        .select('_id uniquePlayerId')
        .lean()
        .catch(() => null);
      if (profile?.uniquePlayerId) resolvedPlayerIdStr = profile.uniquePlayerId;

      const requestedRole = String(req.body.roleInTeam || 'PLAYER').toUpperCase();
      const roleInTeam: TeamRoleInTeam = VALID_ROLES_IN_TEAM.includes(
        requestedRole as TeamRoleInTeam
      )
        ? (requestedRole as TeamRoleInTeam)
        : 'PLAYER';

      // Revoke older active direct invite to same user for this team
      await TeamInvitation.updateMany(
        { teamId, targetUserId: targetUid, inviteType: 'DIRECT_USER', status: 'ACTIVE' },
        { $set: { status: 'REVOKED' } }
      );

      const token = generateInviteToken();
      const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

      const invite: any = await TeamInvitation.create({
        teamId: team._id,
        createdByUserId: req.user!._id,
        inviteType: 'DIRECT_USER',
        targetUserId: targetUser._id,
        targetUniquePlayerId: resolvedPlayerIdStr,
        token,
        tokenHash: hashInviteToken(token),
        requiresCaptainApproval: false,
        maxUses: 1,
        usesCount: 0,
        expiresAt,
        status: 'ACTIVE',
      });

      const membership: any = existingMem
        ? await TeamMembership.findOneAndUpdate(
            { _id: existingMem._id },
            {
              $set: {
                roleInTeam,
                status: 'INVITED',
                joinedVia: 'USER_INVITE',
                invitedByUserId: req.user!._id,
                playerProfileId: profile?._id || existingMem.playerProfileId || null,
                removedAt: null,
              },
            },
            { new: true }
          ).lean()
        : await TeamMembership.create({
            teamId: team._id,
            userId: targetUser._id,
            playerProfileId: profile?._id || null,
            roleInTeam,
            status: 'INVITED',
            joinedVia: 'USER_INVITE',
            invitedByUserId: req.user!._id,
          });

      await notifyUser({
        userId: targetUid,
        type: 'TEAM_INVITE',
        title: `Team Invite: ${team.name}`,
        message: `${req.user!.name} invited you to join ${team.name} (${team.sportType}). Review the squad and accept or decline.`,
        entityType: 'TeamInvitation',
        entityId: String(invite._id),
        link: `/teams/invite/${token}`,
        dedupeKey: `team-invite-${String(invite._id)}`,
        respectPreference: true,
        metadata: {
          teamId: String(team._id),
          inviteToken: token,
        },
      });

      res.status(201).json({
        invite: {
          id: String(invite._id),
          token,
          inviteUrl: `/teams/invite/${token}`,
          inviteType: invite.inviteType,
          expiresAt: invite.expiresAt,
          targetUser: {
            id: targetUid,
            name: targetUser.name,
            username: targetUser.username || '',
            avatarUrl: targetUser.avatarUrl || '',
          },
        },
        membership: {
          id: String(membership._id),
          status: membership.status,
          roleInTeam: membership.roleInTeam,
        },
      });
    } catch (err) {
      console.error('[TeamSocial] POST /invites/user error:', err);
      res.status(500).json({ message: 'Failed to send team invitation.' });
    }
  }
);

// 5. Generate shareable invite link & QR token
router.post(
  '/teams/:teamId/invites/link',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(teamId)) {
        res.status(400).json({ message: 'Invalid team ID.' });
        return;
      }

      const team: any = await Team.findById(teamId).lean();
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }
      if (!(await canManageTeamRoster(req.user, team))) {
        res.status(403).json({ message: 'Only team captains or managers can generate invite links.' });
        return;
      }

      const requiresCaptainApproval = Boolean(req.body.requiresCaptainApproval);
      const rawDays = Number(req.body.expiresInDays);
      const expiresInDays = Number.isFinite(rawDays) && rawDays > 0 && rawDays <= 90 ? rawDays : 14;
      const rawMaxUses = req.body.maxUses ? Number(req.body.maxUses) : null;
      const maxUses =
        rawMaxUses && Number.isFinite(rawMaxUses) && rawMaxUses >= 1 && rawMaxUses <= 500
          ? Math.floor(rawMaxUses)
          : null;

      const token = generateInviteToken();
      const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

      const invite: any = await TeamInvitation.create({
        teamId: team._id,
        createdByUserId: req.user!._id,
        inviteType: 'LINK_OR_QR',
        token,
        tokenHash: hashInviteToken(token),
        requiresCaptainApproval,
        maxUses,
        usesCount: 0,
        expiresAt,
        status: 'ACTIVE',
      });

      res.status(201).json({
        invite: {
          id: String(invite._id),
          teamId: String(team._id),
          inviteType: invite.inviteType,
          token,
          inviteUrl: `/teams/invite/${token}`,
          requiresCaptainApproval: invite.requiresCaptainApproval,
          maxUses: invite.maxUses ?? null,
          usesCount: 0,
          expiresAt: invite.expiresAt,
          createdAt: invite.createdAt,
        },
      });
    } catch (err) {
      console.error('[TeamSocial] POST /invites/link error:', err);
      res.status(500).json({ message: 'Failed to generate team invite link.' });
    }
  }
);

// 6. Revoke active invite link or user invite
router.delete(
  '/teams/:teamId/invites/:inviteId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId, inviteId } = req.params;
      if (
        !mongoose.Types.ObjectId.isValid(teamId) ||
        !mongoose.Types.ObjectId.isValid(inviteId)
      ) {
        res.status(400).json({ message: 'Invalid team or invite ID.' });
        return;
      }

      const team: any = await Team.findById(teamId).lean();
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }
      if (!(await canManageTeamRoster(req.user, team))) {
        res.status(403).json({ message: 'Not authorized to revoke team invites.' });
        return;
      }

      const invite: any = await TeamInvitation.findOne({ _id: inviteId, teamId }).lean();
      if (!invite) {
        res.status(404).json({ message: 'Invite not found.' });
        return;
      }

      await TeamInvitation.updateOne({ _id: inviteId }, { $set: { status: 'REVOKED' } });
      if (invite.inviteType === 'DIRECT_USER' && invite.targetUserId) {
        await TeamMembership.updateOne(
          { teamId, userId: String(invite.targetUserId), status: 'INVITED' },
          { $set: { status: 'REJECTED' } }
        );
      }

      res.json({ ok: true });
    } catch (err) {
      console.error('[TeamSocial] DELETE /invites error:', err);
      res.status(500).json({ message: 'Failed to revoke invite.' });
    }
  }
);

// 7. STRICTLY READ-ONLY invite preview/inspection endpoint (NEVER auto-joins or mutates membership)
router.get(
  '/team-invites/:token',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const token = String(req.params.token || '').trim();
      if (!token) {
        res.status(400).json({ message: 'Invite token is required.' });
        return;
      }

      const invite: any = await TeamInvitation.findOne({
        $or: [{ token }, { tokenHash: hashInviteToken(token) }],
      }).lean();

      if (!invite) {
        res.status(404).json({ message: 'This team invite link is invalid or does not exist.' });
        return;
      }

      const team: any = await Team.findById(invite.teamId).lean();
      if (!team) {
        res.status(404).json({ message: 'Team no longer exists.' });
        return;
      }

      const now = Date.now();
      let isValid = invite.status === 'ACTIVE';
      let invalidReason = '';
      if (invite.status === 'REVOKED') invalidReason = 'This invite link has been revoked by the captain.';
      else if (invite.status === 'DECLINED') invalidReason = 'This invitation was declined.';
      else if (invite.status === 'ACCEPTED') invalidReason = 'This invitation has already been used.';
      else if (invite.status === 'EXPIRED') invalidReason = 'This invitation has expired.';

      if (isValid && invite.expiresAt && new Date(invite.expiresAt).getTime() <= now) {
        isValid = false;
        invalidReason = 'This invitation has expired.';
      }
      if (isValid && invite.maxUses && (invite.usesCount || 0) >= invite.maxUses) {
        isValid = false;
        invalidReason = 'This invitation has reached its maximum number of uses.';
      }

      const viewerId = req.user ? String(req.user._id) : '';
      const isWrongUser = Boolean(
        viewerId &&
          invite.inviteType === 'DIRECT_USER' &&
          invite.targetUserId &&
          String(invite.targetUserId) !== viewerId &&
          String(invite.createdByUserId) !== viewerId
      );

      const [tournamentDoc, inviterDoc, approvedMemberships, viewerMembership]: any[] =
        await Promise.all([
          team.tournamentId
            ? Tournament.findById(team.tournamentId).select('name sportType').lean()
            : null,
          User.findById(invite.createdByUserId).select('name username avatarUrl').lean(),
          TeamMembership.find({ teamId: String(team._id), status: 'APPROVED' })
            .sort({ joinedAt: 1 })
            .lean(),
          viewerId
            ? TeamMembership.findOne({ teamId: String(team._id), userId: viewerId }).lean()
            : null,
        ]);

      const memberUserIds: string[] = approvedMemberships.map((m: any) => String(m.userId));
      const [memberUsers, memberProfiles]: any[] =
        memberUserIds.length > 0
          ? await Promise.all([
              User.find({ _id: { $in: memberUserIds } })
                .select('name username avatarUrl')
                .lean(),
              PlayerProfile.find({ userId: { $in: memberUserIds } })
                .select('userId uniquePlayerId approvalStatus')
                .lean(),
            ])
          : [[], []];

      const uMap = new Map<string, any>(memberUsers.map((u: any) => [String(u._id), u]));
      const pMap = new Map<string, any>(memberProfiles.map((p: any) => [String(p.userId), p]));

      const members = approvedMemberships.map((m: any) => {
        const u = uMap.get(String(m.userId));
        const p = pMap.get(String(m.userId));
        return {
          userId: String(m.userId),
          name: u?.name || 'Squad Member',
          username: u?.username || '',
          avatarUrl: u?.avatarUrl || '',
          roleInTeam: m.roleInTeam || 'PLAYER',
          uniquePlayerId: p?.uniquePlayerId || null,
          isVerifiedPlayer: p?.approvalStatus === 'APPROVED',
        };
      });

      res.json({
        isValid,
        invalidReason,
        isWrongUser,
        invite: {
          id: String(invite._id),
          inviteType: invite.inviteType,
          requiresCaptainApproval: Boolean(invite.requiresCaptainApproval),
          status: invite.status,
          expiresAt: invite.expiresAt || null,
          maxUses: invite.maxUses ?? null,
          usesCount: invite.usesCount || 0,
        },
        invitedBy: inviterDoc
          ? {
              id: String(inviterDoc._id),
              name: inviterDoc.name,
              username: inviterDoc.username || '',
              avatarUrl: inviterDoc.avatarUrl || '',
            }
          : null,
        team: {
          id: String(team._id),
          name: team.name,
          shortName: team.shortName || '',
          logoUrl: team.logoUrl || '',
          sportType: team.sportType || 'Cricket',
          city: team.city || '',
          captainName: team.captainName || '',
          bio: team.bio || '',
          tournamentName: tournamentDoc?.name || '',
        },
        members,
        viewerMembership: viewerMembership
          ? {
              status: viewerMembership.status,
              roleInTeam: viewerMembership.roleInTeam,
            }
          : null,
      });
    } catch (err) {
      console.error('[TeamSocial] GET /team-invites/:token error:', err);
      res.status(500).json({ message: 'Failed to inspect team invite.' });
    }
  }
);

// 8. Explicit Join or Decline action on an invite
router.post(
  '/team-invites/:token/respond',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const token = String(req.params.token || '').trim();
      const action = String(req.body.action || '').toUpperCase();
      if (action !== 'JOIN' && action !== 'DECLINE') {
        res.status(400).json({ message: 'Action must be JOIN or DECLINE.' });
        return;
      }

      const invite: any = await TeamInvitation.findOne({
        $or: [{ token }, { tokenHash: hashInviteToken(token) }],
      }).lean();

      if (!invite) {
        res.status(404).json({ message: 'Invitation not found.' });
        return;
      }
      if (invite.status !== 'ACTIVE') {
        res.status(400).json({ message: `This invitation is no longer active (${invite.status}).` });
        return;
      }
      if (invite.expiresAt && new Date(invite.expiresAt).getTime() <= Date.now()) {
        await TeamInvitation.updateOne({ _id: invite._id }, { $set: { status: 'EXPIRED' } });
        res.status(400).json({ message: 'This invitation has expired.' });
        return;
      }
      if (invite.maxUses && (invite.usesCount || 0) >= invite.maxUses) {
        res.status(400).json({ message: 'This invitation has reached its maximum uses.' });
        return;
      }

      const uid = String(req.user!._id);
      if (
        invite.inviteType === 'DIRECT_USER' &&
        invite.targetUserId &&
        String(invite.targetUserId) !== uid
      ) {
        res.status(403).json({ message: 'This invitation was issued for a different player account.' });
        return;
      }

      const team: any = await Team.findById(invite.teamId).lean();
      if (!team) {
        res.status(404).json({ message: 'Team no longer exists.' });
        return;
      }

      const existingMem: any = await TeamMembership.findOne({
        teamId: String(team._id),
        userId: uid,
      }).lean();

      if (action === 'DECLINE') {
        if (invite.inviteType === 'DIRECT_USER') {
          await TeamInvitation.updateOne(
            { _id: invite._id },
            {
              $set: {
                status: 'DECLINED',
                respondedByUserId: req.user!._id,
                respondedAt: new Date(),
              },
            }
          );
        }
        if (existingMem && existingMem.status !== 'APPROVED') {
          await TeamMembership.updateOne(
            { _id: existingMem._id },
            { $set: { status: 'REJECTED' } }
          );
        } else if (!existingMem) {
          await TeamMembership.create({
            teamId: team._id,
            userId: req.user!._id,
            roleInTeam: 'PLAYER',
            status: 'REJECTED',
            joinedVia: invite.inviteType === 'DIRECT_USER' ? 'USER_INVITE' : 'LINK_INVITE',
            invitedByUserId: invite.createdByUserId,
          });
        }
        res.json({ status: 'DECLINED', membershipStatus: 'REJECTED', teamId: String(team._id) });
        return;
      }

      // JOIN flow
      if (existingMem && existingMem.status === 'APPROVED') {
        res.json({
          status: 'ALREADY_MEMBER',
          membershipStatus: 'APPROVED',
          teamId: String(team._id),
        });
        return;
      }

      const needsApproval =
        invite.inviteType === 'LINK_OR_QR' && Boolean(invite.requiresCaptainApproval);
      const nextStatus = needsApproval ? 'PENDING_REQUEST' : 'APPROVED';
      const joinedVia =
        invite.inviteType === 'DIRECT_USER'
          ? 'USER_INVITE'
          : req.body.viaQr
            ? 'QR_INVITE'
            : 'LINK_INVITE';

      const squadLimits = await getTeamSquadLimits(team);
      if (squadLimits.isFull) {
        res.status(409).json({
          message: `${team.name} squad is currently full (${squadLimits.currentCount}/${squadLimits.maxSquadSize}).`,
        });
        return;
      }

      let playerLinks: {
        playerId: mongoose.Types.ObjectId | null;
        playerProfileId: mongoose.Types.ObjectId | null;
      } = {
        playerId: existingMem?.playerId || null,
        playerProfileId: existingMem?.playerProfileId || null,
      };

      if (nextStatus === 'APPROVED') {
        playerLinks = await syncPlayerRosterEntryOnApproval(team, req.user!, invite.createdByUserId);
      }

      if (existingMem) {
        await TeamMembership.updateOne(
          { _id: existingMem._id },
          {
            $set: {
              status: nextStatus,
              joinedVia,
              joinedAt: nextStatus === 'APPROVED' ? new Date() : existingMem.joinedAt || null,
              removedAt: null,
              playerId: playerLinks.playerId,
              playerProfileId: playerLinks.playerProfileId,
            },
          }
        );
      } else {
        await TeamMembership.create({
          teamId: team._id,
          userId: req.user!._id,
          roleInTeam: 'PLAYER',
          status: nextStatus,
          joinedVia,
          invitedByUserId: invite.createdByUserId,
          joinedAt: nextStatus === 'APPROVED' ? new Date() : null,
          playerId: playerLinks.playerId,
          playerProfileId: playerLinks.playerProfileId,
        });
      }

      const nextUses = (invite.usesCount || 0) + 1;
      const shouldCloseInvite =
        invite.inviteType === 'DIRECT_USER' ||
        (invite.maxUses ? nextUses >= invite.maxUses : false);
      await TeamInvitation.updateOne(
        { _id: invite._id },
        {
          $set: {
            usesCount: nextUses,
            ...(shouldCloseInvite
              ? {
                  status: 'ACCEPTED',
                  respondedByUserId: req.user!._id,
                  respondedAt: new Date(),
                }
              : {}),
          },
        }
      );

      const captainIds = await getTeamCaptainUserIds(team);
      for (const cid of captainIds) {
        if (cid === uid) continue;
        if (nextStatus === 'APPROVED') {
          await notifyUser({
            userId: cid,
            type: 'TEAM_JOIN_APPROVED',
            title: `${req.user!.name} joined ${team.name}`,
            message: `@${req.user!.username || req.user!.name} accepted the squad invitation for ${team.name}.`,
            entityType: 'Team',
            entityId: String(team._id),
            link: `/teams/${String(team._id)}`,
            dedupeKey: `team-join-${String(team._id)}-${uid}-${Date.now()}`,
            respectPreference: true,
          });
        } else {
          await notifyUser({
            userId: cid,
            type: 'TEAM_JOIN_REQUEST',
            title: `Join Request for ${team.name}`,
            message: `${req.user!.name} (@${req.user!.username || 'player'}) requested to join ${team.name}.`,
            entityType: 'Team',
            entityId: String(team._id),
            link: `/teams/${String(team._id)}`,
            dedupeKey: `team-join-req-${String(team._id)}-${uid}-${Date.now()}`,
            respectPreference: true,
          });
        }
      }

      res.json({
        status: nextStatus === 'APPROVED' ? 'JOINED' : 'REQUESTED',
        membershipStatus: nextStatus,
        teamId: String(team._id),
      });
    } catch (err) {
      console.error('[TeamSocial] POST /team-invites/:token/respond error:', err);
      res.status(500).json({ message: 'Failed to process team invite response.' });
    }
  }
);

// 9. Captain/Manager approves/rejects/removes or updates role for a membership
router.patch(
  '/teams/:teamId/memberships/:membershipId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId, membershipId } = req.params;
      if (
        !mongoose.Types.ObjectId.isValid(teamId) ||
        !mongoose.Types.ObjectId.isValid(membershipId)
      ) {
        res.status(400).json({ message: 'Invalid team or membership ID.' });
        return;
      }

      const team: any = await Team.findById(teamId).lean();
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }
      if (!(await canManageTeamRoster(req.user, team))) {
        res.status(403).json({ message: 'Only team captains, managers, or coaches can manage squad members.' });
        return;
      }

      const mem: any = await TeamMembership.findOne({ _id: membershipId, teamId }).lean();
      if (!mem) {
        res.status(404).json({ message: 'Team membership not found.' });
        return;
      }

      const action = String(req.body.action || '').toUpperCase();
      const targetUser: any = await User.findById(mem.userId)
        .select('_id name username avatarUrl')
        .lean();

      if (action === 'APPROVE') {
        const squadLimits = await getTeamSquadLimits(team);
        if (squadLimits.isFull) {
          res.status(409).json({
            message: `${team.name} has reached its maximum ${team.sportType || 'sport'} squad limit (${squadLimits.maxSquadSize} players). Remove a member to free a slot before approving.`,
          });
          return;
        }
        const links = targetUser
          ? await syncPlayerRosterEntryOnApproval(team, targetUser, req.user!._id)
          : { playerId: mem.playerId || null, playerProfileId: mem.playerProfileId || null };

        await TeamMembership.updateOne(
          { _id: membershipId },
          {
            $set: {
              status: 'APPROVED',
              joinedAt: new Date(),
              removedAt: null,
              playerId: links.playerId,
              playerProfileId: links.playerProfileId,
            },
          }
        );

        await notifyUser({
          userId: String(mem.userId),
          type: 'TEAM_JOIN_APPROVED',
          title: `Welcome to ${team.name}!`,
          message: `Your request to join ${team.name} was approved.`,
          entityType: 'Team',
          entityId: String(team._id),
          link: `/teams/${String(team._id)}`,
          dedupeKey: `team-approved-${membershipId}-${Date.now()}`,
          respectPreference: true,
        });

        res.json({ ok: true, status: 'APPROVED' });
        return;
      }

      if (action === 'REJECT') {
        await TeamMembership.updateOne(
          { _id: membershipId },
          { $set: { status: 'REJECTED' } }
        );
        await notifyUser({
          userId: String(mem.userId),
          type: 'TEAM_JOIN_REJECTED',
          title: `Request Update: ${team.name}`,
          message: `Your join request for ${team.name} was declined by the team captain.`,
          entityType: 'Team',
          entityId: String(team._id),
          link: `/teams/${String(team._id)}`,
          dedupeKey: `team-rejected-${membershipId}-${Date.now()}`,
          respectPreference: true,
        });
        res.json({ ok: true, status: 'REJECTED' });
        return;
      }

      if (action === 'REMOVE') {
        if (team.createdBy && String(team.createdBy) === String(mem.userId)) {
          res.status(400).json({ message: 'The team creator cannot be removed from the team.' });
          return;
        }
        await TeamMembership.updateOne(
          { _id: membershipId },
          { $set: { status: 'REMOVED', removedAt: new Date() } }
        );
        // Remove from active team squad without deleting Player doc or historical PlayerMatchStat records
        if (mem.playerId) {
          await Player.updateOne({ _id: mem.playerId, teamId }, { $set: { teamId: null } });
        }
        await notifyUser({
          userId: String(mem.userId),
          type: 'TEAM_MEMBER_REMOVED',
          title: `Squad Update: ${team.name}`,
          message: `You were removed from the active squad of ${team.name}. Your past match stats remain intact.`,
          entityType: 'Team',
          entityId: String(team._id),
          link: `/teams/${String(team._id)}`,
          dedupeKey: `team-removed-${membershipId}-${Date.now()}`,
          respectPreference: true,
        });
        res.json({ ok: true, status: 'REMOVED' });
        return;
      }

      if (action === 'SET_ROLE') {
        const nextRole = String(req.body.roleInTeam || '').toUpperCase() as TeamRoleInTeam;
        if (!VALID_ROLES_IN_TEAM.includes(nextRole)) {
          res.status(400).json({ message: 'Invalid roleInTeam.' });
          return;
        }
        await TeamMembership.updateOne({ _id: membershipId }, { $set: { roleInTeam: nextRole } });
        res.json({ ok: true, roleInTeam: nextRole });
        return;
      }

      res.status(400).json({ message: 'Unsupported membership action.' });
    } catch (err) {
      console.error('[TeamSocial] PATCH /memberships error:', err);
      res.status(500).json({ message: 'Failed to update squad membership.' });
    }
  }
);

// 10. Player leaves team cleanly while keeping historical match records
router.post(
  '/teams/:teamId/leave',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(teamId)) {
        res.status(400).json({ message: 'Invalid team ID.' });
        return;
      }

      const team: any = await Team.findById(teamId).lean();
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }

      const uid = String(req.user!._id);
      const mem: any = await TeamMembership.findOne({
        teamId,
        userId: uid,
        status: 'APPROVED',
      }).lean();

      if (!mem) {
        res.status(404).json({ message: 'You are not an active member of this team.' });
        return;
      }

      if (team.createdBy && String(team.createdBy) === uid) {
        const otherCaptains = await TeamMembership.countDocuments({
          teamId,
          userId: { $ne: uid },
          status: 'APPROVED',
          roleInTeam: 'CAPTAIN',
        });
        if (otherCaptains === 0) {
          res.status(400).json({
            message: 'Assign another captain before leaving a team you created.',
          });
          return;
        }
      }

      await TeamMembership.updateOne(
        { _id: mem._id },
        { $set: { status: 'LEFT', removedAt: new Date() } }
      );
      if (mem.playerId) {
        await Player.updateOne({ _id: mem.playerId, teamId }, { $set: { teamId: null } });
      }

      res.json({ ok: true, status: 'LEFT' });
    } catch (err) {
      console.error('[TeamSocial] POST /teams/:teamId/leave error:', err);
      res.status(500).json({ message: 'Failed to leave team.' });
    }
  }
);

// 11. Any authenticated user can request to join a team when squad slots remain
router.post(
  '/teams/:teamId/join-request',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(teamId)) {
        res.status(400).json({ message: 'Invalid team ID.' });
        return;
      }

      const team: any = await Team.findById(teamId).lean();
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }

      const uid = String(req.user!._id);
      const existingMem: any = await TeamMembership.findOne({
        teamId: String(team._id),
        userId: uid,
      }).lean();

      if (existingMem?.status === 'APPROVED') {
        res.status(409).json({ message: 'You are already a member of this team.' });
        return;
      }
      if (existingMem?.status === 'PENDING_REQUEST') {
        res.status(409).json({ message: 'Your join request is already pending approval.' });
        return;
      }

      const squadLimits = await getTeamSquadLimits(team);
      if (squadLimits.isFull) {
        res.status(409).json({
          message: `${team.name} squad is currently full (${squadLimits.currentCount}/${squadLimits.maxSquadSize} players).`,
        });
        return;
      }

      const requestMessage = sanitizeText(req.body?.message, 300);
      const profile: any = await PlayerProfile.findOne({ userId: uid })
        .select('_id')
        .lean()
        .catch(() => null);

      const membership: any = existingMem
        ? await TeamMembership.findOneAndUpdate(
            { _id: existingMem._id },
            {
              $set: {
                roleInTeam: 'PLAYER',
                status: 'PENDING_REQUEST',
                joinedVia: 'DIRECT_REQUEST',
                requestMessage,
                playerProfileId: profile?._id || existingMem.playerProfileId || null,
                removedAt: null,
              },
            },
            { new: true }
          ).lean()
        : await TeamMembership.create({
            teamId: team._id,
            userId: req.user!._id,
            playerProfileId: profile?._id || null,
            roleInTeam: 'PLAYER',
            status: 'PENDING_REQUEST',
            joinedVia: 'DIRECT_REQUEST',
            requestMessage,
          });

      const managerIds = await getTeamCaptainUserIds(team);
      for (const cid of managerIds) {
        if (cid === uid) continue;
        await notifyUser({
          userId: cid,
          type: 'TEAM_JOIN_REQUEST',
          title: `New Join Request · ${team.name}`,
          message: `${req.user!.name} requested to join ${team.name}${requestMessage ? `: "${requestMessage}"` : '.'}`,
          entityType: 'Team',
          entityId: String(team._id),
          link: `/teams/${String(team._id)}`,
          dedupeKey: `team-join-req-${String(team._id)}-${uid}-${Date.now()}`,
          respectPreference: true,
          metadata: {
            teamId: String(team._id),
            membershipId: String(membership._id),
            requesterUserId: uid,
          },
        });
      }

      res.status(201).json({
        ok: true,
        status: 'PENDING_REQUEST',
        membershipId: String(membership._id),
        membership: {
          id: String(membership._id),
          status: membership.status,
          roleInTeam: membership.roleInTeam,
        },
        squadLimits,
        message: 'Join request sent to the team captain, manager, or coach.',
      });
    } catch (err) {
      console.error('[TeamSocial] POST /teams/:teamId/join-request error:', err);
      res.status(500).json({ message: 'Failed to submit team join request.' });
    }
  }
);

// 12. Cancel pending request to join a team
router.delete(
  '/teams/:teamId/join-request',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(teamId)) {
        res.status(400).json({ message: 'Invalid team ID.' });
        return;
      }

      const uid = String(req.user!._id);
      const existingMem: any = await TeamMembership.findOne({
        teamId,
        userId: uid,
        status: 'PENDING_REQUEST',
      }).lean();

      if (!existingMem) {
        res.status(404).json({ message: 'No pending join request found for this team.' });
        return;
      }

      await TeamMembership.updateOne(
        { _id: existingMem._id },
        { $set: { status: 'LEFT', removedAt: new Date() } }
      );

      res.json({ ok: true, status: 'CANCELLED' });
    } catch (err) {
      console.error('[TeamSocial] DELETE /teams/:teamId/join-request error:', err);
      res.status(500).json({ message: 'Failed to cancel join request.' });
    }
  }
);

export default router;

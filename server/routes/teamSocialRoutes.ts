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
  getDefaultPermissionsForRole,
  resolveMemberPermissions,
  type TeamMemberPermissions,
  type TeamRoleInTeam,
} from '../models/TeamSocial.ts';
import { TeamActivity, type TeamActivityActionType } from '../models/TeamActivity.ts';
import { TeamBlock } from '../models/TeamBlock.ts';
import {
  authenticate,
  optionalAuthenticate,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { notifyUser } from '../utils/notifications.ts';
import { ensureCreatorMembership } from '../utils/teamMembershipBackfill.ts';
import { findCompletedPlayerProfile } from '../utils/playerProfileHelper.ts';
import { sanitizeImageUrl, sanitizeText } from '../utils/sanitize.ts';
import { normalizeUsername } from '../utils/username.ts';
import { getTeamSquadLimits } from '../utils/teamSquadLimits.ts';
import {
  purgeTeamPermanently,
  runDeletedTeamExpirationCleanup,
  TEAM_SOFT_DELETE_GRACE_MS,
} from '../services/teamCleanupWorker.ts';

const router = Router();

const VALID_ROLES_IN_TEAM: TeamRoleInTeam[] = [
  'CAPTAIN',
  'VICE_CAPTAIN',
  'PLAYER',
  'MANAGER',
  'COACH',
  'OTHER_MANAGEMENT',
];

const VALID_TEAM_SPORTS = ['Cricket', 'Kabaddi', 'Football', 'Volleyball', 'Other'];
const INVITE_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;

function hashInviteToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function generateInviteToken(): string {
  return crypto.randomBytes(18).toString('base64url');
}

async function logTeamActivity(params: {
  teamId: mongoose.Types.ObjectId | string;
  actorUserId: mongoose.Types.ObjectId | string;
  actorName: string;
  actionType: TeamActivityActionType;
  targetUserId?: mongoose.Types.ObjectId | string | null;
  targetName?: string;
  reason?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await TeamActivity.create({
      teamId: params.teamId,
      actorUserId: params.actorUserId,
      actorName: (params.actorName || 'Member').slice(0, 120),
      actionType: params.actionType,
      targetUserId: params.targetUserId || null,
      targetName: (params.targetName || '').slice(0, 120),
      reason: (params.reason || '').slice(0, 350),
      metadata: params.metadata || {},
    });
  } catch (err) {
    console.warn('[TeamSocial] logTeamActivity warning:', err);
  }
}

async function getTeamUserPermissions(user: any, team: any): Promise<TeamMemberPermissions> {
  const empty: TeamMemberPermissions = {
    editTeam: false,
    invitePlayers: false,
    removePlayers: false,
    transferCaptain: false,
    lockRoster: false,
  };
  if (!user || !team) return empty;
  if (
    ADMIN_PORTAL_ROLES.includes(user.role) &&
    (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN' || user.permissions?.manageTeams)
  ) {
    return getDefaultPermissionsForRole('CAPTAIN');
  }
  const uid = String(user._id);
  if (team.createdBy && String(team.createdBy) === uid) {
    return getDefaultPermissionsForRole('CAPTAIN');
  }

  const membership: any = await TeamMembership.findOne({
    teamId: String(team._id),
    userId: uid,
    status: 'APPROVED',
  }).lean();
  if (membership) {
    return resolveMemberPermissions(membership, false);
  }

  const reg = await TournamentRegistration.findOne({
    teamId: String(team._id),
    captainUserId: uid,
    status: { $in: ['APPROVED', 'PENDING_REAPPROVAL'] },
  })
    .select('_id')
    .lean();
  if (reg) {
    return getDefaultPermissionsForRole('CAPTAIN');
  }
  return empty;
}

async function hasTeamPermission(
  user: any,
  team: any,
  perm: keyof TeamMemberPermissions
): Promise<boolean> {
  const perms = await getTeamUserPermissions(user, team);
  return Boolean(perms[perm]);
}

async function canManageTeamRoster(user: any, team: any): Promise<boolean> {
  const perms = await getTeamUserPermissions(user, team);
  return Boolean(
    perms.editTeam ||
      perms.invitePlayers ||
      perms.removePlayers ||
      perms.transferCaptain ||
      perms.lockRoster
  );
}

async function getLockedTournamentsForUserOnTeam(
  teamId: string,
  userId?: string
): Promise<{
  isTeamRosterLocked: boolean;
  isUserLockedOnRoster: boolean;
  lockedTournaments: Array<{ tournamentId: string; tournamentName: string }>;
}> {
  const regs: any[] = await TournamentRegistration.find({
    teamId,
    status: { $in: ['PENDING', 'PENDING_REAPPROVAL', 'APPROVED'] },
  })
    .select('tournamentId roster rosterLocked captainUserId')
    .lean();

  if (!regs.length) {
    return { isTeamRosterLocked: false, isUserLockedOnRoster: false, lockedTournaments: [] };
  }

  const tourIds = Array.from(
    new Set(regs.map((r) => (r.tournamentId ? String(r.tournamentId) : '')).filter(Boolean))
  );
  const tours: any[] =
    tourIds.length > 0
      ? await Tournament.find({ _id: { $in: tourIds } })
          .select('name status rosterLocked')
          .lean()
      : [];
  const tourMap = new Map<string, any>(tours.map((t) => [String(t._id), t]));

  let userUniquePlayerId = '';
  let userNameLower = '';
  if (userId) {
    const [prof, userDoc]: any[] = await Promise.all([
      PlayerProfile.findOne({ userId }).select('uniquePlayerId fullName').lean().catch(() => null),
      User.findById(userId).select('name').lean().catch(() => null),
    ]);
    userUniquePlayerId = String(prof?.uniquePlayerId || '').trim().toUpperCase();
    userNameLower = String(prof?.fullName || userDoc?.name || '').trim().toLowerCase();
  }

  let isTeamRosterLocked = false;
  let isUserLockedOnRoster = false;
  const lockedTournaments: Array<{ tournamentId: string; tournamentName: string }> = [];

  for (const reg of regs) {
    const tid = String(reg.tournamentId || '');
    const t = tourMap.get(tid);
    const regLocked = Boolean(reg.rosterLocked || (t && t.rosterLocked));
    const activeOngoingLocked = Boolean(t && t.status === 'ONGOING' && regLocked);
    if (!regLocked && !activeOngoingLocked) continue;

    isTeamRosterLocked = true;
    lockedTournaments.push({
      tournamentId: tid,
      tournamentName: t?.name || 'Tournament',
    });

    if (userId) {
      if (String(reg.captainUserId || '') === userId) {
        isUserLockedOnRoster = true;
      } else if (Array.isArray(reg.roster)) {
        const matched = reg.roster.some((entry: any) => {
          if (entry?.userId && String(entry.userId) === userId) return true;
          if (
            userUniquePlayerId &&
            entry?.uniquePlayerId &&
            String(entry.uniquePlayerId).trim().toUpperCase() === userUniquePlayerId
          ) {
            return true;
          }
          if (
            userNameLower &&
            entry?.name &&
            String(entry.name).trim().toLowerCase() === userNameLower
          ) {
            return true;
          }
          return false;
        });
        if (matched) isUserLockedOnRoster = true;
      }
    }
  }

  return { isTeamRosterLocked, isUserLockedOnRoster, lockedTournaments };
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

    // Clean up any expired deleted teams before returning list
    await runDeletedTeamExpirationCleanup().catch(() => {});

    const includeArchived = req.query.includeArchived === 'true';
    const includeDeleted = req.query.includeDeleted === 'true';
    const buildTeamSummary = async (m: any, t: any) => {
      const tr = t.tournamentId ? tourMap.get(String(t.tournamentId)) : null;
      const squadLimits = await getTeamSquadLimits(t);
      const isCreator = Boolean(t.createdBy && String(t.createdBy) === uid);
      const myPermissions = resolveMemberPermissions(m, isCreator);
      const permDeleteAt = t.scheduledPermanentDeleteAt ? new Date(t.scheduledPermanentDeleteAt) : null;
      const msLeft = permDeleteAt ? Math.max(0, permDeleteAt.getTime() - Date.now()) : 0;
      const daysRemaining = permDeleteAt ? Math.max(1, Math.ceil(msLeft / (24 * 60 * 60 * 1000))) : 7;
      return {
        id: String(t._id),
        name: t.name,
        shortName: t.shortName || '',
        logoUrl: t.logoUrl || '',
        sportType: t.sportType || 'Cricket',
        city: t.city || '',
        captainName: t.captainName || '',
        status: t.status || 'ACTIVE',
        archivedAt: t.archivedAt || null,
        archiveReason: t.archiveReason || '',
        deletedAt: t.deletedAt || null,
        deleteReason: t.deleteReason || '',
        scheduledPermanentDeleteAt: t.scheduledPermanentDeleteAt || null,
        daysRemaining: t.status === 'DELETED' ? daysRemaining : undefined,
        tournamentName: tr?.name || '',
        myRoleInTeam: m.roleInTeam || 'PLAYER',
        isCreator: Boolean(isCreator || m.joinedVia === 'CREATOR'),
        myPermissions,
        joinedVia: m.joinedVia || 'CREATOR',
        joinedAt: m.joinedAt || m.createdAt,
        memberCount: memberCountByTeam.get(String(t._id)) || 1,
        playerCount: squadLimits.currentCount,
        maxSquadSize: squadLimits.maxSquadSize,
        slotsAvailable: squadLimits.slotsAvailable,
        isFull: squadLimits.isFull,
        squadLimits,
        hasStartingLineup: Array.isArray(t.startingLineup?.slots)
          ? t.startingLineup.slots.some((s: any) => Boolean(String(s?.playerName || '').trim()))
          : false,
        lineupCount: Array.isArray(t.startingLineup?.slots)
          ? t.startingLineup.slots.filter((s: any) => Boolean(String(s?.playerName || '').trim())).length
          : 0,
        lineupLabel: t.startingLineup?.formationLabel || '',
        recruitingOpen: Boolean(t.recruitingOpen),
        followersCount: Number(t.followersCount || 0),
        membersPreview: membersPreviewByTeam.get(String(t._id)) || [],
      };
    };

    const allSummaries = (
      await Promise.all(
        approvedMems.map(async (m) => {
          const t = teamMap.get(String(m.teamId));
          if (!t) return null;
          return buildTeamSummary(m, t);
        })
      )
    ).filter((item): item is NonNullable<typeof item> => Boolean(item));

    const myTeams = allSummaries.filter((t) => {
      if (t.status === 'DELETED') return includeDeleted;
      if (!includeArchived && t.status === 'ARCHIVED') return false;
      return true;
    });
    const archivedTeams = allSummaries.filter((t) => t.status === 'ARCHIVED');
    const deletedTeams = allSummaries.filter(
      (t) =>
        t.status === 'DELETED' &&
        (t.myPermissions.editTeam || ['CAPTAIN', 'MANAGER', 'COACH'].includes(String(t.myRoleInTeam)))
    );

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
        if (!t || t.status === 'DELETED') return null;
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
        if (!t || t.status === 'DELETED') return null;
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

    res.json({ teams: myTeams, archivedTeams, deletedTeams, pendingInvites, pendingRequests });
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
      const myPermissions = viewerId
        ? await getTeamUserPermissions(req.user, team)
        : {
            editTeam: false,
            invitePlayers: false,
            removePlayers: false,
            transferCaptain: false,
            lockRoster: false,
          };

      if (team.status === 'DELETED' && !myPermissions.editTeam) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }
      const isCaptainOrManager = Boolean(
        myPermissions.editTeam ||
          myPermissions.invitePlayers ||
          myPermissions.removePlayers ||
          myPermissions.transferCaptain ||
          myPermissions.lockRoster
      );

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
        const memIsCreator = Boolean(team.createdBy && String(team.createdBy) === uid);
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
          hasPlayerId: Boolean(prof?.uniquePlayerId),
          isVerifiedPlayer: prof?.approvalStatus === 'APPROVED',
          roleInTeam: m.roleInTeam,
          permissions: resolveMemberPermissions(m, memIsCreator),
          status: m.status,
          joinedVia: m.joinedVia,
          requestMessage: m.requestMessage || '',
          playerId: m.playerId ? String(m.playerId) : null,
          joinedAt: m.joinedAt || m.createdAt,
          isCreator: memIsCreator,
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
      const [squadLimits, rosterLockState, blockedCount] = await Promise.all([
        getTeamSquadLimits(team),
        getLockedTournamentsForUserOnTeam(teamId, viewerId || undefined),
        isCaptainOrManager ? TeamBlock.countDocuments({ teamId, isActive: true }) : Promise.resolve(0),
      ]);

      res.json({
        isCaptainOrManager,
        teamStatus: team.status || 'ACTIVE',
        myPermissions,
        isTeamRosterLocked: rosterLockState.isTeamRosterLocked,
        isMyRosterLocked: rosterLockState.isUserLockedOnRoster,
        lockedTournaments: rosterLockState.lockedTournaments,
        blockedCount,
        squadLimits,
        myMembership: myMem
          ? {
              id: String(myMem._id),
              status: myMem.status,
              roleInTeam: myMem.roleInTeam,
              permissions: resolveMemberPermissions(
                myMem,
                Boolean(team.createdBy && String(team.createdBy) === viewerId)
              ),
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
      const [existingMemberships, allProfiles, activeBlocks]: any[] =
        allCandidateIds.length > 0
          ? await Promise.all([
              TeamMembership.find({ teamId, userId: { $in: allCandidateIds } }).lean(),
              PlayerProfile.find({ userId: { $in: allCandidateIds } })
                .select('userId uniquePlayerId approvalStatus')
                .lean(),
              TeamBlock.find({ teamId, blockedUserId: { $in: allCandidateIds }, isActive: true })
                .select('blockedUserId')
                .lean(),
            ])
          : [[], [], []];

      const memByUid = new Map<string, any>(
        existingMemberships.map((m: any) => [String(m.userId), m])
      );
      const profByUid = new Map<string, any>(
        allProfiles.map((p: any) => [String(p.userId), p])
      );
      const blockedSet = new Set<string>(activeBlocks.map((b: any) => String(b.blockedUserId)));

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
          hasPlayerId: Boolean(prof?.uniquePlayerId),
          isVerifiedPlayer: prof?.approvalStatus === 'APPROVED',
          isBlocked: blockedSet.has(uid),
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
      if (team.status === 'ARCHIVED') {
        res.status(409).json({ message: 'Archived teams cannot send invitations. Unarchive the team first.' });
        return;
      }
      if (!(await hasTeamPermission(req.user, team, 'invitePlayers'))) {
        res.status(403).json({ message: 'You do not have permission to invite players to this team.' });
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

      const requestedTargetUserId = req.body.targetUserId || req.body.userId;
      if (requestedTargetUserId && mongoose.Types.ObjectId.isValid(String(requestedTargetUserId))) {
        targetUser = await User.findOne({ _id: String(requestedTargetUserId), isActive: true })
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

      const activeBlock: any = await TeamBlock.findOne({
        teamId,
        blockedUserId: targetUid,
        isActive: true,
      }).lean();
      if (activeBlock) {
        res.status(403).json({
          code: 'USER_BLOCKED_BY_TEAM',
          message: `${targetUser.name} is currently blocked from this team. Unblock them before inviting.`,
        });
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
      const hasPlayerId = Boolean(profile?.uniquePlayerId);

      const requestedRole = String(req.body.roleInTeam || 'PLAYER').toUpperCase();
      const roleInTeam: TeamRoleInTeam = VALID_ROLES_IN_TEAM.includes(
        requestedRole as TeamRoleInTeam
      )
        ? (requestedRole as TeamRoleInTeam)
        : 'PLAYER';
      const requirePlayerId = Boolean(req.body.requirePlayerId);

      // Update or replace existing direct invite without creating duplicate memberships
      const existingActiveInvite: any = await TeamInvitation.findOne({
        teamId,
        targetUserId: targetUid,
        inviteType: 'DIRECT_USER',
        status: 'ACTIVE',
      }).lean();

      const token = generateInviteToken();
      const expiresAt = new Date(Date.now() + INVITE_EXPIRY_MS);

      const invite: any = existingActiveInvite
        ? await TeamInvitation.findOneAndUpdate(
            { _id: existingActiveInvite._id },
            {
              $set: {
                createdByUserId: req.user!._id,
                targetUniquePlayerId: resolvedPlayerIdStr,
                roleInTeam,
                requirePlayerId,
                token,
                tokenHash: hashInviteToken(token),
                expiresAt,
                status: 'ACTIVE',
                lastResentAt: new Date(),
              },
              $inc: { resentCount: 1 },
            },
            { new: true }
          ).lean()
        : await TeamInvitation.create({
            teamId: team._id,
            createdByUserId: req.user!._id,
            inviteType: 'DIRECT_USER',
            targetUserId: targetUser._id,
            targetUniquePlayerId: resolvedPlayerIdStr,
            roleInTeam,
            requirePlayerId,
            token,
            tokenHash: hashInviteToken(token),
            requiresCaptainApproval: false,
            maxUses: 1,
            usesCount: 0,
            expiresAt,
            status: 'ACTIVE',
          });

      const defaultPerms = getDefaultPermissionsForRole(roleInTeam);
      const membership: any = existingMem
        ? await TeamMembership.findOneAndUpdate(
            { _id: existingMem._id },
            {
              $set: {
                roleInTeam,
                permissions: defaultPerms,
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
            permissions: defaultPerms,
            status: 'INVITED',
            joinedVia: 'USER_INVITE',
            invitedByUserId: req.user!._id,
          });

      await notifyUser({
        userId: targetUid,
        type: 'TEAM_INVITE',
        title: `Team Invite: ${team.name}`,
        message: `${req.user!.name} invited you to join ${team.name} (${team.sportType}) as ${roleInTeam.replace('_', ' ')}.${!hasPlayerId ? ' Create your Player ID before joining for verified tournament play.' : ' Review the squad and accept or decline.'}`,
        entityType: 'TeamInvitation',
        entityId: String(invite._id),
        link: `/teams/invite/${token}`,
        dedupeKey: `team-invite-${String(invite._id)}-${Date.now()}`,
        respectPreference: true,
        metadata: {
          teamId: String(team._id),
          inviteToken: token,
          hasPlayerId: String(hasPlayerId),
        },
      });

      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: existingActiveInvite ? 'INVITE_RESENT' : 'MEMBER_INVITED',
        targetUserId: targetUser._id,
        targetName: targetUser.name,
        metadata: { roleInTeam, hasPlayerId, requirePlayerId },
      });

      res.status(201).json({
        invite: {
          id: String(invite._id),
          token,
          inviteUrl: `/teams/invite/${token}`,
          inviteType: invite.inviteType,
          roleInTeam,
          requirePlayerId,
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
        hasPlayerId,
        ...(!hasPlayerId
          ? {
              warning:
                'This user does not have a Player ID yet. They will be prompted to create a Player ID when viewing this invite.',
            }
          : {}),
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
      if (team.status === 'ARCHIVED') {
        res.status(409).json({ message: 'Archived teams cannot create invite links.' });
        return;
      }
      if (!(await hasTeamPermission(req.user, team, 'invitePlayers'))) {
        res.status(403).json({ message: 'You do not have permission to generate invite links.' });
        return;
      }

      const requiresCaptainApproval = Boolean(req.body.requiresCaptainApproval);
      const requirePlayerId = Boolean(req.body.requirePlayerId);
      const rawDays = Number(req.body.expiresInDays);
      const expiresInDays = Number.isFinite(rawDays) && rawDays > 0 && rawDays <= 90 ? rawDays : 7;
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
        requirePlayerId,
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
          requirePlayerId: Boolean(invite.requirePlayerId),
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

// 5b. Resend direct invitation without creating duplicate membership or invite rows (extends 7-day expiry)
router.post(
  '/teams/:teamId/invites/:inviteId/resend',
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
      if (team.status === 'ARCHIVED') {
        res.status(409).json({ message: 'Cannot resend invites for an archived team.' });
        return;
      }
      if (!(await hasTeamPermission(req.user, team, 'invitePlayers'))) {
        res.status(403).json({ message: 'You do not have permission to resend invitations.' });
        return;
      }

      const invite: any = await TeamInvitation.findOne({ _id: inviteId, teamId }).lean();
      if (!invite) {
        res.status(404).json({ message: 'Invite not found.' });
        return;
      }
      if (invite.inviteType !== 'DIRECT_USER' || !invite.targetUserId) {
        res.status(400).json({ message: 'Only direct player invites can be resent.' });
        return;
      }
      if (invite.status === 'REVOKED' || invite.status === 'ACCEPTED') {
        res.status(409).json({ message: `Cannot resend an invite that is ${invite.status.toLowerCase()}.` });
        return;
      }

      const targetUid = String(invite.targetUserId);
      const [blocked, squadLimits, targetUser] = await Promise.all([
        TeamBlock.findOne({ teamId, blockedUserId: targetUid, isActive: true }).lean(),
        getTeamSquadLimits(team),
        User.findById(targetUid).select('_id name username avatarUrl').lean(),
      ]);
      if (blocked) {
        res.status(403).json({ message: 'This user is blocked from the team.' });
        return;
      }
      if (squadLimits.isFull) {
        res.status(409).json({ message: `${team.name} squad is currently full.` });
        return;
      }

      const newExpiry = new Date(Date.now() + INVITE_EXPIRY_MS);
      const updatedInvite: any = await TeamInvitation.findOneAndUpdate(
        { _id: invite._id },
        {
          $set: {
            status: 'ACTIVE',
            expiresAt: newExpiry,
            lastResentAt: new Date(),
          },
          $inc: { resentCount: 1 },
        },
        { new: true }
      ).lean();

      await TeamMembership.updateOne(
        { teamId, userId: targetUid, status: { $ne: 'APPROVED' } },
        { $set: { status: 'INVITED', invitedByUserId: req.user!._id } }
      );

      await notifyUser({
        userId: targetUid,
        type: 'TEAM_INVITE',
        title: `Reminder: ${team.name} Team Invite`,
        message: `${req.user!.name} re-sent your invitation to join ${team.name} (${team.sportType}). Expires in 7 days.`,
        entityType: 'TeamInvitation',
        entityId: String(invite._id),
        link: `/teams/invite/${invite.token}`,
        dedupeKey: `team-invite-resend-${String(invite._id)}-${Date.now()}`,
        respectPreference: true,
        metadata: {
          teamId: String(team._id),
          inviteToken: invite.token,
        },
      });

      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'INVITE_RESENT',
        targetUserId: targetUid,
        targetName: (targetUser as any)?.name || 'Player',
      });

      res.json({
        ok: true,
        invite: {
          id: String(updatedInvite._id),
          expiresAt: updatedInvite.expiresAt,
          resentCount: updatedInvite.resentCount || 1,
          token: updatedInvite.token,
        },
      });
    } catch (err) {
      console.error('[TeamSocial] POST /invites/:inviteId/resend error:', err);
      res.status(500).json({ message: 'Failed to resend invitation.' });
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
      if (!(await hasTeamPermission(req.user, team, 'invitePlayers'))) {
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

      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'INVITE_REVOKED',
        targetUserId: invite.targetUserId || null,
        metadata: { inviteType: invite.inviteType },
      });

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

      const viewerProfile = viewerId
        ? await PlayerProfile.findOne({ userId: viewerId }).select('uniquePlayerId').lean().catch(() => null)
        : null;

      res.json({
        isValid,
        invalidReason,
        isWrongUser,
        viewerHasPlayerId: Boolean((viewerProfile as any)?.uniquePlayerId),
        invite: {
          id: String(invite._id),
          inviteType: invite.inviteType,
          requiresCaptainApproval: Boolean(invite.requiresCaptainApproval),
          requirePlayerId: Boolean(invite.requirePlayerId),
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
      const rawAction = String(req.body.action || '').toUpperCase();
      const action =
        rawAction === 'ACCEPT' ? 'JOIN' : rawAction === 'REJECT' ? 'DECLINE' : rawAction;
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
      const isAdminCaller = Boolean(
        req.user && ADMIN_PORTAL_ROLES.includes(req.user.role) && req.authPortal === 'admin'
      );
      if (team.status === 'ARCHIVED') {
        res.status(409).json({ message: 'This team is archived and is not accepting new members.' });
        return;
      }

      const activeBlock = await TeamBlock.findOne({
        teamId: String(team._id),
        blockedUserId: uid,
        isActive: true,
      }).lean();
      if (activeBlock) {
        res.status(403).json({ message: 'You cannot join this team because you are blocked from it.' });
        return;
      }

      if (!isAdminCaller) {
        const completedPlayer = await findCompletedPlayerProfile(uid);
        if (!completedPlayer) {
          res.status(412).json({
            code: 'PLAYER_ID_REQUIRED',
            message: 'Complete your Player ID registration before joining a team.',
          });
          return;
        }
      }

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

      const assignedRole: TeamRoleInTeam =
        invite.roleInTeam && VALID_ROLES_IN_TEAM.includes(invite.roleInTeam)
          ? invite.roleInTeam
          : existingMem?.roleInTeam || 'PLAYER';

      if (existingMem) {
        await TeamMembership.updateOne(
          { _id: existingMem._id },
          {
            $set: {
              status: nextStatus,
              roleInTeam: assignedRole,
              permissions: getDefaultPermissionsForRole(assignedRole),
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
          roleInTeam: assignedRole,
          permissions: getDefaultPermissionsForRole(assignedRole),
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

      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: nextStatus === 'APPROVED' ? 'JOIN_APPROVED' : 'JOIN_REQUESTED',
        targetUserId: req.user!._id,
        targetName: req.user!.name,
        metadata: { via: joinedVia, roleInTeam: assignedRole },
      });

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

      const callerPerms = await getTeamUserPermissions(req.user, team);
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
        if (!callerPerms.invitePlayers) {
          res.status(403).json({ message: 'You do not have permission to approve join requests.' });
          return;
        }
        const activeBlock = await TeamBlock.findOne({
          teamId,
          blockedUserId: String(mem.userId),
          isActive: true,
        }).lean();
        if (activeBlock) {
          res.status(403).json({ message: 'This user is blocked from this team. Unblock them first.' });
          return;
        }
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

        await logTeamActivity({
          teamId: team._id,
          actorUserId: req.user!._id,
          actorName: req.user!.name,
          actionType: 'JOIN_APPROVED',
          targetUserId: mem.userId,
          targetName: targetUser?.name || 'Player',
        });

        res.json({ ok: true, status: 'APPROVED' });
        return;
      }

      if (action === 'REJECT') {
        if (!callerPerms.invitePlayers) {
          res.status(403).json({ message: 'You do not have permission to reject join requests.' });
          return;
        }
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
        await logTeamActivity({
          teamId: team._id,
          actorUserId: req.user!._id,
          actorName: req.user!.name,
          actionType: 'JOIN_REJECTED',
          targetUserId: mem.userId,
          targetName: targetUser?.name || 'Player',
        });
        res.json({ ok: true, status: 'REJECTED' });
        return;
      }

      if (action === 'REMOVE') {
        if (!callerPerms.removePlayers) {
          res.status(403).json({ message: 'You do not have permission to remove squad members.' });
          return;
        }
        if (team.createdBy && String(team.createdBy) === String(mem.userId)) {
          res.status(400).json({ message: 'The team creator cannot be removed from the team.' });
          return;
        }
        const reason = sanitizeText(req.body.reason, 300);
        if (reason.length < 3) {
          res.status(400).json({ message: 'A removal reason (at least 3 characters) is required.' });
          return;
        }
        await TeamMembership.updateOne(
          { _id: membershipId },
          {
            $set: {
              status: 'REMOVED',
              removedAt: new Date(),
              removalReason: reason,
              removedByUserId: req.user!._id,
            },
          }
        );
        // Remove from active team squad without deleting Player doc or historical PlayerMatchStat records
        if (mem.playerId) {
          await Player.updateOne({ _id: mem.playerId, teamId }, { $set: { teamId: null } });
        }
        await notifyUser({
          userId: String(mem.userId),
          type: 'TEAM_MEMBER_REMOVED',
          title: `Squad Update: ${team.name}`,
          message: `You were removed from ${team.name}. Reason: ${reason}. Your past match stats remain intact.`,
          entityType: 'Team',
          entityId: String(team._id),
          link: `/teams/${String(team._id)}`,
          dedupeKey: `team-removed-${membershipId}-${Date.now()}`,
          respectPreference: true,
          metadata: { reason },
        });
        await logTeamActivity({
          teamId: team._id,
          actorUserId: req.user!._id,
          actorName: req.user!.name,
          actionType: 'MEMBER_REMOVED',
          targetUserId: mem.userId,
          targetName: targetUser?.name || 'Player',
          reason,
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
        if (nextRole === 'CAPTAIN' && !callerPerms.transferCaptain) {
          res.status(403).json({ message: 'Only the team captain or admin can assign captain role.' });
          return;
        }
        if (!callerPerms.editTeam && !callerPerms.transferCaptain && !callerPerms.invitePlayers) {
          res.status(403).json({ message: 'You do not have permission to change team roles.' });
          return;
        }

        const nextPerms: TeamMemberPermissions =
          req.body.permissions && typeof req.body.permissions === 'object'
            ? {
                ...getDefaultPermissionsForRole(nextRole),
                ...(typeof req.body.permissions.editTeam === 'boolean'
                  ? { editTeam: req.body.permissions.editTeam }
                  : {}),
                ...(typeof req.body.permissions.invitePlayers === 'boolean'
                  ? { invitePlayers: req.body.permissions.invitePlayers }
                  : {}),
                ...(typeof req.body.permissions.removePlayers === 'boolean'
                  ? { removePlayers: req.body.permissions.removePlayers }
                  : {}),
                ...(typeof req.body.permissions.transferCaptain === 'boolean'
                  ? { transferCaptain: req.body.permissions.transferCaptain }
                  : {}),
                ...(typeof req.body.permissions.lockRoster === 'boolean'
                  ? { lockRoster: req.body.permissions.lockRoster }
                  : {}),
              }
            : getDefaultPermissionsForRole(nextRole);

        await TeamMembership.updateOne(
          { _id: membershipId },
          { $set: { roleInTeam: nextRole, permissions: nextPerms } }
        );
        await logTeamActivity({
          teamId: team._id,
          actorUserId: req.user!._id,
          actorName: req.user!.name,
          actionType: 'ROLE_CHANGED',
          targetUserId: mem.userId,
          targetName: targetUser?.name || 'Player',
          metadata: { fromRole: mem.roleInTeam, toRole: nextRole },
        });
        res.json({ ok: true, roleInTeam: nextRole, permissions: nextPerms });
        return;
      }

      res.status(400).json({ message: 'Unsupported membership action.' });
    } catch (err) {
      console.error('[TeamSocial] PATCH /memberships error:', err);
      res.status(500).json({ message: 'Failed to update squad membership.' });
    }
  }
);

// 9b. Update granular permissions for a team member
router.patch(
  '/teams/:teamId/memberships/:membershipId/permissions',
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
      const callerPerms = await getTeamUserPermissions(req.user, team);
      if (!callerPerms.transferCaptain && !callerPerms.editTeam) {
        res.status(403).json({ message: 'You do not have permission to customize member permissions.' });
        return;
      }

      const mem: any = await TeamMembership.findOne({ _id: membershipId, teamId }).lean();
      if (!mem) {
        res.status(404).json({ message: 'Team membership not found.' });
        return;
      }
      if (team.createdBy && String(team.createdBy) === String(mem.userId)) {
        res.status(400).json({ message: 'Team creator permissions cannot be restricted.' });
        return;
      }

      const currentPerms = resolveMemberPermissions(mem, false);
      const rawPerms = req.body?.permissions && typeof req.body.permissions === 'object' ? req.body.permissions : req.body;
      const nextPerms: TeamMemberPermissions = {
        editTeam: typeof rawPerms?.editTeam === 'boolean' ? rawPerms.editTeam : currentPerms.editTeam,
        invitePlayers:
          typeof rawPerms?.invitePlayers === 'boolean' ? rawPerms.invitePlayers : currentPerms.invitePlayers,
        removePlayers:
          typeof rawPerms?.removePlayers === 'boolean' ? rawPerms.removePlayers : currentPerms.removePlayers,
        transferCaptain:
          typeof rawPerms?.transferCaptain === 'boolean'
            ? rawPerms.transferCaptain
            : currentPerms.transferCaptain,
        lockRoster: typeof rawPerms?.lockRoster === 'boolean' ? rawPerms.lockRoster : currentPerms.lockRoster,
      };

      await TeamMembership.updateOne({ _id: membershipId }, { $set: { permissions: nextPerms } });
      const targetUser: any = await User.findById(mem.userId).select('name').lean();
      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'PERMISSIONS_UPDATED',
        targetUserId: mem.userId,
        targetName: targetUser?.name || 'Member',
        metadata: { permissions: nextPerms },
      });

      res.json({ ok: true, permissions: nextPerms });
    } catch (err) {
      console.error('[TeamSocial] PATCH /memberships/:membershipId/permissions error:', err);
      res.status(500).json({ message: 'Failed to update member permissions.' });
    }
  }
);

// 9c. Transfer team captaincy atomically to an approved squad member
router.post(
  '/teams/:teamId/transfer-captain',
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
      if (!(await hasTeamPermission(req.user, team, 'transferCaptain'))) {
        res.status(403).json({ message: 'Only the current captain or admin can transfer captaincy.' });
        return;
      }

      const targetUserId = String(req.body?.targetUserId || '').trim();
      if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
        res.status(400).json({ message: 'Valid targetUserId is required.' });
        return;
      }

      const callerUid = String(req.user!._id);
      if (targetUserId === callerUid) {
        res.status(400).json({ message: 'You are already the captain.' });
        return;
      }

      const [targetMem, targetUser]: any[] = await Promise.all([
        TeamMembership.findOne({ teamId, userId: targetUserId, status: 'APPROVED' }).lean(),
        User.findById(targetUserId).select('_id name username').lean(),
      ]);

      if (!targetMem || !targetUser) {
        res.status(404).json({ message: 'Target player must be an approved active member of this team.' });
        return;
      }

      const requestedDemoteRole = String(req.body?.demoteToRole || 'VICE_CAPTAIN').toUpperCase();
      const demoteToRole: TeamRoleInTeam = ['VICE_CAPTAIN', 'PLAYER', 'MANAGER'].includes(
        requestedDemoteRole
      )
        ? (requestedDemoteRole as TeamRoleInTeam)
        : 'VICE_CAPTAIN';
      const reason = sanitizeText(req.body?.reason, 300);

      // Promote new captain
      await TeamMembership.updateOne(
        { _id: targetMem._id },
        {
          $set: {
            roleInTeam: 'CAPTAIN',
            permissions: getDefaultPermissionsForRole('CAPTAIN'),
          },
        }
      );

      // Demote existing captains (excluding target)
      const oldCaptainMems: any[] = await TeamMembership.find({
        teamId,
        userId: { $ne: targetUserId },
        status: 'APPROVED',
        roleInTeam: 'CAPTAIN',
      }).lean();

      for (const oldCap of oldCaptainMems) {
        await TeamMembership.updateOne(
          { _id: oldCap._id },
          {
            $set: {
              roleInTeam: demoteToRole,
              permissions: getDefaultPermissionsForRole(demoteToRole),
            },
          }
        );
      }

      await Team.updateOne(
        { _id: teamId },
        {
          $set: {
            captainName: targetUser.name,
            createdBy: targetUser._id,
            updatedBy: req.user!._id,
          },
        }
      );

      await notifyUser({
        userId: targetUserId,
        type: 'TEAM_CAPTAIN_TRANSFERRED',
        title: `You are now Captain of ${team.name}`,
        message: `${req.user!.name} transferred team captaincy of ${team.name} to you.${reason ? ` Note: ${reason}` : ''}`,
        entityType: 'Team',
        entityId: String(team._id),
        link: `/teams/${String(team._id)}`,
        dedupeKey: `team-captain-transfer-${teamId}-${targetUserId}-${Date.now()}`,
        respectPreference: true,
      });

      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'CAPTAIN_TRANSFERRED',
        targetUserId: targetUser._id,
        targetName: targetUser.name,
        reason,
        metadata: { demoteToRole },
      });

      res.json({
        ok: true,
        newCaptain: {
          userId: targetUserId,
          name: targetUser.name,
          roleInTeam: 'CAPTAIN',
        },
        demoteToRole,
      });
    } catch (err) {
      console.error('[TeamSocial] POST /transfer-captain error:', err);
      res.status(500).json({ message: 'Failed to transfer captaincy.' });
    }
  }
);

// 10. Player leaves team cleanly while guarding locked tournament rosters and preserving historical stats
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
            message: 'Transfer captaincy to another member before leaving this team.',
          });
          return;
        }
      }

      // Check locked tournament roster guard
      const lockCheck = await getLockedTournamentsForUserOnTeam(teamId, uid);
      if (lockCheck.isUserLockedOnRoster) {
        const tNames = lockCheck.lockedTournaments.map((t) => t.tournamentName).join(', ');
        res.status(409).json({
          code: 'ROSTER_LOCKED',
          message: `You cannot leave ${team.name} while its roster is locked for ${tNames || 'an active tournament'}. Ask the tournament organizer to unlock or replace you first.`,
        });
        return;
      }

      const hasExplicitReason = Boolean(req.body && Object.prototype.hasOwnProperty.call(req.body, 'reason'));
      const reason = sanitizeText(req.body?.reason, 300);
      if (hasExplicitReason && reason.length < 3) {
        res.status(400).json({ message: 'Please enter a brief reason (at least 3 characters) for leaving the team.' });
        return;
      }
      const effectiveReason = reason || 'Left team voluntarily';

      await TeamMembership.updateOne(
        { _id: mem._id },
        { $set: { status: 'LEFT', removedAt: new Date(), leftReason: effectiveReason } }
      );
      if (mem.playerId) {
        await Player.updateOne({ _id: mem.playerId, teamId }, { $set: { teamId: null } });
      }

      const managerIds = await getTeamCaptainUserIds(team);
      for (const cid of managerIds) {
        if (cid === uid) continue;
        await notifyUser({
          userId: cid,
          type: 'TEAM_MEMBER_LEFT',
          title: `${req.user!.name} left ${team.name}`,
          message: `${req.user!.name} left ${team.name}. Reason: ${effectiveReason}.`,
          entityType: 'Team',
          entityId: String(team._id),
          link: `/teams/${String(team._id)}`,
          dedupeKey: `team-left-${String(team._id)}-${uid}-${Date.now()}`,
          respectPreference: true,
        });
      }

      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'MEMBER_LEFT',
        targetUserId: req.user!._id,
        targetName: req.user!.name,
        reason: effectiveReason,
      });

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
      const isAdminCaller = Boolean(
        req.user && ADMIN_PORTAL_ROLES.includes(req.user.role) && req.authPortal === 'admin'
      );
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
      if (team.status === 'ARCHIVED') {
        res.status(409).json({ message: 'This team is archived and cannot accept join requests.' });
        return;
      }

      const uid = String(req.user!._id);
      const completedProfile = !isAdminCaller ? await findCompletedPlayerProfile(uid) : null;
      if (!isAdminCaller && !completedProfile) {
        res.status(412).json({
          code: 'PLAYER_ID_REQUIRED',
          message: 'Complete your Player ID registration before requesting to join a team.',
        });
        return;
      }

      const activeBlock = await TeamBlock.findOne({
        teamId: String(team._id),
        blockedUserId: uid,
        isActive: true,
      }).lean();
      if (activeBlock) {
        res.status(403).json({
          code: 'USER_BLOCKED_BY_TEAM',
          message: 'You have been blocked from joining this team.',
        });
        return;
      }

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
      const profile: any =
        completedProfile ||
        (await PlayerProfile.findOne({ userId: uid })
          .select('_id')
          .lean()
          .catch(() => null));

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

      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'JOIN_REQUESTED',
        targetUserId: req.user!._id,
        targetName: req.user!.name,
        reason: requestMessage,
      });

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

// 13. Create Team (authenticated users with completed Player ID)
router.post('/teams/my', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const isAdminCaller = Boolean(
      req.user && ADMIN_PORTAL_ROLES.includes(req.user.role) && req.authPortal === 'admin'
    );
    const completedProfile = !isAdminCaller
      ? await findCompletedPlayerProfile(req.user?._id)
      : await findCompletedPlayerProfile(req.user?._id);
    if (!isAdminCaller && !completedProfile) {
      res.status(412).json({
        code: 'PLAYER_ID_REQUIRED',
        message: 'Complete your Player ID registration before creating a team.',
      });
      return;
    }
    const name = sanitizeText(req.body?.name, 120);
    if (!name || name.length < 2) {
      res.status(400).json({ message: 'Team name (at least 2 characters) is required.' });
      return;
    }
    const rawSport = String(req.body?.sportType || '');
    const sportType = (VALID_TEAM_SPORTS.includes(rawSport) ? rawSport : 'Cricket') as
      | 'Cricket'
      | 'Kabaddi'
      | 'Football'
      | 'Volleyball'
      | 'Other';

    const team: any = await Team.create({
      name,
      shortName: sanitizeText(req.body?.shortName, 12).toUpperCase(),
      logoUrl: sanitizeImageUrl(req.body?.logoUrl),
      sportType,
      city: sanitizeText(req.body?.city, 100),
      captainName: sanitizeText(req.body?.captainName || req.user!.name, 120),
      bio: sanitizeText(req.body?.bio, 600),
      status: 'ACTIVE',
      createdBy: req.user!._id,
      updatedBy: req.user!._id,
    });

    await TeamMembership.create({
      teamId: team._id,
      userId: req.user!._id,
      playerProfileId: completedProfile?._id || null,
      roleInTeam: 'CAPTAIN',
      permissions: getDefaultPermissionsForRole('CAPTAIN'),
      status: 'APPROVED',
      joinedVia: 'CREATOR',
      joinedAt: new Date(),
    });

    await logTeamActivity({
      teamId: team._id,
      actorUserId: req.user!._id,
      actorName: req.user!.name,
      actionType: 'TEAM_CREATED',
      metadata: { sportType },
    });

    res.status(201).json({
      team: {
        ...(team.toObject ? team.toObject() : team),
        id: String(team._id),
      },
    });
  } catch (err) {
    console.error('[TeamSocial] POST /teams/my error:', err);
    res.status(500).json({ message: 'Failed to create team.' });
  }
});

// 14. Edit team details (requires editTeam permission)
router.patch(
  '/teams/:teamId/details',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(teamId)) {
        res.status(400).json({ message: 'Invalid team ID.' });
        return;
      }

      const team: any = await Team.findById(teamId);
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }
      if (team.status === 'DELETED') {
        res.status(400).json({ message: 'Restore this team before editing its details.' });
        return;
      }
      if (!(await hasTeamPermission(req.user, team, 'editTeam'))) {
        res.status(403).json({ message: 'You do not have permission to edit team details.' });
        return;
      }

      const changed: string[] = [];
      if (req.body.name !== undefined) {
        const cleanName = sanitizeText(req.body.name, 120);
        if (!cleanName) {
          res.status(400).json({ message: 'Team name cannot be empty.' });
          return;
        }
        if (cleanName !== team.name) changed.push('name');
        team.name = cleanName;
      }
      if (req.body.shortName !== undefined) {
        team.shortName = sanitizeText(req.body.shortName, 12).toUpperCase();
        changed.push('shortName');
      }
      if (req.body.city !== undefined) {
        team.city = sanitizeText(req.body.city, 100);
        changed.push('city');
      }
      if (req.body.bio !== undefined) {
        team.bio = sanitizeText(req.body.bio, 600);
        changed.push('bio');
      }
      if (req.body.logoUrl !== undefined) {
        team.logoUrl = sanitizeImageUrl(req.body.logoUrl);
        changed.push('logoUrl');
      }
      if (req.body.sportType && VALID_TEAM_SPORTS.includes(String(req.body.sportType))) {
        team.sportType = req.body.sportType;
        changed.push('sportType');
      }

      team.updatedBy = req.user!._id as mongoose.Types.ObjectId;
      await team.save();

      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'TEAM_EDITED',
        metadata: { changed },
      });

      res.json({
        ok: true,
        team: { ...(team.toObject ? team.toObject() : team), id: String(team._id) },
      });
    } catch (err) {
      console.error('[TeamSocial] PATCH /teams/:teamId/details error:', err);
      res.status(500).json({ message: 'Failed to update team details.' });
    }
  }
);

// 15. Archive / Unarchive team cleanly (preserves match/tournament history)
router.post(
  '/teams/:teamId/archive',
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
      if (team.status === 'DELETED') {
        res.status(400).json({ message: 'Deleted teams must be restored before archiving.' });
        return;
      }
      const canArchive =
        (await hasTeamPermission(req.user, team, 'editTeam')) ||
        (await hasTeamPermission(req.user, team, 'transferCaptain'));
      if (!canArchive) {
        res.status(403).json({ message: 'You do not have permission to archive this team.' });
        return;
      }

      const reason = sanitizeText(req.body?.reason, 300);
      await Team.updateOne(
        { _id: teamId },
        {
          $set: {
            status: 'ARCHIVED',
            archivedAt: new Date(),
            archivedBy: req.user!._id,
            archiveReason: reason,
          },
        }
      );

      await logTeamActivity({
        teamId,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'TEAM_ARCHIVED',
        reason,
      });

      res.json({ ok: true, status: 'ARCHIVED' });
    } catch (err) {
      console.error('[TeamSocial] POST /teams/:teamId/archive error:', err);
      res.status(500).json({ message: 'Failed to archive team.' });
    }
  }
);

router.post(
  '/teams/:teamId/unarchive',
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
      if (team.status === 'DELETED') {
        res.status(400).json({ message: 'Restore this deleted team from Deleted Teams first.' });
        return;
      }
      const canUnarchive =
        (await hasTeamPermission(req.user, team, 'editTeam')) ||
        (await hasTeamPermission(req.user, team, 'transferCaptain'));
      if (!canUnarchive) {
        res.status(403).json({ message: 'You do not have permission to unarchive this team.' });
        return;
      }

      await Team.updateOne(
        { _id: teamId },
        {
          $set: {
            status: 'ACTIVE',
            archivedAt: null,
            archivedBy: null,
            archiveReason: '',
          },
        }
      );

      await logTeamActivity({
        teamId,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'TEAM_UNARCHIVED',
      });

      res.json({ ok: true, status: 'ACTIVE' });
    } catch (err) {
      console.error('[TeamSocial] POST /teams/:teamId/unarchive error:', err);
      res.status(500).json({ message: 'Failed to unarchive team.' });
    }
  }
);

// 15b. Soft delete team (7-day recovery window) & Restore (Coach, Manager, Captain)
router.post(
  '/teams/:teamId/delete',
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
      const canDelete =
        (await hasTeamPermission(req.user, team, 'editTeam')) ||
        (await hasTeamPermission(req.user, team, 'transferCaptain'));
      if (!canDelete) {
        res.status(403).json({ message: 'Only Coach, Manager, or Captain can delete this team.' });
        return;
      }

      const now = new Date();
      const scheduledPermanentDeleteAt = new Date(now.getTime() + TEAM_SOFT_DELETE_GRACE_MS);
      const reason = sanitizeText(req.body?.reason, 300);

      await Team.updateOne(
        { _id: teamId },
        {
          $set: {
            status: 'DELETED',
            deletedAt: now,
            deletedBy: req.user!._id,
            deleteReason: reason,
            scheduledPermanentDeleteAt,
          },
        }
      );

      await logTeamActivity({
        teamId,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'TEAM_DELETED',
        reason,
        metadata: { scheduledPermanentDeleteAt: scheduledPermanentDeleteAt.toISOString() },
      });

      res.json({
        ok: true,
        status: 'DELETED',
        deletedAt: now.toISOString(),
        scheduledPermanentDeleteAt: scheduledPermanentDeleteAt.toISOString(),
      });
    } catch (err) {
      console.error('[TeamSocial] POST /teams/:teamId/delete error:', err);
      res.status(500).json({ message: 'Failed to delete team.' });
    }
  }
);

router.post(
  '/teams/:teamId/restore',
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
      const canRestore =
        (await hasTeamPermission(req.user, team, 'editTeam')) ||
        (await hasTeamPermission(req.user, team, 'transferCaptain'));
      if (!canRestore) {
        res.status(403).json({ message: 'Only Coach, Manager, or Captain can restore this team.' });
        return;
      }

      if (team.status !== 'DELETED') {
        res.json({ ok: true, status: team.status || 'ACTIVE' });
        return;
      }

      if (
        team.scheduledPermanentDeleteAt &&
        new Date(team.scheduledPermanentDeleteAt).getTime() <= Date.now()
      ) {
        await purgeTeamPermanently(team);
        res.status(410).json({ message: 'The 7-day recovery window for this team has expired.' });
        return;
      }

      await Team.updateOne(
        { _id: teamId },
        {
          $set: {
            status: 'ACTIVE',
            deletedAt: null,
            deletedBy: null,
            deleteReason: '',
            scheduledPermanentDeleteAt: null,
          },
        }
      );

      await logTeamActivity({
        teamId,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'TEAM_RESTORED',
      });

      res.json({ ok: true, status: 'ACTIVE' });
    } catch (err) {
      console.error('[TeamSocial] POST /teams/:teamId/restore error:', err);
      res.status(500).json({ message: 'Failed to restore team.' });
    }
  }
);

// 16. Team Activity Log feed
router.get(
  '/teams/:teamId/activity',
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
      const isManager = await canManageTeamRoster(req.user, team);
      if (!isManager) {
        const mem = await TeamMembership.findOne({ teamId, userId: uid, status: 'APPROVED' }).lean();
        if (!mem) {
          res.status(403).json({ message: 'Only squad members or managers can view team activity.' });
          return;
        }
      }

      const rawLimit = Number(req.query.limit);
      const limit = Number.isFinite(rawLimit) && rawLimit > 0 && rawLimit <= 100 ? rawLimit : 40;
      const activities: any[] = await TeamActivity.find({ teamId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

      res.json({
        activities: activities.map((a) => ({
          id: String(a._id),
          teamId: String(a.teamId),
          actorUserId: String(a.actorUserId),
          actorName: a.actorName,
          actionType: a.actionType,
          targetUserId: a.targetUserId ? String(a.targetUserId) : null,
          targetName: a.targetName || '',
          reason: a.reason || '',
          metadata: a.metadata || {},
          createdAt: a.createdAt,
        })),
      });
    } catch (err) {
      console.error('[TeamSocial] GET /teams/:teamId/activity error:', err);
      res.status(500).json({ message: 'Failed to load team activity.' });
    }
  }
);

// 17. Team Block & Unblock management
router.get(
  '/teams/:teamId/blocks',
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
        res.status(403).json({ message: 'Only team captains or managers can view blocked users.' });
        return;
      }

      const blocks: any[] = await TeamBlock.find({ teamId, isActive: true })
        .sort({ updatedAt: -1 })
        .lean();
      const userIds = Array.from(
        new Set(blocks.flatMap((b) => [String(b.blockedUserId), String(b.blockedByUserId)]))
      ).filter((id) => mongoose.Types.ObjectId.isValid(id));
      const users: any[] =
        userIds.length > 0
          ? await User.find({ _id: { $in: userIds } }).select('name username avatarUrl').lean()
          : [];
      const uMap = new Map<string, any>(users.map((u) => [String(u._id), u]));

      res.json({
        blocks: blocks.map((b) => {
          const bu = uMap.get(String(b.blockedUserId));
          const by = uMap.get(String(b.blockedByUserId));
          return {
            id: String(b._id),
            teamId: String(b.teamId),
            blockedUserId: String(b.blockedUserId),
            user: bu
              ? {
                  id: String(bu._id),
                  name: bu.name,
                  username: bu.username || '',
                  avatarUrl: bu.avatarUrl || '',
                }
              : null,
            blockedByName: by?.name || 'Manager',
            reason: b.reason,
            createdAt: b.updatedAt || b.createdAt,
          };
        }),
      });
    } catch (err) {
      console.error('[TeamSocial] GET /teams/:teamId/blocks error:', err);
      res.status(500).json({ message: 'Failed to load blocked users.' });
    }
  }
);

router.post(
  '/teams/:teamId/blocks',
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
      if (!(await hasTeamPermission(req.user, team, 'removePlayers'))) {
        res.status(403).json({ message: 'You do not have permission to block users from this team.' });
        return;
      }

      const targetUserId = String(req.body?.userId || '').trim();
      const reason = sanitizeText(req.body?.reason, 300);
      if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
        res.status(400).json({ message: 'Valid userId is required.' });
        return;
      }
      if (reason.length < 3) {
        res.status(400).json({ message: 'A block reason (at least 3 characters) is required.' });
        return;
      }
      if (team.createdBy && String(team.createdBy) === targetUserId) {
        res.status(400).json({ message: 'The team creator cannot be blocked.' });
        return;
      }
      if (String(req.user!._id) === targetUserId) {
        res.status(400).json({ message: 'You cannot block yourself.' });
        return;
      }

      const targetUser: any = await User.findById(targetUserId).select('_id name').lean();
      if (!targetUser) {
        res.status(404).json({ message: 'User not found.' });
        return;
      }

      const existingBlock: any = await TeamBlock.findOne({ teamId, blockedUserId: targetUserId }).lean();
      if (existingBlock) {
        await TeamBlock.updateOne(
          { _id: existingBlock._id },
          {
            $set: {
              blockedByUserId: req.user!._id,
              reason,
              isActive: true,
              unblockedByUserId: null,
              unblockedAt: null,
              unblockReason: '',
            },
          }
        );
      } else {
        await TeamBlock.create({
          teamId: team._id,
          blockedUserId: targetUser._id,
          blockedByUserId: req.user!._id,
          reason,
          isActive: true,
        });
      }

      const existingMem: any = await TeamMembership.findOne({ teamId, userId: targetUserId }).lean();
      if (existingMem) {
        await TeamMembership.updateOne(
          { _id: existingMem._id },
          {
            $set: {
              status: 'REMOVED',
              removedAt: new Date(),
              removalReason: `Blocked: ${reason}`,
              removedByUserId: req.user!._id,
            },
          }
        );
        if (existingMem.playerId) {
          await Player.updateOne({ _id: existingMem.playerId, teamId }, { $set: { teamId: null } });
        }
      }

      await TeamInvitation.updateMany(
        { teamId, targetUserId, status: 'ACTIVE' },
        { $set: { status: 'REVOKED' } }
      );

      await notifyUser({
        userId: targetUserId,
        type: 'TEAM_USER_BLOCKED',
        title: `Blocked from ${team.name}`,
        message: `You were blocked from ${team.name}. Reason: ${reason}.`,
        entityType: 'Team',
        entityId: String(team._id),
        link: `/teams/${String(team._id)}`,
        dedupeKey: `team-blocked-${teamId}-${targetUserId}-${Date.now()}`,
        respectPreference: true,
      });

      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'USER_BLOCKED',
        targetUserId: targetUser._id,
        targetName: targetUser.name,
        reason,
      });

      res.status(201).json({ ok: true, blockedUserId: targetUserId });
    } catch (err) {
      console.error('[TeamSocial] POST /teams/:teamId/blocks error:', err);
      res.status(500).json({ message: 'Failed to block user from team.' });
    }
  }
);

router.delete(
  '/teams/:teamId/blocks/:userId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId, userId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(teamId) || !mongoose.Types.ObjectId.isValid(userId)) {
        res.status(400).json({ message: 'Invalid team or user ID.' });
        return;
      }
      const team: any = await Team.findById(teamId).lean();
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }
      if (!(await hasTeamPermission(req.user, team, 'removePlayers'))) {
        res.status(403).json({ message: 'You do not have permission to unblock users from this team.' });
        return;
      }

      const block: any = await TeamBlock.findOne({ teamId, blockedUserId: userId, isActive: true }).lean();
      if (!block) {
        res.status(404).json({ message: 'Active block record not found for this user.' });
        return;
      }

      const unblockReason = sanitizeText(req.body?.reason, 300);
      await TeamBlock.updateOne(
        { _id: block._id },
        {
          $set: {
            isActive: false,
            unblockedByUserId: req.user!._id,
            unblockedAt: new Date(),
            unblockReason,
          },
        }
      );

      const targetUser: any = await User.findById(userId).select('name').lean();
      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'USER_UNBLOCKED',
        targetUserId: userId,
        targetName: targetUser?.name || 'User',
        reason: unblockReason,
      });

      res.json({ ok: true });
    } catch (err) {
      console.error('[TeamSocial] DELETE /teams/:teamId/blocks/:userId error:', err);
      res.status(500).json({ message: 'Failed to unblock user.' });
    }
  }
);

// 21. Toggle Open Trials / Recruiting banner on Team
router.patch(
  '/teams/:teamId/recruitment',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(teamId)) {
        res.status(400).json({ message: 'Invalid team ID.' });
        return;
      }
      const team: any = await Team.findById(teamId);
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }
      if (team.status === 'DELETED') {
        res.status(400).json({ message: 'Restore this team before updating recruitment settings.' });
        return;
      }
      if (!(await hasTeamPermission(req.user, team, 'editTeam'))) {
        res.status(403).json({ message: 'Only captains or managers can update open recruitment.' });
        return;
      }

      team.recruitingOpen = Boolean(req.body?.recruitingOpen);
      team.recruitingNote = sanitizeText(req.body?.recruitingNote || '', 240);
      team.recruitingRoles = Array.isArray(req.body?.recruitingRoles)
        ? req.body.recruitingRoles
            .map((r: unknown) => sanitizeText(r, 40))
            .filter(Boolean)
            .slice(0, 8)
        : [];
      team.updatedBy = req.user!._id as mongoose.Types.ObjectId;
      await team.save();

      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'TEAM_EDITED',
        metadata: {
          recruitingOpen: team.recruitingOpen,
          recruitingRoles: team.recruitingRoles,
        },
      });

      res.json({
        ok: true,
        recruitingOpen: team.recruitingOpen,
        recruitingNote: team.recruitingNote,
        recruitingRoles: team.recruitingRoles,
      });
    } catch (err) {
      console.error('[TeamSocial] PATCH /teams/:teamId/recruitment error:', err);
      res.status(500).json({ message: 'Failed to update recruitment settings.' });
    }
  }
);

// 22. Save Starting Lineup / Playing XI Formation
router.put(
  '/teams/:teamId/lineup',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(teamId)) {
        res.status(400).json({ message: 'Invalid team ID.' });
        return;
      }
      const team: any = await Team.findById(teamId);
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }
      if (team.status === 'DELETED') {
        res.status(400).json({ message: 'Restore this team before updating its starting lineup.' });
        return;
      }
      if (!(await hasTeamPermission(req.user, team, 'editTeam'))) {
        res.status(403).json({ message: 'Only captains or managers can save the starting lineup.' });
        return;
      }

      const formationLabel = sanitizeText(req.body?.formationLabel || 'Starting Lineup', 60) || 'Starting Lineup';
      const rawSlots = Array.isArray(req.body?.slots) ? req.body.slots : [];
      const sanitizedSlots = rawSlots
        .slice(0, 15)
        .map((s: any, idx: number) => {
          const slotKey = sanitizeText(s?.slotKey || `slot_${idx + 1}`, 40) || `slot_${idx + 1}`;
          const positionLabel = sanitizeText(s?.positionLabel || '', 60);
          const playerName = sanitizeText(s?.playerName || '', 100);
          const avatarUrl = sanitizeImageUrl(s?.avatarUrl);
          const jerseyRaw =
            s?.jerseyNumber !== undefined && s?.jerseyNumber !== null && String(s.jerseyNumber) !== ''
              ? Number(s.jerseyNumber)
              : null;
          const jerseyNumber =
            jerseyRaw !== null && Number.isFinite(jerseyRaw) && jerseyRaw >= 0 && jerseyRaw <= 999
              ? Math.floor(jerseyRaw)
              : null;
          return {
            slotKey,
            positionLabel,
            row: Math.max(0, Math.min(10, Number(s?.row) || 0)),
            col: Math.max(0, Math.min(10, Number(s?.col) || 0)),
            ...(s?.membershipId ? { membershipId: sanitizeText(s.membershipId, 48) } : {}),
            ...(s?.playerId ? { playerId: sanitizeText(s.playerId, 48) } : {}),
            playerName,
            jerseyNumber,
            ...(avatarUrl ? { avatarUrl } : {}),
            isCaptain: Boolean(s?.isCaptain),
            isKeeper: Boolean(s?.isKeeper),
          };
        })
        .filter((s: any) => Boolean(s.slotKey));

      // Auto-sync every named lineup player into the team's Player squad collection
      const existingPlayers: any[] = await Player.find({ teamId: team._id }).exec();
      const playerById = new Map<string, any>();
      const playerByLowerName = new Map<string, any>();
      for (const ep of existingPlayers) {
        playerById.set(String(ep._id), ep);
        const key = String(ep.name || '').trim().toLowerCase();
        if (key && !playerByLowerName.has(key)) playerByLowerName.set(key, ep);
      }

      const initialLimits = await getTeamSquadLimits(team);
      let projectedCount = existingPlayers.length;
      const syncedPlayersCount = { created: 0, updated: 0 };

      for (const slot of sanitizedSlots) {
        const cleanName = String(slot.playerName || '').trim();
        if (!cleanName) continue;
        const lowerName = cleanName.toLowerCase();

        let matched: any = null;
        if (slot.playerId && playerById.has(slot.playerId)) {
          matched = playerById.get(slot.playerId);
        } else if (playerByLowerName.has(lowerName)) {
          matched = playerByLowerName.get(lowerName);
        }

        if (matched) {
          let dirty = false;
          if (slot.jerseyNumber !== null && matched.jerseyNumber !== slot.jerseyNumber) {
            matched.jerseyNumber = slot.jerseyNumber;
            dirty = true;
          }
          if (slot.avatarUrl && matched.avatarUrl !== slot.avatarUrl) {
            matched.avatarUrl = slot.avatarUrl;
            dirty = true;
          } else if (!slot.avatarUrl && matched.avatarUrl) {
            slot.avatarUrl = matched.avatarUrl;
          }
          if (slot.positionLabel && !matched.position) {
            matched.position = slot.positionLabel;
            dirty = true;
          }
          if (slot.positionLabel && !matched.role) {
            matched.role = slot.positionLabel;
            dirty = true;
          }
          if (dirty) {
            matched.updatedBy = req.user!._id as mongoose.Types.ObjectId;
            await matched.save();
            syncedPlayersCount.updated += 1;
          }
          slot.playerId = String(matched._id);
        } else if (projectedCount < initialLimits.maxSquadSize) {
          const created: any = await Player.create({
            name: cleanName,
            teamId: team._id,
            sportType: team.sportType || 'Cricket',
            role: slot.positionLabel || '',
            position: slot.positionLabel || '',
            jerseyNumber: slot.jerseyNumber,
            avatarUrl: slot.avatarUrl || '',
            createdBy: req.user!._id as mongoose.Types.ObjectId,
            updatedBy: req.user!._id as mongoose.Types.ObjectId,
          });
          playerById.set(String(created._id), created);
          playerByLowerName.set(lowerName, created);
          projectedCount += 1;
          syncedPlayersCount.created += 1;
          slot.playerId = String(created._id);
        }
      }

      team.startingLineup = {
        formationLabel,
        updatedAt: new Date(),
        updatedBy: req.user!._id as mongoose.Types.ObjectId,
        updatedByName: req.user!.name || 'Captain',
        slots: sanitizedSlots,
      };
      team.updatedBy = req.user!._id as mongoose.Types.ObjectId;
      await team.save();

      const updatedPlayers = await Player.find({ teamId: team._id })
        .sort({ jerseyNumber: 1, name: 1 })
        .lean();
      const squadLimits = await getTeamSquadLimits(team);

      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'TEAM_EDITED',
        metadata: {
          startingLineupUpdated: true,
          formationLabel,
          assignedCount: sanitizedSlots.filter((s: any) => Boolean(s.playerName)).length,
          syncedPlayersCreated: syncedPlayersCount.created,
          syncedPlayersUpdated: syncedPlayersCount.updated,
        },
      });

      res.json({
        ok: true,
        startingLineup: team.startingLineup,
        players: updatedPlayers.map((p: any) => ({
          id: String(p._id),
          _id: String(p._id),
          name: p.name,
          teamId: p.teamId ? String(p.teamId) : String(team._id),
          sportType: p.sportType || team.sportType,
          role: p.role || '',
          position: p.position || '',
          jerseyNumber: p.jerseyNumber ?? null,
          avatarUrl: p.avatarUrl || '',
          isVerified: Boolean(p.isVerified),
        })),
        squadLimits,
        syncedPlayersCount,
      });
    } catch (err) {
      console.error('[TeamSocial] PUT /teams/:teamId/lineup error:', err);
      res.status(500).json({ message: 'Failed to save starting lineup.' });
    }
  }
);

// 23. Manually Add Player to Team Squad (Captain / Manager / Authorized Leader)
router.post(
  '/teams/:teamId/squad-players',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(teamId)) {
        res.status(400).json({ message: 'Invalid team ID.' });
        return;
      }
      const team: any = await Team.findById(teamId);
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }
      if (team.status === 'DELETED') {
        res.status(400).json({ message: 'Restore this team before adding players.' });
        return;
      }
      if (!(await hasTeamPermission(req.user, team, 'editTeam'))) {
        res.status(403).json({ message: 'Only captains or managers can add squad players.' });
        return;
      }

      const name = sanitizeText(req.body?.name, 120);
      if (!name || name.length < 2) {
        res.status(400).json({ message: 'Please enter a valid player name (at least 2 characters).' });
        return;
      }

      const position = sanitizeText(req.body?.position ?? req.body?.role ?? '', 80);
      const role = sanitizeText(req.body?.role ?? req.body?.position ?? '', 80);
      const jerseyRaw =
        req.body?.jerseyNumber !== undefined &&
        req.body?.jerseyNumber !== null &&
        String(req.body.jerseyNumber).trim() !== ''
          ? Number(req.body.jerseyNumber)
          : null;
      if (jerseyRaw !== null && (!Number.isFinite(jerseyRaw) || jerseyRaw < 0 || jerseyRaw > 999)) {
        res.status(400).json({ message: 'Jersey number must be between 0 and 999.' });
        return;
      }
      const jerseyNumber = jerseyRaw !== null ? Math.floor(jerseyRaw) : null;
      const avatarUrl = sanitizeImageUrl(req.body?.avatarUrl);
      const avatarPublicId = sanitizeText(req.body?.avatarPublicId || '', 200);

      const limits = await getTeamSquadLimits(team);
      if (limits.currentCount >= limits.maxSquadSize) {
        res.status(400).json({
          message: `Squad is full (${limits.currentCount}/${limits.maxSquadSize}). Remove a member before adding another player.`,
        });
        return;
      }

      const created: any = await Player.create({
        name,
        teamId: team._id,
        sportType: team.sportType || 'Cricket',
        role: role || position,
        position: position || role,
        jerseyNumber,
        avatarUrl,
        ...(avatarPublicId ? { avatarPublicId } : {}),
        createdBy: req.user!._id as mongoose.Types.ObjectId,
        updatedBy: req.user!._id as mongoose.Types.ObjectId,
      });

      const squadLimits = await getTeamSquadLimits(team);
      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'TEAM_EDITED',
        targetName: name,
        metadata: { squadPlayerAdded: true, jerseyNumber, position: position || role },
      });

      res.status(201).json({
        player: {
          id: String(created._id),
          _id: String(created._id),
          name: created.name,
          teamId: String(team._id),
          sportType: created.sportType || team.sportType,
          role: created.role || '',
          position: created.position || '',
          jerseyNumber: created.jerseyNumber ?? null,
          avatarUrl: created.avatarUrl || '',
          isVerified: Boolean(created.isVerified),
        },
        squadLimits,
      });
    } catch (err) {
      console.error('[TeamSocial] POST /teams/:teamId/squad-players error:', err);
      res.status(500).json({ message: 'Failed to add player to squad.' });
    }
  }
);

// 24. Edit Squad Player (Captain / Manager / Authorized Leader)
router.patch(
  '/teams/:teamId/squad-players/:playerId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId, playerId } = req.params;
      if (
        !mongoose.Types.ObjectId.isValid(teamId) ||
        !mongoose.Types.ObjectId.isValid(playerId)
      ) {
        res.status(400).json({ message: 'Invalid team or player ID.' });
        return;
      }
      const team: any = await Team.findById(teamId);
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }
      if (team.status === 'DELETED') {
        res.status(400).json({ message: 'Restore this team before editing squad players.' });
        return;
      }
      if (!(await hasTeamPermission(req.user, team, 'editTeam'))) {
        res.status(403).json({ message: 'Only captains or managers can edit squad players.' });
        return;
      }

      const player: any = await Player.findOne({ _id: playerId, teamId: team._id });
      if (!player) {
        res.status(404).json({ message: 'Squad player not found on this team.' });
        return;
      }

      const oldNameLower = String(player.name || '').trim().toLowerCase();
      if (req.body?.name !== undefined) {
        const nextName = sanitizeText(req.body.name, 120);
        if (!nextName || nextName.length < 2) {
          res.status(400).json({ message: 'Player name must be at least 2 characters.' });
          return;
        }
        player.name = nextName;
      }
      if (req.body?.position !== undefined || req.body?.role !== undefined) {
        const nextPos = sanitizeText(req.body?.position ?? req.body?.role ?? '', 80);
        player.position = nextPos;
        player.role = nextPos;
      }
      if (req.body?.jerseyNumber !== undefined) {
        if (req.body.jerseyNumber === null || String(req.body.jerseyNumber).trim() === '') {
          player.jerseyNumber = null;
        } else {
          const jr = Number(req.body.jerseyNumber);
          if (!Number.isFinite(jr) || jr < 0 || jr > 999) {
            res.status(400).json({ message: 'Jersey number must be between 0 and 999.' });
            return;
          }
          player.jerseyNumber = Math.floor(jr);
        }
      }
      if (req.body?.avatarUrl !== undefined) {
        player.avatarUrl = sanitizeImageUrl(req.body.avatarUrl);
        if (req.body?.avatarPublicId !== undefined) {
          player.avatarPublicId = sanitizeText(req.body.avatarPublicId || '', 200);
        }
      }
      player.updatedBy = req.user!._id as mongoose.Types.ObjectId;
      await player.save();

      // Keep startingLineup slots in sync with updated player details
      if (team.startingLineup && Array.isArray(team.startingLineup.slots)) {
        let lineupChanged = false;
        const nextSlots = team.startingLineup.slots.map((s: any) => {
          const matchesId = s.playerId && String(s.playerId) === String(player._id);
          const matchesName =
            !s.playerId && String(s.playerName || '').trim().toLowerCase() === oldNameLower;
          if (!matchesId && !matchesName) return s;
          lineupChanged = true;
          return {
            ...s,
            playerId: String(player._id),
            playerName: player.name,
            jerseyNumber: player.jerseyNumber ?? null,
            avatarUrl: player.avatarUrl || '',
          };
        });
        if (lineupChanged) {
          team.startingLineup = {
            ...team.startingLineup,
            slots: nextSlots,
          };
          team.markModified?.('startingLineup');
          await team.save();
        }
      }

      const squadLimits = await getTeamSquadLimits(team);
      res.json({
        player: {
          id: String(player._id),
          _id: String(player._id),
          name: player.name,
          teamId: String(team._id),
          sportType: player.sportType || team.sportType,
          role: player.role || '',
          position: player.position || '',
          jerseyNumber: player.jerseyNumber ?? null,
          avatarUrl: player.avatarUrl || '',
          isVerified: Boolean(player.isVerified),
        },
        startingLineup: team.startingLineup || null,
        squadLimits,
      });
    } catch (err) {
      console.error('[TeamSocial] PATCH /teams/:teamId/squad-players/:playerId error:', err);
      res.status(500).json({ message: 'Failed to update squad player.' });
    }
  }
);

// 25. Delete Squad Player (Captain / Manager / Authorized Leader)
router.delete(
  '/teams/:teamId/squad-players/:playerId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { teamId, playerId } = req.params;
      if (
        !mongoose.Types.ObjectId.isValid(teamId) ||
        !mongoose.Types.ObjectId.isValid(playerId)
      ) {
        res.status(400).json({ message: 'Invalid team or player ID.' });
        return;
      }
      const team: any = await Team.findById(teamId);
      if (!team) {
        res.status(404).json({ message: 'Team not found.' });
        return;
      }
      const canEdit = await hasTeamPermission(req.user, team, 'editTeam');
      const canRemove = await hasTeamPermission(req.user, team, 'removePlayers');
      if (!canEdit && !canRemove) {
        res.status(403).json({ message: 'Only captains or managers can remove squad players.' });
        return;
      }

      const player: any = await Player.findOne({ _id: playerId, teamId: team._id });
      if (!player) {
        res.status(404).json({ message: 'Squad player not found on this team.' });
        return;
      }

      const removedName = player.name;
      await Player.deleteOne({ _id: player._id, teamId: team._id });

      if (team.startingLineup && Array.isArray(team.startingLineup.slots)) {
        let lineupChanged = false;
        const nextSlots = team.startingLineup.slots.map((s: any) => {
          const matchesId = s.playerId && String(s.playerId) === String(player._id);
          const matchesName =
            !s.playerId &&
            String(s.playerName || '').trim().toLowerCase() ===
              String(removedName || '').trim().toLowerCase();
          if (!matchesId && !matchesName) return s;
          lineupChanged = true;
          return {
            ...s,
            playerId: '',
            membershipId: '',
            playerName: '',
            jerseyNumber: null,
            avatarUrl: '',
            isCaptain: false,
            isKeeper: false,
          };
        });
        if (lineupChanged) {
          team.startingLineup = {
            ...team.startingLineup,
            slots: nextSlots,
          };
          team.markModified?.('startingLineup');
          await team.save();
        }
      }

      const squadLimits = await getTeamSquadLimits(team);
      await logTeamActivity({
        teamId: team._id,
        actorUserId: req.user!._id,
        actorName: req.user!.name,
        actionType: 'TEAM_EDITED',
        targetName: removedName,
        metadata: { squadPlayerRemoved: true },
      });

      res.json({
        ok: true,
        startingLineup: team.startingLineup || null,
        squadLimits,
      });
    } catch (err) {
      console.error('[TeamSocial] DELETE /teams/:teamId/squad-players/:playerId error:', err);
      res.status(500).json({ message: 'Failed to remove squad player.' });
    }
  }
);

export default router;

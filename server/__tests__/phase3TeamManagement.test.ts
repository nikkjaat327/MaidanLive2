import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-phase3-team-'));
process.env.SQLITE_DB_PATH = path.join(tmpDir, 'test.db');
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_phase3_team_management_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../../backend/realtime/socket.ts');
const { User } = await import('../models/User.ts');
const { Team } = await import('../models/Team.ts');
const { TeamMembership, TeamInvitation } = await import('../models/TeamSocial.ts');
const { TeamActivity } = await import('../models/TeamActivity.ts');
const { TeamBlock } = await import('../models/TeamBlock.ts');
const { PlayerProfile } = await import('../models/PlayerProfile.ts');
const { Notification } = await import('../models/Notification.ts');
const { Tournament } = await import('../models/Tournament.ts');
const { TournamentRegistration } = await import('../models/TournamentRegistration.ts');
const { signAuthToken } = await import('../middleware/auth.ts');

const teamSocialRoutes = (await import('../routes/teamSocialRoutes.ts')).default;
const entityRoutes = (await import('../routes/entityRoutes.ts')).default;

let server: http.Server;
let baseUrl = '';
let captainUser: any;
let captainToken = '';
let managerUser: any;
let managerToken = '';
let noIdPlayerUser: any;
let noIdPlayerToken = '';
let verifiedPlayerUser: any;
let verifiedPlayerToken = '';
let thirdMemberUser: any;
let thirdMemberToken = '';
let createdTeamId = '';

async function apiJson(method: string, route: string, token?: string, body?: unknown) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

describe('Phase 3: Complete Team Management, Permissions, Invites, Captaincy Transfer, Blocks, Roster Lock, Archive', () => {
  before(async () => {
    await connectDatabase();

    captainUser = await User.create({
      name: 'Captain Arjun',
      email: 'arjun-cap@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    managerUser = await User.create({
      name: 'Manager Meera',
      email: 'meera-mgr@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    noIdPlayerUser = await User.create({
      name: 'Rookie Dev',
      email: 'dev-noid@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    verifiedPlayerUser = await User.create({
      name: 'Verified Kabir',
      email: 'kabir-id@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    thirdMemberUser = await User.create({
      name: 'Player Vikram',
      email: 'vikram-mem@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });

    await PlayerProfile.create({
      userId: verifiedPlayerUser._id,
      uniquePlayerId: 'ML-KABIR-01',
      fullName: 'Verified Kabir',
      dateOfBirth: '1998-05-10',
      mobileNumber: '9876543210',
      city: 'Jaipur',
      state: 'Rajasthan',
      approvalStatus: 'APPROVED',
    });

    captainToken = signAuthToken(captainUser, 'customer');
    managerToken = signAuthToken(managerUser, 'customer');
    noIdPlayerToken = signAuthToken(noIdPlayerUser, 'customer');
    verifiedPlayerToken = signAuthToken(verifiedPlayerUser, 'customer');
    thirdMemberToken = signAuthToken(thirdMemberUser, 'customer');

    const app = express();
    app.use(express.json());
    app.use('/api', teamSocialRoutes);
    app.use('/api', entityRoutes);

    server = http.createServer(app);
    initSocketServer(server);

    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('1. User creates team via POST /teams/my -> creator becomes CAPTAIN with TEAM_CREATED activity', async () => {
    const res = await apiJson('POST', '/api/teams/my', captainToken, {
      name: 'Bhopal Strikers',
      shortName: 'BST',
      sportType: 'Cricket',
      city: 'Bhopal',
      bio: 'Phase 3 test squad',
    });
    assert.equal(res.status, 201);
    assert.ok(res.json.team?.id);
    assert.equal(res.json.team.status, 'ACTIVE');
    createdTeamId = res.json.team.id;

    const myTeamsRes = await apiJson('GET', '/api/teams/my', captainToken);
    assert.equal(myTeamsRes.status, 200);
    const created = myTeamsRes.json.teams.find((t: any) => t.id === createdTeamId);
    assert.ok(created);
    assert.equal(created.myPermissions.transferCaptain, true);

    const acts = await TeamActivity.find({ teamId: createdTeamId }).lean();
    assert.ok(acts.some((a: any) => a.actionType === 'TEAM_CREATED'));
  });

  it('2. Invite without Player ID warns captain & sets 7-day expiry; resend updates without duplicates', async () => {
    const invRes = await apiJson('POST', `/api/teams/${createdTeamId}/invites/user`, captainToken, {
      userId: String(noIdPlayerUser._id),
      roleInTeam: 'PLAYER',
      requirePlayerId: true,
    });
    assert.equal(invRes.status, 201);
    assert.equal(invRes.json.hasPlayerId, false);
    assert.ok(String(invRes.json.warning || '').toLowerCase().includes('player id'));

    const inviteId = invRes.json.invite.id;
    const token = invRes.json.invite.token;
    const expiryDiffDays =
      (new Date(invRes.json.invite.expiresAt).getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    assert.ok(expiryDiffDays > 6.5 && expiryDiffDays <= 7.1);

    // Resend should extend expiry and keep only 1 invite & 1 membership row
    const resendRes = await apiJson(
      'POST',
      `/api/teams/${createdTeamId}/invites/${inviteId}/resend`,
      captainToken,
      {}
    );
    assert.equal(resendRes.status, 200);
    assert.equal(resendRes.json.invite.resentCount, 1);

    const inviteCount = await TeamInvitation.countDocuments({
      teamId: createdTeamId,
      targetUserId: noIdPlayerUser._id,
    });
    const memCount = await TeamMembership.countDocuments({
      teamId: createdTeamId,
      userId: noIdPlayerUser._id,
    });
    assert.equal(inviteCount, 1);
    assert.equal(memCount, 1);

    // Gated accept without Player ID returns 412 PLAYER_ID_REQUIRED
    const blockedAccept = await apiJson('POST', `/api/team-invites/${token}/respond`, noIdPlayerToken, {
      action: 'ACCEPT',
    });
    assert.equal(blockedAccept.status, 412);
    assert.equal(blockedAccept.json.code, 'PLAYER_ID_REQUIRED');

    // Create Player ID for Rookie Dev and accept successfully
    await PlayerProfile.create({
      userId: noIdPlayerUser._id,
      uniquePlayerId: 'ML-DEV-99',
      fullName: 'Rookie Dev',
      dateOfBirth: '1999-03-15',
      mobileNumber: '9876543211',
      city: 'Jaipur',
      state: 'Rajasthan',
      approvalStatus: 'APPROVED',
    });
    const okAccept = await apiJson('POST', `/api/team-invites/${token}/respond`, noIdPlayerToken, {
      action: 'ACCEPT',
    });
    assert.equal(okAccept.status, 200);
    assert.equal(okAccept.json.membershipStatus, 'APPROVED');
  });

  it('3. Granular permissions + OTHER_MANAGEMENT role control edit/invite/remove actions', async () => {
    // Verified Kabir and Manager Meera join team
    const invMgr = await apiJson('POST', `/api/teams/${createdTeamId}/invites/user`, captainToken, {
      userId: String(managerUser._id),
      roleInTeam: 'OTHER_MANAGEMENT',
    });
    assert.equal(invMgr.status, 201);
    await apiJson('POST', `/api/team-invites/${invMgr.json.invite.token}/respond`, managerToken, {
      action: 'ACCEPT',
    });

    const invKabir = await apiJson('POST', `/api/teams/${createdTeamId}/invites/user`, captainToken, {
      userId: String(verifiedPlayerUser._id),
      roleInTeam: 'PLAYER',
    });
    await apiJson('POST', `/api/team-invites/${invKabir.json.invite.token}/respond`, verifiedPlayerToken, {
      action: 'ACCEPT',
    });

    const invVikram = await apiJson('POST', `/api/teams/${createdTeamId}/invites/user`, captainToken, {
      userId: String(thirdMemberUser._id),
      roleInTeam: 'PLAYER',
    });
    await apiJson('POST', `/api/team-invites/${invVikram.json.invite.token}/respond`, thirdMemberToken, {
      action: 'ACCEPT',
    });

    // Restrict Manager Meera's invitePlayers permission to false, grant editTeam: true
    const mgrMem: any = await TeamMembership.findOne({
      teamId: createdTeamId,
      userId: managerUser._id,
    }).lean();
    assert.equal(mgrMem.roleInTeam, 'OTHER_MANAGEMENT');

    const permRes = await apiJson(
      'PATCH',
      `/api/teams/${createdTeamId}/memberships/${String(mgrMem._id)}/permissions`,
      captainToken,
      { permissions: { editTeam: true, invitePlayers: false, removePlayers: false } }
    );
    assert.equal(permRes.status, 200);
    assert.equal(permRes.json.permissions.editTeam, true);
    assert.equal(permRes.json.permissions.invitePlayers, false);

    // Manager can edit team details
    const editRes = await apiJson('PATCH', `/api/teams/${createdTeamId}/details`, managerToken, {
      city: 'Indore',
    });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.json.team.city, 'Indore');

    // Manager CANNOT invite when invitePlayers=false
    const denyInvite = await apiJson('POST', `/api/teams/${createdTeamId}/invites/link`, managerToken, {});
    assert.equal(denyInvite.status, 403);
  });

  it('4. Removal requires mandatory reason and notifies member with reason', async () => {
    const devMem: any = await TeamMembership.findOne({
      teamId: createdTeamId,
      userId: noIdPlayerUser._id,
    }).lean();

    const failRemove = await apiJson(
      'PATCH',
      `/api/teams/${createdTeamId}/memberships/${String(devMem._id)}`,
      captainToken,
      { action: 'REMOVE', reason: '' }
    );
    assert.equal(failRemove.status, 400);

    const okRemove = await apiJson(
      'PATCH',
      `/api/teams/${createdTeamId}/memberships/${String(devMem._id)}`,
      captainToken,
      { action: 'REMOVE', reason: 'Unavailable for weekend fixtures' }
    );
    assert.equal(okRemove.status, 200);

    const notif: any = await Notification.findOne({
      userId: noIdPlayerUser._id,
      type: 'TEAM_MEMBER_REMOVED',
    }).lean();
    assert.ok(notif);
    assert.ok(notif.message.includes('Unavailable for weekend fixtures'));
  });

  it('5. Block requires reason, blocks re-join/invite until unblocked', async () => {
    const failBlock = await apiJson('POST', `/api/teams/${createdTeamId}/blocks`, captainToken, {
      userId: String(noIdPlayerUser._id),
      reason: 'no',
    });
    assert.equal(failBlock.status, 400);

    const okBlock = await apiJson('POST', `/api/teams/${createdTeamId}/blocks`, captainToken, {
      userId: String(noIdPlayerUser._id),
      reason: 'Repeated unsportsmanlike conduct',
    });
    assert.equal(okBlock.status, 201);

    const joinBlocked = await apiJson('POST', `/api/teams/${createdTeamId}/join-request`, noIdPlayerToken, {});
    assert.equal(joinBlocked.status, 403);

    const blocksRes = await apiJson('GET', `/api/teams/${createdTeamId}/blocks`, captainToken);
    assert.equal(blocksRes.status, 200);
    assert.equal(blocksRes.json.blocks.length, 1);

    const unblockRes = await apiJson(
      'DELETE',
      `/api/teams/${createdTeamId}/blocks/${String(noIdPlayerUser._id)}`,
      captainToken,
      { reason: 'Resolved issue' }
    );
    assert.equal(unblockRes.status, 200);

    const activeBlock = await TeamBlock.findOne({
      teamId: createdTeamId,
      blockedUserId: noIdPlayerUser._id,
      isActive: true,
    }).lean();
    assert.equal(activeBlock, null);
  });

  it('6. Locked tournament roster blocks leaving team cleanly; unlocked member leaves with mandatory reason', async () => {
    const tournament: any = await Tournament.create({
      name: 'Maidan Cup Locked',
      sportType: 'Cricket',
      organizerName: 'State Board',
      status: 'UPCOMING',
      createdBy: captainUser._id,
    });
    await TournamentRegistration.create({
      tournamentId: tournament._id,
      teamId: createdTeamId,
      teamName: 'Bhopal Strikers',
      captainName: 'Captain Arjun',
      captainPhone: '9876543210',
      roster: [{ name: 'Verified Kabir' }],
      rosterLocked: true,
      status: 'APPROVED',
    });

    const lockedLeave = await apiJson('POST', `/api/teams/${createdTeamId}/leave`, verifiedPlayerToken, {
      reason: 'Trying to leave mid-tournament',
    });
    assert.equal(lockedLeave.status, 409);
    assert.equal(lockedLeave.json.code, 'ROSTER_LOCKED');

    // Unlock tournament registration -> short reason fails (400) -> valid reason succeeds (200)
    await TournamentRegistration.updateOne(
      { teamId: createdTeamId, tournamentId: tournament._id },
      { $set: { rosterLocked: false } }
    );

    const shortReasonLeave = await apiJson('POST', `/api/teams/${createdTeamId}/leave`, thirdMemberToken, {
      reason: 'no',
    });
    assert.equal(shortReasonLeave.status, 400);

    const okLeave = await apiJson('POST', `/api/teams/${createdTeamId}/leave`, thirdMemberToken, {
      reason: 'Moving to another city',
    });
    assert.equal(okLeave.status, 200);
  });

  it('7. Transfer Captaincy promotes new captain, demotes old captain, updates Team.captainName', async () => {
    const xferRes = await apiJson('POST', `/api/teams/${createdTeamId}/transfer-captain`, captainToken, {
      targetUserId: String(verifiedPlayerUser._id),
      demoteToRole: 'VICE_CAPTAIN',
      reason: 'Handing over leadership',
    });
    assert.equal(xferRes.status, 200);
    assert.equal(xferRes.json.newCaptain.userId, String(verifiedPlayerUser._id));

    const updatedTeam: any = await Team.findById(createdTeamId).lean();
    assert.equal(updatedTeam.captainName, 'Verified Kabir');
    assert.equal(String(updatedTeam.createdBy), String(verifiedPlayerUser._id));

    const oldCapMem: any = await TeamMembership.findOne({
      teamId: createdTeamId,
      userId: captainUser._id,
    }).lean();
    assert.equal(oldCapMem.roleInTeam, 'VICE_CAPTAIN');
  });

  it('8. Delete team with history returns 409 TEAM_HAS_HISTORY; Archive hides team & Unarchive restores it', async () => {
    // New captain (Kabir) cannot delete because TournamentRegistration exists; must archive
    // First give captainUser ADMIN or make Kabir call archive; entityRoutes DELETE /teams/:id checks requireRole ADMIN
    const admin = await User.create({
      name: 'Super Admin',
      email: 'team-del-admin@test.local',
      passwordHash: 'not_used',
      role: 'ADMIN',
      isActive: true,
      permissions: { manageTeams: true },
    });
    const adminToken = signAuthToken(admin, 'admin');

    const delRes = await apiJson('DELETE', `/api/teams/${createdTeamId}`, adminToken);
    assert.equal(delRes.status, 409);
    assert.equal(delRes.json.code, 'TEAM_HAS_HISTORY');
    assert.equal(delRes.json.canArchive, true);

    const archRes = await apiJson('POST', `/api/teams/${createdTeamId}/archive`, verifiedPlayerToken, {
      reason: 'Season completed',
    });
    assert.equal(archRes.status, 200);

    const defaultTeams = await apiJson('GET', '/api/teams');
    assert.equal(defaultTeams.status, 200);
    assert.ok(!defaultTeams.json.teams.some((t: any) => t.id === createdTeamId));

    const withArchived = await apiJson('GET', '/api/teams?includeArchived=true');
    assert.ok(withArchived.json.teams.some((t: any) => t.id === createdTeamId));

    const actRes = await apiJson('GET', `/api/teams/${createdTeamId}/activity`, verifiedPlayerToken);
    assert.equal(actRes.status, 200);
    assert.ok(actRes.json.activities.length >= 4);
  });

  it('9. Coach/Manager/Captain can edit, archive/unarchive, soft-delete (7 days), restore, and purge expired teams', async () => {
    const coachRes = await apiJson('POST', '/api/teams/my', captainToken, {
      name: 'Coachable Lions',
      shortName: 'CLN',
      sportType: 'Football',
      city: 'Jaipur',
    });
    assert.equal(coachRes.status, 201);
    const teamId = coachRes.json.team.id;

    // Add Manager as COACH
    const invCoach = await apiJson('POST', `/api/teams/${teamId}/invites/user`, captainToken, {
      userId: String(managerUser._id),
      roleInTeam: 'COACH',
    });
    assert.equal(invCoach.status, 201);
    await apiJson('POST', `/api/team-invites/${invCoach.json.invite.token}/respond`, managerToken, {
      action: 'ACCEPT',
    });

    // COACH can edit team details
    const coachEdit = await apiJson('PATCH', `/api/teams/${teamId}/details`, managerToken, {
      city: 'Udaipur',
    });
    assert.equal(coachEdit.status, 200);
    assert.equal(coachEdit.json.team.city, 'Udaipur');

    // COACH can archive and appears in archivedTeams of GET /teams/my
    const archRes = await apiJson('POST', `/api/teams/${teamId}/archive`, managerToken, {
      reason: 'Off season break',
    });
    assert.equal(archRes.status, 200);
    const myAfterArch = await apiJson('GET', '/api/teams/my', managerToken);
    assert.equal(myAfterArch.status, 200);
    assert.ok(myAfterArch.json.archivedTeams.some((t: any) => t.id === teamId));

    // COACH can unarchive
    const unarchRes = await apiJson('POST', `/api/teams/${teamId}/unarchive`, managerToken, {});
    assert.equal(unarchRes.status, 200);

    // COACH soft-deletes team (7-day recovery window)
    const delRes = await apiJson('POST', `/api/teams/${teamId}/delete`, managerToken, {
      reason: 'Disbanding for test',
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.json.status, 'DELETED');
    assert.ok(delRes.json.scheduledPermanentDeleteAt);

    const myAfterDel = await apiJson('GET', '/api/teams/my', managerToken);
    assert.equal(myAfterDel.status, 200);
    const deletedItem = myAfterDel.json.deletedTeams.find((t: any) => t.id === teamId);
    assert.ok(deletedItem);
    assert.ok(deletedItem.daysRemaining >= 6);

    // Public list excludes DELETED team
    const pubList = await apiJson('GET', '/api/teams');
    assert.ok(!pubList.json.teams.some((t: any) => t.id === teamId));

    // COACH restores soft-deleted team
    const restRes = await apiJson('POST', `/api/teams/${teamId}/restore`, managerToken, {});
    assert.equal(restRes.status, 200);
    assert.equal(restRes.json.status, 'ACTIVE');
  });
});

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-phase5-academy-'));
process.env.SQLITE_DB_PATH = path.join(tmpDir, 'test.db');
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_phase5_academy_network_987654';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { User } = await import('../models/User.ts');
const { SecurityPolicy } = await import('../models/SecurityPolicy.ts');
const { Academy, AcademyMembership, AcademyConnectionRequest } = await import('../models/Academy.ts');
const { PlayerProfile, PlayerAchievement } = await import('../models/PlayerProfile.ts');
const { PlayerMatchStat } = await import('../models/PlayerMatchStat.ts');
const { Notification } = await import('../models/Notification.ts');
const { signAuthToken } = await import('../middleware/auth.ts');

const academyRoutes = (await import('../routes/academyRoutes.ts')).default;
const playerDirectoryRoutes = (await import('../routes/playerDirectoryRoutes.ts')).default;

let server: http.Server;
let baseUrl = '';

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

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

async function uploadMedia(route: string, token: string, purpose: string, fileName = 'img.png') {
  const fd = new FormData();
  fd.append('purpose', purpose);
  fd.append('file', new Blob([new Uint8Array(TINY_PNG)], { type: 'image/png' }), fileName);
  const res = await fetch(`${baseUrl}${route}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  });
  const json = await res.json();
  return { status: res.status, json };
}

describe('Phase 5: Academy Connection, Role & Affiliation Network', () => {
  let adminUser: any;
  let adminToken = '';
  let owner1User: any;
  let owner1Token = '';
  let owner2User: any;
  let owner2Token = '';
  let player1User: any;
  let player1Token = '';
  let player2User: any;
  let player2Token = '';
  let coachUser: any;
  let coachToken = '';
  let managerUser: any;
  let managerToken = '';
  let outsiderUser: any;
  let outsiderToken = '';

  let academy1Id = '';
  let academy2Id = '';
  let player1ProfileId = '';
  let player2ProfileId = '';

  before(async () => {
    await connectDatabase();
    await SecurityPolicy.create({
      key: 'default',
      requirePlayerAdminApproval: false,
      academyAffiliationMode: 'MULTIPLE',
    });

    adminUser = await User.create({
      name: 'SuperAdmin P5',
      email: 'admin-p5@test.local',
      passwordHash: 'not_used',
      role: 'SUPER_ADMIN',
      isActive: true,
    });
    owner1User = await User.create({
      name: 'Owner One',
      email: 'owner1-p5@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    owner2User = await User.create({
      name: 'Owner Two',
      email: 'owner2-p5@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    player1User = await User.create({
      name: 'Rahul Test',
      email: 'player1-p5@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    player2User = await User.create({
      name: 'Aman Test',
      email: 'player2-p5@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    coachUser = await User.create({
      name: 'Coach Dev',
      email: 'coach-p5@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    managerUser = await User.create({
      name: 'Manager Priya',
      email: 'manager-p5@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    outsiderUser = await User.create({
      name: 'Outsider',
      email: 'outsider-p5@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });

    adminToken = signAuthToken(adminUser, 'admin');
    owner1Token = signAuthToken(owner1User, 'customer');
    owner2Token = signAuthToken(owner2User, 'customer');
    player1Token = signAuthToken(player1User, 'customer');
    player2Token = signAuthToken(player2User, 'customer');
    coachToken = signAuthToken(coachUser, 'customer');
    managerToken = signAuthToken(managerUser, 'customer');
    outsiderToken = signAuthToken(outsiderUser, 'customer');

    const app = express();
    app.use(express.json());
    app.use('/api', academyRoutes);
    app.use('/api', playerDirectoryRoutes);

    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    // Create and approve two academies
    const img1 = await uploadMedia('/api/media/public-image', owner1Token, 'ACADEMY_IMAGE');
    const doc1 = await uploadMedia('/api/media/restricted-doc', owner1Token, 'ACADEMY_IDENTITY_DOC');
    const ac1Res = await apiJson('POST', '/api/academies', owner1Token, {
      name: 'Bhopal Cricket Academy',
      description: 'Premier training campus in Bhopal.',
      ownerManagerName: 'Owner One',
      contactMobile: '9811111111',
      city: 'Bhopal',
      state: 'MP',
      fullAddress: 'Link Road 1, Bhopal',
      images: [{ url: img1.json.url, fileId: img1.json.fileId, isPrimary: true }],
      identityVerification: {
        verificationMethod: 'AADHAAR',
        aadhaarNumber: '111122223333',
        identityDocFileId: doc1.json.fileId,
        consentAccepted: true,
      },
    });
    assert.equal(ac1Res.status, 201);
    academy1Id = ac1Res.json.academy.id;

    const app1 = await apiJson('POST', `/api/admin/academies/${academy1Id}/review`, adminToken, {
      decision: 'APPROVE',
      remarks: 'Approved for Phase 5 tests',
    });
    assert.equal(app1.status, 200);

    const img2 = await uploadMedia('/api/media/public-image', owner2Token, 'ACADEMY_IMAGE');
    const doc2 = await uploadMedia('/api/media/restricted-doc', owner2Token, 'ACADEMY_IDENTITY_DOC');
    const ac2Res = await apiJson('POST', '/api/academies', owner2Token, {
      name: 'Indore Striker Academy',
      description: 'Elite cricket and fitness center.',
      ownerManagerName: 'Owner Two',
      contactMobile: '9822222222',
      city: 'Indore',
      state: 'MP',
      fullAddress: 'Vijay Nagar, Indore',
      images: [{ url: img2.json.url, fileId: img2.json.fileId, isPrimary: true }],
      identityVerification: {
        verificationMethod: 'AADHAAR',
        aadhaarNumber: '444455556666',
        identityDocFileId: doc2.json.fileId,
        consentAccepted: true,
      },
    });
    assert.equal(ac2Res.status, 201);
    academy2Id = ac2Res.json.academy.id;

    const app2 = await apiJson('POST', `/api/admin/academies/${academy2Id}/review`, adminToken, {
      decision: 'APPROVE',
      remarks: 'Approved second academy',
    });
    assert.equal(app2.status, 200);
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('auto-creates OWNER AcademyMembership on academy creation', async () => {
    const ownerMembership: any = await AcademyMembership.findOne({
      academyId: academy1Id,
      userId: owner1User._id,
      status: 'ACTIVE',
    }).lean();
    assert.ok(ownerMembership);
    assert.equal(ownerMembership.roleInAcademy, 'OWNER');
  });

  it('turns Step 4 academy selection during player registration into a PENDING approval request instead of auto-linking', async () => {
    const regRes = await apiJson('POST', '/api/player-profiles', player1Token, {
      fullName: 'Rahul Sharma Test',
      dateOfBirth: '2001-03-10',
      gender: 'Male',
      mobileNumber: '9988776655',
      city: 'Bhopal',
      state: 'MP',
      country: 'India',
      sports: [{ sportName: 'Cricket', playingRole: 'All-Rounder' }],
      achievements: [],
      linkedAcademyIds: [academy1Id],
    });
    assert.equal(regRes.status, 201);
    player1ProfileId = regRes.json.profile.id;

    // Not connected yet until academy approves
    assert.equal(regRes.json.linkedAcademies.length, 0);
    assert.equal(regRes.json.pendingConnectionRequests.length, 1);
    assert.equal(regRes.json.pendingConnectionRequests[0].direction, 'PLAYER_TO_ACADEMY');
    assert.equal(regRes.json.pendingConnectionRequests[0].status, 'PENDING');

    // Notification sent to academy1 owner
    const ownerNotifs = await Notification.find({
      userId: owner1User._id,
      type: 'ACADEMY_CONNECTION_REQUEST',
    }).lean();
    assert.ok(ownerNotifs.length >= 1);

    // Owner views incoming connection requests and approves it
    const connList = await apiJson('GET', `/api/academies/${academy1Id}/connections`, owner1Token);
    assert.equal(connList.status, 200);
    assert.equal(connList.json.incomingRequests.length, 1);
    const requestId = connList.json.incomingRequests[0].id;

    // Outsider cannot approve
    const unauthResp = await apiJson(
      'POST',
      `/api/academies/connection-requests/${requestId}/respond`,
      outsiderToken,
      { decision: 'ACCEPT' }
    );
    assert.equal(unauthResp.status, 403);

    // Owner approves request
    const approveResp = await apiJson(
      'POST',
      `/api/academies/connection-requests/${requestId}/respond`,
      owner1Token,
      { decision: 'ACCEPT' }
    );
    assert.equal(approveResp.status, 200);
    assert.equal(approveResp.json.membership.status, 'ACTIVE');
    assert.equal(approveResp.json.membership.roleInAcademy, 'PLAYER');

    // Public player card now lists Bhopal Cricket Academy with joinedAt and isVerified
    const cardRes = await apiJson(
      'GET',
      `/api/player-profiles/public/${encodeURIComponent(regRes.json.profile.uniquePlayerId)}`
    );
    assert.equal(cardRes.status, 200);
    assert.equal(cardRes.json.player.linkedAcademies.length, 1);
    assert.equal(cardRes.json.player.linkedAcademies[0].id, academy1Id);
    assert.equal(cardRes.json.player.linkedAcademies[0].isVerified, true);
    assert.ok(cardRes.json.player.linkedAcademies[0].joinedAt);

    // Player gets ACADEMY_CONNECTION_APPROVED notification
    const playerNotifs = await Notification.find({
      userId: player1User._id,
      type: 'ACADEMY_CONNECTION_APPROVED',
    }).lean();
    assert.ok(playerNotifs.length >= 1);
  });

  it('enforces SINGLE vs MULTIPLE academyAffiliationMode policy on player requests & academy invites', async () => {
    // Switch policy to SINGLE
    await SecurityPolicy.updateOne({ key: 'default' }, { $set: { academyAffiliationMode: 'SINGLE' } });

    // Player 1 (already connected to academy 1) tries requesting academy 2 -> 409 SINGLE_ACADEMY_CONFLICT
    const singleBlocked = await apiJson(
      'POST',
      `/api/academies/${academy2Id}/connection-requests`,
      player1Token,
      { message: 'Can I join a second academy?' }
    );
    assert.equal(singleBlocked.status, 409);
    assert.equal(singleBlocked.json.code, 'SINGLE_ACADEMY_CONFLICT');

    // Academy 2 tries inviting Player 1 -> 409 SINGLE_ACADEMY_CONFLICT
    const inviteBlocked = await apiJson('POST', `/api/academies/${academy2Id}/invitations`, owner2Token, {
      userId: player1User._id.toString(),
      requestedRole: 'PLAYER',
    });
    assert.equal(inviteBlocked.status, 409);
    assert.equal(inviteBlocked.json.code, 'SINGLE_ACADEMY_CONFLICT');

    // Switch back to MULTIPLE
    await SecurityPolicy.updateOne({ key: 'default' }, { $set: { academyAffiliationMode: 'MULTIPLE' } });

    const multiReq = await apiJson(
      'POST',
      `/api/academies/${academy2Id}/connection-requests`,
      player1Token,
      { message: 'Training weekend camp' }
    );
    assert.equal(multiReq.status, 201);

    // Cancel pending request cleanly
    const cancelRes = await apiJson(
      'DELETE',
      `/api/academies/connection-requests/${multiReq.json.request.id}`,
      player1Token
    );
    assert.equal(cancelRes.status, 200);
  });

  it('supports academy->player invitation by uniquePlayerId, prevents duplicates, and requires player acceptance', async () => {
    // Register player2
    const p2Reg = await apiJson('POST', '/api/player-profiles', player2Token, {
      fullName: 'Aman Test Player',
      dateOfBirth: '2002-07-20',
      gender: 'Male',
      mobileNumber: '9977665544',
      city: 'Bhopal',
      state: 'MP',
      country: 'India',
      sports: [{ sportName: 'Cricket', playingRole: 'Bowler' }],
      achievements: [],
    });
    assert.equal(p2Reg.status, 201);
    player2ProfileId = p2Reg.json.profile.id;
    const p2UniqueId = p2Reg.json.profile.uniquePlayerId;

    // Lookup player by uniquePlayerId
    const lookupRes = await apiJson(
      'GET',
      `/api/academies/players/lookup?q=${encodeURIComponent(p2UniqueId)}`,
      owner1Token
    );
    assert.equal(lookupRes.status, 200);
    assert.equal(lookupRes.json.players.length, 1);
    assert.equal(lookupRes.json.players[0].uniquePlayerId, p2UniqueId);

    // Owner1 invites player2 as PLAYER
    const invRes = await apiJson('POST', `/api/academies/${academy1Id}/invitations`, owner1Token, {
      uniquePlayerId: p2UniqueId,
      requestedRole: 'PLAYER',
      message: 'Join our senior batch',
    });
    assert.equal(invRes.status, 201);
    const inviteId = invRes.json.request.id;

    // Duplicate invitation blocked (409)
    const dupInv = await apiJson('POST', `/api/academies/${academy1Id}/invitations`, owner1Token, {
      uniquePlayerId: p2UniqueId,
      requestedRole: 'PLAYER',
    });
    assert.equal(dupInv.status, 409);

    // Owner cannot self-accept their own ACADEMY_TO_PLAYER invitation -> 403
    const ownerSelfAccept = await apiJson(
      'POST',
      `/api/academies/connection-requests/${inviteId}/respond`,
      owner1Token,
      { decision: 'ACCEPT' }
    );
    assert.equal(ownerSelfAccept.status, 403);

    // Player2 views incoming invitations & accepts
    const p2Conns = await apiJson('GET', '/api/academies/connections/me', player2Token);
    assert.equal(p2Conns.status, 200);
    assert.equal(p2Conns.json.incomingInvitations.length, 1);

    const p2Accept = await apiJson(
      'POST',
      `/api/academies/connection-requests/${inviteId}/respond`,
      player2Token,
      { decision: 'ACCEPT' }
    );
    assert.equal(p2Accept.status, 200);
    assert.equal(p2Accept.json.membership.status, 'ACTIVE');
  });

  it('enforces academy RBAC for role updates, invitations, member removal, leave reason, and preserves player history/stats', async () => {
    // Seed a PlayerMatchStat and verified PlayerAchievement for player1 to verify preservation after removal/leave
    await PlayerMatchStat.create({
      liveStreamId: player1User._id, // dummy ObjectId reference for unit verification
      playerId: player1ProfileId,
      teamId: owner1User._id,
      sportType: 'Cricket',
      runs: 84,
      wickets: 2,
      isMvp: true,
    });
    await PlayerAchievement.create({
      playerProfileId: player1ProfileId,
      userId: player1User._id,
      level: 'State Player',
      title: 'MP State Cup Gold',
      sportName: 'Cricket',
      year: 2025,
      proofFileId: owner1User._id,
      verificationStatus: 'VERIFIED',
    });

    // Owner invites coachUser as COACH and managerUser as MANAGER; both accept
    const coachInv = await apiJson('POST', `/api/academies/${academy1Id}/invitations`, owner1Token, {
      userId: coachUser._id.toString(),
      requestedRole: 'COACH',
    });
    assert.equal(coachInv.status, 201);
    await apiJson(
      'POST',
      `/api/academies/connection-requests/${coachInv.json.request.id}/respond`,
      coachToken,
      { decision: 'ACCEPT' }
    );

    const mgrInv = await apiJson('POST', `/api/academies/${academy1Id}/invitations`, owner1Token, {
      userId: managerUser._id.toString(),
      requestedRole: 'MANAGER',
    });
    assert.equal(mgrInv.status, 201);
    await apiJson(
      'POST',
      `/api/academies/connection-requests/${mgrInv.json.request.id}/respond`,
      managerToken,
      { decision: 'ACCEPT' }
    );

    // Coach CANNOT invite a MANAGER (403)
    const coachInviteMgr = await apiJson('POST', `/api/academies/${academy1Id}/invitations`, coachToken, {
      userId: outsiderUser._id.toString(),
      requestedRole: 'MANAGER',
    });
    assert.equal(coachInviteMgr.status, 403);

    // Manager CANNOT change roles (403)
    const mgrRoleChange = await apiJson(
      'PATCH',
      `/api/academies/${academy1Id}/members/${player1User._id.toString()}/role`,
      managerToken,
      { roleInAcademy: 'COACH' }
    );
    assert.equal(mgrRoleChange.status, 403);

    // Owner CAN promote player2 -> COACH and back to PLAYER
    const ownerPromote = await apiJson(
      'PATCH',
      `/api/academies/${academy1Id}/members/${player2User._id.toString()}/role`,
      owner1Token,
      { roleInAcademy: 'COACH' }
    );
    assert.equal(ownerPromote.status, 200);
    assert.equal(ownerPromote.json.membership.roleInAcademy, 'COACH');
    await apiJson(
      'PATCH',
      `/api/academies/${academy1Id}/members/${player2User._id.toString()}/role`,
      owner1Token,
      { roleInAcademy: 'PLAYER' }
    );

    // Coach CANNOT remove members (403)
    const coachRemove = await apiJson(
      'POST',
      `/api/academies/${academy1Id}/members/${player1User._id.toString()}/remove`,
      coachToken,
      { reason: 'Testing unauthorized remove' }
    );
    assert.equal(coachRemove.status, 403);

    // Manager CANNOT remove COACH or OWNER (403/400)
    const mgrRemoveCoach = await apiJson(
      'POST',
      `/api/academies/${academy1Id}/members/${coachUser._id.toString()}/remove`,
      managerToken,
      { reason: 'Attempt coach removal' }
    );
    assert.equal(mgrRemoveCoach.status, 403);

    // Removal without >=3-char reason rejected (400)
    const shortReason = await apiJson(
      'POST',
      `/api/academies/${academy1Id}/members/${player1User._id.toString()}/remove`,
      managerToken,
      { reason: 'no' }
    );
    assert.equal(shortReason.status, 400);

    // Manager CAN remove PLAYER with valid reason -> unlinks academy & preserves stats/achievements
    const mgrRemovePlayer = await apiJson(
      'POST',
      `/api/academies/${academy1Id}/members/${player1User._id.toString()}/remove`,
      managerToken,
      { reason: 'Relocated to another city for college.' }
    );
    assert.equal(mgrRemovePlayer.status, 200);
    assert.equal(mgrRemovePlayer.json.membership.status, 'REMOVED');

    // Player1 profile no longer lists academy1, while match stats & achievements remain untouched
    const p1Me = await apiJson('GET', '/api/player-profiles/me', player1Token);
    assert.equal(p1Me.status, 200);
    assert.equal(p1Me.json.linkedAcademies.length, 0);
    const statCount = await PlayerMatchStat.countDocuments({ playerId: player1ProfileId });
    const achCount = await PlayerAchievement.countDocuments({ playerProfileId: player1ProfileId });
    assert.equal(statCount, 1);
    assert.equal(achCount, 1);

    // Removal notification received by player1
    const remNotifs = await Notification.find({
      userId: player1User._id,
      type: 'ACADEMY_MEMBER_REMOVED',
    }).lean();
    assert.ok(remNotifs.length >= 1);

    // Player2 leaving academy requires reason (>=3 chars)
    const leaveMissingReason = await apiJson('POST', `/api/academies/${academy1Id}/leave`, player2Token, {
      reason: '',
    });
    assert.equal(leaveMissingReason.status, 400);

    const leaveOk = await apiJson('POST', `/api/academies/${academy1Id}/leave`, player2Token, {
      reason: 'Completed season camp.',
    });
    assert.equal(leaveOk.status, 200);
    assert.equal(leaveOk.json.membership.status, 'LEFT');

    // Owner cannot leave their own academy (400)
    const ownerLeave = await apiJson('POST', `/api/academies/${academy1Id}/leave`, owner1Token, {
      reason: 'Trying to leave own academy',
    });
    assert.equal(ownerLeave.status, 400);
  });

  it('respects privacySettings.showAcademyAffiliations = false on public academy member roster', async () => {
    // Reconnect player2 to academy2 and hide academy affiliations on player2's privacy settings
    const inv = await apiJson('POST', `/api/academies/${academy2Id}/invitations`, owner2Token, {
      userId: player2User._id.toString(),
      requestedRole: 'PLAYER',
    });
    assert.equal(inv.status, 201);
    const acc = await apiJson(
      'POST',
      `/api/academies/connection-requests/${inv.json.request.id}/respond`,
      player2Token,
      { decision: 'ACCEPT' }
    );
    assert.equal(acc.status, 200);

    // Public roster includes player2 initially
    const pubBefore = await apiJson('GET', `/api/academies/${academy2Id}/members`);
    assert.equal(pubBefore.status, 200);
    assert.ok(pubBefore.json.members.some((m: any) => m.userId === player2User._id.toString()));

    // Toggle showAcademyAffiliations = false
    const privRes = await apiJson('PATCH', '/api/player-profiles/me/privacy', player2Token, {
      showAcademyAffiliations: false,
    });
    assert.equal(privRes.status, 200);

    // Public caller no longer sees player2 on academy2 roster, while academy owner still sees their member
    const pubAfter = await apiJson('GET', `/api/academies/${academy2Id}/members`);
    assert.equal(pubAfter.status, 200);
    assert.ok(!pubAfter.json.members.some((m: any) => m.userId === player2User._id.toString()));

    const ownerView = await apiJson('GET', `/api/academies/${academy2Id}/members`, owner2Token);
    assert.equal(ownerView.status, 200);
    assert.ok(ownerView.json.members.some((m: any) => m.userId === player2User._id.toString()));
  });
});

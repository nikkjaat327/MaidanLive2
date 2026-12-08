import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-phase1-2-'));
process.env.SQLITE_DB_PATH = path.join(tmpDir, 'test.db');
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_phase1_phase2_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../../backend/realtime/socket.ts');
const { User } = await import('../models/User.ts');
const { Tournament } = await import('../models/Tournament.ts');
const { TournamentRegistration } = await import('../models/TournamentRegistration.ts');
const { Team } = await import('../models/Team.ts');
const { Player } = await import('../models/Player.ts');
const { TeamMembership } = await import('../models/TeamSocial.ts');
const { LiveStream } = await import('../models/LiveStream.ts');
const { PlayerMatchStat } = await import('../models/PlayerMatchStat.ts');
const { Academy, AcademyMembership, AcademyConnectionRequest } = await import('../models/Academy.ts');
const { StoredFile } = await import('../models/StoredFile.ts');
const { UserFollow } = await import('../models/UserFollow.ts');
const { signAuthToken } = await import('../middleware/auth.ts');

const playerDirectoryRoutes = (await import('../routes/playerDirectoryRoutes.ts')).default;
const authRoutes = (await import('../routes/authRoutes.ts')).default;

const {
  getPublicAppOrigin,
  buildVerifiedPlayerUrl,
  buildTeamInviteUrl,
  buildPostUrl,
  buildHuddleUrl,
} = await import('../../src/utils/shareUrl.ts');

let server: http.Server;
let baseUrl = '';
let adminToken = '';
let player1Token = '';
let player1Id = '';
let player2Token = '';
let player2Id = '';
let followerToken = '';
let followerId = '';
let createdTeamId = '';
let createdTournamentId = '';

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

async function uploadRestrictedDoc(token: string, purpose: string, fileName = 'id.png') {
  const fd = new FormData();
  fd.append('purpose', purpose);
  fd.append('file', new Blob([new Uint8Array(TINY_PNG)], { type: 'image/png' }), fileName);
  const res = await fetch(`${baseUrl}/api/media/restricted-doc`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  });
  return { status: res.status, json: await res.json() };
}

describe('Phase 1 & 2: Share URLs, Instant Player ID, Non-Recycling Deletion, Digital Player Card Stats', () => {
  before(async () => {
    await connectDatabase();

    const admin = await User.create({
      name: 'Policy Admin',
      email: 'policy-admin@test.local',
      passwordHash: 'not_used',
      role: 'ADMIN',
      permissions: {
        manageTournaments: true,
        manageTeams: true,
        managePlayers: true,
        viewAnalytics: true,
      },
      isActive: true,
    });
    const p1 = await User.create({
      name: 'Virat Tester',
      email: 'virat@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    const p2 = await User.create({
      name: 'Shubman Tester',
      email: 'shubman@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    const follower = await User.create({
      name: 'Fan Follower',
      email: 'fan@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });

    player1Id = p1._id.toString();
    player2Id = p2._id.toString();
    followerId = follower._id.toString();

    adminToken = signAuthToken(admin, 'admin');
    player1Token = signAuthToken(p1, 'customer');
    player2Token = signAuthToken(p2, 'customer');
    followerToken = signAuthToken(follower, 'customer');

    const app = express();
    app.use(express.json());
    app.use('/api', authRoutes);
    app.use('/api', playerDirectoryRoutes);

    server = http.createServer(app);
    initSocketServer(server);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Server bind failed');
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('shareUrl helpers never emit localhost / capacitor origin in share links', () => {
    const webOrigin = getPublicAppOrigin();
    assert.ok(webOrigin.startsWith('https://'));
    assert.ok(!webOrigin.includes('localhost'));
    assert.ok(!webOrigin.includes('127.0.0.1'));

    const pUrl = buildVerifiedPlayerUrl('MLP-0000001');
    const tUrl = buildTeamInviteUrl('/teams/team123?invite=tok_abc', true);
    const postUrl = buildPostUrl('post123');
    const huddleUrl = buildHuddleUrl('huddle123');

    for (const u of [pUrl, tUrl, postUrl, huddleUrl]) {
      assert.ok(u.startsWith('https://'));
      assert.ok(!u.includes('localhost'));
    }
    assert.ok(pUrl.endsWith('/players/id/MLP-0000001'));
    assert.ok(tUrl.includes('qr=1'));
  });

  it('creates an active Player ID immediately without Aadhaar/ID docs under default policy', async () => {
    const policyRes = await apiJson('GET', '/api/player-profiles/policy');
    assert.equal(policyRes.status, 200);
    assert.equal(policyRes.json.requirePlayerAdminApproval, false);
    assert.equal(policyRes.json.identityVerificationOptional, true);

    const created = await apiJson('POST', '/api/player-profiles', player1Token, {
      fullName: 'Virat Tester',
      dateOfBirth: '1999-05-15',
      gender: 'Male',
      mobileNumber: '9876543210',
      email: 'virat@test.local',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      sports: [
        {
          sportName: 'Cricket',
          playingRole: 'Top-Order Batsman',
          battingStyle: 'Right-hand',
          bowlingStyle: 'Right-arm Medium',
          jerseyNumber: '18',
        },
      ],
      achievements: [],
    });

    assert.equal(created.status, 201);
    assert.equal(created.json.profile.approvalStatus, 'APPROVED');
    assert.equal(created.json.profile.uniquePlayerId, 'MLP-0000001');
    assert.equal(created.json.profile.identityVerification.verificationMethod, 'NONE');
    assert.equal(created.json.profile.identityVerification.status, 'NOT_SUBMITTED');

    const pub = await apiJson('GET', '/api/player-profiles/public/MLP-0000001');
    assert.equal(pub.status, 200);
    assert.equal(pub.json.player.uniquePlayerId, 'MLP-0000001');
    assert.equal(pub.json.player.isIdentityVerified, false);
    assert.equal(pub.json.player.identityStatus, 'NOT_SUBMITTED');
  });

  it('aggregates live match stats, tournament history, academies, and follow state onto Digital Player Card', async () => {
    const academy = await Academy.create({
      ownerUserId: player2Id,
      name: 'Delhi Cricket Academy',
      description: 'Premier cricket academy in New Delhi',
      ownerManagerName: 'Shubman Tester',
      contactMobile: '9876500000',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      fullAddress: 'Connaught Place, New Delhi',
      approvalStatus: 'APPROVED',
      admissionOpen: true,
    });

    const tournament = await Tournament.create({
      name: 'Capital T20 Trophy',
      sportType: 'Cricket',
      location: 'Delhi',
      status: 'ONGOING',
      registrationOpen: true,
      approvalStatus: 'APPROVED',
    });
    createdTournamentId = tournament._id.toString();

    const team = await Team.create({
      name: 'Delhi Capitals XI',
      shortName: 'DCX',
      sportType: 'Cricket',
      city: 'Delhi',
      captainName: 'Shubman Tester',
      createdBy: player2Id,
    });
    createdTeamId = team._id.toString();

    const squadPlayer = await Player.create({
      name: 'Virat Tester',
      teamId: team._id,
      sportType: 'Cricket',
      role: 'Batsman',
      jerseyNumber: 18,
      createdBy: player2Id,
    });

    const profRes = await apiJson('GET', '/api/player-profiles/me', player1Token);
    const profId = profRes.json.profile.id;

    // Request academy on profile (Phase 5 approval-gated connection) + activate membership once approved
    const reqUpd = await apiJson('PUT', '/api/player-profiles/me', player1Token, {
      fullName: 'Virat Tester',
      dateOfBirth: '1999-05-15',
      gender: 'Male',
      mobileNumber: '9876543210',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      sports: [
        {
          sportName: 'Cricket',
          playingRole: 'Top-Order Batsman',
          battingStyle: 'Right-hand',
          jerseyNumber: '18',
        },
      ],
      achievements: [],
      linkedAcademyIds: [academy._id.toString()],
    });
    assert.equal(reqUpd.status, 200);
    assert.equal(reqUpd.json.pendingConnectionRequests.length, 1);

    await AcademyConnectionRequest.updateMany(
      { academyId: academy._id, userId: player1Id },
      { $set: { status: 'APPROVED', reviewedAt: new Date() } }
    );
    await AcademyMembership.create({
      academyId: academy._id,
      userId: player1Id,
      playerProfileId: profId,
      roleInAcademy: 'PLAYER',
      status: 'ACTIVE',
      joinedAt: new Date(),
    });

    await TeamMembership.create({
      teamId: team._id,
      userId: player1Id,
      playerId: squadPlayer._id,
      playerProfileId: profId,
      roleInTeam: 'PLAYER',
      status: 'APPROVED',
      joinedVia: 'CREATOR',
    });

    await TournamentRegistration.create({
      tournamentId: tournament._id,
      captainUserId: player2Id,
      teamId: team._id,
      teamName: 'Delhi Capitals XI',
      captainName: 'Shubman Tester',
      captainPhone: '9999999999',
      status: 'APPROVED',
    });

    const match = await LiveStream.create({
      matchTitle: 'Delhi Capitals XI vs Mumbai Stars',
      teamAName: 'Delhi Capitals XI',
      teamBName: 'Mumbai Stars',
      tournamentId: tournament._id,
      tournamentName: 'Capital T20 Trophy',
      gameName: 'Cricket',
      youtubeVideoId: 'dQw4w9WgXcQ',
      status: 'ENDED',
      matchDate: new Date(),
      createdBy: player2Id,
    });

    await PlayerMatchStat.create({
      liveStreamId: match._id,
      tournamentId: tournament._id,
      teamId: team._id,
      playerId: squadPlayer._id,
      sportType: 'Cricket',
      runs: 84,
      ballsFaced: 48,
      fours: 8,
      sixes: 4,
      wickets: 2,
      oversBowledBalls: 18,
      runsConceded: 20,
      isMvp: true,
    });

    await UserFollow.create({
      followerUserId: followerId,
      followingUserId: player1Id,
      status: 'ACCEPTED',
    });

    const pubRes = await apiJson('GET', '/api/player-profiles/public/MLP-0000001', followerToken);
    assert.equal(pubRes.status, 200);
    const card = pubRes.json.player;
    assert.equal(card.followersCount, 1);
    assert.equal(card.followStatus, 'ACCEPTED');
    assert.equal(card.linkedAcademies.length, 1);
    assert.equal(card.linkedAcademies[0].name, 'Delhi Cricket Academy');
    assert.equal(card.cardStats.summary.matchesCount, 1);
    assert.equal(card.cardStats.summary.tournamentsCount, 1);
    assert.equal(card.cardStats.summary.mvpAwards, 1);
    assert.equal(card.cardStats.cricket.runs, 84);
    assert.equal(card.cardStats.cricket.wickets, 2);
    assert.equal(card.cardStats.cricket.highestScore, 84);
    assert.equal(card.cardStats.matchHistory.length, 1);
    assert.equal(card.cardStats.tournaments.length, 1);
  });

  it('rejects optional ID doc review without revoking active instant Player ID, and approves to grant Verified badge', async () => {
    const doc = await uploadRestrictedDoc(player1Token, 'PLAYER_IDENTITY_DOC', 'aadhaar.png');
    assert.equal(doc.status, 201);

    const upd = await apiJson('PUT', '/api/player-profiles/me', player1Token, {
      fullName: 'Virat Tester',
      dateOfBirth: '1999-05-15',
      gender: 'Male',
      mobileNumber: '9876543210',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      sports: [{ sportName: 'Cricket', playingRole: 'Top-Order Batsman' }],
      achievements: [],
      identityVerification: {
        verificationMethod: 'AADHAAR',
        aadhaarNumber: '234567890123',
        identityDocFileId: doc.json.fileId,
        consentAccepted: true,
      },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.profile.approvalStatus, 'APPROVED');
    assert.equal(upd.json.profile.identityVerification.status, 'PENDING');
    const profId = upd.json.profile.id;

    // Reject optional ID doc -> loses verified status, keeps MLP-0000001 active
    const rej = await apiJson('POST', `/api/admin/player-profiles/${profId}/review`, adminToken, {
      decision: 'REJECT',
      remarks: 'Blurry Aadhaar photo',
    });
    assert.equal(rej.status, 200);
    assert.equal(rej.json.profile.approvalStatus, 'APPROVED');
    assert.equal(rej.json.profile.identityVerification.status, 'REJECTED');

    // Approve ID doc -> grants Verified badge
    const app = await apiJson('POST', `/api/admin/player-profiles/${profId}/review`, adminToken, {
      decision: 'APPROVE',
      remarks: 'Document verified',
    });
    assert.equal(app.status, 200);
    assert.equal(app.json.profile.identityVerification.status, 'VERIFIED');

    const pub = await apiJson('GET', '/api/player-profiles/public/MLP-0000001');
    assert.equal(pub.status, 200);
    assert.equal(pub.json.player.isIdentityVerified, true);
  });

  it('blocks deletion when captain of active tournament team, deletes safely otherwise, preserves match stats, and never reuses deleted Player IDs', async () => {
    // Player 2 registers instantly -> gets MLP-0000002 (never verified badge without admin doc approval)
    const p2Create = await apiJson('POST', '/api/player-profiles', player2Token, {
      fullName: 'Shubman Tester',
      dateOfBirth: '2000-09-08',
      gender: 'Male',
      mobileNumber: '9876543222',
      city: 'Chandigarh',
      state: 'Punjab',
      country: 'India',
      sports: [{ sportName: 'Cricket', playingRole: 'Opener' }],
      achievements: [],
    });
    assert.equal(p2Create.status, 201);
    assert.equal(p2Create.json.profile.uniquePlayerId, 'MLP-0000002');
    const p2ApproveNoDoc = await apiJson(
      'POST',
      `/api/admin/player-profiles/${p2Create.json.profile.id}/review`,
      adminToken,
      { decision: 'APPROVE', remarks: 'Profile ok without ID doc' }
    );
    assert.equal(p2ApproveNoDoc.status, 200);
    assert.equal(p2ApproveNoDoc.json.profile.identityVerification.status, 'NOT_SUBMITTED');

    // Make Player 2 an APPROVED CAPTAIN on the active tournament team
    await TeamMembership.create({
      teamId: createdTeamId,
      userId: player2Id,
      playerProfileId: p2Create.json.profile.id,
      roleInTeam: 'CAPTAIN',
      status: 'APPROVED',
      joinedVia: 'CREATOR',
    });

    // Player 2 is captain of Delhi Capitals XI in ongoing Capital T20 Trophy -> delete must return 409
    const blocked = await apiJson('DELETE', '/api/player-profiles/me', player2Token);
    assert.equal(blocked.status, 409);

    // Player 1 is regular PLAYER (not captain) -> delete must succeed and retire MLP-0000001
    const del1 = await apiJson('DELETE', '/api/player-profiles/me', player1Token);
    assert.equal(del1.status, 200);
    assert.equal(del1.json.retiredUniquePlayerId, 'MLP-0000001');

    // Match stats remain preserved cleanly!
    const preservedStats = await PlayerMatchStat.find({ tournamentId: createdTournamentId }).lean();
    assert.equal(preservedStats.length, 1);
    assert.equal(preservedStats[0].runs, 84);

    // Public lookup for retired MLP-0000001 returns 404
    const missing = await apiJson('GET', '/api/player-profiles/public/MLP-0000001');
    assert.equal(missing.status, 404);

    // Re-registering player 1 must assign MLP-0000003 (NEVER reuse MLP-0000001!)
    const reReg = await apiJson('POST', '/api/player-profiles', player1Token, {
      fullName: 'Virat Tester Reborn',
      dateOfBirth: '1999-05-15',
      gender: 'Male',
      mobileNumber: '9876543210',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      sports: [{ sportName: 'Cricket', playingRole: 'Captain' }],
      achievements: [],
    });
    assert.equal(reReg.status, 201);
    assert.equal(reReg.json.profile.uniquePlayerId, 'MLP-0000003');

    // StoredFile private identity doc count for player1 should have been cleaned up
    const remainingDocs = await StoredFile.countDocuments({
      ownerUserId: player1Id,
      purpose: 'PLAYER_IDENTITY_DOC',
    });
    assert.equal(remainingDocs, 0);
  });
});

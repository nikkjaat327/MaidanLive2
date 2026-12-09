import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-team-join-limits-'));
process.env.SQLITE_DB_PATH = path.join(tmpDir, 'test.db');
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_team_join_and_limits_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../../backend/realtime/socket.ts');
const { User } = await import('../models/User.ts');
const { Team } = await import('../models/Team.ts');
const { Player } = await import('../models/Player.ts');
const { TeamMembership } = await import('../models/TeamSocial.ts');
const { PlayerProfile } = await import('../models/PlayerProfile.ts');
const { Notification } = await import('../models/Notification.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const { getSportSquadLimits } = await import('../../src/utils/sportPositions.ts');
const teamSocialRoutes = (await import('../routes/teamSocialRoutes.ts')).default;
const entityRoutes = (await import('../routes/entityRoutes.ts')).default;

let server: http.Server;
let baseUrl = '';
let adminToken = '';
let captainUser: any;
let captainToken = '';
let coachUser: any;
let coachToken = '';
let applicantUser: any;
let applicantToken = '';
let extraApplicantUser: any;
let extraApplicantToken = '';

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

describe('Sport Squad Limits & Player Request-to-Join Workflow (Captain/Manager/Coach)', () => {
  before(async () => {
    await connectDatabase();

    const admin = await User.create({
      name: 'Roster Admin',
      email: 'roster-admin@test.local',
      passwordHash: 'not_used',
      role: 'ADMIN',
      isActive: true,
      permissions: { manageTeams: true, managePlayers: true },
    });
    captainUser = await User.create({
      name: 'Team Captain',
      email: 'captain@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    coachUser = await User.create({
      name: 'Team Coach',
      email: 'coach@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    applicantUser = await User.create({
      name: 'Raider Applicant',
      email: 'applicant@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    extraApplicantUser = await User.create({
      name: 'Overflow Applicant',
      email: 'overflow@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });

    await PlayerProfile.create({
      userId: applicantUser._id,
      fullName: 'Raider Applicant',
      approvalStatus: 'APPROVED',
      uniquePlayerId: 'ML-PLY-800001',
    });
    await PlayerProfile.create({
      userId: extraApplicantUser._id,
      fullName: 'Overflow Applicant',
      approvalStatus: 'APPROVED',
      uniquePlayerId: 'ML-PLY-800002',
    });

    adminToken = signAuthToken(admin, 'admin');
    captainToken = signAuthToken(captainUser, 'customer');
    coachToken = signAuthToken(coachUser, 'customer');
    applicantToken = signAuthToken(applicantUser, 'customer');
    extraApplicantToken = signAuthToken(extraApplicantUser, 'customer');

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

  it('defines accurate on-field and max squad caps per sport', () => {
    assert.deepEqual(getSportSquadLimits('Cricket'), {
      playingOnField: 11,
      maxSquadSize: 18,
      unitLabel: 'on field',
    });
    assert.deepEqual(getSportSquadLimits('Kabaddi'), {
      playingOnField: 7,
      maxSquadSize: 12,
      unitLabel: 'on court',
    });
    assert.deepEqual(getSportSquadLimits('Volleyball'), {
      playingOnField: 6,
      maxSquadSize: 14,
      unitLabel: 'on court',
    });
    assert.deepEqual(getSportSquadLimits('Football'), {
      playingOnField: 11,
      maxSquadSize: 25,
      unitLabel: 'on field',
    });
  });

  it('allows player request-to-join, notifies Coach/Captain, lets Coach approve, and enforces sport squad limit', async () => {
    // 1. Create a Kabaddi team (on-court 7, max squad 12)
    const team = await Team.create({
      name: 'Jaipur Panthers',
      shortName: 'JPP',
      sportType: 'Kabaddi',
      captainName: 'Team Captain',
      createdBy: captainUser._id,
    });

    await TeamMembership.create({
      teamId: team._id,
      userId: captainUser._id,
      roleInTeam: 'CAPTAIN',
      status: 'APPROVED',
      joinedVia: 'CREATOR',
    });
    await TeamMembership.create({
      teamId: team._id,
      userId: coachUser._id,
      roleInTeam: 'COACH',
      status: 'APPROVED',
      joinedVia: 'USER_INVITE',
    });

    // Seed 10 official Player records so current count is 10 / 12 (2 slots open)
    for (let i = 1; i <= 10; i++) {
      await Player.create({
        name: `Panther Player ${i}`,
        teamId: team._id,
        sportType: 'Kabaddi',
        jerseyNumber: i,
      });
    }

    // 2. Public team GET reports exact squad slot counts (10/12, 2 open)
    const teamRes = await apiJson('GET', `/api/teams/${team._id}`);
    assert.equal(teamRes.status, 200);
    assert.equal(teamRes.json.team.maxSquadSize, 12);
    assert.equal(teamRes.json.team.slotsAvailable, 2);
    assert.equal(teamRes.json.team.isFull, false);

    // 3. Player requests to join team with note, cancels, and requests again
    const req1 = await apiJson('POST', `/api/teams/${team._id}/join-request`, applicantToken, {
      message: 'Left cover defender with 4 years state experience',
    });
    assert.equal(req1.status, 201);
    assert.equal(req1.json.status, 'PENDING_REQUEST');

    const cancelRes = await apiJson('DELETE', `/api/teams/${team._id}/join-request`, applicantToken);
    assert.equal(cancelRes.status, 200);

    const req2 = await apiJson('POST', `/api/teams/${team._id}/join-request`, applicantToken, {
      message: 'All-rounder ready for district cup',
    });
    assert.equal(req2.status, 201);
    const membershipId = req2.json.membershipId;

    // Verify Captain & Coach both received TEAM_JOIN_REQUEST notification
    const coachNotifs = await Notification.find({
      userId: coachUser._id,
      type: 'TEAM_JOIN_REQUEST',
    });
    const captainNotifs = await Notification.find({
      userId: captainUser._id,
      type: 'TEAM_JOIN_REQUEST',
    });
    assert.ok(coachNotifs.length >= 1);
    assert.ok(captainNotifs.length >= 1);

    // 4. Coach views pending requests and approves the applicant (count rises 10 -> 11)
    const mgmtRes = await apiJson(
      'GET',
      `/api/teams/${team._id}/roster-management`,
      coachToken
    );
    assert.equal(mgmtRes.status, 200);
    assert.equal(mgmtRes.json.isCaptainOrManager, true);
    assert.equal(mgmtRes.json.pendingRequests.length, 1);
    assert.equal(
      mgmtRes.json.pendingRequests[0].requestMessage,
      'All-rounder ready for district cup'
    );

    const approveRes = await apiJson(
      'PATCH',
      `/api/teams/${team._id}/memberships/${membershipId}`,
      coachToken,
      { action: 'APPROVE' }
    );
    assert.equal(approveRes.status, 200);

    // 5. Fill 12th slot (10 seeded + 1 approved applicant + 1 admin player = 12) -> 201; 13th -> 409 Conflict
    const p12 = await apiJson('POST', '/api/players', adminToken, {
      name: 'Kabaddi Player 12',
      teamId: String(team._id),
      sportType: 'Kabaddi',
    });
    assert.equal(p12.status, 201);

    const p13 = await apiJson('POST', '/api/players', adminToken, {
      name: 'Kabaddi Overflow 13',
      teamId: String(team._id),
      sportType: 'Kabaddi',
    });
    assert.equal(p13.status, 409);

    // 6. When full (12/12), direct join request from extraApplicantUser is rejected with 409
    const fullJoinReq = await apiJson(
      'POST',
      `/api/teams/${team._id}/join-request`,
      extraApplicantToken,
      { message: 'Can I still join?' }
    );
    assert.equal(fullJoinReq.status, 409);

    // 7. Team API shows isFull: true and slotsAvailable: 0
    const fullTeamRes = await apiJson('GET', `/api/teams/${team._id}`);
    assert.equal(fullTeamRes.status, 200);
    assert.equal(fullTeamRes.json.team.isFull, true);
    assert.equal(fullTeamRes.json.team.slotsAvailable, 0);
  });
});

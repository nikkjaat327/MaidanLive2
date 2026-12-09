import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-playerid-gates-'));
process.env.SQLITE_DB_PATH = path.join(tmpDir, 'test.db');
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_playerid_gates_and_restored_flows_987654';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../../backend/realtime/socket.ts');
const { User } = await import('../models/User.ts');
const { Team } = await import('../models/Team.ts');
const { Tournament } = await import('../models/Tournament.ts');
const { StoredFile } = await import('../models/StoredFile.ts');
const { SecurityPolicy } = await import('../models/SecurityPolicy.ts');
const { PlayerProfile } = await import('../models/PlayerProfile.ts');
const { TeamMembership } = await import('../models/TeamSocial.ts');
const { Academy, AcademyMembership, AcademyConnectionRequest } = await import('../models/Academy.ts');
const { signAuthToken } = await import('../middleware/auth.ts');

const v1Routes = (await import('../routes/v1Routes.ts')).default;
const teamSocialRoutes = (await import('../routes/teamSocialRoutes.ts')).default;
const academyRoutes = (await import('../routes/academyRoutes.ts')).default;

let server: http.Server;
let baseUrl = '';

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

describe('Player ID Gating & Restored Customer Creation/Joining Flows', () => {
  let adminUser: any;
  let adminToken = '';

  let incompleteUser: any;
  let incompleteToken = '';

  let pendingProfileUser: any;
  let pendingProfileToken = '';

  let verifiedUser: any;
  let verifiedToken = '';
  let verifiedProfile: any;

  let captainUser: any;
  let captainToken = '';

  let academyOwnerUser: any;
  let academyOwnerToken = '';

  let targetTeam: any;
  let targetTournament: any;
  let approvedAcademy: any;

  before(async () => {
    await connectDatabase();
    await SecurityPolicy.create({
      key: 'default',
      requirePlayerAdminApproval: false,
      academyAffiliationMode: 'MULTIPLE',
    });

    adminUser = await User.create({
      name: 'Portal Admin',
      email: 'admin-gate@test.local',
      passwordHash: 'not_used',
      role: 'SUPER_ADMIN',
      isActive: true,
    });
    incompleteUser = await User.create({
      name: 'No Player ID User',
      email: 'incomplete@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    pendingProfileUser = await User.create({
      name: 'Pending Player User',
      email: 'pending@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    verifiedUser = await User.create({
      name: 'Verified Player User',
      email: 'verified@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    captainUser = await User.create({
      name: 'Captain Host',
      email: 'captain-host@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    academyOwnerUser = await User.create({
      name: 'Academy Owner',
      email: 'owner-gate@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });

    adminToken = signAuthToken(adminUser, 'admin');
    incompleteToken = signAuthToken(incompleteUser, 'customer');
    pendingProfileToken = signAuthToken(pendingProfileUser, 'customer');
    verifiedToken = signAuthToken(verifiedUser, 'customer');
    captainToken = signAuthToken(captainUser, 'customer');
    academyOwnerToken = signAuthToken(academyOwnerUser, 'customer');

    await PlayerProfile.create({
      userId: pendingProfileUser._id,
      fullName: 'Pending Player User',
      approvalStatus: 'PENDING_APPROVAL',
      uniquePlayerId: '',
    });

    verifiedProfile = await PlayerProfile.create({
      userId: verifiedUser._id,
      fullName: 'Verified Player User',
      approvalStatus: 'APPROVED',
      uniquePlayerId: 'ML-PLY-900001',
    });

    await PlayerProfile.create({
      userId: captainUser._id,
      fullName: 'Captain Host',
      approvalStatus: 'APPROVED',
      uniquePlayerId: 'ML-PLY-900002',
    });

    targetTeam = await Team.create({
      name: 'Delhi Strikers',
      shortName: 'DLS',
      sportType: 'Cricket',
      captainName: 'Captain Host',
      status: 'ACTIVE',
      createdBy: captainUser._id,
    });
    await TeamMembership.create({
      teamId: targetTeam._id,
      userId: captainUser._id,
      roleInTeam: 'CAPTAIN',
      permissions: {
        editTeam: true,
        invitePlayers: true,
        approveRequests: true,
        removePlayers: true,
        assignRoles: true,
        lockRoster: true,
        manageGallery: true,
        chat: true,
      },
      status: 'APPROVED',
      joinedVia: 'CREATOR',
      joinedAt: new Date(),
    });

    targetTournament = await Tournament.create({
      name: 'Summer Open Trophy',
      sportType: 'Cricket',
      format: 'KNOCKOUT',
      location: 'Delhi Ground',
      status: 'UPCOMING',
      approvalStatus: 'APPROVED',
      isPublished: true,
      registrationOpen: true,
      createdBy: captainUser._id,
    });

    approvedAcademy = await Academy.create({
      ownerUserId: academyOwnerUser._id,
      name: 'Apex Cricket Academy',
      description: 'Verified cricket training center',
      ownerManagerName: 'Academy Owner',
      contactMobile: '9876543210',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      fullAddress: 'Sector 10, Dwarka, Delhi',
      approvalStatus: 'APPROVED',
      admissionOpen: true,
      images: [{ url: 'https://example.com/apex-ground.jpg', isPrimary: true }],
    });
    await AcademyMembership.create({
      academyId: approvedAcademy._id,
      userId: academyOwnerUser._id,
      roleInAcademy: 'OWNER',
      status: 'ACTIVE',
    });

    const app = express();
    app.use(express.json());
    app.use('/api/v1', v1Routes);
    app.use('/api', teamSocialRoutes);
    app.use('/api', academyRoutes);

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

  it('blocks users without a completed Player ID (412 PLAYER_ID_REQUIRED) on tournament/team create & join and academy join', async () => {
    for (const [label, token, targetUser] of [
      ['no profile', incompleteToken, incompleteUser],
      ['pending profile', pendingProfileToken, pendingProfileUser],
    ] as const) {
      // 1. Host / Create tournament
      const tApply = await apiJson('POST', '/api/v1/tournaments/apply', token, {
        name: 'Blocked Cup',
        sportType: 'Cricket',
        location: 'Noida',
        applicantPhone: '9876543210',
        aadhaarDriveLink: 'https://drive.google.com/file/d/123/view',
      });
      assert.equal(tApply.status, 412, `${label}: tournament apply status`);
      assert.equal(tApply.json?.code, 'PLAYER_ID_REQUIRED');

      // 2. Join / Register in tournament
      const tReg = await apiJson(
        'POST',
        `/api/v1/tournaments/${targetTournament._id}/register`,
        token,
        {
          teamName: 'Blocked XI',
          captainName: targetUser.name,
          roster: [{ name: targetUser.name }],
        }
      );
      assert.equal(tReg.status, 412, `${label}: tournament register status`);
      assert.equal(tReg.json?.code, 'PLAYER_ID_REQUIRED');

      // 3. Create team
      const createTeam = await apiJson('POST', '/api/teams/my', token, {
        name: 'Blocked Team',
        sportType: 'Cricket',
      });
      assert.equal(createTeam.status, 412, `${label}: create team status`);
      assert.equal(createTeam.json?.code, 'PLAYER_ID_REQUIRED');

      // 4. Request to join team
      const joinReq = await apiJson(
        'POST',
        `/api/teams/${targetTeam._id}/join-request`,
        token,
        { message: 'Please add me' }
      );
      assert.equal(joinReq.status, 412, `${label}: team join-request status`);
      assert.equal(joinReq.json?.code, 'PLAYER_ID_REQUIRED');

      // 5. Accept team invite link
      const inviteCreate = await apiJson(
        'POST',
        `/api/teams/${targetTeam._id}/invites/link`,
        captainToken,
        { roleInTeam: 'PLAYER', requirePlayerId: false }
      );
      assert.equal(inviteCreate.status, 201);
      const inviteToken = inviteCreate.json?.invite?.token;
      assert.ok(inviteToken);

      const inviteJoin = await apiJson(
        'POST',
        `/api/team-invites/${inviteToken}/respond`,
        token,
        { action: 'JOIN' }
      );
      assert.equal(inviteJoin.status, 412, `${label}: team invite join status`);
      assert.equal(inviteJoin.json?.code, 'PLAYER_ID_REQUIRED');

      // 6. Request to join academy
      const acadJoin = await apiJson(
        'POST',
        `/api/academies/${approvedAcademy._id}/connection-requests`,
        token,
        { requestedRole: 'PLAYER', sportName: 'Cricket' }
      );
      assert.equal(acadJoin.status, 412, `${label}: academy join request status`);
      assert.equal(acadJoin.json?.code, 'PLAYER_ID_REQUIRED');

      // 7. Accept incoming academy invitation
      const directInvite: any = await AcademyConnectionRequest.create({
        academyId: approvedAcademy._id,
        userId: targetUser._id,
        direction: 'ACADEMY_TO_PLAYER',
        requestedRole: 'PLAYER',
        status: 'PENDING',
        initiatedByUserId: academyOwnerUser._id,
      });
      const acadAccept = await apiJson(
        'POST',
        `/api/academies/connection-requests/${directInvite._id}/respond`,
        token,
        { decision: 'ACCEPT' }
      );
      assert.equal(acadAccept.status, 412, `${label}: academy invite accept status`);
      assert.equal(acadAccept.json?.code, 'PLAYER_ID_REQUIRED');
    }
  });

  it('allows users with a completed Verified Player ID to create/join tournaments, teams, and academies', async () => {
    // 1. Create Team
    const teamRes = await apiJson('POST', '/api/teams/my', verifiedToken, {
      name: 'Verified Knights',
      shortName: 'VK',
      sportType: 'Cricket',
      city: 'Delhi',
    });
    assert.equal(teamRes.status, 201);
    assert.equal(teamRes.json?.team?.name, 'Verified Knights');
    const createdTeamId = teamRes.json.team.id;

    // 2. Host Tournament Application
    const hostRes = await apiJson('POST', '/api/v1/tournaments/apply', verifiedToken, {
      name: 'Verified Champions League',
      sportType: 'Cricket',
      format: 'KNOCKOUT',
      location: 'Delhi Main Ground',
      applicantPhone: '9876543210',
      aadhaarDriveLink: 'https://drive.google.com/file/d/verified-doc/view',
    });
    assert.equal(hostRes.status, 201);
    assert.equal(hostRes.json?.tournament?.approvalStatus, 'PENDING_VERIFICATION');

    // 3. Join/Register Team in Approved Tournament
    const regRes = await apiJson(
      'POST',
      `/api/v1/tournaments/${targetTournament._id}/register`,
      verifiedToken,
      {
        registrationMode: 'MY_TEAM',
        teamId: createdTeamId,
        teamName: 'Verified Knights',
        captainName: 'Verified Player User',
        roster: [
          {
            name: 'Verified Player User',
            uniquePlayerId: verifiedProfile.uniquePlayerId,
            playerProfileId: String(verifiedProfile._id),
          },
        ],
      }
    );
    assert.equal(regRes.status, 201);
    assert.equal(regRes.json?.registration?.teamName, 'Verified Knights');

    // 4. Join another team via invite link
    const linkRes = await apiJson(
      'POST',
      `/api/teams/${targetTeam._id}/invites/link`,
      captainToken,
      { roleInTeam: 'PLAYER' }
    );
    assert.equal(linkRes.status, 201);
    const joinInviteRes = await apiJson(
      'POST',
      `/api/team-invites/${linkRes.json.invite.token}/respond`,
      verifiedToken,
      { action: 'JOIN' }
    );
    assert.equal(joinInviteRes.status, 200);
    assert.equal(joinInviteRes.json?.membershipStatus, 'APPROVED');

    // 5. Request to join approved academy
    const acadJoinRes = await apiJson(
      'POST',
      `/api/academies/${approvedAcademy._id}/connection-requests`,
      verifiedToken,
      { requestedRole: 'PLAYER', sportName: 'Cricket', message: 'Excited to train!' }
    );
    assert.equal(acadJoinRes.status, 201);
    assert.equal(acadJoinRes.json?.request?.status, 'PENDING');

    // 6. Accept incoming academy invitation when user completes Player ID
    const academy2 = await Academy.create({
      ownerUserId: academyOwnerUser._id,
      name: 'Elite Kabaddi Academy',
      description: 'Second approved academy',
      ownerManagerName: 'Academy Owner',
      contactMobile: '9876543211',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      fullAddress: 'Tonk Road, Jaipur',
      approvalStatus: 'APPROVED',
      images: [{ url: 'https://example.com/elite-kabaddi.jpg', isPrimary: true }],
    });
    const invite2: any = await AcademyConnectionRequest.create({
      academyId: academy2._id,
      userId: verifiedUser._id,
      playerProfileId: verifiedProfile._id,
      direction: 'ACADEMY_TO_PLAYER',
      requestedRole: 'PLAYER',
      status: 'PENDING',
      initiatedByUserId: academyOwnerUser._id,
    });
    const acceptInviteRes = await apiJson(
      'POST',
      `/api/academies/connection-requests/${invite2._id}/respond`,
      verifiedToken,
      { decision: 'ACCEPT' }
    );
    assert.equal(acceptInviteRes.status, 200);
    assert.equal(acceptInviteRes.json?.request?.status, 'APPROVED');
    assert.equal(acceptInviteRes.json?.membership?.status, 'ACTIVE');
  });

  it('allows any authenticated user to submit an academy, keeps it private until admin approval, then publishes publicly', async () => {
    const idDoc = await StoredFile.create({
      ownerUserId: incompleteUser._id,
      purpose: 'ACADEMY_IDENTITY_DOC',
      source: 'DEVICE',
      isRestricted: true,
      fileName: 'owner-pan.png',
      mimeType: 'image/png',
      sizeBytes: 120,
      dataBase64: 'iVBORw0KGgo=',
    });

    const createAcad = await apiJson('POST', '/api/academies', incompleteToken, {
      name: 'Sunrise Sports Academy',
      description: 'Community sports coaching hub',
      ownerManagerName: 'No Player ID User',
      contactMobile: '9876500001',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      fullAddress: 'FC Road, Pune',
      images: [{ url: 'https://example.com/sunrise-academy.jpg', isPrimary: true }],
      identityVerification: {
        verificationMethod: 'ALTERNATIVE_GOV_ID',
        alternativeIdType: 'PAN',
        alternativeIdMasked: 'ABCDE****Z',
        identityDocFileId: String(idDoc._id),
        consentAccepted: true,
      },
    });
    assert.equal(createAcad.status, 201);
    const createdId = createAcad.json?.academy?.id;
    assert.ok(createdId);
    assert.equal(createAcad.json?.academy?.approvalStatus, 'PENDING_APPROVAL');

    // Public list must NOT show pending academy
    const publicListBefore = await apiJson('GET', '/api/academies');
    assert.equal(publicListBefore.status, 200);
    assert.equal(
      (publicListBefore.json?.academies || []).some((a: any) => a.id === createdId),
      false,
      'Pending academy should not appear in public directory'
    );

    // Non-owner viewer must NOT see pending academy detail
    const publicDetailBefore = await apiJson('GET', `/api/academies/${createdId}`, verifiedToken);
    assert.equal(publicDetailBefore.status, 404);

    // Owner CAN still view their own pending academy
    const ownerDetailBefore = await apiJson('GET', `/api/academies/${createdId}`, incompleteToken);
    assert.equal(ownerDetailBefore.status, 200);

    // Admin approves academy via admin verification endpoint
    const adminVerify = await apiJson(
      'POST',
      `/api/admin/academies/${createdId}/review`,
      adminToken,
      { decision: 'APPROVE', remarks: 'Verified ground and owner documents' }
    );
    assert.equal(adminVerify.status, 200);
    assert.equal(adminVerify.json?.academy?.approvalStatus, 'APPROVED');

    // Now public list and public detail expose the approved academy
    const publicListAfter = await apiJson('GET', '/api/academies');
    assert.equal(publicListAfter.status, 200);
    assert.equal(
      (publicListAfter.json?.academies || []).some((a: any) => a.id === createdId),
      true,
      'Approved academy must appear in public directory'
    );

    const publicDetailAfter = await apiJson('GET', `/api/academies/${createdId}`, verifiedToken);
    assert.equal(publicDetailAfter.status, 200);
    assert.equal(publicDetailAfter.json?.academy?.name, 'Sunrise Sports Academy');
  });
});

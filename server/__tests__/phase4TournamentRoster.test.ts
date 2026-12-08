import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-phase4-roster-'));
process.env.SQLITE_DB_PATH = path.join(tmpDir, 'test.db');
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_phase4_tournament_roster_98765';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { User } = await import('../models/User.ts');
const { Team } = await import('../models/Team.ts');
const { Player } = await import('../models/Player.ts');
const { TeamMembership } = await import('../models/TeamSocial.ts');
const { PlayerProfile, PlayerSportProfile } = await import('../models/PlayerProfile.ts');
const { Tournament } = await import('../models/Tournament.ts');
const { TournamentRegistration } = await import('../models/TournamentRegistration.ts');
const { VerificationAuditLog } = await import('../models/VerificationAuditLog.ts');
const { Notification } = await import('../models/Notification.ts');
const { signAuthToken } = await import('../middleware/auth.ts');

const v1Routes = (await import('../routes/v1Routes.ts')).default;
const entityRoutes = (await import('../routes/entityRoutes.ts')).default;
const teamSocialRoutes = (await import('../routes/teamSocialRoutes.ts')).default;

let server: http.Server;
let baseUrl = '';

let organizerUser: any;
let organizerToken = '';
let adminUser: any;
let adminToken = '';
let capAUser: any;
let capAToken = '';
let capBUser: any;
let capBToken = '';
let starPlayerUser: any;
let replacementPlayerUser: any;

let persistentTeamAId = '';
let tournamentId = '';
let regAId = '';
let regBId = '';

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

describe('Phase 4: Priority Tournament Registration, Isolated Roster Snapshot, Player ID Guards, Locks & Replacements', () => {
  before(async () => {
    await connectDatabase();

    organizerUser = await User.create({
      name: 'OrganizerVikram',
      email: 'vikram-org@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    adminUser = await User.create({
      name: 'SuperAdmin',
      email: 'admin-p4@test.local',
      passwordHash: 'not_used',
      role: 'SUPER_ADMIN',
      isActive: true,
    });
    capAUser = await User.create({
      name: 'CaptainA',
      email: 'capa@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    capBUser = await User.create({
      name: 'CaptainB',
      email: 'capb@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    starPlayerUser = await User.create({
      name: 'StarRohit',
      email: 'rohit-star@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    replacementPlayerUser = await User.create({
      name: 'SubVirat',
      email: 'virat-sub@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });

    const starProfile: any = await PlayerProfile.create({
      userId: starPlayerUser._id,
      uniquePlayerId: 'MLP100501',
      fullName: 'Star Rohit',
      dateOfBirth: '1997-04-12',
      mobileNumber: '9876500001',
      city: 'Jaipur',
      state: 'Rajasthan',
      approvalStatus: 'APPROVED',
    });
    await PlayerSportProfile.create({
      playerProfileId: starProfile._id,
      userId: starPlayerUser._id,
      sportName: 'Cricket',
      playingRole: 'All-Rounder',
    });

    const subProfile: any = await PlayerProfile.create({
      userId: replacementPlayerUser._id,
      uniquePlayerId: 'MLP100502',
      fullName: 'Sub Virat',
      dateOfBirth: '1998-09-22',
      mobileNumber: '9876500002',
      city: 'Jaipur',
      state: 'Rajasthan',
      approvalStatus: 'APPROVED',
    });
    await PlayerSportProfile.create({
      playerProfileId: subProfile._id,
      userId: replacementPlayerUser._id,
      sportName: 'Cricket',
      playingRole: 'Batsman',
    });

    organizerToken = signAuthToken(organizerUser, 'customer');
    adminToken = signAuthToken(adminUser, 'admin');
    capAToken = signAuthToken(capAUser, 'customer');
    capBToken = signAuthToken(capBUser, 'customer');

    // Create a persistent Team owned by Captain A with live Player records
    const teamDoc: any = await Team.create({
      name: 'Jaipur Strikers',
      shortName: 'JPS',
      sportType: 'Cricket',
      city: 'Jaipur',
      captainName: 'CaptainA',
      createdBy: capAUser._id,
      status: 'ACTIVE',
    });
    persistentTeamAId = teamDoc._id.toString();

    await TeamMembership.create({
      teamId: teamDoc._id,
      userId: capAUser._id,
      roleInTeam: 'CAPTAIN',
      status: 'APPROVED',
    });
    await TeamMembership.create({
      teamId: teamDoc._id,
      userId: starPlayerUser._id,
      roleInTeam: 'PLAYER',
      status: 'APPROVED',
    });
    await Player.create({
      name: 'Persistent Live Player',
      teamId: teamDoc._id,
      sportType: 'Cricket',
      role: 'Bowler',
      jerseyNumber: 99,
      createdBy: capAUser._id,
    });

    // Create a published UPCOMING tournament organized by OrganizerVikram with requireRosterApproval: true
    const tourDoc: any = await Tournament.create({
      name: 'Jaipur Gold Cup',
      sportType: 'Cricket',
      format: 'KNOCKOUT',
      location: 'SMS Stadium',
      organizerName: 'OrganizerVikram',
      status: 'UPCOMING',
      isPublished: true,
      approvalStatus: 'APPROVED',
      registrationOpen: true,
      requireRosterApproval: true,
      applicantUserId: organizerUser._id,
      createdBy: organizerUser._id,
    });
    tournamentId = tourDoc._id.toString();

    const app = express();
    app.use(express.json());
    app.use('/api/v1', v1Routes);
    app.use('/api', entityRoutes);
    app.use('/api', teamSocialRoutes);

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('1. Player ID lookup & MY_TEAM saved rosters endpoint return expected teamId & verified profile data', async () => {
    const lookupRes = await apiJson(
      'GET',
      '/api/v1/tournaments/player-id-lookup?uniquePlayerId=MLP100501',
      capAToken
    );
    assert.equal(lookupRes.status, 200);
    assert.equal(lookupRes.json.player.uniquePlayerId, 'MLP100501');
    assert.equal(lookupRes.json.player.role, 'All-Rounder');
    assert.equal(lookupRes.json.player.isVerified, true);

    const savedRes = await apiJson('GET', '/api/v1/tournaments/my-team-registrations', capAToken);
    assert.equal(savedRes.status, 200);
    const myTeam = (savedRes.json.teams || []).find((t: any) => t.teamId === persistentTeamAId);
    assert.ok(myTeam, 'Expected persistent MY_TEAM entry with teamId');
    assert.equal(myTeam.source, 'MY_TEAM');
    assert.ok(
      myTeam.roster.some((p: any) => p.uniquePlayerId === 'MLP100501'),
      'Expected member Player ID MLP100501 prefilled in saved roster'
    );
  });

  it('2. MY_TEAM registration prevents duplicate same-team entry and isolates persistent Team live Players on approval', async () => {
    const regRes = await apiJson('POST', `/api/v1/tournaments/${tournamentId}/register`, capAToken, {
      registrationMode: 'MY_TEAM',
      teamId: persistentTeamAId,
      teamName: 'Jaipur Strikers',
      teamShortName: 'JPS',
      city: 'Jaipur',
      captainName: 'CaptainA',
      captainPhone: '9876543210',
      roster: [
        {
          name: 'Star Rohit',
          role: 'All-Rounder',
          jerseyNumber: 45,
          uniquePlayerId: 'MLP100501',
          userId: String(starPlayerUser._id),
          sourceType: 'PLAYER_ID',
          dateOfBirth: '1997-04-12',
        },
        {
          name: 'Local Manual Batsman',
          role: 'Batsman',
          jerseyNumber: 12,
          sourceType: 'MANUAL',
          dateOfBirth: '1999-01-10',
        },
      ],
    });
    assert.equal(regRes.status, 201);
    regAId = regRes.json.registration.id;
    assert.equal(regRes.json.registration.registrationMode, 'MY_TEAM');

    // Duplicate registration of the same persistent teamId must return 409 TEAM_ALREADY_REGISTERED
    const dupTeamRes = await apiJson(
      'POST',
      `/api/v1/tournaments/${tournamentId}/register`,
      capAToken,
      {
        registrationMode: 'MY_TEAM',
        teamId: persistentTeamAId,
        teamName: 'Jaipur Strikers',
        captainName: 'CaptainA',
        captainPhone: '9876543210',
        roster: [{ name: 'Another Player', role: 'Bowler', dateOfBirth: '1999-02-02' }],
      }
    );
    assert.equal(dupTeamRes.status, 409);
    assert.equal(dupTeamRes.json.code, 'TEAM_ALREADY_REGISTERED');

    // Admin approves registration -> must NOT overwrite or delete persistent Team's Player collection docs
    const approveRes = await apiJson(
      'POST',
      `/api/v1/admin/registrations/${regAId}/review`,
      adminToken,
      { decision: 'APPROVED', reviewNotes: 'Verified squad' }
    );
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.json.registration.status, 'APPROVED');

    const livePlayersAfter: any[] = await Player.find({ teamId: persistentTeamAId }).lean();
    assert.equal(
      livePlayersAfter.length,
      1,
      'Persistent user team live Player docs must NOT be overwritten/replaced by tournament approval'
    );
    assert.equal(livePlayersAfter[0].name, 'Persistent Live Player');
  });

  it('3. CREATE_NEW_TEAM creates persistent ACTIVE team + blocks cross-team duplicate Player ID (409)', async () => {
    // Trying to register another team with MLP100501 (already in Jaipur Strikers) must return 409 DUPLICATE_PLAYER_IN_TOURNAMENT
    const conflictReg = await apiJson(
      'POST',
      `/api/v1/tournaments/${tournamentId}/register`,
      capBToken,
      {
        registrationMode: 'CREATE_NEW_TEAM',
        teamName: 'Udaipur Royals',
        teamShortName: 'UDR',
        city: 'Udaipur',
        captainName: 'CaptainB',
        captainPhone: '9811112222',
        roster: [
          {
            name: 'Star Rohit',
            role: 'All-Rounder',
            uniquePlayerId: 'MLP100501',
            userId: String(starPlayerUser._id),
            sourceType: 'PLAYER_ID',
            dateOfBirth: '1997-04-12',
          },
        ],
      }
    );
    assert.equal(conflictReg.status, 409);
    assert.equal(conflictReg.json.code, 'DUPLICATE_PLAYER_IN_TOURNAMENT');

    // Register cleanly with non-conflicting manual roster using CREATE_NEW_TEAM
    const createReg = await apiJson(
      'POST',
      `/api/v1/tournaments/${tournamentId}/register`,
      capBToken,
      {
        registrationMode: 'CREATE_NEW_TEAM',
        teamName: 'Udaipur Royals',
        teamShortName: 'UDR',
        city: 'Udaipur',
        captainName: 'CaptainB',
        captainPhone: '9811112222',
        roster: [
          {
            name: 'Udaipur Opener',
            role: 'Batsman',
            jerseyNumber: 7,
            sourceType: 'MANUAL',
            dateOfBirth: '1998-07-07',
          },
        ],
      }
    );
    assert.equal(createReg.status, 201);
    regBId = createReg.json.registration.id;
    assert.equal(createReg.json.registration.registrationMode, 'CREATE_NEW_TEAM');
    assert.ok(createReg.json.registration.teamId, 'Expected new persistent teamId created');

    const createdTeam: any = await Team.findById(createReg.json.registration.teamId).lean();
    assert.ok(createdTeam);
    assert.equal(createdTeam.status, 'ACTIVE');
    assert.equal(String(createdTeam.createdBy), String(capBUser._id));

    // Also block adding MLP100501 via PATCH /registrations/:id
    const patchConflict = await apiJson('PATCH', `/api/v1/registrations/${regBId}`, capBToken, {
      roster: [
        {
          name: 'Star Rohit',
          role: 'All-Rounder',
          uniquePlayerId: 'MLP100501',
          userId: String(starPlayerUser._id),
          sourceType: 'PLAYER_ID',
          dateOfBirth: '1997-04-12',
        },
      ],
    });
    assert.equal(patchConflict.status, 409);
    assert.equal(patchConflict.json.code, 'DUPLICATE_PLAYER_IN_TOURNAMENT');
  });

  it('4. Organizer locks registration roster (requires reason, notifies captain, blocks captain edit & team leave)', async () => {
    const missingReason = await apiJson(
      'PATCH',
      `/api/v1/tournaments/${tournamentId}/registrations/${regAId}/roster-lock`,
      organizerToken,
      { rosterLocked: true, reason: '' }
    );
    assert.equal(missingReason.status, 400);

    const lockRes = await apiJson(
      'PATCH',
      `/api/v1/tournaments/${tournamentId}/registrations/${regAId}/roster-lock`,
      organizerToken,
      { rosterLocked: true, reason: 'Quarter-final deadline reached' }
    );
    assert.equal(lockRes.status, 200);
    assert.equal(lockRes.json.rosterLocked, true);
    assert.equal(lockRes.json.rosterLockHistory.length, 1);

    // Captain edit blocked with 409 ROSTER_LOCKED
    const blockedEdit = await apiJson('PATCH', `/api/v1/registrations/${regAId}`, capAToken, {
      teamName: 'Jaipur Strikers Edited',
    });
    assert.equal(blockedEdit.status, 409);
    assert.equal(blockedEdit.json.code, 'ROSTER_LOCKED');

    // Team leave blocked for Star Rohit in an ongoing locked tournament roster
    await Tournament.updateOne({ _id: tournamentId }, { $set: { status: 'ONGOING' } });
    const starToken = signAuthToken(starPlayerUser, 'customer');
    const blockedLeave = await apiJson('POST', `/api/teams/${persistentTeamAId}/leave`, starToken, {
      reason: 'Want to leave mid-tournament',
    });
    assert.equal(blockedLeave.status, 409);
    assert.equal(blockedLeave.json.code, 'ROSTER_LOCKED');

    const lockNotifs: any[] = await Notification.find({
      userId: capAUser._id,
      type: 'ROSTER_LOCKED',
    }).lean();
    assert.ok(lockNotifs.length >= 1, 'Expected ROSTER_LOCKED notification sent to captain');
  });

  it('5. Organizer can replace a player on a locked roster with audit log + notification, while non-organizer is 403', async () => {
    const nonOrgReplace = await apiJson(
      'POST',
      `/api/v1/tournaments/${tournamentId}/registrations/${regAId}/replace-player`,
      capBToken,
      {
        outgoingIndex: 1,
        incomingPlayer: { name: 'Unauthorized Swap', role: 'Bowler', dateOfBirth: '1999-01-01' },
        reason: 'Trying to swap without permission',
      }
    );
    assert.equal(nonOrgReplace.status, 403);

    // Replacing with duplicate MLP100501 (already on slot 0? Note: excludeRegistrationId excludes regA, intra-roster duplicate is caught by normalizeAndValidateRoster!)
    const intraDup = await apiJson(
      'POST',
      `/api/v1/tournaments/${tournamentId}/registrations/${regAId}/replace-player`,
      organizerToken,
      {
        outgoingIndex: 1,
        incomingPlayer: {
          name: 'Star Rohit',
          role: 'All-Rounder',
          uniquePlayerId: 'MLP100501',
          userId: String(starPlayerUser._id),
          sourceType: 'PLAYER_ID',
          dateOfBirth: '1997-04-12',
        },
        reason: 'Duplicate test',
      }
    );
    assert.equal(intraDup.status, 400);

    // Valid replacement with MLP100502 while roster is locked
    const okReplace = await apiJson(
      'POST',
      `/api/v1/tournaments/${tournamentId}/registrations/${regAId}/replace-player`,
      organizerToken,
      {
        outgoingIndex: 1,
        incomingPlayer: {
          name: 'Sub Virat',
          role: 'Batsman',
          jerseyNumber: 18,
          uniquePlayerId: 'MLP100502',
          userId: String(replacementPlayerUser._id),
          sourceType: 'PLAYER_ID',
          dateOfBirth: '1998-09-22',
        },
        reason: 'Medical injury replacement approved by organizer',
      }
    );
    assert.equal(okReplace.status, 200);
    assert.equal(okReplace.json.registration.roster[1].name, 'Sub Virat');
    assert.equal(okReplace.json.registration.roster[1].uniquePlayerId, 'MLP100502');
    const history = okReplace.json.registration.rosterLockHistory || [];
    assert.ok(history.some((h: any) => h.action === 'PLAYER_REPLACED' && h.replacedInName === 'Sub Virat'));

    const auditLogs: any[] = await VerificationAuditLog.find({
      entityId: regAId,
      action: 'ORGANIZER_ROSTER_PLAYER_REPLACED',
    }).lean();
    assert.ok(auditLogs.length >= 1);

    const replaceNotifs: any[] = await Notification.find({
      userId: capAUser._id,
      type: 'ROSTER_PLAYER_REPLACED',
    }).lean();
    assert.ok(replaceNotifs.length >= 1);
  });

  it('6. Organizer registrations list & tournament-wide lock work and persist requireRosterApproval on apply', async () => {
    const orgList = await apiJson(
      'GET',
      `/api/v1/tournaments/${tournamentId}/organizer-registrations`,
      organizerToken
    );
    assert.equal(orgList.status, 200);
    assert.equal(orgList.json.requireRosterApproval, true);
    assert.ok((orgList.json.registrations || []).length >= 2);

    const tourLock = await apiJson(
      'PATCH',
      `/api/v1/tournaments/${tournamentId}/roster-lock`,
      organizerToken,
      { rosterLocked: true, reason: 'Knockout stage started', applyToRegistrations: true }
    );
    assert.equal(tourLock.status, 200);
    assert.equal(tourLock.json.rosterLocked, true);

    const regBDoc: any = await TournamentRegistration.findById(regBId).lean();
    assert.equal(regBDoc.rosterLocked, true);

    const applyRes = await apiJson('POST', '/api/v1/tournaments/apply', organizerToken, {
      name: 'Winter Trophy 2026',
      sportType: 'Kabaddi',
      format: 'KNOCKOUT',
      location: 'Kota Stadium',
      applicantPhone: '9876543299',
      aadhaarDriveLink: 'https://drive.google.com/file/d/123456/view',
      requireRosterApproval: true,
    });
    assert.equal(applyRes.status, 201);
    assert.equal(applyRes.json.tournament.requireRosterApproval, true);
  });
});

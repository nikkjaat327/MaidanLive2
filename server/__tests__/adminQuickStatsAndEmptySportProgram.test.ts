import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-quickstats-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_quickstats_tests_123456';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_quickstats_tests_123456';
process.env.MAIDANLIVE_SERVER_URL = 'http://localhost:3000';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { User } = await import('../models/User.ts');
const { Tournament } = await import('../models/Tournament.ts');
const { Team } = await import('../models/Team.ts');
const { TournamentRegistration } = await import('../models/TournamentRegistration.ts');
const { PlayerProfile, PlayerSportProfile } = await import('../models/PlayerProfile.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const entityRoutes = (await import('../routes/entityRoutes.ts')).default;
const {
  buildRecentPlayerRegistrationsSummary,
  computeAdminQuickStats,
} = await import('../../src/utils/adminQuickStats.ts');
const { createEmptySportProgram, parseSelectedTrainingDays } = await import(
  '../../src/utils/sportProgram.ts'
);

let server: http.Server;
let baseUrl = '';
let adminToken = '';

async function apiJson(method: string, route: string, token?: string) {
  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const text = await res.text();
  return {
    status: res.status,
    json: text ? JSON.parse(text) : null,
  };
}

describe('Admin Quick Stats & Empty Sport Program Defaults', () => {
  before(async () => {
    await connectDatabase();

    const admin: any = await User.create({
      name: 'Quick Stats Admin',
      email: 'quickstats-admin@test.local',
      passwordHash: 'not_used',
      role: 'SUPER_ADMIN',
      isActive: true,
    });
    adminToken = signAuthToken(admin, 'admin');

    const captain: any = await User.create({
      name: 'Captain One',
      email: 'captain-qs@test.local',
      passwordHash: 'not_used',
      role: 'CAPTAIN',
      isActive: true,
    });

    const teamA: any = await Team.create({
      name: 'Chandena Royals',
      shortName: 'CHR',
      sportType: 'Cricket',
      createdBy: admin._id,
    });
    const teamB: any = await Team.create({
      name: 'Talheri Tigers',
      shortName: 'TLT',
      sportType: 'Cricket',
      createdBy: admin._id,
    });
    const teamC: any = await Team.create({
      name: 'Deoband Warriors',
      shortName: 'DBW',
      sportType: 'Kabaddi',
      createdBy: admin._id,
    });

    const ongoingCup: any = await Tournament.create({
      name: 'District Premier Cup',
      sportType: 'Cricket',
      status: 'ONGOING',
      statusOverrideMode: 'MANUAL',
      registrationOpen: true,
      approvalStatus: 'APPROVED',
      teamIds: [teamA._id, teamB._id],
      createdBy: admin._id,
    });

    const completedCup: any = await Tournament.create({
      name: 'Winter Trophy 2025',
      sportType: 'Kabaddi',
      status: 'COMPLETED',
      statusOverrideMode: 'MANUAL',
      registrationOpen: false,
      approvalStatus: 'APPROVED',
      teamIds: [teamC._id],
      createdBy: admin._id,
    });

    // Active registrations on ongoingCup: 1 APPROVED, 1 PENDING, 1 REJECTED (ignored)
    await TournamentRegistration.create({
      tournamentId: ongoingCup._id,
      captainUserId: captain._id,
      teamId: teamA._id,
      teamName: 'Chandena Royals',
      captainName: 'Captain One',
      status: 'APPROVED',
    });
    await TournamentRegistration.create({
      tournamentId: ongoingCup._id,
      captainUserId: captain._id,
      teamName: 'Saharanpur Strikers',
      captainName: 'Captain Two',
      status: 'PENDING',
    });
    await TournamentRegistration.create({
      tournamentId: ongoingCup._id,
      captainUserId: captain._id,
      teamName: 'Rejected Club',
      captainName: 'Captain Three',
      status: 'REJECTED',
    });

    // Registration on completedCup should not count toward active tournament registrations
    await TournamentRegistration.create({
      tournamentId: completedCup._id,
      captainUserId: captain._id,
      teamId: teamC._id,
      teamName: 'Deoband Warriors',
      captainName: 'Captain Four',
      status: 'APPROVED',
    });

    // Seed 6 PlayerProfile entries to verify Admin Dashboard returns the newest 5
    const baseTs = Date.now() - 10 * 60_000;
    for (let i = 1; i <= 6; i++) {
      const playerUser: any = await User.create({
        name: `Athlete ${i}`,
        email: `athlete-${i}@test.local`,
        passwordHash: 'not_used',
        role: 'SPECTATOR',
        isActive: true,
      });
      const profile: any = await PlayerProfile.create({
        userId: playerUser._id,
        fullName: `Athlete ${i}`,
        dateOfBirth: '2002-04-10',
        gender: 'Male',
        mobileNumber: `980000000${i}`,
        email: `athlete-${i}@test.local`,
        city: 'Jaipur',
        state: 'Rajasthan',
        approvalStatus: i === 6 ? 'APPROVED' : 'PENDING_APPROVAL',
        uniquePlayerId: i === 6 ? 'ML-PLY-000106' : null,
        submittedAt: new Date(baseTs + i * 60_000),
        lastUpdatedFields: i === 5 ? [{ field: 'city', label: 'City', before: 'Kota', after: 'Jaipur' }] : [],
      });
      await PlayerSportProfile.create({
        playerProfileId: profile._id,
        userId: playerUser._id,
        sportName: i % 2 === 0 ? 'Football' : 'Cricket',
      });
    }

    const app = express();
    app.use(express.json());
    app.use('/api', entityRoutes);

    server = http.createServer(app);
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

  it('computeAdminQuickStats calculates active registrations and unique participating teams', () => {
    const summary = computeAdminQuickStats({
      tournaments: [
        {
          _id: 't1',
          name: 'Open Cup',
          sportType: 'Cricket',
          status: 'ONGOING',
          registrationOpen: true,
          approvalStatus: 'APPROVED',
          teamIds: ['team1', 'team2'],
        },
        {
          _id: 't2',
          name: 'Past Cup',
          sportType: 'Kabaddi',
          status: 'COMPLETED',
          registrationOpen: false,
          approvalStatus: 'APPROVED',
          teamIds: ['team2', 'team3'],
        },
      ],
      teams: [{ _id: 'team1' }, { _id: 'team2' }, { _id: 'team3' }, { _id: 'team4' }],
      registrations: [
        { _id: 'r1', tournamentId: 't1', teamId: 'team1', status: 'APPROVED' },
        { _id: 'r2', tournamentId: 't1', status: 'PENDING' },
        { _id: 'r3', tournamentId: 't1', status: 'PENDING_REAPPROVAL' },
        { _id: 'r4', tournamentId: 't1', status: 'WITHDRAWN' },
        { _id: 'r5', tournamentId: 't2', teamId: 'team3', status: 'APPROVED' },
      ],
    });

    assert.equal(summary.activeTournamentsCount, 1);
    assert.equal(summary.openRegistrationTournamentsCount, 1);
    assert.equal(summary.activeTournamentRegistrationsCount, 3);
    assert.equal(summary.pendingRegistrationsCount, 2);
    assert.equal(summary.approvedRegistrationsCount, 1);
    assert.equal(summary.totalParticipatingTeams, 3);
    assert.equal(summary.activeParticipatingTeamsCount, 2);
    assert.equal(summary.totalRegisteredTeams, 4);
    assert.equal(summary.activeTournamentSummaries.length, 1);
    assert.equal(summary.activeTournamentSummaries[0].pendingCount, 2);
  });

  it('GET /api/admin/dashboard-stats returns quickStats with active registrations and participating teams', async () => {
    const res = await apiJson('GET', '/api/admin/dashboard-stats', adminToken);
    assert.equal(res.status, 200);
    assert.ok(res.json?.stats?.quickStats);

    const qs = res.json.stats.quickStats;
    assert.equal(qs.activeTournamentsCount, 1);
    assert.equal(qs.openRegistrationTournamentsCount, 1);
    assert.equal(qs.activeTournamentRegistrationsCount, 2);
    assert.equal(qs.pendingRegistrationsCount, 1);
    assert.equal(qs.approvedRegistrationsCount, 1);
    assert.equal(qs.totalParticipatingTeams, 3);
    assert.equal(qs.activeParticipatingTeamsCount, 2);
    assert.equal(qs.totalRegisteredTeams, 3);
    assert.equal(qs.activeTournamentSummaries[0].name, 'District Premier Cup');
  });

  it('createEmptySportProgram and parseSelectedTrainingDays return completely empty initial values', () => {
    const empty = createEmptySportProgram();
    assert.equal(empty.sportName, '');
    assert.deepEqual(empty.skillLevels, []);
    assert.deepEqual(empty.ageGroups, []);
    assert.deepEqual(empty.genderBatches, []);
    assert.equal(empty.trainingDays, '');
    assert.equal(empty.trainingTimings, '');
    assert.equal(empty.batchCapacity, null);
    assert.equal(empty.coachCount, null);
    assert.equal(empty.coachQualifications, '');
    assert.equal(empty.feeMode, '');
    assert.equal(empty.admissionFee, null);
    assert.equal(empty.monthlyFee, null);
    assert.equal(empty.quarterlyFee, null);
    assert.equal(empty.annualFee, null);
    assert.equal(empty.feeNotes, '');

    assert.deepEqual(parseSelectedTrainingDays(''), []);
    assert.deepEqual(parseSelectedTrainingDays(undefined), []);
    assert.deepEqual(parseSelectedTrainingDays('Mon – Sat'), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  });

  it('buildRecentPlayerRegistrationsSummary and dashboard-stats return latest 5 player registrations newest-first', async () => {
    const unitRows = buildRecentPlayerRegistrationsSummary(
      [
        { _id: 'p1', fullName: 'Oldest', submittedAt: '2026-01-01T00:00:00Z' },
        { _id: 'p2', fullName: 'Second', submittedAt: '2026-01-02T00:00:00Z' },
        { _id: 'p3', fullName: 'Third', submittedAt: '2026-01-03T00:00:00Z' },
        { _id: 'p4', fullName: 'Fourth', submittedAt: '2026-01-04T00:00:00Z' },
        { _id: 'p5', fullName: 'Fifth', submittedAt: '2026-01-05T00:00:00Z' },
        {
          _id: 'p6',
          fullName: 'Newest',
          submittedAt: '2026-01-06T00:00:00Z',
          lastUpdatedFields: [{ field: 'city' }],
        },
      ],
      [{ playerProfileId: 'p6', sportName: 'Cricket' }],
      5
    );
    assert.equal(unitRows.length, 5);
    assert.equal(unitRows[0].fullName, 'Newest');
    assert.deepEqual(unitRows[0].sports, ['Cricket']);
    assert.equal(unitRows[0].lastUpdatedFieldsCount, 1);
    assert.equal(unitRows.some((r) => r.fullName === 'Oldest'), false);

    const res = await apiJson('GET', '/api/admin/dashboard-stats', adminToken);
    assert.equal(res.status, 200);
    const recent = res.json?.recentPlayerRegistrations;
    assert.ok(Array.isArray(recent));
    assert.equal(recent.length, 5);
    assert.equal(recent[0].fullName, 'Athlete 6');
    assert.equal(recent[0].uniquePlayerId, 'ML-PLY-000106');
    assert.deepEqual(recent[0].sports, ['Football']);
    assert.equal(recent[1].fullName, 'Athlete 5');
    assert.equal(recent[1].lastUpdatedFieldsCount, 1);
    assert.equal(recent.some((r: any) => r.fullName === 'Athlete 1'), false);
  });
});

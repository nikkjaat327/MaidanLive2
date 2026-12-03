import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-lock-designs-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_lock_and_designs_suite_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_lock_and_designs_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { User } = await import('../models/User.ts');
const { LiveStream } = await import('../models/LiveStream.ts');
const { LiveScore } = await import('../models/LiveScore.ts');
const { Fixture } = await import('../models/Fixture.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const scoreRoutes = (await import('../routes/scoreRoutes.ts')).default;
const { isMatchCompletedLocked } = await import('../../src/utils/matchCompletionLock.ts');
const { buildOverlayPreviewMockData } = await import('../../src/utils/overlayPreviewMockData.ts');
const { normalizeOverlayConfig } = await import('../../src/utils/overlayConfig.ts');
const { buildScoreboardViewModel } = await import('../../src/components/obs/scoreboardViewModel.ts');
const { resolveObsTheme } = await import('../../src/components/obs/obsTheme.ts');
const TEST_SPORT_OPTIONS = ['Cricket', 'Kabaddi', 'Football', 'Volleyball', 'Other'] as const;

let server: http.Server;
let baseUrl = '';
let adminToken = '';

async function apiJson(method: string, route: string, token: string, body?: unknown) {
  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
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

describe('Completed Match Lock, OPEN MATCH AGAIN, Mock Preview Data & Cricket Designs', () => {
  before(async () => {
    await connectDatabase();

    const admin = await User.create({
      name: 'Match Admin',
      email: 'admin-lock@test.local',
      passwordHash: 'not_used',
      role: 'SUPER_ADMIN',
      isActive: true,
    });
    adminToken = signAuthToken(admin, 'admin');

    const app = express();
    app.use(express.json());
    app.use('/api/live', scoreRoutes);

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
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('detects completed match lock across ENDED streams, declared results, completed statuses, Cricket, Kabaddi, and Volleyball', () => {
    assert.equal(isMatchCompletedLocked({ status: 'ENDED', gameName: 'Football' }, null).locked, true);
    assert.equal(
      isMatchCompletedLocked(
        { status: 'LIVE', gameName: 'Other' },
        { sportType: 'Other', resultStatus: 'DECLARED' }
      ).locked,
      true
    );
    assert.equal(
      isMatchCompletedLocked(
        { status: 'LIVE', gameName: 'Football' },
        { sportType: 'Football', matchStatus: 'COMPLETED' }
      ).locked,
      true
    );
    assert.equal(
      isMatchCompletedLocked(
        { status: 'LIVE', gameName: 'Cricket' },
        { sportType: 'Cricket', sportSpecificDetails: { matchPhase: 'COMPLETED', innings2Locked: true } }
      ).locked,
      true
    );
    assert.equal(
      isMatchCompletedLocked(
        { status: 'LIVE', gameName: 'Kabaddi' },
        { sportType: 'Kabaddi', sportSpecificDetails: { matchCompleted: true } }
      ).locked,
      true
    );
    assert.equal(
      isMatchCompletedLocked(
        { status: 'LIVE', gameName: 'Volleyball' },
        { sportType: 'Volleyball', sportSpecificDetails: { matchCompleted: true } }
      ).locked,
      true
    );
    assert.equal(
      isMatchCompletedLocked(
        { status: 'LIVE', gameName: 'Football' },
        { sportType: 'Football', matchStatus: 'LIVE', resultStatus: 'NOT_DECLARED' }
      ).locked,
      false
    );
  });

  it('blocks completed match score updates (even with allowLockedOverride) until OPEN MATCH AGAIN is called, preserving scores', async () => {
    const mongoose = await import('mongoose');
    const fixture = await Fixture.create({
      tournamentId: new mongoose.Types.ObjectId(),
      roundNumber: 1,
      roundName: 'Final',
      matchNumber: 1,
      teamAName: 'Falcons',
      teamBName: 'Hawks',
      status: 'COMPLETED',
      resultConfirmed: true,
      winnerTeamName: 'Falcons',
      resultSummary: 'Falcons won 3-1',
    });

    const stream = await LiveStream.create({
      matchTitle: 'Completed Football Final',
      teamAName: 'Falcons',
      teamBName: 'Hawks',
      gameName: 'Football',
      status: 'ENDED',
      fixtureId: fixture._id,
      activeStreamingProvider: 'youtube',
    });

    await LiveScore.create({
      liveStreamId: stream._id,
      sportType: 'Football',
      teamAScore: 3,
      teamBScore: 1,
      matchStatus: 'Full Time',
      resultStatus: 'DECLARED',
      resultType: 'TEAM_A_WON',
      winnerTeamName: 'Falcons',
      resultDescription: 'Falcons won 3-1',
    });

    const id = stream._id.toString();

    // Update must return 409 even if allowLockedOverride: true is sent
    const blockedRes = await apiJson('PUT', `/api/live/${id}/score`, adminToken, {
      teamAScore: 4,
      teamBScore: 1,
      allowLockedOverride: true,
    });
    assert.equal(blockedRes.status, 409);
    assert.equal(blockedRes.json.locked, true);
    assert.equal(blockedRes.json.matchCompletedLocked, true);

    const blockedEventRes = await apiJson('POST', `/api/live/${id}/score/event`, adminToken, {
      sportType: 'Football',
      action: { type: 'GOAL', team: 'A', delta: 1 },
    });
    assert.equal(blockedEventRes.status, 409);
    assert.equal(blockedEventRes.json.locked, true);
    assert.equal(blockedEventRes.json.matchCompletedLocked, true);

    const blockedUndoRes = await apiJson('POST', `/api/live/${id}/score/undo`, adminToken, {});
    assert.equal(blockedUndoRes.status, 409);
    assert.equal(blockedUndoRes.json.locked, true);
    assert.equal(blockedUndoRes.json.matchCompletedLocked, true);

    const blockedResetRes = await apiJson('POST', `/api/live/${id}/score/reset`, adminToken, {});
    assert.equal(blockedResetRes.status, 409);
    assert.equal(blockedResetRes.json.locked, true);
    assert.equal(blockedResetRes.json.matchCompletedLocked, true);

    // Clicking OPEN MATCH AGAIN unlocks scoring while preserving 3-1 score
    const reopenRes = await apiJson('POST', `/api/live/${id}/score/reopen`, adminToken, {
      reason: 'Correction needed for final goal',
    });
    assert.equal(reopenRes.status, 200);
    assert.equal(reopenRes.json.stream.status, 'LIVE');
    assert.equal(reopenRes.json.score.teamAScore, 3);
    assert.equal(reopenRes.json.score.teamBScore, 1);
    assert.equal(reopenRes.json.score.resultStatus, 'NOT_DECLARED');

    const updatedFixture = await Fixture.findById(fixture._id);
    assert.equal(updatedFixture?.status, 'LIVE');
    assert.equal(updatedFixture?.resultConfirmed, false);

    // Score update now succeeds cleanly
    const editRes = await apiJson('PUT', `/api/live/${id}/score`, adminToken, {
      teamAScore: 4,
      teamBScore: 1,
      matchStatus: 'Live',
    });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.json.score.teamAScore, 4);
    assert.equal(editRes.json.score.teamBScore, 1);
  });

  it('provides isolated static mock preview bundles for all 5 sports and populates cricketStripDetail for Image 2 styles', () => {
    for (const sport of TEST_SPORT_OPTIONS) {
      const bundle = buildOverlayPreviewMockData(sport);
      assert.equal(bundle.stream.gameName, sport);
      assert.equal(bundle.score.sportType, sport);
      assert.ok(bundle.stream.teamAName.length > 0);
      assert.ok(bundle.stream.teamBName.length > 0);
    }

    const cricketBundle = buildOverlayPreviewMockData('Cricket');
    const cfg = normalizeOverlayConfig({ style: 'cricket_broadcaster_wing' });
    const vm = buildScoreboardViewModel(
      cricketBundle.stream,
      cricketBundle.score,
      cfg,
      resolveObsTheme(cfg),
      Date.now()
    );
    assert.ok(vm.cricketStripDetail);
    assert.equal(vm.cricketStripDetail?.battingScoreDash, '0-0');
    assert.equal(vm.cricketStripDetail?.battingOvers, '0.4');
    assert.equal(vm.cricketStripDetail?.tossLabel, 'TOSS: ENGLAND');
    assert.equal(vm.cricketStripDetail?.strikerName, 'JAISWAL');
    assert.equal(vm.cricketStripDetail?.nonStrikerName, 'RAHUL');
    assert.equal(vm.cricketStripDetail?.bowlerName, 'WOAKES');
    assert.equal(vm.cricketStripDetail?.venueText, 'HEADINGLEY, LEEDS');

    const fullCfg = normalizeOverlayConfig({
      fullScoreboardStyle: 'cricket_sony_matchday_deck',
    });
    assert.equal(fullCfg.fullScoreboardStyle, 'cricket_sony_matchday_deck');
  });
});

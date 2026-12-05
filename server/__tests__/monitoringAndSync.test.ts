import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import { io as ioClient, type Socket as ClientSocket } from 'socket.io-client';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-mon-sync-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_monitoring_and_sync_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_monitoring_and_sync_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const {
  closeSocketServer,
  emitCommunityEvent,
  initSocketServer,
} = await import('../../backend/realtime/socket.ts');
const {
  initServerTelemetry,
  recordApiMetric,
  stopServerTelemetry,
} = await import('../services/serverTelemetry.ts');
const { User } = await import('../models/User.ts');
const { LiveStream } = await import('../models/LiveStream.ts');
const { LiveScore } = await import('../models/LiveScore.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const scoreRoutes = (await import('../routes/scoreRoutes.ts')).default;
const platformOpsRoutes = (await import('../routes/platformOpsRoutes.ts')).default;
const { createInitialCricketDetails } = await import('../../src/utils/cricketScoring.ts');
const { pickFresherScore } = await import('../../src/utils/viewerCache.ts');

let server: http.Server;
let baseUrl = '';
let adminToken = '';
let spectatorToken = '';
let matchId = '';

function connectClient(token?: string): Promise<ClientSocket> {
  return new Promise((resolve, reject) => {
    const sock = ioClient(baseUrl, {
      path: '/socket.io',
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
      ...(token ? { auth: { token } } : {}),
    });
    const timer = setTimeout(() => {
      sock.disconnect();
      reject(new Error('Socket connect timed out'));
    }, 5000);
    sock.on('connect', () => {
      clearTimeout(timer);
      resolve(sock);
    });
    sock.on('connect_error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

describe('Monotonic Score Versioning, Room Scoping & Admin Monitoring Telemetry', () => {
  before(async () => {
    await connectDatabase();
    initServerTelemetry();

    const admin: any = await User.create({
      name: 'Telemetry Admin',
      email: 'telemetry-admin@test.local',
      passwordHash: 'not_used',
      role: 'SUPER_ADMIN',
      isActive: true,
    });
    adminToken = signAuthToken(admin, 'admin');

    const spectator: any = await User.create({
      name: 'Telemetry Spectator',
      email: 'telemetry-spectator@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    spectatorToken = signAuthToken(spectator, 'customer');

    const match: any = await LiveStream.create({
      matchTitle: 'Versioning Test Match',
      gameName: 'Cricket',
      teamAName: 'Team Alpha',
      teamBName: 'Team Beta',
      status: 'LIVE',
      streamingProvider: 'youtube',
      youtubeVideoId: 'dQw4w9WgXcQ',
      broadcastPublished: true,
      createdBy: admin._id,
    });
    matchId = String(match._id);

    await LiveScore.create({
      liveStreamId: matchId,
      sportType: 'Cricket',
      teamAScore: 0,
      teamBScore: 0,
      version: 1,
      matchStatus: 'LIVE',
      sportSpecificDetails: createInitialCricketDetails() as any,
    });

    const app = express();
    app.use(express.json());
    app.use('/api', (req, res, next) => {
      const startNs = process.hrtime.bigint();
      res.on('finish', () => {
        const ms = Number(process.hrtime.bigint() - startNs) / 1_000_000;
        recordApiMetric(ms, res.statusCode);
      });
      next();
    });
    app.use('/api/live', scoreRoutes);
    app.use('/api', platformOpsRoutes);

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
    stopServerTelemetry();
    await closeSocketServer();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('increments monotonic LiveScore version on updates and blocks older version overwrites', async () => {
    const res1 = await fetch(`${baseUrl}/api/live/${matchId}/score/event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        clientEventId: 'ver_evt_1',
        sportType: 'Cricket',
        action: { type: 'RUNS', runs: 4 },
      }),
    });
    assert.equal(res1.status, 201);
    const body1: any = await res1.json();
    assert.ok(body1.score.version >= 2);

    const res2 = await fetch(`${baseUrl}/api/live/${matchId}/score/event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        clientEventId: 'ver_evt_2',
        sportType: 'Cricket',
        action: { type: 'RUNS', runs: 6 },
      }),
    });
    assert.equal(res2.status, 201);
    const body2: any = await res2.json();
    assert.ok(body2.score.version > body1.score.version);
    assert.equal(body2.score.teamAScore, 10);

    // Even if an older score happens to have a slightly skewed newer timestamp, lower version is ignored
    const skewedOlder = {
      ...body1.score,
      lastUpdatedAt: new Date(Date.now() + 60_000).toISOString(),
    };
    const picked = pickFresherScore(body2.score, skewedOlder);
    assert.equal(picked?.version, body2.score.version);
    assert.equal(picked?.teamAScore, 10);
  });

  it('scopes dm:presence and community events away from match-only spectator sockets', async () => {
    const matchOnlySock = await connectClient();
    const presenceSock = await connectClient();
    const onlineUserSock = await connectClient();
    try {
      matchOnlySock.emit('match:join', matchId);
      presenceSock.emit('dm:presence:join');
      await delay(60);

      let matchGotPresence = false;
      let matchGotLike = false;
      let presenceCount = 0;

      matchOnlySock.on('dm:presence', () => {
        matchGotPresence = true;
      });
      matchOnlySock.on('community:post:like', () => {
        matchGotLike = true;
      });
      presenceSock.on('dm:presence', () => {
        presenceCount += 1;
      });

      onlineUserSock.emit('user:join', { token: spectatorToken });
      await delay(80);
      onlineUserSock.disconnect();
      emitCommunityEvent('community:post:like', { postId: 'p1', likesCount: 3 });
      await delay(100);

      assert.equal(matchGotPresence, false, 'Match-only spectator must not receive dm:presence');
      assert.equal(matchGotLike, false, 'Match-only spectator must not receive community:post:like');
      assert.ok(presenceCount >= 1, 'dm:presence subscriber should receive presence updates');
    } finally {
      matchOnlySock.disconnect();
      presenceSock.disconnect();
      onlineUserSock.disconnect();
    }
  });

  it('protects GET /api/admin/monitoring and returns runtime metrics to SUPER_ADMIN', async () => {
    const unauth = await fetch(`${baseUrl}/api/admin/monitoring`);
    assert.equal(unauth.status, 401);

    const cust = await fetch(`${baseUrl}/api/admin/monitoring`, {
      headers: { Authorization: `Bearer ${spectatorToken}` },
    });
    assert.equal(cust.status, 403);

    const adm = await fetch(`${baseUrl}/api/admin/monitoring`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adm.status, 200);
    const data: any = await adm.json();
    assert.ok(data.memory.rssMb > 0);
    assert.ok(typeof data.eventLoopDelayMs.p95 === 'number');
    assert.ok(data.api.totalRequests >= 1);
    assert.ok(typeof data.realtime.connectedSockets === 'number');
    assert.equal(data.database.engine, 'sqlite');
  });
});

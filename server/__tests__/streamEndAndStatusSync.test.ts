import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import { io as ioClient, type Socket as ClientSocket } from 'socket.io-client';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-stream-end-sync-'));
process.env.SQLITE_DB_PATH = path.join(tmpDir, 'test.db');
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_stream_end_sync_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_stream_end_sync_12345';
process.env.MAIDANLIVE_SERVER_URL = 'http://localhost:3000';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../../backend/realtime/socket.ts');
const { User } = await import('../models/User.ts');
const { LiveStream } = await import('../models/LiveStream.ts');
const { LiveScore } = await import('../models/LiveScore.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const liveStreamRoutes = (await import('../routes/liveStreamRoutes.ts')).default;
const { switchMatchBroadcastInObs } = await import('../services/obsControllerService.ts');
const { createInitialCricketDetails } = await import('../../src/utils/cricketScoring.ts');
const { resolveMatchStatus } = await import('../../src/utils/matchStatus.ts');

let server: http.Server;
let baseUrl = '';
let adminUser: any;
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

function connectClient(): Promise<ClientSocket> {
  return new Promise((resolve, reject) => {
    const sock = ioClient(baseUrl, {
      path: '/socket.io',
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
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

describe('Real-Time Stream End Synchronization & Status Resolution', () => {
  before(async () => {
    await connectDatabase();

    adminUser = await User.create({
      name: 'Stream End Admin',
      email: 'stream-end-admin@test.local',
      passwordHash: 'not_used',
      role: 'SUPER_ADMIN',
      isActive: true,
    });
    adminToken = signAuthToken(adminUser, 'admin');

    const app = express();
    app.use(express.json());
    app.use('/api/live', liveStreamRoutes);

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

  it('resolveMatchStatus prioritizes ENDED stream status over stale Live score.matchStatus', () => {
    assert.equal(
      resolveMatchStatus(
        { status: 'ENDED' } as any,
        { matchStatus: 'Live', resultStatus: 'NOT_DECLARED' } as any
      ),
      'COMPLETED'
    );
    assert.equal(
      resolveMatchStatus(
        { status: 'ENDED' } as any,
        { matchStatus: 'LIVE' } as any
      ),
      'COMPLETED'
    );
    assert.equal(
      resolveMatchStatus(
        { status: 'LIVE' } as any,
        { matchStatus: 'Live' } as any
      ),
      'LIVE'
    );
    assert.equal(
      resolveMatchStatus(
        { status: 'LIVE' } as any,
        { matchStatus: 'Abandoned' } as any
      ),
      'CANCELLED'
    );
  });

  it('PATCH /api/live/:id with status ENDED emits live:ended to feed & match rooms and unpublishes broadcast', async () => {
    const m: any = await LiveStream.create({
      matchTitle: 'Qualifier 1 - Patch End Test',
      gameName: 'Cricket',
      teamAName: 'Falcons',
      teamBName: 'Titans',
      status: 'LIVE',
      streamingProvider: 'youtube',
      youtubeVideoId: 'dQw4w9WgXcQ',
      broadcastPublished: true,
      broadcastPhase: 'BROADCAST_ACTIVE',
      createdBy: adminUser._id,
    });
    const matchId = String(m._id);

    await LiveScore.create({
      liveStreamId: matchId,
      sportType: 'Cricket',
      teamAScore: 42,
      teamBScore: 30,
      matchStatus: 'Live',
      sportSpecificDetails: createInitialCricketDetails() as any,
    });

    const clientMatch = await connectClient();
    const clientFeed = await connectClient();

    try {
      clientMatch.emit('match:join', matchId);
      clientFeed.emit('feed:join');
      await delay(80);

      const matchEndedEvents: any[] = [];
      const feedEndedEvents: any[] = [];
      clientMatch.on('live:ended', (p) => matchEndedEvents.push(p));
      clientFeed.on('live:ended', (p) => feedEndedEvents.push(p));

      const res = await apiJson('PATCH', `/api/live/${matchId}`, adminToken, {
        status: 'ENDED',
      });
      assert.equal(res.status, 200);
      assert.equal(res.json.stream?.status, 'ENDED');
      assert.equal(res.json.stream?.broadcastPublished, false);
      assert.equal(res.json.stream?.broadcastPhase, 'BROADCAST_ENDED');

      await delay(120);

      assert.equal(matchEndedEvents.length, 1, 'match room should receive live:ended');
      assert.equal(feedEndedEvents.length, 1, 'feed room should receive live:ended');
      assert.equal(feedEndedEvents[0].streamId, matchId);
      assert.equal(feedEndedEvents[0].status, 'ENDED');
      assert.equal(feedEndedEvents[0].broadcastPublished, false);

      const updatedScore: any = await LiveScore.findOne({ liveStreamId: matchId }).lean();
      assert.equal(updatedScore?.matchStatus, 'Completed');
    } finally {
      clientMatch.disconnect();
      clientFeed.disconnect();
    }
  });

  it('PATCH /api/live/:id/end emits live:ended to feed & match rooms and syncs LiveScore', async () => {
    const m: any = await LiveStream.create({
      matchTitle: 'Qualifier 2 - End Route Test',
      gameName: 'Cricket',
      teamAName: 'Panthers',
      teamBName: 'Hawks',
      status: 'LIVE',
      streamingProvider: 'youtube',
      youtubeVideoId: '9bZkp7q19f0',
      broadcastPublished: true,
      broadcastPhase: 'BROADCAST_ACTIVE',
      createdBy: adminUser._id,
    });
    const matchId = String(m._id);

    await LiveScore.create({
      liveStreamId: matchId,
      sportType: 'Cricket',
      teamAScore: 88,
      teamBScore: 76,
      matchStatus: 'Live',
      sportSpecificDetails: createInitialCricketDetails() as any,
    });

    const clientMatch = await connectClient();
    const clientFeed = await connectClient();

    try {
      clientMatch.emit('match:join', matchId);
      clientFeed.emit('feed:join');
      await delay(80);

      const matchEndedEvents: any[] = [];
      const feedEndedEvents: any[] = [];
      clientMatch.on('live:ended', (p) => matchEndedEvents.push(p));
      clientFeed.on('live:ended', (p) => feedEndedEvents.push(p));

      const res = await apiJson('PATCH', `/api/live/${matchId}/end`, adminToken, {});
      assert.equal(res.status, 200);
      assert.equal(res.json.stream?.status, 'ENDED');
      assert.equal(res.json.stream?.broadcastPublished, false);

      await delay(120);

      assert.equal(matchEndedEvents.length, 1);
      assert.equal(feedEndedEvents.length, 1);
      assert.equal(feedEndedEvents[0].streamId, matchId);
      assert.equal(feedEndedEvents[0].status, 'ENDED');

      const updatedScore: any = await LiveScore.findOne({ liveStreamId: matchId }).lean();
      assert.equal(updatedScore?.matchStatus, 'Completed');
    } finally {
      clientMatch.disconnect();
      clientFeed.disconnect();
    }
  });

  it('switchMatchBroadcastInObs ending a match emits live:ended to feed & match rooms', async () => {
    const m: any = await LiveStream.create({
      matchTitle: 'Studio Match Details End Test',
      gameName: 'Cricket',
      teamAName: 'Royals',
      teamBName: 'Kings',
      status: 'LIVE',
      streamingProvider: 'youtube',
      youtubeVideoId: 'dQw4w9WgXcQ',
      broadcastPublished: true,
      broadcastPhase: 'BROADCAST_ACTIVE',
      createdBy: adminUser._id,
    });
    const matchId = String(m._id);

    await LiveScore.create({
      liveStreamId: matchId,
      sportType: 'Cricket',
      teamAScore: 112,
      teamBScore: 109,
      matchStatus: 'Live',
      sportSpecificDetails: createInitialCricketDetails() as any,
    });

    const clientMatch = await connectClient();
    const clientFeed = await connectClient();

    try {
      clientMatch.emit('match:join', matchId);
      clientFeed.emit('feed:join');
      await delay(80);

      const matchEndedEvents: any[] = [];
      const feedEndedEvents: any[] = [];
      clientMatch.on('live:ended', (p) => matchEndedEvents.push(p));
      clientFeed.on('live:ended', (p) => feedEndedEvents.push(p));

      const result = await switchMatchBroadcastInObs(
        matchId,
        {
          matchDetails: {
            status: 'ENDED',
          },
        },
        adminUser
      );

      assert.equal(result.ok, true);
      assert.equal(result.matchDetailsUpdated, true);

      await delay(120);

      assert.equal(matchEndedEvents.length, 1);
      assert.equal(feedEndedEvents.length, 1);
      assert.equal(feedEndedEvents[0].streamId, matchId);
      assert.equal(feedEndedEvents[0].status, 'ENDED');
      assert.equal(feedEndedEvents[0].broadcastPublished, false);

      const updatedStream: any = await LiveStream.findById(matchId).lean();
      assert.equal(updatedStream?.status, 'ENDED');
      assert.equal(updatedStream?.broadcastPublished, false);
      assert.equal(updatedStream?.broadcastPhase, 'BROADCAST_ENDED');

      const updatedScore: any = await LiveScore.findOne({ liveStreamId: matchId }).lean();
      assert.equal(updatedScore?.matchStatus, 'Completed');
    } finally {
      clientMatch.disconnect();
      clientFeed.disconnect();
    }
  });
});

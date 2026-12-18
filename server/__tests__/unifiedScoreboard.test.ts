import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import { io as ioClient, type Socket as ClientSocket } from 'socket.io-client';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-unified-sb-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_unified_scoreboard_123456';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_unified_scoreboard_123';
process.env.MAIDANLIVE_SERVER_URL = 'http://localhost:3000';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer, closeSocketServer } = await import('../../backend/realtime/socket.ts');
const { User } = await import('../models/User.ts');
const { Team } = await import('../models/Team.ts');
const { LiveStream } = await import('../models/LiveStream.ts');
const { LiveScore } = await import('../models/LiveScore.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const scoreRoutes = (await import('../routes/scoreRoutes.ts')).default;
const liveStreamRoutes = (await import('../routes/liveStreamRoutes.ts')).default;
const { createInitialCricketDetails } = await import('../../src/utils/cricketScoring.ts');
const {
  DEFAULT_OVERLAY_CONFIG,
  isIncomingOverlayConfigNewer,
  mergeOverlayConfigPatch,
  normalizeOverlayConfig,
  pickFresherOverlayConfig,
  resolveEffectiveOverlayConfig,
  resolveScoreboardVisibilityDecision,
} = await import('../../src/utils/overlayConfig.ts');
const { resolveObsTheme } = await import('../../src/components/obs/obsTheme.ts');

let server: http.Server;
let baseUrl = '';
let adminToken = '';
let matchId = '';

async function apiJson(
  method: string,
  route: string,
  token: string,
  body?: unknown
) {
  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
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

function connectSocketClient(query: Record<string, string> = {}): Promise<ClientSocket> {
  return new Promise((resolve, reject) => {
    const sock = ioClient(baseUrl, {
      path: '/socket.io',
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
      query,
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

function waitForSocketEvent<T = any>(
  sock: ClientSocket,
  eventName: string,
  predicate: (payload: T) => boolean = () => true,
  timeoutMs = 2500
): Promise<{ payload: T; receivedAtMs: number }> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      sock.off(eventName, handler);
      reject(new Error(`Timed out waiting for socket event "${eventName}"`));
    }, timeoutMs);
    const handler = (payload: T) => {
      if (!predicate(payload)) return;
      clearTimeout(timer);
      sock.off(eventName, handler);
      resolve({ payload, receivedAtMs: Date.now() });
    };
    sock.on(eventName, handler);
  });
}

describe('Unified Real-Time Scoreboard System (Admin + OBS + YouTube + MaidanLive Player)', () => {
  before(async () => {
    await connectDatabase();

    const admin: any = await User.create({
      name: 'Unified Scoreboard Admin',
      email: 'unified-sb-admin@test.local',
      passwordHash: 'not_used',
      role: 'SUPER_ADMIN',
      isActive: true,
    });
    adminToken = signAuthToken(admin, 'admin');

    const tA: any = await Team.create({
      name: 'Chandena',
      shortName: 'CHN',
      sportType: 'Cricket',
    });
    const tB: any = await Team.create({
      name: 'Talheri',
      shortName: 'TLH',
      sportType: 'Cricket',
    });

    const stream: any = await LiveStream.create({
      matchTitle: 'Semi Final - Chandena vs Talheri',
      gameName: 'Cricket',
      teamAId: String(tA._id),
      teamBId: String(tB._id),
      teamAName: 'Chandena',
      teamBName: 'Talheri',
      status: 'LIVE',
      streamingProvider: 'youtube',
      youtubeVideoId: 'dQw4w9WgXcQ',
      broadcastPublished: true,
      showScoreboardOnYoutube: true,
      createdBy: admin._id,
    });
    matchId = String(stream._id);

    await LiveScore.create({
      liveStreamId: matchId,
      sportType: 'Cricket',
      teamAScore: 0,
      teamBScore: 0,
      matchStatus: 'LIVE',
      sportSpecificDetails: createInitialCricketDetails() as any,
    });

    const app = express();
    app.use(express.json());
    app.use('/api/live', scoreRoutes);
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
    await closeSocketServer();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('Scenario 1: Single Source of Truth — identical style/theme/margins/borders/typography across Admin, OBS, Landscape & Portrait Player', () => {
    const adminConfigured = normalizeOverlayConfig({
      style: 'esports_angular',
      theme: 'stadium_blue',
      position: 'bottom-center',
      backgroundColor: '#101828',
      backgroundOpacity: 0.85,
      borderColor: '#F59E0B',
      borderWidth: 3,
      borderRadius: 18,
      textColor: '#FEF3C7',
      marginX: 28,
      marginY: 24,
      paddingX: 10,
      paddingY: 6,
      fontFamily: 'mono',
      fontWeight: 'black',
    });

    const obsLandscape = resolveEffectiveOverlayConfig(adminConfigured, {
      orientation: 'landscape',
      destination: 'obs',
    });
    const playerLandscape = resolveEffectiveOverlayConfig(adminConfigured, {
      orientation: 'landscape',
      destination: 'viewer',
    });
    const playerPortrait = resolveEffectiveOverlayConfig(adminConfigured, {
      orientation: 'portrait',
      destination: 'viewer',
    });

    for (const target of [obsLandscape, playerLandscape, playerPortrait]) {
      assert.equal(target.style, 'esports_angular');
      assert.equal(target.theme, 'stadium_blue');
      assert.equal(target.backgroundColor, '#101828');
      assert.equal(target.backgroundOpacity, 0.85);
      assert.equal(target.borderColor, '#F59E0B');
      assert.equal(target.borderWidth, 3);
      assert.equal(target.borderRadius, 18);
      assert.equal(target.textColor, '#FEF3C7');
      assert.equal(target.marginX, 28);
      assert.equal(target.marginY, 24);
      assert.equal(target.fontFamily, 'mono');
      assert.equal(target.fontWeight, 'black');

      const themeTokens = resolveObsTheme(target);
      assert.equal(themeTokens.primaryText, '#FEF3C7');
      assert.ok(themeTokens.barBg.includes('rgba(16, 24, 40, 0.85)'));
      assert.ok(themeTokens.barBorder.includes('245, 158, 11'));
    }

    // Architectural check: LiveBroadcastView.tsx uses HotstarBroadcastOverlay directly and never uses legacy BroadcastScoreboardOverlay
    const liveBroadcastSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/broadcast/LiveBroadcastView.tsx'),
      'utf8'
    );
    assert.ok(
      liveBroadcastSrc.includes('<HotstarBroadcastOverlay'),
      'LiveBroadcastView must render unified HotstarBroadcastOverlay'
    );
    assert.ok(
      !liveBroadcastSrc.includes('BroadcastScoreboardOverlay'),
      'Legacy BroadcastScoreboardOverlay must not exist in LiveBroadcastView'
    );
    assert.ok(
      liveBroadcastSrc.includes('resolveEffectiveOverlayConfig'),
      'LiveBroadcastView must use resolveEffectiveOverlayConfig'
    );
    assert.ok(
      liveBroadcastSrc.includes('resolveScoreboardVisibilityDecision'),
      'LiveBroadcastView must use resolveScoreboardVisibilityDecision'
    );
  });

  it('Scenario 2 & 3: Real-time Score & Style/Design Socket.IO propagation to OBS + Player in < 1000ms', async () => {
    const obsSocket = await connectSocketClient({ obsViewer: '1' });
    const playerSocket = await connectSocketClient();

    try {
      obsSocket.emit('match:join', matchId);
      playerSocket.emit('match:join', matchId);
      await new Promise((r) => setTimeout(r, 60));

      // Scenario 2: Real score update latency check (<1s)
      const obsScorePromise = waitForSocketEvent(obsSocket, 'score:updated');
      const playerScorePromise = waitForSocketEvent(playerSocket, 'score:updated');
      const scoreStartMs = Date.now();
      const scoreRes = await apiJson('PUT', `/api/live/${matchId}/score`, adminToken, {
        teamAScore: 60,
        teamBScore: 57,
        action: '6 runs · Unified Test',
        sportSpecificDetails: {
          teamARuns: 60,
          teamAWickets: 0,
          teamABalls: 19,
          teamBRuns: 57,
          teamBWickets: 0,
          teamBBalls: 18,
          innings: 2,
          battingTeam: 'A',
          target: 61,
        },
      });
      assert.equal(scoreRes.status, 200);

      const [obsScoreEv, playerScoreEv] = await Promise.all([obsScorePromise, playerScorePromise]);
      const obsScoreLatencyMs = obsScoreEv.receivedAtMs - scoreStartMs;
      const playerScoreLatencyMs = playerScoreEv.receivedAtMs - scoreStartMs;

      assert.equal(obsScoreEv.payload.score.teamAScore, 60);
      assert.equal(playerScoreEv.payload.score.teamAScore, 60);
      assert.ok(obsScoreLatencyMs < 1000, `OBS score latency ${obsScoreLatencyMs}ms exceeded 1s`);
      assert.ok(
        playerScoreLatencyMs < 1000,
        `Player score latency ${playerScoreLatencyMs}ms exceeded 1s`
      );
      console.log(
        `[Unified Scoreboard Latency] score:updated -> OBS=${obsScoreLatencyMs}ms, Player=${playerScoreLatencyMs}ms`
      );

      // Scenario 3: Real-time style/colors/borders/margins/typography sync (<1s)
      const obsCfgPromise = waitForSocketEvent(
        obsSocket,
        'overlay:config_updated',
        (p) => p?.overlayConfig?.style === 'esports_angular'
      );
      const playerCfgPromise = waitForSocketEvent(
        playerSocket,
        'overlay:config_updated',
        (p) => p?.overlayConfig?.style === 'esports_angular'
      );
      const cfgStartMs = Date.now();
      const patchRes = await apiJson('PATCH', `/api/live/${matchId}/overlay`, adminToken, {
        overlayConfig: {
          style: 'esports_angular',
          theme: 'stadium_blue',
          backgroundColor: '#0F172A',
          backgroundOpacity: 0.88,
          borderColor: '#F59E0B',
          borderWidth: 2,
          borderRadius: 16,
          textColor: '#F8FAFC',
          marginX: 24,
          marginY: 22,
          fontFamily: 'mono',
          fontWeight: 'black',
        },
      });
      assert.equal(patchRes.status, 200);
      assert.ok(Number(patchRes.json?.version) >= 2);

      const [obsCfgEv, playerCfgEv] = await Promise.all([obsCfgPromise, playerCfgPromise]);
      const obsCfgLatencyMs = obsCfgEv.receivedAtMs - cfgStartMs;
      const playerCfgLatencyMs = playerCfgEv.receivedAtMs - cfgStartMs;

      assert.equal(obsCfgEv.payload.overlayConfig.style, 'esports_angular');
      assert.equal(playerCfgEv.payload.overlayConfig.style, 'esports_angular');
      assert.equal(obsCfgEv.payload.overlayConfig.borderRadius, 16);
      assert.equal(playerCfgEv.payload.overlayConfig.fontFamily, 'mono');
      assert.ok(obsCfgLatencyMs < 1000, `OBS config latency ${obsCfgLatencyMs}ms exceeded 1s`);
      assert.ok(
        playerCfgLatencyMs < 1000,
        `Player config latency ${playerCfgLatencyMs}ms exceeded 1s`
      );
      console.log(
        `[Unified Scoreboard Latency] overlay:config_updated -> OBS=${obsCfgLatencyMs}ms, Player=${playerCfgLatencyMs}ms`
      );
    } finally {
      obsSocket.disconnect();
      playerSocket.disconnect();
    }
  });

  it('Scenario 4 & 5: Independent Geometry Boxes + Portrait vs Landscape Overrides without cross-clobbering', async () => {
    const res1 = await apiJson('PATCH', `/api/live/${matchId}/overlay`, adminToken, {
      overlayConfig: {
        obsBox: { enabled: true, xPct: 5, yPct: 88, widthPct: 90, heightPx: 0, scale: 1 },
        viewerLandscapeBox: {
          enabled: true,
          xPct: 8,
          yPct: 84,
          widthPct: 84,
          heightPx: 0,
          scale: 0.95,
        },
        viewerPortraitBox: {
          enabled: true,
          xPct: 0,
          yPct: 90,
          widthPct: 100,
          heightPx: 0,
          scale: 0.92,
        },
        portraitConfig: {
          style: 'ipl_neon_ribbon',
          position: 'top-center',
          scale: 'small',
          marginX: 8,
          marginY: 8,
          borderRadius: 10,
        },
        landscapeConfig: {
          style: 'esports_angular',
          position: 'bottom-center',
          scale: 'large',
          marginX: 32,
          marginY: 28,
          borderRadius: 20,
        },
      },
    });
    assert.equal(res1.status, 200);

    // Modify ONLY portraitConfig next and verify landscapeConfig remains untouched!
    const res2 = await apiJson('PATCH', `/api/live/${matchId}/overlay`, adminToken, {
      overlayConfig: {
        portraitConfig: {
          marginY: 14,
          borderColor: '#38BDF8',
        },
      },
    });
    assert.equal(res2.status, 200);
    const saved = normalizeOverlayConfig(res2.json.overlayConfig);

    const landscapeResolved = resolveEffectiveOverlayConfig(saved, {
      orientation: 'landscape',
      destination: 'viewer',
    });
    const portraitResolved = resolveEffectiveOverlayConfig(saved, {
      orientation: 'portrait',
      destination: 'viewer',
    });
    const obsResolved = resolveEffectiveOverlayConfig(saved, {
      orientation: 'landscape',
      destination: 'obs',
    });

    assert.equal(obsResolved.obsBox.xPct, 5);
    assert.equal(obsResolved.obsBox.widthPct, 90);
    assert.equal(landscapeResolved.style, 'esports_angular');
    assert.equal(landscapeResolved.position, 'bottom-center');
    assert.equal(landscapeResolved.marginX, 32);
    assert.equal(landscapeResolved.marginY, 28);
    assert.equal(landscapeResolved.obsBox.widthPct, 84);

    assert.equal(portraitResolved.style, 'ipl_neon_ribbon');
    assert.equal(portraitResolved.position, 'top-center');
    assert.equal(portraitResolved.marginX, 8);
    assert.equal(portraitResolved.marginY, 14);
    assert.equal(portraitResolved.borderColor, '#38BDF8');
    assert.equal(portraitResolved.obsBox.widthPct, 100);

    // Clearing portraitConfig restores inheritance cleanly while keeping landscapeConfig intact
    const res3 = await apiJson('PATCH', `/api/live/${matchId}/overlay`, adminToken, {
      overlayConfig: {
        portraitConfig: null,
      },
    });
    assert.equal(res3.status, 200);
    const cleared = normalizeOverlayConfig(res3.json.overlayConfig);
    assert.equal(cleared.landscapeConfig?.style, 'esports_angular');
    const inheritedPortrait = resolveEffectiveOverlayConfig(cleared, {
      orientation: 'portrait',
      destination: 'viewer',
    });
    assert.equal(inheritedPortrait.style, 'esports_angular');
    assert.equal(inheritedPortrait.position, 'bottom-center');
  });

  it('Scenario 6, 7 & 8: Visibility Matrix, Duplicate Prevention & Data Preservation across OBS / Player toggles', async () => {
    const playerSocket = await connectSocketClient();
    try {
      playerSocket.emit('match:join', matchId);
      await new Promise((r) => setTimeout(r, 50));

      // Scenario 6: OBS ON -> Player suppresses duplicate HTML scoreboard
      const obsOnDecision = resolveScoreboardVisibilityDecision({
        config: { visible: true, mode: 'full', viewerVisible: true },
        showScoreboardOnYoutube: true,
        orientation: 'landscape',
      });
      assert.equal(obsOnDecision.obsVisible, true);
      assert.equal(obsOnDecision.obsEmbeddingIntoBroadcast, true);
      assert.equal(obsOnDecision.viewerVisible, false);
      assert.equal(obsOnDecision.duplicateSuppressed, true);

      // Scenario 7: Turn OBS OFF via PATCH /api/live/:id -> Player renders HTML scoreboard & keeps score/styles intact
      const ytOffEventPromise = waitForSocketEvent(
        playerSocket,
        'overlay:config_updated',
        (p) => p?.showScoreboardOnYoutube === false
      );
      const putOffRes = await apiJson('PATCH', `/api/live/${matchId}`, adminToken, {
        showScoreboardOnYoutube: false,
      });
      assert.equal(putOffRes.status, 200);
      const ytOffEvent = await ytOffEventPromise;
      assert.equal(ytOffEvent.payload.showScoreboardOnYoutube, false);

      const obsOffDecision = resolveScoreboardVisibilityDecision({
        config: ytOffEvent.payload.overlayConfig,
        showScoreboardOnYoutube: false,
        orientation: 'portrait',
      });
      assert.equal(obsOffDecision.obsVisible, false);
      assert.equal(obsOffDecision.obsEmbeddingIntoBroadcast, false);
      assert.equal(obsOffDecision.viewerVisible, true);
      assert.equal(obsOffDecision.duplicateSuppressed, false);

      // Scenario 8: Disable MaidanLive Player too -> both hidden, score + design preserved; re-enable restores intact
      const hidePlayerRes = await apiJson('PATCH', `/api/live/${matchId}/overlay`, adminToken, {
        overlayConfig: { viewerVisible: false },
      });
      assert.equal(hidePlayerRes.status, 200);
      const bothOffLandscape = resolveScoreboardVisibilityDecision({
        config: hidePlayerRes.json.overlayConfig,
        showScoreboardOnYoutube: false,
        orientation: 'landscape',
      });
      const bothOffPortrait = resolveScoreboardVisibilityDecision({
        config: hidePlayerRes.json.overlayConfig,
        showScoreboardOnYoutube: false,
        orientation: 'portrait',
      });
      assert.equal(bothOffLandscape.obsVisible, false);
      assert.equal(bothOffLandscape.viewerVisible, false);
      assert.equal(bothOffPortrait.obsVisible, false);
      assert.equal(bothOffPortrait.viewerVisible, false);

      // Score and custom style are still intact in DB
      const scoreCheck = await apiJson('GET', `/api/live/${matchId}/score`, '');
      assert.equal(scoreCheck.status, 200);
      assert.equal(scoreCheck.json.score.teamAScore, 60);
      assert.equal(hidePlayerRes.json.overlayConfig.style, 'esports_angular');
      assert.equal(hidePlayerRes.json.overlayConfig.landscapeConfig?.marginX, 32);

      // Re-enable Player visibility -> restores immediately
      const restorePlayerRes = await apiJson('PATCH', `/api/live/${matchId}/overlay`, adminToken, {
        overlayConfig: { viewerVisible: true },
      });
      assert.equal(restorePlayerRes.status, 200);
      const restoredDecision = resolveScoreboardVisibilityDecision({
        config: restorePlayerRes.json.overlayConfig,
        showScoreboardOnYoutube: false,
        orientation: 'landscape',
      });
      assert.equal(restoredDecision.viewerVisible, true);
    } finally {
      playerSocket.disconnect();
    }
  });

  it('Scenario 9 & 10: Version Ordering / Stale Rejection & Reconnect State Recovery', async () => {
    const v1 = normalizeOverlayConfig({ ...DEFAULT_OVERLAY_CONFIG, version: 1 });
    const v5 = mergeOverlayConfigPatch(v1, { style: 'esports_angular', version: 5 }, { bumpVersion: true });
    assert.ok(v5.version >= 5);

    const staleV2 = normalizeOverlayConfig({
      ...DEFAULT_OVERLAY_CONFIG,
      style: 'broadcast_classic',
      version: 2,
      updatedAt: new Date(Date.now() - 60_000).toISOString(),
    });
    assert.equal(isIncomingOverlayConfigNewer(v5, staleV2), false);
    const picked = pickFresherOverlayConfig(v5, staleV2);
    assert.equal(picked.version, v5.version);
    assert.equal(picked.style, 'esports_angular');

    // Scenario 10: Reconnect recovery against real backend
    const clientSock = await connectSocketClient();
    clientSock.emit('match:join', matchId);
    await new Promise((r) => setTimeout(r, 40));
    // Simulate client disconnecting while Admin updates config to a new version
    clientSock.disconnect();

    const serverUpdate = await apiJson('PATCH', `/api/live/${matchId}/overlay`, adminToken, {
      overlayConfig: {
        style: 'cricket_gold_ticker',
        marginX: 40,
      },
    });
    assert.equal(serverUpdate.status, 200);
    const latestServerVersion = Number(serverUpdate.json.version);

    const reconnectedSock = await connectSocketClient();
    try {
      reconnectedSock.emit('match:join', matchId);
      const snapshotRes = await apiJson('GET', `/api/live/${matchId}/overlay`, '');
      assert.equal(snapshotRes.status, 200);
      assert.equal(snapshotRes.json.overlayConfig.style, 'cricket_gold_ticker');
      assert.equal(snapshotRes.json.overlayConfig.marginX, 40);
      assert.equal(snapshotRes.json.overlayConfig.version, latestServerVersion);

      const recovered = pickFresherOverlayConfig(v5, snapshotRes.json.overlayConfig);
      assert.equal(recovered.style, 'cricket_gold_ticker');
      assert.equal(recovered.version, latestServerVersion);
    } finally {
      reconnectedSock.disconnect();
    }
  });
});

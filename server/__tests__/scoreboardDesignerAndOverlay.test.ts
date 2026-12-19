import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import { io as ioClient, type Socket as ClientSocket } from 'socket.io-client';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-sb-designer-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_scoreboard_designer_123456';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_scoreboard_designer_123';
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
const scoreboardTemplateRoutes = (await import('../routes/scoreboardTemplateRoutes.ts')).default;
const { createInitialCricketDetails } = await import('../../src/utils/cricketScoring.ts');
const { createInitialKabaddiDetails } = await import('../../src/utils/kabaddiScoring.ts');
const {
  createStarterCanvasElements,
  createDefaultLowerThirdOverlay,
  resolveScoreboardBindingValue,
} = await import('../../src/utils/scoreboardDataResolver.ts');
const {
  sanitizeCssColor,
  sanitizeSafeMediaOrLinkUrl,
} = await import('../../src/utils/scoreboardCanvasNormalizer.ts');
const { DEFAULT_OVERLAY_CONFIG } = await import('../../src/utils/overlayConfig.ts');
const {
  evaluateLowerThirdActivation,
  triggerLowerThirdMatchEvent,
  stopLowerThirdScheduler,
} = await import('../services/lowerThirdOverlayService.ts');
const { LOWER_THIRD_CATEGORY_META, LOWER_THIRD_PRIORITY } = await import(
  '../../src/types/scoreboardDesigner.ts'
);

let server: http.Server;
let baseUrl = '';
let adminToken = '';
let viewerToken = '';
let cricketMatchId = '';
let kabaddiMatchId = '';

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

describe('Advanced Custom Scoreboard Designer & Dynamic Lower-Third Broadcast System', () => {
  before(async () => {
    await connectDatabase();

    const admin: any = await User.create({
      name: 'Broadcast Studio Admin',
      email: 'sb-designer-admin@test.local',
      passwordHash: 'not_used',
      role: 'SUPER_ADMIN',
      isActive: true,
    });
    adminToken = signAuthToken(admin, 'admin');

    const viewer: any = await User.create({
      name: 'Regular Viewer',
      email: 'sb-designer-viewer@test.local',
      passwordHash: 'not_used',
      role: 'CUSTOMER',
      isActive: true,
    });
    viewerToken = signAuthToken(viewer, 'customer');

    const tA: any = await Team.create({
      name: 'Mumbai Mavericks',
      shortName: 'MUM',
      sportType: 'Cricket',
    });
    const tB: any = await Team.create({
      name: 'Delhi Titans',
      shortName: 'DEL',
      sportType: 'Cricket',
    });

    const cricketStream: any = await LiveStream.create({
      matchTitle: 'Championship Final',
      tournamentName: 'Maidan Premier Cup',
      matchNumber: 'Final',
      venue: 'Main Stadium',
      gameName: 'Cricket',
      teamAId: String(tA._id),
      teamBId: String(tB._id),
      teamAName: 'Mumbai Mavericks',
      teamBName: 'Delhi Titans',
      status: 'LIVE',
      streamingProvider: 'youtube',
      youtubeVideoId: 'dQw4w9WgXcQ',
      broadcastPublished: true,
      showScoreboardOnYoutube: true,
      createdBy: admin._id,
    });
    cricketMatchId = String(cricketStream._id);

    await LiveScore.create({
      liveStreamId: cricketMatchId,
      sportType: 'Cricket',
      teamAScore: 42,
      teamBScore: 0,
      matchStatus: 'LIVE',
      sportSpecificDetails: {
        ...createInitialCricketDetails(),
        teamARuns: 42,
        teamAWickets: 1,
        teamABalls: 0,
        innings: 1,
        battingTeam: 'A',
      } as any,
    });

    const kabaddiStream: any = await LiveStream.create({
      matchTitle: 'Kabaddi Semi Final',
      tournamentName: 'Pro Kabaddi Arena',
      gameName: 'Kabaddi',
      teamAId: String(tA._id),
      teamBId: String(tB._id),
      teamAName: 'Patna Pirates',
      teamBName: 'Jaipur Panthers',
      status: 'LIVE',
      streamingProvider: 'youtube',
      youtubeVideoId: 'dQw4w9WgXcQ',
      broadcastPublished: true,
      showScoreboardOnYoutube: true,
      createdBy: admin._id,
    });
    kabaddiMatchId = String(kabaddiStream._id);

    await LiveScore.create({
      liveStreamId: kabaddiMatchId,
      sportType: 'Kabaddi',
      teamAScore: 18,
      teamBScore: 15,
      matchStatus: 'LIVE',
      sportSpecificDetails: createInitialKabaddiDetails() as any,
    });

    const app = express();
    app.use(express.json());
    app.use('/api/obs/scoreboard-templates', scoreboardTemplateRoutes);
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
    stopLowerThirdScheduler();
    await closeSocketServer();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('Scenario 1: Sanitizer security & dynamic telemetry resolver safety', () => {
    assert.equal(sanitizeCssColor('#1E293B', '#000000'), '#1E293B');
    assert.equal(sanitizeCssColor('expression(alert(1))', '#000000'), '#000000');
    assert.equal(sanitizeSafeMediaOrLinkUrl('https://maidanlive.com/banner.png'), 'https://maidanlive.com/banner.png');
    assert.equal(sanitizeSafeMediaOrLinkUrl('javascript:alert(1)'), '');

    const landscapeEls = createStarterCanvasElements('Cricket', 'landscape');
    const portraitEls = createStarterCanvasElements('Cricket', 'portrait');
    assert.ok(landscapeEls.length >= 4);
    assert.ok(portraitEls.length >= 4);

    const resolvedTeamAScore = resolveScoreboardBindingValue('teamA.score', {
      stream: {
        id: cricketMatchId,
        matchTitle: 'Championship Final',
        gameName: 'Cricket',
        teamAName: 'Mumbai Mavericks',
        teamBName: 'Delhi Titans',
        status: 'LIVE',
      } as any,
      score: {
        liveStreamId: cricketMatchId,
        sportType: 'Cricket',
        teamAScore: 42,
        teamBScore: 0,
        matchStatus: 'LIVE',
        sportSpecificDetails: {
          ...createInitialCricketDetails(),
          teamARuns: 42,
          teamAWickets: 1,
          teamABalls: 12,
        },
      } as any,
      config: DEFAULT_OVERLAY_CONFIG,
    });
    assert.equal(resolvedTeamAScore.text, '42/1');
  });

  it('Scenario 2: Scoreboard Template RBAC, Versioning (Draft -> Publish -> Revert), Duplicate, Export/Import & Live Switch', async () => {
    // RBAC check
    const unauth = await apiJson('GET', '/api/obs/scoreboard-templates', '');
    assert.equal(unauth.status, 401);

    const viewerForbidden = await apiJson('POST', '/api/obs/scoreboard-templates', viewerToken, {
      name: 'Unauthorized Template',
    });
    assert.equal(viewerForbidden.status, 403);

    const landscapeCanvas = {
      useCanvasLayout: true,
      canvasWidth: 1180,
      canvasHeight: 132,
      backgroundColor: '#090D1A',
      backgroundOpacity: 0.95,
      elements: createStarterCanvasElements('Cricket', 'landscape'),
    };
    const portraitCanvas = {
      useCanvasLayout: true,
      canvasWidth: 960,
      canvasHeight: 176,
      backgroundColor: '#090D1A',
      backgroundOpacity: 0.95,
      elements: createStarterCanvasElements('Cricket', 'portrait'),
    };

    const created = await apiJson('POST', '/api/obs/scoreboard-templates', adminToken, {
      name: 'JioHotstar Cricket Pro v1',
      sport: 'Cricket',
      scope: 'global',
      draftConfig: {
        style: 'custom_designer',
        customScoreboardDesign: {
          layoutVariant: 'classic_bar',
          canvasLayout: landscapeCanvas,
        },
        portraitConfig: {
          customScoreboardDesign: {
            canvasLayout: portraitCanvas,
          },
        },
      },
    });
    assert.equal(created.status, 201);
    const tplId = created.json.template.id;
    assert.equal(created.json.template.status, 'draft');
    assert.equal(created.json.template.version, 1);

    // Publish v1 -> v2
    const pub1 = await apiJson('POST', `/api/obs/scoreboard-templates/${tplId}/publish`, adminToken, {});
    assert.equal(pub1.status, 200);
    assert.equal(pub1.json.template.status, 'published');
    assert.equal(pub1.json.template.version, 2);

    // Update draft & publish v2 -> v3
    const patchDraft = await apiJson('PATCH', `/api/obs/scoreboard-templates/${tplId}`, adminToken, {
      name: 'JioHotstar Cricket Pro Gold',
      draftConfig: {
        style: 'custom_designer',
        customScoreboardDesign: {
          layoutVariant: 'split_wings',
          primaryColor: '#F59E0B',
          canvasLayout: {
            ...landscapeCanvas,
            backgroundColor: '#1E1B4B',
          },
        },
      },
    });
    assert.equal(patchDraft.status, 200);

    const pub2 = await apiJson('POST', `/api/obs/scoreboard-templates/${tplId}/publish`, adminToken, {});
    assert.equal(pub2.status, 200);
    assert.equal(pub2.json.template.version, 3);
    assert.equal(
      pub2.json.template.publishedConfig.customScoreboardDesign.canvasLayout.backgroundColor,
      '#1E1B4B'
    );

    // Revert to previous published config
    const reverted = await apiJson('POST', `/api/obs/scoreboard-templates/${tplId}/revert`, adminToken, {});
    assert.equal(reverted.status, 200);
    assert.equal(reverted.json.template.version, 4);
    assert.equal(
      reverted.json.template.publishedConfig.customScoreboardDesign.canvasLayout.backgroundColor,
      '#090D1A'
    );

    // Duplicate + Export + Import
    const dup = await apiJson('POST', `/api/obs/scoreboard-templates/${tplId}/duplicate`, adminToken, {});
    assert.equal(dup.status, 201);
    assert.ok(String(dup.json.template.name).includes('(Copy)'));

    const exported = await apiJson('GET', `/api/obs/scoreboard-templates/${tplId}/export`, adminToken);
    assert.equal(exported.status, 200);
    assert.ok(exported.json.template);

    const imported = await apiJson('POST', '/api/obs/scoreboard-templates/import', adminToken, {
      template: exported.json.template,
    });
    assert.equal(imported.status, 201);
    assert.ok(String(imported.json.template.name).includes('(Imported)'));

    // Connect OBS Socket client & verify live mid-match switch < 1000ms without score reset
    const obsSocket = await connectSocketClient({ role: 'obs' });
    obsSocket.emit('match:join', cricketMatchId);
    await new Promise((r) => setTimeout(r, 80));

    const socketPromise = waitForSocketEvent(obsSocket, 'overlay:config_updated', (p: any) =>
      p?.appliedTemplateId === tplId
    );
    const t0 = Date.now();
    const applied = await apiJson(
      'POST',
      `/api/obs/scoreboard-templates/${tplId}/apply/${cricketMatchId}`,
      adminToken,
      {}
    );
    assert.equal(applied.status, 200);
    assert.equal(applied.json.overlayConfig.style, 'custom_designer');
    assert.equal(applied.json.overlayConfig.customScoreboardDesign.canvasLayout.useCanvasLayout, true);
    assert.equal(applied.json.overlayConfig.lowerThirdSystem.activeTemplateId, tplId);

    const ev = await socketPromise;
    assert.ok(ev.receivedAtMs - t0 < 1000, `Expected Socket sync <1000ms, got ${ev.receivedAtMs - t0}ms`);
    obsSocket.disconnect();

    // Verify score did NOT reset during live template switch
    const scoreCheck = await apiJson('GET', `/api/live/${cricketMatchId}/score`, '');
    assert.equal(scoreCheck.status, 200);
    assert.equal(scoreCheck.json.score.teamAScore, 42);
    assert.equal(scoreCheck.json.score.sportSpecificDetails.teamARuns, 42);
  });

  it('Scenario 3: 8-Category Lower-Third Priority Engine, Manual Deck Controls & Cricket/Kabaddi Match Triggers', async () => {
    const categories = LOWER_THIRD_CATEGORY_META.map((m) => m.id);
    assert.equal(categories.length, 8);
    assert.ok(LOWER_THIRD_PRIORITY.EMERGENCY_INFO > LOWER_THIRD_PRIORITY.MANUAL_ANNOUNCEMENT);
    assert.ok(LOWER_THIRD_PRIORITY.MANUAL_ANNOUNCEMENT > LOWER_THIRD_PRIORITY.MANUAL_AD);
    assert.ok(LOWER_THIRD_PRIORITY.MANUAL_AD > LOWER_THIRD_PRIORITY.SCHEDULED_OVERLAY);

    const allEight = categories.map((cat) => createDefaultLowerThirdOverlay(cat));
    const emergencyOv = allEight.find((o) => o.category === 'emergency_info')!;
    const promoOv = allEight.find((o) => o.category === 'promotional_offer')!;
    const overEndAdOv = allEight.find((o) => o.category === 'advertisement')!;

    // Save 8-category overlays + OVER_END auto rule
    const saveLib = await apiJson('PUT', `/api/live/${cricketMatchId}/overlay/lower-third/library`, adminToken, {
      savedOverlays: allEight,
      autoRules: [
        {
          id: 'rule_over_end',
          name: 'End of Over Sponsor Banner',
          enabled: true,
          overlayId: overEndAdOv.id,
          triggerType: 'match_event',
          matchEvent: 'OVER_END',
          intervalSeconds: 180,
          durationSeconds: 12,
          startAtIso: '',
          endAtIso: '',
          cooldownSeconds: 0,
        },
      ],
    });
    assert.equal(saveLib.status, 200);
    assert.equal(saveLib.json.lowerThirdSystem.savedOverlays.length, 8);

    // Activate EMERGENCY overlay (priority 100)
    const emergencyRes = await apiJson(
      'POST',
      `/api/live/${cricketMatchId}/overlay/lower-third/control`,
      adminToken,
      {
        command: 'SHOW_OVERLAY',
        overlay: emergencyOv,
        durationSeconds: 45,
      }
    );
    assert.equal(emergencyRes.status, 200);
    assert.equal(emergencyRes.json.lowerThirdSystem.activeOverlay.priority, 100);

    // Attempt to preempt with lower-priority Promotional Offer (priority 60) -> 409 Conflict
    const blockedRes = await apiJson(
      'POST',
      `/api/live/${cricketMatchId}/overlay/lower-third/control`,
      adminToken,
      {
        command: 'SHOW_OVERLAY',
        overlay: promoOv,
        durationSeconds: 20,
      }
    );
    assert.equal(blockedRes.status, 409);
    assert.equal(
      evaluateLowerThirdActivation(emergencyRes.json.lowerThirdSystem.activeOverlay, 60).allowed,
      false
    );

    // Stop current overlay & verify scoreboard visibility restored
    const stopRes = await apiJson(
      'POST',
      `/api/live/${cricketMatchId}/overlay/lower-third/control`,
      adminToken,
      { command: 'STOP_CURRENT_OVERLAY' }
    );
    assert.equal(stopRes.status, 200);
    assert.equal(stopRes.json.lowerThirdSystem.activeOverlay, null);
    assert.equal(stopRes.json.lowerThirdSystem.scoreboardVisible, true);

    // Manual HIDE_SCOREBOARD / SHOW_SCOREBOARD commands
    const hideSb = await apiJson(
      'POST',
      `/api/live/${cricketMatchId}/overlay/lower-third/control`,
      adminToken,
      { command: 'HIDE_SCOREBOARD' }
    );
    assert.equal(hideSb.status, 200);
    assert.equal(hideSb.json.lowerThirdSystem.scoreboardVisible, false);

    const showSb = await apiJson(
      'POST',
      `/api/live/${cricketMatchId}/overlay/lower-third/control`,
      adminToken,
      { command: 'SHOW_SCOREBOARD' }
    );
    assert.equal(showSb.status, 200);
    assert.equal(showSb.json.lowerThirdSystem.scoreboardVisible, true);

    // Connect OBS Socket and bowl 6 legal balls -> 6th ball triggers OVER_END rule automatically
    const obsSock = await connectSocketClient({ role: 'obs' });
    obsSock.emit('match:join', cricketMatchId);
    await new Promise((r) => setTimeout(r, 80));

    const overEndEventPromise = waitForSocketEvent(
      obsSock,
      'overlay:lower_third_updated',
      (p: any) => p?.lowerThirdSystem?.activeOverlay?.triggerSource === 'scheduled_event',
      3000
    );

    for (let i = 0; i < 6; i += 1) {
      const ballRes = await apiJson('POST', `/api/live/${cricketMatchId}/cricket/ball`, adminToken, {
        batRuns: 1,
      });
      assert.ok(ballRes.status === 200 || ballRes.status === 201);
    }

    const triggered = await overEndEventPromise;
    assert.equal(triggered.payload.lowerThirdSystem.activeOverlay.triggerSource, 'scheduled_event');
    assert.equal(triggered.payload.lowerThirdSystem.activeOverlay.overlay.id, overEndAdOv.id);
    obsSock.disconnect();

    // Kabaddi HALF_TIME auto-trigger verification
    const halfTimeBanner = createDefaultLowerThirdOverlay('tournament_promo');
    const kabLib = await apiJson('PUT', `/api/live/${kabaddiMatchId}/overlay/lower-third/library`, adminToken, {
      savedOverlays: [halfTimeBanner],
      autoRules: [
        {
          id: 'rule_kabaddi_ht',
          name: 'Kabaddi Half-Time Promo',
          enabled: true,
          overlayId: halfTimeBanner.id,
          triggerType: 'match_event',
          matchEvent: 'HALF_TIME',
          intervalSeconds: 180,
          durationSeconds: 15,
          startAtIso: '',
          endAtIso: '',
          cooldownSeconds: 0,
        },
      ],
    });
    assert.equal(kabLib.status, 200);

    const htActivated = await triggerLowerThirdMatchEvent(kabaddiMatchId, 'HALF_TIME');
    assert.equal(htActivated, true);

    const kabOverlayRes = await apiJson('GET', `/api/live/${kabaddiMatchId}/overlay-data`, '');
    assert.equal(kabOverlayRes.status, 200);
    assert.equal(
      kabOverlayRes.json.overlayConfig.lowerThirdSystem.activeOverlay.overlay.id,
      halfTimeBanner.id
    );
  });
});

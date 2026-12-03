import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-delete-overlay-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_delete_and_overlay_suite_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_delete_and_overlay_12345';
process.env.MAIDANLIVE_SERVER_URL = 'http://localhost:3000';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { User } = await import('../models/User.ts');
const { LiveStream } = await import('../models/LiveStream.ts');
const { LiveScore } = await import('../models/LiveScore.ts');
const { Fixture } = await import('../models/Fixture.ts');
const { BroadcastCamera } = await import('../models/BroadcastCamera.ts');
const { ObsControllerProfile } = await import('../models/ObsControllerProfile.ts');
const { ObsBridge } = await import('../models/ObsBridge.ts');
const { Sponsor } = await import('../models/Sponsor.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const liveStreamRoutes = (await import('../routes/liveStreamRoutes.ts')).default;
const platformOpsRoutes = (await import('../routes/platformOpsRoutes.ts')).default;
const { applyOverlayQueryParams, FULL_SCOREBOARD_STYLES, normalizeOverlayConfig } = await import(
  '../../src/utils/overlayConfig.ts'
);
const { resolveMatchTimeoutState, resolveTimeoutOverlayDecision } = await import(
  '../../src/utils/matchTimeout.ts'
);
const { extractYouTubeVideoId } = await import('../../src/utils/youtube.ts');

let server: http.Server;
let baseUrl = '';
let superAdminToken = '';
let adminToken = '';
let broadcasterToken = '';
let scorerToken = '';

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

describe('Match Deletion RBAC, Sponsor Ad Overlay & YouTube Header Link Parsing', () => {
  before(async () => {
    await connectDatabase();

    const superAdmin = await User.create({
      name: 'Super Admin',
      email: 'superadmin-del@test.local',
      passwordHash: 'not_used',
      role: 'SUPER_ADMIN',
      isActive: true,
    });
    superAdminToken = signAuthToken(superAdmin, 'admin');

    const admin = await User.create({
      name: 'Org Admin',
      email: 'admin-del@test.local',
      passwordHash: 'not_used',
      role: 'ADMIN',
      isActive: true,
    });
    adminToken = signAuthToken(admin, 'admin');

    const broadcaster = await User.create({
      name: 'Broadcaster',
      email: 'broadcaster-del@test.local',
      passwordHash: 'not_used',
      role: 'BROADCASTER',
      isActive: true,
    });
    broadcasterToken = signAuthToken(broadcaster, 'admin');

    const scorer = await User.create({
      name: 'Scorer',
      email: 'scorer-del@test.local',
      passwordHash: 'not_used',
      role: 'SCORER',
      isActive: true,
    });
    scorerToken = signAuthToken(scorer, 'admin');

    const app = express();
    app.use(express.json());
    app.use('/api/live', liveStreamRoutes);
    app.use('/api', platformOpsRoutes);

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

  it('allows SUPER_ADMIN and ADMIN to delete prepared drafts, live, and ended matches with full cascade cleanup', async () => {
    const mongoose = await import('mongoose');
    const orgUser = await User.findOne({ email: 'superadmin-del@test.local' });
    const fixture = await Fixture.create({
      tournamentId: new mongoose.Types.ObjectId(),
      roundNumber: 1,
      roundName: 'QF',
      matchNumber: 1,
      teamAName: 'Lions',
      teamBName: 'Tigers',
      status: 'LIVE',
      createdBy: orgUser!._id,
    });

    const draftStream = await LiveStream.create({
      matchTitle: 'Prepared Draft Match',
      teamAName: 'Falcons',
      teamBName: 'Titans',
      gameName: 'Cricket',
      status: 'UPCOMING',
      broadcastPhase: 'MATCH_PREPARED',
      broadcastPublished: false,
      activeStreamingProvider: 'youtube',
    });

    const liveStream = await LiveStream.create({
      matchTitle: 'Live Match To Delete',
      teamAName: 'Lions',
      teamBName: 'Tigers',
      gameName: 'Kabaddi',
      status: 'LIVE',
      broadcastPhase: 'BROADCAST_ACTIVE',
      broadcastPublished: true,
      fixtureId: fixture._id,
      activeStreamingProvider: 'youtube',
    });

    const endedStream = await LiveStream.create({
      matchTitle: 'Completed Match To Delete',
      teamAName: 'Knights',
      teamBName: 'Royals',
      gameName: 'Football',
      status: 'ENDED',
      broadcastPhase: 'BROADCAST_ENDED',
      broadcastPublished: true,
      activeStreamingProvider: 'youtube',
    });

    fixture.liveStreamId = liveStream._id as any;
    await fixture.save();

    await LiveScore.create({
      liveStreamId: liveStream._id,
      sportType: 'Kabaddi',
      teamAScore: 24,
      teamBScore: 18,
    });
    await BroadcastCamera.create({
      matchId: liveStream._id,
      cameraId: 'cam-del-1',
      name: 'Main Cam',
      label: 'Main Cam',
      sourceType: 'vdoninja',
    });
    await ObsControllerProfile.create({
      matchId: liveStream._id,
      connectionMode: 'local_agent',
    });
    const bridge = await ObsBridge.create({
      bridgeId: 'bridge-del-test',
      name: 'Test Bridge',
      label: 'Test Bridge',
      tokenHash: 'hash_del_test',
      tokenPrefix: 'mb_',
      assignedMatchIds: [liveStream._id],
      activeMatchId: liveStream._id,
    });

    // BROADCASTER and SCORER must be strictly rejected (403)
    const broadcasterRes = await apiJson(
      'DELETE',
      `/api/live/${draftStream._id.toString()}`,
      broadcasterToken
    );
    assert.equal(broadcasterRes.status, 403);

    const scorerRes = await apiJson(
      'DELETE',
      `/api/live/${endedStream._id.toString()}`,
      scorerToken
    );
    assert.equal(scorerRes.status, 403);

    // SUPER_ADMIN deletes MATCH_PREPARED draft and LIVE match
    const delDraftRes = await apiJson(
      'DELETE',
      `/api/live/${draftStream._id.toString()}`,
      superAdminToken
    );
    assert.equal(delDraftRes.status, 200);
    assert.equal(delDraftRes.json.deleted, true);
    assert.equal(await LiveStream.findById(draftStream._id), null);

    const delLiveRes = await apiJson(
      'DELETE',
      `/api/live/${liveStream._id.toString()}`,
      superAdminToken
    );
    assert.equal(delLiveRes.status, 200);
    assert.equal(delLiveRes.json.deleted, true);
    assert.equal(await LiveStream.findById(liveStream._id), null);
    assert.equal(await LiveScore.findOne({ liveStreamId: liveStream._id }), null);
    assert.equal(await BroadcastCamera.findOne({ matchId: liveStream._id }), null);
    assert.equal(await ObsControllerProfile.findOne({ matchId: liveStream._id }), null);

    const updatedFixture = await Fixture.findById(fixture._id);
    assert.equal(updatedFixture?.liveStreamId ?? null, null);
    assert.equal(updatedFixture?.status, 'SCHEDULED');

    const updatedBridge = await ObsBridge.findById(bridge._id);
    assert.equal(updatedBridge?.activeMatchId ?? null, null);
    assert.equal(updatedBridge?.assignedMatchIds?.length, 0);

    // ADMIN deletes ENDED match
    const delEndedRes = await apiJson(
      'DELETE',
      `/api/live/${endedStream._id.toString()}`,
      adminToken
    );
    assert.equal(delEndedRes.status, 200);
    assert.equal(delEndedRes.json.deleted, true);
    assert.equal(await LiveStream.findById(endedStream._id), null);

    // Invalid ID & Missing ID validation
    const invalidRes = await apiJson('DELETE', '/api/live/not-an-id', superAdminToken);
    assert.equal(invalidRes.status, 400);

    const missingRes = await apiJson(
      'DELETE',
      `/api/live/${liveStream._id.toString()}`,
      superAdminToken
    );
    assert.equal(missingRes.status, 404);
  });

  it('persists and normalizes 1-button Sponsor Ad overlay settings on server and query params', async () => {
    const match = await LiveStream.create({
      matchTitle: 'Sponsor Ad Sync Match',
      teamAName: 'Alpha',
      teamBName: 'Beta',
      gameName: 'Cricket',
      status: 'LIVE',
      activeStreamingProvider: 'youtube',
    });

    const patchRes = await apiJson(
      'PATCH',
      `/api/live/${match._id.toString()}/overlay`,
      adminToken,
      {
        sponsorAdVisible: true,
        sponsorAdId: 'sp_123',
        sponsorAdName: 'Apex Energy Drink',
        sponsorAdTagline: 'Fueling Champions',
        sponsorAdLogoUrl: 'https://cdn.example.com/apex.png',
        sponsorAdCta: 'OFFICIAL PARTNER',
        sponsorAdPosition: 'bottom-right',
      }
    );
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.json.overlayConfig.sponsorAdVisible, true);
    assert.equal(patchRes.json.overlayConfig.sponsorAdName, 'Apex Energy Drink');
    assert.equal(patchRes.json.overlayConfig.sponsorAdPosition, 'bottom-right');

    const normalized = normalizeOverlayConfig({
      sponsorAdVisible: 'true' as any,
      sponsorAdPosition: 'invalid-pos' as any,
      sponsorAdName: 'Test Brand',
    });
    assert.equal(normalized.sponsorAdVisible, false);
    assert.equal(normalized.sponsorAdPosition, 'top-right');
    assert.equal(normalized.sponsorAdName, 'Test Brand');

    const withQuery = applyOverlayQueryParams(
      normalized,
      '?sponsorAdVisible=1&sponsorAdPosition=top-left'
    );
    assert.equal(withQuery.sponsorAdVisible, true);
    assert.equal(withQuery.sponsorAdName, 'Test Brand');
    assert.equal(withQuery.sponsorAdPosition, 'top-left');
  });

  it('parses YouTube URLs cleanly for the always-visible header live preview input', () => {
    assert.equal(
      extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ').videoId,
      'dQw4w9WgXcQ'
    );
    assert.equal(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=12').videoId, 'dQw4w9WgXcQ');
    assert.equal(
      extractYouTubeVideoId('https://www.youtube.com/live/dQw4w9WgXcQ').videoId,
      'dQw4w9WgXcQ'
    );
    assert.equal(
      extractYouTubeVideoId('https://youtube.com/shorts/dQw4w9WgXcQ').videoId,
      'dQw4w9WgXcQ'
    );
    assert.equal(extractYouTubeVideoId('dQw4w9WgXcQ').videoId, 'dQw4w9WgXcQ');
    assert.equal(extractYouTubeVideoId('https://example.com/not-youtube').valid, false);
  });

  it('persists sponsor timing, animation, transition, continuous repeat, and timeout takeover settings', async () => {
    const match = await LiveStream.create({
      matchTitle: 'Timeout & Timing Test Match',
      teamAName: 'Patna Pirates',
      teamBName: 'Jaipur Pink Panthers',
      gameName: 'Kabaddi',
      status: 'LIVE',
      activeStreamingProvider: 'youtube',
    });

    const patchRes = await apiJson(
      'PATCH',
      `/api/live/${match._id.toString()}/overlay`,
      adminToken,
      {
        sponsorAdVisible: true,
        sponsorAdName: 'Dream11',
        sponsorAdDurationSeconds: 18,
        sponsorAdAnimation: 'shimmer',
        sponsorAdTransition: 'slide-right',
        sponsorAdTransitionMs: 650,
        sponsorAdRepeatIntervalSeconds: 45,
        sponsorAdRepeatContinuously: true,
        timeoutDisplayMode: 'fullscreen_ad',
        timeoutFullscreenSponsorAdActive: false,
        fullScoreboardVisible: true,
      }
    );

    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.json.overlayConfig.sponsorAdDurationSeconds, 18);
    assert.equal(patchRes.json.overlayConfig.sponsorAdAnimation, 'shimmer');
    assert.equal(patchRes.json.overlayConfig.sponsorAdTransition, 'slide-right');
    assert.equal(patchRes.json.overlayConfig.sponsorAdTransitionMs, 650);
    assert.equal(patchRes.json.overlayConfig.sponsorAdRepeatIntervalSeconds, 45);
    assert.equal(patchRes.json.overlayConfig.sponsorAdRepeatContinuously, true);
    assert.equal(patchRes.json.overlayConfig.timeoutDisplayMode, 'fullscreen_ad');
    assert.equal(patchRes.json.overlayConfig.fullScoreboardVisible, true);

    const sponsor = await Sponsor.create({
      name: 'Tata IPL Sponsor',
      logoUrl: 'https://cdn.example.com/tata.png',
      tagline: 'Official Broadcast Partner',
      isActive: true,
    });

    const createOverlayRes = await apiJson('POST', '/api/admin/sponsor-overlays', adminToken, {
      sponsorId: sponsor._id.toString(),
      liveStreamId: match._id.toString(),
      position: 'BOTTOM',
      durationSeconds: 999,
      animation: 'float',
      transition: 'zoom',
      transitionDurationMs: 5000,
      repeatIntervalSeconds: -10,
      repeatContinuously: true,
      showOnTimeoutFullscreen: true,
    });
    assert.equal(createOverlayRes.status, 201);
    assert.equal(createOverlayRes.json.overlay.durationSeconds, 300);
    assert.equal(createOverlayRes.json.overlay.animation, 'float');
    assert.equal(createOverlayRes.json.overlay.transition, 'zoom');
    assert.equal(createOverlayRes.json.overlay.transitionDurationMs, 3000);
    assert.equal(createOverlayRes.json.overlay.repeatIntervalSeconds, 0);
    assert.equal(createOverlayRes.json.overlay.repeatContinuously, true);
    assert.equal(createOverlayRes.json.overlay.showOnTimeoutFullscreen, true);

    const patchOverlayRes = await apiJson(
      'PATCH',
      `/api/admin/sponsor-overlays/${createOverlayRes.json.overlay.id}`,
      adminToken,
      {
        durationSeconds: 10,
        animation: 'glow',
        transition: 'pop',
        transitionDurationMs: 500,
        repeatIntervalSeconds: 20,
        repeatContinuously: false,
      }
    );
    assert.equal(patchOverlayRes.status, 200);
    assert.equal(patchOverlayRes.json.overlay.durationSeconds, 10);
    assert.equal(patchOverlayRes.json.overlay.animation, 'glow');
    assert.equal(patchOverlayRes.json.overlay.transition, 'pop');
    assert.equal(patchOverlayRes.json.overlay.transitionDurationMs, 500);
    assert.equal(patchOverlayRes.json.overlay.repeatIntervalSeconds, 20);
    assert.equal(patchOverlayRes.json.overlay.repeatContinuously, false);
  });

  it('resolves timeout full-screen sponsor ad vs JioHotstar full scoreboard takeover decisions', () => {
    const kabaddiStream = {
      teamAName: 'Patna Pirates',
      teamBName: 'U Mumba',
      gameName: 'Kabaddi' as const,
      status: 'LIVE' as const,
    };
    const kabaddiTimeoutScore = {
      id: 'sc_1',
      liveStreamId: 'st_1',
      sportType: 'Kabaddi' as const,
      teamAScore: 22,
      teamBScore: 19,
      matchStatus: 'TIMEOUT',
      sportSpecificDetails: {
        clock: {
          status: 'TIMEOUT',
          timeoutActive: true,
          timeoutTeam: 'A',
          timeoutRemainingSec: 40,
          remainingSeconds: 600,
          halfDurationSeconds: 1200,
        },
      },
      lastUpdatedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const kTimeout = resolveMatchTimeoutState(kabaddiStream, kabaddiTimeoutScore);
    assert.equal(kTimeout.isTimeout, true);
    assert.equal(kTimeout.teamSide, 'A');
    assert.equal(kTimeout.teamName, 'Patna Pirates');

    // During timeout with fullscreen_ad mode, big sponsor ad activates automatically
    const adDecision = resolveTimeoutOverlayDecision(
      normalizeOverlayConfig({ timeoutDisplayMode: 'fullscreen_ad', fullScoreboardVisible: false }),
      kTimeout
    );
    assert.equal(adDecision.showFullscreenSponsorAd, true);
    assert.equal(adDecision.showFullScoreboard, false);

    // When admin clicks "Show Full Scoreboard", JioHotstar full scoreboard overrides fullscreen ad
    const adminScoreboardOverride = resolveTimeoutOverlayDecision(
      normalizeOverlayConfig({ timeoutDisplayMode: 'fullscreen_ad', fullScoreboardVisible: true }),
      kTimeout
    );
    assert.equal(adminScoreboardOverride.showFullScoreboard, true);
    assert.equal(adminScoreboardOverride.showFullscreenSponsorAd, false);

    // Query params also propagate new timing/takeover settings
    const parsedQuery = applyOverlayQueryParams(
      normalizeOverlayConfig({}),
      '?sponsorAdDurationSeconds=25&sponsorAdAnimation=bounce&sponsorAdTransition=pop&sponsorAdTransitionMs=600&sponsorAdRepeatIntervalSeconds=30&sponsorAdRepeatContinuously=0&fullScoreboardVisible=1&timeoutDisplayMode=full_scoreboard'
    );
    assert.equal(parsedQuery.sponsorAdDurationSeconds, 25);
    assert.equal(parsedQuery.sponsorAdAnimation, 'bounce');
    assert.equal(parsedQuery.sponsorAdTransition, 'pop');
    assert.equal(parsedQuery.sponsorAdTransitionMs, 600);
    assert.equal(parsedQuery.sponsorAdRepeatIntervalSeconds, 30);
    assert.equal(parsedQuery.sponsorAdRepeatContinuously, false);
    assert.equal(parsedQuery.fullScoreboardVisible, true);
    assert.equal(parsedQuery.timeoutDisplayMode, 'full_scoreboard');
  });

  it('persists all 22 Full Scoreboard designs and enhanced Sponsor & Timeout Ad position/layout/timing config', async () => {
    assert.equal(FULL_SCOREBOARD_STYLES.length, 22);
    assert.equal(FULL_SCOREBOARD_STYLES.filter((s) => s.sport === 'Cricket').length, 6);
    for (const sport of ['Kabaddi', 'Football', 'Volleyball', 'Multi-Sport']) {
      assert.equal(
        FULL_SCOREBOARD_STYLES.filter((s) => s.sport === sport).length,
        4,
        `Expected 4 Full Scoreboard designs for ${sport}`
      );
    }

    const match = await LiveStream.create({
      matchTitle: 'Full Scoreboard & Timeout Studio Test',
      teamAName: 'Chennai',
      teamBName: 'Mumbai',
      gameName: 'Cricket',
      status: 'LIVE',
      activeStreamingProvider: 'youtube',
    });

    const patchRes = await apiJson(
      'PATCH',
      `/api/live/${match._id.toString()}/overlay`,
      adminToken,
      {
        fullScoreboardStyle: 'cricket_ipl_stadium_neon',
        sponsorAdScale: 1.25,
        sponsorAdOffsetX: 60,
        sponsorAdOffsetY: 48,
        timeoutAdSponsorId: 'sp_timeout_99',
        timeoutAdTitle: 'Apex Timeout Spotlight',
        timeoutAdSubtitle: 'Official Energy Drink',
        timeoutAdLogoUrl: 'https://cdn.example.com/timeout.png',
        timeoutAdCta: 'SHOP NOW',
        timeoutAdBadgeText: 'STRATEGIC TIMEOUT',
        timeoutAdPosition: 'bottom-right',
        timeoutAdLayout: 'floating_showcase',
        timeoutAdDurationSeconds: 30,
        timeoutAdAnimation: 'shimmer',
        timeoutAdTransition: 'slide-bottom',
        timeoutAdTransitionMs: 700,
        timeoutAdScale: 1.15,
      }
    );
    assert.equal(patchRes.status, 200);
    const saved = patchRes.json.overlayConfig;
    assert.equal(saved.fullScoreboardStyle, 'cricket_ipl_stadium_neon');
    assert.equal(saved.sponsorAdScale, 1.25);
    assert.equal(saved.sponsorAdOffsetX, 60);
    assert.equal(saved.sponsorAdOffsetY, 48);
    assert.equal(saved.timeoutAdSponsorId, 'sp_timeout_99');
    assert.equal(saved.timeoutAdTitle, 'Apex Timeout Spotlight');
    assert.equal(saved.timeoutAdPosition, 'bottom-right');
    assert.equal(saved.timeoutAdLayout, 'floating_showcase');
    assert.equal(saved.timeoutAdDurationSeconds, 30);
    assert.equal(saved.timeoutAdAnimation, 'shimmer');
    assert.equal(saved.timeoutAdTransition, 'slide-bottom');
    assert.equal(saved.timeoutAdTransitionMs, 700);
    assert.equal(saved.timeoutAdScale, 1.15);

    const invalidFallback = normalizeOverlayConfig({
      fullScoreboardStyle: 'nonexistent_style' as any,
      timeoutAdLayout: 'invalid_layout' as any,
      timeoutAdPosition: 'invalid_pos' as any,
    });
    assert.equal(invalidFallback.fullScoreboardStyle, 'multisport_jiohotstar_prime');
    assert.equal(invalidFallback.timeoutAdLayout, 'fullscreen_card');
    assert.equal(invalidFallback.timeoutAdPosition, 'center');

    const withParams = applyOverlayQueryParams(
      normalizeOverlayConfig({}),
      '?fullScoreboardStyle=kabaddi_pro_mat_fire&timeoutAdPosition=top-center&timeoutAdLayout=banner_strip&timeoutAdDurationSeconds=20&sponsorAdScale=1.3&timeoutAdScale=0.9'
    );
    assert.equal(withParams.fullScoreboardStyle, 'kabaddi_pro_mat_fire');
    assert.equal(withParams.timeoutAdPosition, 'top-center');
    assert.equal(withParams.timeoutAdLayout, 'banner_strip');
    assert.equal(withParams.timeoutAdDurationSeconds, 20);
    assert.equal(withParams.sponsorAdScale, 1.3);
    assert.equal(withParams.timeoutAdScale, 0.9);
  });

  it('normalizes, clamps, and deep-merges Sponsor Ad, Timeout Ad, and Full Scoreboard dimensions, designs & animations', async () => {
    const match = await LiveStream.create({
      matchTitle: 'Full Customization Suite Match',
      teamAName: 'Falcons',
      teamBName: 'Hawks',
      gameName: 'Cricket',
      status: 'LIVE',
      activeStreamingProvider: 'youtube',
    });

    // Initial full customization save
    const firstPatch = await apiJson(
      'PATCH',
      `/api/live/${match._id.toString()}/overlay`,
      adminToken,
      {
        sponsorAdLayout: 'ribbon_strip',
        sponsorAdWidthPx: 680,
        sponsorAdHeightPx: 96,
        sponsorAdDesign: {
          useCustomColors: true,
          backgroundColor: '#112233',
          accentColor: '#FF5500',
          borderRadius: 20,
          glowIntensity: 32,
          badgeText: 'TITLE SPONSOR',
        },
        timeoutAdWidthPct: 72,
        timeoutAdHeightPct: 60,
        timeoutAdOffsetX: -40,
        timeoutAdOffsetY: 24,
        timeoutAdDesign: {
          useCustomColors: true,
          cardColor: '#0A192F',
          borderWidth: 3,
          showLiveScoreBar: false,
        },
        fullScoreboardWidthPct: 84,
        fullScoreboardHeightPct: 76,
        fullScoreboardHeightPx: 720,
        fullScoreboardPosition: 'bottom-center',
        fullScoreboardScale: 1.1,
        fullScoreboardOffsetX: 16,
        fullScoreboardOffsetY: -20,
        fullScoreboardAnimation: 'glow',
        fullScoreboardTransition: 'slide-bottom',
        fullScoreboardTransitionMs: 600,
        fullScoreboardDesign: {
          useCustomColors: true,
          heroArchitecture: 'center_medallion',
          fontFamily: 'mono',
          accentColor: '#22C55E',
          borderRadius: 24,
          showHeader: false,
          showRecentBalls: false,
        },
      }
    );

    assert.equal(firstPatch.status, 200);
    const saved1 = firstPatch.json.overlayConfig;
    assert.equal(saved1.sponsorAdLayout, 'ribbon_strip');
    assert.equal(saved1.sponsorAdWidthPx, 680);
    assert.equal(saved1.sponsorAdHeightPx, 96);
    assert.equal(saved1.sponsorAdDesign.useCustomColors, true);
    assert.equal(saved1.sponsorAdDesign.backgroundColor, '#112233');
    assert.equal(saved1.sponsorAdDesign.badgeText, 'TITLE SPONSOR');

    assert.equal(saved1.timeoutAdWidthPct, 72);
    assert.equal(saved1.timeoutAdHeightPct, 60);
    assert.equal(saved1.timeoutAdOffsetX, -40);
    assert.equal(saved1.timeoutAdOffsetY, 24);
    assert.equal(saved1.timeoutAdDesign.useCustomColors, true);
    assert.equal(saved1.timeoutAdDesign.cardColor, '#0A192F');
    assert.equal(saved1.timeoutAdDesign.showLiveScoreBar, false);

    assert.equal(saved1.fullScoreboardWidthPct, 84);
    assert.equal(saved1.fullScoreboardHeightPct, 76);
    assert.equal(saved1.fullScoreboardHeightPx, 720);
    assert.equal(saved1.fullScoreboardPosition, 'bottom-center');
    assert.equal(saved1.fullScoreboardScale, 1.1);
    assert.equal(saved1.fullScoreboardOffsetX, 16);
    assert.equal(saved1.fullScoreboardOffsetY, -20);
    assert.equal(saved1.fullScoreboardAnimation, 'glow');
    assert.equal(saved1.fullScoreboardTransition, 'slide-bottom');
    assert.equal(saved1.fullScoreboardTransitionMs, 600);
    assert.equal(saved1.fullScoreboardDesign.heroArchitecture, 'center_medallion');
    assert.equal(saved1.fullScoreboardDesign.fontFamily, 'mono');
    assert.equal(saved1.fullScoreboardDesign.showHeader, false);
    assert.equal(saved1.fullScoreboardDesign.showRecentBalls, false);

    // Partial nested update must NOT overwrite sibling keys
    const secondPatch = await apiJson(
      'PATCH',
      `/api/live/${match._id.toString()}/overlay`,
      adminToken,
      {
        sponsorAdDesign: { glowIntensity: 48 },
        timeoutAdDesign: { showResumeStrip: false },
        fullScoreboardDesign: { showFooter: false },
      }
    );
    assert.equal(secondPatch.status, 200);
    const saved2 = secondPatch.json.overlayConfig;
    assert.equal(saved2.sponsorAdDesign.glowIntensity, 48);
    assert.equal(saved2.sponsorAdDesign.backgroundColor, '#112233');
    assert.equal(saved2.sponsorAdDesign.badgeText, 'TITLE SPONSOR');
    assert.equal(saved2.timeoutAdDesign.showResumeStrip, false);
    assert.equal(saved2.timeoutAdDesign.cardColor, '#0A192F');
    assert.equal(saved2.timeoutAdDesign.showLiveScoreBar, false);
    assert.equal(saved2.fullScoreboardDesign.showFooter, false);
    assert.equal(saved2.fullScoreboardDesign.heroArchitecture, 'center_medallion');
    assert.equal(saved2.fullScoreboardDesign.showHeader, false);

    // Clamping & invalid fallback bounds
    const clamped = normalizeOverlayConfig({
      sponsorAdLayout: 'invalid' as any,
      sponsorAdWidthPx: 50,
      sponsorAdHeightPx: 9999,
      timeoutAdWidthPct: 10,
      timeoutAdHeightPct: 200,
      timeoutAdOffsetX: -999,
      fullScoreboardWidthPct: 5,
      fullScoreboardHeightPct: 200,
      fullScoreboardHeightPx: 50,
      fullScoreboardScale: 4,
      fullScoreboardTransitionMs: 99999,
      fullScoreboardDesign: {
        heroArchitecture: 'bad_arch' as any,
        fontFamily: 'comic_sans' as any,
        borderWidth: 99,
      },
    });
    assert.equal(clamped.sponsorAdLayout, 'classic_card');
    assert.equal(clamped.sponsorAdWidthPx, 160);
    assert.equal(clamped.sponsorAdHeightPx, 480);
    assert.equal(clamped.timeoutAdWidthPct, 25);
    assert.equal(clamped.timeoutAdHeightPct, 100);
    assert.equal(clamped.timeoutAdOffsetX, -400);
    assert.equal(clamped.fullScoreboardWidthPct, 35);
    assert.equal(clamped.fullScoreboardHeightPct, 100);
    assert.equal(clamped.fullScoreboardHeightPx, 240);
    assert.equal(clamped.fullScoreboardScale, 1.5);
    assert.equal(clamped.fullScoreboardTransitionMs, 3000);
    assert.equal(clamped.fullScoreboardDesign.heroArchitecture, 'auto');
    assert.equal(clamped.fullScoreboardDesign.fontFamily, 'display');
    assert.equal(clamped.fullScoreboardDesign.borderWidth, 6);

    // Query param overrides
    const queried = applyOverlayQueryParams(
      normalizeOverlayConfig({}),
      '?sponsorAdLayout=floating_pill&sponsorAdWidthPx=520&sponsorAdHeightPx=120&timeoutAdWidthPct=80&timeoutAdHeightPct=55&timeoutAdOffsetX=28&timeoutAdOffsetY=-16&fullScoreboardWidthPct=75&fullScoreboardHeightPct=68&fullScoreboardHeightPx=640&fullScoreboardPosition=top-right&fullScoreboardScale=0.85&fullScoreboardOffsetX=-24&fullScoreboardOffsetY=32&fullScoreboardAnimation=shimmer&fullScoreboardTransition=pop&fullScoreboardTransitionMs=750'
    );
    assert.equal(queried.sponsorAdLayout, 'floating_pill');
    assert.equal(queried.sponsorAdWidthPx, 520);
    assert.equal(queried.sponsorAdHeightPx, 120);
    assert.equal(queried.timeoutAdWidthPct, 80);
    assert.equal(queried.timeoutAdHeightPct, 55);
    assert.equal(queried.timeoutAdOffsetX, 28);
    assert.equal(queried.timeoutAdOffsetY, -16);
    assert.equal(queried.fullScoreboardWidthPct, 75);
    assert.equal(queried.fullScoreboardHeightPct, 68);
    assert.equal(queried.fullScoreboardHeightPx, 640);
    assert.equal(queried.fullScoreboardPosition, 'top-right');
    assert.equal(queried.fullScoreboardScale, 0.85);
    assert.equal(queried.fullScoreboardOffsetX, -24);
    assert.equal(queried.fullScoreboardOffsetY, 32);
    assert.equal(queried.fullScoreboardAnimation, 'shimmer');
    assert.equal(queried.fullScoreboardTransition, 'pop');
    assert.equal(queried.fullScoreboardTransitionMs, 750);
  });
});

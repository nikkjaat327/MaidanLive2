import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';
import mongoose from 'mongoose';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-native-fixes-'));
process.env.SQLITE_DB_PATH = path.join(tmpDir, 'test.db');
process.env.COMMUNITY_MEDIA_DIR = path.join(tmpDir, 'community-media');
fs.mkdirSync(process.env.COMMUNITY_MEDIA_DIR, { recursive: true });
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_native_location_fixes_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_native_location_fixes_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../../backend/realtime/socket.ts');
const { User } = await import('../models/User.ts');
const { Tournament } = await import('../models/Tournament.ts');
const { TournamentRegistration } = await import('../models/TournamentRegistration.ts');
const { ChatMessage } = await import('../models/ChatMessage.ts');
const { ContentReport } = await import('../models/ContentReport.ts');
const { PushSubscription } = await import('../models/PushSubscription.ts');
const { signAuthToken } = await import('../middleware/auth.ts');

const {
  extractCoordsFromMapsUrlServer,
  lookupServerCoords,
  resolveCoordsFromMapsUrlAsync,
} = await import('../utils/geocoding.ts');
const {
  extractCoordsFromMapsUrl,
  lookupLocalCoords,
} = await import('../../src/utils/geoDistance.ts');
const {
  matchesPreferredCity,
  rankAndFilterNearMe,
} = await import('../../src/utils/locationPref.ts');

const entityRoutes = (await import('../routes/entityRoutes.ts')).default;
const v1Routes = (await import('../routes/v1Routes.ts')).default;
const pushRoutes = (await import('../routes/pushRoutes.ts')).default;

let server: http.Server;
let baseUrl = '';

async function apiJson(method: string, route: string, token?: string, body?: unknown) {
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

describe('Near Me Exact Location, Admin Pending Counts & Android FCM Device Tokens', () => {
  let adminId = '';
  let adminToken = '';
  let fanId = '';
  let fanToken = '';

  before(async () => {
    await connectDatabase();

    const app = express();
    app.use(express.json({ limit: '4mb' }));
    app.use('/api/v1', v1Routes);
    app.use('/api', entityRoutes);
    app.use('/api', pushRoutes);

    server = http.createServer(app);
    initSocketServer(server);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as any;
    baseUrl = `http://127.0.0.1:${addr.port}/api`;

    const pwHash = await bcrypt.hash('Password@123', 10);
    const admin: any = await User.create({
      name: 'Ops Admin',
      username: 'ops_admin_native',
      usernameNormalized: 'ops_admin_native',
      email: 'ops_admin_native@example.com',
      passwordHash: pwHash,
      role: 'ADMIN',
      permissions: {
        manageTournaments: true,
        manageTeams: true,
        managePlayers: true,
        viewAnalytics: true,
        manageMatches: true,
        manageScores: true,
      },
      isActive: true,
    });

    const fan: any = await User.create({
      name: 'Chandena Fan',
      username: 'chandena_fan',
      usernameNormalized: 'chandena_fan',
      email: 'chandena_fan@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });

    adminId = admin._id.toString();
    adminToken = signAuthToken(admin, 'admin');
    fanId = fan._id.toString();
    fanToken = signAuthToken(fan, 'customer');
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe('Near Me & Geocoding Accuracy', () => {
    it('matches village token "chandena" against "SGV collage, Chandena, saharanput" even under 25km radius', () => {
      const address = 'SGV collage, Chandena, saharanput';
      assert.equal(matchesPreferredCity(address, 'chandena'), true);
      assert.equal(matchesPreferredCity(address, 'saharanpur'), true);

      // Suppose user searches "chandena" while origin resolves only to nearby Saharanpur or hasn't resolved yet
      const items = [
        { id: 'far', location: 'Eden Gardens, Kolkata', lat: 22.5646, lng: 88.3433 },
        { id: 'chandena_t', location: address, lat: null, lng: null },
      ];

      const res = rankAndFilterNearMe(
        items,
        {
          city: 'chandena',
          lat: 29.968,
          lng: 77.5552,
          radiusKm: 25,
          useCurrentLocation: false,
        },
        (item) => ({
          locationText: item.location,
          lat: item.lat,
          lng: item.lng,
        })
      );

      assert.equal(res.isNearMeActive, true);
      // Should keep chandena_t (textMatch) and exclude Kolkata (>25km)
      assert.equal(res.ranked.length, 1);
      assert.equal(res.ranked[0].item.id, 'chandena_t');
    });

    it('handles typo "saharanput" -> Saharanpur coordinates on both server and client', () => {
      const serverCoords = lookupServerCoords('SGV collage, Chandena, saharanput', null);
      assert.ok(serverCoords);
      assert.ok(Math.abs(serverCoords.latitude - 29.968) < 0.01);
      assert.ok(Math.abs(serverCoords.longitude - 77.5552) < 0.01);

      const clientCoords = lookupLocalCoords('SGV collage, Chandena, saharanput');
      assert.ok(clientCoords);
      assert.ok(Math.abs(clientCoords.lat - 29.968) < 0.01);
    });

    it('extracts coordinates from common Google Maps URL formats and blocks SSRF targets', async () => {
      const atUrl = 'https://www.google.com/maps/place/Chandena/@29.88412,77.61234,15z';
      const atCoords = extractCoordsFromMapsUrlServer(atUrl);
      assert.deepEqual(atCoords, { latitude: 29.88412, longitude: 77.61234 });

      const clientAt = extractCoordsFromMapsUrl(atUrl);
      assert.deepEqual(clientAt, { lat: 29.88412, lng: 77.61234 });

      const bangUrl = 'https://maps.google.com/maps?cid=123!3d29.8855!4d77.6199';
      assert.deepEqual(extractCoordsFromMapsUrlServer(bangUrl), {
        latitude: 29.8855,
        longitude: 77.6199,
      });

      const qUrl = 'https://maps.google.com/?q=29.8811,77.6155';
      assert.deepEqual(extractCoordsFromMapsUrl(qUrl), { lat: 29.8811, lng: 77.6155 });

      // Private / localhost SSRF targets must return null safely
      assert.equal(await resolveCoordsFromMapsUrlAsync('http://127.0.0.1:8080/maps?q=test'), null);
      assert.equal(await resolveCoordsFromMapsUrlAsync('http://169.254.169.254/latest/meta-data/'), null);
      assert.deepEqual(await resolveCoordsFromMapsUrlAsync('https://evil.example.com/@29.9,77.5'), {
        latitude: 29.9,
        longitude: 77.5,
      });
    });

    it('resolves batch targets via POST /api/v1/geo/resolve', async () => {
      const res = await apiJson('POST', '/v1/geo/resolve', undefined, {
        items: [
          {
            key: 'chandena-map',
            googleMapsUrl: 'https://www.google.com/maps/place/Chandena/@29.891,77.621,15z',
            locationText: 'SGV collage, Chandena, saharanput',
          },
          {
            key: 'loc-only',
            locationText: 'SGV collage, Chandena, saharanput',
          },
        ],
      });

      assert.equal(res.status, 200);
      assert.deepEqual(res.json.results['chandena-map'], {
        latitude: 29.891,
        longitude: 77.621,
      });
      const locHit = res.json.results['loc-only'];
      assert.ok(locHit && typeof locHit.latitude === 'number' && typeof locHit.longitude === 'number');
      assert.ok(locHit.latitude > 29.5 && locHit.latitude < 30.2, `Expected Saharanpur district lat, got ${locHit.latitude}`);
      assert.ok(locHit.longitude > 77.2 && locHit.longitude < 77.9, `Expected Saharanpur district lng, got ${locHit.longitude}`);
    });
  });

  describe('Android FCM Device Token & Push Subscription Routes', () => {
    const fcmA = 'fcm_test_token_android_device_001';
    const fcmB = 'fcm_test_token_android_device_002';

    it('rejects empty or invalid push subscription payloads with 400', async () => {
      const empty = await apiJson('POST', '/push/subscribe', fanToken, {});
      assert.equal(empty.status, 400);

      const missingKeys = await apiJson('POST', '/push/subscribe', fanToken, {
        platform: 'web',
        subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/demo' },
      });
      assert.equal(missingKeys.status, 400);
    });

    it('registers and updates Android FCM tokens and preserves preference on logout keepPreference', async () => {
      const subRes = await apiJson('POST', '/push/subscribe', fanToken, {
        platform: 'android',
        fcmToken: fcmA,
      });
      assert.equal(subRes.status, 201);
      assert.equal(subRes.json.platform, 'android');

      const stored: any = await PushSubscription.findOne({ deviceToken: fcmA }).lean();
      assert.ok(stored);
      assert.equal(stored.endpoint, `fcmToken:${fcmA}`);
      assert.equal(stored.platform, 'android');

      // Mobile alias endpoint for device token registration
      const aliasRes = await apiJson('POST', '/v1/notifications/device-token', fanToken, {
        platform: 'android',
        deviceToken: fcmB,
        syncOnly: true,
      });
      assert.equal(aliasRes.status, 201);

      const userAfterSub: any = await User.findById(fanId).lean();
      assert.equal(userAfterSub.notificationPreferences?.browserPushEnabled, true);

      // Logout cleanup removes token B while preserving user's notification preference
      const delKeepRes = await apiJson('DELETE', '/v1/notifications/device-token', fanToken, {
        fcmToken: fcmB,
        keepPreference: true,
      });
      assert.equal(delKeepRes.status, 200);
      assert.equal(delKeepRes.json.remaining, 1);

      // Unsubscribe token A via /push/unsubscribe with keepPreference
      const delARes = await apiJson('DELETE', '/push/unsubscribe', fanToken, {
        fcmToken: fcmA,
        keepPreference: true,
      });
      assert.equal(delARes.status, 200);
      assert.equal(delARes.json.remaining, 0);

      const userAfterLogout: any = await User.findById(fanId).lean();
      assert.equal(userAfterLogout.notificationPreferences?.browserPushEnabled, true);
    });
  });

  describe('Admin Pending Counts Endpoint', () => {
    it('blocks non-admin access and aggregates pending tournaments, teams, payments, and moderation items', async () => {
      const forbidden = await apiJson('GET', '/admin/pending-counts', fanToken);
      assert.equal(forbidden.status, 403);

      const t: any = await Tournament.create({
        name: 'Chandena Cup 2026',
        sportType: 'Cricket',
        organizerName: 'SGV Organizer',
        location: 'SGV collage, Chandena, saharanput',
        startDate: new Date(Date.now() + 86400000),
        endDate: new Date(Date.now() + 2 * 86400000),
        status: 'UPCOMING',
        isSubmittedByUser: true,
        approvalStatus: 'PENDING_VERIFICATION',
        applicantUserId: new mongoose.Types.ObjectId(fanId),
      });

      await TournamentRegistration.create({
        tournamentId: t._id,
        captainUserId: new mongoose.Types.ObjectId(fanId),
        teamName: 'Chandena Strikers',
        captainName: 'Aman',
        captainPhone: '9876543210',
        status: 'PENDING',
        paymentStatus: 'PROOF_SUBMITTED',
      });

      await ChatMessage.create({
        liveStreamId: new mongoose.Types.ObjectId(),
        userId: new mongoose.Types.ObjectId(fanId),
        userName: 'Chandena Fan',
        message: 'Reported test message',
        reportedCount: 2,
      });

      await ContentReport.create({
        targetType: 'direct_message',
        targetId: new mongoose.Types.ObjectId().toString(),
        reporterUserId: new mongoose.Types.ObjectId(adminId),
        reason: 'SPAM',
        status: 'OPEN',
      });

      const res = await apiJson('GET', '/admin/pending-counts', adminToken);
      assert.equal(res.status, 200);
      const counts = res.json.counts;
      assert.ok(counts);
      assert.equal(counts.tournaments, 1);
      assert.equal(counts.tournamentsBreakdown.pending, 1);
      assert.equal(counts.registrations, 1);
      assert.equal(counts.payments, 1);
      assert.equal(counts.moderation, 2);
      assert.equal(counts.moderationBreakdown.flaggedChats, 1);
      assert.equal(counts.moderationBreakdown.socialReportsOpen, 1);
      assert.ok(counts.groups.tournaments >= 3);
      assert.ok(counts.total >= 5);
    });
  });
});

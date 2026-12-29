import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-media-nearme-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
const tmpMediaDir = path.join(tmpDir, 'community-media');
fs.mkdirSync(tmpMediaDir, { recursive: true });

process.env.SQLITE_DB_PATH = tmpSqlitePath;
process.env.COMMUNITY_MEDIA_DIR = tmpMediaDir;
delete process.env.MONGODB_URI;
delete process.env.CLOUDINARY_URL;
delete process.env.CLOUDINARY_CLOUD_NAME;
delete process.env.CLOUDINARY_API_KEY;
delete process.env.CLOUDINARY_API_SECRET;
process.env.JWT_SECRET = 'test_jwt_secret_for_media_nearme_12345';
process.env.TOURNAMENT_CREATE_FEE = '0';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../../backend/realtime/socket.ts');
const { User } = await import('../models/User.ts');
const { PlayerProfile } = await import('../models/PlayerProfile.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const {
  loadCommunityMediaFallbackFromDb,
  resolveSafeCommunityMediaPath,
  storeCommunityMediaBuffer,
} = await import('../services/communityMediaStorage.ts');
const { sanitizeTournamentGalleryImages } = await import('../utils/tournamentHelpers.ts');
const {
  calculateDistanceKm,
  extractCoordsFromMapsUrl,
  formatDistanceKm,
  lookupLocalCoords,
} = await import('../../src/utils/geoDistance.ts');
const { rankAndFilterNearMe } = await import('../../src/utils/locationPref.ts');

const communityMediaRoutes = (await import('../routes/communityMediaRoutes.ts')).default;
const entityRoutes = (await import('../routes/entityRoutes.ts')).default;
const v1Routes = (await import('../routes/v1Routes.ts')).default;

let server: http.Server;
let baseUrl = '';
let adminToken = '';
let customerToken = '';
let customerId = '';

const SAMPLE_IMAGE_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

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

before(async () => {
  await connectDatabase();

  const admin = await User.create({
    name: 'Gallery Admin',
    email: 'gallery-admin@test.local',
    passwordHash: 'unused',
    role: 'ADMIN',
    isActive: true,
    permissions: { manageTournaments: true },
  });
  const customer = await User.create({
    name: 'Mobile Uploader',
    email: 'mobile-uploader@test.local',
    passwordHash: 'unused',
    role: 'SPECTATOR',
    isActive: true,
  });

  customerId = customer._id.toString();
  await PlayerProfile.create({
    userId: customer._id,
    uniquePlayerId: 'ML-MEDIA-001',
    fullName: 'Mobile Uploader',
    dateOfBirth: '1998-04-12',
    mobileNumber: '9876543210',
    city: 'Meerut',
    state: 'UP',
    approvalStatus: 'APPROVED',
  });
  adminToken = signAuthToken(admin as any, 'admin');
  customerToken = signAuthToken(customer as any, 'customer');

  const app = express();
  app.use(express.json({ limit: '5mb' }));
  app.use('/api', communityMediaRoutes);
  app.use('/api/v1', v1Routes);
  app.use('/api', entityRoutes);

  server = http.createServer(app);
  initSocketServer(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  await disconnectDatabase().catch(() => {});
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('Cross-Device Media DB Fallback, Tournament Gallery & Near Me Radius', () => {
  it('hydrates stored community media/DP from DB fallback via 200 and 206 Byte-Range after disk file removal', async () => {
    const stored = await storeCommunityMediaBuffer({
      buffer: SAMPLE_IMAGE_BYTES,
      fileName: 'mobile-dp.png',
      mimeType: 'image/png',
      folder: 'maidanlive/community/avatars',
      ownerUserId: customerId,
    });

    assert.ok(stored.url.startsWith('/api/community/media/files/'));
    const fileName = stored.url.split('/').pop()!;
    const diskPath = resolveSafeCommunityMediaPath(fileName)!;
    assert.equal(fs.existsSync(diskPath), true);

    // Simulate ephemeral disk loss / separate instance without local file
    fs.unlinkSync(diskPath);
    assert.equal(fs.existsSync(diskPath), false);

    // Direct helper fallback restores bytes and re-warms disk cache
    const loaded = await loadCommunityMediaFallbackFromDb(fileName);
    assert.ok(loaded);
    assert.equal(loaded.buffer.length, SAMPLE_IMAGE_BYTES.length);
    assert.equal(fs.existsSync(diskPath), true);

    // Remove again and verify HTTP route itself falls back to DB cleanly for 200 and 206
    fs.unlinkSync(diskPath);
    const fullRes = await fetch(`${baseUrl}${stored.url}`);
    assert.equal(fullRes.status, 200);
    const fullBytes = Buffer.from(await fullRes.arrayBuffer());
    assert.deepEqual(fullBytes, SAMPLE_IMAGE_BYTES);

    fs.unlinkSync(diskPath);
    const rangeRes = await fetch(`${baseUrl}${stored.url}`, {
      headers: { Range: 'bytes=0-9' },
    });
    assert.equal(rangeRes.status, 206);
    assert.match(rangeRes.headers.get('content-range') || '', /^bytes 0-9\/\d+$/);
    const rangeBytes = Buffer.from(await rangeRes.arrayBuffer());
    assert.equal(rangeBytes.length, 10);
    assert.deepEqual(rangeBytes, SAMPLE_IMAGE_BYTES.subarray(0, 10));
  });

  it('sanitizeTournamentGalleryImages deduplicates, strips unsafe URLs, and enforces max 3 images', () => {
    const cleaned = sanitizeTournamentGalleryImages([
      'blob:http://localhost:3000/ephemeral',
      'data:image/png;base64,AAAA',
      'javascript:alert(1)',
      '/api/media/public/photo1',
      { url: '/api/media/public/photo2' },
      '/api/media/public/photo1',
      'https://res.cloudinary.com/demo/image/upload/v1/photo3.jpg',
      'https://res.cloudinary.com/demo/image/upload/v1/photo4.jpg',
    ]);

    assert.deepEqual(cleaned, [
      '/api/media/public/photo1',
      '/api/media/public/photo2',
      'https://res.cloudinary.com/demo/image/upload/v1/photo3.jpg',
    ]);
  });

  it('supports optional 0 gallery images and caps submitted tournament images at 3 across organizer and admin APIs', async () => {
    const dayStart = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
    const dayEnd = new Date(Date.now() + 5 * 86400_000).toISOString().slice(0, 10);

    // 1. Organizer submits with 0 optional images
    const zeroApplyRes = await apiJson('POST', '/api/v1/tournaments/apply', customerToken, {
      name: 'No Photo Cup',
      sportType: 'Cricket',
      organizerName: 'City Cricket Board',
      startDate: dayStart,
      endDate: dayEnd,
      location: 'Meerut',
      applicantPhone: '+91 9876543210',
      aadhaarDriveLink: 'https://drive.google.com/file/d/demo/view',
    });
    assert.equal(zeroApplyRes.status, 201);
    assert.deepEqual(zeroApplyRes.json.tournament.galleryImages, []);

    // 2. Organizer submits 5 URLs -> backend deduplicates/sanitizes and stores max 3
    const multiApplyRes = await apiJson('POST', '/api/v1/tournaments/apply', customerToken, {
      name: 'Photo Gallery Cup',
      sportType: 'Kabaddi',
      organizerName: 'Meerut Club',
      startDate: dayStart,
      endDate: dayEnd,
      location: 'Meerut',
      applicantPhone: '+91 9876543210',
      aadhaarDriveLink: 'https://drive.google.com/file/d/demo2/view',
      galleryImages: [
        '/api/media/public/img-a',
        '/api/media/public/img-b',
        'blob:http://localhost:3000/bad',
        '/api/media/public/img-c',
        '/api/media/public/img-d',
      ],
    });
    assert.equal(multiApplyRes.status, 201);
    assert.deepEqual(multiApplyRes.json.tournament.galleryImages, [
      '/api/media/public/img-a',
      '/api/media/public/img-b',
      '/api/media/public/img-c',
    ]);

    // 3. Admin creates a tournament directly with galleryImages and patches it
    const adminCreateRes = await apiJson('POST', '/api/tournaments', adminToken, {
      name: 'Admin Premier Trophy',
      sportType: 'Football',
      organizerName: 'State FA',
      startDate: dayStart,
      endDate: dayEnd,
      location: 'Delhi',
      galleryImages: [
        '/api/media/public/t1',
        '/api/media/public/t2',
        '/api/media/public/t3',
        '/api/media/public/t4',
      ],
    });
    assert.equal(adminCreateRes.status, 201);
    const createdId = adminCreateRes.json.tournament.id || adminCreateRes.json.tournament._id;
    assert.deepEqual(adminCreateRes.json.tournament.galleryImages, [
      '/api/media/public/t1',
      '/api/media/public/t2',
      '/api/media/public/t3',
    ]);

    const adminPatchRes = await apiJson('PATCH', `/api/tournaments/${createdId}`, adminToken, {
      galleryImages: ['/api/media/public/updated-only'],
    });
    assert.equal(adminPatchRes.status, 200);
    assert.deepEqual(adminPatchRes.json.tournament.galleryImages, [
      '/api/media/public/updated-only',
    ]);
  });

  it('computes accurate Haversine distances, parses Maps URLs, filters strictly by km radius, and sorts near-to-far', () => {
    const delhi = lookupLocalCoords('Delhi');
    const noida = lookupLocalCoords('Noida');
    const jaipur = lookupLocalCoords('Jaipur');
    assert.ok(delhi && noida && jaipur);

    const delhiToNoida = calculateDistanceKm(delhi, noida);
    const delhiToJaipur = calculateDistanceKm(delhi, jaipur);
    assert.ok(delhiToNoida > 10 && delhiToNoida < 35);
    assert.ok(delhiToJaipur > 220 && delhiToJaipur < 290);
    assert.equal(formatDistanceKm(0.6), '< 1 km');
    assert.equal(formatDistanceKm(4.24), '4.2 km');
    assert.equal(formatDistanceKm(24.7), '25 km');

    const mapCoords = extractCoordsFromMapsUrl('https://www.google.com/maps/@28.9845,77.7064,15z');
    assert.deepEqual(mapCoords, { lat: 28.9845, lng: 77.7064 });

    const sampleVenues = [
      { id: 'jaipur-arena', city: 'Jaipur' },
      { id: 'meerut-ground', city: 'Meerut', mapUrl: 'https://maps.google.com/?q=28.9845,77.7064' },
      { id: 'noida-stadium', city: 'Noida' },
      { id: 'unknown-place', city: 'AtlantisUnknown' },
    ];

    // Without radius cap: sorted strictly near-to-far from Delhi (Noida -> Meerut -> Jaipur -> Unknown)
    const allSorted = rankAndFilterNearMe(
      sampleVenues,
      { city: 'Delhi', lat: delhi.lat, lng: delhi.lng, radiusKm: null, useCurrentLocation: false },
      (v) => ({ googleMapsUrl: v.mapUrl, locationText: v.city })
    );
    assert.deepEqual(
      allSorted.ranked.map((r) => r.item.id),
      ['noida-stadium', 'meerut-ground', 'jaipur-arena', 'unknown-place']
    );
    assert.ok((allSorted.ranked[0].distanceKm ?? 999) < (allSorted.ranked[1].distanceKm ?? 0));

    // With 80 km radius cap: keeps Noida (~20km) & Meerut (~63km), drops Jaipur (~241km) & unknown
    const within80Km = rankAndFilterNearMe(
      sampleVenues,
      { city: 'Delhi', lat: delhi.lat, lng: delhi.lng, radiusKm: 80, useCurrentLocation: false },
      (v) => ({ googleMapsUrl: v.mapUrl, locationText: v.city })
    );
    assert.deepEqual(
      within80Km.ranked.map((r) => r.item.id),
      ['noida-stadium', 'meerut-ground']
    );
  });
});

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-image-fix-'));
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
process.env.JWT_SECRET = 'test_jwt_secret_for_image_persistence_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_image_persistence_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../socket/index.ts');
const { User } = await import('../models/User.ts');
const { Team } = await import('../models/Team.ts');
const { SocialPost } = await import('../models/SocialPost.ts');
const { Academy } = await import('../models/Academy.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const { sanitizeImageUrl } = await import('../utils/sanitize.ts');
const { buildOptimizedCloudinaryUrl } = await import('../services/cloudinaryService.ts');
const {
  cleanupReplacedMediaUrl,
  resolveCommunityMediaDir,
} = await import('../services/communityMediaStorage.ts');
const {
  isMediaUrlStillReferenced,
  normalizeBrokenMediaUrlsMigration,
} = await import('../services/mediaReferenceService.ts');
const {
  buildCloudinaryBlurPlaceholderUrl,
  buildCloudinaryVariantUrl,
  buildImageSrcSet,
  optimizeThumbnailImageUrl,
} = await import('../../src/utils/imageOptimize.ts');

const authRoutes = (await import('../routes/authRoutes.ts')).default;
const communityMediaRoutes = (await import('../routes/communityMediaRoutes.ts')).default;
const communityRoutes = (await import('../routes/communityRoutes.ts')).default;

let server: http.Server;
let baseUrl = '';
let testUserToken = '';
let testUserId = '';

// Minimal valid 1x1 PNG buffer
const TINY_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

before(async () => {
  await connectDatabase();
  const app = express();
  app.use(express.json({ limit: '5mb' }));
  app.use('/api/auth', authRoutes);
  app.use('/api', communityMediaRoutes);
  app.use('/api', communityRoutes);

  server = http.createServer(app);
  initSocketServer(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to bind test HTTP server.');
  }
  baseUrl = `http://127.0.0.1:${addr.port}`;

  const passwordHash = await bcrypt.hash('TestPass123!', 10);
  const createdUser = await User.create({
    name: 'Nikhil Athlete',
    username: 'nikhiljaat',
    usernameNormalized: 'nikhiljaat',
    email: 'nikhil.imgtest@example.com',
    passwordHash,
    role: 'SPECTATOR',
    accountStatus: 'ACTIVE',
    emailVerified: true,
    phoneVerified: true,
  });
  testUserId = createdUser._id.toString();
  testUserToken = signAuthToken(createdUser as any, 'customer');
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  await disconnectDatabase().catch(() => {});
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('Image Persistence, Optimization, Headers, Reference Cleanup & Migration', () => {
  it('sanitizeImageUrl rejects blob/data/javascript URLs and upgrades http://res.cloudinary.com', () => {
    assert.equal(sanitizeImageUrl('blob:http://localhost:3000/1234-5678'), '');
    assert.equal(sanitizeImageUrl('BLOB:https://maidanlive.com/abcd'), '');
    assert.equal(sanitizeImageUrl('data:image/png;base64,AAAA'), '');
    assert.equal(sanitizeImageUrl('javascript:alert(1)'), '');
    assert.equal(sanitizeImageUrl('vbscript:msgbox(1)'), '');

    assert.equal(
      sanitizeImageUrl('http://res.cloudinary.com/demo/image/upload/v123/avatar.jpg'),
      'https://res.cloudinary.com/demo/image/upload/v123/avatar.jpg'
    );
    assert.equal(
      sanitizeImageUrl('/api/community/media/files/ml_1700000_abcd12.jpg'),
      '/api/community/media/files/ml_1700000_abcd12.jpg'
    );
    assert.equal(
      sanitizeImageUrl('/api/media/public/abc123def'),
      '/api/media/public/abc123def'
    );
  });

  it('merges Cloudinary width/crop/dpr transforms when f_auto,q_auto already exists (server & client)', () => {
    const existingAuto =
      'http://res.cloudinary.com/demo/image/upload/f_auto,q_auto/v1700000000/maidanlive/avatar.jpg';

    const serverMerged = buildOptimizedCloudinaryUrl(existingAuto, {
      width: 320,
      crop: 'limit',
      dpr: 'auto',
    });
    assert.ok(serverMerged.startsWith('https://res.cloudinary.com/'));
    assert.ok(serverMerged.includes('f_auto'));
    assert.ok(serverMerged.includes('q_auto'));
    assert.ok(serverMerged.includes('w_320'));
    assert.ok(serverMerged.includes('c_limit'));
    assert.ok(serverMerged.includes('dpr_auto'));

    const clientThumb = optimizeThumbnailImageUrl(existingAuto, 240);
    assert.ok(clientThumb.startsWith('https://res.cloudinary.com/'));
    assert.ok(clientThumb.includes('f_auto'));
    assert.ok(clientThumb.includes('w_240'));
    assert.ok(clientThumb.includes('c_limit'));
    assert.ok(clientThumb.includes('dpr_auto'));

    const blurLqip = buildCloudinaryBlurPlaceholderUrl(existingAuto);
    assert.ok(blurLqip.includes('w_48'));
    assert.ok(blurLqip.includes('e_blur:800'));

    const srcSet = buildImageSrcSet(existingAuto, [320, 640]);
    assert.ok(srcSet && srcSet.includes('320w') && srcSet.includes('640w'));
    assert.equal(
      buildCloudinaryVariantUrl('/api/community/media/files/ml_test.jpg', { width: 320 }),
      '/api/community/media/files/ml_test.jpg'
    );
  });

  it('POST /api/community/media/upload + GET serves immutable Cache-Control, ETag, 304, and blocks path traversal', async () => {
    const form = new FormData();
    form.append('context', 'avatar');
    form.append('file', new Blob([TINY_PNG_BUFFER], { type: 'image/png' }), 'dp.png');

    const uploadRes = await fetch(`${baseUrl}/api/community/media/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${testUserToken}`,
      },
      body: form,
    });
    assert.equal(uploadRes.status, 201);
    const uploadJson = (await uploadRes.json()) as any;
    const mediaUrl: string = uploadJson?.media?.url;
    assert.ok(mediaUrl.startsWith('/api/community/media/files/'));

    const getRes = await fetch(`${baseUrl}${mediaUrl}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.headers.get('cache-control'), 'public, max-age=31536000, immutable');
    assert.equal(getRes.headers.get('cross-origin-resource-policy'), 'cross-origin');
    const etag = getRes.headers.get('etag');
    assert.ok(etag && etag.length > 0);
    const bytes = Buffer.from(await getRes.arrayBuffer());
    assert.equal(bytes.length, TINY_PNG_BUFFER.length);

    const conditionalRes = await fetch(`${baseUrl}${mediaUrl}`, {
      headers: { 'If-None-Match': etag! },
    });
    assert.equal(conditionalRes.status, 304);

    const traversalRes = await fetch(`${baseUrl}/api/community/media/files/..%2F..%2Fpackage.json`);
    assert.equal(traversalRes.status, 400);
  });

  it('PATCH /api/auth/me rejects blob: avatarUrl and persists permanent avatarUrl across profile and SocialPost feed', async () => {
    // Reject ephemeral blob URL
    const badRes = await fetch(`${baseUrl}/api/auth/me`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${testUserToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ avatarUrl: 'blob:http://localhost:3000/temporary-dp' }),
    });
    assert.equal(badRes.status, 400);

    // Upload a real DP and persist via PATCH /api/auth/me
    const form = new FormData();
    form.append('context', 'avatar');
    form.append('file', new Blob([TINY_PNG_BUFFER], { type: 'image/png' }), 'real-dp.png');
    const upRes = await fetch(`${baseUrl}/api/community/media/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${testUserToken}` },
      body: form,
    });
    assert.equal(upRes.status, 201);
    const { media } = (await upRes.json()) as any;

    const patchRes = await fetch(`${baseUrl}/api/auth/me`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${testUserToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ avatarUrl: media.url }),
    });
    assert.equal(patchRes.status, 200);
    const patchJson = (await patchRes.json()) as any;
    assert.equal(patchJson.user.avatarUrl, media.url);

    // Confirm GET /api/auth/me returns the canonical persisted URL
    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${testUserToken}` },
    });
    assert.equal(meRes.status, 200);
    const meJson = (await meRes.json()) as any;
    assert.equal(meJson.user.avatarUrl, media.url);

    // Confirm SocialPost feed hydrates author.avatarUrl consistently from User
    await SocialPost.create({
      authorUserId: testUserId,
      category: 'SPORTS_POST',
      caption: 'Practice session match highlights!',
      mediaItems: [{ type: 'image', url: media.url, publicId: media.publicId }],
      approvalStatus: 'APPROVED',
    });

    const feedRes = await fetch(`${baseUrl}/api/community/posts`, {
      headers: { Authorization: `Bearer ${testUserToken}` },
    });
    assert.equal(feedRes.status, 200);
    const feedJson = (await feedRes.json()) as any;
    const myPost = (feedJson.posts || []).find(
      (p: any) => p.authorId === testUserId || p.author?.id === testUserId
    );
    assert.ok(myPost, 'Expected created post in community feed');
    assert.equal(myPost.author?.avatarUrl, media.url);
  });

  it('cleanupReplacedMediaUrl keeps files referenced by other entities and deletes unreferenced replaced files', async () => {
    const dir = resolveCommunityMediaDir();
    const referencedFile = `ml_ref_${Date.now()}.png`;
    const referencedPath = path.join(dir, referencedFile);
    const referencedUrl = `/api/community/media/files/${referencedFile}`;
    fs.writeFileSync(referencedPath, TINY_PNG_BUFFER);

    const orphanFile = `ml_orphan_${Date.now()}.png`;
    const orphanPath = path.join(dir, orphanFile);
    const orphanUrl = `/api/community/media/files/${orphanFile}`;
    fs.writeFileSync(orphanPath, TINY_PNG_BUFFER);

    // Still referenced by Team logoUrl
    await Team.create({
      name: 'Maidan Strikers',
      sportType: 'Cricket',
      logoUrl: referencedUrl,
    });

    assert.equal(
      await isMediaUrlStillReferenced({ url: referencedUrl, publicId: `local:${referencedFile}` }),
      true
    );
    assert.equal(
      await isMediaUrlStillReferenced({ url: orphanUrl, publicId: `local:${orphanFile}` }),
      false
    );

    // Replacing DP from referencedUrl -> newUrl must NOT delete referencedFile
    await cleanupReplacedMediaUrl({
      prevUrl: referencedUrl,
      nextUrl: 'https://res.cloudinary.com/demo/image/upload/v1/new-dp.jpg',
      resourceType: 'image',
    });
    assert.equal(fs.existsSync(referencedPath), true);

    // Replacing DP from orphanUrl -> newUrl MUST delete orphanFile
    await cleanupReplacedMediaUrl({
      prevUrl: orphanUrl,
      nextUrl: 'https://res.cloudinary.com/demo/image/upload/v1/new-dp.jpg',
      resourceType: 'image',
    });
    assert.equal(fs.existsSync(orphanPath), false);
  });

  it('normalizeBrokenMediaUrlsMigration upgrades http Cloudinary URLs and clears dead blob/data strings', async () => {
    const legacyBlobUser = await User.create({
      name: 'Blob User',
      username: 'blobuser99',
      usernameNormalized: 'blobuser99',
      email: 'blobuser99@example.com',
      passwordHash: 'hash',
      role: 'SPECTATOR',
      avatarUrl: 'blob:http://localhost:3000/dead-blob-url',
    });

    const httpCloudinaryTeam = await Team.create({
      name: 'Legacy Cloudinary XI',
      sportType: 'Football',
      logoUrl: 'http://res.cloudinary.com/demo/image/upload/v1/team-crest.png',
    });

    const academyMixed = await Academy.create({
      name: 'Sunset Cricket Academy',
      description: 'Training center',
      ownerManagerName: 'Coach Raj',
      contactMobile: '+919999999999',
      fullAddress: '123 Main Rd',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      images: [
        { url: 'http://res.cloudinary.com/demo/image/upload/v1/ground.jpg', isPrimary: true },
        { url: 'blob:http://localhost:3000/broken-photo', isPrimary: false },
      ],
    });

    const summary = await normalizeBrokenMediaUrlsMigration();
    assert.ok(summary.normalizedCount >= 3);
    assert.ok(summary.clearedInvalidCount >= 2);

    const refreshedUser = await User.findById(legacyBlobUser._id).lean();
    assert.equal(refreshedUser?.avatarUrl, '');

    const refreshedTeam = await Team.findById(httpCloudinaryTeam._id).lean();
    assert.equal(
      refreshedTeam?.logoUrl,
      'https://res.cloudinary.com/demo/image/upload/v1/team-crest.png'
    );

    const refreshedAcademy = await Academy.findById(academyMixed._id).lean();
    assert.equal(refreshedAcademy?.images?.length, 1);
    assert.equal(
      refreshedAcademy?.images?.[0]?.url,
      'https://res.cloudinary.com/demo/image/upload/v1/ground.jpg'
    );
  });
});

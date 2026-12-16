import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-reels-system-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
const tmpMediaDir = path.join(tmpDir, 'community-media');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
process.env.COMMUNITY_MEDIA_DIR = tmpMediaDir;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_reels_system_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_for_reels_system_12345';
delete process.env.CLOUDINARY_CLOUD_NAME;
delete process.env.CLOUDINARY_API_KEY;
delete process.env.CLOUDINARY_API_SECRET;
delete process.env.CLOUDINARY_URL;
process.env.REELS_ALLOW_LOCAL_FALLBACK = 'true';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../socket/index.ts');
const { User } = await import('../models/User.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const {
  buildCloudinaryReelPlaybackUrl,
  buildCloudinaryReelThumbnailUrl,
  createSignedReelUploadParams,
  isTrustedCloudinaryVideoUrl,
  setCloudinaryUsageTestOverride,
} = await import('../services/cloudinaryService.ts');

const reelRoutes = (await import('../routes/reelRoutes.ts')).default;
const communityRoutes = (await import('../routes/communityRoutes.ts')).default;
const communityMediaRoutes = (await import('../routes/communityMediaRoutes.ts')).default;
const directChatRoutes = (await import('../routes/directChatRoutes.ts')).default;

let server: http.Server;
let originUrl = '';
let baseUrl = '';

async function apiJson(
  method: string,
  route: string,
  token?: string,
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
  return { status: res.status, json, headers: res.headers };
}

describe('MaidanLive Instagram-Style Reels System (Zero Additional Cost)', () => {
  let aliceId = '';
  let aliceToken = '';
  let bobId = '';
  let bobToken = '';

  before(async () => {
    await connectDatabase();

    const app = express();
    app.use(express.json({ limit: '4mb' }));
    app.use('/api', communityMediaRoutes);
    app.use('/api', communityRoutes);
    app.use('/api', reelRoutes);
    app.use('/api', directChatRoutes);

    server = http.createServer(app);
    initSocketServer(server);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as any;
    originUrl = `http://127.0.0.1:${addr.port}`;
    baseUrl = `${originUrl}/api`;

    const pwHash = await bcrypt.hash('Password@123', 10);
    const alice: any = await User.create({
      name: 'Alice Bowler',
      username: 'alice_reels_star',
      usernameNormalized: 'alice_reels_star',
      email: 'alice_reels@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });
    const bob: any = await User.create({
      name: 'Bob Batter',
      username: 'bob_reels_fan',
      usernameNormalized: 'bob_reels_fan',
      email: 'bob_reels@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });

    aliceId = String(alice._id);
    bobId = String(bob._id);
    aliceToken = signAuthToken(alice, 'customer');
    bobToken = signAuthToken(bob, 'customer');
  });

  after(async () => {
    setCloudinaryUsageTestOverride(null);
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('builds progressive Cloudinary MP4 & poster transforms, signs without eager derivatives, and enforces usage cap', async () => {
    process.env.CLOUDINARY_CLOUD_NAME = 'demo-maidan-cloud';
    process.env.CLOUDINARY_API_KEY = 'demo_api_key_123';
    process.env.CLOUDINARY_API_SECRET = 'demo_api_secret_xyz';

    const signed = createSignedReelUploadParams({
      userId: aliceId,
      fileName: 'yorker.mp4',
    });
    assert.equal(signed.cloudName, 'demo-maidan-cloud');
    assert.equal(signed.folder, 'maidanlive/reels');
    assert.ok(signed.signature.length > 10);
    assert.equal((signed as any).apiSecret, undefined);
    assert.equal((signed as any).eager, undefined);

    const rawUrl =
      'https://res.cloudinary.com/demo-maidan-cloud/video/upload/v1700000000/maidanlive/reels/sample_clip.mov';
    assert.equal(isTrustedCloudinaryVideoUrl(rawUrl), true);
    assert.equal(isTrustedCloudinaryVideoUrl('https://evil.example.com/video/upload/x.mp4'), false);

    const stdUrl = buildCloudinaryReelPlaybackUrl(rawUrl, 'standard');
    const ecoUrl = buildCloudinaryReelPlaybackUrl(rawUrl, 'data_saver');
    const thumbUrl = buildCloudinaryReelThumbnailUrl(rawUrl);

    assert.ok(stdUrl.includes('/upload/f_mp4,q_auto:good,vc_auto,w_720,c_limit/'));
    assert.ok(stdUrl.endsWith('.mp4'));
    assert.ok(!stdUrl.includes('.m3u8'));

    assert.ok(ecoUrl.includes('/upload/f_mp4,q_auto:eco,vc_auto,w_480,c_limit/'));
    assert.ok(ecoUrl.endsWith('.mp4'));

    assert.ok(thumbUrl.includes('/upload/so_0.5,f_jpg,q_auto:good,w_720,c_limit/'));
    assert.ok(thumbUrl.endsWith('.jpg'));

    // Test free-tier usage guard at 96% >= 95% threshold
    setCloudinaryUsageTestOverride({
      configured: true,
      available: true,
      plan: 'Free',
      limitReached: true,
      thresholdPercent: 95,
      maxUsedPercent: 96.4,
      storagePercent: 96.4,
      bandwidthPercent: 41.2,
      transformationsPercent: 18.0,
      creditsPercent: 96.4,
      storageUsedBytes: 1000,
      bandwidthUsedBytes: 2000,
      checkedAt: new Date().toISOString(),
    });

    const quotaRes = await apiJson('POST', '/reels/upload-signature', aliceToken, {
      mimeType: 'video/mp4',
      bytes: 1024 * 1024,
      durationSeconds: 12,
      fileName: 'blocked.mp4',
    });
    assert.equal(quotaRes.status, 429);
    assert.equal(quotaRes.json.code, 'CLOUDINARY_QUOTA_EXCEEDED');

    // Verify clean Cloudinary reel creation when usage is healthy
    setCloudinaryUsageTestOverride({
      configured: true,
      available: true,
      plan: 'Free',
      limitReached: false,
      thresholdPercent: 95,
      maxUsedPercent: 24.5,
      storagePercent: 24.5,
      bandwidthPercent: 12.0,
      transformationsPercent: 8.0,
      creditsPercent: 24.5,
      storageUsedBytes: 1000,
      bandwidthUsedBytes: 2000,
      checkedAt: new Date().toISOString(),
    });

    const sigOkRes = await apiJson('POST', '/reels/upload-signature', aliceToken, {
      mimeType: 'video/mp4',
      bytes: 2 * 1024 * 1024,
      durationSeconds: 15,
      fileName: 'healthy.mp4',
    });
    assert.equal(sigOkRes.status, 200);
    assert.equal(sigOkRes.json.mode, 'cloudinary_direct');
    assert.ok(sigOkRes.json.signature);

    const nativeSigRes = await apiJson('POST', '/reels/upload-signature', aliceToken, {
      mimeType: 'video/mp4',
      bytes: 2 * 1024 * 1024,
      durationSeconds: 15,
      fileName: 'native.mp4',
      nativeUpload: true,
    });
    assert.equal(nativeSigRes.status, 200);
    assert.equal(nativeSigRes.json.mode, 'cloudinary_server');
    assert.equal(nativeSigRes.json.uploadUrl, '/api/reels/upload-local');

    const createCloudReel = await apiJson('POST', '/reels', aliceToken, {
      rawUrl,
      publicId: signed.publicId,
      storageProvider: 'cloudinary',
      durationSeconds: 15,
      width: 1080,
      height: 1920,
      bytes: 2 * 1024 * 1024,
      mimeType: 'video/mp4',
      caption: 'Cloudinary Direct 9:16 Reel',
      sportType: 'Cricket',
    });
    assert.equal(createCloudReel.status, 201);
    assert.equal(createCloudReel.json.reel.storageProvider, 'cloudinary');
    assert.equal(createCloudReel.json.reel.aspectRatio, '9:16');
    assert.ok(createCloudReel.json.reel.playbackUrl.includes('f_mp4,q_auto:good,vc_auto,w_720'));
    assert.ok(createCloudReel.json.reel.dataSaverUrl.includes('f_mp4,q_auto:eco,vc_auto,w_480'));
    assert.ok(createCloudReel.json.reel.thumbnailUrl.includes('so_0.5,f_jpg'));

    // Cleanup Cloudinary env vars for local fallback E2E test below
    setCloudinaryUsageTestOverride(null);
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
  });

  it('rejects oversized/invalid-duration Reels, uploads local video with Byte-Range streaming, and streams 206 Partial Content', async () => {
    const cfgRes = await apiJson('GET', '/reels/config', aliceToken);
    assert.equal(cfgRes.status, 200);
    assert.equal(cfgRes.json.cloudinaryConfigured, false);
    assert.equal(cfgRes.json.allowLocalFallback, true);

    const badFormat = await apiJson('POST', '/reels/upload-signature', aliceToken, {
      mimeType: 'image/png',
      bytes: 50000,
      durationSeconds: 10,
      fileName: 'photo.png',
    });
    assert.equal(badFormat.status, 400);

    const tooLong = await apiJson('POST', '/reels/upload-signature', aliceToken, {
      mimeType: 'video/mp4',
      bytes: 50000,
      durationSeconds: 95,
      fileName: 'long.mp4',
    });
    assert.equal(tooLong.status, 400);

    const localSig = await apiJson('POST', '/reels/upload-signature', aliceToken, {
      mimeType: 'video/webm',
      bytes: 4096,
      durationSeconds: 8,
      fileName: 'yorker.webm',
    });
    assert.equal(localSig.status, 200);
    assert.equal(localSig.json.mode, 'local_fallback');

    const form = new FormData();
    const videoBytes = Buffer.from('WEBM_HEADER_SYNTHETIC_STREAM_DATA_FOR_RANGE_TEST_1234567890');
    form.append('file', new Blob([videoBytes], { type: 'video/webm' }), 'yorker.webm');
    form.append('durationSeconds', '8');
    form.append('width', '720');
    form.append('height', '1280');

    const uploadRes = await fetch(`${originUrl}${localSig.json.uploadUrl}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${aliceToken}` },
      body: form,
    });
    assert.equal(uploadRes.status, 201);
    const uploaded: any = await uploadRes.json();
    assert.ok(uploaded.rawUrl.startsWith('/api/community/media/files/'));

    // Verify 206 Byte-Range streaming & immutable Cache-Control
    const rangeRes = await fetch(`${originUrl}${uploaded.playbackUrl}`, {
      headers: { Range: 'bytes=0-15' },
    });
    assert.equal(rangeRes.status, 206);
    assert.ok((rangeRes.headers.get('content-range') || '').startsWith('bytes 0-15/'));
    assert.ok((rangeRes.headers.get('cache-control') || '').includes('max-age=31536000'));
    const partialBuf = Buffer.from(await rangeRes.arrayBuffer());
    assert.equal(partialBuf.length, 16);

    const createdRes = await apiJson('POST', '/reels', aliceToken, {
      rawUrl: uploaded.rawUrl,
      publicId: uploaded.publicId,
      storageProvider: 'local',
      durationSeconds: 8,
      width: 720,
      height: 1280,
      bytes: videoBytes.length,
      mimeType: 'video/webm',
      caption: 'Local fallback vertical Reel',
      sportType: 'Kabaddi',
    });
    assert.equal(createdRes.status, 201);
    assert.equal(createdRes.json.reel.storageProvider, 'local');
  });

  it('supports feed pagination, like/comment/reply/view counters, DM shared_reel card, and owner delete', async () => {
    // Feed should return both reels created so far
    const feedRes = await apiJson('GET', '/reels?limit=1', bobToken);
    assert.equal(feedRes.status, 200);
    assert.equal(feedRes.json.reels.length, 1);
    assert.equal(feedRes.json.hasMore, true);
    assert.ok(feedRes.json.nextCursor);

    const targetReelId = feedRes.json.reels[0].id;

    // Cursor page 2
    const page2Res = await apiJson(
      'GET',
      `/reels?limit=5&cursor=${encodeURIComponent(feedRes.json.nextCursor)}`,
      bobToken
    );
    assert.equal(page2Res.status, 200);
    assert.ok(page2Res.json.reels.length >= 1);

    // Bob likes Reel
    const likeRes = await apiJson('POST', `/reels/${targetReelId}/like`, bobToken);
    assert.equal(likeRes.status, 200);
    assert.equal(likeRes.json.liked, true);
    assert.equal(likeRes.json.likesCount, 1);

    // Bob adds comment & reply
    const c1 = await apiJson('POST', `/reels/${targetReelId}/comments`, bobToken, {
      text: 'Brilliant super tackle!',
    });
    assert.equal(c1.status, 201);
    assert.equal(c1.json.commentsCount, 1);

    const c2 = await apiJson('POST', `/reels/${targetReelId}/comments`, aliceToken, {
      text: 'Thank you!',
      parentCommentId: c1.json.comment.id,
    });
    assert.equal(c2.status, 201);
    assert.equal(c2.json.commentsCount, 2);

    // View dedup within 30s
    const v1 = await apiJson('POST', `/reels/${targetReelId}/view`, bobToken);
    const v2 = await apiJson('POST', `/reels/${targetReelId}/view`, bobToken);
    assert.equal(v1.status, 200);
    assert.equal(v1.json.viewsCount, 1);
    assert.equal(v2.json.viewsCount, 1);

    // Share Reel in Direct Chat
    const convRes = await apiJson('POST', '/messages/conversations/direct', bobToken, {
      targetUserId: aliceId,
    });
    assert.ok(convRes.status === 200 || convRes.status === 201);
    const convId = convRes.json.conversation.id;

    const dmRes = await apiJson(
      'POST',
      `/messages/conversations/${convId}/messages`,
      bobToken,
      {
        messageType: 'shared_reel',
        sharedPayload: { reelId: targetReelId },
      }
    );
    assert.equal(dmRes.status, 201);
    assert.equal(dmRes.json.message.messageType, 'shared_reel');
    assert.equal(dmRes.json.message.sharedPayload.kind, 'reel');
    assert.equal(dmRes.json.message.sharedPayload.reelId, targetReelId);

    // Non-owner cannot delete Reel
    const forbiddenDel = await apiJson('DELETE', `/reels/${targetReelId}`, bobToken);
    assert.equal(forbiddenDel.status, 403);

    // Owner deletes Reel
    const ownerDel = await apiJson('DELETE', `/reels/${targetReelId}`, aliceToken);
    assert.equal(ownerDel.status, 200);
    assert.equal(ownerDel.json.ok, true);

    const afterDel = await apiJson('GET', `/reels/${targetReelId}`, bobToken);
    assert.equal(afterDel.status, 404);
  });

  it('auto-promotes <=15s video posts into Skills with skillId linkage and preserves shared media files on partial delete', async () => {
    const localSig = await apiJson('POST', '/reels/upload-signature', aliceToken, {
      mimeType: 'video/webm',
      bytes: 2048,
      durationSeconds: 15,
      fileName: 'post-skill-15s.webm',
    });
    assert.equal(localSig.status, 200);

    const form = new FormData();
    const videoBytes = Buffer.from('WEBM_HEADER_SYNTHETIC_POST_15S_SKILL_DATA_9876543210');
    form.append('file', new Blob([videoBytes], { type: 'video/webm' }), 'post-skill-15s.webm');
    form.append('durationSeconds', '15');
    form.append('width', '720');
    form.append('height', '1280');

    const uploadRes = await fetch(`${originUrl}${localSig.json.uploadUrl}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${aliceToken}` },
      body: form,
    });
    assert.equal(uploadRes.status, 201);
    const uploaded: any = await uploadRes.json();

    const postRes = await apiJson('POST', '/community/posts', aliceToken, {
      category: 'SPORTS_POST',
      sportType: 'Cricket',
      caption: '15s match yorker drill posted in feed',
      mediaItems: [
        {
          type: 'video',
          url: uploaded.rawUrl,
          publicId: uploaded.publicId,
          durationSeconds: 15,
          width: 720,
          height: 1280,
        },
      ],
    });
    assert.equal(postRes.status, 201);
    const createdPost = postRes.json.post;
    assert.ok(createdPost?.mediaItems?.[0]?.skillId, 'Expected skillId on 15s post video');

    const promotedSkillId = createdPost.mediaItems[0].skillId;

    // Promoted Skill is directly playable via Skills API and appears in Skills feed
    const skillDetail = await apiJson('GET', `/reels/${promotedSkillId}`, bobToken);
    assert.equal(skillDetail.status, 200);
    assert.equal(skillDetail.json.reel.id, promotedSkillId);
    assert.equal(skillDetail.json.reel.sportType, 'Cricket');

    const skillsFeed = await apiJson('GET', '/reels?limit=10', bobToken);
    assert.equal(skillsFeed.status, 200);
    assert.ok(
      skillsFeed.json.reels.some((r: any) => r.id === promotedSkillId),
      'Promoted 15s post video should appear in Skills feed'
    );

    // Deleting the Skill should keep the underlying file alive because the SocialPost still uses it
    const delSkill = await apiJson('DELETE', `/reels/${promotedSkillId}`, aliceToken);
    assert.equal(delSkill.status, 200);

    const fileAfterSkillDelete = await fetch(`${originUrl}${uploaded.rawUrl}`, {
      headers: { Range: 'bytes=0-7' },
    });
    assert.equal(fileAfterSkillDelete.status, 206);
  });
});

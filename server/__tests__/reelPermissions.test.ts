import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-reel-perms-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
const tmpMediaDir = path.join(tmpDir, 'community-media');
fs.mkdirSync(tmpMediaDir, { recursive: true });

process.env.SQLITE_DB_PATH = tmpSqlitePath;
process.env.COMMUNITY_MEDIA_DIR = tmpMediaDir;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_reel_permissions_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_for_reel_permissions_12345';
delete process.env.CLOUDINARY_CLOUD_NAME;
delete process.env.CLOUDINARY_API_KEY;
delete process.env.CLOUDINARY_API_SECRET;
delete process.env.CLOUDINARY_URL;
process.env.REELS_ALLOW_LOCAL_FALLBACK = 'true';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { User } = await import('../models/User.ts');
const { Reel, ReelBookmark, ReelComment } = await import('../models/Reel.ts');
const { canModerateChat, signAuthToken } = await import('../middleware/auth.ts');

const reelRoutes = (await import('../routes/reelRoutes.ts')).default;
const socialModerationRoutes = (await import('../routes/socialModerationRoutes.ts')).default;

const DUMMY_VIDEO_NAME = 'perm_test_clip.mp4';
const DUMMY_VIDEO_URL = `/api/community/media/files/${DUMMY_VIDEO_NAME}`;
const DUMMY_VIDEO_BYTES = Buffer.from('DUMMY_MP4_PAYLOAD_REEL_PERMISSION_TEST_BYTES');
fs.writeFileSync(path.join(tmpMediaDir, DUMMY_VIDEO_NAME), DUMMY_VIDEO_BYTES);

let server: http.Server;
let baseUrl = '';
const originalPath = process.env.PATH;

async function apiRequest(
  method: string,
  route: string,
  token?: string,
  body?: unknown
) {
  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const contentType = res.headers.get('content-type') || '';
  const buffer = Buffer.from(await res.arrayBuffer());
  const text = buffer.toString('utf8');
  let json: any = null;
  if (contentType.includes('application/json')) {
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
  }
  return { status: res.status, contentType, buffer, text, json };
}

async function createTestReel(
  authorUserId: string,
  overrides: Partial<{
    caption: string;
    allowDownload: boolean;
    isHidden: boolean;
    isDeleted: boolean;
    playbackUrl: string;
  }> = {}
) {
  const url = overrides.playbackUrl || DUMMY_VIDEO_URL;
  return Reel.create({
    authorUserId,
    caption: overrides.caption ?? 'Test skill reel',
    sportType: 'Cricket',
    skillTag: 'Yorker',
    language: 'English',
    allowDownload: overrides.allowDownload ?? true,
    playbackUrl: url,
    rawUrl: url,
    storageProvider: 'local',
    mimeType: 'video/mp4',
    bytes: DUMMY_VIDEO_BYTES.length,
    durationSeconds: 10,
    aspectRatio: '9:16',
    uploadStatus: 'UPLOADED',
    processingStatus: 'READY',
    isHidden: overrides.isHidden ?? false,
    isDeleted: overrides.isDeleted ?? false,
  });
}

describe('Reel authorization — moderateChat separation from Reel administration', () => {
  let publicCreator: any;
  let privateCreator: any;
  let superAdmin: any;
  let admin: any;
  let moderator: any;
  let chatOnlyModScorer: any;
  let chatOnlyModSpectator: any;
  let ordinaryUser: any;
  let blockedUser: any;

  let publicCreatorToken = '';
  let privateCreatorToken = '';
  let superAdminToken = '';
  let adminToken = '';
  let moderatorToken = '';
  let chatOnlyModScorerToken = '';
  let chatOnlyModScorerAdminToken = '';
  let chatOnlyModSpectatorToken = '';
  let ordinaryUserToken = '';
  let blockedUserToken = '';

  let publicDownloadableReelId = '';
  let publicNoDownloadReelId = '';
  let privateNoDownloadReelId = '';
  let hiddenReelId = '';
  let publicCommentId = '';

  before(async () => {
    await connectDatabase();

    const app = express();
    app.use(express.json({ limit: '2mb' }));
    app.use('/api', reelRoutes);
    app.use('/api', socialModerationRoutes);

    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as any;
    baseUrl = `http://127.0.0.1:${addr.port}/api`;

    const pwHash = await bcrypt.hash('Password@123', 10);

    const makeUser = (data: Record<string, any>) =>
      User.create({
        passwordHash: pwHash,
        isActive: true,
        isPrivateProfile: false,
        blockedUserIds: [],
        permissions: { moderateChat: false },
        ...data,
      });

    ordinaryUser = await makeUser({
      name: 'Ordinary Viewer',
      username: 'ordinary_viewer',
      usernameNormalized: 'ordinary_viewer',
      email: 'ordinary_viewer@example.com',
      role: 'SPECTATOR',
    });

    blockedUser = await makeUser({
      name: 'Blocked Viewer',
      username: 'blocked_viewer',
      usernameNormalized: 'blocked_viewer',
      email: 'blocked_viewer@example.com',
      role: 'SPECTATOR',
    });

    publicCreator = await makeUser({
      name: 'Public Creator',
      username: 'public_creator',
      usernameNormalized: 'public_creator',
      email: 'public_creator@example.com',
      role: 'SPECTATOR',
      blockedUserIds: [blockedUser._id],
    });

    privateCreator = await makeUser({
      name: 'Private Creator',
      username: 'private_creator',
      usernameNormalized: 'private_creator',
      email: 'private_creator@example.com',
      role: 'SPECTATOR',
      isPrivateProfile: true,
    });

    superAdmin = await makeUser({
      name: 'Super Admin',
      username: 'super_admin_user',
      usernameNormalized: 'super_admin_user',
      email: 'super_admin_user@example.com',
      role: 'SUPER_ADMIN',
    });

    admin = await makeUser({
      name: 'Admin User',
      username: 'admin_user',
      usernameNormalized: 'admin_user',
      email: 'admin_user@example.com',
      role: 'ADMIN',
    });

    moderator = await makeUser({
      name: 'Full Moderator',
      username: 'full_moderator',
      usernameNormalized: 'full_moderator',
      email: 'full_moderator@example.com',
      role: 'MODERATOR',
    });

    chatOnlyModScorer = await makeUser({
      name: 'Chat Mod Scorer',
      username: 'chat_mod_scorer',
      usernameNormalized: 'chat_mod_scorer',
      email: 'chat_mod_scorer@example.com',
      role: 'SCORER',
      permissions: { moderateChat: true },
    });

    chatOnlyModSpectator = await makeUser({
      name: 'Chat Mod Spectator',
      username: 'chat_mod_spectator',
      usernameNormalized: 'chat_mod_spectator',
      email: 'chat_mod_spectator@example.com',
      role: 'SPECTATOR',
      permissions: { moderateChat: true },
    });

    publicCreatorToken = signAuthToken(publicCreator, 'customer');
    privateCreatorToken = signAuthToken(privateCreator, 'customer');
    superAdminToken = signAuthToken(superAdmin, 'customer');
    adminToken = signAuthToken(admin, 'customer');
    moderatorToken = signAuthToken(moderator, 'customer');
    chatOnlyModScorerToken = signAuthToken(chatOnlyModScorer, 'customer');
    chatOnlyModScorerAdminToken = signAuthToken(chatOnlyModScorer, 'admin');
    chatOnlyModSpectatorToken = signAuthToken(chatOnlyModSpectator, 'customer');
    ordinaryUserToken = signAuthToken(ordinaryUser, 'customer');
    blockedUserToken = signAuthToken(blockedUser, 'customer');

    const publicDownloadableReel: any = await createTestReel(String(publicCreator._id), {
      caption: 'Public downloadable reel',
      allowDownload: true,
    });
    const publicNoDownloadReel: any = await createTestReel(String(publicCreator._id), {
      caption: 'Public no-download reel',
      allowDownload: false,
    });
    const privateNoDownloadReel: any = await createTestReel(String(privateCreator._id), {
      caption: 'Private no-download reel',
      allowDownload: false,
    });
    const hiddenReel: any = await createTestReel(String(publicCreator._id), {
      caption: 'Hidden reel',
      allowDownload: true,
      isHidden: true,
    });

    publicDownloadableReelId = String(publicDownloadableReel._id);
    publicNoDownloadReelId = String(publicNoDownloadReel._id);
    privateNoDownloadReelId = String(privateNoDownloadReel._id);
    hiddenReelId = String(hiddenReel._id);

    const comment: any = await ReelComment.create({
      reelId: publicDownloadableReel._id,
      userId: ordinaryUser._id,
      text: 'Nice yorker!',
    });
    publicCommentId = String(comment._id);

    // Save the private reel for all viewers checking GET /reels/saved
    for (const u of [
      superAdmin,
      admin,
      moderator,
      chatOnlyModScorer,
      chatOnlyModSpectator,
      ordinaryUser,
      privateCreator,
    ]) {
      await ReelBookmark.create({
        reelId: privateNoDownloadReel._id,
        userId: u._id,
      });
    }

    // Ensure FFmpeg is unavailable so watermark generation fails deterministically
    process.env.PATH = '';
  });

  after(async () => {
    process.env.PATH = originalPath;
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('Scenario 1: ADMIN retains full Reel admin privileges', async () => {
    const viewPriv = await apiRequest('GET', `/reels/${privateNoDownloadReelId}`, adminToken);
    assert.equal(viewPriv.status, 200);

    const saved = await apiRequest('GET', '/reels/saved', adminToken);
    assert.equal(saved.status, 200);
    assert.ok(saved.json?.reels?.some((r: any) => String(r._id || r.id) === privateNoDownloadReelId));

    const dl = await apiRequest('GET', `/reels/${privateNoDownloadReelId}/download`, adminToken);
    assert.equal(dl.status, 200);
    assert.equal(dl.contentType, 'video/mp4');
    assert.deepEqual(dl.buffer, DUMMY_VIDEO_BYTES);

    const delTarget: any = await createTestReel(String(publicCreator._id), {
      caption: 'Delete by ADMIN',
      playbackUrl: '/api/community/media/files/nonexistent_admin_del.mp4',
    });
    const delRes = await apiRequest('DELETE', `/reels/${String(delTarget._id)}`, adminToken);
    assert.equal(delRes.status, 200);

    const commentTarget: any = await ReelComment.create({
      reelId: publicDownloadableReelId,
      userId: ordinaryUser._id,
      text: 'Admin delete comment',
    });
    const delComment = await apiRequest(
      'DELETE',
      `/reels/${publicDownloadableReelId}/comments/${String(commentTarget._id)}`,
      adminToken
    );
    assert.equal(delComment.status, 200);
  });

  it('Scenario 2: SUPER_ADMIN retains full Reel admin privileges', async () => {
    const viewPriv = await apiRequest('GET', `/reels/${privateNoDownloadReelId}`, superAdminToken);
    assert.equal(viewPriv.status, 200);

    const saved = await apiRequest('GET', '/reels/saved', superAdminToken);
    assert.equal(saved.status, 200);
    assert.ok(saved.json?.reels?.some((r: any) => String(r._id || r.id) === privateNoDownloadReelId));

    const dl = await apiRequest('GET', `/reels/${privateNoDownloadReelId}/download`, superAdminToken);
    assert.equal(dl.status, 200);
    assert.equal(dl.contentType, 'video/mp4');
    assert.deepEqual(dl.buffer, DUMMY_VIDEO_BYTES);

    const delTarget: any = await createTestReel(String(publicCreator._id), {
      caption: 'Delete by SUPER_ADMIN',
      playbackUrl: '/api/community/media/files/nonexistent_super_admin_del.mp4',
    });
    const delRes = await apiRequest('DELETE', `/reels/${String(delTarget._id)}`, superAdminToken);
    assert.equal(delRes.status, 200);
  });

  it('Scenario 3: MODERATOR retains full Reel admin privileges', async () => {
    const viewPriv = await apiRequest('GET', `/reels/${privateNoDownloadReelId}`, moderatorToken);
    assert.equal(viewPriv.status, 200);

    const saved = await apiRequest('GET', '/reels/saved', moderatorToken);
    assert.equal(saved.status, 200);
    assert.ok(saved.json?.reels?.some((r: any) => String(r._id || r.id) === privateNoDownloadReelId));

    const dl = await apiRequest('GET', `/reels/${privateNoDownloadReelId}/download`, moderatorToken);
    assert.equal(dl.status, 200);
    assert.equal(dl.contentType, 'video/mp4');
    assert.deepEqual(dl.buffer, DUMMY_VIDEO_BYTES);

    const delTarget: any = await createTestReel(String(publicCreator._id), {
      caption: 'Delete by MODERATOR',
      playbackUrl: '/api/community/media/files/nonexistent_mod_del.mp4',
    });
    const delRes = await apiRequest('DELETE', `/reels/${String(delTarget._id)}`, moderatorToken);
    assert.equal(delRes.status, 200);
  });

  it('Scenario 4: chat-only moderator cannot bypass allowDownload: false', async () => {
    for (const token of [chatOnlyModScorerToken, chatOnlyModSpectatorToken]) {
      const dl = await apiRequest('GET', `/reels/${publicNoDownloadReelId}/download`, token);
      assert.equal(dl.status, 403);
      assert.match(dl.json?.message || '', /turned off downloads/i);

      const dlPriv = await apiRequest('GET', `/reels/${privateNoDownloadReelId}/download`, token);
      assert.equal(dlPriv.status, 403);
    }
  });

  it('Scenario 5: chat-only moderator cannot access private or hidden Reels via admin bypass', async () => {
    for (const token of [chatOnlyModScorerToken, chatOnlyModSpectatorToken]) {
      const priv = await apiRequest('GET', `/reels/${privateNoDownloadReelId}`, token);
      assert.equal(priv.status, 403);

      const hidden = await apiRequest('GET', `/reels/${hiddenReelId}`, token);
      assert.equal(hidden.status, 404);

      const feed = await apiRequest('GET', '/reels?limit=20', token);
      assert.equal(feed.status, 200);
      const feedIds = (feed.json?.reels || []).map((r: any) => String(r._id || r.id));
      assert.ok(!feedIds.includes(privateNoDownloadReelId));
      assert.ok(!feedIds.includes(hiddenReelId));

      const saved = await apiRequest('GET', '/reels/saved', token);
      assert.equal(saved.status, 200);
      const savedIds = (saved.json?.reels || []).map((r: any) => String(r._id || r.id));
      assert.ok(!savedIds.includes(privateNoDownloadReelId));

      const reportHidden = await apiRequest('POST', '/community/reports', token, {
        targetType: 'reel',
        targetId: hiddenReelId,
        reason: 'SPAM',
      });
      assert.equal(reportHidden.status, 404);
    }
  });

  it("Scenario 6: chat-only moderator cannot delete another creator's Reel or comment", async () => {
    for (const token of [chatOnlyModScorerToken, chatOnlyModSpectatorToken]) {
      const delReel = await apiRequest('DELETE', `/reels/${publicDownloadableReelId}`, token);
      assert.equal(delReel.status, 403);

      const delComment = await apiRequest(
        'DELETE',
        `/reels/${publicDownloadableReelId}/comments/${publicCommentId}`,
        token
      );
      assert.equal(delComment.status, 403);
    }

    const stillExists: any = await Reel.findById(publicDownloadableReelId).lean();
    assert.equal(stillExists?.isDeleted, false);
  });

  it('Scenario 7: chat-only moderator retains chat-moderation permission and admin social reports access', async () => {
    assert.equal(canModerateChat(chatOnlyModScorer), true);
    assert.equal(canModerateChat(ordinaryUser), false);

    const reportsRes = await apiRequest(
      'GET',
      '/admin/social/reports',
      chatOnlyModScorerAdminToken
    );
    assert.equal(reportsRes.status, 200);
    assert.ok(Array.isArray(reportsRes.json?.reports));

    const ordinaryReportsRes = await apiRequest('GET', '/admin/social/reports', ordinaryUserToken);
    assert.equal(ordinaryReportsRes.status, 403);
  });

  it('Scenario 8: Reel creator retains creator-specific permissions', async () => {
    const ownPriv = await apiRequest('GET', `/reels/${privateNoDownloadReelId}`, privateCreatorToken);
    assert.equal(ownPriv.status, 200);

    const ownSaved = await apiRequest('GET', '/reels/saved', privateCreatorToken);
    assert.equal(ownSaved.status, 200);
    assert.ok(
      ownSaved.json?.reels?.some((r: any) => String(r._id || r.id) === privateNoDownloadReelId)
    );

    const ownDl = await apiRequest(
      'GET',
      `/reels/${privateNoDownloadReelId}/download`,
      privateCreatorToken
    );
    assert.equal(ownDl.status, 200);
    assert.equal(ownDl.contentType, 'video/mp4');
    assert.deepEqual(ownDl.buffer, DUMMY_VIDEO_BYTES);

    const delTarget: any = await createTestReel(String(publicCreator._id), {
      caption: 'Delete by creator',
      playbackUrl: '/api/community/media/files/nonexistent_creator_del.mp4',
    });
    const ownDel = await apiRequest('DELETE', `/reels/${String(delTarget._id)}`, publicCreatorToken);
    assert.equal(ownDel.status, 200);
  });

  it('Scenario 9: ordinary and blocked users retain existing access restrictions', async () => {
    const priv = await apiRequest('GET', `/reels/${privateNoDownloadReelId}`, ordinaryUserToken);
    assert.equal(priv.status, 403);

    const hidden = await apiRequest('GET', `/reels/${hiddenReelId}`, ordinaryUserToken);
    assert.equal(hidden.status, 404);

    const blockedView = await apiRequest('GET', `/reels/${publicDownloadableReelId}`, blockedUserToken);
    assert.equal(blockedView.status, 403);

    const noDl = await apiRequest('GET', `/reels/${publicNoDownloadReelId}/download`, ordinaryUserToken);
    assert.equal(noDl.status, 403);

    const delReel = await apiRequest('DELETE', `/reels/${publicDownloadableReelId}`, ordinaryUserToken);
    assert.equal(delReel.status, 403);

    const saved = await apiRequest('GET', '/reels/saved', ordinaryUserToken);
    assert.equal(saved.status, 200);
    assert.ok(
      !(saved.json?.reels || []).some((r: any) => String(r._id || r.id) === privateNoDownloadReelId)
    );
  });

  it('Scenario 10: watermark failure returns HTTP 503 JSON without leaking bytes or paths to ordinary users and chat-only moderators', async () => {
    for (const token of [ordinaryUserToken, chatOnlyModScorerToken, chatOnlyModSpectatorToken]) {
      const dl = await apiRequest('GET', `/reels/${publicDownloadableReelId}/download`, token);
      assert.equal(dl.status, 503);
      assert.ok(dl.contentType.includes('application/json'));
      assert.ok(!dl.buffer.includes(DUMMY_VIDEO_BYTES));
      assert.ok(!/ffmpeg|enoent|\/tmp|\/usr|stack/i.test(dl.text));
      assert.match(dl.json?.message || '', /temporarily unavailable/i);
    }

    // Confirm creator still receives fallback bytes under identical watermark failure
    const creatorDl = await apiRequest(
      'GET',
      `/reels/${publicDownloadableReelId}/download`,
      publicCreatorToken
    );
    assert.equal(creatorDl.status, 200);
    assert.deepEqual(creatorDl.buffer, DUMMY_VIDEO_BYTES);
  });
});

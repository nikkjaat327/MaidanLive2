import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';
import { io as ioClient, type Socket as ClientSocket } from 'socket.io-client';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-batch5-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
const tmpMediaDir = path.join(tmpDir, 'community-media');
fs.mkdirSync(tmpMediaDir, { recursive: true });

process.env.SQLITE_DB_PATH = tmpSqlitePath;
process.env.COMMUNITY_MEDIA_DIR = tmpMediaDir;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_batch5_stability_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_for_batch5_stability_12345';
delete process.env.CLOUDINARY_CLOUD_NAME;
delete process.env.CLOUDINARY_API_KEY;
delete process.env.CLOUDINARY_API_SECRET;
delete process.env.CLOUDINARY_URL;
process.env.REELS_ALLOW_LOCAL_FALLBACK = 'true';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { User } = await import('../models/User.ts');
const { SocialPost } = await import('../models/SocialPost.ts');
const { PostLike, PostBookmark } = await import('../models/PostEngagement.ts');
const { PostComment } = await import('../models/PostComment.ts');
const { Reel, ReelComment, ReelCommentLike } = await import('../models/Reel.ts');
const { ContentReport } = await import('../models/ContentReport.ts');
const { Notification } = await import('../models/Notification.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const { initSocketServer, closeSocketServer } = await import('../socket/index.ts');

const communityRoutes = (await import('../routes/communityRoutes.ts')).default;
const reelRoutes = (await import('../routes/reelRoutes.ts')).default;
const socialModerationRoutes = (await import('../routes/socialModerationRoutes.ts')).default;

const DUMMY_VIDEO_NAME = 'batch5_clip.mp4';
const DUMMY_VIDEO_URL = `/api/community/media/files/${DUMMY_VIDEO_NAME}`;
fs.writeFileSync(path.join(tmpMediaDir, DUMMY_VIDEO_NAME), Buffer.from('BATCH5_MP4_PAYLOAD'));

let server: http.Server;
let baseUrl = '';
let socketOrigin = '';
let clientSocket: ClientSocket | null = null;
const receivedEvents: Array<{ event: string; payload: any }> = [];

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
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, text, json };
}

async function waitForEvent(
  eventName: string,
  predicate: (payload: any) => boolean,
  timeoutMs = 2000
): Promise<any> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const match = receivedEvents.find((e) => e.event === eventName && predicate(e.payload));
    if (match) return match.payload;
    await new Promise((r) => setTimeout(r, 25));
  }
  return null;
}

describe('Batch 5 — Interaction stability, race conditions, Socket.IO & comment permissions', () => {
  let postOwner: any;
  let otherCreator: any;
  let commenter: any;
  let bystander: any;
  let privateCreator: any;
  let admin: any;
  let superAdmin: any;
  let moderator: any;
  let chatOnlyMod: any;

  let postOwnerToken = '';
  let otherCreatorToken = '';
  let commenterToken = '';
  let bystanderToken = '';
  let privateCreatorToken = '';
  let adminToken = '';
  let superAdminToken = '';
  let moderatorToken = '';
  let chatOnlyModToken = '';

  let publicPostId = '';
  let otherPostId = '';
  let hiddenPostId = '';
  let privatePostId = '';

  let publicReelId = '';
  let otherReelId = '';
  let hiddenReelId = '';
  let privateReelId = '';

  before(async () => {
    await connectDatabase();

    const app = express();
    app.use(express.json({ limit: '2mb' }));
    app.use('/api', communityRoutes);
    app.use('/api', reelRoutes);
    app.use('/api', socialModerationRoutes);

    server = http.createServer(app);
    initSocketServer(server);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as any;
    socketOrigin = `http://127.0.0.1:${addr.port}`;
    baseUrl = `${socketOrigin}/api`;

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

    postOwner = await makeUser({
      name: 'Post Owner',
      username: 'b5_post_owner',
      usernameNormalized: 'b5_post_owner',
      email: 'b5_post_owner@example.com',
      role: 'SPECTATOR',
    });
    otherCreator = await makeUser({
      name: 'Other Creator',
      username: 'b5_other_creator',
      usernameNormalized: 'b5_other_creator',
      email: 'b5_other_creator@example.com',
      role: 'SPECTATOR',
    });
    commenter = await makeUser({
      name: 'Commenter User',
      username: 'b5_commenter',
      usernameNormalized: 'b5_commenter',
      email: 'b5_commenter@example.com',
      role: 'SPECTATOR',
    });
    bystander = await makeUser({
      name: 'Bystander User',
      username: 'b5_bystander',
      usernameNormalized: 'b5_bystander',
      email: 'b5_bystander@example.com',
      role: 'SPECTATOR',
    });
    privateCreator = await makeUser({
      name: 'Private Creator',
      username: 'b5_private_creator',
      usernameNormalized: 'b5_private_creator',
      email: 'b5_private_creator@example.com',
      role: 'SPECTATOR',
      isPrivateProfile: true,
    });
    admin = await makeUser({
      name: 'Admin',
      username: 'b5_admin',
      usernameNormalized: 'b5_admin',
      email: 'b5_admin@example.com',
      role: 'ADMIN',
    });
    superAdmin = await makeUser({
      name: 'Super Admin',
      username: 'b5_super_admin',
      usernameNormalized: 'b5_super_admin',
      email: 'b5_super_admin@example.com',
      role: 'SUPER_ADMIN',
    });
    moderator = await makeUser({
      name: 'Moderator',
      username: 'b5_moderator',
      usernameNormalized: 'b5_moderator',
      email: 'b5_moderator@example.com',
      role: 'MODERATOR',
    });
    chatOnlyMod = await makeUser({
      name: 'Chat Mod',
      username: 'b5_chat_mod',
      usernameNormalized: 'b5_chat_mod',
      email: 'b5_chat_mod@example.com',
      role: 'SCORER',
      permissions: { moderateChat: true },
    });

    postOwnerToken = signAuthToken(postOwner, 'customer');
    otherCreatorToken = signAuthToken(otherCreator, 'customer');
    commenterToken = signAuthToken(commenter, 'customer');
    bystanderToken = signAuthToken(bystander, 'customer');
    privateCreatorToken = signAuthToken(privateCreator, 'customer');
    adminToken = signAuthToken(admin, 'customer');
    superAdminToken = signAuthToken(superAdmin, 'customer');
    moderatorToken = signAuthToken(moderator, 'customer');
    chatOnlyModToken = signAuthToken(chatOnlyMod, 'customer');

    const createPost = (authorUserId: any, overrides: Record<string, any> = {}) =>
      SocialPost.create({
        authorUserId,
        caption: 'Batch 5 test post',
        sportType: 'Cricket',
        approvalStatus: 'APPROVED',
        isHidden: false,
        isDeleted: false,
        likesCount: 0,
        bookmarksCount: 0,
        commentsCount: 0,
        ...overrides,
      });

    const createReel = (authorUserId: any, overrides: Record<string, any> = {}) =>
      Reel.create({
        authorUserId,
        caption: 'Batch 5 test reel',
        sportType: 'Cricket',
        skillTag: 'Sweep',
        language: 'English',
        allowDownload: true,
        playbackUrl: DUMMY_VIDEO_URL,
        rawUrl: DUMMY_VIDEO_URL,
        storageProvider: 'local',
        mimeType: 'video/mp4',
        bytes: 18,
        durationSeconds: 8,
        aspectRatio: '9:16',
        uploadStatus: 'UPLOADED',
        processingStatus: 'READY',
        isHidden: false,
        isDeleted: false,
        ...overrides,
      });

    publicPostId = String((await createPost(postOwner._id))._id);
    otherPostId = String((await createPost(otherCreator._id))._id);
    hiddenPostId = String((await createPost(postOwner._id, { isHidden: true }))._id);
    privatePostId = String((await createPost(privateCreator._id))._id);

    publicReelId = String((await createReel(postOwner._id))._id);
    otherReelId = String((await createReel(otherCreator._id))._id);
    hiddenReelId = String((await createReel(postOwner._id, { isHidden: true }))._id);
    privateReelId = String((await createReel(privateCreator._id))._id);

    clientSocket = ioClient(socketOrigin, {
      transports: ['websocket'],
      auth: { token: bystanderToken },
    });
    for (const evt of [
      'community:post:liked',
      'community:post:bookmarked',
      'community:post:commented',
      'community:reel:commented',
    ]) {
      clientSocket.on(evt, (payload: any) => {
        receivedEvents.push({ event: evt, payload });
      });
    }
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Socket connect timeout')), 4000);
      clientSocket!.once('connect', () => {
        clearTimeout(timer);
        clientSocket!.emit('community:join');
        setTimeout(resolve, 100);
      });
    });
  });

  after(async () => {
    if (clientSocket) {
      clientSocket.disconnect();
      clientSocket = null;
    }
    await closeSocketServer();
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('1. Concurrent duplicate post like & bookmark requests succeed cleanly with accurate counts and socket version', async () => {
    const likeResponses = await Promise.all(
      Array.from({ length: 5 }, () =>
        apiRequest('POST', `/community/posts/${publicPostId}/like`, commenterToken)
      )
    );
    for (const res of likeResponses) {
      assert.equal(res.status, 200, `Expected 200 on concurrent like, got ${res.status}: ${res.text}`);
    }
    const dbLikes = await PostLike.countDocuments({ postId: publicPostId });
    const postAfterLike: any = await SocialPost.findById(publicPostId).lean();
    assert.equal(postAfterLike.likesCount, dbLikes);

    const likeEvt = await waitForEvent(
      'community:post:liked',
      (p) => p?.postId === publicPostId && typeof p?.version === 'number'
    );
    assert.ok(likeEvt, 'Expected community:post:liked socket event with numeric version');

    const bmResponses = await Promise.all(
      Array.from({ length: 5 }, () =>
        apiRequest('POST', `/community/posts/${publicPostId}/bookmark`, commenterToken)
      )
    );
    for (const res of bmResponses) {
      assert.equal(res.status, 200, `Expected 200 on concurrent bookmark, got ${res.status}: ${res.text}`);
    }
    const dbBms = await PostBookmark.countDocuments({ postId: publicPostId });
    const postAfterBm: any = await SocialPost.findById(publicPostId).lean();
    assert.equal(postAfterBm.bookmarksCount, dbBms);

    const bmEvt = await waitForEvent(
      'community:post:bookmarked',
      (p) => p?.postId === publicPostId && typeof p?.version === 'number'
    );
    assert.ok(bmEvt, 'Expected community:post:bookmarked socket event with numeric version');
  });

  it('2. Concurrent duplicate reel comment like requests succeed cleanly with consistent likesCount', async () => {
    const created = await apiRequest('POST', `/reels/${publicReelId}/comments`, commenterToken, {
      text: 'Comment for concurrent like test',
    });
    assert.equal(created.status, 201);
    const commentId = String(created.json?.comment?.id);
    assert.ok(commentId);

    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        apiRequest('POST', `/reels/${publicReelId}/comments/${commentId}/like`, bystanderToken)
      )
    );
    for (const res of responses) {
      assert.equal(res.status, 200, `Expected 200 on concurrent reel comment like, got ${res.status}: ${res.text}`);
    }
    const dbLikes = await ReelCommentLike.countDocuments({ commentId });
    const commentDoc: any = await ReelComment.findById(commentId).lean();
    assert.equal(commentDoc.likesCount, dbLikes);
  });

  it('3. POST /reels/:id/comments returns and emits full comment payload + numeric version', async () => {
    const created = await apiRequest('POST', `/reels/${publicReelId}/comments`, commenterToken, {
      text: 'Clean cover drive timing!',
    });
    assert.equal(created.status, 201);
    const commentId = String(created.json?.comment?.id);
    assert.ok(commentId);

    const evt = await waitForEvent(
      'community:reel:commented',
      (p) => p?.reelId === publicReelId && p?.comment?.id === commentId
    );
    assert.ok(evt, 'Expected community:reel:commented socket event with comment payload');
    assert.equal(evt.comment.text, 'Clean cover drive timing!');
    assert.equal(typeof evt.version, 'number');
    assert.ok(evt.version > 0);
  });

  it('4. POST /community/posts/:id/comments rejects parentCommentId from a different post (404)', async () => {
    const otherCommentRes = await apiRequest(
      'POST',
      `/community/posts/${otherPostId}/comments`,
      commenterToken,
      { text: 'Comment on other post' }
    );
    assert.equal(otherCommentRes.status, 201);
    const otherCommentId = String(otherCommentRes.json?.comment?.id);

    const crossPostReply = await apiRequest(
      'POST',
      `/community/posts/${publicPostId}/comments`,
      bystanderToken,
      { text: 'Cross-post hijack reply', parentCommentId: otherCommentId }
    );
    assert.equal(crossPostReply.status, 404);
  });

  it('5. Post comment ownership authorization, cascading reply delete & notification cleanup', async () => {
    const parentRes = await apiRequest(
      'POST',
      `/community/posts/${publicPostId}/comments`,
      commenterToken,
      { text: 'Parent comment for cascade' }
    );
    assert.equal(parentRes.status, 201);
    const parentId = String(parentRes.json?.comment?.id);

    const replyRes = await apiRequest(
      'POST',
      `/community/posts/${publicPostId}/comments`,
      bystanderToken,
      { text: 'Child reply under parent', parentCommentId: parentId }
    );
    assert.equal(replyRes.status, 201);
    const replyId = String(replyRes.json?.comment?.id);

    // Wait briefly for fire-and-forget notification writes
    await new Promise((r) => setTimeout(r, 100));

    // Unrelated user cannot delete commenter's comment
    const bystanderDel = await apiRequest(
      'DELETE',
      `/community/posts/${publicPostId}/comments/${parentId}`,
      bystanderToken
    );
    assert.equal(bystanderDel.status, 403);

    // Different post's owner cannot delete comment on publicPostId
    const otherOwnerDel = await apiRequest(
      'DELETE',
      `/community/posts/${publicPostId}/comments/${parentId}`,
      otherCreatorToken
    );
    assert.equal(otherOwnerDel.status, 403);

    // Post owner CAN delete any comment on their own post, cascading replies & cleaning notifications
    const ownerDel = await apiRequest(
      'DELETE',
      `/community/posts/${publicPostId}/comments/${parentId}`,
      postOwnerToken
    );
    assert.equal(ownerDel.status, 200);
    assert.ok(ownerDel.json?.deletedCommentIds?.includes(parentId));
    assert.ok(ownerDel.json?.deletedCommentIds?.includes(replyId));

    const activeCount = await PostComment.countDocuments({
      postId: publicPostId,
      isDeleted: { $ne: true },
      isHidden: { $ne: true },
    });
    const postDoc: any = await SocialPost.findById(publicPostId).lean();
    assert.equal(postDoc.commentsCount, activeCount);

    const staleNotifs = await Notification.countDocuments({
      dedupeKey: { $regex: `^(post-comment|comment-reply|comment-mention)-(${parentId}|${replyId})-` },
    });
    assert.equal(staleNotifs, 0);

    // Comment author can delete their own comment on another post
    const ownCommentRes = await apiRequest(
      'POST',
      `/community/posts/${otherPostId}/comments`,
      commenterToken,
      { text: 'Self-deletable comment' }
    );
    assert.equal(ownCommentRes.status, 201);
    const ownCommentId = String(ownCommentRes.json?.comment?.id);
    const selfDel = await apiRequest(
      'DELETE',
      `/community/posts/${otherPostId}/comments/${ownCommentId}`,
      commenterToken
    );
    assert.equal(selfDel.status, 200);
  });

  it('6. Reel comment authorization: chat-only moderator denied (403); creator, author & ADMIN/SUPER_ADMIN/MODERATOR allowed (200)', async () => {
    const makeComment = async (text: string) => {
      const r = await apiRequest('POST', `/reels/${publicReelId}/comments`, commenterToken, { text });
      assert.equal(r.status, 201);
      return String(r.json?.comment?.id);
    };

    const targetId = await makeComment('Auth matrix comment');

    // Bystander, other creator, and chat-only moderator must be denied
    assert.equal(
      (await apiRequest('DELETE', `/reels/${publicReelId}/comments/${targetId}`, bystanderToken)).status,
      403
    );
    assert.equal(
      (await apiRequest('DELETE', `/reels/${publicReelId}/comments/${targetId}`, otherCreatorToken)).status,
      403
    );
    assert.equal(
      (await apiRequest('DELETE', `/reels/${publicReelId}/comments/${targetId}`, chatOnlyModToken)).status,
      403
    );

    // Author deletes own comment
    assert.equal(
      (await apiRequest('DELETE', `/reels/${publicReelId}/comments/${targetId}`, commenterToken)).status,
      200
    );

    // Reel owner deletes another user's comment on own reel
    const ownerTargetId = await makeComment('Owner deletes this');
    assert.equal(
      (await apiRequest('DELETE', `/reels/${publicReelId}/comments/${ownerTargetId}`, postOwnerToken)).status,
      200
    );

    // ADMIN, SUPER_ADMIN, MODERATOR can delete
    for (const [label, token] of [
      ['ADMIN', adminToken],
      ['SUPER_ADMIN', superAdminToken],
      ['MODERATOR', moderatorToken],
    ] as const) {
      const id = await makeComment(`${label} deletes this`);
      const del = await apiRequest('DELETE', `/reels/${publicReelId}/comments/${id}`, token);
      assert.equal(del.status, 200, `${label} should be able to delete reel comment`);
    }
  });

  it('7. Content-owner comment & reel_comment reporting records contentOwnerUserId, deduplicates & blocks hidden/private targets', async () => {
    // Public post comment report by post owner
    const postCommentRes = await apiRequest(
      'POST',
      `/community/posts/${publicPostId}/comments`,
      commenterToken,
      { text: 'Reportable post comment' }
    );
    assert.equal(postCommentRes.status, 201);
    const reportablePostCommentId = String(postCommentRes.json?.comment?.id);

    const firstPostReport = await apiRequest('POST', '/community/reports', postOwnerToken, {
      targetType: 'comment',
      targetId: reportablePostCommentId,
      reason: 'HARASSMENT',
      details: 'Owner reporting abusive comment',
    });
    assert.equal(firstPostReport.status, 201);
    const postReportDoc: any = await ContentReport.findById(firstPostReport.json?.report?.id).lean();
    assert.equal(postReportDoc?.contextSnapshot?.contentOwnerUserId, String(postOwner._id));

    // Duplicate open report deduplicates with 200
    const dupPostReport = await apiRequest('POST', '/community/reports', postOwnerToken, {
      targetType: 'comment',
      targetId: reportablePostCommentId,
      reason: 'HARASSMENT',
    });
    assert.equal(dupPostReport.status, 200);

    // Public reel comment report by reel owner
    const reelCommentRes = await apiRequest(
      'POST',
      `/reels/${publicReelId}/comments`,
      commenterToken,
      { text: 'Reportable reel comment' }
    );
    assert.equal(reelCommentRes.status, 201);
    const reportableReelCommentId = String(reelCommentRes.json?.comment?.id);

    const firstReelReport = await apiRequest('POST', '/community/reports', postOwnerToken, {
      targetType: 'reel_comment',
      targetId: reportableReelCommentId,
      reason: 'SPAM',
    });
    assert.equal(firstReelReport.status, 201);
    const reelReportDoc: any = await ContentReport.findById(firstReelReport.json?.report?.id).lean();
    assert.equal(reelReportDoc?.contextSnapshot?.contentOwnerUserId, String(postOwner._id));

    // Duplicate open reel_comment report deduplicates with 200
    const dupReelReport = await apiRequest('POST', '/community/reports', postOwnerToken, {
      targetType: 'reel_comment',
      targetId: reportableReelCommentId,
      reason: 'SPAM',
    });
    assert.equal(dupReelReport.status, 200);

    // Hidden post cannot be reported
    const hiddenPostReport = await apiRequest('POST', '/community/reports', bystanderToken, {
      targetType: 'post',
      targetId: hiddenPostId,
      reason: 'SPAM',
    });
    assert.equal(hiddenPostReport.status, 404);

    // Comments on hidden/private posts and reels cannot be reported by unrelated viewers
    const hiddenPostComment: any = await PostComment.create({
      postId: hiddenPostId,
      userId: commenter._id,
      text: 'Comment on hidden post',
    });
    assert.equal(
      (
        await apiRequest('POST', '/community/reports', bystanderToken, {
          targetType: 'comment',
          targetId: String(hiddenPostComment._id),
          reason: 'SPAM',
        })
      ).status,
      404
    );

    const privatePostComment: any = await PostComment.create({
      postId: privatePostId,
      userId: commenter._id,
      text: 'Comment on private post',
    });
    assert.equal(
      (
        await apiRequest('POST', '/community/reports', bystanderToken, {
          targetType: 'comment',
          targetId: String(privatePostComment._id),
          reason: 'SPAM',
        })
      ).status,
      403
    );

    const hiddenReelComment: any = await ReelComment.create({
      reelId: hiddenReelId,
      userId: commenter._id,
      text: 'Comment on hidden reel',
    });
    assert.equal(
      (
        await apiRequest('POST', '/community/reports', bystanderToken, {
          targetType: 'reel_comment',
          targetId: String(hiddenReelComment._id),
          reason: 'SPAM',
        })
      ).status,
      404
    );

    const privateReelComment: any = await ReelComment.create({
      reelId: privateReelId,
      userId: commenter._id,
      text: 'Comment on private reel',
    });
    assert.equal(
      (
        await apiRequest('POST', '/community/reports', bystanderToken, {
          targetType: 'reel_comment',
          targetId: String(privateReelComment._id),
          reason: 'SPAM',
        })
      ).status,
      403
    );

    // Confirm private creator CAN report a comment on their own private reel
    const ownPrivateReport = await apiRequest('POST', '/community/reports', privateCreatorToken, {
      targetType: 'reel_comment',
      targetId: String(privateReelComment._id),
      reason: 'HARASSMENT',
    });
    assert.equal(ownPrivateReport.status, 201);
  });
});

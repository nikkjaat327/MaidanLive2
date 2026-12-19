import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-community-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_community_social_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_community_social_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../socket/index.ts');
const { User } = await import('../models/User.ts');
const { Team } = await import('../models/Team.ts');
const { Huddle } = await import('../models/Huddle.ts');
const { Notification } = await import('../models/Notification.ts');
const { PlayerMatchStat } = await import('../models/PlayerMatchStat.ts');
const { PlayerProfile } = await import('../models/PlayerProfile.ts');
const { TeamMembership } = await import('../models/TeamSocial.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const {
  ensureExistingUsernames,
  generateUsernameSuggestions,
  validateUsernameFormat,
} = await import('../utils/username.ts');
const { validateShortVideoDuration } = await import('../utils/videoDuration.ts');
const {
  cleanupRemovedOrReplacedMediaItems,
  extractCloudinaryMetaFromUrl,
  resolveCommunityMediaDir,
  storeCommunityMediaBuffer,
} = await import('../services/communityMediaStorage.ts');
const { runHuddleExpirationCleanup } = await import('../services/huddleCleanupWorker.ts');

const authRoutes = (await import('../routes/authRoutes.ts')).default;
const communityRoutes = (await import('../routes/communityRoutes.ts')).default;
const huddleRoutes = (await import('../routes/huddleRoutes.ts')).default;
const socialProfileRoutes = (await import('../routes/socialProfileRoutes.ts')).default;
const directChatRoutes = (await import('../routes/directChatRoutes.ts')).default;
const teamSocialRoutes = (await import('../routes/teamSocialRoutes.ts')).default;
const socialModerationRoutes = (await import('../routes/socialModerationRoutes.ts')).default;
const entityRoutes = (await import('../routes/entityRoutes.ts')).default;

let server: http.Server;
let baseUrl = '';

function buildSyntheticMp4WithDuration(durationSec: number): Buffer {
  // Construct minimal ftyp + moov -> mvhd (version 0, timescale=1000, duration=durationSec*1000)
  const ftyp = Buffer.from([
    0x00, 0x00, 0x00, 0x10,
    0x66, 0x74, 0x79, 0x70, // 'ftyp'
    0x69, 0x73, 0x6f, 0x6d, // 'isom'
    0x00, 0x00, 0x02, 0x00,
  ]);
  const mvhdPayloadSize = 100;
  const mvhd = Buffer.alloc(8 + mvhdPayloadSize);
  mvhd.writeUInt32BE(8 + mvhdPayloadSize, 0);
  mvhd.write('mvhd', 4, 'ascii');
  mvhd.writeUInt8(0, 8); // version 0
  mvhd.writeUInt32BE(1000, 8 + 12); // timescale
  mvhd.writeUInt32BE(Math.round(durationSec * 1000), 8 + 16); // duration

  const moov = Buffer.alloc(8 + mvhd.length);
  moov.writeUInt32BE(8 + mvhd.length, 0);
  moov.write('moov', 4, 'ascii');
  mvhd.copy(moov, 8);

  return Buffer.concat([ftyp, moov]);
}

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
  return { status: res.status, json };
}

describe('MaidanLive Community, Huddles, DMs, Team Invites & Moderation', () => {
  let aliceId = '';
  let aliceToken = '';
  let bobId = '';
  let bobToken = '';
  let charlieId = '';
  let charlieToken = '';
  let adminToken = '';

  before(async () => {
    await connectDatabase();

    const app = express();
    app.use(express.json({ limit: '4mb' }));
    app.use('/api/auth', authRoutes);
    app.use('/api', teamSocialRoutes);
    app.use('/api', communityRoutes);
    app.use('/api', huddleRoutes);
    app.use('/api', socialProfileRoutes);
    app.use('/api', directChatRoutes);
    app.use('/api', socialModerationRoutes);
    app.use('/api', entityRoutes);

    server = http.createServer(app);
    initSocketServer(server);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as any;
    baseUrl = `http://127.0.0.1:${addr.port}/api`;

    const pwHash = await bcrypt.hash('Password@123', 10);
    const alice: any = await User.create({
      name: 'Alice Captain',
      username: 'alice_cap',
      usernameNormalized: 'alice_cap',
      email: 'alice@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });
    const bob: any = await User.create({
      name: 'Bob Striker',
      username: 'bob.striker',
      usernameNormalized: 'bob.striker',
      email: 'bob@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      chatPrivacy: 'mutuals',
      isActive: true,
    });
    const charlie: any = await User.create({
      name: 'Charlie Legacy',
      email: 'charlie@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });
    const admin: any = await User.create({
      name: 'Mod Admin',
      username: 'mod_admin_one',
      usernameNormalized: 'mod_admin_one',
      email: 'modadmin@example.com',
      passwordHash: pwHash,
      role: 'ADMIN',
      permissions: { moderateChat: true },
      isActive: true,
    });

    aliceId = String(alice._id);
    bobId = String(bob._id);
    charlieId = String(charlie._id);

    aliceToken = signAuthToken(alice, 'customer');
    bobToken = signAuthToken(bob, 'customer');
    charlieToken = signAuthToken(charlie, 'customer');
    adminToken = signAuthToken(admin, 'admin');
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('validates usernames, enforces unique registration, backfills legacy accounts, and supports @username login', async () => {
    assert.equal(validateUsernameFormat('rohit.sharma_45').valid, true);
    assert.equal(validateUsernameFormat('ab').valid, false);
    assert.equal(validateUsernameFormat('admin').valid, false);

    // Backfill charlie who had no username
    const updatedCount = await ensureExistingUsernames();
    assert.ok(updatedCount >= 1);
    const charlieAfter: any = await User.findById(charlieId).lean();
    assert.ok(charlieAfter.username && charlieAfter.username.length >= 3);

    // Register requires valid unique username
    const badReg = await apiJson('POST', '/auth/register', undefined, {
      name: 'No Username',
      email: 'nouser@example.com',
      password: 'Password@123',
    });
    assert.equal(badReg.status, 400);

    const dupReg = await apiJson('POST', '/auth/register', undefined, {
      name: 'Duplicate Handle',
      username: 'ALICE_CAP',
      email: 'dup@example.com',
      password: 'Password@123',
    });
    assert.equal(dupReg.status, 409);

    const okReg = await apiJson('POST', '/auth/register', undefined, {
      name: 'Virat Tester',
      username: 'virat.test18',
      email: 'virat18@example.com',
      password: 'Password@123',
    });
    assert.equal(okReg.status, 201);
    assert.equal(okReg.json.user.username, 'virat.test18');

    // Login using @username
    const loginHandle = await apiJson('POST', '/auth/login', undefined, {
      identifier: '@virat.test18',
      password: 'Password@123',
    });
    assert.equal(loginHandle.status, 200);
    assert.equal(loginHandle.json.user.username, 'virat.test18');
  });

  it('enforces <=15s video container duration and emits follower notification on new update', async () => {
    const validMp4 = buildSyntheticMp4WithDuration(12.5);
    const tooLongMp4 = buildSyntheticMp4WithDuration(19.0);
    assert.equal(validateShortVideoDuration({ buffer: validMp4, mimeType: 'video/mp4' }).ok, true);
    assert.equal(validateShortVideoDuration({ buffer: tooLongMp4, mimeType: 'video/mp4' }).ok, false);

    // Bob follows Alice
    const folRes = await apiJson('POST', `/community/users/${aliceId}/follow`, bobToken);
    assert.equal(folRes.status, 200);
    assert.equal(folRes.json.followStatus, 'ACCEPTED');

    // Reject post with >15s video durationSeconds
    const longPostRes = await apiJson('POST', '/community/posts', aliceToken, {
      category: 'MATCH_MEDIA',
      caption: 'Too long clip',
      mediaItems: [{ type: 'video', url: 'https://example.com/long.mp4', durationSeconds: 22 }],
    });
    assert.equal(longPostRes.status, 400);

    // Valid post publishes live immediately in APPROVED state and notifies followers/mentioned users
    const postRes = await apiJson('POST', '/community/posts', aliceToken, {
      category: 'SPORTS_POST',
      sportType: 'Cricket',
      caption: 'Net session done @bob.striker!',
      mediaItems: [{ type: 'video', url: 'https://example.com/short.mp4', durationSeconds: 10 }],
    });
    assert.equal(postRes.status, 201);
    assert.equal(postRes.json.post.approvalStatus, 'APPROVED');
    const createdPostId = postRes.json.post.id;

    // Allow fire-and-forget async notification dispatch to settle
    await new Promise((r) => setTimeout(r, 80));

    // Immediately visible in public feed without admin approval
    const publicFeedAfter = await apiJson('GET', '/community/posts', bobToken);
    assert.equal(publicFeedAfter.status, 200);
    assert.ok((publicFeedAfter.json.posts || []).some((p: any) => p.id === createdPostId));

    // Follower & mentioned user notifications dispatched immediately
    const bobNotifs: any[] = await Notification.find({
      userId: bobId,
      entityId: createdPostId,
    }).lean();
    assert.ok(bobNotifs.length >= 1);

    // Admin sees latest posts and huddles in the 2-tab Admin Panel APIs and can delete items
    const adminPostsRes = await apiJson('GET', '/admin/social/posts', adminToken);
    assert.equal(adminPostsRes.status, 200);
    assert.ok((adminPostsRes.json.posts || []).some((p: any) => p.id === createdPostId));

    const tempPost = await apiJson('POST', '/community/posts', aliceToken, {
      category: 'SPORTS_POST',
      sportType: 'Cricket',
      caption: 'Temporary post for admin deletion check',
    });
    assert.equal(tempPost.status, 201);
    const delAdminPost = await apiJson(
      'DELETE',
      `/admin/social/posts/${tempPost.json.post.id}`,
      adminToken
    );
    assert.equal(delAdminPost.status, 200);

    const tempHuddle = await apiJson('POST', '/community/huddles', aliceToken, {
      mediaType: 'text',
      textCard: { text: 'Temp huddle for admin view', bgStyle: 'ember' },
      privacy: 'public',
    });
    assert.equal(tempHuddle.status, 201);
    const adminHuddlesRes = await apiJson('GET', '/admin/social/huddles', adminToken);
    assert.equal(adminHuddlesRes.status, 200);
    assert.ok(
      (adminHuddlesRes.json.huddles || []).some((h: any) => h.id === tempHuddle.json.huddle.id)
    );
    const delAdminHuddle = await apiJson(
      'DELETE',
      `/admin/social/huddles/${tempHuddle.json.huddle.id}`,
      adminToken
    );
    assert.equal(delAdminHuddle.status, 200);
  });

  it('filters expired 24h Huddles and deletes media before deleting expired Huddle DB doc', async () => {
    // Create active Huddle
    const activeRes = await apiJson('POST', '/community/huddles', aliceToken, {
      mediaType: 'text',
      textCard: { text: 'Match day warmups!', bgStyle: 'ember' },
      privacy: 'public',
    });
    assert.equal(activeRes.status, 201);

    // Create an expired Huddle backed by local stored media file
    const storedMedia = await storeCommunityMediaBuffer({
      buffer: Buffer.from('synthetic-huddle-image-bytes'),
      fileName: 'old-huddle.jpg',
      mimeType: 'image/jpeg',
      folder: 'maidanlive/huddles',
    });
    const localFileName = storedMedia.publicId.replace(/^local:/, '');
    const localFilePath = path.join(resolveCommunityMediaDir(), localFileName);
    assert.equal(fs.existsSync(localFilePath), true);

    const expiredHuddle: any = await Huddle.create({
      authorUserId: aliceId,
      mediaType: 'image',
      mediaUrl: storedMedia.url,
      mediaPublicId: storedMedia.publicId,
      privacy: 'public',
      expiresAt: new Date(Date.now() - 60_000),
    });

    // Listing active huddles must NOT return the expired one
    const listRes = await apiJson('GET', '/community/huddles', bobToken);
    assert.equal(listRes.status, 200);
    const allIds = (listRes.json.groups || []).flatMap((g: any) =>
      (g.items || []).map((it: any) => it.id)
    );
    assert.ok(allIds.includes(activeRes.json.huddle.id));
    assert.equal(allIds.includes(String(expiredHuddle._id)), false);

    // Run cleanup worker -> deletes media file FIRST, then deletes Huddle doc
    const cleanupSummary = await runHuddleExpirationCleanup();
    assert.ok(cleanupSummary.deleted >= 1);
    assert.equal(fs.existsSync(localFilePath), false);
    const huddleAfter = await Huddle.findById(String(expiredHuddle._id)).lean();
    assert.equal(huddleAfter, null);
  });

  it('enforces DM privacy rules, message requests, and strict DM report privacy boundaries', async () => {
    // Bob has chatPrivacy='mutuals'; Charlie does NOT follow Bob -> denied or blocked
    const deniedConv = await apiJson('POST', '/messages/conversations/direct', charlieToken, {
      targetUserId: bobId,
    });
    assert.equal(deniedConv.status, 403);

    // Alice & Bob follow each other -> mutuals -> allowed
    await apiJson('POST', `/community/users/${bobId}/follow`, aliceToken);
    const openConv = await apiJson('POST', '/messages/conversations/direct', aliceToken, {
      targetUserId: bobId,
    });
    assert.ok(openConv.status === 200 || openConv.status === 201);
    const convId = openConv.json.conversation.id;

    const sendMsg = await apiJson('POST', `/messages/conversations/${convId}/messages`, aliceToken, {
      messageType: 'text',
      text: 'See you at the ground at 6am!',
    });
    assert.equal(sendMsg.status, 201);
    const msgId = sendMsg.json.message.id;

    // Non-participant Charlie CANNOT report this DM
    const nonParticipantReport = await apiJson('POST', '/community/reports', charlieToken, {
      targetType: 'direct_message',
      targetId: msgId,
      reason: 'SPAM',
    });
    assert.equal(nonParticipantReport.status, 403);

    // Participant Bob CAN report this specific DM -> visible in Admin social moderation queue
    const bobReport = await apiJson('POST', '/community/reports', bobToken, {
      targetType: 'direct_message',
      targetId: msgId,
      reason: 'HARASSMENT',
      details: 'Flagging this message',
    });
    assert.equal(bobReport.status, 201);

    const adminQueue = await apiJson('GET', '/admin/social/reports?status=OPEN', adminToken);
    assert.equal(adminQueue.status, 200);
    assert.ok(adminQueue.json.reports.some((r: any) => r.id === bobReport.json.report.id));
  });

  it('supports read-only team invite links (no auto-join), explicit Join, My Teams visibility, and stat-safe removal', async () => {
    const team: any = await Team.create({
      name: 'Jaipur Thunder XI',
      shortName: 'JTX',
      sportType: 'Cricket',
      city: 'Jaipur',
      captainName: 'Alice Captain',
      createdBy: aliceId,
    });
    const teamId = String(team._id);
    await TeamMembership.create({
      teamId,
      userId: aliceId,
      roleInTeam: 'CAPTAIN',
      status: 'APPROVED',
      joinedVia: 'CREATOR',
      joinedAt: new Date(),
    });

    // Generate shareable invite link
    const linkRes = await apiJson('POST', `/teams/${teamId}/invites/link`, aliceToken, {
      requiresCaptainApproval: false,
      expiresInDays: 7,
    });
    assert.equal(linkRes.status, 201);
    const inviteToken = linkRes.json.invite.token;

    // Read-only GET /team-invites/:token MUST NOT create membership or auto-join Bob
    const previewRes = await apiJson('GET', `/team-invites/${inviteToken}`, bobToken);
    assert.equal(previewRes.status, 200);
    assert.equal(previewRes.json.isValid, true);
    assert.equal(previewRes.json.viewerMembership, null);

    const bobMemBefore = await TeamMembership.findOne({ teamId, userId: bobId }).lean();
    assert.equal(bobMemBefore, null);

    // Without a completed Player ID, joining MUST fail with 412 PLAYER_ID_REQUIRED
    const joinWithoutProfile = await apiJson('POST', `/team-invites/${inviteToken}/respond`, bobToken, {
      action: 'JOIN',
    });
    assert.equal(joinWithoutProfile.status, 412);
    assert.equal(joinWithoutProfile.json.code, 'PLAYER_ID_REQUIRED');

    // Provision an approved PlayerProfile for Bob
    await PlayerProfile.create({
      userId: bobId,
      uniquePlayerId: 'ML-TST-0001',
      uniquePlayerSeq: 1,
      fullName: 'Bob Striker',
      dateOfBirth: '2000-01-15',
      isMinor: false,
      gender: 'Male',
      mobileNumber: '9999900001',
      email: 'bob@example.com',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      approvalStatus: 'APPROVED',
    });

    // Explicit JOIN adds Bob to squad & My Teams
    const joinRes = await apiJson('POST', `/team-invites/${inviteToken}/respond`, bobToken, {
      action: 'JOIN',
    });
    assert.equal(joinRes.status, 200);
    assert.equal(joinRes.json.membershipStatus, 'APPROVED');

    // Both Alice (creator) and Bob (joined player) see Jaipur Thunder XI in GET /teams/my
    const aliceMy = await apiJson('GET', '/teams/my', aliceToken);
    const bobMy = await apiJson('GET', '/teams/my', bobToken);
    assert.equal(aliceMy.status, 200);
    assert.equal(bobMy.status, 200);
    assert.ok(aliceMy.json.teams.some((t: any) => t.id === teamId));
    assert.ok(bobMy.json.teams.some((t: any) => t.id === teamId));

    // Create historical PlayerMatchStat for Bob's linked Player, then verify Leave preserves stats
    const bobMemDoc: any = await TeamMembership.findOne({ teamId, userId: bobId }).lean();
    assert.ok(bobMemDoc?.playerId);
    const histStat: any = await PlayerMatchStat.create({
      liveStreamId: aliceId,
      playerId: bobMemDoc.playerId,
      teamId,
      sportType: 'Cricket',
      runs: 54,
      updatedBy: aliceId,
    });

    const leaveRes = await apiJson('POST', `/teams/${teamId}/leave`, bobToken);
    assert.equal(leaveRes.status, 200);

    const bobMyAfterLeave = await apiJson('GET', '/teams/my', bobToken);
    assert.equal(bobMyAfterLeave.json.teams.some((t: any) => t.id === teamId), false);
    const statStillExists = await PlayerMatchStat.findById(String(histStat._id)).lean();
    assert.ok(statStillExists);
  });

  it('updates user profile via PATCH /auth/me without error', async () => {
    const updateRes = await apiJson('PATCH', '/auth/me', charlieToken, {
      name: 'Charlie Updated',
      bio: 'Opening batsman and wicketkeeper',
      city: 'Chandigarh',
      favoriteSport: 'Cricket',
      avatarUrl: 'https://example.com/avatar.jpg',
      isPrivateProfile: false,
      chatPrivacy: 'everyone',
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.json.user.name, 'Charlie Updated');
    assert.equal(updateRes.json.user.city, 'Chandigarh');
    assert.equal(updateRes.json.user.bio, 'Opening batsman and wicketkeeper');
    assert.equal(updateRes.json.user.chatPrivacy, 'everyone');
  });

  it('targets follow notifications strictly to the followed user and excludes DMs from Notification records', async () => {
    await Notification.deleteMany({});

    // Charlie follows Bob -> only Bob receives FOLLOWED_BY_USER, never Charlie
    const followRes = await apiJson('POST', `/community/users/${bobId}/follow`, charlieToken);
    assert.equal(followRes.status, 200);

    const charlieFollowNotifs = await Notification.find({
      userId: charlieId,
      type: { $in: ['NEW_FOLLOWER', 'FOLLOW_BACK'] },
    }).lean();
    assert.equal(charlieFollowNotifs.length, 0);

    const bobFollowNotifs = await Notification.find({
      userId: bobId,
      type: { $in: ['NEW_FOLLOWER', 'FOLLOW_BACK'] },
    }).lean();
    assert.ok(bobFollowNotifs.length >= 1);

    // Send another DM from Alice to Bob -> must NOT create any Notification document
    const openConv = await apiJson('POST', '/messages/conversations/direct', aliceToken, {
      targetUserId: bobId,
    });
    const convId = openConv.json.conversation.id;
    const sendRes = await apiJson('POST', `/messages/conversations/${convId}/messages`, aliceToken, {
      messageType: 'text',
      text: 'Bringing extra kits today',
    });
    assert.equal(sendRes.status, 201);

    const dmNotifs = await Notification.find({
      userId: bobId,
      type: 'DIRECT_MESSAGE',
    }).lean();
    assert.equal(dmNotifs.length, 0);

    // Unread DM count reports unreadUsersCount accurately for Bob
    const unreadRes = await apiJson('GET', '/messages/unread-count', bobToken);
    assert.equal(unreadRes.status, 200);
    assert.ok(unreadRes.json.unreadUsersCount >= 1);
  });

  it('orders Huddle groups Own -> Followed -> Non-Followed with isFollowedByMe flag', async () => {
    // Charlie posts a Huddle, Bob posts a Huddle, Alice posts a Huddle.
    // Bob follows Alice, Bob does NOT follow Charlie (ensure unfollowed).
    const bobRes = await apiJson('POST', '/community/huddles', bobToken, {
      mediaType: 'text',
      textCard: { text: 'Bob own huddle', bgStyle: 'slate' },
      privacy: 'public',
    });
    assert.equal(bobRes.status, 201);

    const charlieHuddle = await apiJson('POST', '/community/huddles', charlieToken, {
      mediaType: 'text',
      textCard: { text: 'Charlie public huddle', bgStyle: 'ocean' },
      privacy: 'public',
    });
    assert.equal(charlieHuddle.status, 201);

    const listRes = await apiJson('GET', '/community/huddles', bobToken);
    assert.equal(listRes.status, 200);
    const groups: any[] = listRes.json.groups || [];
    const bobIdx = groups.findIndex((g) => g.author?.id === bobId);
    const aliceIdx = groups.findIndex((g) => g.author?.id === aliceId);
    const charlieIdx = groups.findIndex((g) => g.author?.id === charlieId);

    assert.ok(bobIdx !== -1 && aliceIdx !== -1 && charlieIdx !== -1);
    assert.ok(bobIdx < aliceIdx, 'Own huddle should come before followed author huddle');
    assert.ok(aliceIdx < charlieIdx, 'Followed author huddle should come before non-followed author huddle');
    assert.equal(groups[bobIdx].isOwn, true);
    assert.equal(groups[aliceIdx].isFollowedByMe, true);
    assert.equal(groups[charlieIdx].isFollowedByMe, false);
  });

  it('supports DM reply, reactions, permanent delete, mute/pin/archive/unread preferences, clear, and delete chat', async () => {
    const openConv = await apiJson('POST', '/messages/conversations/direct', aliceToken, {
      targetUserId: bobId,
    });
    assert.equal(openConv.status, 200);
    const convId = openConv.json.conversation.id;

    // 1. Send initial message + reply message
    const m1 = await apiJson('POST', `/messages/conversations/${convId}/messages`, aliceToken, {
      messageType: 'text',
      text: 'Warmup starts at 6am',
    });
    assert.equal(m1.status, 201);
    const msg1Id = m1.json.message.id;

    const m2 = await apiJson('POST', `/messages/conversations/${convId}/messages`, bobToken, {
      messageType: 'text',
      text: 'Got it, see you there!',
      replyToMessageId: msg1Id,
    });
    assert.equal(m2.status, 201);
    const msg2Id = m2.json.message.id;
    assert.equal(m2.json.message.replyTo?.id, msg1Id);
    assert.equal(m2.json.message.replyTo?.text, 'Warmup starts at 6am');

    // 2. React and toggle off
    const react1 = await apiJson('POST', `/messages/conversations/${convId}/messages/${msg1Id}/react`, bobToken, {
      emoji: '👍',
    });
    assert.equal(react1.status, 200);
    assert.equal(react1.json.reactions.length, 1);
    assert.equal(react1.json.reactions[0].emoji, '👍');

    const react2 = await apiJson('POST', `/messages/conversations/${convId}/messages/${msg1Id}/react`, bobToken, {
      emoji: '👍',
    });
    assert.equal(react2.status, 200);
    assert.equal(react2.json.reactions.length, 0);

    // 3. Bob cannot unsend Alice's message for everyone, only delete for me
    const forbiddenUnsend = await apiJson(
      'DELETE',
      `/messages/conversations/${convId}/messages/${msg1Id}?scope=everyone`,
      bobToken
    );
    assert.equal(forbiddenUnsend.status, 403);

    // Bob unsends his own message permanently for everyone -> preview reverts to msg1
    const unsendOwn = await apiJson(
      'DELETE',
      `/messages/conversations/${convId}/messages/${msg2Id}?scope=everyone`,
      bobToken
    );
    assert.equal(unsendOwn.status, 200);
    assert.equal(unsendOwn.json.scope, 'everyone');

    const afterUnsend = await apiJson('GET', `/messages/conversations/${convId}/messages`, aliceToken);
    assert.equal(afterUnsend.status, 200);
    assert.ok(!afterUnsend.json.messages.some((m: any) => m.id === msg2Id));
    assert.equal(afterUnsend.json.conversation.lastMessageText, 'Warmup starts at 6am');

    // 4. Mute with duration ('8h'), Pin, Mark Unread, Archive (suppresses unread count)
    const prefs = await apiJson('PATCH', `/messages/conversations/${convId}/preferences`, bobToken, {
      muteDuration: '8h',
      isPinned: true,
      isMarkedUnread: true,
      isArchived: true,
    });
    assert.equal(prefs.status, 200);
    assert.equal(prefs.json.preferences.isMuted, true);
    assert.ok(prefs.json.preferences.mutedUntil);
    assert.ok(new Date(prefs.json.preferences.mutedUntil).getTime() > Date.now());
    assert.equal(prefs.json.preferences.isPinned, true);
    assert.equal(prefs.json.preferences.isMarkedUnread, true);
    assert.equal(prefs.json.preferences.isArchived, true);

    // Archived chat must be excluded from active unread DM badge counts
    const bobUnreadWhileArchived = await apiJson('GET', '/messages/unread-count', bobToken);
    assert.equal(bobUnreadWhileArchived.status, 200);
    assert.equal(bobUnreadWhileArchived.json.unreadUsersCount, 0);

    const archivedList = await apiJson('GET', '/messages/conversations?tab=archived', bobToken);
    assert.equal(archivedList.status, 200);
    assert.ok(archivedList.json.archivedCount >= 1);
    const archivedConv = archivedList.json.conversations.find((c: any) => c.id === convId);
    assert.ok(archivedConv);
    assert.ok(archivedConv.peer?.lastSeenAt);

    // Unmute & Unarchive before clear/delete checks
    const unmutePrefs = await apiJson('PATCH', `/messages/conversations/${convId}/preferences`, bobToken, {
      isMuted: false,
      isArchived: false,
      isMarkedUnread: false,
    });
    assert.equal(unmutePrefs.status, 200);
    assert.equal(unmutePrefs.json.preferences.isMuted, false);
    assert.equal(unmutePrefs.json.preferences.mutedUntil, null);

    // 5. Clear chat for Bob (Alice still sees messages)
    const cleared = await apiJson('POST', `/messages/conversations/${convId}/clear`, bobToken, {});
    assert.equal(cleared.status, 200);
    const bobMsgsAfterClear = await apiJson('GET', `/messages/conversations/${convId}/messages`, bobToken);
    assert.equal(bobMsgsAfterClear.status, 200);
    assert.equal(bobMsgsAfterClear.json.messages.length, 0);

    const aliceMsgsAfterBobClear = await apiJson('GET', `/messages/conversations/${convId}/messages`, aliceToken);
    assert.equal(aliceMsgsAfterBobClear.status, 200);
    assert.ok(aliceMsgsAfterBobClear.json.messages.some((m: any) => m.id === msg1Id));

    // 6. Delete chat for Bob -> hidden from Bob's inbox, visible to Alice
    const deletedChat = await apiJson('DELETE', `/messages/conversations/${convId}`, bobToken);
    assert.equal(deletedChat.status, 200);
    const bobInboxAfterDelete = await apiJson('GET', '/messages/conversations?tab=inbox', bobToken);
    assert.ok(!bobInboxAfterDelete.json.conversations.some((c: any) => c.id === convId));
  });

  it('returns Followed and Mutual flags in people search and deletes stored media on post & huddle deletion', async () => {
    // At this point in test suite: Alice & Bob follow each other (Mutual), Charlie follows Bob (Bob does not follow Charlie -> Follows you for Bob, Followed for Charlie)
    const searchAsBob = await apiJson('GET', '/search?q=Alice&type=users', bobToken);
    assert.equal(searchAsBob.status, 200);
    const aliceInBobSearch = (searchAsBob.json.users || []).find((u: any) => u.id === aliceId);
    assert.ok(aliceInBobSearch);
    assert.equal(aliceInBobSearch.isFollowedByMe, true);
    assert.equal(aliceInBobSearch.followsMe, true);
    assert.equal(aliceInBobSearch.isMutual, true);

    const searchCharlieAsBob = await apiJson('GET', '/search?q=Charlie&type=users', bobToken);
    assert.equal(searchCharlieAsBob.status, 200);
    const charlieInBobSearch = (searchCharlieAsBob.json.users || []).find((u: any) => u.id === charlieId);
    assert.ok(charlieInBobSearch);
    assert.equal(charlieInBobSearch.isFollowedByMe, false);
    assert.equal(charlieInBobSearch.followsMe, true);
    assert.equal(charlieInBobSearch.isMutual, false);

    const discoverAsCharlie = await apiJson('GET', '/community/discover?q=Bob&type=users', charlieToken);
    assert.equal(discoverAsCharlie.status, 200);
    const bobInCharlieDiscover = (discoverAsCharlie.json.users || []).find((u: any) => u.id === bobId);
    assert.ok(bobInCharlieDiscover);
    assert.equal(bobInCharlieDiscover.isFollowedByMe, true);
    assert.equal(bobInCharlieDiscover.isMutual, false);

    // Owner post deletion removes stored post photo/video file
    const postPhoto = await storeCommunityMediaBuffer({
      buffer: Buffer.from('synthetic-post-photo-bytes'),
      fileName: 'post-photo.jpg',
      mimeType: 'image/jpeg',
      folder: 'maidanlive/posts',
    });
    const postPhotoPath = path.join(resolveCommunityMediaDir(), postPhoto.publicId.replace(/^local:/, ''));
    assert.equal(fs.existsSync(postPhotoPath), true);

    const createdPost = await apiJson('POST', '/community/posts', aliceToken, {
      category: 'SPORTS_POST',
      caption: 'Post with stored photo',
      mediaItems: [{ type: 'image', url: postPhoto.url, publicId: postPhoto.publicId, resourceType: 'image' }],
    });
    assert.equal(createdPost.status, 201);
    const delPost = await apiJson('DELETE', `/community/posts/${createdPost.json.post.id}`, aliceToken);
    assert.equal(delPost.status, 200);
    assert.equal(fs.existsSync(postPhotoPath), false);

    // Admin post deletion also removes stored post media file
    const adminPostMedia = await storeCommunityMediaBuffer({
      buffer: Buffer.from('synthetic-admin-del-photo'),
      fileName: 'admin-del.jpg',
      mimeType: 'image/jpeg',
      folder: 'maidanlive/posts',
    });
    const adminPostMediaPath = path.join(
      resolveCommunityMediaDir(),
      adminPostMedia.publicId.replace(/^local:/, '')
    );
    const postForAdmin = await apiJson('POST', '/community/posts', aliceToken, {
      category: 'SPORTS_POST',
      caption: 'Post deleted by admin',
      mediaItems: [{ type: 'image', url: adminPostMedia.url, publicId: adminPostMedia.publicId }],
    });
    assert.equal(postForAdmin.status, 201);
    const adminDelRes = await apiJson('DELETE', `/admin/social/posts/${postForAdmin.json.post.id}`, adminToken);
    assert.equal(adminDelRes.status, 200);
    assert.equal(fs.existsSync(adminPostMediaPath), false);

    // Owner huddle deletion removes stored huddle photo file
    const huddleMedia = await storeCommunityMediaBuffer({
      buffer: Buffer.from('synthetic-huddle-photo'),
      fileName: 'huddle-photo.jpg',
      mimeType: 'image/jpeg',
      folder: 'maidanlive/huddles',
    });
    const huddleMediaPath = path.join(resolveCommunityMediaDir(), huddleMedia.publicId.replace(/^local:/, ''));
    assert.equal(fs.existsSync(huddleMediaPath), true);

    const createdHuddle = await apiJson('POST', '/community/huddles', aliceToken, {
      mediaType: 'image',
      mediaUrl: huddleMedia.url,
      mediaPublicId: huddleMedia.publicId,
      privacy: 'public',
    });
    assert.equal(createdHuddle.status, 201);
    const delHuddle = await apiJson('DELETE', `/community/huddles/${createdHuddle.json.huddle.id}`, aliceToken);
    assert.equal(delHuddle.status, 200);
    assert.equal(delHuddle.json.mediaDeleted, true);
    assert.equal(fs.existsSync(huddleMediaPath), false);
  });

  it('returns username suggestions and isCurrent, filters group conversations, and cleans up replaced media', async () => {
    // 1. Username availability: taken handle returns available suggestions; own handle returns isCurrent
    const takenCheck = await apiJson('GET', '/auth/username-availability?username=alice_cap');
    assert.equal(takenCheck.status, 200);
    assert.equal(takenCheck.json.available, false);
    assert.ok(Array.isArray(takenCheck.json.suggestions) && takenCheck.json.suggestions.length >= 1);

    const selfCheck = await apiJson(
      'GET',
      '/auth/username-availability?username=alice_cap',
      aliceToken
    );
    assert.equal(selfCheck.status, 200);
    assert.equal(selfCheck.json.available, true);
    assert.equal(selfCheck.json.isCurrent, true);

    const directSuggestions = await generateUsernameSuggestions('alice_cap');
    assert.ok(directSuggestions.length >= 1);
    assert.equal(directSuggestions.includes('alice_cap'), false);

    // 2. Group chat creation and tab=groups vs tab=inbox filtering
    const groupRes = await apiJson('POST', '/messages/conversations/group', aliceToken, {
      name: 'Morning Turf Squad',
      inviteUserIds: [bobId, charlieId],
    });
    assert.equal(groupRes.status, 201);
    const groupConvId = groupRes.json.conversation.id;

    const groupsTabRes = await apiJson('GET', '/messages/conversations?tab=groups', aliceToken);
    assert.equal(groupsTabRes.status, 200);
    assert.ok(groupsTabRes.json.groupCount >= 1);
    assert.ok(groupsTabRes.json.conversations.length >= 1);
    assert.ok(groupsTabRes.json.conversations.every((c: any) => c.conversationType === 'group'));
    assert.ok(groupsTabRes.json.conversations.some((c: any) => c.id === groupConvId));

    const inboxTabRes = await apiJson('GET', '/messages/conversations?tab=inbox', aliceToken);
    assert.equal(inboxTabRes.status, 200);
    assert.ok(inboxTabRes.json.conversations.some((c: any) => c.id === groupConvId));

    // 3. Cloudinary URL parser + media replacement cleanup on post edit & avatar change
    const parsedCloud = extractCloudinaryMetaFromUrl(
      'https://res.cloudinary.com/demo/video/upload/v1730001234/maidanlive/posts/match_clip.mp4'
    );
    assert.ok(parsedCloud);
    assert.equal(parsedCloud.publicId, 'maidanlive/posts/match_clip');
    assert.equal(parsedCloud.resourceType, 'video');

    const imgA = await storeCommunityMediaBuffer({
      buffer: Buffer.from('old-post-image-bytes'),
      fileName: 'old.jpg',
      mimeType: 'image/jpeg',
      folder: 'maidanlive/posts',
    });
    const imgB = await storeCommunityMediaBuffer({
      buffer: Buffer.from('new-post-image-bytes'),
      fileName: 'new.jpg',
      mimeType: 'image/jpeg',
      folder: 'maidanlive/posts',
    });
    const pathA = path.join(resolveCommunityMediaDir(), imgA.publicId.replace(/^local:/, ''));
    const pathB = path.join(resolveCommunityMediaDir(), imgB.publicId.replace(/^local:/, ''));

    const postForEdit = await apiJson('POST', '/community/posts', aliceToken, {
      category: 'SPORTS_POST',
      caption: 'Before media edit',
      mediaItems: [{ type: 'image', url: imgA.url, publicId: imgA.publicId }],
    });
    assert.equal(postForEdit.status, 201);
    const editPostId = postForEdit.json.post.id;

    const editedPost = await apiJson('PATCH', `/community/posts/${editPostId}`, aliceToken, {
      caption: 'After media edit',
      mediaItems: [{ type: 'image', url: imgB.url, publicId: imgB.publicId }],
    });
    assert.equal(editedPost.status, 200);
    assert.equal(fs.existsSync(pathA), false);
    assert.equal(fs.existsSync(pathB), true);

    // Direct helper check for cleanupRemovedOrReplacedMediaItems
    const extraStored = await storeCommunityMediaBuffer({
      buffer: Buffer.from('removed-media-helper'),
      fileName: 'extra.jpg',
      mimeType: 'image/jpeg',
      folder: 'maidanlive/posts',
    });
    const extraPath = path.join(
      resolveCommunityMediaDir(),
      extraStored.publicId.replace(/^local:/, '')
    );
    await cleanupRemovedOrReplacedMediaItems(
      [{ url: extraStored.url, publicId: extraStored.publicId }],
      []
    );
    assert.equal(fs.existsSync(extraPath), false);

    // Avatar replacement removes previous local stored avatar file
    const oldAvatar = await storeCommunityMediaBuffer({
      buffer: Buffer.from('old-avatar-bytes'),
      fileName: 'old-avatar.jpg',
      mimeType: 'image/jpeg',
      folder: 'maidanlive/avatars',
    });
    const oldAvatarPath = path.join(
      resolveCommunityMediaDir(),
      oldAvatar.publicId.replace(/^local:/, '')
    );
    await apiJson('PATCH', '/auth/me', charlieToken, { avatarUrl: oldAvatar.url });
    assert.equal(fs.existsSync(oldAvatarPath), true);
    await apiJson('PATCH', '/auth/me', charlieToken, { avatarUrl: '' });
    assert.equal(fs.existsSync(oldAvatarPath), false);
  });
});


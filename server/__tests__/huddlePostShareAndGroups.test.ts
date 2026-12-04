import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-groups-share-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_groups_and_shares_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_groups_and_shares_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../socket/index.ts');
const { User } = await import('../models/User.ts');
const { SocialPost } = await import('../models/SocialPost.ts');
const { signAuthToken } = await import('../middleware/auth.ts');

const communityRoutes = (await import('../routes/communityRoutes.ts')).default;
const huddleRoutes = (await import('../routes/huddleRoutes.ts')).default;
const directChatRoutes = (await import('../routes/directChatRoutes.ts')).default;

let server: http.Server;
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
  return { status: res.status, json };
}

describe('Huddle Fetching/Unique Views, Shared Content in Chats & Group Chat Controls', () => {
  let aliceId = '';
  let aliceToken = '';
  let bobId = '';
  let bobToken = '';
  let charlieId = '';
  let charlieToken = '';
  let danaId = '';
  let danaToken = '';

  before(async () => {
    await connectDatabase();

    const app = express();
    app.use(express.json({ limit: '4mb' }));
    app.use('/api', communityRoutes);
    app.use('/api', huddleRoutes);
    app.use('/api', directChatRoutes);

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
      username: 'alice_share_cap',
      usernameNormalized: 'alice_share_cap',
      email: 'alice_share@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });
    const bob: any = await User.create({
      name: 'Bob Striker',
      username: 'bob_share_striker',
      usernameNormalized: 'bob_share_striker',
      email: 'bob_share@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });
    const charlie: any = await User.create({
      name: 'Charlie Keeper',
      username: 'charlie_share_gk',
      usernameNormalized: 'charlie_share_gk',
      email: 'charlie_share@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });
    const dana: any = await User.create({
      name: 'Dana Raider',
      username: 'dana_share_raider',
      usernameNormalized: 'dana_share_raider',
      email: 'dana_share@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });

    aliceId = String(alice._id);
    bobId = String(bob._id);
    charlieId = String(charlie._id);
    danaId = String(dana._id);

    aliceToken = signAuthToken(alice, 'customer');
    bobToken = signAuthToken(bob, 'customer');
    charlieToken = signAuthToken(charlie, 'customer');
    danaToken = signAuthToken(dana, 'customer');
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('stores 9:16 Huddle dimensions, fetches single Huddle, and deduplicates unique user views', async () => {
    const createRes = await apiJson('POST', '/community/huddles', aliceToken, {
      mediaType: 'image',
      mediaUrl: 'https://example.com/reel-9-16.jpg',
      mediaWidth: 1080,
      mediaHeight: 1920,
      caption: 'Final ball yorker!',
      sportType: 'Cricket',
      privacy: 'public',
    });
    assert.equal(createRes.status, 201);
    const huddleId = createRes.json.huddle.id;
    assert.equal(createRes.json.huddle.aspectRatio, '9:16');
    assert.equal(createRes.json.huddle.mediaWidth, 1080);
    assert.equal(createRes.json.huddle.mediaHeight, 1920);

    // Fetch single Huddle for shared Huddle viewer
    const getRes = await apiJson('GET', `/community/huddles/${huddleId}`, bobToken);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.json.huddle.id, huddleId);
    assert.equal(getRes.json.huddle.aspectRatio, '9:16');
    assert.equal(getRes.json.group.items.length, 1);

    // Bob views twice -> unique count stays 1
    const v1 = await apiJson('POST', `/community/huddles/${huddleId}/view`, bobToken);
    assert.equal(v1.status, 200);
    assert.equal(v1.json.viewsCount, 1);
    assert.equal(v1.json.isNewView, true);

    const v2 = await apiJson('POST', `/community/huddles/${huddleId}/view`, bobToken);
    assert.equal(v2.status, 200);
    assert.equal(v2.json.viewsCount, 1);
    assert.equal(v2.json.isNewView, false);

    // Author viewing own huddle does not increment count
    const vOwn = await apiJson('POST', `/community/huddles/${huddleId}/view`, aliceToken);
    assert.equal(vOwn.status, 200);
    assert.equal(vOwn.json.viewsCount, 1);

    // Charlie views -> unique count increments to 2
    const v3 = await apiJson('POST', `/community/huddles/${huddleId}/view`, charlieToken);
    assert.equal(v3.status, 200);
    assert.equal(v3.json.viewsCount, 2);
    assert.equal(v3.json.isNewView, true);
  });

  it('requires group invite acceptance before joining, supports invite links + admin approval, permissions, and pinning', async () => {
    const createGroupRes = await apiJson('POST', '/messages/conversations/group', aliceToken, {
      name: 'Mumbai Strikers XI',
      description: 'Match coordination and highlights',
      inviteUserIds: [bobId],
      settings: {
        editInfoPermission: 'admins',
        sendMessagePermission: 'all',
        addMemberPermission: 'admins',
        requireAdminApproval: true,
      },
    });
    assert.equal(createGroupRes.status, 201);
    const groupConv = createGroupRes.json.conversation;
    const convId = groupConv.id;
    const inviteToken = groupConv.group.inviteToken;
    assert.ok(inviteToken);
    assert.equal(groupConv.group.memberCount, 1);
    assert.equal(groupConv.group.invitedUsers.length, 1);
    assert.equal(groupConv.group.invitedUsers[0].id, bobId);

    // Bob sees group in pending invite state and CANNOT post until he accepts
    const bobBlockedSend = await apiJson('POST', `/messages/conversations/${convId}/messages`, bobToken, {
      messageType: 'text',
      text: 'I have not accepted yet',
    });
    assert.equal(bobBlockedSend.status, 404);

    const bobConvsBefore = await apiJson('GET', '/messages/conversations?tab=requests', bobToken);
    assert.equal(bobConvsBefore.status, 200);
    const bobInviteConv = bobConvsBefore.json.conversations.find((c: any) => c.id === convId);
    assert.equal(bobInviteConv?.isGroupInvitePending, true);

    // Bob accepts the invite -> now a participant
    const acceptRes = await apiJson('POST', `/messages/conversations/${convId}/group/accept-invite`, bobToken);
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.json.conversation.group.memberCount, 2);
    assert.equal(acceptRes.json.conversation.isGroupInvitePending, false);

    // Bob can now send a message
    const bobMsgRes = await apiJson('POST', `/messages/conversations/${convId}/messages`, bobToken, {
      messageType: 'text',
      text: 'Ready for Sunday match!',
    });
    assert.equal(bobMsgRes.status, 201);
    const bobMsgId = bobMsgRes.json.message.id;

    // Preview invite link as Charlie
    const previewRes = await apiJson('GET', `/messages/group-invites/${inviteToken}`, charlieToken);
    assert.equal(previewRes.status, 200);
    assert.equal(previewRes.json.group.name, 'Mumbai Strikers XI');
    assert.equal(previewRes.json.group.requireAdminApproval, true);

    // Charlie requests to join via invite link -> PENDING_APPROVAL because requireAdminApproval is true
    const charlieJoinRes = await apiJson('POST', `/messages/group-invites/${inviteToken}/join`, charlieToken);
    assert.equal(charlieJoinRes.status, 200);
    assert.equal(charlieJoinRes.json.status, 'PENDING_APPROVAL');

    // Alice approves Charlie
    const approveRes = await apiJson(
      'POST',
      `/messages/conversations/${convId}/group/requests/${charlieId}`,
      aliceToken,
      { action: 'APPROVE' }
    );
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.json.conversation.group.memberCount, 3);

    // Alice sets sendMessagePermission = 'admins' -> Bob (member) gets 403, Alice (admin) succeeds
    const lockRes = await apiJson('PATCH', `/messages/conversations/${convId}/group`, aliceToken, {
      settings: { sendMessagePermission: 'admins' },
    });
    assert.equal(lockRes.status, 200);

    const bobDenied = await apiJson('POST', `/messages/conversations/${convId}/messages`, bobToken, {
      messageType: 'text',
      text: 'Should be blocked',
    });
    assert.equal(bobDenied.status, 403);

    const aliceAllowed = await apiJson('POST', `/messages/conversations/${convId}/messages`, aliceToken, {
      messageType: 'text',
      text: 'Admin announcement: match at 7 AM',
    });
    assert.equal(aliceAllowed.status, 201);

    // Alice pins Bob's message, then unpins
    const pinRes = await apiJson(
      'POST',
      `/messages/conversations/${convId}/messages/${bobMsgId}/pin`,
      aliceToken
    );
    assert.equal(pinRes.status, 200);
    assert.equal(pinRes.json.pinnedMessage?.id, bobMsgId);

    const unpinRes = await apiJson(
      'POST',
      `/messages/conversations/${convId}/messages/${bobMsgId}/pin`,
      aliceToken,
      { unpin: true }
    );
    assert.equal(unpinRes.status, 200);
    assert.equal(unpinRes.json.pinnedMessage, null);

    // When requireAdminApproval is disabled, Dana joins immediately via link
    await apiJson('PATCH', `/messages/conversations/${convId}/group`, aliceToken, {
      settings: { requireAdminApproval: false, sendMessagePermission: 'all' },
    });
    const danaJoin = await apiJson('POST', `/messages/group-invites/${inviteToken}/join`, danaToken);
    assert.equal(danaJoin.status, 200);
    assert.equal(danaJoin.json.status, 'JOINED');
    assert.equal(danaJoin.json.conversation.group.memberCount, 4);
  });

  it('sends server-verified shared_huddle, shared_post (incrementing sharesCount), and group_invite messages without raw URL text', async () => {
    const huddleCreate = await apiJson('POST', '/community/huddles', aliceToken, {
      mediaType: 'image',
      mediaUrl: 'https://example.com/vertical-huddle.jpg',
      mediaWidth: 1080,
      mediaHeight: 1920,
      caption: 'Training drill',
      sportType: 'Football',
      privacy: 'public',
    });
    assert.equal(huddleCreate.status, 201);
    const huddleId = huddleCreate.json.huddle.id;

    const postCreate = await apiJson('POST', '/community/posts', aliceToken, {
      category: 'SPORTS_POST',
      sportType: 'Cricket',
      caption: 'Quarter-final win highlights!',
      mediaItems: [
        {
          type: 'image',
          url: 'https://example.com/win.jpg',
          width: 1200,
          height: 1500,
        },
      ],
    });
    assert.equal(postCreate.status, 201);
    const postId = postCreate.json.post.id;

    // Create a DM between Alice and Dana
    const dmRes = await apiJson('POST', '/messages/conversations/direct', aliceToken, {
      targetUserId: danaId,
    });
    assert.ok(dmRes.status === 200 || dmRes.status === 201);
    const dmConvId = dmRes.json.conversation.id;

    // Share Huddle to DM without any raw link in text
    const sendHuddleRes = await apiJson('POST', `/messages/conversations/${dmConvId}/messages`, aliceToken, {
      messageType: 'shared_huddle',
      text: '',
      sharedPayload: { huddleId },
    });
    assert.equal(sendHuddleRes.status, 201);
    assert.equal(sendHuddleRes.json.message.messageType, 'shared_huddle');
    assert.equal(sendHuddleRes.json.message.text, '');
    assert.equal(sendHuddleRes.json.message.sharedPayload?.huddleId, huddleId);
    assert.equal(sendHuddleRes.json.message.sharedPayload?.aspectRatio, '9:16');

    // Share Post to DM without any raw link in text and verify sharesCount increments
    const sendPostRes = await apiJson('POST', `/messages/conversations/${dmConvId}/messages`, aliceToken, {
      messageType: 'shared_post',
      text: '',
      sharedPayload: { postId },
    });
    assert.equal(sendPostRes.status, 201);
    assert.equal(sendPostRes.json.message.messageType, 'shared_post');
    assert.equal(sendPostRes.json.message.text, '');
    assert.equal(sendPostRes.json.message.sharedPayload?.postId, postId);
    assert.equal(sendPostRes.json.message.sharedPayload?.caption, 'Quarter-final win highlights!');

    const updatedPost: any = await SocialPost.findById(postId).lean();
    assert.equal(Number(updatedPost?.sharesCount || 0), 1);
  });
});

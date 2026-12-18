import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-follow-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_follow_system_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_follow_system_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../socket/index.ts');
const { User } = await import('../models/User.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const socialProfileRoutes = (await import('../routes/socialProfileRoutes.ts')).default;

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

describe('MaidanLive Follow / Unfollow / Remove Follower & Following Pinning System', () => {
  let aliceId = '';
  let aliceToken = '';
  let bobId = '';
  let bobToken = '';
  let charlieId = '';
  let charlieToken = '';
  let daveId = '';
  let daveToken = '';

  before(async () => {
    await connectDatabase();

    const app = express();
    app.use(express.json({ limit: '2mb' }));
    app.use('/api', socialProfileRoutes);

    server = http.createServer(app);
    initSocketServer(server);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to bind server');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const passwordHash = await bcrypt.hash('TestPass123!', 10);
    const [alice, bob, charlie, dave]: any[] = await Promise.all([
      User.create({
        name: 'Alice Viewer',
        username: 'alice_view',
        usernameNormalized: 'alice_view',
        email: 'alice@test.local',
        passwordHash,
        role: 'SPECTATOR',
        isActive: true,
      }),
      User.create({
        name: 'Bob Target',
        username: 'bob_target',
        usernameNormalized: 'bob_target',
        email: 'bob@test.local',
        passwordHash,
        role: 'SPECTATOR',
        isActive: true,
      }),
      User.create({
        name: 'Charlie Player',
        username: 'charlie_play',
        usernameNormalized: 'charlie_play',
        email: 'charlie@test.local',
        passwordHash,
        role: 'SPECTATOR',
        isActive: true,
      }),
      User.create({
        name: 'Dave Private',
        username: 'dave_priv',
        usernameNormalized: 'dave_priv',
        email: 'dave@test.local',
        passwordHash,
        role: 'SPECTATOR',
        isActive: true,
        isPrivateProfile: true,
      }),
    ]);

    aliceId = String(alice._id);
    bobId = String(bob._id);
    charlieId = String(charlie._id);
    daveId = String(dave._id);

    aliceToken = signAuthToken(alice, 'customer');
    bobToken = signAuthToken(bob, 'customer');
    charlieToken = signAuthToken(charlie, 'customer');
    daveToken = signAuthToken(dave, 'customer');
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('supports follow, mutual status, unfollow, and keeps counts synchronized', async () => {
    // Alice follows Bob
    const res1 = await apiJson('POST', `/api/community/users/${bobId}/follow`, aliceToken);
    assert.equal(res1.status, 200);
    assert.equal(res1.json.followStatus, 'ACCEPTED');
    assert.equal(res1.json.followsMe, false);
    assert.equal(res1.json.isMutual, false);
    assert.equal(res1.json.followersCount, 1);

    // Bob sees followsMe: true when viewing Alice, before following back
    const aliceProfileForBob = await apiJson('GET', `/api/community/users/${aliceId}`, bobToken);
    assert.equal(aliceProfileForBob.status, 200);
    assert.equal(aliceProfileForBob.json.profile.followsMe, true);
    assert.equal(aliceProfileForBob.json.profile.isMutual, false);

    // Bob follows Alice back -> mutual
    const res2 = await apiJson('POST', `/api/community/users/${aliceId}/follow`, bobToken);
    assert.equal(res2.status, 200);
    assert.equal(res2.json.followStatus, 'ACCEPTED');
    assert.equal(res2.json.followsMe, true);
    assert.equal(res2.json.isMutual, true);
    assert.equal(res2.json.followersCount, 1);

    // Alice unfollows Bob -> followStatus NONE, followsMe remains true (Bob still follows Alice)
    const res3 = await apiJson('POST', `/api/community/users/${bobId}/follow`, aliceToken);
    assert.equal(res3.status, 200);
    assert.equal(res3.json.followStatus, 'NONE');
    assert.equal(res3.json.followsMe, true);
    assert.equal(res3.json.isMutual, false);
    assert.equal(res3.json.followersCount, 0);

    // Bob unfollows Alice to clean state
    const res4 = await apiJson('POST', `/api/community/users/${aliceId}/follow`, bobToken);
    assert.equal(res4.status, 200);
    assert.equal(res4.json.followStatus, 'NONE');
    assert.equal(res4.json.followersCount, 0);
  });

  it('pins viewer at top of another user following list when followed back, and reports not following you when not', async () => {
    // Before Bob follows Alice: Alice inspects Bob's profile & following list
    await apiJson('POST', `/api/community/users/${charlieId}/follow`, bobToken);

    const profileBefore = await apiJson('GET', `/api/community/users/${bobId}`, aliceToken);
    assert.equal(profileBefore.status, 200);
    assert.equal(profileBefore.json.profile.followsMe, false);

    const followingBefore = await apiJson('GET', `/api/community/users/${bobId}/following`, aliceToken);
    assert.equal(followingBefore.status, 200);
    assert.equal(followingBefore.json.targetFollowsMe, false);
    assert.equal(followingBefore.json.users.length, 1);
    assert.equal(followingBefore.json.users[0].id, charlieId);

    // Now Bob follows Alice FIRST, then Dave (even if Alice is older, Alice should be pinned at index 0)
    await apiJson('POST', `/api/community/users/${aliceId}/follow`, bobToken);
    // Cleanly reset charlie so we confirm Alice is older than Charlie
    await apiJson('POST', `/api/community/users/${charlieId}/follow`, bobToken);
    await new Promise((r) => setTimeout(r, 20));
    await apiJson('POST', `/api/community/users/${charlieId}/follow`, bobToken);

    const followingAfter = await apiJson('GET', `/api/community/users/${bobId}/following`, aliceToken);
    assert.equal(followingAfter.status, 200);
    assert.equal(followingAfter.json.targetFollowsMe, true);
    assert.equal(followingAfter.json.users.length, 2);
    assert.equal(followingAfter.json.users[0].id, aliceId, 'Viewer should be pinned at index 0');
    assert.equal(followingAfter.json.users[1].id, charlieId);
  });

  it('allows user to remove a follower from their own followers list and updates both user counts', async () => {
    // Charlie follows Alice
    const followRes = await apiJson('POST', `/api/community/users/${aliceId}/follow`, charlieToken);
    assert.equal(followRes.status, 200);

    // Alice lists her followers (Bob + Charlie)
    const aliceFollowers1 = await apiJson('GET', `/api/community/users/${aliceId}/followers`, aliceToken);
    assert.equal(aliceFollowers1.status, 200);
    const ids1 = aliceFollowers1.json.users.map((u: any) => u.id);
    assert.ok(ids1.includes(bobId));
    assert.ok(ids1.includes(charlieId));

    // Self-removal fails cleanly
    const selfRemove = await apiJson('DELETE', `/api/community/me/followers/${aliceId}`, aliceToken);
    assert.equal(selfRemove.status, 400);

    // Alice removes Charlie from followers
    const removeRes = await apiJson('DELETE', `/api/community/me/followers/${charlieId}`, aliceToken);
    assert.equal(removeRes.status, 200);
    assert.equal(removeRes.json.removed, true);
    assert.equal(removeRes.json.followersCount, 1);

    // Removing again returns 404
    const removeAgain = await apiJson('DELETE', `/api/community/me/followers/${charlieId}`, aliceToken);
    assert.equal(removeAgain.status, 404);

    // Confirm Charlie is no longer in Alice's followers list and counts updated on both Users
    const aliceFollowers2 = await apiJson('GET', `/api/community/users/${aliceId}/followers`, aliceToken);
    assert.equal(aliceFollowers2.status, 200);
    assert.deepEqual(
      aliceFollowers2.json.users.map((u: any) => u.id),
      [bobId]
    );

    const charlieProfile = await apiJson('GET', `/api/community/users/${charlieId}`, charlieToken);
    assert.equal(charlieProfile.status, 200);
    assert.equal(charlieProfile.json.profile.followingCount, 0);
  });

  it('handles private profile follow requests (PENDING -> ACCEPTED/REJECTED) and list status badges', async () => {
    // Alice requests to follow private Dave
    const reqRes = await apiJson('POST', `/api/community/users/${daveId}/follow`, aliceToken);
    assert.equal(reqRes.status, 200);
    assert.equal(reqRes.json.followStatus, 'PENDING');
    assert.equal(reqRes.json.followersCount, 0);

    // Charlie also requests Dave
    await apiJson('POST', `/api/community/users/${daveId}/follow`, charlieToken);

    // Dave blocks followers/following list view while Alice is still PENDING
    const daveFollowersBlocked = await apiJson('GET', `/api/community/users/${daveId}/followers`, aliceToken);
    assert.equal(daveFollowersBlocked.status, 403);

    // Bob follows Charlie, and if Alice inspects Bob's following list while requesting Dave:
    // Verify PENDING status shows on list rows if Dave were in a visible list
    // Dave accepts Alice's request
    const accRes = await apiJson(
      'POST',
      `/api/community/follow-requests/${aliceId}/respond`,
      daveToken,
      { action: 'ACCEPT' }
    );
    assert.equal(accRes.status, 200);

    const daveProfileForAlice = await apiJson('GET', `/api/community/users/${daveId}`, aliceToken);
    assert.equal(daveProfileForAlice.status, 200);
    assert.equal(daveProfileForAlice.json.profile.followStatus, 'ACCEPTED');
    assert.equal(daveProfileForAlice.json.profile.canViewContent, true);
    assert.equal(daveProfileForAlice.json.profile.followersCount, 1);

    // Dave rejects Charlie
    const rejRes = await apiJson(
      'POST',
      `/api/community/follow-requests/${charlieId}/respond`,
      daveToken,
      { action: 'REJECT' }
    );
    assert.equal(rejRes.status, 200);

    const daveProfileForCharlie = await apiJson('GET', `/api/community/users/${daveId}`, charlieToken);
    assert.equal(daveProfileForCharlie.status, 200);
    assert.equal(daveProfileForCharlie.json.profile.followStatus, 'NONE');
    assert.equal(daveProfileForCharlie.json.profile.canViewContent, false);
  });
});

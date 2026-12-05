import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-growth-features-'));
process.env.SQLITE_DB_PATH = path.join(tmpDir, 'test.db');
process.env.COMMUNITY_MEDIA_DIR = path.join(tmpDir, 'community-media');
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_growth_features_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_growth_features_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../socket/index.ts');
const { User } = await import('../models/User.ts');
const { LiveStream } = await import('../models/LiveStream.ts');
const { MatchHighlight } = await import('../models/MatchHighlight.ts');
const { SocialPost } = await import('../models/SocialPost.ts');
const { PlayerProfile, PlayerSportProfile } = await import('../models/PlayerProfile.ts');
const { PushSubscription } = await import('../models/PushSubscription.ts');
const { Poll } = await import('../models/Poll.ts');
const { signAuthToken } = await import('../middleware/auth.ts');

const communityRoutes = (await import('../routes/communityRoutes.ts')).default;
const communityMediaRoutes = (await import('../routes/communityMediaRoutes.ts')).default;
const directChatRoutes = (await import('../routes/directChatRoutes.ts')).default;
const engagementRoutes = (await import('../routes/engagementRoutes.ts')).default;
const pushRoutes = (await import('../routes/pushRoutes.ts')).default;
const playerDirectoryRoutes = (await import('../routes/playerDirectoryRoutes.ts')).default;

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

describe('Growth Features: Voice Notes, Highlight Publish, Web Push, Player Availability & Prediction Polls', () => {
  let adminId = '';
  let adminToken = '';
  let fanAId = '';
  let fanAToken = '';
  let fanBId = '';
  let fanBToken = '';

  before(async () => {
    await connectDatabase();

    const app = express();
    app.use(express.json({ limit: '4mb' }));
    app.use('/api', communityRoutes);
    app.use('/api', communityMediaRoutes);
    app.use('/api', directChatRoutes);
    app.use('/api', engagementRoutes);
    app.use('/api', pushRoutes);
    app.use('/api', playerDirectoryRoutes);

    server = http.createServer(app);
    initSocketServer(server);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as any;
    baseUrl = `http://127.0.0.1:${addr.port}/api`;

    const pwHash = await bcrypt.hash('Password@123', 10);
    const admin: any = await User.create({
      name: 'Growth Admin',
      username: 'growth_admin',
      usernameNormalized: 'growth_admin',
      email: 'growth_admin@example.com',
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

    const fanA: any = await User.create({
      name: 'Rohan Fan',
      username: 'rohan_growth',
      usernameNormalized: 'rohan_growth',
      email: 'rohan_growth@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });

    const fanB: any = await User.create({
      name: 'Priya Fan',
      username: 'priya_growth',
      usernameNormalized: 'priya_growth',
      email: 'priya_growth@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });

    adminId = String(admin._id);
    adminToken = signAuthToken(admin, 'admin');
    fanAId = String(fanA._id);
    fanAToken = signAuthToken(fanA, 'customer');
    fanBId = String(fanB._id);
    fanBToken = signAuthToken(fanB, 'customer');
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('1. Uploads a chat_audio voice note and sends/fetches an audio DM', async () => {
    // Minimal synthetic WebM/Ogg byte payload for audio upload validation
    const audioBytes = Buffer.from('OggS\x00\x02\x00\x00\x00\x00\x00\x00\x00\x00fake-voice-note-data');
    const fd = new FormData();
    fd.append('context', 'chat_audio');
    fd.append('durationSeconds', '4.25');
    fd.append(
      'file',
      new Blob([new Uint8Array(audioBytes)], { type: 'audio/webm' }),
      'voice-note.webm'
    );

    const uploadRes = await fetch(`${baseUrl}/community/media/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${fanAToken}` },
      body: fd,
    });
    const uploadJson: any = await uploadRes.json();
    assert.equal(uploadRes.status, 201);
    assert.equal(uploadJson.media.type, 'audio');
    assert.equal(uploadJson.media.resourceType, 'audio');
    assert.ok(String(uploadJson.media.url || '').includes('/api/community/media/files/'));
    assert.equal(uploadJson.media.durationSeconds, 4.25);

    const dmRes = await apiJson('POST', '/messages/conversations/direct', fanAToken, {
      targetUserId: fanBId,
    });
    assert.ok(dmRes.status === 200 || dmRes.status === 201);
    const convId = dmRes.json.conversation.id;

    const sendAudioRes = await apiJson(
      'POST',
      `/messages/conversations/${convId}/messages`,
      fanAToken,
      {
        messageType: 'audio',
        text: '',
        mediaUrl: uploadJson.media.url,
        mediaPublicId: uploadJson.media.publicId,
        durationSeconds: uploadJson.media.durationSeconds,
      }
    );
    assert.equal(sendAudioRes.status, 201);
    assert.equal(sendAudioRes.json.message.messageType, 'audio');
    assert.equal(sendAudioRes.json.message.mediaUrl, uploadJson.media.url);
    assert.equal(sendAudioRes.json.message.durationSeconds, 4.25);

    const listRes = await apiJson(
      'GET',
      `/messages/conversations/${convId}/messages`,
      fanBToken
    );
    assert.equal(listRes.status, 200);
    const audioMsg = (listRes.json.messages || []).find(
      (m: any) => m.id === sendAudioRes.json.message.id
    );
    assert.ok(audioMsg);
    assert.equal(audioMsg.messageType, 'audio');
    assert.equal(audioMsg.durationSeconds, 4.25);
  });

  it('2. Publishes a match highlight to Community Updates and remains idempotent on retry', async () => {
    const stream: any = await LiveStream.create({
      teamAName: 'Jaipur Lions',
      teamBName: 'Kota Tigers',
      gameName: 'Cricket',
      matchTitle: 'Jaipur Lions vs Kota Tigers',
      youtubeVideoId: 'dQw4w9WgXcQ',
      status: 'LIVE',
      broadcastPublished: true,
      createdBy: adminId,
    });

    const highlight: any = await MatchHighlight.create({
      liveStreamId: stream._id,
      eventType: 'SIX',
      videoTimestampSeconds: 125,
      description: 'Massive six over deep mid-wicket!',
      teamSide: 'A',
      playerName: 'Arjun',
      createdBy: adminId,
      auditTrail: [],
    });

    // Customer portal cannot publish highlights to Updates
    const forbiddenRes = await apiJson(
      'POST',
      `/highlights/${highlight._id.toString()}/publish-community`,
      fanAToken,
      {}
    );
    assert.equal(forbiddenRes.status, 403);

    const firstPub = await apiJson(
      'POST',
      `/highlights/${highlight._id.toString()}/publish-community`,
      adminToken,
      {}
    );
    assert.equal(firstPub.status, 201);
    assert.ok(firstPub.json.post?.id);
    assert.equal(firstPub.json.post?.approvalStatus, 'APPROVED');
    assert.equal(firstPub.json.post?.category, 'MATCH_MEDIA');
    assert.equal(firstPub.json.highlight?.publishedPostId, firstPub.json.post.id);

    const savedPost: any = await SocialPost.findById(firstPub.json.post.id).lean();
    assert.ok(savedPost);
    assert.match(String(savedPost.caption || ''), /\[SIX\].*Arjun.*2:05/s);

    // Second call returns alreadyPublished: true without creating duplicate post
    const secondPub = await apiJson(
      'POST',
      `/highlights/${highlight._id.toString()}/publish-community`,
      adminToken,
      {}
    );
    assert.equal(secondPub.status, 200);
    assert.equal(secondPub.json.alreadyPublished, true);
    assert.equal(secondPub.json.post?.id, firstPub.json.post.id);
  });

  it('3. Registers and removes Web Push subscriptions while updating user preferences', async () => {
    const keyRes = await apiJson('GET', '/push/vapid-public-key');
    assert.equal(keyRes.status, 200);
    assert.ok(typeof keyRes.json.publicKey === 'string' && keyRes.json.publicKey.length > 20);

    const subEndpoint = 'https://push.example.test/sub/fan-a-device-1';
    const subRes = await apiJson('POST', '/push/subscribe', fanAToken, {
      platform: 'web',
      subscription: {
        endpoint: subEndpoint,
        keys: {
          p256dh: 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U',
          auth: 'tBHItJI5svbpez7KI4CCXg',
        },
      },
    });
    assert.equal(subRes.status, 201);
    assert.equal(subRes.json.subscribed, true);

    const savedSub: any = await PushSubscription.findOne({ endpoint: subEndpoint }).lean();
    assert.ok(savedSub);
    assert.equal(String(savedSub.userId), fanAId);

    const userAfterSub: any = await User.findById(fanAId).lean();
    assert.equal(userAfterSub?.notificationPreferences?.browserPushEnabled, true);

    const unsubRes = await apiJson('DELETE', '/push/unsubscribe', fanAToken, {
      endpoint: subEndpoint,
    });
    assert.equal(unsubRes.status, 200);
    assert.equal(unsubRes.json.remaining, 0);

    const userAfterUnsub: any = await User.findById(fanAId).lean();
    assert.equal(userAfterUnsub?.notificationPreferences?.browserPushEnabled, false);
  });

  it('4. Updates player availability badge and filters public verified players directory', async () => {
    const profile: any = await PlayerProfile.create({
      userId: fanAId,
      uniquePlayerId: 'ML-2026-000901',
      uniquePlayerSeq: 901,
      fullName: 'Rohan Opening Batsman',
      dateOfBirth: '1999-05-14',
      mobileNumber: '9876543210',
      email: 'rohan_growth@example.com',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      approvalStatus: 'APPROVED',
      approvedAt: new Date(),
      privacySettings: {
        showCity: true,
        showEmail: false,
        showPhone: false,
        showAcademyAffiliations: true,
        allowPublicSearch: true,
      },
    });

    await PlayerSportProfile.create({
      playerProfileId: profile._id,
      userId: fanAId,
      sportName: 'Cricket',
      playingRole: 'Opener',
      playingPosition: 'Top Order',
    });

    const badStatusRes = await apiJson('PATCH', '/player-profiles/me/availability', fanAToken, {
      availabilityStatus: 'INVALID_STATUS',
    });
    assert.equal(badStatusRes.status, 400);

    const updateRes = await apiJson('PATCH', '/player-profiles/me/availability', fanAToken, {
      availabilityStatus: 'OPEN_TO_JOIN',
      availabilityNote: 'Available for weekend T20 tournaments in Pune',
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.json.availabilityStatus, 'OPEN_TO_JOIN');
    assert.equal(
      updateRes.json.availabilityNote,
      'Available for weekend T20 tournaments in Pune'
    );

    const matchAvailable = await apiJson(
      'GET',
      '/player-profiles/public?availability=AVAILABLE'
    );
    assert.equal(matchAvailable.status, 200);
    assert.equal(matchAvailable.json.players.length, 1);
    assert.equal(matchAvailable.json.players[0].availabilityStatus, 'OPEN_TO_JOIN');

    const matchSpecific = await apiJson(
      'GET',
      '/player-profiles/public?availability=OPEN_TO_JOIN'
    );
    assert.equal(matchSpecific.status, 200);
    assert.equal(matchSpecific.json.players.length, 1);

    const mismatchTrials = await apiJson(
      'GET',
      '/player-profiles/public?availability=LOOKING_FOR_TRIALS'
    );
    assert.equal(mismatchTrials.status, 200);
    assert.equal(mismatchTrials.json.players.length, 0);

    // Clearing status removes note and excludes from AVAILABLE filter
    const clearRes = await apiJson('PATCH', '/player-profiles/me/availability', fanAToken, {
      availabilityStatus: 'NONE',
      availabilityNote: 'Should be cleared',
    });
    assert.equal(clearRes.status, 200);
    assert.equal(clearRes.json.availabilityStatus, 'NONE');
    assert.equal(clearRes.json.availabilityNote, '');

    const afterClear = await apiJson(
      'GET',
      '/player-profiles/public?availability=AVAILABLE'
    );
    assert.equal(afterClear.status, 200);
    assert.equal(afterClear.json.players.length, 0);
  });

  it('5. Lazily creates match prediction poll, increments SQLite positional votes, and prevents double voting', async () => {
    const stream: any = await LiveStream.create({
      teamAName: 'Mumbai Strikers',
      teamBName: 'Delhi Royals',
      gameName: 'Kabaddi',
      matchTitle: 'Mumbai Strikers vs Delhi Royals',
      status: 'LIVE',
      broadcastPublished: true,
      createdBy: adminId,
    });
    const streamId = stream._id.toString();

    const getRes = await apiJson('GET', `/live/${streamId}/prediction-poll`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.json.poll.status, 'OPEN');
    assert.equal(getRes.json.poll.isPredictionPoll, true);
    assert.equal(getRes.json.poll.options.length, 2);
    assert.equal(getRes.json.poll.options[0].label, 'Mumbai Strikers');
    assert.equal(getRes.json.poll.options[1].label, 'Delhi Royals');
    assert.equal(getRes.json.poll.totalVotes, 0);

    const voteARes = await apiJson(
      'POST',
      `/live/${streamId}/prediction-poll/vote`,
      fanAToken,
      { side: 'A' }
    );
    assert.equal(voteARes.status, 200);
    assert.equal(voteARes.json.poll.totalVotes, 1);
    assert.equal(voteARes.json.poll.options[0].votes, 1);
    assert.equal(voteARes.json.poll.options[1].votes, 0);
    assert.equal(voteARes.json.poll.userVotedOptionId, 'opt_team_a');

    // Duplicate vote rejected with 409
    const dupVoteRes = await apiJson(
      'POST',
      `/live/${streamId}/prediction-poll/vote`,
      fanAToken,
      { side: 'B' }
    );
    assert.equal(dupVoteRes.status, 409);

    // Second user votes for team B
    const voteBRes = await apiJson(
      'POST',
      `/live/${streamId}/prediction-poll/vote`,
      fanBToken,
      { side: 'B' }
    );
    assert.equal(voteBRes.status, 200);
    assert.equal(voteBRes.json.poll.totalVotes, 2);
    assert.equal(voteBRes.json.poll.options[0].votes, 1);
    assert.equal(voteBRes.json.poll.options[1].votes, 1);
    assert.equal(voteBRes.json.poll.userVotedOptionId, 'opt_team_b');

    const pollCount = await Poll.countDocuments({ liveStreamId: stream._id, isPredictionPoll: true });
    assert.equal(pollCount, 1);
  });
});

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-huddle-eco-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_huddle_ecosystem_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_huddle_ecosystem_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../socket/index.ts');
const { User } = await import('../models/User.ts');
const { Team } = await import('../models/Team.ts');
const { TeamMembership } = await import('../models/TeamSocial.ts');
const { Academy } = await import('../models/Academy.ts');
const { Tournament } = await import('../models/Tournament.ts');
const { LiveStream } = await import('../models/LiveStream.ts');
const { LiveScore } = await import('../models/LiveScore.ts');
const { Player } = await import('../models/Player.ts');
const { PlayerProfile, PlayerSportProfile } = await import('../models/PlayerProfile.ts');
const { PlayerMatchStat } = await import('../models/PlayerMatchStat.ts');
const { signAuthToken } = await import('../middleware/auth.ts');

const huddleEcosystemRoutes = (await import('../routes/huddleEcosystemRoutes.ts')).default;
const huddleRoutes = (await import('../routes/huddleRoutes.ts')).default;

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

describe('Advanced Sports Huddle Ecosystem', () => {
  let captainId = '';
  let captainToken = '';
  let teammateId = '';
  let teammateToken = '';
  let outsiderId = '';
  let outsiderToken = '';

  let teamId = '';
  let academyId = '';
  let tournamentId = '';
  let liveStreamId = '';
  let endedStreamId = '';
  let createdHuddleId = '';

  before(async () => {
    await connectDatabase();

    const app = express();
    app.use(express.json({ limit: '4mb' }));
    // Exact production order: ecosystem routes BEFORE huddleRoutes so static paths never collide with /:id
    app.use('/api', huddleEcosystemRoutes);
    app.use('/api', huddleRoutes);

    server = http.createServer(app);
    initSocketServer(server);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address() as any;
    baseUrl = `http://127.0.0.1:${addr.port}/api`;

    const pwHash = await bcrypt.hash('Password@123', 10);
    const captain: any = await User.create({
      name: 'Nikhil Captain',
      username: 'nikhil_eco_cap',
      usernameNormalized: 'nikhil_eco_cap',
      email: 'nikhil_eco@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });
    const teammate: any = await User.create({
      name: 'Rohit Mate',
      username: 'rohit_eco_mate',
      usernameNormalized: 'rohit_eco_mate',
      email: 'rohit_eco@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });
    const outsider: any = await User.create({
      name: 'Vikram Outsider',
      username: 'vikram_eco_out',
      usernameNormalized: 'vikram_eco_out',
      email: 'vikram_eco@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });

    captainId = String(captain._id);
    teammateId = String(teammate._id);
    outsiderId = String(outsider._id);

    captainToken = signAuthToken(captain, 'customer');
    teammateToken = signAuthToken(teammate, 'customer');
    outsiderToken = signAuthToken(outsider, 'customer');

    const team: any = await Team.create({
      name: 'Chandena Jaat XI',
      sportType: 'Cricket',
      city: 'Delhi',
      status: 'ACTIVE',
      createdBy: captain._id,
    });
    teamId = String(team._id);

    await TeamMembership.create({
      teamId: team._id,
      userId: teammate._id,
      status: 'APPROVED',
      roleInTeam: 'PLAYER',
    });

    const academy: any = await Academy.create({
      ownerUserId: captain._id,
      name: 'Shree Ram Sports Academy',
      description: 'Premier multi-sport cricket and football coaching centre.',
      ownerManagerName: 'Nikhil Captain',
      contactMobile: '9876543210',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      fullAddress: 'Sector 12, Dwarka, New Delhi',
      approvalStatus: 'APPROVED',
    });
    academyId = String(academy._id);

    const tournament: any = await Tournament.create({
      name: 'District Championship Cup',
      sportType: 'Cricket',
      status: 'ONGOING',
      approvalStatus: 'APPROVED',
      isPublished: true,
      createdBy: captain._id,
    });
    tournamentId = String(tournament._id);

    const stream: any = await LiveStream.create({
      matchTitle: 'Chandena Jaat XI vs City Warriors',
      tournamentId: tournament._id,
      tournamentName: tournament.name,
      gameName: 'Cricket',
      teamAName: 'Chandena Jaat XI',
      teamBName: 'City Warriors',
      location: 'Delhi Stadium',
      status: 'LIVE',
      createdBy: captain._id,
    });
    liveStreamId = String(stream._id);

    await LiveScore.create({
      liveStreamId: stream._id,
      sportType: 'Cricket',
      teamAScore: 182,
      teamBScore: 165,
      matchStatus: 'Chandena Jaat XI need 1 run to win',
      sportSpecificDetails: {
        wicketsA: 4,
        oversA: '20.0',
        wicketsB: 8,
        oversB: '19.4',
      },
    });

    const endedStream: any = await LiveStream.create({
      matchTitle: 'Chandena Jaat XI vs Royal Kings',
      tournamentId: tournament._id,
      tournamentName: tournament.name,
      gameName: 'Cricket',
      teamAName: 'Chandena Jaat XI',
      teamBName: 'Royal Kings',
      location: 'Delhi Ground',
      status: 'ENDED',
      createdBy: captain._id,
    });
    endedStreamId = String(endedStream._id);

    await LiveScore.create({
      liveStreamId: endedStream._id,
      sportType: 'Cricket',
      teamAScore: 210,
      teamBScore: 188,
      resultStatus: 'DECLARED',
      winnerTeamName: 'Chandena Jaat XI',
      winningMargin: '22 runs',
    });

    const profile: any = await PlayerProfile.create({
      userId: captain._id,
      fullName: 'Nikhil Captain',
      dateOfBirth: '1999-05-12',
      mobileNumber: '9876543210',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      approvalStatus: 'APPROVED',
    });

    await PlayerSportProfile.create({
      playerProfileId: profile._id,
      userId: captain._id,
      sportName: 'Cricket',
      playingRole: 'All-Rounder',
    });

    const matchPlayer: any = await Player.create({
      name: 'Nikhil Captain',
      createdBy: captain._id,
      isVerified: true,
      teamId: team._id,
      sportType: 'Cricket',
    });

    await PlayerMatchStat.create({
      liveStreamId: endedStream._id,
      playerId: matchPlayer._id,
      sportType: 'Cricket',
      runs: 78,
      ballsFaced: 46,
      wickets: 3,
      sixes: 4,
      fours: 8,
      isMvp: true,
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('searches across players, teams, academies, and tournaments', async () => {
    const res = await apiJson('GET', '/community/huddles/mention-search?q=', captainToken);
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.json?.results), 'results should be an array');

    const types = new Set(res.json.results.map((x: any) => x.entityType));
    assert.ok(types.has('team'), 'should include teams');
    assert.ok(types.has('academy'), 'should include approved academies');
    assert.ok(types.has('tournament'), 'should include published tournaments');

    const teamOnly = await apiJson('GET', '/community/huddles/mention-search?type=teams&q=Chandena', captainToken);
    assert.equal(teamOnly.status, 200);
    assert.ok(teamOnly.json.results.every((x: any) => x.entityType === 'team'));
    assert.ok(teamOnly.json.results.some((x: any) => x.entityId === teamId));
  });

  it('keeps user mentions strictly hidden when showMentionedPeople=false while keeping entity mentions visible', async () => {
    const createRes = await apiJson('POST', '/community/huddles', captainToken, {
      mediaType: 'image',
      mediaUrl: 'https://example.com/story.jpg',
      caption: 'Big win tonight!',
      privacy: 'public',
      showMentionedPeople: false,
      mentionedUsers: [{ id: teammateId, kind: 'user' }],
      entityMentions: [
        {
          entityType: 'team',
          entityId: teamId,
          x: 42,
          y: 65,
          scale: 1.1,
          rotation: -4,
          styleVariant: 'orange-accent',
        },
        {
          entityType: 'academy',
          entityId: academyId,
          x: 50,
          y: 76,
          scale: 1,
          rotation: 0,
          styleVariant: 'white-pill',
        },
        {
          entityType: 'tournament',
          entityId: tournamentId,
          x: 60,
          y: 35,
          scale: 0.9,
          rotation: 2,
          styleVariant: 'outline-neon',
        },
      ],
      interactiveStickers: [
        {
          id: 'stk_live_ok',
          type: 'live_score',
          matchId: liveStreamId,
          x: 50,
          y: 45,
          scale: 1,
          rotation: 0,
          displayMode: 'expanded',
          // Forged score MUST be overwritten server-side
          scoreSnapshot: { teamAScoreLabel: '999/0' },
        },
        {
          id: 'stk_live_fake',
          type: 'live_score',
          matchId: '000000000000000000000000',
          x: 50,
          y: 50,
        },
        {
          id: 'stk_stats_ok',
          type: 'player_stats',
          sportType: 'Cricket',
          selectedKeys: ['runs', 'wickets'],
          x: 50,
          y: 25,
          // Forged stats MUST be overwritten server-side
          statsSnapshot: { stats: [{ key: 'runs', label: 'Runs', value: '99999' }] },
        },
        {
          id: 'stk_poll',
          type: 'poll',
          question: 'Who wins the final?',
          optionA: 'Chandena',
          optionB: 'Warriors',
          x: 50,
          y: 55,
        },
        {
          id: 'stk_q',
          type: 'questions',
          question: 'Ask me about today!',
          x: 50,
          y: 80,
        },
      ],
    });

    assert.equal(createRes.status, 201, JSON.stringify(createRes.json));
    createdHuddleId = createRes.json?.huddle?.id || '';
    assert.ok(createdHuddleId);

    // Owner view: MUST see mentionedUsers + entityMentions
    const ownerFeed = await apiJson('GET', '/community/huddles', captainToken);
    assert.equal(ownerFeed.status, 200);
    const ownerGroup = (ownerFeed.json.groups || []).find((g: any) => g.isOwn);
    const ownerItem = ownerGroup?.items?.find((i: any) => i.id === createdHuddleId);
    assert.ok(ownerItem, 'owner should see created huddle');
    assert.equal(ownerItem.mentionedUsers.length, 1);
    assert.equal(ownerItem.entityMentions.length, 3);
    assert.equal(ownerItem.entityMentions[0].styleVariant, 'orange-accent');

    // Server-authoritative live score check (forged 999/0 discarded, invalid matchId dropped)
    const liveSticker = ownerItem.interactiveStickers.find((s: any) => s.id === 'stk_live_ok');
    assert.ok(liveSticker, 'valid live_score sticker preserved');
    assert.equal(liveSticker.scoreSnapshot.teamAScoreLabel, '182/4');
    assert.equal(liveSticker.scoreSnapshot.teamASubLabel, '(20.0)');
    assert.equal(
      ownerItem.interactiveStickers.some((s: any) => s.id === 'stk_live_fake'),
      false,
      'invalid live_score sticker must be rejected'
    );

    // Server-authoritative player stats check (forged 99999 discarded)
    const statsSticker = ownerItem.interactiveStickers.find((s: any) => s.id === 'stk_stats_ok');
    assert.ok(statsSticker, 'valid player_stats sticker preserved');
    const runsStat = statsSticker.statsSnapshot.stats.find((st: any) => st.key === 'runs');
    assert.equal(String(runsStat?.value), '78');

    // Non-owner view: mentionedUsers MUST be strictly empty, entityMentions MUST be visible
    const otherFeed = await apiJson('GET', '/community/huddles', outsiderToken);
    assert.equal(otherFeed.status, 200);
    const capGroup = (otherFeed.json.groups || []).find(
      (g: any) => g.author?.id === captainId
    );
    const otherItem = capGroup?.items?.find((i: any) => i.id === createdHuddleId);
    assert.ok(otherItem, 'outsider should see public huddle');
    assert.deepEqual(otherItem.mentionedUsers, [], 'hidden user mentions must be stripped for non-owners');
    assert.equal(otherItem.entityMentions.length, 3, 'entity mentions remain visible on canvas');

    // Single-huddle fetch (deep link / shared DM) as another user AND as guest
    const singleOther = await apiJson('GET', `/community/huddles/${createdHuddleId}`, outsiderToken);
    assert.equal(singleOther.status, 200);
    assert.deepEqual(singleOther.json.huddle.mentionedUsers, []);
    assert.equal(singleOther.json.huddle.entityMentions.length, 3);

    const singleGuest = await apiJson('GET', `/community/huddles/${createdHuddleId}`);
    assert.equal(singleGuest.status, 200);
    assert.deepEqual(singleGuest.json.huddle.mentionedUsers, []);
    assert.equal(singleGuest.json.huddle.entityMentions.length, 3);
  });

  it('supports real-time poll voting (idempotent update) and question replies', async () => {
    const v1 = await apiJson(
      'POST',
      `/community/huddles/${createdHuddleId}/stickers/stk_poll/vote`,
      teammateToken,
      { choice: 'A' }
    );
    assert.equal(v1.status, 200);
    assert.equal(v1.json.tally.countA, 1);
    assert.equal(v1.json.tally.countB, 0);
    assert.equal(v1.json.tally.myChoice, 'A');

    // Same user switches vote to B
    const v2 = await apiJson(
      'POST',
      `/community/huddles/${createdHuddleId}/stickers/stk_poll/vote`,
      teammateToken,
      { choice: 'B' }
    );
    assert.equal(v2.status, 200);
    assert.equal(v2.json.tally.countA, 0);
    assert.equal(v2.json.tally.countB, 1);
    assert.equal(v2.json.tally.total, 1);

    const tallies = await apiJson(
      'GET',
      `/community/huddles/${createdHuddleId}/sticker-votes`,
      outsiderToken
    );
    assert.equal(tallies.status, 200);
    assert.equal(tallies.json.tallies.stk_poll.countB, 1);

    const qRes = await apiJson(
      'POST',
      `/community/huddles/${createdHuddleId}/stickers/stk_q/reply`,
      outsiderToken,
      { text: 'Awesome knock today!' }
    );
    assert.equal(qRes.status, 201);
  });

  it('enforces Team Huddle RBAC across captain, squad member, and outsider', async () => {
    // Non-captain cannot create
    const denied = await apiJson('POST', '/community/huddles/team', teammateToken, {
      teamId,
      title: 'Unauthorized Session',
    });
    assert.equal(denied.status, 403);

    // Captain creates
    const created = await apiJson('POST', '/community/huddles/team', captainToken, {
      teamId,
      title: 'Matchday Story',
      prompt: 'Drop your best clip!',
    });
    assert.equal(created.status, 201);
    const sessionId = created.json.sessionId;

    // Outsider cannot contribute
    const outRes = await apiJson(
      'POST',
      `/community/huddles/team/${sessionId}/contribute`,
      outsiderToken,
      { mediaType: 'image', mediaUrl: 'https://example.com/outsider.jpg' }
    );
    assert.equal(outRes.status, 403);

    // Teammate contributes -> starts PENDING
    const memRes = await apiJson(
      'POST',
      `/community/huddles/team/${sessionId}/contribute`,
      teammateToken,
      { mediaType: 'image', mediaUrl: 'https://example.com/mate.jpg', caption: 'Squad energy!' }
    );
    assert.equal(memRes.status, 201);
    assert.equal(memRes.json.status, 'PENDING');
    const cid = memRes.json.contributionId;

    // Teammate cannot self-approve
    const selfApprove = await apiJson(
      'PATCH',
      `/community/huddles/team/${sessionId}/contributions/${cid}`,
      teammateToken,
      { status: 'APPROVED' }
    );
    assert.equal(selfApprove.status, 403);

    // Captain approves & publishes
    const approve = await apiJson(
      'PATCH',
      `/community/huddles/team/${sessionId}/contributions/${cid}`,
      captainToken,
      { status: 'APPROVED' }
    );
    assert.equal(approve.status, 200);

    const publish = await apiJson(
      'POST',
      `/community/huddles/team/${sessionId}/publish`,
      captainToken,
      {}
    );
    assert.equal(publish.status, 200);
    assert.equal(publish.json.huddleIds.length, 1);
  });

  it('supports Match Memories, Open Challenges, and verified Achievement suggestions', async () => {
    // Match memory from completed match
    const mem = await apiJson('POST', '/community/huddles/memories', captainToken, {
      matchId: endedStreamId,
      title: 'Semi-Final Classic',
    });
    assert.equal(mem.status, 201);

    const memList = await apiJson('GET', '/community/huddles/memories', outsiderToken);
    assert.equal(memList.status, 200);
    assert.ok(memList.json.memories.some((m: any) => m.title === 'Semi-Final Classic'));

    // Open challenge + response
    const ch = await apiJson('POST', '/community/huddles/challenges', captainToken, {
      title: 'Hit the stumps from 20m',
      sportType: 'Cricket',
      difficulty: 'Pro',
      rules: 'One clean direct hit.',
    });
    assert.equal(ch.status, 201);
    const chId = ch.json.challengeId;
    assert.ok(chId);

    const resp = await apiJson(
      'POST',
      `/community/huddles/challenges/${chId}/respond`,
      teammateToken,
      { mediaType: 'video', mediaUrl: 'https://example.com/hit.mp4', caption: 'Got it!' }
    );
    assert.equal(resp.status, 201);

    const chDetail = await apiJson('GET', `/community/huddles/challenges/${chId}`, outsiderToken);
    assert.equal(chDetail.status, 200);
    assert.equal(chDetail.json.challenge.responsesCount, 1);
    assert.equal(chDetail.json.challenge.participantsCount, 2);

    // Verified achievement suggestions (78 runs, 3 wickets, MOTM)
    const ach = await apiJson('GET', '/community/huddles/achievements/suggestions', captainToken);
    assert.equal(ach.status, 200);
    assert.ok(ach.json.suggestions.length >= 1, 'should detect verified milestone from real PlayerMatchStat');
  });

  it('enforces Story Settings privacy, creator mute, reactions/replies, owner activity inbox, and Highlights CRUD', async () => {
    // Configure Close Friends (teammate only), hideStoryFrom (none initially), reply privacy
    const setRes = await apiJson('PUT', '/community/huddles/settings', captainToken, {
      defaultAudience: 'public',
      whoCanReply: 'everyone',
      closeFriendsIds: [teammateId],
      customAllowedUserIds: [teammateId],
      hideStoryFromUserIds: [],
    });
    assert.equal(setRes.status, 200);
    assert.ok(setRes.json.settings.closeFriendsIds.includes(teammateId));

    // Reject unsafe javascript: linkSticker URL
    const unsafeRes = await apiJson('POST', '/community/huddles', captainToken, {
      mediaType: 'text',
      textCard: { text: 'Bad link test', bgStyle: 'ember' },
      privacy: 'public',
      linkSticker: { url: 'javascript:alert(1)', label: 'Bad' },
    });
    // Server either strips unsafe linkSticker or rejects with 400
    assert.ok(
      unsafeRes.status === 400 ||
        !unsafeRes.json?.huddle?.linkSticker?.url?.toLowerCase().startsWith('javascript:')
    );

    // Create Close Friends huddle with safe https linkSticker
    const cfRes = await apiJson('POST', '/community/huddles', captainToken, {
      mediaType: 'text',
      textCard: { text: 'Close Friends Only!', bgStyle: 'turf' },
      privacy: 'close_friends',
      linkSticker: { url: 'https://maidanlive.example/match', label: 'Watch Live' },
    });
    assert.equal(cfRes.status, 201);
    const cfHuddleId = cfRes.json.huddle.id;

    // Teammate reacts & replies to Close Friends story
    const reactRes = await apiJson(
      'POST',
      `/community/huddles/${cfHuddleId}/react`,
      teammateToken,
      { emoji: '🔥', keepIfExists: true }
    );
    assert.equal(reactRes.status, 200);
    assert.equal(reactRes.json.reactedByMe, true);

    const replyRes = await apiJson(
      'POST',
      `/community/huddles/${cfHuddleId}/reply`,
      teammateToken,
      { text: 'Great match captain!' }
    );
    assert.equal(replyRes.status, 201);

    // Outsider cannot read owner-only activity inbox
    const actForbidden = await apiJson(
      'GET',
      `/community/huddles/${cfHuddleId}/activity`,
      outsiderToken
    );
    assert.equal(actForbidden.status, 403);

    // Owner reads activity inbox with hydrated reaction & reply
    const actOk = await apiJson(
      'GET',
      `/community/huddles/${cfHuddleId}/activity`,
      captainToken
    );
    assert.equal(actOk.status, 200);
    assert.equal(actOk.json.totalReactions, 1);
    assert.equal(actOk.json.totalReplies, 1);
    assert.equal(actOk.json.emojiSummary[0].emoji, '🔥');
    assert.equal(actOk.json.replies[0].text, 'Great match captain!');

    // Toggle creator mute on & off
    const muteOn = await apiJson(
      'POST',
      `/community/huddles/authors/${captainId}/mute`,
      outsiderToken,
      {}
    );
    assert.equal(muteOn.status, 200);
    assert.equal(muteOn.json.muted, true);

    const muteOff = await apiJson(
      'POST',
      `/community/huddles/authors/${captainId}/mute`,
      outsiderToken,
      {}
    );
    assert.equal(muteOff.status, 200);
    assert.equal(muteOff.json.muted, false);

    // Highlights CRUD: owner creates, public lists, outsider cannot delete, owner deletes
    const hlCreate = await apiJson('POST', '/community/huddles/highlights', captainToken, {
      title: 'Best Moments',
      huddleIds: [cfHuddleId],
    });
    assert.equal(hlCreate.status, 201);
    const hlId = hlCreate.json.highlight.id;

    const hlList = await apiJson(
      'GET',
      `/community/huddles/highlights/${captainId}`,
      outsiderToken
    );
    assert.equal(hlList.status, 200);
    assert.ok(hlList.json.highlights.some((h: any) => h.id === hlId));

    const hlDelForbidden = await apiJson(
      'DELETE',
      `/community/huddles/highlights/${hlId}`,
      outsiderToken
    );
    assert.equal(hlDelForbidden.status, 403);

    const hlDelOk = await apiJson(
      'DELETE',
      `/community/huddles/highlights/${hlId}`,
      captainToken
    );
    assert.equal(hlDelOk.status, 200);
  });
});

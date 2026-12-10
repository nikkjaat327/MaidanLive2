import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-ux-upgrade-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
const tmpMediaDir = path.join(tmpDir, 'community-media');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
process.env.COMMUNITY_MEDIA_DIR = tmpMediaDir;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_ux_upgrade_workflows_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_for_ux_upgrade_workflows_12345';
delete process.env.CLOUDINARY_CLOUD_NAME;
delete process.env.CLOUDINARY_API_KEY;
delete process.env.CLOUDINARY_API_SECRET;
delete process.env.CLOUDINARY_URL;
process.env.REELS_ALLOW_LOCAL_FALLBACK = 'true';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../socket/index.ts');
const { User } = await import('../models/User.ts');
const { UserFollow } = await import('../models/UserFollow.ts');
const { PlayerProfile } = await import('../models/PlayerProfile.ts');
const { Academy } = await import('../models/Academy.ts');
const { Notification } = await import('../models/Notification.ts');
const { buildCloudinaryReelThumbnailUrl } = await import('../services/cloudinaryService.ts');
const { signAuthToken } = await import('../middleware/auth.ts');

const reelRoutes = (await import('../routes/reelRoutes.ts')).default;
const communityMediaRoutes = (await import('../routes/communityMediaRoutes.ts')).default;
const teamSocialRoutes = (await import('../routes/teamSocialRoutes.ts')).default;
const entityRoutes = (await import('../routes/entityRoutes.ts')).default;
const academyRoutes = (await import('../routes/academyRoutes.ts')).default;

let server: http.Server;
let originUrl = '';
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

async function uploadLocalReelVideo(token: string, filename = 'drill.webm') {
  const form = new FormData();
  const videoBytes = Buffer.from('WEBM_SYNTHETIC_UX_UPGRADE_DRILL_STREAM_0123456789');
  form.append('file', new Blob([videoBytes], { type: 'video/webm' }), filename);
  form.append('durationSeconds', '12');
  form.append('width', '720');
  form.append('height', '1280');

  const res = await fetch(`${baseUrl}/reels/upload-local`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  assert.equal(res.status, 201);
  return (await res.json()) as any;
}

describe('MaidanLive 5-Area UX Upgrade Workflows', () => {
  let captainUser: any;
  let captainToken = '';
  let verifiedPlayerUser: any;
  let verifiedPlayerToken = '';
  let spectatorUser: any;
  let spectatorToken = '';
  let academyOwnerUser: any;
  let academyOwnerToken = '';
  let outsiderUser: any;
  let outsiderToken = '';

  let teamId = '';
  let otherTeamId = '';
  let academyId = '';

  before(async () => {
    await connectDatabase();

    captainUser = await User.create({
      name: 'Captain Rohan',
      username: 'rohan_cap',
      usernameNormalized: 'rohan_cap',
      email: 'rohan-ux@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    verifiedPlayerUser = await User.create({
      name: 'Verified Aarav',
      username: 'aarav_verified',
      usernameNormalized: 'aarav_verified',
      email: 'aarav-ux@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    spectatorUser = await User.create({
      name: 'Spectator Neha',
      username: 'neha_fan',
      usernameNormalized: 'neha_fan',
      email: 'neha-ux@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    academyOwnerUser = await User.create({
      name: 'Coach Vikram',
      username: 'vikram_coach',
      usernameNormalized: 'vikram_coach',
      email: 'vikram-ux@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    outsiderUser = await User.create({
      name: 'Outsider Kabir',
      username: 'kabir_out',
      usernameNormalized: 'kabir_out',
      email: 'kabir-ux@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });

    await PlayerProfile.create([
      {
        userId: verifiedPlayerUser._id,
        uniquePlayerId: 'ML-AARAV-77',
        fullName: 'Verified Aarav',
        dateOfBirth: '2001-04-12',
        mobileNumber: '9876501234',
        city: 'Pune',
        state: 'Maharashtra',
        approvalStatus: 'APPROVED',
      },
      {
        userId: captainUser._id,
        uniquePlayerId: 'ML-ROHAN-11',
        fullName: 'Captain Rohan',
        dateOfBirth: '1999-08-21',
        mobileNumber: '9876501111',
        city: 'Pune',
        state: 'Maharashtra',
        approvalStatus: 'APPROVED',
      },
      {
        userId: outsiderUser._id,
        uniquePlayerId: 'ML-KABIR-99',
        fullName: 'Outsider Kabir',
        dateOfBirth: '2000-02-14',
        mobileNumber: '9876509999',
        city: 'Mumbai',
        state: 'Maharashtra',
        approvalStatus: 'APPROVED',
      },
    ]);

    await UserFollow.create({
      followerUserId: spectatorUser._id,
      followingUserId: captainUser._id,
      status: 'ACCEPTED',
    });

    const academyDoc: any = await Academy.create({
      ownerUserId: academyOwnerUser._id,
      name: 'Deccan Pace Academy',
      city: 'Pune',
      state: 'Maharashtra',
      fullAddress: 'Shivaji Nagar Ground',
      ownerManagerName: 'Coach Vikram',
      contactMobile: '9811122233',
      approvalStatus: 'APPROVED',
      admissionOpen: true,
      approvedAt: new Date(),
    });
    academyId = String(academyDoc._id);

    captainToken = signAuthToken(captainUser, 'customer');
    verifiedPlayerToken = signAuthToken(verifiedPlayerUser, 'customer');
    spectatorToken = signAuthToken(spectatorUser, 'customer');
    academyOwnerToken = signAuthToken(academyOwnerUser, 'customer');
    outsiderToken = signAuthToken(outsiderUser, 'customer');

    const app = express();
    app.use(express.json({ limit: '4mb' }));
    app.use('/api', communityMediaRoutes);
    app.use('/api', reelRoutes);
    app.use('/api', teamSocialRoutes);
    app.use('/api', entityRoutes);
    app.use('/api', academyRoutes);

    server = http.createServer(app);
    initSocketServer(server);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as { port: number };
        originUrl = `http://127.0.0.1:${addr.port}`;
        baseUrl = `${originUrl}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('1. Skills Video: persists skillTag & coverTimestampSeconds, supports Following/Verified feeds and COACH_FEEDBACK comments', async () => {
    const thumbWithCover = buildCloudinaryReelThumbnailUrl(
      'https://res.cloudinary.com/demo-maidan/video/upload/v1700000000/maidanlive/reels/yorker.mp4',
      3.5
    );
    assert.ok(thumbWithCover.includes('/so_3.5,f_jpg'));

    const capMedia = await uploadLocalReelVideo(captainToken, 'yorker-drill.webm');
    const verMedia = await uploadLocalReelVideo(verifiedPlayerToken, 'raid-drill.webm');
    const ownerMedia = await uploadLocalReelVideo(academyOwnerToken, 'cone-drill.webm');

    const capReelRes = await apiJson('POST', '/reels', captainToken, {
      rawUrl: capMedia.rawUrl,
      publicId: capMedia.publicId,
      storageProvider: 'local',
      durationSeconds: 12,
      width: 720,
      height: 1280,
      bytes: capMedia.bytes,
      mimeType: 'video/webm',
      caption: 'Death overs yorker practice',
      sportType: 'Cricket',
      skillTag: 'Yorker',
      coverTimestampSeconds: 4.2,
    });
    assert.equal(capReelRes.status, 201);
    assert.equal(capReelRes.json.reel.skillTag, 'Yorker');
    assert.equal(capReelRes.json.reel.coverTimestampSeconds, 4.2);

    const verReelRes = await apiJson('POST', '/reels', verifiedPlayerToken, {
      rawUrl: verMedia.rawUrl,
      publicId: verMedia.publicId,
      storageProvider: 'local',
      durationSeconds: 12,
      width: 720,
      height: 1280,
      bytes: verMedia.bytes,
      mimeType: 'video/webm',
      caption: 'Ankle hold counter drill',
      sportType: 'Kabaddi',
      skillTag: 'Ankle Hold',
      coverTimestampSeconds: 2.0,
    });
    assert.equal(verReelRes.status, 201);
    const verifiedReelId = verReelRes.json.reel.id;

    const ownerReelRes = await apiJson('POST', '/reels', academyOwnerToken, {
      rawUrl: ownerMedia.rawUrl,
      publicId: ownerMedia.publicId,
      storageProvider: 'local',
      durationSeconds: 12,
      width: 720,
      height: 1280,
      bytes: ownerMedia.bytes,
      mimeType: 'video/webm',
      caption: 'Warmup cone sprint',
      sportType: 'Athletics',
    });
    assert.equal(ownerReelRes.status, 201);
    const unverifiedReelId = ownerReelRes.json.reel.id;

    // Following feed for spectatorUser (follows captainUser only)
    const followingFeed = await apiJson('GET', '/reels?feedMode=following', spectatorToken);
    assert.equal(followingFeed.status, 200);
    assert.equal(followingFeed.json.reels.length, 1);
    assert.equal(followingFeed.json.reels[0].id, capReelRes.json.reel.id);

    // Verified feed includes approved PlayerProfiles and excludes unverified academyOwnerUser
    const verifiedFeed = await apiJson('GET', '/reels?feedMode=verified', spectatorToken);
    assert.equal(verifiedFeed.status, 200);
    assert.ok(verifiedFeed.json.reels.some((r: any) => r.id === verifiedReelId));
    assert.ok(!verifiedFeed.json.reels.some((r: any) => r.id === unverifiedReelId));

    // SkillTag filter
    const tagFeed = await apiJson('GET', '/reels?skillTag=Yorker', spectatorToken);
    assert.equal(tagFeed.status, 200);
    assert.equal(tagFeed.json.reels.length, 1);
    assert.equal(tagFeed.json.reels[0].skillTag, 'Yorker');

    // Structured COACH_FEEDBACK comment
    const coachComment = await apiJson('POST', `/reels/${verifiedReelId}/comments`, academyOwnerToken, {
      text: 'Keep your chest low before initiating the ankle lock.',
      commentKind: 'COACH_FEEDBACK',
      feedbackFocus: 'Footwork',
    });
    assert.equal(coachComment.status, 201);
    assert.equal(coachComment.json.comment.commentKind, 'COACH_FEEDBACK');
    assert.equal(coachComment.json.comment.feedbackFocus, 'Footwork');

    const listedComments = await apiJson('GET', `/reels/${verifiedReelId}/comments`, spectatorToken);
    assert.equal(listedComments.status, 200);
    assert.equal(listedComments.json.comments.length, 1);
    assert.equal(listedComments.json.comments[0].commentKind, 'COACH_FEEDBACK');
    assert.equal(listedComments.json.comments[0].feedbackFocus, 'Footwork');
  });

  it('2. Teams UX: enforces captain-only authorization on recruitment & starting lineup and filters GET /teams?recruiting=true', async () => {
    const t1 = await apiJson('POST', '/teams/my', captainToken, {
      name: 'Pune Pace XI',
      shortName: 'PPX',
      sportType: 'Cricket',
      city: 'Pune',
    });
    assert.equal(t1.status, 201);
    teamId = t1.json.team.id;

    const t2 = await apiJson('POST', '/teams/my', outsiderToken, {
      name: 'Closed Squad',
      shortName: 'CLD',
      sportType: 'Cricket',
      city: 'Mumbai',
    });
    assert.equal(t2.status, 201);
    otherTeamId = t2.json.team.id;

    // Non-captain outsider blocked (403)
    const forbidRecruit = await apiJson('PATCH', `/teams/${teamId}/recruitment`, outsiderToken, {
      recruitingOpen: true,
      recruitingNote: 'Need death bowler',
      recruitingRoles: ['Fast Bowler'],
    });
    assert.equal(forbidRecruit.status, 403);

    // Captain updates open recruitment
    const okRecruit = await apiJson('PATCH', `/teams/${teamId}/recruitment`, captainToken, {
      recruitingOpen: true,
      recruitingNote: 'Trials open for death bowlers & wicketkeeper',
      recruitingRoles: ['Fast Bowler', 'Wicketkeeper'],
    });
    assert.equal(okRecruit.status, 200);
    assert.equal(okRecruit.json.recruitingOpen, true);
    assert.deepEqual(okRecruit.json.recruitingRoles, ['Fast Bowler', 'Wicketkeeper']);

    // Recruiting filter returns Pune Pace XI and omits Closed Squad
    const recruitingList = await apiJson('GET', '/teams?recruiting=true');
    assert.equal(recruitingList.status, 200);
    assert.ok(recruitingList.json.teams.some((t: any) => t.id === teamId && t.recruitingOpen));
    assert.ok(!recruitingList.json.teams.some((t: any) => t.id === otherTeamId));

    // Non-captain blocked from saving lineup (403)
    const forbidLineup = await apiJson('PUT', `/teams/${teamId}/lineup`, outsiderToken, {
      formationLabel: 'Playing XI',
      slots: [],
    });
    assert.equal(forbidLineup.status, 403);

    // Captain saves Playing XI starting lineup
    const okLineup = await apiJson('PUT', `/teams/${teamId}/lineup`, captainToken, {
      formationLabel: 'Playing XI',
      slots: [
        {
          slotKey: 'opener_1',
          positionLabel: 'Opener (L)',
          row: 1,
          col: 1,
          playerName: 'Captain Rohan',
          jerseyNumber: 7,
          isCaptain: true,
          isKeeper: false,
        },
        {
          slotKey: 'wk_1',
          positionLabel: 'Wicketkeeper',
          row: 2,
          col: 2,
          playerName: 'Verified Aarav',
          jerseyNumber: 18,
          isCaptain: false,
          isKeeper: true,
        },
      ],
    });
    assert.equal(okLineup.status, 200);
    assert.equal(okLineup.json.startingLineup.formationLabel, 'Playing XI');
    assert.equal(okLineup.json.startingLineup.slots.length, 2);

    const teamDetail = await apiJson('GET', `/teams/${teamId}`);
    assert.equal(teamDetail.status, 200);
    assert.equal(teamDetail.json.team.startingLineup.slots[0].isCaptain, true);
    assert.equal(teamDetail.json.team.startingLineup.slots[1].isKeeper, true);
  });

  it('3. Academies UX: books structured TRIAL_BOOKING enquiry with Player ID and enforces owner-only trial confirmation/reschedule', async () => {
    const bookRes = await apiJson('POST', `/academies/${academyId}/enquiries`, verifiedPlayerToken, {
      enquiryKind: 'TRIAL_BOOKING',
      sportInterest: 'Cricket',
      message: 'Would like to attend pace bowling trials.',
      trialBooking: {
        sportName: 'Cricket',
        preferredDate: '2026-12-20',
        preferredSlot: 'Morning (6:30 AM - 8:30 AM)',
        experienceLevel: 'Intermediate',
      },
    });
    assert.equal(bookRes.status, 201);
    const threadId = bookRes.json.thread.id;
    assert.equal(bookRes.json.thread.enquiryKind, 'TRIAL_BOOKING');
    assert.equal(bookRes.json.thread.trialBooking.status, 'REQUESTED');
    assert.equal(bookRes.json.thread.trialBooking.playerUniqueId, 'ML-AARAV-77');

    // Enquirer / non-owner cannot confirm or reschedule trials (403)
    const forbidConfirm = await apiJson('PATCH', `/enquiries/${threadId}/trial-status`, verifiedPlayerToken, {
      status: 'CONFIRMED',
    });
    assert.equal(forbidConfirm.status, 403);

    // Owner suggests another slot (RESCHEDULED)
    const reschedRes = await apiJson('PATCH', `/enquiries/${threadId}/trial-status`, academyOwnerToken, {
      status: 'RESCHEDULED',
      preferredDate: '2026-12-21',
      preferredSlot: 'Evening (4:00 PM - 6:00 PM)',
      note: 'Bring bowling spikes.',
    });
    assert.equal(reschedRes.status, 200);
    assert.equal(reschedRes.json.thread.trialBooking.status, 'RESCHEDULED');
    assert.equal(reschedRes.json.thread.trialBooking.preferredDate, '2026-12-21');
    assert.equal(reschedRes.json.thread.trialBooking.preferredSlot, 'Evening (4:00 PM - 6:00 PM)');

    // Owner confirms trial slot (CONFIRMED)
    const confirmRes = await apiJson('PATCH', `/enquiries/${threadId}/trial-status`, academyOwnerToken, {
      status: 'CONFIRMED',
      preferredDate: '2026-12-21',
      preferredSlot: 'Evening (4:00 PM - 6:00 PM)',
    });
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.json.thread.trialBooking.status, 'CONFIRMED');

    const notifications = await Notification.find({ userId: verifiedPlayerUser._id }).lean();
    assert.ok(notifications.length >= 2);
  });
});

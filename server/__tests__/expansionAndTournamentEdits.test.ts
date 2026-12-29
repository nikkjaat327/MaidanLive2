import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-expansion-edits-'));
process.env.SQLITE_DB_PATH = path.join(tmpDir, 'test.db');
process.env.COMMUNITY_MEDIA_DIR = path.join(tmpDir, 'community-media');
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_expansion_edits_987654321';
process.env.TOURNAMENT_CREATE_FEE = '0';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../../backend/realtime/socket.ts');
const { User } = await import('../models/User.ts');
const { Academy } = await import('../models/Academy.ts');
const { PlayerProfile, PlayerSportProfile } = await import('../models/PlayerProfile.ts');
const { LiveStream } = await import('../models/LiveStream.ts');
const { LiveScore } = await import('../models/LiveScore.ts');
const { StoredFile } = await import('../models/StoredFile.ts');
const { DirectMessage } = await import('../models/DirectChat.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const {
  lookupServerCoords,
  extractCoordsFromMapsUrlServer,
  resolveLocationCoordinates,
} = await import('../utils/geocoding.ts');
const {
  extractLocalMediaFileName,
  isMediaUrlStillReferenced,
} = await import('../services/mediaReferenceService.ts');
const {
  storeCommunityMediaBuffer,
  deleteStoredCommunityMedia,
  resolveSafeCommunityMediaPath,
} = await import('../services/communityMediaStorage.ts');

const entityRoutes = (await import('../routes/entityRoutes.ts')).default;
const v1Routes = (await import('../routes/v1Routes.ts')).default;
const academyRoutes = (await import('../routes/academyRoutes.ts')).default;
const directChatRoutes = (await import('../routes/directChatRoutes.ts')).default;
const communityMediaRoutes = (await import('../routes/communityMediaRoutes.ts')).default;

let server: http.Server;
let baseUrl = '';
let adminToken = '';
let adminUserId = '';
let creatorToken = '';
let creatorUserId = '';
let peerToken = '';
let peerUserId = '';

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);
const TINY_AUDIO = Buffer.from('RIFF\x24\x00\x00\x00WAVEfmt \x10\x00\x00\x00', 'binary');

function daysOffsetYmd(offsetDays: number): string {
  const d = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

async function apiJson(method: string, route: string, token?: string, body?: unknown) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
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

describe('Expansion Features: Geocoding, 1-Time Post-Approval Tournament Edit, Admin Counts, Forwarding, Voice Notes & Media Refs', () => {
  before(async () => {
    await connectDatabase();

    const admin = await User.create({
      name: 'Expansion Admin',
      email: 'exp-admin@test.local',
      passwordHash: 'not_used',
      role: 'ADMIN',
      isActive: true,
      permissions: {
        manageTournaments: true,
        manageTeams: true,
        managePlayers: true,
        manageStreams: true,
      },
    });
    const creator = await User.create({
      name: 'Tournament Creator',
      email: 'exp-creator@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    const peer = await User.create({
      name: 'Chat Peer',
      email: 'exp-peer@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });

    adminUserId = String(admin._id);
    creatorUserId = String(creator._id);
    peerUserId = String(peer._id);
    await PlayerProfile.create({
      userId: creator._id,
      uniquePlayerId: 'ML-EXP-CREATOR',
      fullName: 'Tournament Creator',
      dateOfBirth: '1996-08-15',
      mobileNumber: '9876500001',
      city: 'Chandigarh',
      state: 'Punjab',
      approvalStatus: 'APPROVED',
    });
    adminToken = signAuthToken(admin, 'admin');
    creatorToken = signAuthToken(creator, 'customer');
    peerToken = signAuthToken(peer, 'customer');

    const app = express();
    app.use(express.json());
    app.use('/api/v1', v1Routes);
    app.use('/api', entityRoutes);
    app.use('/api', academyRoutes);
    app.use('/api', communityMediaRoutes);
    app.use('/api', directChatRoutes);

    server = http.createServer(app);
    initSocketServer(server);

    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('resolves coordinates from explicit OpenStreetMap pin, Google Maps URL, and city lookup', async () => {
    const fromPin = await resolveLocationCoordinates({
      location: 'Remote Village Ground',
      latitude: 29.1234567,
      longitude: 77.6543219,
    });
    assert.equal(fromPin.latitude, 29.123457);
    assert.equal(fromPin.longitude, 77.654322);

    const fromMapsUrl = extractCoordsFromMapsUrlServer(
      'https://www.google.com/maps/@28.9845,77.7064,15z'
    );
    assert.deepEqual(fromMapsUrl, { latitude: 28.9845, longitude: 77.7064 });

    const fromCity = lookupServerCoords('Village Sector 4, Meerut, Uttar Pradesh', null);
    assert.deepEqual(fromCity, { latitude: 28.9845, longitude: 77.7064 });

    // Create Academy with explicit OSM map pin coordinates and verify persistence + public GET
    const idDoc: any = await StoredFile.create({
      ownerUserId: creatorUserId,
      purpose: 'ACADEMY_IDENTITY_DOC',
      source: 'DEVICE',
      isRestricted: true,
      fileName: 'owner-aadhaar.png',
      mimeType: 'image/png',
      sizeBytes: TINY_PNG.length,
      dataBase64: TINY_PNG.toString('base64'),
    });

    const academyCreate = await apiJson('POST', '/api/academies', creatorToken, {
      name: 'Meerut Map Pin Academy',
      description: 'Cricket & Athletics training ground',
      ownerManagerName: 'Rakesh Tomar',
      contactMobile: '+91 9811122334',
      city: 'Meerut',
      state: 'Uttar Pradesh',
      country: 'India',
      fullAddress: 'Garh Road Ground, Meerut',
      latitude: 28.991234,
      longitude: 77.721098,
      images: [{ url: 'https://example.com/academy-ground.jpg', isPrimary: true }],
      identityVerification: {
        verificationMethod: 'AADHAAR',
        aadhaarNumber: '234567890123',
        identityDocFileId: String(idDoc._id),
        consentAccepted: true,
      },
    });
    assert.equal(academyCreate.status, 201);
    assert.equal(academyCreate.json.academy.approvalStatus, 'PENDING_APPROVAL');
    assert.equal(academyCreate.json.academy.latitude, 28.991234);
    assert.equal(academyCreate.json.academy.longitude, 77.721098);
  });

  it('enforces 1-time post-approval tournament edit with Admin verification, locks after 1 edit & locks once started, and updates admin pending-counts', async () => {
    // 1. Submit an upcoming tournament with explicit coordinates
    const applyRes = await apiJson('POST', '/api/v1/tournaments/apply', creatorToken, {
      name: 'Pre-Start Post Edit Cup',
      sportType: 'Cricket',
      format: 'KNOCKOUT',
      startDate: daysOffsetYmd(7),
      endDate: daysOffsetYmd(12),
      location: 'Sector 16 Stadium, Chandigarh',
      latitude: 30.741234,
      longitude: 76.781234,
      prizeMoney: '₹25,000',
      applicantPhone: '+91 9876500001',
      aadhaarDriveLink: 'https://drive.google.com/file/d/post-edit-aadhaar/view',
    });
    assert.equal(applyRes.status, 201);
    const tournamentId = applyRes.json.tournament.id;
    assert.equal(applyRes.json.tournament.latitude, 30.741234);

    // Approve tournament so it is live
    const approveRes = await apiJson(
      'POST',
      `/api/v1/admin/tournament-applications/${tournamentId}/review`,
      adminToken,
      { decision: 'APPROVE' }
    );
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.json.tournament.approvalStatus, 'APPROVED');

    // Baseline admin pending counts before edit
    const countsBeforeEdit = await apiJson('GET', '/api/admin/pending-counts', adminToken);
    assert.equal(countsBeforeEdit.status, 200);
    const baseTournamentsCount = countsBeforeEdit.json.counts.tournaments;

    // 2. Submit 1-time post-approval edit -> queued in pendingUpdates, live GET /api/tournaments unchanged
    const editRes = await apiJson(
      'POST',
      `/api/v1/tournaments/my-applications/${tournamentId}/post-approval-edit`,
      creatorToken,
      {
        name: 'Pre-Start Post Edit Cup Updated',
        prizeMoney: '₹40,000',
        location: 'Mohali PCA Outer Ground',
        latitude: 30.690123,
        longitude: 76.737456,
      }
    );
    assert.equal(editRes.status, 200);
    assert.equal(editRes.json.tournament.hasPendingPostApprovalEdit, true);
    assert.equal(editRes.json.tournament.postApprovalEditCount, 0);

    // Public listing still shows original values until Admin approves
    const publicDuringPending = await apiJson('GET', '/api/tournaments');
    const liveEntryBefore = publicDuringPending.json.tournaments.find(
      (t: any) => t.id === tournamentId
    );
    assert.ok(liveEntryBefore);
    assert.equal(liveEntryBefore.name, 'Pre-Start Post Edit Cup');
    assert.equal(liveEntryBefore.prizeMoney, '₹25,000');

    // Admin pending counts incremented by 1
    const countsDuringEdit = await apiJson('GET', '/api/admin/pending-counts', adminToken);
    assert.equal(countsDuringEdit.status, 200);
    assert.equal(countsDuringEdit.json.counts.tournaments, baseTournamentsCount + 1);

    // Duplicate edit while already pending fails with 409
    const dupPending = await apiJson(
      'POST',
      `/api/v1/tournaments/my-applications/${tournamentId}/post-approval-edit`,
      creatorToken,
      { prizeMoney: '₹45,000' }
    );
    assert.equal(dupPending.status, 409);

    // 3. Admin approves post-approval edit -> changes applied live, count returns to baseline, postApprovalEditCount === 1
    const approveEditRes = await apiJson(
      'POST',
      `/api/v1/admin/tournament-applications/${tournamentId}/review-post-approval-edit`,
      adminToken,
      { decision: 'APPROVE', notes: 'Venue & prize upgrade verified' }
    );
    assert.equal(approveEditRes.status, 200);
    assert.equal(approveEditRes.json.tournament.name, 'Pre-Start Post Edit Cup Updated');
    assert.equal(approveEditRes.json.tournament.prizeMoney, '₹40,000');
    assert.equal(approveEditRes.json.tournament.hasPendingPostApprovalEdit, false);
    assert.equal(approveEditRes.json.tournament.postApprovalEditCount, 1);

    const publicAfterApprove = await apiJson('GET', '/api/tournaments');
    const liveEntryAfter = publicAfterApprove.json.tournaments.find(
      (t: any) => t.id === tournamentId
    );
    assert.equal(liveEntryAfter.name, 'Pre-Start Post Edit Cup Updated');
    assert.equal(liveEntryAfter.prizeMoney, '₹40,000');
    assert.equal(liveEntryAfter.latitude, 30.690123);

    const countsAfterApprove = await apiJson('GET', '/api/admin/pending-counts', adminToken);
    assert.equal(countsAfterApprove.json.counts.tournaments, baseTournamentsCount);

    // 4. Attempting a 2nd post-approval edit must fail with 409
    const secondEdit = await apiJson(
      'POST',
      `/api/v1/tournaments/my-applications/${tournamentId}/post-approval-edit`,
      creatorToken,
      { prizeMoney: '₹99,000' }
    );
    assert.equal(secondEdit.status, 409);

    // 5. Tournament whose startDate has passed (already started / ONGOING) rejects post-approval edit with 409
    const ongoingApply = await apiJson('POST', '/api/v1/tournaments/apply', creatorToken, {
      name: 'Already Started Cup',
      sportType: 'Kabaddi',
      format: 'LEAGUE',
      startDate: daysOffsetYmd(-1),
      endDate: daysOffsetYmd(3),
      location: 'Sonipat Arena, Sonipat',
      applicantPhone: '+91 9876500002',
      aadhaarDriveLink: 'https://drive.google.com/file/d/ongoing-aadhaar/view',
    });
    assert.equal(ongoingApply.status, 201);
    const ongoingId = ongoingApply.json.tournament.id;

    const approveOngoing = await apiJson(
      'POST',
      `/api/v1/admin/tournament-applications/${ongoingId}/review`,
      adminToken,
      { decision: 'APPROVE' }
    );
    assert.equal(approveOngoing.status, 200);

    const editOngoing = await apiJson(
      'POST',
      `/api/v1/tournaments/my-applications/${ongoingId}/post-approval-edit`,
      creatorToken,
      { name: 'Cannot Change After Start' }
    );
    assert.equal(editOngoing.status, 409);
  });

  it('supports chat forwarding for match/tournament/academy/player cards and enforces 60s voice note limit', async () => {
    // Seed entities to forward
    const stream: any = await LiveStream.create({
      matchTitle: 'Sonipat vs Panipat Kabaddi Derby',
      gameName: 'Kabaddi',
      teamAName: 'Sonipat Raiders',
      teamBName: 'Panipat Panthers',
      status: 'LIVE',
      wasPublished: true,
      broadcastPublished: true,
      location: 'Sonipat',
      createdBy: adminUserId,
      updatedBy: adminUserId,
    });
    await LiveScore.create({
      liveStreamId: stream._id,
      teamAScore: 32,
      teamBScore: 28,
    });

    const approvedAcademy: any = await Academy.create({
      ownerUserId: creatorUserId,
      name: 'Champions Athletics Academy',
      description: 'Pro training',
      ownerManagerName: 'Vikram Singh',
      contactMobile: '+91 9988776655',
      city: 'Chandigarh',
      state: 'Chandigarh',
      country: 'India',
      fullAddress: 'Sector 7 Sports Complex',
      images: [{ url: 'https://example.com/ac.jpg', isPrimary: true }],
      identityVerification: {
        verificationMethod: 'AADHAAR',
        aadhaarMasked: 'XXXX-XXXX-1234',
        consentAccepted: true,
        status: 'VERIFIED',
      },
      approvalStatus: 'APPROVED',
      admissionOpen: true,
    });

    const verifiedPlayer: any = await PlayerProfile.create({
      userId: creatorUserId,
      uniquePlayerId: 'ML-PLY-9001',
      fullName: 'Arjun Deshwal',
      dateOfBirth: '2001-05-10',
      gender: 'Male',
      mobileNumber: '+91 9876543211',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      approvalStatus: 'APPROVED',
    });
    await PlayerSportProfile.create({
      playerProfileId: verifiedPlayer._id,
      sportName: 'Kabaddi',
      playingRole: 'Raider',
    });

    // Pick an already-approved public tournament from earlier
    const publicTours = await apiJson('GET', '/api/tournaments');
    const approvedTourId = publicTours.json.tournaments[0].id;

    // Open direct conversation between creator and peer
    const convRes = await apiJson('POST', '/api/messages/conversations/direct', creatorToken, {
      targetUserId: peerUserId,
    });
    assert.equal(convRes.status, 201);
    const convId = convRes.json.conversation.id;

    // 1. Forward Match card
    const msgMatch = await apiJson(
      'POST',
      `/api/messages/conversations/${convId}/messages`,
      creatorToken,
      {
        messageType: 'shared_match',
        sharedPayload: { matchId: String(stream._id) },
      }
    );
    assert.equal(msgMatch.status, 201);
    assert.equal(msgMatch.json.message.sharedPayload.kind, 'match');
    assert.equal(msgMatch.json.message.sharedPayload.teamAScore, 32);

    // 2. Forward Tournament card
    const msgTour = await apiJson(
      'POST',
      `/api/messages/conversations/${convId}/messages`,
      creatorToken,
      {
        messageType: 'shared_tournament',
        sharedPayload: { tournamentId: approvedTourId },
      }
    );
    assert.equal(msgTour.status, 201);
    assert.equal(msgTour.json.message.sharedPayload.kind, 'tournament');

    // 3. Forward Academy card
    const msgAcademy = await apiJson(
      'POST',
      `/api/messages/conversations/${convId}/messages`,
      creatorToken,
      {
        messageType: 'shared_academy',
        sharedPayload: { academyId: String(approvedAcademy._id) },
      }
    );
    assert.equal(msgAcademy.status, 201);
    assert.equal(msgAcademy.json.message.sharedPayload.kind, 'academy');
    assert.equal(msgAcademy.json.message.sharedPayload.name, 'Champions Athletics Academy');

    // 4. Forward Verified Player ID card
    const msgPlayer = await apiJson(
      'POST',
      `/api/messages/conversations/${convId}/messages`,
      creatorToken,
      {
        messageType: 'shared_player',
        sharedPayload: { playerProfileId: String(verifiedPlayer._id) },
      }
    );
    assert.equal(msgPlayer.status, 201);
    assert.equal(msgPlayer.json.message.sharedPayload.kind, 'player');
    assert.equal(msgPlayer.json.message.sharedPayload.uniquePlayerId, 'ML-PLY-9001');
    assert.equal(msgPlayer.json.message.sharedPayload.primarySport, 'Kabaddi');

    // 5. Reject voice note > 60s on both upload & direct message endpoints
    const badUploadFd = new FormData();
    badUploadFd.append('context', 'chat_audio');
    badUploadFd.append('durationSeconds', '65');
    badUploadFd.append('file', new Blob([new Uint8Array(TINY_AUDIO)], { type: 'audio/webm' }), 'long.webm');
    const badUploadRes = await fetch(`${baseUrl}/api/community/media/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${creatorToken}` },
      body: badUploadFd,
    });
    assert.equal(badUploadRes.status, 400);

    const badAudioMsg = await apiJson(
      'POST',
      `/api/messages/conversations/${convId}/messages`,
      creatorToken,
      {
        messageType: 'audio',
        mediaUrl: '/api/community/media/files/sample.weba',
        durationSeconds: 65,
      }
    );
    assert.equal(badAudioMsg.status, 400);

    // 6. Accept valid <= 60s voice note upload, send message, and serve file
    const goodUploadFd = new FormData();
    goodUploadFd.append('context', 'chat_audio');
    goodUploadFd.append('durationSeconds', '42');
    goodUploadFd.append('file', new Blob([new Uint8Array(TINY_AUDIO)], { type: 'audio/webm' }), 'voice.webm');
    const goodUploadRes = await fetch(`${baseUrl}/api/community/media/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${creatorToken}` },
      body: goodUploadFd,
    });
    assert.equal(goodUploadRes.status, 201);
    const uploadedMedia = (await goodUploadRes.json()).media;
    assert.equal(uploadedMedia.type, 'audio');
    assert.equal(uploadedMedia.durationSeconds, 42);

    const goodAudioMsg = await apiJson(
      'POST',
      `/api/messages/conversations/${convId}/messages`,
      creatorToken,
      {
        messageType: 'audio',
        mediaUrl: uploadedMedia.url,
        mediaPublicId: uploadedMedia.publicId,
        durationSeconds: uploadedMedia.durationSeconds,
      }
    );
    assert.equal(goodAudioMsg.status, 201);
    assert.equal(goodAudioMsg.json.message.messageType, 'audio');
    assert.equal(goodAudioMsg.json.message.durationSeconds, 42);

    const fileFetch = await fetch(`${baseUrl}${uploadedMedia.url}`);
    assert.equal(fileFetch.status, 200);
  });

  it('tracks community media references safely and only deletes unreferenced local assets', async () => {
    const stored = await storeCommunityMediaBuffer({
      buffer: TINY_PNG,
      fileName: 'ref-check.png',
      mimeType: 'image/png',
      folder: 'maidanlive/community/test',
      ownerUserId: creatorUserId,
    });

    const localName = extractLocalMediaFileName(stored.url, stored.publicId);
    assert.ok(localName.startsWith('ml_'));

    // Unreferenced initially
    assert.equal(
      await isMediaUrlStillReferenced({ url: stored.url, publicId: stored.publicId }),
      false
    );

    // Attach to a DirectMessage so it becomes referenced
    const convRes = await apiJson('POST', '/api/messages/conversations/direct', peerToken, {
      targetUserId: creatorUserId,
    });
    const convId = convRes.json.conversation.id;
    const imgMsg = await apiJson(
      'POST',
      `/api/messages/conversations/${convId}/messages`,
      peerToken,
      {
        messageType: 'image',
        mediaUrl: stored.url,
        mediaPublicId: stored.publicId,
      }
    );
    assert.equal(imgMsg.status, 201);

    assert.equal(
      await isMediaUrlStillReferenced({ url: stored.url, publicId: stored.publicId }),
      true
    );

    // Calling deleteStoredCommunityMedia without skipReferenceCheck should preserve the file
    const preserved = await deleteStoredCommunityMedia({
      url: stored.url,
      publicId: stored.publicId,
      resourceType: 'image',
    });
    assert.equal(preserved, true);
    const localPath = resolveSafeCommunityMediaPath(localName);
    assert.ok(localPath && fs.existsSync(localPath));

    // Soft-delete the DirectMessage referencing it -> now deleteStoredCommunityMedia removes it
    await DirectMessage.updateOne(
      { _id: imgMsg.json.message.id },
      { $set: { isDeleted: true } }
    );
    assert.equal(
      await isMediaUrlStillReferenced({ url: stored.url, publicId: stored.publicId }),
      false
    );
    await deleteStoredCommunityMedia({
      url: stored.url,
      publicId: stored.publicId,
      resourceType: 'image',
    });
    assert.equal(Boolean(localPath && fs.existsSync(localPath)), false);
  });
});

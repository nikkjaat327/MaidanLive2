import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import { io as ioClient, type Socket as ClientSocket } from 'socket.io-client';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-player-academy-'));
process.env.SQLITE_DB_PATH = path.join(tmpDir, 'test.db');
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_player_academy_celebration_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../../backend/realtime/socket.ts');
const { User } = await import('../models/User.ts');
const { SecurityPolicy } = await import('../models/SecurityPolicy.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const { triggerApprovalCelebration } = await import('../utils/celebrations.ts');
const { ApprovalCelebrationEvent } = await import('../models/ApprovalCelebrationEvent.ts');
const { VerificationAuditLog } = await import('../models/VerificationAuditLog.ts');
const {
  computeAcademyUpdateDiffs,
  computePlayerUpdateDiffs,
  computeTournamentOrganiserDiffs,
  computeTeamRegistrationDiffs,
} = await import('../utils/verificationDiff.ts');

const approvalCelebrationRoutes = (await import('../routes/approvalCelebrationRoutes.ts')).default;
const playerDirectoryRoutes = (await import('../routes/playerDirectoryRoutes.ts')).default;
const academyRoutes = (await import('../routes/academyRoutes.ts')).default;
const v1Routes = (await import('../routes/v1Routes.ts')).default;

let server: http.Server;
let baseUrl = '';
let adminToken = '';
let playerUserToken = '';
let playerUserId = '';
let minorUserToken = '';
let academyOwnerToken = '';
let academyOwnerId = '';
let enquirerToken = '';
let thirdPartyToken = '';

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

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

async function uploadMedia(
  route: string,
  token: string,
  purpose: string,
  fileName = 'doc.png',
  bytes: Buffer = TINY_PNG,
  mimeType = 'image/png'
) {
  const fd = new FormData();
  fd.append('purpose', purpose);
  fd.append('file', new Blob([new Uint8Array(bytes)], { type: mimeType }), fileName);
  const res = await fetch(`${baseUrl}${route}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  });
  const json = await res.json();
  return { status: res.status, json };
}

describe('Module 1, 2 & 3: Player ID, Sports Academies, Security & Celebrations', () => {
  before(async () => {
    await connectDatabase();
    await SecurityPolicy.create({
      key: 'default',
      requirePlayerAdminApproval: true,
      academyAffiliationMode: 'MULTIPLE',
    });

    const admin = await User.create({
      name: 'Verification Admin',
      email: 'verify-admin@test.local',
      passwordHash: 'not_used',
      role: 'ADMIN',
      permissions: {
        manageTournaments: true,
        manageTeams: true,
        managePlayers: true,
        viewAnalytics: true,
      },
      isActive: true,
    });
    const playerUser = await User.create({
      name: 'Rohit Sharma Test',
      email: 'rohit@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    const minorUser = await User.create({
      name: 'Aarav Youth',
      email: 'aarav@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    const academyOwner = await User.create({
      name: 'Coach Vikram',
      email: 'coach@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    const enquirer = await User.create({
      name: 'Parent Enquirer',
      email: 'parent@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    const thirdParty = await User.create({
      name: 'Third Party',
      email: 'third@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });

    playerUserId = playerUser._id.toString();
    academyOwnerId = academyOwner._id.toString();

    adminToken = signAuthToken(admin, 'admin');
    playerUserToken = signAuthToken(playerUser, 'customer');
    minorUserToken = signAuthToken(minorUser, 'customer');
    academyOwnerToken = signAuthToken(academyOwner, 'customer');
    enquirerToken = signAuthToken(enquirer, 'customer');
    thirdPartyToken = signAuthToken(thirdParty, 'customer');

    const app = express();
    app.use(express.json());
    app.use('/api/v1', v1Routes);
    app.use('/api', approvalCelebrationRoutes);
    app.use('/api', playerDirectoryRoutes);
    app.use('/api', academyRoutes);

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

  it('enforces achievement proof, encrypts/masks Aadhaar, assigns ML-PLY-000001, filters unverified achievements, and protects minor privacy', async () => {
    const idDoc = await uploadMedia('/api/media/restricted-doc', playerUserToken, 'PLAYER_IDENTITY_DOC', 'aadhaar.png');
    assert.equal(idDoc.status, 201);
    const achProof1 = await uploadMedia('/api/media/restricted-doc', playerUserToken, 'ACHIEVEMENT_PROOF', 'cert1.png');
    assert.equal(achProof1.status, 201);
    const achProof2 = await uploadMedia('/api/media/restricted-doc', playerUserToken, 'ACHIEVEMENT_PROOF', 'cert2.png');
    assert.equal(achProof2.status, 201);

    // Reject achievement without proofFileId
    const missingProof = await apiJson('POST', '/api/player-profiles', playerUserToken, {
      fullName: 'Rohit Verma',
      dateOfBirth: '1999-05-12',
      gender: 'Male',
      mobileNumber: '9876543210',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      sports: [{ sportName: 'Cricket', playingRole: 'Batsman', jerseyNumber: '45' }],
      achievements: [
        { level: 'State Player', title: 'Missing Proof Cup', sportName: 'Cricket', year: 2024 },
      ],
      identityVerification: {
        verificationMethod: 'AADHAAR',
        aadhaarNumber: '123456789012',
        identityDocFileId: idDoc.json.fileId,
        consentAccepted: true,
      },
    });
    assert.equal(missingProof.status, 400);

    // Submit valid adult registration with 2 achievements
    const created = await apiJson('POST', '/api/player-profiles', playerUserToken, {
      fullName: 'Rohit Verma',
      dateOfBirth: '1999-05-12',
      gender: 'Male',
      mobileNumber: '9876543210',
      email: 'rohit@test.local',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      sports: [
        { sportName: 'Cricket', playingRole: 'Batsman', jerseyNumber: '45' },
        { sportName: 'Kabaddi', playingPosition: 'Raider', jerseyNumber: '7' },
      ],
      achievements: [
        {
          level: 'State Player',
          title: 'Rajasthan T20 Gold',
          sportName: 'Cricket',
          year: 2024,
          proofFileId: achProof1.json.fileId,
          proofFileName: achProof1.json.fileName,
          proofMimeType: achProof1.json.mimeType,
        },
        {
          level: 'District Player',
          title: 'Unverified District Trophy',
          sportName: 'Kabaddi',
          year: 2023,
          proofFileId: achProof2.json.fileId,
          proofFileName: achProof2.json.fileName,
          proofMimeType: achProof2.json.mimeType,
        },
      ],
      identityVerification: {
        verificationMethod: 'AADHAAR',
        aadhaarNumber: '123456789012',
        identityDocFileId: idDoc.json.fileId,
        consentAccepted: true,
      },
    });
    assert.equal(created.status, 201);
    const profileId = created.json.profile.id;
    assert.equal(created.json.profile.identityVerification.aadhaarMasked, 'XXXX-XXXX-9012');
    assert.equal(created.json.profile.uniquePlayerId, null);

    // Duplicate registration blocked (409)
    const dup = await apiJson('POST', '/api/player-profiles', playerUserToken, {
      fullName: 'Rohit Dup',
      dateOfBirth: '1999-05-12',
      gender: 'Male',
      mobileNumber: '9876543210',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      sports: [{ sportName: 'Cricket' }],
      achievements: [],
      identityVerification: {
        verificationMethod: 'AADHAAR',
        aadhaarNumber: '123456789012',
        identityDocFileId: idDoc.json.fileId,
        consentAccepted: true,
      },
    });
    assert.equal(dup.status, 409);

    // Unapproved player hidden from public directory & direct fetch
    const pubBefore = await apiJson('GET', '/api/player-profiles/public');
    assert.equal(pubBefore.status, 200);
    assert.equal(pubBefore.json.players.length, 0);

    // Unauthorized access to admin profile / restricted doc denied
    const unauthAdmin = await apiJson('GET', `/api/admin/player-profiles/${profileId}`, thirdPartyToken);
    assert.equal(unauthAdmin.status, 403);
    const unauthDoc = await apiJson('POST', `/api/admin/player-profiles/${profileId}/identity-doc-token`, thirdPartyToken);
    assert.equal(unauthDoc.status, 403);

    // Admin fetches token & views doc (audit logged)
    const docTokenRes = await apiJson('POST', `/api/admin/player-profiles/${profileId}/identity-doc-token`, adminToken);
    assert.equal(docTokenRes.status, 200);
    assert.ok(docTokenRes.json.url.includes('docToken='));
    const docFetch = await fetch(`${baseUrl}${docTokenRes.json.url}`);
    assert.equal(docFetch.status, 200);

    // Admin approves player -> allocates ML-PLY-000001
    const approve1 = await apiJson('POST', `/api/admin/player-profiles/${profileId}/review`, adminToken, {
      decision: 'APPROVE',
      remarks: 'Identity verified',
    });
    assert.equal(approve1.status, 200);
    assert.equal(approve1.json.profile.uniquePlayerId, 'ML-PLY-000001');

    // Repeated approve does NOT create a new Player ID or duplicate celebration
    const approve2 = await apiJson('POST', `/api/admin/player-profiles/${profileId}/review`, adminToken, {
      decision: 'APPROVE',
      remarks: 'Re-click approve',
    });
    assert.equal(approve2.status, 200);
    assert.equal(approve2.json.profile.uniquePlayerId, 'ML-PLY-000001');

    const celCount = await ApprovalCelebrationEvent.countDocuments({
      userId: playerUserId,
      entityType: 'player',
    });
    assert.equal(celCount, 1);

    // Admin verifies first achievement and rejects second
    const achIds = (approve1.json.achievements || created.json.achievements || []).map((a: any) => a.id);
    const achQueue = await apiJson('GET', '/api/admin/achievements?status=PENDING', adminToken);
    assert.equal(achQueue.status, 200);
    const targetAchs = achQueue.json.achievements;
    assert.ok(targetAchs.length >= 2);
    const goldAch = targetAchs.find((a: any) => a.title === 'Rajasthan T20 Gold');
    const rejAch = targetAchs.find((a: any) => a.title === 'Unverified District Trophy');
    await apiJson('POST', `/api/admin/achievements/${goldAch.id}/verify`, adminToken, {
      status: 'VERIFIED',
      remarks: 'Certificate authentic',
    });
    await apiJson('POST', `/api/admin/achievements/${rejAch.id}/verify`, adminToken, {
      status: 'REJECTED',
      remarks: 'Stamp unclear',
    });

    // Public profile redacts Aadhaar, phone/email unless opted in, and excludes rejected achievement
    const pubDetail = await apiJson('GET', '/api/player-profiles/public/ML-PLY-000001');
    assert.equal(pubDetail.status, 200);
    assert.equal(pubDetail.json.player.uniquePlayerId, 'ML-PLY-000001');
    assert.equal(pubDetail.json.player.identityVerification, undefined);
    assert.equal(pubDetail.json.player.verifiedAchievements.length, 1);
    assert.equal(pubDetail.json.player.verifiedAchievements[0].title, 'Rajasthan T20 Gold');

    // Minor registration (<18) requires guardian details & enforces public masking
    const minorDoc = await uploadMedia('/api/media/restricted-doc', minorUserToken, 'PLAYER_IDENTITY_DOC', 'minor-id.png');
    const minorNoGuardian = await apiJson('POST', '/api/player-profiles', minorUserToken, {
      fullName: 'Aarav Minor',
      dateOfBirth: '2013-08-10',
      gender: 'Male',
      mobileNumber: '9999988888',
      email: 'aarav@test.local',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      sports: [{ sportName: 'Football', playingPosition: 'Midfielder' }],
      achievements: [],
      identityVerification: {
        verificationMethod: 'AADHAAR',
        aadhaarNumber: '987654321098',
        identityDocFileId: minorDoc.json.fileId,
        consentAccepted: true,
      },
    });
    assert.equal(minorNoGuardian.status, 400);

    const minorValid = await apiJson('POST', '/api/player-profiles', minorUserToken, {
      fullName: 'Aarav Minor',
      dateOfBirth: '2013-08-10',
      gender: 'Male',
      mobileNumber: '9999988888',
      email: 'aarav@test.local',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      minorProtection: {
        guardianName: 'Rajesh Youth',
        guardianMobile: '9888877777',
        guardianRelation: 'Father',
        guardianConsentAccepted: true,
      },
      sports: [{ sportName: 'Football', playingPosition: 'Midfielder' }],
      achievements: [],
      identityVerification: {
        verificationMethod: 'AADHAAR',
        aadhaarNumber: '987654321098',
        identityDocFileId: minorDoc.json.fileId,
        consentAccepted: true,
      },
    });
    assert.equal(minorValid.status, 201);
    assert.equal(minorValid.json.profile.isMinor, true);

    const minorApproved = await apiJson(
      'POST',
      `/api/admin/player-profiles/${minorValid.json.profile.id}/review`,
      adminToken,
      { decision: 'APPROVE', remarks: 'Guardian verified' }
    );
    assert.equal(minorApproved.status, 200);
    assert.equal(minorApproved.json.profile.uniquePlayerId, 'ML-PLY-000002');

    // Even if minor tries enabling showPhone/showEmail, public endpoint strictly masks them
    await apiJson('PATCH', '/api/player-profiles/me/privacy', minorUserToken, {
      showPhone: true,
      showEmail: true,
    });
    const pubMinor = await apiJson('GET', '/api/player-profiles/public/ML-PLY-000002');
    assert.equal(pubMinor.status, 200);
    assert.equal(pubMinor.json.player.isMinor, true);
    assert.equal(pubMinor.json.player.mobileNumber, '');
    assert.equal(pubMinor.json.player.email, '');

    const auditCount = await VerificationAuditLog.countDocuments({});
    assert.ok(auditCount >= 4);
  });

  it('enforces academy 1-5 images, optional subfields, sensitive pendingUpdates, owner isolation & real-time enquiry chat', async () => {
    const img1 = await uploadMedia('/api/media/public-image', academyOwnerToken, 'ACADEMY_IMAGE', 'ground1.png');
    assert.equal(img1.status, 201);
    const ownerDoc = await uploadMedia('/api/media/restricted-doc', academyOwnerToken, 'ACADEMY_IDENTITY_DOC', 'owner-id.png');
    assert.equal(ownerDoc.status, 201);

    // 0 images rejected
    const zeroImgs = await apiJson('POST', '/api/academies', academyOwnerToken, {
      name: 'Zero Photo Academy',
      ownerManagerName: 'Coach Vikram',
      contactMobile: '9811122233',
      city: 'Rohtak',
      state: 'Haryana',
      fullAddress: 'Sector 4 Sports Complex',
      images: [],
      identityVerification: {
        verificationMethod: 'AADHAAR',
        aadhaarNumber: '111122223333',
        identityDocFileId: ownerDoc.json.fileId,
        consentAccepted: true,
      },
    });
    assert.equal(zeroImgs.status, 400);

    // 6 images rejected
    const sixImgs = await apiJson('POST', '/api/academies', academyOwnerToken, {
      name: 'Six Photo Academy',
      ownerManagerName: 'Coach Vikram',
      contactMobile: '9811122233',
      city: 'Rohtak',
      state: 'Haryana',
      fullAddress: 'Sector 4 Sports Complex',
      images: Array.from({ length: 6 }, () => ({ url: img1.json.url, fileId: img1.json.fileId })),
      identityVerification: {
        verificationMethod: 'AADHAAR',
        aadhaarNumber: '111122223333',
        identityDocFileId: ownerDoc.json.fileId,
        consentAccepted: true,
      },
    });
    assert.equal(sixImgs.status, 400);

    // 1 image with optional subfields omitted -> 201
    const createdAc = await apiJson('POST', '/api/academies', academyOwnerToken, {
      name: 'Haryana Warriors Academy',
      description: 'Dedicated multi-sport sports training campus in Rohtak.',
      ownerManagerName: 'Coach Vikram',
      contactMobile: '9811122233',
      city: 'Rohtak',
      state: 'Haryana',
      country: 'India',
      fullAddress: 'Sector 4 Sports Complex, Rohtak',
      images: [{ url: img1.json.url, fileId: img1.json.fileId, isPrimary: true }],
      identityVerification: {
        verificationMethod: 'AADHAAR',
        aadhaarNumber: '111122223333',
        identityDocFileId: ownerDoc.json.fileId,
        consentAccepted: true,
      },
    });
    assert.equal(createdAc.status, 201);
    const academyId = createdAc.json.academy.id;

    // Pending academy hidden from public directory
    const hiddenDetail = await apiJson('GET', `/api/academies/${academyId}`);
    assert.equal(hiddenDetail.status, 404);

    // Admin lists all academies + filters by PENDING_APPROVAL
    const listPending = await apiJson('GET', '/api/admin/academies?status=PENDING_APPROVAL', adminToken);
    assert.equal(listPending.status, 200);
    assert.equal(listPending.json.counts.pendingApproval, 1);
    assert.equal(listPending.json.academies.length, 1);

    // Admin marks academy UNDER_REVIEW and filters by UNDER_REVIEW & ALL
    const markReview = await apiJson('POST', `/api/admin/academies/${academyId}/review`, adminToken, {
      decision: 'UNDER_REVIEW',
      remarks: 'Inspecting documents',
    });
    assert.equal(markReview.status, 200);
    assert.equal(markReview.json.academy.approvalStatus, 'UNDER_REVIEW');

    const listUnderReview = await apiJson('GET', '/api/admin/academies?status=UNDER_REVIEW', adminToken);
    assert.equal(listUnderReview.status, 200);
    assert.equal(listUnderReview.json.counts.underReview, 1);
    assert.equal(listUnderReview.json.academies.length, 1);

    // Admin approves academy
    const approvedAc = await apiJson('POST', `/api/admin/academies/${academyId}/review`, adminToken, {
      decision: 'APPROVE',
      remarks: 'Verified facility',
    });
    assert.equal(approvedAc.status, 200);
    assert.equal(approvedAc.json.academy.approvalStatus, 'APPROVED');

    const listAll = await apiJson('GET', '/api/admin/academies?status=ALL', adminToken);
    assert.equal(listAll.status, 200);
    assert.equal(listAll.json.counts.approved, 1);
    assert.equal(listAll.json.academies.length, 1);

    // Public directory shows academy and strips Aadhaar
    const pubList = await apiJson('GET', '/api/academies?city=Rohtak');
    assert.equal(pubList.status, 200);
    assert.equal(pubList.json.academies.length, 1);
    assert.equal(pubList.json.academies[0].identityVerification, undefined);

    // Non-owner cannot edit
    const forbiddenEdit = await apiJson('PATCH', `/api/academies/${academyId}`, thirdPartyToken, {
      name: 'Hijacked Academy',
    });
    assert.equal(forbiddenEdit.status, 403);

    // PDF Aadhaar upload (even with browser-ambiguous application/octet-stream MIME) & Image upload both succeed
    const tinyPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n', 'utf8');
    const pdfAadhaarDoc = await uploadMedia(
      '/api/media/restricted-doc',
      academyOwnerToken,
      'ACADEMY_IDENTITY_DOC',
      'aadhaar-owner.pdf',
      tinyPdf,
      'application/octet-stream'
    );
    assert.equal(pdfAadhaarDoc.status, 201);
    assert.equal(pdfAadhaarDoc.json.mimeType, 'application/pdf');

    // Editing ANY detail after approval (description, fees, facilities, sports, coaches, maps URL, images, ID doc)
    // queues pendingUpdates & keeps live public listing unchanged until Admin approves to publish
    const fullPostApprovalEdit = await apiJson('PATCH', `/api/academies/${academyId}`, academyOwnerToken, {
      name: 'Haryana Pro Warriors Academy',
      description: 'Updated multi-sport campus with night turf and Olympic gym.',
      googleMapsUrl: 'https://maps.google.com/?q=28.8955,76.6066',
      feeDetails: {
        feeDisplayMode: 'exact',
        currency: 'INR',
        monthlyFee: 3500,
      },
      facilities: {
        outdoorGround: true,
        gymFitnessArea: true,
        hostelAvailable: true,
      },
      hostelDetails: {
        available: true,
        hostelFee: 6000,
        roomSharingInfo: '2-bed AC rooms',
      },
      sports: [
        {
          sportName: 'Kabaddi',
          skillLevels: ['Intermediate', 'Advanced'],
          ageGroups: ['U-16', 'U-19'],
          genderBatches: ['Boys', 'Girls'],
        },
      ],
      coaches: [
        {
          name: 'Coach Rajesh Punia',
          sportName: 'Kabaddi',
          role: 'Head Coach',
          experienceYears: 12,
        },
      ],
      identityVerification: {
        verificationMethod: 'AADHAAR',
        identityDocFileId: pdfAadhaarDoc.json.fileId,
        consentAccepted: true,
      },
    });
    assert.equal(fullPostApprovalEdit.status, 200);
    assert.equal(fullPostApprovalEdit.json.pendingReverificationTriggered, true);

    const liveWhilePending = await apiJson('GET', `/api/academies/${academyId}`);
    assert.equal(liveWhilePending.status, 200);
    assert.equal(liveWhilePending.json.academy.name, 'Haryana Warriors Academy');
    assert.equal(liveWhilePending.json.academy.description, 'Dedicated multi-sport sports training campus in Rohtak.');
    assert.equal(liveWhilePending.json.academy.googleMapsUrl, '');
    assert.equal(liveWhilePending.json.academy.sports.length, 0);

    // Owner draft endpoint returns pendingUpdates & current details for re-editing
    const ownerDraft = await apiJson('GET', `/api/academies/${academyId}/owner`, academyOwnerToken);
    assert.equal(ownerDraft.status, 200);
    assert.equal(ownerDraft.json.academy.hasPendingReverification, true);
    assert.equal(ownerDraft.json.academy.pendingUpdates.name, 'Haryana Pro Warriors Academy');

    // Admin approves pending updates -> ALL edited details publish live
    const approveUpdates = await apiJson('POST', `/api/admin/academies/${academyId}/review`, adminToken, {
      decision: 'APPROVE_UPDATES',
      remarks: 'Approved all updated academy details',
    });
    assert.equal(approveUpdates.status, 200);
    assert.equal(approveUpdates.json.academy.name, 'Haryana Pro Warriors Academy');

    const liveAfterApproval = await apiJson('GET', `/api/academies/${academyId}`);
    assert.equal(liveAfterApproval.status, 200);
    assert.equal(liveAfterApproval.json.academy.name, 'Haryana Pro Warriors Academy');
    assert.equal(
      liveAfterApproval.json.academy.description,
      'Updated multi-sport campus with night turf and Olympic gym.'
    );
    assert.equal(liveAfterApproval.json.academy.googleMapsUrl, 'https://maps.google.com/?q=28.8955,76.6066');
    assert.equal(liveAfterApproval.json.academy.feeDetails.monthlyFee, 3500);
    assert.equal(liveAfterApproval.json.academy.facilities.gymFitnessArea, true);
    assert.equal(liveAfterApproval.json.academy.sports.length, 1);
    assert.equal(liveAfterApproval.json.academy.coaches.length, 1);

    // Admin can also reject pending updates cleanly without unpublishing the live academy
    const secondEdit = await apiJson('PATCH', `/api/academies/${academyId}`, academyOwnerToken, {
      description: 'Unapproved claim',
    });
    assert.equal(secondEdit.status, 200);
    assert.equal(secondEdit.json.pendingReverificationTriggered, true);
    const rejectUpdates = await apiJson('POST', `/api/admin/academies/${academyId}/review`, adminToken, {
      decision: 'REJECT_UPDATES',
      remarks: 'Need supporting brochure',
    });
    assert.equal(rejectUpdates.status, 200);
    assert.equal(rejectUpdates.json.academy.hasPendingReverification, false);
    assert.equal(rejectUpdates.json.academy.approvalStatus, 'APPROVED');

    // Real-Time Admission Enquiry Chat (REST + live Socket.IO verification)
    const connectAndJoin = (tok: string, expectedUid?: string) =>
      new Promise<ClientSocket>((resolve, reject) => {
        const client = ioClient(baseUrl, {
          path: '/socket.io',
          transports: ['websocket'],
          forceNew: true,
        });
        const timer = setTimeout(() => {
          client.disconnect();
          reject(new Error('Timed out waiting for socket user:joined'));
        }, 4000);
        client.on('connect', () => {
          client.emit('user:join', tok);
        });
        client.on('user:joined', (ack: any) => {
          clearTimeout(timer);
          if (expectedUid) assert.equal(ack?.userId, expectedUid);
          resolve(client);
        });
        client.on('connect_error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
      });

    const ownerSock = await connectAndJoin(academyOwnerToken, academyOwnerId);
    const enquirerSock = await connectAndJoin(enquirerToken);
    const thirdSock = await connectAndJoin(thirdPartyToken);

    let thirdPartyReceivedCount = 0;
    thirdSock.on('enquiry:message', () => {
      thirdPartyReceivedCount += 1;
    });

    const ownerFirstMsgPromise = new Promise<any>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Owner did not receive enquiry:message')), 4000);
      ownerSock.once('enquiry:message', (payload: any) => {
        clearTimeout(timer);
        resolve(payload);
      });
    });

    const startEnq = await apiJson('POST', `/api/academies/${academyId}/enquiries`, enquirerToken, {
      message: 'Are morning batches open for U-16 Kabaddi?',
      sportInterest: 'Kabaddi',
      ageGroup: 'U-16',
    });
    assert.equal(startEnq.status, 201);
    const threadId = startEnq.json.thread.id;
    assert.equal(startEnq.json.thread.unreadForOwner, 1);

    const ownerReceivedFirst = await ownerFirstMsgPromise;
    assert.equal(ownerReceivedFirst.threadId, threadId);
    assert.equal(ownerReceivedFirst.academyId, academyId);
    assert.equal(ownerReceivedFirst.thread?.id, threadId);
    assert.equal(ownerReceivedFirst.thread?.lastMessagePreview, 'Are morning batches open for U-16 Kabaddi?');
    assert.equal(typeof ownerReceivedFirst.thread?.academyOwnerUserId, 'string');
    assert.equal(ownerReceivedFirst.message?.message, 'Are morning batches open for U-16 Kabaddi?');
    assert.equal(typeof ownerReceivedFirst.message?.senderUserId, 'string');

    // Third party blocked from reading enquiry thread or joining enquiry room
    const thirdRead = await apiJson('GET', `/api/enquiries/${threadId}/messages`, thirdPartyToken);
    assert.equal(thirdRead.status, 403);

    const thirdRoomRejected = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Expected enquiry:error for unauthorized user')), 3000);
      thirdSock.once('enquiry:error', () => {
        clearTimeout(timer);
        resolve();
      });
    });
    thirdSock.emit('enquiry:join', { token: thirdPartyToken, threadId });
    await thirdRoomRejected;

    // Enquirer joins dedicated enquiry room too; Socket.IO must deduplicate and deliver exactly once
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Enquirer enquiry:joined timed out')), 3000);
      enquirerSock.once('enquiry:joined', (ack: any) => {
        clearTimeout(timer);
        assert.equal(ack?.threadId, threadId);
        resolve();
      });
      enquirerSock.emit('enquiry:join', { token: enquirerToken, threadId });
    });

    let enquirerDeliveryCount = 0;
    const enquirerReplyPromise = new Promise<any>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Enquirer did not receive owner reply')), 4000);
      enquirerSock.on('enquiry:message', (payload: any) => {
        enquirerDeliveryCount += 1;
        clearTimeout(timer);
        resolve(payload);
      });
    });

    // Owner replies and unread flips to enquirer + live delivery to enquirer socket
    const ownerReply = await apiJson('POST', `/api/enquiries/${threadId}/messages`, academyOwnerToken, {
      message: 'Yes! Morning batch runs 6:00 AM to 8:00 AM daily.',
    });
    assert.equal(ownerReply.status, 201);
    assert.equal(ownerReply.json.thread.unreadForEnquirer, 1);

    const enquirerReceivedReply = await enquirerReplyPromise;
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(enquirerDeliveryCount, 1);
    assert.equal(enquirerReceivedReply.threadId, threadId);
    assert.equal(enquirerReceivedReply.thread?.unreadForEnquirer, 1);
    assert.equal(enquirerReceivedReply.message?.message, 'Yes! Morning batch runs 6:00 AM to 8:00 AM daily.');
    assert.equal(thirdPartyReceivedCount, 0);

    ownerSock.disconnect();
    enquirerSock.disconnect();
    thirdSock.disconnect();

    // Owner admission toggle
    const toggle = await apiJson('PATCH', `/api/academies/${academyId}/admission`, academyOwnerToken, {
      admissionOpen: false,
    });
    assert.equal(toggle.status, 200);
    assert.equal(toggle.json.admissionOpen, false);
  });

  it('delivers sequential one-time ApprovalCelebrationEvents across entities, ignores rejections, supports re-approval cycles, and blocks cross-user ack', async () => {
    // Player already received 1 pending celebration; trigger Team & Tournament celebrations too
    const teamCel = await triggerApprovalCelebration({
      userId: playerUserId,
      entityType: 'team',
      entityId: 'team_demo_1',
      entityName: 'Jaipur Strikers',
      targetRoute: '/teams/team_demo_1',
      approvalCycle: 1,
    });
    assert.ok(teamCel);

    const tourCel = await triggerApprovalCelebration({
      userId: playerUserId,
      entityType: 'tournament',
      entityId: 'tour_demo_1',
      entityName: 'Rajasthan Premier Cup',
      targetRoute: '/tournaments/tour_demo_1',
      approvalCycle: 1,
    });
    assert.ok(tourCel);

    // Duplicate team approval same cycle -> idempotently returns same event without creating a second DB row
    const dupTeam = await triggerApprovalCelebration({
      userId: playerUserId,
      entityType: 'team',
      entityId: 'team_demo_1',
      entityName: 'Jaipur Strikers',
      targetRoute: '/teams/team_demo_1',
      approvalCycle: 1,
    });
    assert.ok(dupTeam);
    assert.equal(dupTeam.dedupeKey, teamCel.dedupeKey);
    const sameCycleCount = await ApprovalCelebrationEvent.countDocuments({
      dedupeKey: teamCel.dedupeKey,
    });
    assert.equal(sameCycleCount, 1);

    // Rejection & resubmission -> new cycle 2 creates new celebration
    const reApprovedTeam = await triggerApprovalCelebration({
      userId: playerUserId,
      entityType: 'team',
      entityId: 'team_demo_1',
      entityName: 'Jaipur Strikers',
      targetRoute: '/teams/team_demo_1',
      approvalCycle: 2,
    });
    assert.ok(reApprovedTeam);

    // Pending list returns FIFO order
    const pendingRes = await apiJson('GET', '/api/celebrations/pending', playerUserToken);
    assert.equal(pendingRes.status, 200);
    assert.equal(pendingRes.json.celebrations.length, 4);
    assert.equal(pendingRes.json.celebrations[0].entityType, 'player');
    assert.equal(pendingRes.json.celebrations[1].entityType, 'team');
    assert.equal(pendingRes.json.celebrations[2].entityType, 'tournament');

    // Cross-user acknowledge rejected (403)
    const crossAck = await apiJson(
      'POST',
      `/api/celebrations/${pendingRes.json.celebrations[0].id}/acknowledge`,
      thirdPartyToken
    );
    assert.equal(crossAck.status, 403);

    // Acknowledge all 4 idempotently
    for (const ev of pendingRes.json.celebrations) {
      const ack = await apiJson('POST', `/api/celebrations/${ev.id}/acknowledge`, playerUserToken);
      assert.equal(ack.status, 200);
      assert.equal(ack.json.celebration.status, 'seen');
    }

    // Re-acknowledging is idempotent and pending list is now empty
    const ackAgain = await apiJson(
      'POST',
      `/api/celebrations/${pendingRes.json.celebrations[0].id}/acknowledge`,
      playerUserToken
    );
    assert.equal(ackAgain.status, 200);

    const afterPending = await apiJson('GET', '/api/celebrations/pending', playerUserToken);
    assert.equal(afterPending.status, 200);
    assert.equal(afterPending.json.celebrations.length, 0);

    // Academy owner also received academy approval celebration
    const acPending = await apiJson('GET', '/api/celebrations/pending', academyOwnerToken);
    assert.equal(acPending.status, 200);
    assert.equal(acPending.json.celebrations.length, 1);
    assert.equal(acPending.json.celebrations[0].entityType, 'academy');
    assert.equal(acPending.json.celebrations[0].ctaLabel, 'View My Academy');
  });

  it('tracks structured field diffs across Player, Tournament Organiser, Academy, and Team, normalizes Mixed/All->Boys+Girls, supports coach photo/achievements, and supports per-game fees', async () => {
    // 1. Unit checks on diff utilities (without leaking raw Aadhaar strings)
    const acDiffs = computeAcademyUpdateDiffs({
      beforeAcademy: {
        name: 'Alpha Sports',
        city: 'Jaipur',
      },
      afterAcademy: {
        name: 'Alpha Pro Sports',
        city: 'Udaipur',
      },
      beforeCoaches: [{ name: 'Coach A', role: 'Head Coach', achievements: 'District Coach' }],
      afterCoaches: [
        {
          name: 'Coach A',
          role: 'Head Coach',
          photoUrl: '/uploads/coach-a.jpg',
          achievements: 'National Level Gold Medalist Coach',
        },
      ],
      beforeSports: [
        {
          sportName: 'Cricket',
          genderBatches: ['Mixed'],
          feeMode: 'exact',
          monthlyFee: 2000,
        },
      ],
      afterSports: [
        {
          sportName: 'Cricket',
          genderBatches: ['All'],
          feeMode: 'exact',
          monthlyFee: 2800,
          trainingDays: 'Mon – Sat',
          trainingTimings: '6:00 AM – 8:30 AM',
        },
      ],
    });
    assert.ok(acDiffs.some((d) => d.field === 'name' && d.before === 'Alpha Sports' && d.after === 'Alpha Pro Sports'));
    assert.ok(acDiffs.some((d) => d.field === 'city' && d.before === 'Jaipur' && d.after === 'Udaipur'));
    assert.ok(acDiffs.some((d) => d.field === 'sports.Cricket.monthlyFee' && d.after.includes('₹2800')));
    assert.ok(
      acDiffs.some(
        (d) =>
          d.field.startsWith('coaches.') &&
          d.after.includes('Photo attached') &&
          d.after.includes('National Level Gold Medalist Coach')
      )
    );
    assert.ok(!acDiffs.some((d) => d.field === 'sports.Cricket.genderBatches'));

    const plDiffs = computePlayerUpdateDiffs({
      beforeProfile: { fullName: 'Rohit Verma', city: 'Jaipur', state: 'Rajasthan' },
      afterProfile: { fullName: 'Rohit Verma', city: 'Ajmer', state: 'Rajasthan' },
      beforeSports: [{ sportName: 'Cricket', playingRole: 'Batsman' }],
      afterSports: [{ sportName: 'Cricket', playingRole: 'All-Rounder' }],
    });
    assert.ok(plDiffs.some((d) => d.field === 'city' && d.before === 'Jaipur' && d.after === 'Ajmer'));
    assert.ok(plDiffs.some((d) => d.field === 'sports.cricket' && d.after.includes('All-Rounder')));

    const orgDiffs = computeTournamentOrganiserDiffs(
      { name: 'Summer Cup', location: 'Jaipur', registrationFee: 500 },
      { name: 'Summer Elite Cup', location: 'Jaipur', registrationFee: 750 }
    );
    assert.equal(orgDiffs.length, 2);

    const teamDiffs = computeTeamRegistrationDiffs(
      {
        teamName: 'Warriors',
        captainName: 'Ravi',
        roster: [{ name: 'Amit', role: 'Batsman', jerseyNumber: 7 }],
      },
      {
        teamName: 'Warriors XI',
        captainName: 'Ravi',
        roster: [
          { name: 'Amit', role: 'All-Rounder', jerseyNumber: 7 },
          { name: 'Suresh', role: 'Bowler', jerseyNumber: 11 },
        ],
      }
    );
    assert.ok(teamDiffs.some((d) => d.field === 'teamName' && d.after === 'Warriors XI'));
    assert.ok(teamDiffs.some((d) => d.label.includes('Player Added · Suresh')));

    // 2. Player Profile update persists lastUpdatedFields & logs PLAYER_PROFILE audit diff
    const myPlayerRes = await apiJson('GET', '/api/player-profiles/me', playerUserToken);
    assert.equal(myPlayerRes.status, 200);
    const existingPl = myPlayerRes.json.profile;
    const playerUpdateRes = await apiJson('PUT', '/api/player-profiles/me', playerUserToken, {
      fullName: existingPl.fullName,
      dateOfBirth: existingPl.dateOfBirth,
      gender: existingPl.gender,
      mobileNumber: existingPl.mobileNumber,
      email: existingPl.email,
      city: 'Kota',
      state: existingPl.state,
      country: existingPl.country,
      emergencyContact: '9876500000',
      sports: myPlayerRes.json.sports,
      achievements: myPlayerRes.json.achievements,
      identityVerification: {
        verificationMethod: existingPl.identityVerification?.verificationMethod || 'AADHAAR',
        consentAccepted: true,
      },
    });
    assert.equal(playerUpdateRes.status, 200);
    assert.equal(playerUpdateRes.json.profile.hasUnverifiedUpdates, true);
    assert.ok(
      playerUpdateRes.json.profile.lastUpdatedFields.some(
        (d: any) => d.field === 'city' && d.before === 'Jaipur' && d.after === 'Kota'
      )
    );
    const playerAudit = await apiJson(
      'GET',
      '/api/admin/verification-audit-logs?entityType=PLAYER_PROFILE',
      adminToken
    );
    assert.equal(playerAudit.status, 200);
    assert.ok(
      playerAudit.json.logs.some(
        (l: any) => l.action === 'PLAYER_PROFILE_UPDATED' && Array.isArray(l.metadata?.changedFields)
      )
    );

    // 3. Academy multi-sport per-game fees + coach photo/achievements + legacy 'Mixed'/'All' normalization to ['Boys', 'Girls']
    const myAcRes = await apiJson('GET', '/api/academies/me', academyOwnerToken);
    assert.equal(myAcRes.status, 200);
    const acId = myAcRes.json.academies[0].id;

    const coachImg = await uploadMedia(
      '/api/media/public-image',
      academyOwnerToken,
      'ACADEMY_IMAGE',
      'coach.png'
    );
    assert.equal(coachImg.status, 201);
    const coachPhotoUrl = coachImg.json.url;

    const multiGamePatch = await apiJson('PATCH', `/api/academies/${acId}`, academyOwnerToken, {
      coaches: [
        {
          name: 'Rajesh Rathore',
          role: 'Head Cricket Coach',
          sportName: 'Cricket',
          experienceYears: 12,
          qualifications: 'NIS Certified',
          achievements: 'Trained 4 Ranji Trophy Players',
          photoUrl: coachPhotoUrl,
        },
      ],
      sports: [
        {
          sportName: 'Cricket',
          skillLevels: ['Beginner', 'Intermediate'],
          ageGroups: ['U-14', 'U-19'],
          genderBatches: ['Mixed'], // legacy value normalized to ['Boys', 'Girls']
          trainingDays: 'Mon – Sat',
          trainingTimings: '6:00 AM – 8:30 AM',
          feeMode: 'exact',
          admissionFee: 1000,
          monthlyFee: 2400,
          feeNotes: 'Turf practice included',
        },
        {
          sportName: 'Football',
          skillLevels: ['Beginner', 'Advanced'],
          ageGroups: ['U-16', 'Open'],
          genderBatches: ['All'], // legacy value normalized to ['Boys', 'Girls']
          trainingDays: 'All Days',
          trainingTimings: '4:00 PM – 6:30 PM',
          feeMode: 'starting',
          monthlyFee: 3200,
        },
      ],
    });
    assert.equal(multiGamePatch.status, 200);
    assert.equal(multiGamePatch.json.pendingReverificationTriggered, true);
    assert.ok(
      multiGamePatch.json.academy.pendingUpdates.changedFields.some((d: any) =>
        String(d.field).startsWith('sports.')
      )
    );
    assert.ok(
      multiGamePatch.json.academy.pendingUpdates.changedFields.some(
        (d: any) =>
          String(d.field).startsWith('coaches.') &&
          String(d.after).includes('Trained 4 Ranji Trophy Players')
      )
    );

    const approveGameUpdates = await apiJson('POST', `/api/admin/academies/${acId}/review`, adminToken, {
      decision: 'APPROVE_UPDATES',
      remarks: 'Verified game-wise fees, coaches & schedules',
    });
    assert.equal(approveGameUpdates.status, 200);
    const publishedSports = approveGameUpdates.json.academy.sports;
    assert.equal(publishedSports.length, 2);
    assert.deepEqual(publishedSports[0].genderBatches, ['Boys', 'Girls']);
    assert.equal(publishedSports[0].feeMode, 'exact');
    assert.equal(publishedSports[0].monthlyFee, 2400);
    assert.deepEqual(publishedSports[1].genderBatches, ['Boys', 'Girls']);
    assert.equal(publishedSports[1].feeMode, 'starting');
    assert.equal(publishedSports[1].monthlyFee, 3200);
    assert.equal(approveGameUpdates.json.academy.coaches[0].photoUrl, coachPhotoUrl);
    assert.equal(approveGameUpdates.json.academy.coaches[0].achievements, 'Trained 4 Ranji Trophy Players');

    // Public directory filters properly for Boys and Girls batches & per-sport fee
    const filterGirls = await apiJson('GET', '/api/academies?genderBatch=Girls&maxFee=2500');
    assert.equal(filterGirls.status, 200);
    assert.ok(filterGirls.json.academies.some((a: any) => a.id === acId));

    const filterBoys = await apiJson('GET', '/api/academies?genderBatch=Boys&maxFee=2500');
    assert.equal(filterBoys.status, 200);
    assert.ok(filterBoys.json.academies.some((a: any) => a.id === acId));

    // 4. Tournament Organiser update & Team Registration update diffs + Audit Log filters
    const tourAppIdDoc = await uploadMedia(
      '/api/media/restricted-doc',
      playerUserToken,
      'PLAYER_IDENTITY_DOC',
      'org-aadhaar.png'
    );
    assert.equal(tourAppIdDoc.status, 201);
    const orgApp = await apiJson('POST', '/api/v1/tournaments/apply', playerUserToken, {
      name: 'Jaipur Monsoon League',
      sportType: 'Cricket',
      location: 'Jaipur',
      organizerName: 'Rohit Organiser',
      applicantPhone: '9876543210',
      aadhaarDocFileId: tourAppIdDoc.json.fileId,
    });
    assert.equal(orgApp.status, 201);
    const tourId = orgApp.json.tournament.id;

    const orgUpdate = await apiJson('PATCH', `/api/v1/tournaments/my-applications/${tourId}`, playerUserToken, {
      location: 'Jodhpur',
      prizeMoney: '₹50,000',
    });
    assert.equal(orgUpdate.status, 200);
    assert.ok(
      orgUpdate.json.tournament.lastUpdatedFields.some(
        (d: any) => d.field === 'location' && d.before === 'Jaipur' && d.after === 'Jodhpur'
      )
    );

    const orgLogs = await apiJson(
      'GET',
      '/api/admin/verification-audit-logs?entityType=TOURNAMENT_ORGANISER',
      adminToken
    );
    assert.equal(orgLogs.status, 200);
    assert.ok(orgLogs.json.logs.some((l: any) => l.entityId === tourId));

    // Approve tournament so captain can register and edit a team
    const approveTour = await apiJson(
      'POST',
      `/api/v1/admin/tournament-applications/${tourId}/review`,
      adminToken,
      { decision: 'APPROVE' }
    );
    assert.equal(approveTour.status, 200);

    const regTeam = await apiJson('POST', `/api/v1/tournaments/${tourId}/register`, enquirerToken, {
      teamName: 'Pink City Strikers',
      teamShortName: 'PCS',
      captainName: 'Parent Enquirer',
      captainPhone: '9876543211',
      roster: [{ name: 'Player One', role: 'Batsman', jerseyNumber: 10, dateOfBirth: '1998-01-10' }],
    });
    assert.equal(regTeam.status, 201);
    const regId = regTeam.json.registration.id;

    const approveTeam = await apiJson('POST', `/api/v1/admin/registrations/${regId}/review`, adminToken, {
      decision: 'APPROVED',
    });
    assert.equal(approveTeam.status, 200);

    const editTeam = await apiJson('PATCH', `/api/v1/registrations/${regId}`, enquirerToken, {
      teamName: 'Pink City Royals',
      roster: [
        { name: 'Player One', role: 'Captain', jerseyNumber: 10, dateOfBirth: '1998-01-10' },
        { name: 'Player Two', role: 'Bowler', jerseyNumber: 18, dateOfBirth: '1999-03-15' },
      ],
    });
    assert.equal(editTeam.status, 200);
    assert.equal(editTeam.json.registration.status, 'PENDING_REAPPROVAL');
    assert.ok(editTeam.json.registration.lastUpdatedFields.length >= 2);
    assert.ok(
      editTeam.json.registration.editHistory[0].changedFields.some((d: any) => d.field === 'teamName')
    );

    const teamLogs = await apiJson(
      'GET',
      '/api/admin/verification-audit-logs?entityType=TEAM',
      adminToken
    );
    assert.equal(teamLogs.status, 200);
    assert.ok(teamLogs.json.logs.some((l: any) => l.entityId === regId));

    // 5. Customer GET endpoints MUST NOT expose which fields were edited (only Admins see edited field diffs)
    const customerPlayerMe = await apiJson('GET', '/api/player-profiles/me', playerUserToken);
    assert.equal(customerPlayerMe.status, 200);
    assert.equal(customerPlayerMe.json.profile.lastUpdatedFields, undefined);
    assert.equal(customerPlayerMe.json.profile.reviewHistory, undefined);

    const customerMyTourApps = await apiJson('GET', '/api/v1/tournaments/my-applications', playerUserToken);
    assert.equal(customerMyTourApps.status, 200);
    const myTourApp = customerMyTourApps.json.applications.find((a: any) => a.id === tourId);
    assert.ok(myTourApp);
    assert.equal(myTourApp.lastUpdatedFields, undefined);

    const customerMyTeamReg = await apiJson(
      'GET',
      `/api/v1/tournaments/${tourId}/my-registration`,
      enquirerToken
    );
    assert.equal(customerMyTeamReg.status, 200);
    assert.equal(customerMyTeamReg.json.registration.lastUpdatedFields, undefined);
    assert.equal(customerMyTeamReg.json.registration.editHistory[0].changedFields, undefined);
    assert.equal(
      customerMyTeamReg.json.registration.editHistory[0].changesSummary,
      'Submitted for admin verification'
    );
  });
});

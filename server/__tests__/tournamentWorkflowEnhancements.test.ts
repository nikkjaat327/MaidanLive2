import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-tournament-workflow-'));
process.env.SQLITE_DB_PATH = path.join(tmpDir, 'test.db');
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_tournament_workflow_12345';
process.env.TOURNAMENT_CREATE_FEE = '0';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../../backend/realtime/socket.ts');
const { User } = await import('../models/User.ts');
const { PlayerProfile } = await import('../models/PlayerProfile.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const entityRoutes = (await import('../routes/entityRoutes.ts')).default;
const v1Routes = (await import('../routes/v1Routes.ts')).default;
const {
  computeDateDrivenTournamentStatus,
  resolveEffectiveTournamentStatus,
} = await import('../../src/utils/tournamentStatus.ts');

let server: http.Server;
let baseUrl = '';
let adminToken = '';
let creatorToken = '';
let otherCustomerToken = '';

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

function daysOffsetYmd(offsetDays: number): string {
  const d = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

describe('Tournament Creation, Review/Re-Decision, & Date/Manual Status Workflow', () => {
  before(async () => {
    await connectDatabase();

    const admin = await User.create({
      name: 'Tournament Admin',
      email: 'tour-admin@test.local',
      passwordHash: 'not_used',
      role: 'ADMIN',
      isActive: true,
      permissions: { manageTournaments: true },
    });
    const creator = await User.create({
      name: 'Organizer Applicant',
      email: 'creator@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });
    const otherUser = await User.create({
      name: 'Other Spectator',
      email: 'other@test.local',
      passwordHash: 'not_used',
      role: 'SPECTATOR',
      isActive: true,
    });

    await PlayerProfile.create({
      userId: creator._id,
      uniquePlayerId: 'ML-TOUR-CREATOR',
      fullName: 'Organizer Applicant',
      dateOfBirth: '1995-03-20',
      mobileNumber: '9876543210',
      city: 'Jaipur',
      state: 'Rajasthan',
      approvalStatus: 'APPROVED',
    });

    adminToken = signAuthToken(admin, 'admin');
    creatorToken = signAuthToken(creator, 'customer');
    otherCustomerToken = signAuthToken(otherUser, 'customer');

    const app = express();
    app.use(express.json());
    app.use('/api/v1', v1Routes);
    app.use('/api', entityRoutes);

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

  it('computes date-driven status automatically and respects MANUAL override', () => {
    const refNow = new Date('2026-06-15T12:00:00Z');
    assert.equal(
      computeDateDrivenTournamentStatus('2026-06-20', '2026-06-25', refNow),
      'UPCOMING'
    );
    assert.equal(
      computeDateDrivenTournamentStatus('2026-06-10', '2026-06-20', refNow),
      'ONGOING'
    );
    assert.equal(
      computeDateDrivenTournamentStatus('2026-06-01', '2026-06-10', refNow),
      'COMPLETED'
    );

    const autoResolved = resolveEffectiveTournamentStatus(
      {
        status: 'UPCOMING',
        statusOverrideMode: 'AUTO',
        startDate: '2026-06-10',
        endDate: '2026-06-20',
      },
      refNow
    );
    assert.equal(autoResolved.status, 'ONGOING');
    assert.equal(autoResolved.isManual, false);

    const manualResolved = resolveEffectiveTournamentStatus(
      {
        status: 'UPCOMING',
        statusOverrideMode: 'MANUAL',
        startDate: '2026-06-10',
        endDate: '2026-06-20',
      },
      refNow
    );
    assert.equal(manualResolved.status, 'UPCOMING');
    assert.equal(manualResolved.isManual, true);
  });

  it('supports 4-step user application, UNDER_REVIEW/APPROVE/REJECT re-decisions, and organizer status override with reason', async () => {
    // 0. User without completed Player ID is rejected with 403 PLAYER_ID_REQUIRED
    const blockedApplyRes = await apiJson('POST', '/api/v1/tournaments/apply', otherCustomerToken, {
      name: 'Blocked No Player ID Cup',
      sportType: 'Cricket',
      startDate: daysOffsetYmd(2),
      endDate: daysOffsetYmd(5),
      location: 'Jaipur',
      applicantPhone: '+91 9876543210',
    });
    assert.equal(blockedApplyRes.status, 403);
    assert.equal(blockedApplyRes.json.code, 'PLAYER_ID_REQUIRED');

    // 1. User with completed Player ID submits all 4 steps
    const applyRes = await apiJson('POST', '/api/v1/tournaments/apply', creatorToken, {
      name: 'District Monsoon Cup 2026',
      sportType: 'Cricket',
      season: 'Season 2026',
      organizerName: 'Jaipur Cricket Club',
      logoUrl: 'https://example.com/logo.png',
      description: '16-team knockout cricket cup',
      format: 'GROUP_KNOCKOUT',
      groupCount: 4,
      startDate: daysOffsetYmd(-1),
      endDate: daysOffsetYmd(4),
      location: 'SMS Stadium Ground, Jaipur',
      googleMapsUrl: 'https://maps.google.com/?q=Jaipur',
      paymentMode: 'SECURITY_DEPOSIT',
      securityDepositAmount: 1500,
      paymentInstructions: 'UPI: jaipurclub@upi',
      refundPolicy: '100% refundable after completion',
      registrationOpen: true,
      prizeMoney: '₹50,000 + Trophy',
      prizes: {
        first: { amount: '₹30,000', label: 'Champion' },
        second: { amount: '₹15,000', label: 'Runner-Up' },
        third: { amount: '₹5,000', label: '3rd Place' },
      },
      customAwardFields: [
        { id: 'best-bat', label: 'Best Batsman', value: '₹2,500 + Trophy' },
        { id: 'best-bowl', label: 'Best Bowler', value: '₹2,500 + Trophy' },
      ],
      rules: '20 overs per innings',
      qualificationRules: 'Top 2 from each group advance',
      applicantPhone: '+91 9876543210',
      aadhaarDriveLink: 'https://drive.google.com/file/d/demo-aadhaar/view',
    });

    assert.equal(applyRes.status, 201);
    const tournamentId = applyRes.json.tournament.id;
    assert.equal(applyRes.json.tournament.approvalStatus, 'PENDING_VERIFICATION');
    assert.equal(applyRes.json.tournament.isPublished, false);
    assert.equal(applyRes.json.tournament.status, 'ONGOING');
    assert.equal(applyRes.json.tournament.paymentMode, 'SECURITY_DEPOSIT');
    assert.equal(applyRes.json.tournament.securityDepositAmount, 1500);
    assert.equal(applyRes.json.tournament.groupCount, 4);
    assert.equal(applyRes.json.tournament.prizes?.first?.amount, '₹30,000');
    assert.equal(applyRes.json.tournament.customAwardFields?.length, 2);
    assert.equal(applyRes.json.tournament.customAwardFields?.[0]?.label, 'Best Batsman');

    // 2. Admin marks application as UNDER_REVIEW
    const underReviewRes = await apiJson(
      'POST',
      `/api/v1/admin/tournament-applications/${tournamentId}/review`,
      adminToken,
      { decision: 'UNDER_REVIEW', notes: 'Verifying ground permission letter' }
    );
    assert.equal(underReviewRes.status, 200);
    assert.equal(underReviewRes.json.tournament.approvalStatus, 'UNDER_REVIEW');
    assert.equal(underReviewRes.json.tournament.isPublished, false);
    assert.equal(underReviewRes.json.tournament.reviewNotes, 'Verifying ground permission letter');

    // User can still edit while UNDER_REVIEW
    const userEditRes = await apiJson(
      'PATCH',
      `/api/v1/tournaments/my-applications/${tournamentId}`,
      creatorToken,
      { rules: '16 overs league + 20 overs final' }
    );
    assert.equal(userEditRes.status, 200);
    assert.equal(userEditRes.json.tournament.rules, '16 overs league + 20 overs final');

    // Public list should NOT show UNDER_REVIEW tournament
    const publicListBefore = await apiJson('GET', '/api/tournaments');
    assert.equal(
      publicListBefore.json.tournaments.some((t: any) => t.id === tournamentId),
      false
    );

    // 3. Admin approves -> tournament goes live publicly
    const approveRes = await apiJson(
      'POST',
      `/api/v1/admin/tournament-applications/${tournamentId}/review`,
      adminToken,
      { decision: 'APPROVE' }
    );
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.json.tournament.approvalStatus, 'APPROVED');
    assert.equal(approveRes.json.tournament.isPublished, true);

    const publicListAfterApprove = await apiJson('GET', '/api/tournaments');
    assert.equal(
      publicListAfterApprove.json.tournaments.some((t: any) => t.id === tournamentId),
      true
    );

    // 4. Admin can re-decide even AFTER approving (e.g., REJECT -> then APPROVE again)
    const revokeRes = await apiJson(
      'POST',
      `/api/v1/admin/tournament-applications/${tournamentId}/review`,
      adminToken,
      { decision: 'REJECT', rejectionReason: 'Need updated ground NOC' }
    );
    assert.equal(revokeRes.status, 200);
    assert.equal(revokeRes.json.tournament.approvalStatus, 'REJECTED');
    assert.equal(revokeRes.json.tournament.isPublished, false);

    const reApproveRes = await apiJson(
      'POST',
      `/api/v1/admin/tournament-applications/${tournamentId}/review`,
      adminToken,
      { decision: 'APPROVE' }
    );
    assert.equal(reApproveRes.status, 200);
    assert.equal(reApproveRes.json.tournament.approvalStatus, 'APPROVED');
    assert.equal(reApproveRes.json.tournament.isPublished, true);

    // 5. Organizer manual status override requires a reason & blocks unrelated users
    const unauthorizedStatusRes = await apiJson(
      'PATCH',
      `/api/tournaments/${tournamentId}/status`,
      otherCustomerToken,
      { mode: 'MANUAL', status: 'COMPLETED', reason: 'Trying unauthorized update' }
    );
    assert.equal(unauthorizedStatusRes.status, 403);

    const missingReasonRes = await apiJson(
      'PATCH',
      `/api/tournaments/${tournamentId}/status`,
      creatorToken,
      { mode: 'MANUAL', status: 'UPCOMING', reason: '' }
    );
    assert.equal(missingReasonRes.status, 400);

    const creatorOverrideRes = await apiJson(
      'PATCH',
      `/api/tournaments/${tournamentId}/status`,
      creatorToken,
      { mode: 'MANUAL', status: 'UPCOMING', reason: 'Postponed due to heavy rain' }
    );
    assert.equal(creatorOverrideRes.status, 200);
    assert.equal(creatorOverrideRes.json.tournament.status, 'UPCOMING');
    assert.equal(creatorOverrideRes.json.tournament.statusOverrideMode, 'MANUAL');
    assert.equal(
      creatorOverrideRes.json.tournament.statusOverrideReason,
      'Postponed due to heavy rain'
    );
    assert.ok(creatorOverrideRes.json.tournament.statusHistory.length >= 1);

    // 6. Switching back to AUTO is strictly restricted to the publisher (non-publisher admin gets 403)
    const nonPublisherAdminStatusRes = await apiJson(
      'PATCH',
      `/api/tournaments/${tournamentId}/status`,
      adminToken,
      { mode: 'AUTO', reason: 'Admin trying to override publisher tournament' }
    );
    assert.equal(nonPublisherAdminStatusRes.status, 403);

    const autoRestoreRes = await apiJson(
      'PATCH',
      `/api/tournaments/${tournamentId}/status`,
      creatorToken,
      { mode: 'AUTO', reason: 'Weather cleared, resuming date schedule' }
    );
    assert.equal(autoRestoreRes.status, 200);
    assert.equal(autoRestoreRes.json.tournament.status, 'ONGOING');
    assert.equal(autoRestoreRes.json.tournament.statusOverrideMode, 'AUTO');

    // 7. Filtering public tournaments by status=ONGOING finds date-transitioned ONGOING tournaments
    const ongoingFilterRes = await apiJson('GET', '/api/tournaments?status=ONGOING');
    assert.equal(ongoingFilterRes.status, 200);
    assert.equal(
      ongoingFilterRes.json.tournaments.some((t: any) => t.id === tournamentId),
      true
    );

    // 7b. Customer tournament team registration is disabled (403); admin calls validate ONGOING & squad caps
    const blockedCustomerReg = await apiJson(
      'POST',
      `/api/v1/tournaments/${tournamentId}/register`,
      otherCustomerToken,
      {
        teamName: 'Late Strikers',
        captainName: 'Late Captain',
        roster: [{ name: 'Player 1' }],
      }
    );
    assert.equal(blockedCustomerReg.status, 403);

    const regWhileOngoingRes = await apiJson(
      'POST',
      `/api/v1/tournaments/${tournamentId}/register`,
      adminToken,
      {
        teamName: 'Late Strikers',
        captainName: 'Late Captain',
        roster: [{ name: 'Player 1' }],
      }
    );
    assert.equal(regWhileOngoingRes.status, 400);

    // 7c. Switch tournament back to UPCOMING and enforce sport squad max limit (Cricket max = 18)
    const backUpcomingRes = await apiJson(
      'PATCH',
      `/api/tournaments/${tournamentId}/status`,
      creatorToken,
      { mode: 'MANUAL', status: 'UPCOMING', reason: 'Extending registration window' }
    );
    assert.equal(backUpcomingRes.status, 200);

    const oversizedRoster = Array.from({ length: 19 }, (_, idx) => ({
      name: `Cricket Player ${idx + 1}`,
      jerseyNumber: idx + 1,
    }));
    const oversizedRegRes = await apiJson(
      'POST',
      `/api/v1/tournaments/${tournamentId}/register`,
      adminToken,
      {
        teamName: 'Oversized XI',
        captainName: 'Captain Big',
        roster: oversizedRoster,
      }
    );
    assert.equal(oversizedRegRes.status, 400);

    const validSquadRes = await apiJson(
      'POST',
      `/api/v1/tournaments/${tournamentId}/register`,
      adminToken,
      {
        teamName: 'Jaipur Royals',
        captainName: 'Captain Valid',
        roster: oversizedRoster.slice(0, 18),
      }
    );
    assert.equal(validSquadRes.status, 201);

    // Restore ONGOING for subsequent check
    await apiJson(
      'PATCH',
      `/api/tournaments/${tournamentId}/status`,
      creatorToken,
      { mode: 'AUTO', reason: 'Schedule active' }
    );

    // 8. Admin moving APPROVED -> UNDER_REVIEW and editing all 4 steps keeps isPublished: false
    const backToReview = await apiJson(
      'POST',
      `/api/v1/admin/tournament-applications/${tournamentId}/review`,
      adminToken,
      { decision: 'UNDER_REVIEW', notes: 'Updating prize & rules before re-publishing' }
    );
    assert.equal(backToReview.status, 200);
    assert.equal(backToReview.json.tournament.isPublished, false);

    const admin4StepEdit = await apiJson('PATCH', `/api/tournaments/${tournamentId}`, adminToken, {
      prizeMoney: '₹75,000 + Trophy',
      qualificationRules: 'Top 2 per group qualify for Semis',
      isPublished: false,
    });
    assert.equal(admin4StepEdit.status, 200);
    assert.equal(admin4StepEdit.json.tournament.prizeMoney, '₹75,000 + Trophy');
    assert.equal(admin4StepEdit.json.tournament.isPublished, false);
  });
});

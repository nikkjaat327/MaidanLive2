import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-dual-otp-auth-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_dual_otp_auth_suite_1234567890';
process.env.ALLOW_SQLITE_FALLBACK = 'true';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { User } = await import('../models/User.ts');
const { PendingRegistration } = await import('../models/PendingRegistration.ts');
const { UserSession } = await import('../models/UserSession.ts');
const authRoutesModule = await import('../routes/authRoutes.ts');
const authRoutes = authRoutesModule.default;
const { resetOtpRateLimitsForTests } = authRoutesModule;
const { normalizePhoneToE164, maskEmail, maskPhone } = await import('../utils/phone.ts');

interface CapturedResendCall {
  to: string[];
  from: string;
  subject: string;
  otp: string;
}

interface CapturedTwoFactorSend {
  apiKey: string;
  phone: string;
  sessionId: string;
  otp: string;
}

let server: http.Server;
let baseUrl = '';
const originalFetch = globalThis.fetch;

let resendShouldFail = false;
let twoFactorSendShouldFail = false;
let twoFactorVerifyMode: 'normal' | 'expired' | 'network_error' = 'normal';
let resendCalls: CapturedResendCall[] = [];
let twoFactorSends: CapturedTwoFactorSend[] = [];
const twoFactorSessions = new Map<string, { otp: string; phone: string }>();

function setOtpEnv(opts: {
  emailEnabled: boolean;
  mobileEnabled: boolean;
  resendKey?: string;
  twoFactorKey?: string;
  mailFrom?: string;
  expiryMinutes?: string;
  cooldownSeconds?: string;
  maxAttempts?: string;
}) {
  process.env.EMAIL_OTP_ENABLED = opts.emailEnabled ? 'true' : 'false';
  process.env.MOBILE_OTP_ENABLED = opts.mobileEnabled ? 'true' : 'false';
  if (opts.resendKey !== undefined) {
    process.env.RESEND_API_KEY = opts.resendKey;
  } else {
    delete process.env.RESEND_API_KEY;
  }
  if (opts.twoFactorKey !== undefined) {
    process.env.TWOFACTOR_API_KEY = opts.twoFactorKey;
  } else {
    delete process.env.TWOFACTOR_API_KEY;
  }
  process.env.MAIL_FROM = opts.mailFrom ?? 'MaidanLive <noreply@test.maidanlive.in>';
  process.env.OTP_EXPIRY_MINUTES = opts.expiryMinutes ?? '5';
  process.env.OTP_RESEND_COOLDOWN_SECONDS = opts.cooldownSeconds ?? '60';
  process.env.OTP_MAX_ATTEMPTS = opts.maxAttempts ?? '5';
}

async function apiJson(
  method: string,
  route: string,
  body?: unknown,
  token?: string
): Promise<{ status: number; json: any }> {
  const res = await originalFetch(`${baseUrl}${route}`, {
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

describe('Dual Email (Resend) & Mobile (2Factor) OTP Auth Feature Flags', () => {
  before(async () => {
    await connectDatabase();

    // Stub global fetch for Resend & 2Factor external calls while passing localhost requests through
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

      if (url.startsWith('https://api.resend.com/emails')) {
        if (resendShouldFail) {
          return new Response(JSON.stringify({ message: 'Resend outage' }), {
            status: 502,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        const parsed = JSON.parse(String(init?.body || '{}'));
        const textBody = String(parsed.text || '');
        const otpMatch = textBody.match(/\b(\d{6})\b/);
        assert.ok(otpMatch, 'Resend email text should include 6-digit OTP');
        resendCalls.push({
          to: parsed.to,
          from: parsed.from,
          subject: parsed.subject,
          otp: otpMatch[1],
        });
        return new Response(JSON.stringify({ id: `email_${resendCalls.length}` }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.startsWith('https://2factor.in/API/V1/')) {
        const sendMatch = url.match(/^https:\/\/2factor\.in\/API\/V1\/([^/]+)\/SMS\/([^/]+)\/AUTOGEN$/);
        if (sendMatch) {
          if (twoFactorSendShouldFail) {
            return new Response(JSON.stringify({ Status: 'Error', Details: 'SMS gateway down' }), {
              status: 503,
              headers: { 'Content-Type': 'application/json' },
            });
          }
          const apiKey = decodeURIComponent(sendMatch[1]);
          const phone = decodeURIComponent(sendMatch[2]);
          const sessionId = `2f_sess_${twoFactorSends.length + 1}`;
          const otp = String(100000 + ((twoFactorSends.length + 1) * 137) % 900000);
          twoFactorSends.push({ apiKey, phone, sessionId, otp });
          twoFactorSessions.set(sessionId, { otp, phone });
          return new Response(JSON.stringify({ Status: 'Success', Details: sessionId }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        const verifyMatch = url.match(
          /^https:\/\/2factor\.in\/API\/V1\/([^/]+)\/SMS\/VERIFY\/([^/]+)\/([^/]+)$/
        );
        if (verifyMatch) {
          if (twoFactorVerifyMode === 'network_error') {
            throw new Error('ECONNRESET');
          }
          if (twoFactorVerifyMode === 'expired') {
            return new Response(JSON.stringify({ Status: 'Error', Details: 'OTP Expired' }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          }
          const sessionId = decodeURIComponent(verifyMatch[2]);
          const otp = decodeURIComponent(verifyMatch[3]);
          const stored = twoFactorSessions.get(sessionId);
          if (stored && stored.otp === otp) {
            return new Response(JSON.stringify({ Status: 'Success', Details: 'OTP Matched' }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          }
          return new Response(JSON.stringify({ Status: 'Error', Details: 'OTP Mismatch' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      }

      return originalFetch(input, init);
    }) as typeof fetch;

    const app = express();
    app.use(express.json());
    app.use('/api/auth', authRoutes);

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    globalThis.fetch = originalFetch;
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    resendShouldFail = false;
    twoFactorSendShouldFail = false;
    twoFactorVerifyMode = 'normal';
    resendCalls = [];
    twoFactorSends = [];
    twoFactorSessions.clear();
    resetOtpRateLimitsForTests();
    await PendingRegistration.deleteMany({});
    await UserSession.deleteMany({});
    await User.deleteMany({});
  });

  describe('Phone E.164 normalization & masking helpers', () => {
    it('normalizes India 10-digit, 0-prefixed, 91-prefixed, and international numbers cleanly', () => {
      assert.deepEqual(normalizePhoneToE164('9876543210', '+91'), {
        valid: true,
        e164: '+919876543210',
      });
      assert.deepEqual(normalizePhoneToE164('09876543210', '+91'), {
        valid: true,
        e164: '+919876543210',
      });
      assert.deepEqual(normalizePhoneToE164('91 98765 43210', '+91'), {
        valid: true,
        e164: '+919876543210',
      });
      assert.deepEqual(normalizePhoneToE164('+1 (415) 555-0199', '+91'), {
        valid: true,
        e164: '+14155550199',
      });
      assert.equal(normalizePhoneToE164('12345', '+91').valid, false);
      assert.equal(normalizePhoneToE164('1234567890', '+91').valid, false);
      assert.equal(maskEmail('nikhil@example.com'), 'ni***l@example.com');
      assert.equal(maskPhone('+919876543210'), '+91 ******3210');
    });
  });

  describe('Mode 1: EMAIL_OTP_ENABLED=false & MOBILE_OTP_ENABLED=false', () => {
    it('preserves exact legacy registration immediately without mandatory phone or OTP', async () => {
      setOtpEnv({ emailEnabled: false, mobileEnabled: false });

      const cfgRes = await apiJson('GET', '/api/auth/registration-config');
      assert.equal(cfgRes.status, 200);
      assert.equal(cfgRes.json.emailOtpEnabled, false);
      assert.equal(cfgRes.json.mobileOtpEnabled, false);
      assert.equal(cfgRes.json.providersConfigured, true);

      const regRes = await apiJson('POST', '/api/auth/register', {
        name: 'Legacy Player',
        username: 'legacy_player',
        email: 'legacy@example.com',
        password: 'password123',
      });

      assert.equal(regRes.status, 201);
      assert.ok(regRes.json.token);
      assert.equal(regRes.json.requiresVerification, undefined);
      assert.equal(regRes.json.user.username, 'legacy_player');
      assert.equal(regRes.json.user.accountStatus, 'ACTIVE');
      assert.equal(resendCalls.length, 0);
      assert.equal(twoFactorSends.length, 0);
    });
  });

  describe('Mode 2: EMAIL_OTP_ENABLED=true & MOBILE_OTP_ENABLED=false', () => {
    it('verifies email via Resend, enforces attempt cap + cooldown, and blocks activation until verified', async () => {
      setOtpEnv({
        emailEnabled: true,
        mobileEnabled: false,
        resendKey: 're_test_key',
        cooldownSeconds: '60',
        maxAttempts: '3',
      });

      const regRes = await apiJson('POST', '/api/auth/register', {
        name: 'Email Only User',
        username: 'email_only_user',
        email: 'emailonly@example.com',
        password: 'password123',
      });

      assert.equal(regRes.status, 202);
      assert.equal(regRes.json.requiresVerification, true);
      assert.equal(resendCalls.length, 1);
      assert.equal(twoFactorSends.length, 0);

      // Account must NOT exist yet in User collection
      const prematureUser = await User.findOne({ email: 'emailonly@example.com' }).lean();
      assert.equal(prematureUser, null);

      const verificationToken = regRes.json.verificationToken;

      // Resend during cooldown is blocked with 429
      const earlyResend = await apiJson('POST', '/api/auth/register/resend-email', {
        verificationToken,
      });
      assert.equal(earlyResend.status, 429);

      // Wrong OTP decrements remaining attempts and blocks at maxAttempts (3)
      for (let i = 1; i <= 3; i++) {
        const badRes = await apiJson('POST', '/api/auth/register/verify-email', {
          verificationToken,
          otp: '000000',
        });
        assert.equal(badRes.status, 400);
        assert.equal(badRes.json.attemptsRemaining, 3 - i);
      }

      // 4th attempt hits OTP_MAX_ATTEMPTS 429 even with correct OTP
      const lockedAttempt = await apiJson('POST', '/api/auth/register/verify-email', {
        verificationToken,
        otp: resendCalls[0].otp,
      });
      assert.equal(lockedAttempt.status, 429);
      assert.equal(lockedAttempt.json.code, 'OTP_MAX_ATTEMPTS');

      // Backdate emailLastSentAt so resend succeeds and resets attempts
      await PendingRegistration.updateMany({}, { emailLastSentAt: new Date(Date.now() - 120_000) });
      const resendOk = await apiJson('POST', '/api/auth/register/resend-email', {
        verificationToken,
      });
      assert.equal(resendOk.status, 200);
      assert.equal(resendCalls.length, 2);
      assert.equal(resendOk.json.pending.emailAttemptsRemaining, 3);

      // Verify new OTP -> activates user + returns session token
      const verifyOk = await apiJson('POST', '/api/auth/register/verify-email', {
        verificationToken,
        otp: resendCalls[1].otp,
      });
      assert.equal(verifyOk.status, 201);
      assert.equal(verifyOk.json.verified, true);
      assert.equal(verifyOk.json.completed, true);
      assert.ok(verifyOk.json.token);
      assert.equal(verifyOk.json.user.emailVerified, true);
      assert.equal(verifyOk.json.user.phoneVerified, false);

      const createdUser = await User.findOne({ email: 'emailonly@example.com' }).lean();
      assert.ok(createdUser);
      assert.equal(createdUser.emailVerified, true);
    });
  });

  describe('Mode 3: EMAIL_OTP_ENABLED=false & MOBILE_OTP_ENABLED=true', () => {
    it('requires valid phone, normalizes to +91 E.164, and activates only after 2Factor SMS OTP', async () => {
      setOtpEnv({
        emailEnabled: false,
        mobileEnabled: true,
        twoFactorKey: '2f_test_key',
      });

      const missingPhoneRes = await apiJson('POST', '/api/auth/register', {
        name: 'Mobile Required',
        username: 'mobile_req',
        email: 'mobilereq@example.com',
        password: 'password123',
      });
      assert.equal(missingPhoneRes.status, 400);

      const invalidPhoneRes = await apiJson('POST', '/api/auth/register', {
        name: 'Mobile Invalid',
        username: 'mobile_inv',
        email: 'mobileinv@example.com',
        password: 'password123',
        phone: '12345',
      });
      assert.equal(invalidPhoneRes.status, 400);

      const regRes = await apiJson('POST', '/api/auth/register', {
        name: 'Mobile User',
        username: 'mobile_user_1',
        email: 'mobileuser@example.com',
        password: 'password123',
        phone: '09876543210',
        countryCode: '+91',
      });

      assert.equal(regRes.status, 202);
      assert.equal(regRes.json.requiresVerification, true);
      assert.equal(resendCalls.length, 0);
      assert.equal(twoFactorSends.length, 1);
      assert.equal(twoFactorSends[0].phone, '+919876543210');

      const verifyRes = await apiJson('POST', '/api/auth/register/verify-mobile', {
        verificationToken: regRes.json.verificationToken,
        otp: twoFactorSends[0].otp,
      });
      assert.equal(verifyRes.status, 201);
      assert.equal(verifyRes.json.completed, true);
      assert.equal(verifyRes.json.user.phoneNormalized, '+919876543210');
      assert.equal(verifyRes.json.user.phoneVerified, true);
      assert.equal(verifyRes.json.user.emailVerified, false);
    });
  });

  describe('Mode 4: EMAIL_OTP_ENABLED=true & MOBILE_OTP_ENABLED=true', () => {
    it('requires BOTH email and mobile OTPs (email-first or mobile-first) and supports resume', async () => {
      setOtpEnv({
        emailEnabled: true,
        mobileEnabled: true,
        resendKey: 're_test_key',
        twoFactorKey: '2f_test_key',
      });

      // Order A: Email first -> Mobile second
      const regA = await apiJson('POST', '/api/auth/register', {
        name: 'Dual User A',
        username: 'dual_user_a',
        email: 'duala@example.com',
        password: 'password123',
        phone: '9876500001',
        countryCode: '+91',
      });
      assert.equal(regA.status, 202);
      assert.equal(resendCalls.length, 1);
      assert.equal(twoFactorSends.length, 1);

      const tokenA = regA.json.verificationToken;

      const emailStepA = await apiJson('POST', '/api/auth/register/verify-email', {
        verificationToken: tokenA,
        otp: resendCalls[0].otp,
      });
      assert.equal(emailStepA.status, 200);
      assert.equal(emailStepA.json.verified, true);
      assert.equal(emailStepA.json.completed, false);
      assert.equal(emailStepA.json.token, undefined);
      assert.equal(await User.findOne({ email: 'duala@example.com' }).lean(), null);

      // Resume state after refresh should preserve partial emailVerified=true
      const resumeA = await apiJson('POST', '/api/auth/register/pending-status', {
        verificationToken: tokenA,
      });
      assert.equal(resumeA.status, 200);
      assert.equal(resumeA.json.pending.emailVerified, true);
      assert.equal(resumeA.json.pending.phoneVerified, false);

      const mobileStepA = await apiJson('POST', '/api/auth/register/verify-mobile', {
        verificationToken: tokenA,
        otp: twoFactorSends[0].otp,
      });
      assert.equal(mobileStepA.status, 201);
      assert.equal(mobileStepA.json.completed, true);
      assert.ok(mobileStepA.json.token);
      assert.equal(mobileStepA.json.user.emailVerified, true);
      assert.equal(mobileStepA.json.user.phoneVerified, true);

      // Order B: Mobile first -> Email second (with international phone)
      const regB = await apiJson('POST', '/api/auth/register', {
        name: 'Dual User B',
        username: 'dual_user_b',
        email: 'dualb@example.com',
        password: 'password123',
        phone: '+1 415 555 0144',
      });
      assert.equal(regB.status, 202);
      const tokenB = regB.json.verificationToken;

      const mobileStepB = await apiJson('POST', '/api/auth/register/verify-mobile', {
        verificationToken: tokenB,
        otp: twoFactorSends[1].otp,
      });
      assert.equal(mobileStepB.status, 200);
      assert.equal(mobileStepB.json.completed, false);
      assert.equal(mobileStepB.json.pending.phoneVerified, true);
      assert.equal(mobileStepB.json.pending.emailVerified, false);

      const emailStepB = await apiJson('POST', '/api/auth/register/verify-email', {
        verificationToken: tokenB,
        otp: resendCalls[1].otp,
      });
      assert.equal(emailStepB.status, 201);
      assert.equal(emailStepB.json.completed, true);
      assert.equal(emailStepB.json.user.phoneNormalized, '+14155550144');
    });

    it('fails loudly with 503 when an enabled provider lacks its API key (never silently bypasses)', async () => {
      setOtpEnv({
        emailEnabled: true,
        mobileEnabled: true,
        resendKey: 're_test_key',
        twoFactorKey: undefined,
      });

      const cfgRes = await apiJson('GET', '/api/auth/registration-config');
      assert.equal(cfgRes.status, 200);
      assert.equal(cfgRes.json.providersConfigured, false);
      assert.ok(cfgRes.json.configurationError.includes('TWOFACTOR_API_KEY'));

      const regRes = await apiJson('POST', '/api/auth/register', {
        name: 'No Bypass',
        username: 'no_bypass_user',
        email: 'nobypass@example.com',
        password: 'password123',
        phone: '9876543210',
      });
      assert.equal(regRes.status, 503);
      assert.equal(await User.findOne({ email: 'nobypass@example.com' }).lean(), null);
    });

    it('rejects expired OTP and expired pending registration cleanly', async () => {
      setOtpEnv({
        emailEnabled: true,
        mobileEnabled: false,
        resendKey: 're_test_key',
      });

      const regRes = await apiJson('POST', '/api/auth/register', {
        name: 'Expiry User',
        username: 'expiry_user',
        email: 'expiry@example.com',
        password: 'password123',
      });
      assert.equal(regRes.status, 202);
      const token = regRes.json.verificationToken;

      // Expire email OTP only
      await PendingRegistration.updateMany({}, { emailOtpExpiresAt: new Date(Date.now() - 10_000) });
      const expiredOtpRes = await apiJson('POST', '/api/auth/register/verify-email', {
        verificationToken: token,
        otp: resendCalls[0].otp,
      });
      assert.equal(expiredOtpRes.status, 400);
      assert.equal(expiredOtpRes.json.code, 'OTP_EXPIRED');

      // Expire whole pending registration
      await PendingRegistration.updateMany({}, { expiresAt: new Date(Date.now() - 10_000) });
      const expiredPendingRes = await apiJson('POST', '/api/auth/register/pending-status', {
        verificationToken: token,
      });
      assert.equal(expiredPendingRes.status, 410);
      assert.equal(expiredPendingRes.json.code, 'PENDING_EXPIRED');
    });

    it('handles provider downtime gracefully without leaving broken partial accounts', async () => {
      setOtpEnv({
        emailEnabled: true,
        mobileEnabled: true,
        resendKey: 're_test_key',
        twoFactorKey: '2f_test_key',
      });
      twoFactorSendShouldFail = true;

      const res = await apiJson('POST', '/api/auth/register', {
        name: 'Outage User',
        username: 'outage_user',
        email: 'outage@example.com',
        password: 'password123',
        phone: '9876543211',
      });
      assert.equal(res.status, 503);
      assert.equal(await PendingRegistration.countDocuments(), 0);
      assert.equal(await User.findOne({ email: 'outage@example.com' }).lean(), null);

      // Verify duplicate active email & phone conflict enforcement
      twoFactorSendShouldFail = false;
      const regDup = await apiJson('POST', '/api/auth/register', {
        name: 'First User',
        username: 'first_user_dup',
        email: 'firstdup@example.com',
        password: 'password123',
        phone: '9876543299',
      });
      assert.equal(regDup.status, 202);

      // Different user attempting to claim same email/phone while pending is active -> 409
      const dupPendingEmail = await apiJson('POST', '/api/auth/register', {
        name: 'Second User',
        username: 'second_user_dup',
        email: 'firstdup@example.com',
        password: 'password123',
        phone: '9876543288',
      });
      assert.equal(dupPendingEmail.status, 409);

      // 2Factor expired OTP response returns 400 OTP_EXPIRED without crashing
      twoFactorVerifyMode = 'expired';
      const expired2Factor = await apiJson('POST', '/api/auth/register/verify-mobile', {
        verificationToken: regDup.json.verificationToken,
        otp: '123456',
      });
      assert.equal(expired2Factor.status, 400);
      assert.equal(expired2Factor.json.code, 'OTP_EXPIRED');

      // 2Factor network failure returns 503 without losing pending session
      twoFactorVerifyMode = 'network_error';
      const netErr2Factor = await apiJson('POST', '/api/auth/register/verify-mobile', {
        verificationToken: regDup.json.verificationToken,
        otp: '123456',
      });
      assert.equal(netErr2Factor.status, 503);
    });
  });

  describe('Multi-Identifier Login & Legacy Compatibility', () => {
    it('logs in via case-insensitive username, @username, email, E.164 phone, local 10-digit phone, and legacy users', async () => {
      setOtpEnv({ emailEnabled: false, mobileEnabled: false });

      const pwHash = await bcrypt.hash('SecretPass123', 10);
      await User.create({
        name: 'Multi Login User',
        username: 'multi_login_99',
        usernameNormalized: 'multi_login_99',
        email: 'multilogin@example.com',
        passwordHash: pwHash,
        role: 'SPECTATOR',
        phone: '+919876511111',
        phoneNormalized: '+919876511111',
        emailVerified: true,
        phoneVerified: true,
        accountStatus: 'ACTIVE',
      });

      // Legacy user created without emailVerified/phoneVerified/accountStatus/phoneNormalized
      await User.create({
        name: 'Old Legacy Account',
        username: 'old_legacy',
        usernameNormalized: 'old_legacy',
        email: 'oldlegacy@example.com',
        passwordHash: pwHash,
        role: 'SPECTATOR',
        phone: '9876522222',
      });

      // Pending user must be blocked from login
      await User.create({
        name: 'Unverified User',
        username: 'unverified_u',
        usernameNormalized: 'unverified_u',
        email: 'unverified@example.com',
        passwordHash: pwHash,
        role: 'SPECTATOR',
        accountStatus: 'PENDING_VERIFICATION',
      });

      for (const identifier of [
        'MULTI_LOGIN_99',
        '@multi_login_99',
        'MultiLogin@example.com',
        '+919876511111',
        '9876511111',
      ]) {
        const res = await apiJson('POST', '/api/auth/login', {
          identifier,
          password: 'SecretPass123',
        });
        assert.equal(res.status, 200, `Login should succeed for identifier: ${identifier}`);
        assert.ok(res.json.token);
        assert.equal(res.json.user.username, 'multi_login_99');
      }

      // Legacy user login via username & local phone
      const legacyByPhone = await apiJson('POST', '/api/auth/login', {
        identifier: '9876522222',
        password: 'SecretPass123',
      });
      assert.equal(legacyByPhone.status, 200);
      assert.equal(legacyByPhone.json.user.email, 'oldlegacy@example.com');

      // Wrong password returns generic message
      const wrongPass = await apiJson('POST', '/api/auth/login', {
        identifier: '+919876511111',
        password: 'WrongPassword',
      });
      assert.equal(wrongPass.status, 401);
      assert.equal(wrongPass.json.message, 'Invalid login credentials.');

      // Unverified account cannot login
      const pendingLogin = await apiJson('POST', '/api/auth/login', {
        identifier: 'unverified_u',
        password: 'SecretPass123',
      });
      assert.equal(pendingLogin.status, 403);
    });
  });
});

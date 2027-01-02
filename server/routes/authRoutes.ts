import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { Router } from 'express';
import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { getActiveDbEngine } from '../db/engineState.ts';
import { ADMIN_PORTAL_ROLES, ALL_GRANULAR_PERMISSIONS, User } from '../models/User.ts';
import { UserSession } from '../models/UserSession.ts';
import { RoleAssignment } from '../models/RoleAssignment.ts';
import { SecurityPolicy } from '../models/SecurityPolicy.ts';
import {
  authenticate,
  getJwtSecret,
  getEffectiveGranularPermissions,
  invalidateAuthSessionCache,
  invalidateAuthUserCache,
  optionalAuthenticate,
  requireAdminPortal,
  requireRole,
  signAuthToken,
} from '../middleware/auth.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { sanitizeImageUrl, sanitizeText } from '../utils/sanitize.ts';
import {
  DEFAULT_SPLASH_DURATION_MS,
  invalidateSplashConfigCache,
  sanitizeSplashDurationMs,
  sanitizeSplashImageUrl,
} from '../utils/splashConfig.ts';
import { recordActivity } from '../utils/audit.ts';
import {
  generateUniqueUsernameForUser,
  generateUsernameSuggestions,
  normalizeUsername,
  validateUsernameFormat,
} from '../utils/username.ts';
import { cleanupReplacedMediaUrl } from '../services/communityMediaStorage.ts';
import { emitCommunityEvent } from '../socket/index.ts';
import {
  buildOtpAuthUri,
  generateTotpQrDataUrl,
  generateTotpSecret,
  verifyTotpCode,
} from '../services/totpService.ts';
import {
  getOtpConfig,
  getPublicOtpCapabilities,
  validateEnabledOtpProviders,
  type OtpRuntimeConfig,
} from '../config/otpConfig.ts';
import { PendingRegistration } from '../models/PendingRegistration.ts';
import {
  looksLikePhoneIdentifier,
  maskEmail,
  maskPhone,
  normalizePhoneToE164,
} from '../utils/phone.ts';
import {
  OtpProviderError,
  generateNumericOtp,
  hashOtpCode,
  sendEmailOtpViaResend,
  sendMobileOtpViaTwoFactor,
  verifyMobileOtpViaTwoFactor,
  verifyOtpHashConstantTime,
} from '../services/otpProviderService.ts';

const router = Router();

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

const otpRateLimitBuckets = new Map<string, number[]>();

export function resetOtpRateLimitsForTests(): void {
  otpRateLimitBuckets.clear();
}

function checkOtpRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const existing = (otpRateLimitBuckets.get(bucketKey) || []).filter((ts) => ts > windowStart);
  if (existing.length >= maxRequests) {
    const oldest = existing[0] || now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    otpRateLimitBuckets.set(bucketKey, existing);
    return { allowed: false, retryAfterSeconds };
  }
  existing.push(now);
  otpRateLimitBuckets.set(bucketKey, existing);
  if (otpRateLimitBuckets.size > 2000) {
    for (const [k, stamps] of otpRateLimitBuckets.entries()) {
      const fresh = stamps.filter((ts) => ts > windowStart);
      if (fresh.length === 0) otpRateLimitBuckets.delete(k);
    }
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

function getClientIpKey(req: Request): string {
  return sanitizeText(req.ip || req.socket?.remoteAddress || 'unknown', 80) || 'unknown';
}

function computeRemainingCooldownSeconds(lastSentAt: Date | string | null | undefined, cooldownSec: number): number {
  if (!lastSentAt) return 0;
  const sentMs = new Date(lastSentAt).getTime();
  if (!Number.isFinite(sentMs)) return 0;
  const elapsedMs = Date.now() - sentMs;
  const remainingMs = cooldownSec * 1000 - elapsedMs;
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

function serializePendingState(pending: any, config: OtpRuntimeConfig) {
  const emailMax = config.otpMaxAttempts;
  const mobileMax = config.otpMaxAttempts;
  return {
    name: pending.name,
    username: pending.username,
    maskedEmail: maskEmail(pending.email),
    maskedPhone: pending.phoneNormalized ? maskPhone(pending.phoneNormalized) : pending.phone ? maskPhone(pending.phone) : '',
    requireEmailOtp: Boolean(pending.requireEmailOtp),
    requireMobileOtp: Boolean(pending.requireMobileOtp),
    emailVerified: Boolean(pending.emailVerified),
    phoneVerified: Boolean(pending.phoneVerified),
    emailCooldownSeconds: computeRemainingCooldownSeconds(
      pending.emailLastSentAt,
      config.otpResendCooldownSeconds
    ),
    mobileCooldownSeconds: computeRemainingCooldownSeconds(
      pending.mobileLastSentAt,
      config.otpResendCooldownSeconds
    ),
    emailAttemptsRemaining: Math.max(0, emailMax - Number(pending.emailOtpAttempts || 0)),
    mobileAttemptsRemaining: Math.max(0, mobileMax - Number(pending.mobileOtpAttempts || 0)),
    otpExpiryMinutes: config.otpExpiryMinutes,
    otpResendCooldownSeconds: config.otpResendCooldownSeconds,
    otpMaxAttempts: config.otpMaxAttempts,
    emailOtpExpiresAt: pending.emailOtpExpiresAt || null,
    mobileOtpExpiresAt: pending.mobileOtpExpiresAt || null,
    expiresAt: pending.expiresAt,
  };
}

async function pruneExpiredPendingRegistrations(): Promise<void> {
  await PendingRegistration.deleteMany({ expiresAt: { $lte: new Date() } }).catch(() => {});
}

async function findExistingUserByPhone(e164Phone: string) {
  if (!e164Phone) return null;
  const indiaTenDigit = e164Phone.startsWith('+91') ? e164Phone.slice(3) : '';
  const clauses: Record<string, any>[] = [
    { phoneNormalized: e164Phone },
    { phone: e164Phone },
  ];
  if (indiaTenDigit) {
    clauses.push({ phone: indiaTenDigit });
  }
  return User.findOne({ $or: clauses }).select('_id').lean();
}

async function activatePendingRegistration(pending: any, req: Request) {
  const existingEmail = await User.findOne({ email: pending.email }).select('_id').lean();
  if (existingEmail) {
    await PendingRegistration.deleteOne({ _id: pending._id }).catch(() => {});
    const err: any = new Error('An account with this email already exists.');
    err.statusCode = 409;
    throw err;
  }

  const existingUsername = await User.findOne({
    $or: [
      { username: pending.usernameNormalized },
      { usernameNormalized: pending.usernameNormalized },
    ],
  })
    .select('_id')
    .lean();
  if (existingUsername) {
    await PendingRegistration.deleteOne({ _id: pending._id }).catch(() => {});
    const err: any = new Error('This username is already taken. Please choose another.');
    err.statusCode = 409;
    throw err;
  }

  if (pending.phoneNormalized) {
    const existingPhone = await findExistingUserByPhone(pending.phoneNormalized);
    if (existingPhone) {
      await PendingRegistration.deleteOne({ _id: pending._id }).catch(() => {});
      const err: any = new Error('An account with this mobile number already exists.');
      err.statusCode = 409;
      throw err;
    }
  }

  const user = await User.create({
    name: pending.name,
    username: pending.username,
    usernameNormalized: pending.usernameNormalized,
    email: pending.email,
    passwordHash: pending.passwordHash,
    role: 'SPECTATOR',
    permissions: {
      manageStreams: false,
      manageScores: false,
      manageTournaments: false,
      manageTeams: false,
      managePlayers: false,
      moderateChat: false,
      manageSponsors: false,
      manageVenues: false,
      declareResults: false,
    },
    granularPermissions: ['teams:register'],
    phone: pending.phoneNormalized || pending.phone || '',
    ...(pending.phoneNormalized ? { phoneNormalized: pending.phoneNormalized } : {}),
    emailVerified: Boolean(pending.emailVerified),
    phoneVerified: Boolean(pending.phoneVerified),
    accountStatus: 'ACTIVE',
    verificationCompletedAt: new Date(),
    favoriteSport: pending.favoriteSport || '',
    city: pending.city || '',
    lastLoginAt: new Date(),
  });

  await PendingRegistration.deleteOne({ _id: pending._id }).catch(() => {});
  const session = await createSessionForUser(user, 'customer', req);
  return { user, session };
}

const REFRESH_GRACE_MS = 30 * 1000;
const graceResponseCache = new Map<
  string,
  { token: string; refreshToken: string; sessionId: string; user: any; expiresAtMs: number }
>();

function pruneGraceCache() {
  const now = Date.now();
  for (const [key, entry] of graceResponseCache.entries()) {
    if (entry.expiresAtMs <= now) {
      graceResponseCache.delete(key);
    }
  }
}

async function getOrCreateSecurityPolicy() {
  let policy = await SecurityPolicy.findOne({ key: 'default' });
  if (!policy) {
    policy = await SecurityPolicy.create({
      key: 'default',
      enforceAdmin2FA: false,
      maxFailedLoginAttempts: 5,
      lockoutMinutes: 15,
      providerSwitchGraceSeconds: 15,
      requirePlayerAdminApproval: false,
      academyAffiliationMode: 'MULTIPLE',
    });
  }
  return policy;
}

async function createSessionForUser(
  user: any,
  portal: 'admin' | 'customer',
  req: Request
): Promise<{ token: string; refreshToken: string; sessionId: string }> {
  const rawRefresh = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + (portal === 'admin' ? 7 : 30) * 24 * 60 * 60 * 1000);
  const session = await UserSession.create({
    userId: user._id,
    portal,
    refreshTokenHash: hashToken(rawRefresh),
    userAgent: sanitizeText(req.headers['user-agent'] || '', 280),
    ipAddress: sanitizeText(req.ip || req.socket.remoteAddress || '', 80),
    isRevoked: false,
    lastActiveAt: new Date(),
    expiresAt,
  });
  const sessionId = session._id.toString();
  const token = signAuthToken(user, portal, sessionId);
  return { token, refreshToken: rawRefresh, sessionId };
}

export function serializeUser(user: any) {
  const effectivePerms = Array.from(getEffectiveGranularPermissions(user));
  return {
    id: user._id.toString(),
    name: user.name,
    username: user.username || '',
    email: user.email,
    role: user.role,
    permissions: {
      manageStreams: Boolean(user.permissions?.manageStreams),
      manageScores: Boolean(user.permissions?.manageScores),
      manageTournaments: Boolean(user.permissions?.manageTournaments),
      manageTeams: Boolean(user.permissions?.manageTeams),
      managePlayers: Boolean(user.permissions?.managePlayers),
      moderateChat: Boolean(user.permissions?.moderateChat),
      manageSponsors: Boolean(user.permissions?.manageSponsors),
      manageVenues: Boolean(user.permissions?.manageVenues),
      declareResults: user.permissions?.declareResults !== false,
    },
    granularPermissions: effectivePerms,
    totpEnabled: Boolean(user.totpEnabled),
    assignedStreamIds: (user.assignedStreamIds || []).map((id: any) => id.toString()),
    assignedTournamentIds: (user.assignedTournamentIds || []).map((id: any) => id.toString()),
    followedTeamIds: (user.followedTeamIds || []).map((id: any) => id.toString()),
    followedPlayerIds: (user.followedPlayerIds || []).map((id: any) => id.toString()),
    followedTournamentIds: (user.followedTournamentIds || []).map((id: any) => id.toString()),
    notificationPreferences: {
      matchStart: user.notificationPreferences?.matchStart !== false,
      matchLive: user.notificationPreferences?.matchLive !== false,
      matchDelayed: user.notificationPreferences?.matchDelayed !== false,
      matchResumed: user.notificationPreferences?.matchResumed !== false,
      followedTeams: user.notificationPreferences?.followedTeams !== false,
      favoritePlayers: user.notificationPreferences?.favoritePlayers !== false,
      scoreUpdates: Boolean(user.notificationPreferences?.scoreUpdates),
      matchResults: user.notificationPreferences?.matchResults !== false,
      tournamentUpdates: user.notificationPreferences?.tournamentUpdates !== false,
      browserPushEnabled: Boolean(user.notificationPreferences?.browserPushEnabled),
      socialFollows: user.notificationPreferences?.socialFollows !== false,
      socialLikes: user.notificationPreferences?.socialLikes !== false,
      socialComments: user.notificationPreferences?.socialComments !== false,
      socialMentions: user.notificationPreferences?.socialMentions !== false,
      followedUserPosts: user.notificationPreferences?.followedUserPosts !== false,
      teamInvites: user.notificationPreferences?.teamInvites !== false,
      directMessages: user.notificationPreferences?.directMessages !== false,
    },
    avatarUrl: user.avatarUrl || '',
    coverPhotoUrl: user.coverPhotoUrl || '',
    bio: user.bio || '',
    city: user.city || '',
    isPrivateProfile: Boolean(user.isPrivateProfile),
    chatPrivacy: (user.chatPrivacy || 'everyone') as 'everyone' | 'followers' | 'mutuals',
    blockedUserIds: (user.blockedUserIds || []).map((id: any) => id.toString()),
    mutedUserIds: (user.mutedUserIds || []).map((id: any) => id.toString()),
    followersCount: Number(user.followersCount || 0),
    followingCount: Number(user.followingCount || 0),
    suspendedUntil: user.suspendedUntil || null,
    suspensionReason: user.suspensionReason || '',
    chatMutedUntil: user.chatMutedUntil || null,
    chatMutedReason: user.chatMutedReason || '',
    isActive: user.isActive,
    phone: user.phone || '',
    phoneNormalized: user.phoneNormalized || '',
    emailVerified: Boolean(user.emailVerified),
    phoneVerified: Boolean(user.phoneVerified),
    accountStatus: (user.accountStatus || 'ACTIVE') as 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED',
    favoriteSport: user.favoriteSport || '',
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

// Public non-secret registration & OTP capability flags
router.get('/registration-config', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(getPublicOtpCapabilities(getOtpConfig()));
});

// Live Username Availability Check (case-insensitive + real-time suggestions)
router.get('/username-availability', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const raw = typeof req.query.username === 'string' ? req.query.username : '';
    const meId = req.user?._id ? String(req.user._id) : undefined;
    const check = validateUsernameFormat(raw);
    if (!check.valid) {
      const suggestions =
        raw.trim().length >= 2
          ? await generateUsernameSuggestions(raw, meId, 4).catch(() => [])
          : [];
      res.json({
        available: false,
        valid: false,
        isCurrent: false,
        normalized: check.normalized,
        message: check.reason || 'Invalid username format.',
        suggestions,
      });
      return;
    }

    const currentNormalized = String(
      req.user?.usernameNormalized || req.user?.username || ''
    ).toLowerCase();
    if (meId && currentNormalized && currentNormalized === check.normalized) {
      res.json({
        available: true,
        valid: true,
        isCurrent: true,
        normalized: check.normalized,
        message: `Current username (@${check.normalized}).`,
        suggestions: [],
      });
      return;
    }

    const existing = await User.findOne({
      ...(meId ? { _id: { $ne: meId } } : {}),
      $or: [{ username: check.normalized }, { usernameNormalized: check.normalized }],
    })
      .select('_id')
      .lean();

    const pendingTaken = !existing
      ? await PendingRegistration.findOne({
          usernameNormalized: check.normalized,
          expiresAt: { $gt: new Date() },
        })
          .select('_id')
          .lean()
      : null;

    if (existing || pendingTaken) {
      const suggestions = await generateUsernameSuggestions(check.normalized, meId, 4).catch(
        () => []
      );
      res.json({
        available: false,
        valid: true,
        isCurrent: false,
        normalized: check.normalized,
        message: existing
          ? 'Username is already taken.'
          : 'Username is reserved by a pending verification.',
        suggestions,
      });
      return;
    }

    res.json({
      available: true,
      valid: true,
      isCurrent: false,
      normalized: check.normalized,
      message: `@${check.normalized} is available.`,
      suggestions: [],
    });
  } catch (err) {
    console.error('[Auth] Username availability check error:', err);
    res.status(500).json({ message: 'Unable to check username availability.' });
  }
});

// Customer Registration (Feature-flagged Resend Email & 2Factor Mobile OTP verification)
router.post('/register', async (req: Request, res: Response) => {
  try {
    const config = getOtpConfig();
    const rawName = typeof req.body.name === 'string' ? req.body.name : '';
    const rawUsername = typeof req.body.username === 'string' ? req.body.username : '';
    const rawEmail = typeof req.body.email === 'string' ? req.body.email : '';
    const rawPassword = typeof req.body.password === 'string' ? req.body.password : '';
    const rawPhone = typeof req.body.phone === 'string' ? req.body.phone : '';
    const rawCountryCode =
      typeof req.body.countryCode === 'string' ? req.body.countryCode : config.defaultCountryCode;
    const rawFavoriteSport = typeof req.body.favoriteSport === 'string' ? req.body.favoriteSport : '';
    const rawCity = typeof req.body.city === 'string' ? req.body.city : '';

    const name = sanitizeText(rawName, 120);
    const usernameCheck = validateUsernameFormat(rawUsername);
    const email = sanitizeText(rawEmail, 160).toLowerCase();
    const password = rawPassword;
    const rawSanitizedPhone = sanitizeText(rawPhone, 30);
    const favoriteSport = sanitizeText(rawFavoriteSport, 40);
    const city = sanitizeText(rawCity, 100);
    const role = 'SPECTATOR';

    if (!name || !email || password.length < 6) {
      res.status(400).json({
        message: 'Name, valid email, and password (minimum 6 characters) are required.',
      });
      return;
    }

    if (!usernameCheck.valid) {
      res.status(400).json({
        message: usernameCheck.reason || 'Please enter a valid unique username.',
      });
      return;
    }

    const emailRegex = config.emailOtpEnabled
      ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
      : /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ message: 'Please enter a valid email address.' });
      return;
    }

    // Validate & normalize phone when MOBILE_OTP_ENABLED=true (or opportunistically if valid when disabled)
    let normalizedPhone = '';
    if (config.mobileOtpEnabled) {
      const phoneCheck = normalizePhoneToE164(rawSanitizedPhone, rawCountryCode);
      if (!phoneCheck.valid) {
        res.status(400).json({
          message: phoneCheck.reason || 'Please enter a valid mobile number.',
        });
        return;
      }
      normalizedPhone = phoneCheck.e164;
    } else if (rawSanitizedPhone) {
      const optionalPhoneCheck = normalizePhoneToE164(rawSanitizedPhone, rawCountryCode);
      if (optionalPhoneCheck.valid) {
        normalizedPhone = optionalPhoneCheck.e164;
      }
    }

    // Ensure enabled OTP providers are configured before touching or bypassing verification
    const providerValidation = validateEnabledOtpProviders(config);
    if (!providerValidation.ok) {
      res.status(providerValidation.statusCode || 503).json({
        message: providerValidation.message,
        code: providerValidation.code,
      });
      return;
    }

    // Check existing registered users
    const existingEmail = await User.findOne({ email }).select('_id').lean();
    if (existingEmail) {
      res.status(409).json({ message: 'An account with this email already exists.' });
      return;
    }

    const existingUsername = await User.findOne({
      $or: [
        { username: usernameCheck.normalized },
        { usernameNormalized: usernameCheck.normalized },
      ],
    })
      .select('_id')
      .lean();
    if (existingUsername) {
      res.status(409).json({ message: 'This username is already taken. Please choose another.' });
      return;
    }

    if (config.mobileOtpEnabled && normalizedPhone) {
      const existingPhone = await findExistingUserByPhone(normalizedPhone);
      if (existingPhone) {
        res.status(409).json({ message: 'An account with this mobile number already exists.' });
        return;
      }
    }

    // Mode 1: Both flags disabled -> preserve exact legacy workflow unchanged
    if (!config.emailOtpEnabled && !config.mobileOtpEnabled) {
      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({
        name,
        username: usernameCheck.normalized,
        usernameNormalized: usernameCheck.normalized,
        email,
        passwordHash,
        role,
        permissions: {
          manageStreams: false,
          manageScores: false,
          manageTournaments: false,
          manageTeams: false,
          managePlayers: false,
          moderateChat: false,
          manageSponsors: false,
          manageVenues: false,
          declareResults: false,
        },
        granularPermissions: ['teams:register'],
        phone: rawSanitizedPhone,
        ...(normalizedPhone ? { phoneNormalized: normalizedPhone } : {}),
        emailVerified: false,
        phoneVerified: false,
        accountStatus: 'ACTIVE',
        favoriteSport,
        city,
        lastLoginAt: new Date(),
      });

      const session = await createSessionForUser(user, 'customer', req);
      res.status(201).json({
        token: session.token,
        refreshToken: session.refreshToken,
        sessionId: session.sessionId,
        user: serializeUser(user),
      });
      return;
    }

    // Mode 2/3/4: At least one OTP channel enabled -> PendingRegistration workflow
    const ipLimit = checkOtpRateLimit(`reg:ip:${getClientIpKey(req)}`, 25, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      res.status(429).json({
        message: `Too many registration attempts. Please try again in ${ipLimit.retryAfterSeconds}s.`,
        retryAfterSeconds: ipLimit.retryAfterSeconds,
      });
      return;
    }

    await pruneExpiredPendingRegistrations();

    const conflictClauses: Record<string, any>[] = [
      { email },
      { usernameNormalized: usernameCheck.normalized },
    ];
    if (config.mobileOtpEnabled && normalizedPhone) {
      conflictClauses.push({ phoneNormalized: normalizedPhone });
    }

    const activePendingList = await PendingRegistration.find({
      $or: conflictClauses,
      expiresAt: { $gt: new Date() },
    });

    for (const existingPending of activePendingList) {
      const sameAttempt =
        existingPending.email === email &&
        existingPending.usernameNormalized === usernameCheck.normalized &&
        (!config.mobileOtpEnabled || existingPending.phoneNormalized === normalizedPhone);

      if (!sameAttempt) {
        if (existingPending.email === email) {
          res.status(409).json({
            message: 'A verification is already in progress for this email address.',
          });
          return;
        }
        if (existingPending.usernameNormalized === usernameCheck.normalized) {
          res.status(409).json({
            message: 'This username is currently reserved by an active verification. Please choose another.',
          });
          return;
        }
        res.status(409).json({
          message: 'A verification is already in progress for this mobile number.',
        });
        return;
      }

      const emailWait = config.emailOtpEnabled
        ? computeRemainingCooldownSeconds(
            existingPending.emailLastSentAt,
            config.otpResendCooldownSeconds
          )
        : 0;
      const mobileWait = config.mobileOtpEnabled
        ? computeRemainingCooldownSeconds(
            existingPending.mobileLastSentAt,
            config.otpResendCooldownSeconds
          )
        : 0;
      const waitSec = Math.max(emailWait, mobileWait);
      if (waitSec > 0) {
        res.status(429).json({
          message: `Verification code was recently sent. Please wait ${waitSec} seconds before starting again.`,
          retryAfterSeconds: waitSec,
        });
        return;
      }
      await PendingRegistration.deleteOne({ _id: existingPending._id });
    }

    const pendingObjectId = new mongoose.Types.ObjectId();
    const pendingIdStr = pendingObjectId.toString();
    const rawVerificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenHash = hashToken(rawVerificationToken);
    const passwordHash = await bcrypt.hash(password, 10);
    const now = new Date();
    const otpExpiryMs = config.otpExpiryMinutes * 60 * 1000;
    const pendingExpiryMs = Math.max(otpExpiryMs * 3, 20 * 60 * 1000);

    let emailOtpHash = '';
    let emailOtpExpiresAt: Date | null = null;
    let emailLastSentAt: Date | null = null;

    let mobileVerificationSessionId = '';
    let mobileOtpExpiresAt: Date | null = null;
    let mobileLastSentAt: Date | null = null;

    if (config.emailOtpEnabled) {
      const emailOtp = generateNumericOtp(6);
      emailOtpHash = hashOtpCode(pendingIdStr, emailOtp, getJwtSecret());
      emailOtpExpiresAt = new Date(now.getTime() + otpExpiryMs);
      emailLastSentAt = now;
      await sendEmailOtpViaResend({
        config,
        toEmail: email,
        recipientName: name,
        otp: emailOtp,
      });
    }

    if (config.mobileOtpEnabled) {
      const twoFactorRes = await sendMobileOtpViaTwoFactor({
        config,
        e164Phone: normalizedPhone,
      });
      mobileVerificationSessionId = twoFactorRes.sessionId;
      mobileOtpExpiresAt = new Date(now.getTime() + otpExpiryMs);
      mobileLastSentAt = now;
    }

    const pending = await PendingRegistration.create({
      _id: pendingObjectId,
      verificationTokenHash,
      name,
      username: usernameCheck.normalized,
      usernameNormalized: usernameCheck.normalized,
      email,
      phone: normalizedPhone || rawSanitizedPhone,
      ...(normalizedPhone ? { phoneNormalized: normalizedPhone } : {}),
      passwordHash,
      favoriteSport,
      city,
      requireEmailOtp: config.emailOtpEnabled,
      requireMobileOtp: config.mobileOtpEnabled,
      emailVerified: false,
      phoneVerified: false,
      emailOtpHash,
      emailOtpExpiresAt,
      emailOtpAttempts: 0,
      emailLastSentAt,
      mobileVerificationSessionId,
      mobileOtpExpiresAt,
      mobileOtpAttempts: 0,
      mobileLastSentAt,
      expiresAt: new Date(now.getTime() + pendingExpiryMs),
    });

    res.status(202).json({
      requiresVerification: true,
      verificationToken: rawVerificationToken,
      pending: serializePendingState(pending, config),
      message:
        config.emailOtpEnabled && config.mobileOtpEnabled
          ? 'Verification codes sent to your email and mobile number.'
          : config.emailOtpEnabled
            ? 'Verification code sent to your email address.'
            : 'Verification code sent to your mobile number.',
    });
  } catch (err: any) {
    if (err instanceof OtpProviderError) {
      res.status(err.statusCode).json({ message: err.message, code: err.code });
      return;
    }
    if (err?.code === 11000) {
      const key = Object.keys(err?.keyPattern || {})[0] || '';
      res.status(409).json({
        message: key.includes('username')
          ? 'This username is already taken.'
          : key.includes('phone')
            ? 'An account with this mobile number already exists.'
            : 'An account with this email or username already exists.',
      });
      return;
    }
    console.error('[Auth] Register error:', err);
    res.status(500).json({ message: 'Failed to create account.' });
  }
});

// Resume / inspect an active pending registration verification state
router.post('/register/pending-status', async (req: Request, res: Response) => {
  try {
    const config = getOtpConfig();
    const rawToken = typeof req.body.verificationToken === 'string' ? req.body.verificationToken.trim() : '';
    if (!rawToken || rawToken.length < 32) {
      res.status(400).json({ message: 'Verification session token is required.', code: 'TOKEN_REQUIRED' });
      return;
    }
    const pending = await PendingRegistration.findOne({
      verificationTokenHash: hashToken(rawToken),
    });
    if (!pending) {
      res.status(404).json({
        message: 'Verification session was not found or has already completed.',
        code: 'PENDING_NOT_FOUND',
      });
      return;
    }
    if (new Date(pending.expiresAt).getTime() <= Date.now()) {
      await PendingRegistration.deleteOne({ _id: pending._id }).catch(() => {});
      res.status(410).json({
        message: 'Your registration verification session has expired. Please register again.',
        code: 'PENDING_EXPIRED',
      });
      return;
    }
    res.json({
      pending: serializePendingState(pending, config),
    });
  } catch (err) {
    console.error('[Auth] Pending status error:', err);
    res.status(500).json({ message: 'Unable to check verification status.' });
  }
});

// Cancel an active pending registration so the user can edit registration details
router.post('/register/cancel', async (req: Request, res: Response) => {
  try {
    const rawToken = typeof req.body.verificationToken === 'string' ? req.body.verificationToken.trim() : '';
    if (rawToken && rawToken.length >= 32) {
      await PendingRegistration.deleteOne({
        verificationTokenHash: hashToken(rawToken),
      }).catch(() => {});
    }
    res.json({ ok: true });
  } catch {
    res.json({ ok: true });
  }
});

// Verify Email OTP for PendingRegistration
router.post('/register/verify-email', async (req: Request, res: Response) => {
  try {
    const config = getOtpConfig();
    const rawToken = typeof req.body.verificationToken === 'string' ? req.body.verificationToken.trim() : '';
    const otp = typeof req.body.otp === 'string' ? req.body.otp.trim() : '';

    if (!rawToken || rawToken.length < 32) {
      res.status(400).json({ message: 'Verification session token is required.' });
      return;
    }

    const rateCheck = checkOtpRateLimit(`verify-email:${getClientIpKey(req)}`, 30, 15 * 60 * 1000);
    if (!rateCheck.allowed) {
      res.status(429).json({
        message: `Too many verification requests. Try again in ${rateCheck.retryAfterSeconds}s.`,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
      return;
    }

    const pending: any = await PendingRegistration.findOne({
      verificationTokenHash: hashToken(rawToken),
    }).select('+passwordHash +emailOtpHash +mobileVerificationSessionId');

    if (!pending) {
      res.status(404).json({
        message: 'Verification session not found. Please register again.',
        code: 'PENDING_NOT_FOUND',
      });
      return;
    }

    if (new Date(pending.expiresAt).getTime() <= Date.now()) {
      await PendingRegistration.deleteOne({ _id: pending._id }).catch(() => {});
      res.status(410).json({
        message: 'Your registration verification session has expired. Please register again.',
        code: 'PENDING_EXPIRED',
      });
      return;
    }

    if (!pending.requireEmailOtp) {
      res.status(400).json({ message: 'Email verification is not required for this registration.' });
      return;
    }

    if (pending.emailVerified) {
      const allVerified =
        Boolean(pending.emailVerified) &&
        (!pending.requireMobileOtp || Boolean(pending.phoneVerified));
      if (allVerified) {
        const { user, session } = await activatePendingRegistration(pending, req);
        res.status(201).json({
          verified: true,
          completed: true,
          token: session.token,
          refreshToken: session.refreshToken,
          sessionId: session.sessionId,
          user: serializeUser(user),
          pending: serializePendingState(pending, config),
        });
        return;
      }
      res.json({
        verified: true,
        completed: false,
        pending: serializePendingState(pending, config),
        message: 'Email is already verified. Complete mobile verification to activate your account.',
      });
      return;
    }

    if (Number(pending.emailOtpAttempts || 0) >= config.otpMaxAttempts) {
      res.status(429).json({
        message: 'Maximum email verification attempts reached. Please request a new code.',
        code: 'OTP_MAX_ATTEMPTS',
        pending: serializePendingState(pending, config),
      });
      return;
    }

    if (
      !pending.emailOtpExpiresAt ||
      new Date(pending.emailOtpExpiresAt).getTime() <= Date.now()
    ) {
      res.status(400).json({
        message: 'Email verification code has expired. Please request a new code.',
        code: 'OTP_EXPIRED',
        pending: serializePendingState(pending, config),
      });
      return;
    }

    if (!/^\d{4,8}$/.test(otp)) {
      res.status(400).json({ message: 'Please enter the 6-digit email verification code.' });
      return;
    }

    const candidateHash = hashOtpCode(pending._id.toString(), otp, getJwtSecret());
    const matched = verifyOtpHashConstantTime(pending.emailOtpHash || '', candidateHash);

    if (!matched) {
      pending.emailOtpAttempts = Number(pending.emailOtpAttempts || 0) + 1;
      await pending.save();
      const remaining = Math.max(0, config.otpMaxAttempts - pending.emailOtpAttempts);
      res.status(400).json({
        message:
          remaining > 0
            ? `Invalid email verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
            : 'Invalid email verification code. Maximum attempts reached — please request a new code.',
        code: remaining > 0 ? 'OTP_INVALID' : 'OTP_MAX_ATTEMPTS',
        attemptsRemaining: remaining,
        pending: serializePendingState(pending, config),
      });
      return;
    }

    pending.emailVerified = true;
    pending.emailOtpHash = '';
    pending.emailOtpAttempts = 0;
    await pending.save();

    const allDone =
      Boolean(pending.emailVerified) &&
      (!pending.requireMobileOtp || Boolean(pending.phoneVerified));

    if (!allDone) {
      res.json({
        verified: true,
        completed: false,
        pending: serializePendingState(pending, config),
        message: 'Email verified! Now verify your mobile number to activate your account.',
      });
      return;
    }

    const { user, session } = await activatePendingRegistration(pending, req);
    res.status(201).json({
      verified: true,
      completed: true,
      token: session.token,
      refreshToken: session.refreshToken,
      sessionId: session.sessionId,
      user: serializeUser(user),
      pending: serializePendingState(pending, config),
      message: 'Account verified and activated!',
    });
  } catch (err: any) {
    if (err?.statusCode === 409) {
      res.status(409).json({ message: err.message });
      return;
    }
    console.error('[Auth] Verify email OTP error:', err);
    res.status(500).json({ message: 'Failed to verify email code.' });
  }
});

// Verify Mobile OTP via 2Factor for PendingRegistration
router.post('/register/verify-mobile', async (req: Request, res: Response) => {
  try {
    const config = getOtpConfig();
    const rawToken = typeof req.body.verificationToken === 'string' ? req.body.verificationToken.trim() : '';
    const otp = typeof req.body.otp === 'string' ? req.body.otp.trim() : '';

    if (!rawToken || rawToken.length < 32) {
      res.status(400).json({ message: 'Verification session token is required.' });
      return;
    }

    const rateCheck = checkOtpRateLimit(`verify-mobile:${getClientIpKey(req)}`, 30, 15 * 60 * 1000);
    if (!rateCheck.allowed) {
      res.status(429).json({
        message: `Too many verification requests. Try again in ${rateCheck.retryAfterSeconds}s.`,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
      return;
    }

    const providerValidation = validateEnabledOtpProviders(config);
    if (config.mobileOtpEnabled && !providerValidation.ok) {
      res.status(providerValidation.statusCode || 503).json({
        message: providerValidation.message,
        code: providerValidation.code,
      });
      return;
    }

    const pending: any = await PendingRegistration.findOne({
      verificationTokenHash: hashToken(rawToken),
    }).select('+passwordHash +emailOtpHash +mobileVerificationSessionId');

    if (!pending) {
      res.status(404).json({
        message: 'Verification session not found. Please register again.',
        code: 'PENDING_NOT_FOUND',
      });
      return;
    }

    if (new Date(pending.expiresAt).getTime() <= Date.now()) {
      await PendingRegistration.deleteOne({ _id: pending._id }).catch(() => {});
      res.status(410).json({
        message: 'Your registration verification session has expired. Please register again.',
        code: 'PENDING_EXPIRED',
      });
      return;
    }

    if (!pending.requireMobileOtp) {
      res.status(400).json({ message: 'Mobile verification is not required for this registration.' });
      return;
    }

    if (pending.phoneVerified) {
      const allVerified =
        Boolean(pending.phoneVerified) &&
        (!pending.requireEmailOtp || Boolean(pending.emailVerified));
      if (allVerified) {
        const { user, session } = await activatePendingRegistration(pending, req);
        res.status(201).json({
          verified: true,
          completed: true,
          token: session.token,
          refreshToken: session.refreshToken,
          sessionId: session.sessionId,
          user: serializeUser(user),
          pending: serializePendingState(pending, config),
        });
        return;
      }
      res.json({
        verified: true,
        completed: false,
        pending: serializePendingState(pending, config),
        message: 'Mobile number is already verified. Complete email verification to activate your account.',
      });
      return;
    }

    if (Number(pending.mobileOtpAttempts || 0) >= config.otpMaxAttempts) {
      res.status(429).json({
        message: 'Maximum mobile verification attempts reached. Please request a new code.',
        code: 'OTP_MAX_ATTEMPTS',
        pending: serializePendingState(pending, config),
      });
      return;
    }

    if (
      !pending.mobileOtpExpiresAt ||
      new Date(pending.mobileOtpExpiresAt).getTime() <= Date.now()
    ) {
      res.status(400).json({
        message: 'Mobile verification code has expired. Please request a new code.',
        code: 'OTP_EXPIRED',
        pending: serializePendingState(pending, config),
      });
      return;
    }

    if (!/^\d{4,8}$/.test(otp)) {
      res.status(400).json({ message: 'Please enter the SMS verification code.' });
      return;
    }

    const verifyResult = await verifyMobileOtpViaTwoFactor({
      config,
      sessionId: pending.mobileVerificationSessionId || '',
      otp,
    });

    if (!verifyResult.matched) {
      if (verifyResult.expired) {
        res.status(400).json({
          message: 'Mobile verification code has expired. Please request a new code.',
          code: 'OTP_EXPIRED',
          pending: serializePendingState(pending, config),
        });
        return;
      }
      pending.mobileOtpAttempts = Number(pending.mobileOtpAttempts || 0) + 1;
      await pending.save();
      const remaining = Math.max(0, config.otpMaxAttempts - pending.mobileOtpAttempts);
      res.status(400).json({
        message:
          remaining > 0
            ? `Invalid mobile verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
            : 'Invalid mobile verification code. Maximum attempts reached — please request a new code.',
        code: remaining > 0 ? 'OTP_INVALID' : 'OTP_MAX_ATTEMPTS',
        attemptsRemaining: remaining,
        pending: serializePendingState(pending, config),
      });
      return;
    }

    pending.phoneVerified = true;
    pending.mobileVerificationSessionId = '';
    pending.mobileOtpAttempts = 0;
    await pending.save();

    const allDone =
      Boolean(pending.phoneVerified) &&
      (!pending.requireEmailOtp || Boolean(pending.emailVerified));

    if (!allDone) {
      res.json({
        verified: true,
        completed: false,
        pending: serializePendingState(pending, config),
        message: 'Mobile number verified! Now verify your email to activate your account.',
      });
      return;
    }

    const { user, session } = await activatePendingRegistration(pending, req);
    res.status(201).json({
      verified: true,
      completed: true,
      token: session.token,
      refreshToken: session.refreshToken,
      sessionId: session.sessionId,
      user: serializeUser(user),
      pending: serializePendingState(pending, config),
      message: 'Account verified and activated!',
    });
  } catch (err: any) {
    if (err instanceof OtpProviderError) {
      res.status(err.statusCode).json({ message: err.message, code: err.code });
      return;
    }
    if (err?.statusCode === 409) {
      res.status(409).json({ message: err.message });
      return;
    }
    console.error('[Auth] Verify mobile OTP error:', err);
    res.status(500).json({ message: 'Failed to verify mobile code.' });
  }
});

// Resend Email OTP
router.post('/register/resend-email', async (req: Request, res: Response) => {
  try {
    const config = getOtpConfig();
    const rawToken = typeof req.body.verificationToken === 'string' ? req.body.verificationToken.trim() : '';
    if (!rawToken || rawToken.length < 32) {
      res.status(400).json({ message: 'Verification session token is required.' });
      return;
    }

    const providerValidation = validateEnabledOtpProviders(config);
    if (!config.emailOtpEnabled) {
      res.status(400).json({ message: 'Email OTP verification is not enabled.' });
      return;
    }
    if (!providerValidation.ok) {
      res.status(providerValidation.statusCode || 503).json({
        message: providerValidation.message,
        code: providerValidation.code,
      });
      return;
    }

    const ipRate = checkOtpRateLimit(`resend-email:${getClientIpKey(req)}`, 15, 15 * 60 * 1000);
    if (!ipRate.allowed) {
      res.status(429).json({
        message: `Too many resend requests. Try again in ${ipRate.retryAfterSeconds}s.`,
        retryAfterSeconds: ipRate.retryAfterSeconds,
      });
      return;
    }

    const pending: any = await PendingRegistration.findOne({
      verificationTokenHash: hashToken(rawToken),
    }).select('+emailOtpHash');

    if (!pending) {
      res.status(404).json({
        message: 'Verification session not found. Please register again.',
        code: 'PENDING_NOT_FOUND',
      });
      return;
    }

    if (new Date(pending.expiresAt).getTime() <= Date.now()) {
      await PendingRegistration.deleteOne({ _id: pending._id }).catch(() => {});
      res.status(410).json({
        message: 'Your registration verification session has expired. Please register again.',
        code: 'PENDING_EXPIRED',
      });
      return;
    }

    if (!pending.requireEmailOtp) {
      res.status(400).json({ message: 'Email verification is not required for this registration.' });
      return;
    }

    if (pending.emailVerified) {
      res.status(400).json({ message: 'Email is already verified.' });
      return;
    }

    const cooldownRemaining = computeRemainingCooldownSeconds(
      pending.emailLastSentAt,
      config.otpResendCooldownSeconds
    );
    if (cooldownRemaining > 0) {
      res.status(429).json({
        message: `Please wait ${cooldownRemaining} second${cooldownRemaining === 1 ? '' : 's'} before resending the email code.`,
        retryAfterSeconds: cooldownRemaining,
        pending: serializePendingState(pending, config),
      });
      return;
    }

    const emailOtp = generateNumericOtp(6);
    const now = new Date();
    const otpExpiryMs = config.otpExpiryMinutes * 60 * 1000;

    await sendEmailOtpViaResend({
      config,
      toEmail: pending.email,
      recipientName: pending.name,
      otp: emailOtp,
    });

    pending.emailOtpHash = hashOtpCode(pending._id.toString(), emailOtp, getJwtSecret());
    pending.emailOtpExpiresAt = new Date(now.getTime() + otpExpiryMs);
    pending.emailOtpAttempts = 0;
    pending.emailLastSentAt = now;
    if (new Date(pending.expiresAt).getTime() < now.getTime() + otpExpiryMs + 5 * 60 * 1000) {
      pending.expiresAt = new Date(now.getTime() + Math.max(otpExpiryMs * 2, 15 * 60 * 1000));
    }
    await pending.save();

    res.json({
      ok: true,
      pending: serializePendingState(pending, config),
      message: 'A new email verification code has been sent.',
    });
  } catch (err: any) {
    if (err instanceof OtpProviderError) {
      res.status(err.statusCode).json({ message: err.message, code: err.code });
      return;
    }
    console.error('[Auth] Resend email OTP error:', err);
    res.status(500).json({ message: 'Failed to resend email verification code.' });
  }
});

// Resend Mobile OTP via 2Factor
router.post('/register/resend-mobile', async (req: Request, res: Response) => {
  try {
    const config = getOtpConfig();
    const rawToken = typeof req.body.verificationToken === 'string' ? req.body.verificationToken.trim() : '';
    if (!rawToken || rawToken.length < 32) {
      res.status(400).json({ message: 'Verification session token is required.' });
      return;
    }

    const providerValidation = validateEnabledOtpProviders(config);
    if (!config.mobileOtpEnabled) {
      res.status(400).json({ message: 'Mobile OTP verification is not enabled.' });
      return;
    }
    if (!providerValidation.ok) {
      res.status(providerValidation.statusCode || 503).json({
        message: providerValidation.message,
        code: providerValidation.code,
      });
      return;
    }

    const ipRate = checkOtpRateLimit(`resend-mobile:${getClientIpKey(req)}`, 15, 15 * 60 * 1000);
    if (!ipRate.allowed) {
      res.status(429).json({
        message: `Too many resend requests. Try again in ${ipRate.retryAfterSeconds}s.`,
        retryAfterSeconds: ipRate.retryAfterSeconds,
      });
      return;
    }

    const pending: any = await PendingRegistration.findOne({
      verificationTokenHash: hashToken(rawToken),
    }).select('+mobileVerificationSessionId');

    if (!pending) {
      res.status(404).json({
        message: 'Verification session not found. Please register again.',
        code: 'PENDING_NOT_FOUND',
      });
      return;
    }

    if (new Date(pending.expiresAt).getTime() <= Date.now()) {
      await PendingRegistration.deleteOne({ _id: pending._id }).catch(() => {});
      res.status(410).json({
        message: 'Your registration verification session has expired. Please register again.',
        code: 'PENDING_EXPIRED',
      });
      return;
    }

    if (!pending.requireMobileOtp) {
      res.status(400).json({ message: 'Mobile verification is not required for this registration.' });
      return;
    }

    if (pending.phoneVerified) {
      res.status(400).json({ message: 'Mobile number is already verified.' });
      return;
    }

    const cooldownRemaining = computeRemainingCooldownSeconds(
      pending.mobileLastSentAt,
      config.otpResendCooldownSeconds
    );
    if (cooldownRemaining > 0) {
      res.status(429).json({
        message: `Please wait ${cooldownRemaining} second${cooldownRemaining === 1 ? '' : 's'} before resending the SMS code.`,
        retryAfterSeconds: cooldownRemaining,
        pending: serializePendingState(pending, config),
      });
      return;
    }

    const twoFactorRes = await sendMobileOtpViaTwoFactor({
      config,
      e164Phone: pending.phoneNormalized || pending.phone,
    });
    const now = new Date();
    const otpExpiryMs = config.otpExpiryMinutes * 60 * 1000;

    pending.mobileVerificationSessionId = twoFactorRes.sessionId;
    pending.mobileOtpExpiresAt = new Date(now.getTime() + otpExpiryMs);
    pending.mobileOtpAttempts = 0;
    pending.mobileLastSentAt = now;
    if (new Date(pending.expiresAt).getTime() < now.getTime() + otpExpiryMs + 5 * 60 * 1000) {
      pending.expiresAt = new Date(now.getTime() + Math.max(otpExpiryMs * 2, 15 * 60 * 1000));
    }
    await pending.save();

    res.json({
      ok: true,
      pending: serializePendingState(pending, config),
      message: 'A new SMS verification code has been sent.',
    });
  } catch (err: any) {
    if (err instanceof OtpProviderError) {
      res.status(err.statusCode).json({ message: err.message, code: err.code });
      return;
    }
    console.error('[Auth] Resend mobile OTP error:', err);
    res.status(500).json({ message: 'Failed to resend mobile verification code.' });
  }
});

// Customer Portal Login (supports username, email, or E.164/local mobile number with lockout protection)
router.post('/login', async (req: Request, res: Response) => {
  try {
    const rawCandidate =
      req.body.identifier ?? req.body.username ?? req.body.email ?? req.body.phone;
    const rawIdentifier =
      typeof rawCandidate === 'string' ? sanitizeText(rawCandidate, 160) : '';
    const lowered = rawIdentifier.toLowerCase();
    const cleanedIdentifier = lowered.startsWith('@') ? lowered.slice(1) : lowered;
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!cleanedIdentifier || !password) {
      res.status(400).json({
        message: 'Username, email, or mobile number and password are required.',
      });
      return;
    }

    const policy = await getOrCreateSecurityPolicy();
    const otpConfig = getOtpConfig();
    let user: any = null;

    if (cleanedIdentifier.includes('@')) {
      user = await User.findOne({ email: cleanedIdentifier }).select('+passwordHash');
    } else if (looksLikePhoneIdentifier(rawIdentifier)) {
      const phoneCheck = normalizePhoneToE164(rawIdentifier, otpConfig.defaultCountryCode);
      const clauses: Record<string, any>[] = [
        { username: cleanedIdentifier },
        { usernameNormalized: cleanedIdentifier },
        { phone: rawIdentifier.trim() },
      ];
      if (phoneCheck.valid) {
        clauses.unshift({ phoneNormalized: phoneCheck.e164 }, { phone: phoneCheck.e164 });
        if (phoneCheck.e164.startsWith('+91')) {
          clauses.push({ phone: phoneCheck.e164.slice(3) });
        }
      }
      const candidates = await User.find({ $or: clauses }).select('+passwordHash').limit(5);
      if (candidates.length === 1) {
        user = candidates[0];
      } else if (candidates.length > 1) {
        // Prefer exact username match or exact normalized phone match
        user =
          candidates.find(
            (c: any) =>
              c.usernameNormalized === cleanedIdentifier || c.username === cleanedIdentifier
          ) ||
          (phoneCheck.valid
            ? candidates.find((c: any) => c.phoneNormalized === phoneCheck.e164)
            : null) ||
          null;
      }
    } else {
      user = await User.findOne({
        $or: [{ username: cleanedIdentifier }, { usernameNormalized: cleanedIdentifier }],
      }).select('+passwordHash');
    }

    if (!user || !user.isActive) {
      res.status(401).json({ message: 'Invalid login credentials.' });
      return;
    }

    if (user.accountStatus === 'PENDING_VERIFICATION') {
      res.status(403).json({
        message: 'Please verify your account before signing in.',
        code: 'ACCOUNT_PENDING_VERIFICATION',
      });
      return;
    }

    if (user.suspendedUntil && new Date(user.suspendedUntil).getTime() > Date.now()) {
      res.status(403).json({
        message: user.suspensionReason
          ? `Account suspended: ${user.suspensionReason}`
          : 'Your account is temporarily suspended.',
      });
      return;
    }

    if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
      res.status(423).json({
        message: `Account temporarily locked due to repeated failed logins. Try again after ${new Date(
          user.lockedUntil
        ).toLocaleTimeString()}.`,
      });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      const nextFails = (user.failedLoginAttempts || 0) + 1;
      user.failedLoginAttempts = nextFails;
      if (nextFails >= (policy.maxFailedLoginAttempts || 5)) {
        user.lockedUntil = new Date(Date.now() + (policy.lockoutMinutes || 15) * 60 * 1000);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      res.status(401).json({ message: 'Invalid login credentials.' });
      return;
    }

    if (!user.username) {
      const assigned = await generateUniqueUsernameForUser(user);
      user.username = assigned;
      user.usernameNormalized = assigned;
    } else if (!user.usernameNormalized) {
      user.usernameNormalized = normalizeUsername(user.username);
    }

    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    const session = await createSessionForUser(user, 'customer', req);
    res.json({
      token: session.token,
      refreshToken: session.refreshToken,
      sessionId: session.sessionId,
      user: serializeUser(user),
    });
  } catch (err) {
    console.error('[Auth] Customer login error:', err);
    res.status(500).json({ message: 'Failed to sign in.' });
  }
});

let cachedFirebaseWebConfig: { projectId: string; apiKey: string } | null | undefined;
function getFirebaseWebConfig(): { projectId: string; apiKey: string } | null {
  if (cachedFirebaseWebConfig !== undefined) return cachedFirebaseWebConfig;
  const envProjectId = (process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '').trim();
  const envApiKey = (process.env.FIREBASE_WEB_API_KEY || process.env.VITE_FIREBASE_API_KEY || '').trim();
  if (envProjectId && envApiKey) {
    cachedFirebaseWebConfig = { projectId: envProjectId, apiKey: envApiKey };
    return cachedFirebaseWebConfig;
  }
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as {
        projectId?: string;
        apiKey?: string;
      };
      if (parsed.projectId && parsed.apiKey) {
        cachedFirebaseWebConfig = {
          projectId: String(parsed.projectId).trim(),
          apiKey: String(parsed.apiKey).trim(),
        };
        return cachedFirebaseWebConfig;
      }
    }
  } catch {
    // Ignore config read error
  }
  cachedFirebaseWebConfig = null;
  return null;
}

// Customer Social Sign-In (Google & Apple via verified Firebase ID token)
router.post('/social/firebase', async (req: Request, res: Response) => {
  try {
    const rawProvider = typeof req.body.provider === 'string' ? req.body.provider.trim().toLowerCase() : '';
    const idToken = typeof req.body.idToken === 'string' ? req.body.idToken.trim() : '';
    const favoriteSport = sanitizeText(typeof req.body.favoriteSport === 'string' ? req.body.favoriteSport : '', 40);
    const city = sanitizeText(typeof req.body.city === 'string' ? req.body.city : '', 100);

    if (rawProvider !== 'google' && rawProvider !== 'apple') {
      res.status(400).json({ message: 'Unsupported sign-in provider.' });
      return;
    }
    const provider: 'google' | 'apple' = rawProvider;
    const expectedProviderId = provider === 'google' ? 'google.com' : 'apple.com';

    const jwtParts = idToken.split('.');
    if (!idToken || jwtParts.length !== 3 || idToken.length > 10_000) {
      res.status(400).json({ message: 'A valid sign-in token is required.' });
      return;
    }

    const fbConfig = getFirebaseWebConfig();
    if (!fbConfig) {
      res.status(503).json({
        message: 'Social sign-in is not configured on the server yet.',
      });
      return;
    }

    let decodedPayload: { aud?: string; iss?: string; exp?: number; sub?: string };
    try {
      const b64 = jwtParts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
      decodedPayload = JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
    } catch {
      res.status(401).json({ message: 'Invalid sign-in token format.' });
      return;
    }

    const expectedIssuer = `https://securetoken.google.com/${fbConfig.projectId}`;
    if (
      decodedPayload.aud !== fbConfig.projectId ||
      decodedPayload.iss !== expectedIssuer ||
      typeof decodedPayload.exp !== 'number' ||
      decodedPayload.exp * 1000 <= Date.now()
    ) {
      res.status(401).json({ message: 'Sign-in token is invalid or expired.' });
      return;
    }

    // Verify signature, expiry, disabled status, and revocation directly with Google Identity Toolkit
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fbConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    const lookupData = (await lookupRes.json().catch(() => null)) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        displayName?: string;
        photoUrl?: string;
        disabled?: boolean;
        providerUserInfo?: Array<{
          providerId?: string;
          federatedId?: string;
          displayName?: string;
          email?: string;
          photoUrl?: string;
        }>;
      }>;
    } | null;

    if (!lookupRes.ok || !lookupData?.users?.length) {
      res.status(401).json({ message: 'Could not verify your social sign-in. Please try again.' });
      return;
    }

    const fbUser = lookupData.users[0];
    if (fbUser.disabled || !fbUser.localId) {
      res.status(403).json({ message: 'This account has been disabled.' });
      return;
    }

    const matchingProvider = (fbUser.providerUserInfo || []).find(
      (p) => p.providerId === expectedProviderId
    );
    if (!matchingProvider) {
      res.status(401).json({
        message: `This sign-in token does not belong to ${provider === 'google' ? 'Google' : 'Apple'}.`,
      });
      return;
    }

    const verifiedEmail = sanitizeText(
      String(fbUser.email || matchingProvider.email || '').toLowerCase(),
      160
    );
    if (!verifiedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(verifiedEmail)) {
      res.status(400).json({
        message: `No email address was returned by ${provider === 'google' ? 'Google' : 'Apple'}. Please allow email sharing and try again.`,
      });
      return;
    }

    const emailVerified = Boolean(fbUser.emailVerified);
    const subjectKey = `${provider}:${sanitizeText(fbUser.localId, 140)}`;
    const displayName = sanitizeText(
      fbUser.displayName || matchingProvider.displayName || verifiedEmail.split('@')[0] || 'Player',
      120
    );
    const safeAvatar = sanitizeImageUrl(fbUser.photoUrl || matchingProvider.photoUrl || '');

    let user: any = await User.findOne({ providerSubject: subjectKey });
    let isNewUser = false;

    if (!user) {
      const existingByEmail = await User.findOne({ email: verifiedEmail });
      if (existingByEmail) {
        if (!emailVerified) {
          res.status(403).json({
            message: 'Please verify your email address with the provider before linking this account.',
          });
          return;
        }
        if (ADMIN_PORTAL_ROLES.includes(existingByEmail.role)) {
          res.status(403).json({
            message: 'Please sign in with your password for this staff/admin account.',
          });
          return;
        }
        user = existingByEmail;
        if (!user.providerSubject) {
          user.providerSubject = subjectKey;
          user.authProvider = provider;
        }
        if (!user.avatarUrl && safeAvatar) user.avatarUrl = safeAvatar;
        if (!user.emailVerified) user.emailVerified = true;
      }
    }

    if (user) {
      if (!user.isActive) {
        res.status(403).json({ message: 'This account is inactive.' });
        return;
      }
      if (user.suspendedUntil && new Date(user.suspendedUntil).getTime() > Date.now()) {
        res.status(403).json({
          message: user.suspensionReason
            ? `Account suspended: ${user.suspensionReason}`
            : 'Your account is temporarily suspended.',
        });
        return;
      }
      if (!user.username) {
        const assigned = await generateUniqueUsernameForUser(user);
        user.username = assigned;
        user.usernameNormalized = assigned;
      } else if (!user.usernameNormalized) {
        user.usernameNormalized = normalizeUsername(user.username);
      }
      user.failedLoginAttempts = 0;
      user.lockedUntil = null;
      user.lastLoginAt = new Date();
      await user.save();
    } else {
      isNewUser = true;
      const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      const assignedUsername = await generateUniqueUsernameForUser({
        name: displayName,
        email: verifiedEmail,
      } as any);
      user = await User.create({
        name: displayName,
        username: assignedUsername,
        usernameNormalized: normalizeUsername(assignedUsername),
        email: verifiedEmail,
        passwordHash: randomPasswordHash,
        role: 'SPECTATOR',
        permissions: {
          manageStreams: false,
          manageScores: false,
          manageTournaments: false,
          manageTeams: false,
          managePlayers: false,
          moderateChat: false,
          manageSponsors: false,
          manageVenues: false,
          declareResults: false,
        },
        granularPermissions: ['teams:register'],
        avatarUrl: safeAvatar || '',
        emailVerified: true,
        phoneVerified: false,
        accountStatus: 'ACTIVE',
        authProvider: provider,
        providerSubject: subjectKey,
        favoriteSport,
        city,
        lastLoginAt: new Date(),
      });
    }

    const session = await createSessionForUser(user, 'customer', req);
    res.status(isNewUser ? 201 : 200).json({
      token: session.token,
      refreshToken: session.refreshToken,
      sessionId: session.sessionId,
      user: serializeUser(user),
      isNewUser,
    });
  } catch (err) {
    console.error('[Auth] Social Firebase login error:', err);
    res.status(500).json({ message: 'Unable to complete social sign-in. Please try again.' });
  }
});

function getBootstrapGuardState(): {
  blocked: boolean;
  setupDisabled?: boolean;
  dbUnavailable?: boolean;
  message?: string;
} {
  if (process.env.DISABLE_PUBLIC_SUPER_ADMIN_SETUP === 'true') {
    return {
      blocked: true,
      setupDisabled: true,
      message: 'Public Super Admin setup is disabled by server policy.',
    };
  }
  const hasMongoUri = Boolean(process.env.MONGODB_URI?.trim());
  if (hasMongoUri && (getActiveDbEngine() !== 'mongodb' || mongoose.connection.readyState !== 1)) {
    return {
      blocked: true,
      dbUnavailable: true,
      message: 'Primary MongoDB database is currently disconnected. Super Admin setup is locked.',
    };
  }
  return { blocked: false };
}

// Check whether initial Super Admin bootstrap is required
router.get('/admin/setup-status', async (_req: Request, res: Response) => {
  try {
    const guard = getBootstrapGuardState();
    const requiresSetupKey = Boolean(process.env.ADMIN_SETUP_KEY?.trim());
    if (guard.setupDisabled) {
      res.json({
        needsSetup: false,
        requiresSetupKey,
        setupDisabled: true,
      });
      return;
    }
    if (guard.dbUnavailable) {
      res.status(503).json({
        needsSetup: false,
        requiresSetupKey,
        dbUnavailable: true,
        message: guard.message,
      });
      return;
    }

    const superAdminCount = await User.countDocuments({ role: 'SUPER_ADMIN' });
    res.json({
      needsSetup: superAdminCount === 0,
      requiresSetupKey,
    });
  } catch (err) {
    console.error('[Auth] Setup status error:', err);
    res.status(500).json({ message: 'Failed to check admin setup status.' });
  }
});

// Controlled one-time Super Admin bootstrap when DB has 0 Super Admins
router.post('/admin/bootstrap', async (req: Request, res: Response) => {
  try {
    const guard = getBootstrapGuardState();
    if (guard.setupDisabled) {
      res.status(403).json({ message: guard.message });
      return;
    }
    if (guard.dbUnavailable) {
      res.status(503).json({ message: guard.message });
      return;
    }

    const existingSuperAdmin = await User.countDocuments({ role: 'SUPER_ADMIN' });
    if (existingSuperAdmin > 0) {
      res.status(403).json({
        message: 'Super Admin already exists. Public admin registration is disabled.',
      });
      return;
    }

    const configuredKey = process.env.ADMIN_SETUP_KEY?.trim();
    if (configuredKey) {
      const providedKey = typeof req.body.setupKey === 'string' ? req.body.setupKey.trim() : '';
      const expectedDigest = crypto.createHash('sha256').update(configuredKey).digest();
      const providedDigest = crypto.createHash('sha256').update(providedKey).digest();
      if (!providedKey || !crypto.timingSafeEqual(expectedDigest, providedDigest)) {
        res.status(403).json({ message: 'Invalid admin setup key.' });
        return;
      }
    }

    const name = sanitizeText(req.body.name, 120);
    const email = sanitizeText(req.body.email, 160).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!name || !email || password.length < 8) {
      res.status(400).json({
        message: 'Name, valid email, and strong password (minimum 8 characters) are required.',
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ message: 'Please provide a valid email address.' });
      return;
    }

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      res.status(409).json({ message: 'Email is already registered.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const superAdmin = await User.create({
      name,
      email,
      passwordHash,
      role: 'SUPER_ADMIN',
      permissions: {
        manageStreams: true,
        manageScores: true,
        manageTournaments: true,
        manageTeams: true,
        managePlayers: true,
        moderateChat: true,
        manageSponsors: true,
        manageVenues: true,
        declareResults: true,
      },
      granularPermissions: [...ALL_GRANULAR_PERMISSIONS],
      isActive: true,
      lastLoginAt: new Date(),
    });

    await recordActivity(
      superAdmin,
      'BOOTSTRAP_SUPER_ADMIN',
      'User',
      superAdmin._id.toString(),
      'Initialized primary Super Admin account'
    );

    const session = await createSessionForUser(superAdmin, 'admin', req);
    res.status(201).json({
      token: session.token,
      refreshToken: session.refreshToken,
      sessionId: session.sessionId,
      user: serializeUser(superAdmin),
    });
  } catch (err) {
    console.error('[Auth] Admin bootstrap error:', err);
    res.status(500).json({ message: 'Failed to initialize Super Admin.' });
  }
});

// Admin Portal Login (Rejects SPECTATOR/CAPTAIN, enforces Lockout & TOTP 2FA)
router.post('/admin/login', async (req: Request, res: Response) => {
  try {
    const email = sanitizeText(req.body.email, 160).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const totpCode = typeof req.body.totpCode === 'string' ? req.body.totpCode.trim() : '';

    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required.' });
      return;
    }

    const policy = await getOrCreateSecurityPolicy();
    const user = await User.findOne({ email }).select('+passwordHash +totpSecret');
    if (!user || !user.isActive) {
      res.status(401).json({ message: 'Invalid credentials or inactive account.' });
      return;
    }

    if (!ADMIN_PORTAL_ROLES.includes(user.role)) {
      res.status(403).json({
        message: 'Access denied. Player accounts cannot access the Admin Portal.',
      });
      return;
    }

    if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
      res.status(423).json({
        message: `Admin account locked due to failed logins. Try again after ${new Date(
          user.lockedUntil
        ).toLocaleTimeString()}.`,
      });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      const nextFails = (user.failedLoginAttempts || 0) + 1;
      user.failedLoginAttempts = nextFails;
      if (nextFails >= (policy.maxFailedLoginAttempts || 5)) {
        user.lockedUntil = new Date(Date.now() + (policy.lockoutMinutes || 15) * 60 * 1000);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      res.status(401).json({ message: 'Invalid credentials.' });
      return;
    }

    // Check TOTP 2FA if user enabled it
    if (user.totpEnabled && user.totpSecret) {
      if (!totpCode) {
        res.status(200).json({
          requires2FA: true,
          message: 'Enter the 6-digit authenticator code to complete admin sign in.',
        });
        return;
      }
      if (!verifyTotpCode(user.totpSecret, totpCode)) {
        res.status(401).json({
          requires2FA: true,
          message: 'Invalid 6-digit authenticator code.',
        });
        return;
      }
    }

    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    await recordActivity(
      user,
      'ADMIN_LOGIN',
      'Auth',
      user._id.toString(),
      `Signed in (${user.role})`
    );

    const session = await createSessionForUser(user, 'admin', req);
    res.json({
      token: session.token,
      refreshToken: session.refreshToken,
      sessionId: session.sessionId,
      require2FASetup: Boolean(policy.enforceAdmin2FA && !user.totpEnabled),
      user: serializeUser(user),
    });
  } catch (err) {
    console.error('[Auth] Admin login error:', err);
    res.status(500).json({ message: 'Failed to sign in to Admin Portal.' });
  }
});

// Rotate Refresh Token (concurrent/multi-tab safe with 30s grace window & sliding expiry)
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const rawRefresh = typeof req.body.refreshToken === 'string' ? req.body.refreshToken.trim() : '';
    if (!rawRefresh) {
      res.status(400).json({ message: 'Refresh token is required.' });
      return;
    }

    const tokenHash = hashToken(rawRefresh);
    const cached = graceResponseCache.get(tokenHash);
    if (cached && cached.expiresAtMs > Date.now()) {
      res.json({
        token: cached.token,
        refreshToken: cached.refreshToken,
        sessionId: cached.sessionId,
        user: cached.user,
      });
      return;
    }

    let session = await UserSession.findOne({ refreshTokenHash: tokenHash, isRevoked: false });
    if (!session) {
      const graceCandidate = await UserSession.findOne({
        previousRefreshTokenHash: tokenHash,
        isRevoked: false,
      });
      if (
        graceCandidate &&
        graceCandidate.previousTokenGraceUntil &&
        new Date(graceCandidate.previousTokenGraceUntil).getTime() > Date.now()
      ) {
        session = graceCandidate;
      }
    }

    if (!session || new Date(session.expiresAt).getTime() <= Date.now()) {
      res.status(401).json({
        message: 'Refresh token is invalid or expired.',
        code: 'REFRESH_EXPIRED',
      });
      return;
    }

    const user = await User.findById(session.userId);
    if (!user || !user.isActive) {
      res.status(401).json({
        message: 'User account is inactive.',
        code: 'ACCOUNT_INACTIVE',
      });
      return;
    }

    const nextRawRefresh = crypto.randomBytes(32).toString('hex');
    const slidingDays = session.portal === 'admin' ? 7 : 30;
    session.previousRefreshTokenHash = tokenHash;
    session.previousTokenGraceUntil = new Date(Date.now() + REFRESH_GRACE_MS);
    session.refreshTokenHash = hashToken(nextRawRefresh);
    session.lastActiveAt = new Date();
    session.expiresAt = new Date(Date.now() + slidingDays * 24 * 60 * 60 * 1000);
    await session.save();

    const token = signAuthToken(user, session.portal, session._id.toString());
    const serializedUser = serializeUser(user);
    const responsePayload = {
      token,
      refreshToken: nextRawRefresh,
      sessionId: session._id.toString(),
      user: serializedUser,
    };

    if (graceResponseCache.size > 200) pruneGraceCache();
    graceResponseCache.set(tokenHash, {
      ...responsePayload,
      expiresAtMs: Date.now() + REFRESH_GRACE_MS,
    });

    res.json(responsePayload);
  } catch (err) {
    console.error('[Auth] Refresh error:', err);
    res.status(500).json({ message: 'Failed to refresh session.' });
  }
});

// Logout current session (works even when access JWT already expired)
router.post('/logout', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const revokedAt = new Date();
    if (req.sessionId) {
      await UserSession.findByIdAndUpdate(req.sessionId, {
        isRevoked: true,
        revokedAt,
      });
      invalidateAuthSessionCache(req.sessionId);
    }
    const rawRefresh = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken.trim() : '';
    if (rawRefresh) {
      const tokenHash = hashToken(rawRefresh);
      graceResponseCache.delete(tokenHash);
      await UserSession.updateMany(
        { refreshTokenHash: tokenHash, isRevoked: false },
        { $set: { isRevoked: true, revokedAt } }
      );
      await UserSession.updateMany(
        { previousRefreshTokenHash: tokenHash, isRevoked: false },
        { $set: { isRevoked: true, revokedAt } }
      );
      invalidateAuthSessionCache();
    }
    res.json({ ok: true, message: 'Signed out.' });
  } catch {
    res.json({ ok: true });
  }
});

// Logout all sessions for current user
router.post('/logout-all', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await UserSession.updateMany(
      { userId: req.user!._id, isRevoked: false },
      { $set: { isRevoked: true, revokedAt: new Date() } }
    );
    invalidateAuthSessionCache();
    invalidateAuthUserCache(req.user!._id.toString());
    await recordActivity(
      req.user!,
      'LOGOUT_ALL_SESSIONS',
      'Auth',
      req.user!._id.toString(),
      'Revoked all active sessions'
    );
    res.json({ ok: true, message: 'All active sessions revoked.' });
  } catch (err) {
    console.error('[Auth] Logout all error:', err);
    res.status(500).json({ message: 'Failed to revoke all sessions.' });
  }
});

// List active sessions for current user (or all for SUPER_ADMIN)
router.get('/sessions', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const scopeAll =
      req.query.all === 'true' &&
      (req.user!.role === 'SUPER_ADMIN' || req.user!.role === 'ADMIN');
    const filter: Record<string, any> = scopeAll
      ? { isRevoked: false }
      : { userId: req.user!._id, isRevoked: false };
    const sessions = await UserSession.find(filter)
      .populate('userId', 'name email role')
      .sort({ lastActiveAt: -1 })
      .limit(100)
      .lean();
    res.json({
      sessions: sessions.map((s: any) => ({
        id: s._id.toString(),
        userId: typeof s.userId === 'object' ? s.userId?._id?.toString() : String(s.userId),
        user: typeof s.userId === 'object' ? s.userId : null,
        portal: s.portal,
        userAgent: s.userAgent,
        ipAddress: s.ipAddress,
        lastActiveAt: s.lastActiveAt,
        expiresAt: s.expiresAt,
        createdAt: s.createdAt,
        isCurrent: req.sessionId === s._id.toString(),
      })),
    });
  } catch (err) {
    console.error('[Auth] Sessions list error:', err);
    res.status(500).json({ message: 'Failed to load sessions.' });
  }
});

// Revoke specific session
router.delete('/sessions/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const session = await UserSession.findById(req.params.id);
    if (!session) {
      res.status(404).json({ message: 'Session not found.' });
      return;
    }
    const isOwner = session.userId.toString() === req.user!._id.toString();
    const isAdmin = req.user!.role === 'SUPER_ADMIN' || req.user!.role === 'ADMIN';
    if (!isOwner && !isAdmin) {
      res.status(403).json({ message: 'Forbidden: Cannot revoke another user session.' });
      return;
    }
    session.isRevoked = true;
    session.revokedAt = new Date();
    await session.save();
    invalidateAuthSessionCache(session._id.toString());
    res.json({ ok: true, message: 'Session revoked.' });
  } catch (err) {
    console.error('[Auth] Revoke session error:', err);
    res.status(500).json({ message: 'Failed to revoke session.' });
  }
});

// Forgot / Reset password
router.post('/forgot-password', async (req: Request, res: Response) => {
  try {
    const email = sanitizeText(req.body.email, 160).toLowerCase();
    if (!email) {
      res.status(400).json({ message: 'Email is required.' });
      return;
    }
    const user = await User.findOne({ email });
    if (!user) {
      res.json({
        ok: true,
        message: 'If an account exists for that email, a password reset token has been generated.',
      });
      return;
    }
    const resetToken = crypto.randomBytes(24).toString('hex');
    user.passwordResetTokenHash = hashToken(resetToken);
    user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    res.json({
      ok: true,
      message: 'Password reset token generated (valid for 30 minutes).',
      resetToken: process.env.NODE_ENV !== 'production' ? resetToken : undefined,
    });
  } catch (err) {
    console.error('[Auth] Forgot password error:', err);
    res.status(500).json({ message: 'Failed to generate password reset token.' });
  }
});

router.post('/reset-password', async (req: Request, res: Response) => {
  try {
    const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
    if (!token || newPassword.length < 6) {
      res.status(400).json({ message: 'Valid reset token and password (min 6 chars) are required.' });
      return;
    }
    const user = await User.findOne({
      passwordResetTokenHash: hashToken(token),
    }).select('+passwordResetTokenHash');
    if (
      !user ||
      !user.passwordResetExpiresAt ||
      new Date(user.passwordResetExpiresAt).getTime() < Date.now()
    ) {
      res.status(400).json({ message: 'Invalid or expired password reset token.' });
      return;
    }
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.passwordResetTokenHash = '';
    user.passwordResetExpiresAt = null;
    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    await user.save();
    await UserSession.updateMany(
      { userId: user._id },
      { $set: { isRevoked: true, revokedAt: new Date() } }
    );
    invalidateAuthSessionCache();
    invalidateAuthUserCache(user._id.toString());
    res.json({ ok: true, message: 'Password has been reset successfully. Please sign in.' });
  } catch (err) {
    console.error('[Auth] Reset password error:', err);
    res.status(500).json({ message: 'Failed to reset password.' });
  }
});

// TOTP 2FA Setup & Management
router.post('/2fa/setup', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await User.findById(req.user!._id).select('+totpSecret');
    if (!user) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    const secret = generateTotpSecret();
    user.totpSecret = secret;
    user.totpEnabled = false;
    await user.save();

    const otpAuthUri = buildOtpAuthUri(user.email, secret, 'MaidanLive');
    const qrDataUrl = await generateTotpQrDataUrl(otpAuthUri);
    res.json({
      manualSecret: secret,
      otpAuthUri,
      qrDataUrl,
    });
  } catch (err) {
    console.error('[Auth] 2FA setup error:', err);
    res.status(500).json({ message: 'Failed to initialize 2FA setup.' });
  }
});

router.post('/2fa/verify-enable', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const code = typeof req.body.code === 'string' ? req.body.code.trim() : '';
    const user = await User.findById(req.user!._id).select('+totpSecret');
    if (!user || !user.totpSecret) {
      res.status(400).json({ message: '2FA setup has not been started.' });
      return;
    }
    if (!verifyTotpCode(user.totpSecret, code)) {
      res.status(400).json({ message: 'Invalid 6-digit code. Please check your authenticator app.' });
      return;
    }
    user.totpEnabled = true;
    user.totpVerifiedAt = new Date();
    await user.save();
    await recordActivity(user, 'ENABLE_2FA', 'Auth', user._id.toString(), 'Enabled TOTP 2FA');
    res.json({ ok: true, user: serializeUser(user) });
  } catch (err) {
    console.error('[Auth] 2FA verify error:', err);
    res.status(500).json({ message: 'Failed to enable 2FA.' });
  }
});

router.post('/2fa/disable', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const user = await User.findById(req.user!._id).select('+passwordHash +totpSecret');
    if (!user) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(400).json({ message: 'Current password is required to disable 2FA.' });
      return;
    }
    user.totpEnabled = false;
    user.totpSecret = '';
    user.totpVerifiedAt = null;
    await user.save();
    await recordActivity(user, 'DISABLE_2FA', 'Auth', user._id.toString(), 'Disabled TOTP 2FA');
    res.json({ ok: true, user: serializeUser(user) });
  } catch (err) {
    console.error('[Auth] 2FA disable error:', err);
    res.status(500).json({ message: 'Failed to disable 2FA.' });
  }
});

// Admin Security Policy & Scoped Role Assignments
router.get(
  '/admin/security-policy',
  authenticate,
  requireAdminPortal,
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const policy = await getOrCreateSecurityPolicy();
      res.json({
        policy: {
          enforceAdmin2FA: policy.enforceAdmin2FA,
          maxFailedLoginAttempts: policy.maxFailedLoginAttempts,
          lockoutMinutes: policy.lockoutMinutes,
          providerSwitchGraceSeconds: policy.providerSwitchGraceSeconds,
          requirePlayerAdminApproval: Boolean(policy.requirePlayerAdminApproval),
          academyAffiliationMode:
            policy.academyAffiliationMode === 'SINGLE' ? 'SINGLE' : 'MULTIPLE',
          splashImageUrl: policy.splashImageUrl || '',
          splashDurationMs: policy.splashDurationMs ?? DEFAULT_SPLASH_DURATION_MS,
          updatedByName: policy.updatedByName,
          updatedAt: policy.updatedAt,
        },
        availablePermissions: ALL_GRANULAR_PERMISSIONS,
      });
    } catch (err) {
      console.error('[Auth] Security policy get error:', err);
      res.status(500).json({ message: 'Failed to load security policy.' });
    }
  }
);

router.patch(
  '/admin/security-policy',
  authenticate,
  requireAdminPortal,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const policy = await getOrCreateSecurityPolicy();
      if (typeof req.body.enforceAdmin2FA === 'boolean') {
        policy.enforceAdmin2FA = req.body.enforceAdmin2FA;
      }
      if (typeof req.body.requirePlayerAdminApproval === 'boolean') {
        policy.requirePlayerAdminApproval = req.body.requirePlayerAdminApproval;
      }
      if (req.body.academyAffiliationMode === 'SINGLE' || req.body.academyAffiliationMode === 'MULTIPLE') {
        policy.academyAffiliationMode = req.body.academyAffiliationMode;
      }
      if (req.body.maxFailedLoginAttempts !== undefined) {
        policy.maxFailedLoginAttempts = Math.min(
          20,
          Math.max(3, Number(req.body.maxFailedLoginAttempts) || 5)
        );
      }
      if (req.body.lockoutMinutes !== undefined) {
        policy.lockoutMinutes = Math.min(1440, Math.max(1, Number(req.body.lockoutMinutes) || 15));
      }
      if (req.body.providerSwitchGraceSeconds !== undefined) {
        policy.providerSwitchGraceSeconds = Math.min(
          120,
          Math.max(5, Number(req.body.providerSwitchGraceSeconds) || 15)
        );
      }
      if (req.body.splashImageUrl !== undefined) {
        const checkedUrl = sanitizeSplashImageUrl(req.body.splashImageUrl);
        if (!checkedUrl.valid) {
          res.status(400).json({
            message:
              'Please enter a valid http(s) splash image URL or a root-relative path starting with /.',
          });
          return;
        }
        policy.splashImageUrl = checkedUrl.url;
      }
      if (req.body.splashDurationMs !== undefined) {
        const checkedDur = sanitizeSplashDurationMs(req.body.splashDurationMs);
        if (!checkedDur.valid) {
          res.status(400).json({
            message: 'Splash duration must be a valid number between 0.5 and 15 seconds.',
          });
          return;
        }
        policy.splashDurationMs = checkedDur.durationMs;
      }
      policy.updatedBy = req.user!._id as any;
      policy.updatedByName = req.user!.name;
      await policy.save();
      invalidateSplashConfigCache();

      await recordActivity(
        req.user!,
        'UPDATE_SECURITY_POLICY',
        'SecurityPolicy',
        policy._id.toString(),
        `2FA enforce=${policy.enforceAdmin2FA}, maxFails=${policy.maxFailedLoginAttempts}, playerApproval=${Boolean(policy.requirePlayerAdminApproval)}, academyMode=${policy.academyAffiliationMode}, splashDurationMs=${policy.splashDurationMs ?? DEFAULT_SPLASH_DURATION_MS}`
      );
      res.json({
        policy: {
          enforceAdmin2FA: policy.enforceAdmin2FA,
          maxFailedLoginAttempts: policy.maxFailedLoginAttempts,
          lockoutMinutes: policy.lockoutMinutes,
          providerSwitchGraceSeconds: policy.providerSwitchGraceSeconds,
          requirePlayerAdminApproval: Boolean(policy.requirePlayerAdminApproval),
          academyAffiliationMode:
            policy.academyAffiliationMode === 'SINGLE' ? 'SINGLE' : 'MULTIPLE',
          splashImageUrl: policy.splashImageUrl || '',
          splashDurationMs: policy.splashDurationMs ?? DEFAULT_SPLASH_DURATION_MS,
          updatedByName: policy.updatedByName,
          updatedAt: policy.updatedAt,
        },
      });
    } catch (err) {
      console.error('[Auth] Security policy update error:', err);
      res.status(500).json({ message: 'Failed to update security policy.' });
    }
  }
);

router.get(
  '/admin/role-assignments',
  authenticate,
  requireAdminPortal,
  requireRole('SUPER_ADMIN', 'ADMIN'),
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const assignments = await RoleAssignment.find()
        .populate('userId', 'name email role')
        .sort({ createdAt: -1 })
        .lean();
      res.json({
        assignments: assignments.map((a: any) => ({ ...a, id: a._id.toString() })),
      });
    } catch (err) {
      console.error('[Auth] Role assignments list error:', err);
      res.status(500).json({ message: 'Failed to load role assignments.' });
    }
  }
);

router.post(
  '/admin/role-assignments',
  authenticate,
  requireAdminPortal,
  requireRole('SUPER_ADMIN'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.body.userId || '').trim();
      const role = sanitizeText(req.body.role || 'SCORER', 60);
      const scopeType = ['global', 'tournament', 'match', 'team'].includes(req.body.scopeType)
        ? req.body.scopeType
        : 'global';
      const scopeId = sanitizeText(req.body.scopeId || '', 80);
      const permissions = Array.isArray(req.body.permissions)
        ? req.body.permissions.filter((p: unknown) => typeof p === 'string')
        : [];

      if (!userId) {
        res.status(400).json({ message: 'userId is required.' });
        return;
      }

      const created = await RoleAssignment.create({
        userId,
        role,
        scopeType,
        scopeId,
        permissions,
        assignedBy: req.user!._id,
      });

      await recordActivity(
        req.user!,
        'CREATE_ROLE_ASSIGNMENT',
        'RoleAssignment',
        created._id.toString(),
        `${role} (${scopeType}:${scopeId || 'all'})`
      );
      res.status(201).json({ assignment: { ...created.toObject(), id: created._id.toString() } });
    } catch (err) {
      console.error('[Auth] Role assignment create error:', err);
      res.status(500).json({ message: 'Failed to create role assignment.' });
    }
  }
);

router.delete(
  '/admin/role-assignments/:id',
  authenticate,
  requireAdminPortal,
  requireRole('SUPER_ADMIN'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await RoleAssignment.findByIdAndDelete(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      console.error('[Auth] Role assignment delete error:', err);
      res.status(500).json({ message: 'Failed to delete role assignment.' });
    }
  }
);

// Get current authenticated user
router.get('/me', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  res.json({
    user: serializeUser(req.user),
    portal: req.authPortal,
  });
});

// Customer Me alias
router.get('/customer/me', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  res.json({
    user: serializeUser(req.user),
    portal: req.authPortal,
  });
});

// Get / Update customer notification preferences
router.get(
  '/customer/preferences',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    const serialized = serializeUser(req.user);
    res.json({
      notificationPreferences: serialized.notificationPreferences,
      followedTeamIds: serialized.followedTeamIds,
      followedPlayerIds: serialized.followedPlayerIds,
      followedTournamentIds: serialized.followedTournamentIds,
    });
  }
);

router.patch(
  '/customer/preferences',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user: any = await User.findById(req.user!._id);
      if (!user) {
        res.status(404).json({ message: 'User account not found.' });
        return;
      }
      const prefs = req.body.notificationPreferences || req.body || {};
      user.notificationPreferences = {
        matchStart:
          typeof prefs.matchStart === 'boolean'
            ? prefs.matchStart
            : user.notificationPreferences?.matchStart !== false,
        matchLive:
          typeof prefs.matchLive === 'boolean'
            ? prefs.matchLive
            : user.notificationPreferences?.matchLive !== false,
        matchDelayed:
          typeof prefs.matchDelayed === 'boolean'
            ? prefs.matchDelayed
            : user.notificationPreferences?.matchDelayed !== false,
        matchResumed:
          typeof prefs.matchResumed === 'boolean'
            ? prefs.matchResumed
            : user.notificationPreferences?.matchResumed !== false,
        followedTeams:
          typeof prefs.followedTeams === 'boolean'
            ? prefs.followedTeams
            : user.notificationPreferences?.followedTeams !== false,
        favoritePlayers:
          typeof prefs.favoritePlayers === 'boolean'
            ? prefs.favoritePlayers
            : user.notificationPreferences?.favoritePlayers !== false,
        scoreUpdates:
          typeof prefs.scoreUpdates === 'boolean'
            ? prefs.scoreUpdates
            : Boolean(user.notificationPreferences?.scoreUpdates),
        matchResults:
          typeof prefs.matchResults === 'boolean'
            ? prefs.matchResults
            : user.notificationPreferences?.matchResults !== false,
        tournamentUpdates:
          typeof prefs.tournamentUpdates === 'boolean'
            ? prefs.tournamentUpdates
            : user.notificationPreferences?.tournamentUpdates !== false,
        browserPushEnabled:
          typeof prefs.browserPushEnabled === 'boolean'
            ? prefs.browserPushEnabled
            : Boolean(user.notificationPreferences?.browserPushEnabled),
        socialFollows:
          typeof prefs.socialFollows === 'boolean'
            ? prefs.socialFollows
            : user.notificationPreferences?.socialFollows !== false,
        socialLikes:
          typeof prefs.socialLikes === 'boolean'
            ? prefs.socialLikes
            : user.notificationPreferences?.socialLikes !== false,
        socialComments:
          typeof prefs.socialComments === 'boolean'
            ? prefs.socialComments
            : user.notificationPreferences?.socialComments !== false,
        socialMentions:
          typeof prefs.socialMentions === 'boolean'
            ? prefs.socialMentions
            : user.notificationPreferences?.socialMentions !== false,
        followedUserPosts:
          typeof prefs.followedUserPosts === 'boolean'
            ? prefs.followedUserPosts
            : user.notificationPreferences?.followedUserPosts !== false,
        teamInvites:
          typeof prefs.teamInvites === 'boolean'
            ? prefs.teamInvites
            : user.notificationPreferences?.teamInvites !== false,
        directMessages:
          typeof prefs.directMessages === 'boolean'
            ? prefs.directMessages
            : user.notificationPreferences?.directMessages !== false,
      };
      await user.save();
      invalidateAuthUserCache(user._id.toString());
      res.json({
        user: serializeUser(user),
        notificationPreferences: serializeUser(user).notificationPreferences,
      });
    } catch (err) {
      console.error('[Auth] Preferences update error:', err);
      res.status(500).json({ message: 'Failed to update notification preferences.' });
    }
  }
);

// Update current user profile
router.patch('/me', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user: any = await User.findById(req.user!._id);
    if (!user) {
      res.status(404).json({ message: 'User account not found.' });
      return;
    }
    if (req.body.name !== undefined) {
      const cleanName = sanitizeText(req.body.name, 120);
      if (!cleanName) {
        res.status(400).json({ message: 'Name cannot be empty.' });
        return;
      }
      user.name = cleanName;
    }
    if (req.body.username !== undefined) {
      const usernameCheck = validateUsernameFormat(req.body.username);
      if (!usernameCheck.valid) {
        res.status(400).json({ message: usernameCheck.reason || 'Invalid username format.' });
        return;
      }
      if (usernameCheck.normalized !== (user.usernameNormalized || user.username)) {
        const taken = await User.findOne({
          _id: { $ne: user._id },
          $or: [
            { username: usernameCheck.normalized },
            { usernameNormalized: usernameCheck.normalized },
          ],
        })
          .select('_id')
          .lean();
        if (taken) {
          res.status(409).json({ message: 'This username is already taken.' });
          return;
        }
        user.username = usernameCheck.normalized;
        user.usernameNormalized = usernameCheck.normalized;
      }
    }
    if (req.body.email !== undefined) {
      const rawEmail = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      if (
        !rawEmail ||
        rawEmail.length > 160 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawEmail)
      ) {
        res.status(400).json({ message: 'Please enter a valid email address.' });
        return;
      }
      if (rawEmail !== String(user.email || '').toLowerCase()) {
        const emailTaken = await User.findOne({
          _id: { $ne: user._id },
          email: rawEmail,
        })
          .select('_id')
          .lean();
        if (emailTaken) {
          res.status(409).json({
            message: 'This email address is already registered to another account.',
          });
          return;
        }
        user.email = rawEmail;
      }
    }
    if (req.body.phone !== undefined) {
      const cleanPhone = sanitizeText(req.body.phone, 30);
      if (cleanPhone) {
        const digitsCount = cleanPhone.replace(/\D/g, '').length;
        if (!/^[0-9+\-\s().]{6,30}$/.test(cleanPhone) || digitsCount < 7 || digitsCount > 15) {
          res.status(400).json({
            message: 'Please enter a valid mobile number (7–15 digits).',
          });
          return;
        }
        const phoneCheck = normalizePhoneToE164(cleanPhone, '+91');
        if (phoneCheck.valid) {
          const takenPhone = await User.findOne({
            _id: { $ne: user._id },
            $or: [{ phoneNormalized: phoneCheck.e164 }, { phone: phoneCheck.e164 }],
          })
            .select('_id')
            .lean();
          if (takenPhone) {
            if (getOtpConfig().mobileOtpEnabled) {
              res.status(409).json({
                message: 'This mobile number is already registered to another account.',
              });
              return;
            }
            user.phone = cleanPhone;
          } else {
            user.phone = phoneCheck.e164;
            user.phoneNormalized = phoneCheck.e164;
          }
        } else {
          user.phone = cleanPhone;
        }
      } else {
        user.phone = '';
        user.phoneNormalized = undefined;
      }
    }
    if (req.body.favoriteSport !== undefined) {
      user.favoriteSport = sanitizeText(req.body.favoriteSport, 40);
    }
    if (req.body.bio !== undefined) {
      user.bio = sanitizeText(req.body.bio, 300);
    }
    if (req.body.city !== undefined) {
      user.city = sanitizeText(req.body.city, 100);
    }
    const prevAvatarUrl = String(user.avatarUrl || '');
    if (req.body.avatarUrl !== undefined) {
      const rawAvatar = typeof req.body.avatarUrl === 'string' ? req.body.avatarUrl.trim() : '';
      if (rawAvatar) {
        const sanitizedAvatar = sanitizeImageUrl(rawAvatar);
        if (!sanitizedAvatar) {
          res.status(400).json({
            message: 'Invalid profile picture URL. Upload the image instead of submitting a temporary URL.',
          });
          return;
        }
        user.avatarUrl = sanitizedAvatar;
      } else {
        user.avatarUrl = '';
      }
    }
    const prevCoverPhotoUrl = String(user.coverPhotoUrl || '');
    if (req.body.coverPhotoUrl !== undefined) {
      const rawCover = typeof req.body.coverPhotoUrl === 'string' ? req.body.coverPhotoUrl.trim() : '';
      if (rawCover) {
        const sanitizedCover = sanitizeImageUrl(rawCover);
        if (!sanitizedCover) {
          res.status(400).json({
            message: 'Invalid cover photo URL. Upload the image instead of submitting a temporary URL.',
          });
          return;
        }
        user.coverPhotoUrl = sanitizedCover;
      } else {
        user.coverPhotoUrl = '';
      }
    }
    if (typeof req.body.isPrivateProfile === 'boolean') {
      user.isPrivateProfile = req.body.isPrivateProfile;
    }
    if (
      typeof req.body.chatPrivacy === 'string' &&
      ['everyone', 'followers', 'mutuals'].includes(req.body.chatPrivacy)
    ) {
      user.chatPrivacy = req.body.chatPrivacy as 'everyone' | 'followers' | 'mutuals';
    }

    await user.save();
    if (req.body.avatarUrl !== undefined && prevAvatarUrl && prevAvatarUrl !== (user.avatarUrl || '')) {
      void cleanupReplacedMediaUrl({
        prevUrl: prevAvatarUrl,
        nextUrl: user.avatarUrl || '',
        resourceType: 'image',
      });
    }
    if (
      req.body.coverPhotoUrl !== undefined &&
      prevCoverPhotoUrl &&
      prevCoverPhotoUrl !== (user.coverPhotoUrl || '')
    ) {
      void cleanupReplacedMediaUrl({
        prevUrl: prevCoverPhotoUrl,
        nextUrl: user.coverPhotoUrl || '',
        resourceType: 'image',
      });
    }
    invalidateAuthUserCache(user._id.toString());
    const serialized = serializeUser(user);
    emitCommunityEvent('user:profile-updated', {
      userId: user._id.toString(),
      name: serialized.name,
      username: serialized.username || '',
      avatarUrl: serialized.avatarUrl || '',
      coverPhotoUrl: serialized.coverPhotoUrl || '',
      isPrivateProfile: Boolean(serialized.isPrivateProfile),
      updatedAt: new Date().toISOString(),
    });
    res.json({ user: serialized });
  } catch (err: any) {
    if (err?.code === 11000) {
      const isEmailDup =
        Boolean(err?.keyPattern?.email) ||
        String(err?.message || '').toLowerCase().includes('email');
      res.status(409).json({
        message: isEmailDup
          ? 'This email address is already registered to another account.'
          : 'This username is already taken.',
      });
      return;
    }
    console.error('[Auth] Update profile error:', err);
    res.status(500).json({ message: 'Failed to update profile.' });
  }
});

// Change password
router.patch('/change-password', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const currentPassword =
      typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || newPassword.length < 6) {
      res.status(400).json({
        message: 'Current password and a new password (min 6 characters) are required.',
      });
      return;
    }

    const userWithHash = await User.findById(req.user!._id).select('+passwordHash');
    if (!userWithHash) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    const matches = await bcrypt.compare(currentPassword, userWithHash.passwordHash);
    if (!matches) {
      res.status(400).json({ message: 'Current password is incorrect.' });
      return;
    }

    userWithHash.passwordHash = await bcrypt.hash(newPassword, 10);
    await userWithHash.save();
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('[Auth] Change password error:', err);
    res.status(500).json({ message: 'Failed to update password.' });
  }
});

export default router;

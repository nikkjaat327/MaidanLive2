import { Router } from 'express';
import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import liveStreamRoutes from './liveStreamRoutes.ts';
import scoreRoutes from './scoreRoutes.ts';
import { LiveStream } from '../models/LiveStream.ts';
import { Fixture } from '../models/Fixture.ts';
import { ADMIN_PORTAL_ROLES, User } from '../models/User.ts';
import { Tournament } from '../models/Tournament.ts';
import { Venue } from '../models/Venue.ts';
import { Team } from '../models/Team.ts';
import { Player } from '../models/Player.ts';
import { Sponsor } from '../models/Sponsor.ts';
import { StoredFile } from '../models/StoredFile.ts';
import type { StoredFilePurpose, StoredFileSource } from '../models/StoredFile.ts';
import { TournamentRegistration } from '../models/TournamentRegistration.ts';
import type {
  DepositRefundStatus,
  IRosterPlayerEntry,
  IStoredDocMeta,
  PaymentVerificationStatus,
} from '../models/TournamentRegistration.ts';
import crypto from 'crypto';
import { extractKeyFromQueryString, getMediaMTXEnvConfig } from '../services/mediamtxService.ts';
import { BroadcastCamera } from '../models/BroadcastCamera.ts';
import { ObsControllerProfile } from '../models/ObsControllerProfile.ts';
import { decryptObsSecret, verifyScopedToken } from '../utils/obsCrypto.ts';
import { emitFullStudioState } from '../services/obsControllerService.ts';
import { getDatabaseDiagnostics, retryMongoConnection } from '../config/db.ts';
import { ensureCreatorMembership } from '../utils/teamMembershipBackfill.ts';
import { findCompletedPlayerProfile } from '../utils/playerProfileHelper.ts';
import { PlayerProfile, PlayerSportProfile } from '../models/PlayerProfile.ts';
import {
  getDefaultPermissionsForRole,
  TeamMembership,
} from '../models/TeamSocial.ts';
import { TeamBlock } from '../models/TeamBlock.ts';
import { TeamActivity } from '../models/TeamActivity.ts';
import { Notification } from '../models/Notification.ts';
import { DirectConversation, DirectMessage } from '../models/DirectChat.ts';
import {
  authenticate,
  canManageTournament,
  hasGranularPermission,
  invalidateAuthUserCache,
  requireAdminPortal,
} from '../middleware/auth.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { sanitizeExternalUrl, sanitizeGoogleMapsUrl, sanitizeImageUrl, sanitizeText } from '../utils/sanitize.ts';
import { recordActivity } from '../utils/audit.ts';
import { emitBroadcastStudioEvent, emitStreamEvent, emitTournamentEvent } from '../socket/index.ts';
import {
  deleteFromCloudinary,
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} from '../services/cloudinaryService.ts';
import { buildIdMatchFilter, deleteDocByAnyId } from '../utils/mongoNormalize.ts';
import {
  dispatchMatchNotifications,
  notifyTournamentAdminsAndOrganizers,
  notifyUser,
} from '../utils/notifications.ts';
import { ApprovalCelebrationEvent } from '../models/ApprovalCelebrationEvent.ts';
import { triggerApprovalCelebration } from '../utils/celebrations.ts';
import { recordVerificationAudit } from '../models/VerificationAuditLog.ts';
import {
  computeTeamRegistrationDiffs,
  computeTournamentOrganiserDiffs,
} from '../utils/verificationDiff.ts';
import {
  isTournamentPublisher,
  resolveTournamentPaymentInput,
  sanitizeCustomAwardFields,
  sanitizeTournamentGalleryImages,
  sanitizeTournamentPrizes,
  stripPrivateTournamentFields,
  syncSingleTournamentStatus,
  syncTournamentStatuses,
} from '../utils/tournamentHelpers.ts';
import { computeDateDrivenTournamentStatus } from '../../src/utils/tournamentStatus.ts';
import { getSportSquadLimits } from '../../src/utils/sportPositions.ts';
import {
  autocompletePlaceServer,
  isValidServerCoords,
  resolveLocationCoordinates,
  reverseGeocodeServer,
} from '../utils/geocoding.ts';

function dedupeRosterEntries(entries: IRosterPlayerEntry[] = []): IRosterPlayerEntry[] {
  const seen = new Set<string>();
  const out: IRosterPlayerEntry[] = [];
  for (const entry of entries) {
    const cleanName = (entry?.name || '').trim().toLowerCase();
    if (!cleanName) continue;
    const jerseyKey =
      entry?.jerseyNumber !== null && entry?.jerseyNumber !== undefined
        ? String(entry.jerseyNumber)
        : '';
    const key = `${cleanName}::${jerseyKey}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(entry);
  }
  return out;
}

const router = Router();

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_PLAYER_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_VERIFICATION_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const ALLOWED_VERIFICATION_EXTS = ['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.doc', '.docx'];

const ALLOWED_PAYMENT_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const ALLOWED_PAYMENT_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'];

const ALLOWED_PLAYER_PHOTO_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const ALLOWED_PLAYER_PHOTO_EXTS = ['.jpg', '.jpeg', '.png', '.webp'];

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

const playerPhotoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PLAYER_PHOTO_BYTES },
});

function handleSingleUpload(req: Request, res: Response, next: NextFunction) {
  const ct = String(req.headers['content-type'] || '').toLowerCase();
  if (!ct.includes('multipart/form-data')) {
    next();
    return;
  }
  memoryUpload.single('file')(req, res, (err: any) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ message: 'File size exceeds the 10 MB maximum limit.' });
        return;
      }
      res.status(400).json({ message: err.message || 'Invalid file upload payload.' });
      return;
    }
    next();
  });
}

function handlePlayerPhotoUpload(req: Request, res: Response, next: NextFunction) {
  playerPhotoUpload.single('file')(req, res, (err: any) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ message: 'Player photo exceeds the 5 MB maximum limit.' });
        return;
      }
      res.status(400).json({ message: err.message || 'Invalid player photo upload payload.' });
      return;
    }
    next();
  });
}

function getFileExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

function validateFileSpec(params: {
  purpose: StoredFilePurpose;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): string | null {
  const cleanName = params.fileName.trim();
  const mime = params.mimeType.toLowerCase().trim();
  const ext = getFileExtension(cleanName);
  if (!cleanName) return 'File name is required.';
  if (params.sizeBytes <= 0) return 'Uploaded file cannot be empty.';
  if (params.sizeBytes > MAX_UPLOAD_BYTES) return 'File size exceeds the 10 MB maximum limit.';

  if (params.purpose === 'PAYMENT_PROOF') {
    if (!ALLOWED_PAYMENT_MIMES.has(mime) && !ALLOWED_PAYMENT_EXTS.includes(ext)) {
      return 'Payment proof must be JPG, JPEG, PNG, WebP, or PDF.';
    }
  } else {
    if (!ALLOWED_VERIFICATION_MIMES.has(mime) && !ALLOWED_VERIFICATION_EXTS.includes(ext)) {
      return 'Verification document must be PDF, JPG, JPEG, PNG, WebP, DOC, or DOCX.';
    }
  }
  return null;
}

function resolveMimeType(fileName: string, rawMime: string): string {
  const m = rawMime.toLowerCase().trim();
  if (m && m !== 'application/octet-stream') return m;
  const ext = getFileExtension(fileName);
  switch (ext) {
    case '.pdf':
      return 'application/pdf';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.webp':
      return 'image/webp';
    case '.doc':
      return 'application/msword';
    case '.docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    default:
      return m || 'application/octet-stream';
  }
}

async function createStoredFileFromRequest(params: {
  req: AuthenticatedRequest;
  purpose: StoredFilePurpose;
  tournamentId?: string | null;
  registrationId?: string | null;
}): Promise<{ doc: any; meta: IStoredDocMeta } | { error: string; status: number }> {
  const { req, purpose, tournamentId, registrationId } = params;
  const uploadedFile = (req as any).file as Express.Multer.File | undefined;

  let fileName = '';
  let mimeType = '';
  let fileBuffer: Buffer | null = null;
  let sizeBytes = 0;
  let source: StoredFileSource = 'DEVICE';
  let driveFileId = '';
  let driveWebViewLink = '';

  if (uploadedFile) {
    fileName = sanitizeText(uploadedFile.originalname, 240) || 'document';
    mimeType = resolveMimeType(fileName, uploadedFile.mimetype || '');
    fileBuffer = uploadedFile.buffer;
    sizeBytes = uploadedFile.size;
    source = req.body?.source === 'GOOGLE_DRIVE' ? 'GOOGLE_DRIVE' : 'DEVICE';
    driveFileId = sanitizeText(req.body?.driveFileId, 200);
    driveWebViewLink = sanitizeText(req.body?.driveWebViewLink, 400);
  } else if (typeof req.body?.dataBase64 === 'string' && req.body.dataBase64.trim()) {
    const rawB64 = req.body.dataBase64.includes(',')
      ? req.body.dataBase64.split(',').pop() || ''
      : req.body.dataBase64;
    fileBuffer = Buffer.from(rawB64.trim(), 'base64');
    fileName = sanitizeText(req.body.fileName, 240) || 'document';
    mimeType = resolveMimeType(fileName, sanitizeText(req.body.mimeType, 120));
    sizeBytes = fileBuffer.length;
    source = req.body.source === 'GOOGLE_DRIVE' ? 'GOOGLE_DRIVE' : 'DEVICE';
    driveFileId = sanitizeText(req.body.driveFileId, 200);
    driveWebViewLink = sanitizeText(req.body.driveWebViewLink, 400);
  } else {
    return { error: 'No file content provided.', status: 400 };
  }

  const validationError = validateFileSpec({ purpose, fileName, mimeType, sizeBytes });
  if (validationError) {
    return { error: validationError, status: 400 };
  }

  let cloudinaryUrl = '';
  let cloudinaryPublicId = '';
  let fallbackDataBase64 = '';
  if (isCloudinaryConfigured()) {
    try {
      const uploaded = await uploadBufferToCloudinary({
        buffer: fileBuffer,
        fileName,
        mimeType,
        folder: `maidanlive/${purpose.toLowerCase()}`,
      });
      cloudinaryUrl = uploaded.url;
      cloudinaryPublicId = uploaded.publicId;
    } catch (err: any) {
      console.warn('[Cloudinary] Upload failed, storing inline encrypted-db fallback:', err?.message);
      fallbackDataBase64 = fileBuffer.toString('base64');
    }
  } else {
    fallbackDataBase64 = fileBuffer.toString('base64');
  }

  const stored = await StoredFile.create({
    ownerUserId: req.user!._id,
    tournamentId:
      tournamentId && mongoose.Types.ObjectId.isValid(tournamentId)
        ? new mongoose.Types.ObjectId(tournamentId)
        : null,
    registrationId:
      registrationId && mongoose.Types.ObjectId.isValid(registrationId)
        ? new mongoose.Types.ObjectId(registrationId)
        : null,
    purpose,
    source,
    fileName,
    mimeType,
    sizeBytes,
    driveFileId,
    driveWebViewLink,
    cloudinaryUrl,
    cloudinaryPublicId,
    dataBase64: fallbackDataBase64,
  });

  const meta: IStoredDocMeta = {
    fileId: stored._id.toString(),
    fileName: stored.fileName,
    mimeType: stored.mimeType,
    sizeBytes: stored.sizeBytes,
    source: stored.source,
    driveFileId: stored.driveFileId || '',
    url: stored.cloudinaryUrl || '',
    cloudinaryPublicId: stored.cloudinaryPublicId || '',
    uploadedAt: stored.createdAt || new Date(),
  };

  return { doc: stored, meta };
}

async function sendStoredFileResponse(
  res: Response,
  file: {
    fileName?: string;
    mimeType?: string;
    cloudinaryUrl?: string;
    dataBase64?: string;
  },
  isDownload: boolean
): Promise<void> {
  const disposition = isDownload ? 'attachment' : 'inline';
  const safeName = (file.fileName || 'document').replace(/["\r\n]/g, '_');

  let buffer: Buffer;
  if (file.cloudinaryUrl) {
    const upstream = await fetch(file.cloudinaryUrl);
    if (!upstream.ok) {
      res.status(502).json({ message: 'Failed to retrieve file from Cloudinary.' });
      return;
    }
    buffer = Buffer.from(await upstream.arrayBuffer());
  } else if (file.dataBase64) {
    buffer = Buffer.from(file.dataBase64, 'base64');
  } else {
    res.status(404).json({ message: 'File content is unavailable.' });
    return;
  }

  res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
  res.setHeader('Content-Length', String(buffer.length));
  res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
  res.setHeader('Cache-Control', 'private, no-store');
  res.send(buffer);
}

function resolveTournamentPaymentConfig(tournament: any): {
  paymentType: 'NONE' | 'ENTRY_FEE' | 'SECURITY_DEPOSIT';
  amount: number;
} {
  const mode = tournament?.paymentMode;
  if (mode === 'SECURITY_DEPOSIT') {
    const amt = Math.max(0, Number(tournament?.securityDepositAmount) || 0);
    return amt > 0 ? { paymentType: 'SECURITY_DEPOSIT', amount: amt } : { paymentType: 'NONE', amount: 0 };
  }
  if (mode === 'ENTRY_FEE') {
    const amt = Math.max(0, Number(tournament?.registrationFee) || 0);
    return amt > 0 ? { paymentType: 'ENTRY_FEE', amount: amt } : { paymentType: 'NONE', amount: 0 };
  }
  if (mode === 'NONE') {
    return { paymentType: 'NONE', amount: 0 };
  }
  const legacyFee = Math.max(0, Number(tournament?.registrationFee) || 0);
  return legacyFee > 0
    ? { paymentType: 'ENTRY_FEE', amount: legacyFee }
    : { paymentType: 'NONE', amount: 0 };
}

function computeIsMinorFromDob(dob: string): boolean {
  if (!dob) return false;
  const parsed = new Date(dob);
  if (isNaN(parsed.getTime())) return false;
  const ageYears = (Date.now() - parsed.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  return ageYears < 18;
}

function normalizeAndValidateRoster(
  rawRoster: unknown,
  sportType?: string | null
): { roster: IRosterPlayerEntry[] } | { error: string } {
  const list = Array.isArray(rawRoster) ? rawRoster : [];
  const limits = getSportSquadLimits(sportType || 'Cricket');
  const roster: IRosterPlayerEntry[] = [];
  const seenNames = new Set<string>();
  const seenJerseys = new Set<number>();
  const seenPlayerIds = new Set<string>();

  for (const item of list) {
    const pName = sanitizeText((item as any)?.name, 120);
    if (!pName) continue;
    const normalizedName = pName.toLowerCase();
    if (seenNames.has(normalizedName)) {
      return { error: `Duplicate player name "${pName}" is not allowed in the same roster.` };
    }
    seenNames.add(normalizedName);

    const uniquePlayerId = sanitizeText((item as any)?.uniquePlayerId, 40).toUpperCase();
    if (uniquePlayerId) {
      if (seenPlayerIds.has(uniquePlayerId)) {
        return { error: `Duplicate Player ID "${uniquePlayerId}" is not allowed in the same roster.` };
      }
      seenPlayerIds.add(uniquePlayerId);
    }

    const rawJersey = (item as any)?.jerseyNumber;
    const jerseyNumber =
      rawJersey !== undefined && rawJersey !== null && rawJersey !== '' && Number.isFinite(Number(rawJersey))
        ? Math.max(0, Math.min(999, Number(rawJersey)))
        : null;
    if (jerseyNumber !== null) {
      if (seenJerseys.has(jerseyNumber)) {
        return { error: `Duplicate jersey number #${jerseyNumber} is not allowed in the same roster.` };
      }
      seenJerseys.add(jerseyNumber);
    }

    const dob = sanitizeText((item as any)?.dateOfBirth, 30);
    const isMinor =
      typeof (item as any)?.isMinor === 'boolean'
        ? (item as any).isMinor
        : computeIsMinorFromDob(dob);
    const guardianName = sanitizeText((item as any)?.guardianName, 120);
    const guardianPhone = sanitizeText((item as any)?.guardianPhone, 30);
    const guardianConsent = Boolean((item as any)?.guardianConsent);

    if (isMinor && (!guardianName || !guardianPhone || !guardianConsent)) {
      return {
        error: `Player "${pName}" is a minor (under 18). Guardian name, phone, and consent are required.`,
      };
    }

    const avatarUrl = sanitizeImageUrl((item as any)?.avatarUrl);
    const avatarPublicId = avatarUrl ? sanitizeText((item as any)?.avatarPublicId, 260) : '';
    const rawSource = String((item as any)?.sourceType || '').toUpperCase();
    const sourceType: 'TEAM_MEMBER' | 'PLAYER_ID' | 'MANUAL' =
      rawSource === 'TEAM_MEMBER' || rawSource === 'PLAYER_ID' ? rawSource : 'MANUAL';
    const userId =
      (item as any)?.userId && mongoose.Types.ObjectId.isValid(String((item as any).userId))
        ? String((item as any).userId)
        : '';
    const phone = sanitizeText((item as any)?.phone, 30);

    roster.push({
      userId,
      uniquePlayerId,
      phone,
      sourceType,
      name: pName,
      role: sanitizeText((item as any)?.role, 80),
      jerseyNumber,
      avatarUrl,
      avatarPublicId,
      dateOfBirth: dob,
      isMinor,
      guardianName,
      guardianPhone,
      guardianConsent,
    });
  }

  if (roster.length > limits.maxSquadSize) {
    return {
      error: `Maximum squad size for ${sportType || 'this sport'} is ${limits.maxSquadSize} players (${limits.playingOnField} ${limits.unitLabel}).`,
    };
  }

  return { roster };
}

async function findDuplicateTournamentPlayerIds(params: {
  tournamentId: string;
  roster: IRosterPlayerEntry[];
  excludeRegistrationId?: string;
}): Promise<{ uniquePlayerId: string; conflictingTeamName: string } | null> {
  const incomingIds = new Set(
    params.roster
      .map((p) => String(p.uniquePlayerId || '').trim().toUpperCase())
      .filter(Boolean)
  );
  if (incomingIds.size === 0) return null;

  const query: Record<string, unknown> = {
    tournamentId: params.tournamentId,
    status: { $in: ['PENDING', 'PENDING_REAPPROVAL', 'APPROVED'] },
  };
  if (params.excludeRegistrationId && mongoose.Types.ObjectId.isValid(params.excludeRegistrationId)) {
    query._id = { $ne: params.excludeRegistrationId };
  }

  const activeRegs: any[] = await TournamentRegistration.find(query)
    .select('teamName roster')
    .lean();

  for (const reg of activeRegs) {
    const rList = Array.isArray(reg.roster) ? reg.roster : [];
    for (const member of rList) {
      const mId = String(member?.uniquePlayerId || '').trim().toUpperCase();
      if (mId && incomingIds.has(mId)) {
        return {
          uniquePlayerId: mId,
          conflictingTeamName: reg.teamName || 'another registered team',
        };
      }
    }
  }
  return null;
}

function stripPrivateRegistrationFields(reg: any) {
  const copy = { ...reg };
  delete copy.verificationDocUrl;
  delete copy.verificationDocId;
  delete copy.verificationDocMeta;
  delete copy.verificationNotes;
  delete copy.paymentProofFileId;
  delete copy.paymentProofMeta;
  delete copy.previousApprovalSnapshot;
  delete copy.captainPhone;
  delete copy.captainEmail;
  delete copy.lastUpdatedFields;
  delete copy.hasUnverifiedUpdates;
  delete copy.lastUpdatedAt;
  delete copy.editHistory;
  if (Array.isArray(copy.roster)) {
    copy.roster = copy.roster.map((p: any) => ({
      name: p?.name || '',
      role: p?.role || '',
      jerseyNumber: p?.jerseyNumber ?? null,
      avatarUrl: p?.avatarUrl || '',
      uniquePlayerId: p?.uniquePlayerId || '',
      sourceType: p?.sourceType || 'MANUAL',
    }));
  }
  return copy;
}

// ==================== V1 LIVE STREAMS & MATCHES ====================
router.use('/live-streams', liveStreamRoutes);
router.use('/live-streams', scoreRoutes);

// Tournament Matches alias routes + score + provider switching
router.use('/matches', liveStreamRoutes);
router.use('/matches', scoreRoutes);

function timingSafeEqualString(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isLoopbackClientIp(rawIp: unknown): boolean {
  const ip = String(rawIp || '').trim().toLowerCase();
  if (!ip) return false;
  return (
    ip === '127.0.0.1' ||
    ip === '::1' ||
    ip === '::ffff:127.0.0.1' ||
    ip === 'localhost'
  );
}

function verifyCameraStreamKey(cam: any, suppliedKey: string): boolean {
  if (!cam || !suppliedKey) return false;
  if (cam.mediamtxStreamKeyHash && verifyScopedToken(suppliedKey, cam.mediamtxStreamKeyHash)) {
    return true;
  }
  if (cam.mediamtxStreamKeyEnc) {
    const plain = decryptObsSecret(cam.mediamtxStreamKeyEnc);
    if (plain && timingSafeEqualString(suppliedKey, plain)) {
      return true;
    }
  }
  return false;
}

// ==================== MEDIAMTX PUBLISH AUTH WEBHOOK ====================
// Supports MediaMTX `authHTTPAddress` POST payload: { user, password, ip, action, path, protocol, id, query }
router.post('/mediamtx/auth', async (req: Request, res: Response) => {
  try {
    const action = String(req.body?.action || '').toLowerCase();
    const rawPathInput = String(req.body?.path || '').replace(/^\/+/, '').trim();
    const [rawPathOnly, inlinePathQuery = ''] = rawPathInput.split('?');
    const rawPath = (rawPathOnly || '').trim();
    const rawQuery = String(req.body?.query || inlinePathQuery || '');
    const clientIp = req.body?.ip || req.ip || '';

    if (action === 'api' || action === 'metrics') {
      res.status(200).json({ ok: true });
      return;
    }

    const suppliedKey =
      extractKeyFromQueryString(rawQuery) || String(req.body?.password || '').trim();

    // Check per-camera Larix/MediaMTX path first when path is present
    const cam = rawPath
      ? await BroadcastCamera.findOne({ mediamtxStreamPath: rawPath }).select(
          '+mediamtxStreamKeyEnc +mediamtxStreamKeyHash'
        )
      : null;

    if (cam) {
      if (action === 'read' || action === 'playback') {
        // Local OBS pulls via loopback or any OBS with valid scoped key
        if (!cam.enabled || cam.mediamtxRevoked) {
          res.status(403).json({ ok: false, message: 'Camera stream is disabled or revoked.' });
          return;
        }
        if (isLoopbackClientIp(clientIp) || verifyCameraStreamKey(cam, suppliedKey)) {
          res.status(200).json({ ok: true, cameraId: cam.cameraId, matchId: String(cam.matchId) });
          return;
        }
        res.status(403).json({ ok: false, message: 'Unauthorized read on private camera stream.' });
        return;
      }

      if (!cam.enabled) {
        res.status(403).json({ ok: false, message: 'Camera is disabled for this match.' });
        return;
      }
      if (cam.mediamtxRevoked) {
        res.status(403).json({ ok: false, message: 'Camera stream key has been revoked.' });
        return;
      }
      if (cam.sourceType !== 'mediamtx') {
        res.status(403).json({ ok: false, message: 'Camera is not configured for MediaMTX ingest.' });
        return;
      }
      if (!suppliedKey || !verifyCameraStreamKey(cam, suppliedKey)) {
        res.status(403).json({ ok: false, message: 'Invalid Larix/MediaMTX stream key.' });
        return;
      }

      // Enforce match isolation and prevent publishing to an ended match
      const matchStream = await LiveStream.findById(cam.matchId).select('status').lean();
      if (!matchStream || matchStream.status === 'ENDED') {
        res.status(403).json({
          ok: false,
          message: 'Cannot publish camera feed: target match is missing or already ended.',
        });
        return;
      }

      if (action === 'publish') {
        const profile = await ObsControllerProfile.findOne({ matchId: cam.matchId }).lean();
        const isLiveInObs = Boolean(
          profile?.connectionStatus === 'CONNECTED' &&
            (profile.activeCameraId === cam.cameraId ||
              (Array.isArray(profile.activeCameraIds) && profile.activeCameraIds.includes(cam.cameraId)) ||
              (cam.obsSceneName && profile.activeObsScene === cam.obsSceneName))
        );
        cam.mediamtxPublisherConnected = true;
        cam.mediamtxLastConnectedAt = new Date();
        cam.mediamtxDisconnectedAt = null;
        cam.lastHeartbeatAt = new Date();
        cam.lastError = '';
        cam.status = isLiveInObs ? 'ACTIVE' : 'CONNECTED';
        await cam.save();

        emitBroadcastStudioEvent(String(cam.matchId), 'obs:camera_status', {
          matchId: String(cam.matchId),
          cameraId: cam.cameraId,
          status: cam.status,
          sourceType: cam.sourceType,
          mediamtxPublisherConnected: true,
        });
        await emitFullStudioState(String(cam.matchId));
      }

      res.status(200).json({ ok: true, cameraId: cam.cameraId, matchId: String(cam.matchId) });
      return;
    }

    // Legacy LiveStream fallback: allow public playback/read when not a private camera stream
    if (action === 'read' || action === 'playback') {
      res.status(200).json({ ok: true });
      return;
    }

    if (!rawPath) {
      res.status(401).json({ ok: false, message: 'Missing MediaMTX stream path.' });
      return;
    }

    if (!suppliedKey) {
      res.status(401).json({ ok: false, message: 'Missing MediaMTX stream key.' });
      return;
    }

    const stream = await LiveStream.findOne({ mediamtxStreamPath: rawPath }).select(
      '+mediamtxStreamKey'
    );
    if (!stream || !stream.mediamtxStreamKey || !timingSafeEqualString(stream.mediamtxStreamKey, suppliedKey)) {
      res.status(403).json({ ok: false, message: 'Invalid MediaMTX stream key or path.' });
      return;
    }

    if (action === 'publish') {
      stream.mediamtxPublishStatus = 'PUBLISHING';
      stream.streamHealth = {
        ok: true,
        status: 'PUBLISHING',
        checkedAt: new Date(),
        latencyMs: 0,
        detail: 'RTMP encoder authenticated and publishing to MediaMTX.',
      };
      await stream.save();

      const healthPayload = {
        streamId: stream._id.toString(),
        provider: 'mediamtx',
        mediamtxPublishStatus: stream.mediamtxPublishStatus,
        streamHealth: stream.streamHealth,
      };
      emitStreamEvent(stream._id.toString(), 'mediamtx:status_changed', healthPayload);
      emitStreamEvent(stream._id.toString(), 'stream:health_updated', healthPayload);
    }

    res.status(200).json({ ok: true, streamId: stream._id.toString() });
  } catch (err) {
    console.error('[MediaMTX Auth] Error:', err);
    res.status(500).json({ ok: false, message: 'MediaMTX auth validation error.' });
  }
});

// ==================== MEDIAMTX STATUS & HEALTH WEBHOOK ====================
// Receives MediaMTX lifecycle events (ready / not_ready / publish / unpublish / error)
router.post('/mediamtx/webhook', async (req: Request, res: Response) => {
  try {
    const rawPathInput = String(req.body?.path || req.body?.streamPath || '').replace(/^\/+/, '').trim();
    const [rawPathOnly, inlinePathQuery = ''] = rawPathInput.split('?');
    const rawPath = (rawPathOnly || '').trim();
    const rawStreamId = String(req.body?.streamId || '').trim();
    const rawEvent = String(req.body?.event || req.body?.action || '').toLowerCase().trim();
    const rawQuery = String(req.body?.query || inlinePathQuery || '');
    const suppliedKey =
      extractKeyFromQueryString(rawQuery) ||
      String(req.body?.streamKey || req.body?.key || req.body?.password || '').trim();
    const configuredSecret = process.env.MEDIAMTX_WEBHOOK_SECRET?.trim() || '';
    const suppliedSecret = String(req.headers['x-mediamtx-secret'] || '').trim();
    const secretMatches = Boolean(
      configuredSecret && suppliedSecret && timingSafeEqualString(configuredSecret, suppliedSecret)
    );

    if (!rawPath && !rawStreamId) {
      res.status(400).json({ ok: false, message: 'MediaMTX stream path or streamId is required.' });
      return;
    }

    // 1. Check per-camera Larix/MediaMTX camera path
    if (!rawStreamId && rawPath) {
      const cam = await BroadcastCamera.findOne({ mediamtxStreamPath: rawPath }).select(
        '+mediamtxStreamKeyEnc +mediamtxStreamKeyHash'
      );
      if (cam) {
        if (!secretMatches && !verifyCameraStreamKey(cam, suppliedKey)) {
          res.status(403).json({ ok: false, message: 'Invalid MediaMTX webhook credentials.' });
          return;
        }
        const detail = sanitizeText(req.body?.detail || req.body?.message, 300);
        if (rawEvent === 'publish' || rawEvent === 'ready' || rawEvent === 'publishing') {
          const profile = await ObsControllerProfile.findOne({ matchId: cam.matchId }).lean();
          const isLiveInObs = Boolean(
            profile?.connectionStatus === 'CONNECTED' &&
              (profile.activeCameraId === cam.cameraId ||
                (Array.isArray(profile.activeCameraIds) && profile.activeCameraIds.includes(cam.cameraId)) ||
                (cam.obsSceneName && profile.activeObsScene === cam.obsSceneName))
          );
          cam.mediamtxPublisherConnected = true;
          cam.mediamtxLastConnectedAt = new Date();
          cam.mediamtxDisconnectedAt = null;
          cam.lastHeartbeatAt = new Date();
          cam.lastError = '';
          cam.status = isLiveInObs ? 'ACTIVE' : 'CONNECTED';
        } else if (rawEvent === 'error' || rawEvent === 'failed') {
          cam.mediamtxPublisherConnected = false;
          cam.status = 'ERROR';
          cam.lastError = detail || 'MediaMTX reported a camera stream error.';
        } else {
          cam.mediamtxPublisherConnected = false;
          cam.mediamtxDisconnectedAt = new Date();
          cam.status = 'DISCONNECTED';
          if (detail) cam.lastError = detail;
        }
        await cam.save();

        const camPayload = {
          matchId: String(cam.matchId),
          cameraId: cam.cameraId,
          status: cam.status,
          sourceType: cam.sourceType,
          mediamtxPublisherConnected: cam.mediamtxPublisherConnected,
          lastError: cam.lastError,
        };
        emitBroadcastStudioEvent(String(cam.matchId), 'obs:camera_status', camPayload);
        await emitFullStudioState(String(cam.matchId));
        res.status(200).json({ ok: true, ...camPayload });
        return;
      }
    }

    // 2. Fallback: LiveStream broadcast path
    const queryFilter = rawStreamId && mongoose.Types.ObjectId.isValid(rawStreamId)
      ? { _id: rawStreamId }
      : { mediamtxStreamPath: rawPath };
    const stream = await LiveStream.findOne(queryFilter).select('+mediamtxStreamKey');
    if (!stream) {
      res.status(404).json({ ok: false, message: 'Matching live stream not found.' });
      return;
    }

    const keyMatches = Boolean(
      stream.mediamtxStreamKey && suppliedKey && timingSafeEqualString(stream.mediamtxStreamKey, suppliedKey)
    );
    if (!secretMatches && !keyMatches) {
      res.status(403).json({ ok: false, message: 'Invalid MediaMTX webhook credentials.' });
      return;
    }

    let publishStatus: 'PUBLISHING' | 'OFFLINE' | 'ERROR' = 'OFFLINE';
    let ok = false;
    let detail = sanitizeText(req.body?.detail || req.body?.message, 300);

    if (rawEvent === 'publish' || rawEvent === 'ready' || rawEvent === 'publishing') {
      publishStatus = 'PUBLISHING';
      ok = true;
      if (!detail) detail = 'MediaMTX ingest active and stream ready for playback.';
    } else if (rawEvent === 'error' || rawEvent === 'failed') {
      publishStatus = 'ERROR';
      ok = false;
      if (!detail) detail = 'MediaMTX ingest reported a stream error.';
    } else {
      publishStatus = 'OFFLINE';
      ok = false;
      if (!detail) detail = 'MediaMTX publisher disconnected.';
    }

    const latencyMs = Number.isFinite(Number(req.body?.latencyMs))
      ? Math.max(0, Number(req.body.latencyMs))
      : stream.streamHealth?.latencyMs || 0;

    stream.mediamtxPublishStatus = publishStatus;
    stream.streamHealth = {
      ok,
      status: publishStatus,
      checkedAt: new Date(),
      latencyMs,
      detail,
    };
    await stream.save();

    const healthPayload = {
      streamId: stream._id.toString(),
      provider: 'mediamtx',
      mediamtxPublishStatus: stream.mediamtxPublishStatus,
      streamHealth: stream.streamHealth,
      latencyMs,
      checkedAt: stream.streamHealth.checkedAt,
    };
    emitStreamEvent(stream._id.toString(), 'mediamtx:status_changed', healthPayload);
    emitStreamEvent(stream._id.toString(), 'stream:health_updated', healthPayload);

    res.status(200).json({ ok: true, ...healthPayload });
  } catch (err) {
    console.error('[MediaMTX Webhook] Error:', err);
    res.status(500).json({ ok: false, message: 'Failed to process MediaMTX status event.' });
  }
});

// ==================== ADMIN DIAGNOSTICS & RETRY MONGODB ====================
router.get(
  '/admin/diagnostics',
  authenticate,
  requireAdminPortal,
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const diagnostics = await getDatabaseDiagnostics();
      const mtxEnv = getMediaMTXEnvConfig();
      res.json({
        database: diagnostics,
        mediamtx: {
          rtmpBase: mtxEnv.rtmpBase,
          srtBase: mtxEnv.srtBase,
          hlsBase: mtxEnv.hlsBase,
          webrtcBase: mtxEnv.webrtcBase,
          obsRtmpBase: mtxEnv.obsRtmpBase,
          obsSrtBase: mtxEnv.obsSrtBase,
          apiConfigured: Boolean(process.env.MEDIAMTX_API_URL),
        },
        nodeVersion: process.version,
        uptimeSeconds: Math.floor(process.uptime()),
      });
    } catch (err) {
      console.error('[Diagnostics] Error:', err);
      res.status(500).json({ message: 'Failed to read system diagnostics.' });
    }
  }
);

router.post(
  '/admin/diagnostics/retry-mongo',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const result = await retryMongoConnection();
      await recordActivity(
        req.user!,
        'RETRY_MONGODB_CONNECTION',
        'Database',
        'engine',
        `Retry MongoDB -> ${result.engine} (${result.ok ? 'connected' : 'fallback'})`
      );
      res.json(result);
    } catch (err) {
      console.error('[Diagnostics] Retry Mongo error:', err);
      res.status(500).json({ message: 'Failed to retry MongoDB connection.' });
    }
  }
);

// ==================== SECURE DOCUMENT UPLOAD & RBAC DOWNLOAD ====================
router.post(
  '/documents/upload',
  authenticate,
  handleSingleUpload,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const purpose: StoredFilePurpose =
        req.body?.purpose === 'PAYMENT_PROOF' ? 'PAYMENT_PROOF' : 'VERIFICATION_DOC';
      const tournamentId =
        typeof req.body?.tournamentId === 'string' &&
        mongoose.Types.ObjectId.isValid(req.body.tournamentId)
          ? req.body.tournamentId
          : null;
      const registrationId =
        typeof req.body?.registrationId === 'string' &&
        mongoose.Types.ObjectId.isValid(req.body.registrationId)
          ? req.body.registrationId
          : null;

      const result = await createStoredFileFromRequest({
        req,
        purpose,
        tournamentId,
        registrationId,
      });
      if ('error' in result) {
        res.status(result.status).json({ message: result.error });
        return;
      }

      res.status(201).json({
        file: {
          id: result.doc._id.toString(),
          ...result.meta,
        },
      });
    } catch (err) {
      console.error('[Documents] Upload error:', err);
      res.status(500).json({ message: 'Failed to upload document.' });
    }
  }
);

// ==================== PLAYER PHOTO UPLOAD (CLOUDINARY) ====================
router.post(
  '/players/photo',
  authenticate,
  handlePlayerPhotoUpload,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uploadedFile = (req as any).file as Express.Multer.File | undefined;
      if (!uploadedFile) {
        res.status(400).json({ message: 'Player photo file is required.' });
        return;
      }

      const fileName = sanitizeText(uploadedFile.originalname, 240) || 'player.webp';
      const ext = getFileExtension(fileName);
      const mime = resolveMimeType(fileName, uploadedFile.mimetype || '');
      if (uploadedFile.size <= 0) {
        res.status(400).json({ message: 'Uploaded photo cannot be empty.' });
        return;
      }
      if (uploadedFile.size > MAX_PLAYER_PHOTO_BYTES) {
        res.status(400).json({ message: 'Player photo exceeds the 5 MB maximum limit.' });
        return;
      }
      if (!ALLOWED_PLAYER_PHOTO_MIMES.has(mime) || (ext && !ALLOWED_PLAYER_PHOTO_EXTS.includes(ext))) {
        res.status(400).json({ message: 'Player photo must be JPG, JPEG, PNG, or WebP.' });
        return;
      }

      if (!isCloudinaryConfigured()) {
        res.status(503).json({
          message:
            'Cloudinary is not configured. Please add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET (or CLOUDINARY_URL) in Secrets.',
        });
        return;
      }

      const uploaded = await uploadBufferToCloudinary({
        buffer: uploadedFile.buffer,
        fileName,
        mimeType: mime,
        folder: 'maidanlive/players',
      });

      res.status(201).json({
        url: uploaded.url,
        publicId: uploaded.publicId,
        bytes: uploaded.bytes,
      });
    } catch (err: any) {
      console.error('[PlayerPhoto] Upload error:', err);
      res.status(502).json({ message: err?.message || 'Failed to upload player photo.' });
    }
  }
);

router.get(
  '/documents/:fileId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { fileId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(fileId)) {
        res.status(400).json({ message: 'Invalid document ID.' });
        return;
      }

      const file = await StoredFile.findById(fileId).select('+dataBase64').lean();
      if (!file || (!file.cloudinaryUrl && !file.dataBase64)) {
        res.status(404).json({ message: 'Document not found.' });
        return;
      }

      const isOwner = file.ownerUserId?.toString() === req.user!._id.toString();
      let isAuthorizedAdmin = false;
      if (['SUPER_ADMIN', 'ADMIN'].includes(req.user!.role)) {
        isAuthorizedAdmin = true;
      } else if (
        file.isRestricted &&
        ((await hasGranularPermission(req.user!, 'players:verify')) ||
          (await hasGranularPermission(req.user!, 'academies:verify')))
      ) {
        isAuthorizedAdmin = true;
      } else if (!file.isRestricted && req.user!.role === 'TOURNAMENT_ORGANIZER' && file.tournamentId) {
        isAuthorizedAdmin = await canManageTournament(req.user!, file.tournamentId.toString());
      }

      if (!isOwner && !isAuthorizedAdmin) {
        res.status(403).json({ message: 'Forbidden: You are not authorized to access this document.' });
        return;
      }

      if (file.isRestricted && isAuthorizedAdmin && !isOwner) {
        await recordVerificationAudit({
          entityType: 'RESTRICTED_DOC',
          entityId: file._id.toString(),
          action: 'VIEW_RESTRICTED_DOCUMENT',
          actor: req.user!,
          remarks: `Accessed restricted ${file.purpose} (${file.fileName})`,
        });
      }

      await sendStoredFileResponse(res, file, req.query.download === '1');
    } catch (err) {
      console.error('[Documents] Fetch error:', err);
      res.status(500).json({ message: 'Failed to retrieve document.' });
    }
  }
);

// ==================== COMMUNITY TOURNAMENT CREATION & ADMIN VERIFICATION ====================
function getTournamentCreationFeeConfig() {
  const raw = (process.env.TOURNAMENT_CREATE_FEE ?? process.env.VITE_TOURNAMENT_CREATE_FEE ?? '').trim();
  const parsed = raw ? Number(raw) : 0;
  const feeAmount = Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : 0;
  const currency = (process.env.TOURNAMENT_CREATE_FEE_CURRENCY || 'INR').trim() || 'INR';
  const paymentInfo = sanitizeText(process.env.TOURNAMENT_CREATE_FEE_PAYMENT_INFO || '', 600);
  return {
    feeEnabled: feeAmount > 0,
    feeAmount,
    currency,
    paymentInfo,
    refundableOnVerification: true,
  };
}

function serializeTournamentApplication(
  t: any,
  options: { includeAdminDiffs?: boolean } = {}
) {
  if (!t) return null;
  const includeAdminDiffs = options.includeAdminDiffs !== false;
  const id = t._id ? t._id.toString() : t.id || '';
  const out: Record<string, any> = {
    ...t,
    id,
    approvalStatus: t.approvalStatus || 'APPROVED',
    isSubmittedByUser: Boolean(t.isSubmittedByUser),
    applicantUserId: t.applicantUserId ? String(t.applicantUserId) : null,
    publisherUserId: (t.applicantUserId ? String(t.applicantUserId) : '') || (t.createdBy ? String(t.createdBy) : '') || null,
    applicantName: t.applicantName || t.organizerName || '',
    applicantEmail: t.applicantEmail || '',
    applicantPhone: t.applicantPhone || '',
    aadhaarInputMode: t.aadhaarInputMode || '',
    aadhaarDocFileId: t.aadhaarDocFileId ? String(t.aadhaarDocFileId) : null,
    aadhaarDocMeta: t.aadhaarDocMeta || null,
    aadhaarDriveLink: t.aadhaarDriveLink || '',
    creationFeeAmount: Number(t.creationFeeAmount) || 0,
    creationFeeCurrency: t.creationFeeCurrency || 'INR',
    creationFeeRefundable: Boolean(t.creationFeeRefundable),
    creationFeePaymentStatus: t.creationFeePaymentStatus || 'NOT_REQUIRED',
    creationFeeRefundStatus: t.creationFeeRefundStatus || 'NOT_APPLICABLE',
    creationFeeProofFileId: t.creationFeeProofFileId ? String(t.creationFeeProofFileId) : null,
    creationFeeProofMeta: t.creationFeeProofMeta || null,
    creationFeeProofLink: t.creationFeeProofLink || '',
    creationFeePaymentRef: t.creationFeePaymentRef || '',
    reviewedByName: t.reviewedByName || '',
    reviewedAt: t.reviewedAt || null,
    rejectionReason: t.rejectionReason || '',
    reviewNotes: t.reviewNotes || '',
    statusOverrideMode: t.statusOverrideMode || 'AUTO',
    statusOverrideReason: t.statusOverrideReason || '',
    statusChangedByName: t.statusChangedByName || '',
    statusChangedAt: t.statusChangedAt || null,
    statusHistory: Array.isArray(t.statusHistory) ? t.statusHistory : [],
    galleryImages: Array.isArray(t.galleryImages) ? t.galleryImages : [],
    customAwardFields: Array.isArray(t.customAwardFields) ? t.customAwardFields : [],
  };
  if (!includeAdminDiffs) {
    delete out.lastUpdatedFields;
  }
  return out;
}

router.get('/tournaments/creation-config', (_req: Request, res: Response) => {
  res.json(getTournamentCreationFeeConfig());
});

router.post(
  '/tournaments/apply',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const isAdminCaller = Boolean(
        req.user && ADMIN_PORTAL_ROLES.includes(req.user.role) && req.authPortal === 'admin'
      );
      if (!isAdminCaller) {
        const completedPlayer = await findCompletedPlayerProfile(req.user?._id);
        if (!completedPlayer) {
          res.status(412).json({
            code: 'PLAYER_ID_REQUIRED',
            message: 'Complete your Player ID registration before creating a tournament.',
          });
          return;
        }
      }
      const name = sanitizeText(req.body.name, 160);
      if (!name || name.length < 3) {
        res.status(400).json({ message: 'Tournament name must be at least 3 characters.' });
        return;
      }

      const VALID_SPORTS = ['Cricket', 'Kabaddi', 'Football', 'Volleyball', 'Other'];
      const VALID_FORMATS = ['KNOCKOUT', 'LEAGUE', 'GROUP_STAGE', 'GROUP_KNOCKOUT'];
      const sportType = VALID_SPORTS.includes(req.body.sportType) ? req.body.sportType : 'Cricket';
      const format = VALID_FORMATS.includes(req.body.format) ? req.body.format : 'KNOCKOUT';
      const location = sanitizeText(req.body.location, 160);
      if (!location) {
        res.status(400).json({ message: 'Ground / city location is required.' });
        return;
      }

      const mapsCheck = sanitizeGoogleMapsUrl(req.body.googleMapsUrl);
      if (!mapsCheck.valid) {
        res.status(400).json({ message: 'Invalid Google Maps link.' });
        return;
      }

      const applicantPhone = sanitizeText(req.body.applicantPhone, 30);
      const digitCount = applicantPhone.replace(/\D/g, '').length;
      if (!applicantPhone || digitCount < 7) {
        res.status(400).json({
          message: 'A valid phone number is mandatory to apply for tournament creation.',
        });
        return;
      }

      // Mandatory Aadhaar verification (either uploaded StoredFile or valid http/https Drive link)
      let aadhaarDocFileId: mongoose.Types.ObjectId | null = null;
      let aadhaarDocMeta: IStoredDocMeta | null = null;
      const aadhaarLinkRes = sanitizeExternalUrl(req.body.aadhaarDriveLink, 600);
      if (!aadhaarLinkRes.valid) {
        res.status(400).json({
          message: 'Aadhaar Google Drive link must be a valid https:// or http:// URL.',
        });
        return;
      }

      if (req.body.aadhaarDocFileId && mongoose.Types.ObjectId.isValid(req.body.aadhaarDocFileId)) {
        const storedAadhaar = await StoredFile.findById(req.body.aadhaarDocFileId);
        if (!storedAadhaar || storedAadhaar.ownerUserId?.toString() !== req.user!._id.toString()) {
          res.status(400).json({ message: 'Uploaded Aadhaar document was not found or belongs to another user.' });
          return;
        }
        aadhaarDocFileId = storedAadhaar._id as mongoose.Types.ObjectId;
        aadhaarDocMeta = {
          fileId: storedAadhaar._id.toString(),
          fileName: storedAadhaar.fileName,
          mimeType: storedAadhaar.mimeType,
          sizeBytes: storedAadhaar.sizeBytes,
          source: storedAadhaar.source,
          driveFileId: storedAadhaar.driveFileId || '',
          url: storedAadhaar.cloudinaryUrl || '',
          cloudinaryPublicId: storedAadhaar.cloudinaryPublicId || '',
          uploadedAt: storedAadhaar.createdAt || new Date(),
        };
      }

      if (!aadhaarDocFileId && !aadhaarLinkRes.url) {
        res.status(400).json({
          message: 'Aadhaar Card upload or Google Drive link is mandatory.',
        });
        return;
      }

      const aadhaarInputMode: 'UPLOAD' | 'LINK' = aadhaarDocFileId ? 'UPLOAD' : 'LINK';

      // Server-authoritative .env tournament creation fee check
      const feeCfg = getTournamentCreationFeeConfig();
      let creationFeeProofFileId: mongoose.Types.ObjectId | null = null;
      let creationFeeProofMeta: IStoredDocMeta | null = null;
      const feeProofLinkRes = sanitizeExternalUrl(req.body.creationFeeProofLink, 600);
      if (!feeProofLinkRes.valid) {
        res.status(400).json({
          message: 'Payment proof link must be a valid https:// or http:// URL.',
        });
        return;
      }
      const creationFeePaymentRef = sanitizeText(req.body.creationFeePaymentRef, 200);

      if (feeCfg.feeEnabled) {
        if (
          req.body.creationFeeProofFileId &&
          mongoose.Types.ObjectId.isValid(req.body.creationFeeProofFileId)
        ) {
          const storedFeeProof = await StoredFile.findById(req.body.creationFeeProofFileId);
          if (
            !storedFeeProof ||
            storedFeeProof.ownerUserId?.toString() !== req.user!._id.toString()
          ) {
            res.status(400).json({
              message: 'Uploaded payment proof was not found or belongs to another user.',
            });
            return;
          }
          creationFeeProofFileId = storedFeeProof._id as mongoose.Types.ObjectId;
          creationFeeProofMeta = {
            fileId: storedFeeProof._id.toString(),
            fileName: storedFeeProof.fileName,
            mimeType: storedFeeProof.mimeType,
            sizeBytes: storedFeeProof.sizeBytes,
            source: storedFeeProof.source,
            driveFileId: storedFeeProof.driveFileId || '',
            url: storedFeeProof.cloudinaryUrl || '',
            cloudinaryPublicId: storedFeeProof.cloudinaryPublicId || '',
            uploadedAt: storedFeeProof.createdAt || new Date(),
          };
        }

        if (!creationFeeProofFileId && !feeProofLinkRes.url && !creationFeePaymentRef) {
          res.status(400).json({
            message: `Please upload payment proof or enter a transaction reference / Drive link for the ${feeCfg.currency} ${feeCfg.feeAmount} verification deposit (100% refundable after verification).`,
          });
          return;
        }
      }

      let venueId: mongoose.Types.ObjectId | null = null;
      if (req.body.venueId && mongoose.Types.ObjectId.isValid(req.body.venueId)) {
        const venue = await Venue.findById(req.body.venueId);
        if (venue) {
          venueId = venue._id as mongoose.Types.ObjectId;
        }
      }

      const payCfg = resolveTournamentPaymentInput(req.body);
      if (payCfg.error) {
        res.status(400).json({ message: payCfg.error });
        return;
      }

      const startDate = req.body.startDate ? new Date(req.body.startDate) : null;
      const endDate = req.body.endDate ? new Date(req.body.endDate) : null;
      const initialStatus = computeDateDrivenTournamentStatus(startDate, endDate) ?? 'UPCOMING';
      const coords = await resolveLocationCoordinates({
        location,
        googleMapsUrl: mapsCheck.url,
        latitude: req.body.latitude,
        longitude: req.body.longitude,
      });

      const tournament = await Tournament.create({
        name,
        sportType,
        format,
        logoUrl: sanitizeImageUrl(req.body.logoUrl),
        galleryImages: sanitizeTournamentGalleryImages(req.body.galleryImages),
        venueId,
        location,
        googleMapsUrl: mapsCheck.url,
        latitude: coords.latitude,
        longitude: coords.longitude,
        startDate,
        endDate,
        status: initialStatus,
        statusOverrideMode: 'AUTO',
        statusOverrideReason: computeDateDrivenTournamentStatus(startDate, endDate)
          ? 'Automatic date-based schedule'
          : '',
        statusChangedBy: req.user!._id,
        statusChangedByName: req.user!.name,
        statusChangedAt: new Date(),
        statusHistory: [
          {
            status: initialStatus,
            mode: 'AUTO',
            reason: 'Initial status on user tournament submission',
            actorId: req.user!._id,
            actorName: req.user!.name,
            changedAt: new Date(),
          },
        ],
        description: sanitizeText(req.body.description, 1500),
        rules: sanitizeText(req.body.rules, 2000),
        groupCount: Math.max(1, Math.min(8, Number(req.body.groupCount) || 2)),
        qualificationRules: sanitizeText(req.body.qualificationRules, 400),
        prizeMoney: sanitizeText(req.body.prizeMoney, 120),
        prizes: sanitizeTournamentPrizes(req.body.prizes) || {},
        customAwardFields: sanitizeCustomAwardFields(req.body.customAwardFields) || [],
        registrationOpen: req.body.registrationOpen !== false,
        requireRosterApproval: Boolean(req.body.requireRosterApproval),
        paymentMode: payCfg.paymentMode,
        registrationFee: payCfg.registrationFee,
        securityDepositAmount: payCfg.securityDepositAmount,
        refundPolicy: payCfg.refundPolicy,
        paymentInstructions: payCfg.paymentInstructions,
        organizerName: sanitizeText(req.body.organizerName, 120) || req.user!.name,
        season: sanitizeText(req.body.season, 60),
        isPublished: false,
        approvalStatus: 'PENDING_VERIFICATION',
        isSubmittedByUser: true,
        applicantUserId: req.user!._id,
        applicantName: sanitizeText(req.body.applicantName, 120) || req.user!.name,
        applicantEmail: req.user!.email,
        applicantPhone,
        aadhaarInputMode,
        aadhaarDocFileId,
        aadhaarDocMeta,
        aadhaarDriveLink: aadhaarLinkRes.url,
        creationFeeAmount: feeCfg.feeEnabled ? feeCfg.feeAmount : 0,
        creationFeeCurrency: feeCfg.currency,
        creationFeeRefundable: feeCfg.feeEnabled,
        creationFeePaymentStatus: feeCfg.feeEnabled
          ? creationFeeProofFileId || feeProofLinkRes.url || creationFeePaymentRef
            ? 'PROOF_SUBMITTED'
            : 'PENDING'
          : 'NOT_REQUIRED',
        creationFeeRefundStatus: feeCfg.feeEnabled ? 'HELD' : 'NOT_APPLICABLE',
        creationFeeProofFileId,
        creationFeeProofMeta,
        creationFeeProofLink: feeCfg.feeEnabled ? feeProofLinkRes.url : '',
        creationFeePaymentRef: feeCfg.feeEnabled ? creationFeePaymentRef : '',
        createdBy: req.user!._id,
        updatedBy: req.user!._id,
      });

      if (aadhaarDocFileId) {
        await StoredFile.updateOne(
          { _id: aadhaarDocFileId },
          { $set: { tournamentId: tournament._id } }
        );
      }
      if (creationFeeProofFileId) {
        await StoredFile.updateOne(
          { _id: creationFeeProofFileId },
          { $set: { tournamentId: tournament._id } }
        );
      }

      await recordActivity(
        req.user!,
        'SUBMIT_TOURNAMENT_APPLICATION',
        'Tournament',
        tournament._id.toString(),
        `${name} (Pending Admin Verification)`
      );

      await notifyTournamentAdminsAndOrganizers({
        type: 'TOURNAMENT_APPLICATION_SUBMITTED',
        title: `New Tournament Request · ${name}`,
        message: `${req.user!.name} (${applicantPhone}) applied to host "${name}" (${sportType}, ${location}). Review Aadhaar & verify to publish.`,
        entityType: 'Tournament',
        entityId: tournament._id.toString(),
        link: `/admin/tournaments?tab=applications&highlight=${tournament._id.toString()}`,
        dedupeKeyPrefix: `tour-app-${tournament._id.toString()}`,
        metadata: {
          tournamentId: tournament._id.toString(),
          view: 'applications',
        },
      });

      res.status(201).json({
        tournament: serializeTournamentApplication(tournament.toObject()),
        message: 'Tournament request submitted! It will go live publicly after admin verification.',
      });
    } catch (err) {
      console.error('[TournamentApply] Submit error:', err);
      res.status(500).json({ message: 'Failed to submit tournament application.' });
    }
  }
);

router.get(
  '/tournaments/my-applications',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const docs = await Tournament.find({
        $or: [
          { applicantUserId: req.user!._id },
          { isSubmittedByUser: true, createdBy: req.user!._id },
        ],
      })
        .select(
          '+applicantEmail +applicantPhone +aadhaarDocFileId +aadhaarDocMeta +aadhaarDriveLink +creationFeeProofFileId +creationFeeProofMeta +creationFeeProofLink +creationFeePaymentRef'
        )
        .sort({ createdAt: -1 })
        .lean();

      const syncedDocs = await syncTournamentStatuses(Tournament, docs as any[]);

      res.json({
        applications: syncedDocs.map((d) =>
          serializeTournamentApplication(d, { includeAdminDiffs: req.authPortal === 'admin' })
        ),
      });
    } catch (err) {
      console.error('[TournamentApply] My applications error:', err);
      res.status(500).json({ message: 'Failed to load your tournament applications.' });
    }
  }
);

router.get(
  '/tournaments/my-team-registrations',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = String(req.user!._id);
      const [pastRegs, createdTeams, memberships]: any[] = await Promise.all([
        TournamentRegistration.find({ captainUserId: uid })
          .select('tournamentId teamId teamName teamShortName teamLogoUrl city captainName captainPhone roster status createdAt')
          .sort({ createdAt: -1 })
          .limit(30)
          .lean(),
        Team.find({ createdBy: uid, status: { $nin: ['ARCHIVED', 'DELETED'] } })
          .select('name shortName logoUrl city captainName sportType status createdAt')
          .sort({ createdAt: -1 })
          .limit(30)
          .lean(),
        TeamMembership.find({ userId: uid, status: 'APPROVED' })
          .select('teamId roleInTeam permissions')
          .lean(),
      ]);

      const managedMemberTeamIds = memberships
        .filter((m: any) => {
          const role = String(m.roleInTeam || '').toUpperCase();
          return (
            ['CAPTAIN', 'VICE_CAPTAIN', 'MANAGER', 'COACH'].includes(role) ||
            Boolean(m.permissions?.editTeam || m.permissions?.invitePlayers || m.permissions?.lockRoster)
          );
        })
        .map((m: any) => String(m.teamId))
        .filter((id: string) => mongoose.Types.ObjectId.isValid(id));

      const createdTeamIdSet = new Set(createdTeams.map((t: any) => String(t._id)));
      const extraTeamIds = managedMemberTeamIds.filter((tid: string) => !createdTeamIdSet.has(tid));

      const extraManagedTeams: any[] =
        extraTeamIds.length > 0
          ? await Team.find({ _id: { $in: extraTeamIds }, status: { $nin: ['ARCHIVED', 'DELETED'] } })
              .select('name shortName logoUrl city captainName sportType status createdAt')
              .lean()
          : [];

      const myTeams = [...createdTeams, ...extraManagedTeams];

      const regTournamentIds: string[] = Array.from(
        new Set<string>(
          pastRegs
            .map((r: any) => (r.tournamentId ? String(r.tournamentId) : ''))
            .filter((tid: string) => mongoose.Types.ObjectId.isValid(tid))
        )
      );
      const myTeamIds = myTeams.map((t: any) => t._id);

      const [tournamentsList, teamPlayersList, teamMembershipsList]: any[] = await Promise.all([
        regTournamentIds.length > 0
          ? Tournament.find({ _id: { $in: regTournamentIds } } as any)
              .select('name sportType')
              .lean()
          : [],
        myTeamIds.length > 0
          ? Player.find({ teamId: { $in: myTeamIds } } as any)
              .select('teamId name role position jerseyNumber avatarUrl avatarPublicId dateOfBirth isMinor createdBy')
              .lean()
          : [],
        myTeamIds.length > 0
          ? TeamMembership.find({ teamId: { $in: myTeamIds }, status: 'APPROVED' } as any)
              .select('teamId userId roleInTeam playerId')
              .lean()
          : [],
      ]);

      const memberUserIds = Array.from(
        new Set(teamMembershipsList.map((m: any) => String(m.userId)).filter((id: string) => mongoose.Types.ObjectId.isValid(id)))
      );
      const [memberUsers, memberProfiles]: any[] =
        memberUserIds.length > 0
          ? await Promise.all([
              User.find({ _id: { $in: memberUserIds } } as any).select('name phone avatarUrl').lean(),
              PlayerProfile.find({ userId: { $in: memberUserIds } } as any)
                .select('userId uniquePlayerId fullName profilePhotoUrl dateOfBirth isMinor')
                .lean(),
            ])
          : [[], []];

      const userById = new Map<string, any>(memberUsers.map((u: any) => [String(u._id), u]));
      const profileByUserId = new Map<string, any>(memberProfiles.map((p: any) => [String(p.userId), p]));
      const tourMap = new Map<string, any>(tournamentsList.map((tr: any) => [String(tr._id), tr]));

      const playersByTeam = new Map<string, any[]>();
      const seenNamesByTeam = new Map<string, Set<string>>();

      for (const mem of teamMembershipsList) {
        const tid = String(mem.teamId);
        const mUid = String(mem.userId);
        const u = userById.get(mUid);
        const prof = profileByUserId.get(mUid);
        const displayName = String(prof?.fullName || u?.name || '').trim();
        if (!displayName) continue;

        const nameSet = seenNamesByTeam.get(tid) || new Set<string>();
        nameSet.add(displayName.toLowerCase());
        seenNamesByTeam.set(tid, nameSet);

        const arr = playersByTeam.get(tid) || [];
        arr.push({
          userId: mUid,
          uniquePlayerId: prof?.uniquePlayerId || '',
          phone: u?.phone || '',
          sourceType: 'TEAM_MEMBER',
          name: displayName,
          role: prof?.playingRole || mem.roleInTeam || 'Player',
          jerseyNumber: null,
          avatarUrl: u?.avatarUrl || prof?.profilePhotoUrl || prof?.avatarUrl || '',
          avatarPublicId: '',
          dateOfBirth: prof?.dateOfBirth || '',
          isMinor: Boolean(prof?.isMinor),
          guardianName: '',
          guardianPhone: '',
          guardianConsent: false,
        });
        playersByTeam.set(tid, arr);
      }

      for (const pl of teamPlayersList) {
        const tid = pl.teamId ? String(pl.teamId) : '';
        const pName = String(pl.name || '').trim();
        if (!tid || !pName) continue;
        const nameSet = seenNamesByTeam.get(tid) || new Set<string>();
        if (nameSet.has(pName.toLowerCase())) continue;
        nameSet.add(pName.toLowerCase());
        seenNamesByTeam.set(tid, nameSet);

        const arr = playersByTeam.get(tid) || [];
        arr.push({
          userId: pl.createdBy ? String(pl.createdBy) : '',
          uniquePlayerId: '',
          phone: '',
          sourceType: 'TEAM_MEMBER',
          name: pName,
          role: pl.role || pl.position || '',
          jerseyNumber: typeof pl.jerseyNumber === 'number' ? pl.jerseyNumber : null,
          avatarUrl: pl.avatarUrl || '',
          avatarPublicId: pl.avatarPublicId || '',
          dateOfBirth: pl.dateOfBirth || '',
          isMinor: Boolean(pl.isMinor),
          guardianName: '',
          guardianPhone: '',
          guardianConsent: false,
        });
        playersByTeam.set(tid, arr);
      }

      const items: any[] = [];
      for (const t of myTeams) {
        const tid = String(t._id);
        const rosterArr = playersByTeam.get(tid) || [];
        items.push({
          id: `team-${tid}`,
          teamId: tid,
          source: 'MY_TEAM',
          sourceLabel: 'My Team',
          sportType: t.sportType || '',
          teamName: t.name || '',
          teamShortName: t.shortName || '',
          teamLogoUrl: t.logoUrl || '',
          city: t.city || '',
          captainName: t.captainName || req.user!.name || '',
          captainPhone: req.user!.phone || '',
          roster: rosterArr,
          createdAt: t.createdAt,
        });
      }

      for (const r of pastRegs) {
        const tr = r.tournamentId ? tourMap.get(String(r.tournamentId)) : null;
        const rosterArr = Array.isArray(r.roster) ? r.roster : [];
        if (!r.teamName && rosterArr.length === 0) continue;
        items.push({
          id: `reg-${String(r._id)}`,
          teamId: r.teamId ? String(r.teamId) : '',
          source: 'PAST_REGISTRATION',
          sourceLabel: tr?.name ? `Registration · ${tr.name}` : 'Past Tournament Registration',
          sportType: tr?.sportType || '',
          teamName: r.teamName || '',
          teamShortName: r.teamShortName || '',
          teamLogoUrl: r.teamLogoUrl || '',
          city: r.city || '',
          captainName: r.captainName || '',
          captainPhone: r.captainPhone || '',
          roster: rosterArr,
          createdAt: r.createdAt,
        });
      }

      res.json({ teams: items });
    } catch (err) {
      console.error('[TournamentApply] Saved team rosters error:', err);
      res.status(500).json({ message: 'Failed to load saved team rosters.' });
    }
  }
);

router.get(
  '/tournaments/player-id-lookup',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const code = String(req.query.uniquePlayerId || '').trim().toUpperCase();
      if (!code || code.length < 3) {
        res.status(400).json({ message: 'Valid uniquePlayerId is required.' });
        return;
      }
      const profile: any = await PlayerProfile.findOne({ uniquePlayerId: code })
        .select('userId uniquePlayerId fullName profilePhotoUrl approvalStatus identityVerification dateOfBirth isMinor')
        .lean();
      if (!profile) {
        res.status(404).json({ message: `No player found with Player ID "${code}".` });
        return;
      }
      const userDoc: any = profile.userId
        ? await User.findById(profile.userId).select('name username avatarUrl phone').lean()
        : null;
      const sportProfile: any = await PlayerSportProfile.findOne({ playerProfileId: profile._id })
        .select('sportName playingRole playingPosition')
        .lean();
      res.json({
        player: {
          userId: profile.userId ? String(profile.userId) : '',
          uniquePlayerId: profile.uniquePlayerId,
          name: profile.fullName || userDoc?.name || 'Player',
          username: userDoc?.username || '',
          primarySport: sportProfile?.sportName || '',
          role: sportProfile?.playingRole || sportProfile?.playingPosition || 'Player',
          avatarUrl: userDoc?.avatarUrl || profile.profilePhotoUrl || '',
          isVerified: Boolean(
            profile.approvalStatus === 'APPROVED' || profile.identityVerification?.status === 'VERIFIED'
          ),
          dateOfBirth: profile.dateOfBirth || '',
          isMinor: Boolean(profile.isMinor),
        },
      });
    } catch (err) {
      console.error('[TournamentLookup] Player ID lookup error:', err);
      res.status(500).json({ message: 'Failed to look up Player ID.' });
    }
  }
);

router.patch(
  '/tournaments/my-applications/:id',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid tournament ID.' });
        return;
      }

      const tournament = await Tournament.findById(id).select(
        '+applicantEmail +applicantPhone +aadhaarDocFileId +aadhaarDocMeta +aadhaarDriveLink +creationFeeProofFileId +creationFeeProofMeta +creationFeeProofLink +creationFeePaymentRef'
      );
      if (!tournament) {
        res.status(404).json({ message: 'Tournament application not found.' });
        return;
      }

      const isOwner =
        (tournament.applicantUserId &&
          tournament.applicantUserId.toString() === req.user!._id.toString()) ||
        tournament.createdBy.toString() === req.user!._id.toString();
      if (!isOwner) {
        res.status(403).json({ message: 'Forbidden: You can only edit your own applications.' });
        return;
      }

      if (tournament.approvalStatus === 'APPROVED') {
        res.status(409).json({
          message: 'This tournament has already been approved and published.',
        });
        return;
      }

      const beforeTournamentSnapshot = tournament.toObject ? tournament.toObject() : { ...tournament };

      if (req.body.name !== undefined) {
        const cleanName = sanitizeText(req.body.name, 160);
        if (cleanName.length < 3) {
          res.status(400).json({ message: 'Tournament name must be at least 3 characters.' });
          return;
        }
        tournament.name = cleanName;
      }

      if (req.body.sportType !== undefined) {
        const VALID_SPORTS = ['Cricket', 'Kabaddi', 'Football', 'Volleyball', 'Other'];
        if (VALID_SPORTS.includes(req.body.sportType)) {
          tournament.sportType = req.body.sportType;
        }
      }

      if (req.body.format !== undefined) {
        const VALID_FORMATS = ['KNOCKOUT', 'LEAGUE', 'GROUP_STAGE', 'GROUP_KNOCKOUT'];
        if (VALID_FORMATS.includes(req.body.format)) {
          tournament.format = req.body.format;
        }
      }

      if (req.body.location !== undefined) {
        const cleanLoc = sanitizeText(req.body.location, 160);
        if (!cleanLoc) {
          res.status(400).json({ message: 'Ground / city location is required.' });
          return;
        }
        tournament.location = cleanLoc;
      }

      if (req.body.googleMapsUrl !== undefined) {
        const mapsCheck = sanitizeGoogleMapsUrl(req.body.googleMapsUrl);
        if (!mapsCheck.valid) {
          res.status(400).json({ message: 'Invalid Google Maps link.' });
          return;
        }
        tournament.googleMapsUrl = mapsCheck.url;
      }

      if (
        req.body.latitude !== undefined ||
        req.body.longitude !== undefined ||
        req.body.location !== undefined ||
        req.body.googleMapsUrl !== undefined
      ) {
        const nextCoords = await resolveLocationCoordinates({
          location: tournament.location,
          googleMapsUrl: tournament.googleMapsUrl,
          latitude:
            req.body.latitude !== undefined ? req.body.latitude : undefined,
          longitude:
            req.body.longitude !== undefined ? req.body.longitude : undefined,
        });
        if (nextCoords.latitude != null && nextCoords.longitude != null) {
          tournament.latitude = nextCoords.latitude;
          tournament.longitude = nextCoords.longitude;
        }
      }

      if (req.body.startDate !== undefined) {
        tournament.startDate = req.body.startDate ? new Date(req.body.startDate) : null;
      }
      if (req.body.endDate !== undefined) {
        tournament.endDate = req.body.endDate ? new Date(req.body.endDate) : null;
      }
      if (tournament.statusOverrideMode !== 'MANUAL') {
        const autoStatus = computeDateDrivenTournamentStatus(tournament.startDate, tournament.endDate);
        if (autoStatus) tournament.status = autoStatus;
      }
      if (req.body.logoUrl !== undefined) {
        tournament.logoUrl = sanitizeImageUrl(req.body.logoUrl);
      }
      if (req.body.galleryImages !== undefined) {
        tournament.galleryImages = sanitizeTournamentGalleryImages(req.body.galleryImages);
      }
      if (req.body.venueId !== undefined) {
        if (req.body.venueId && mongoose.Types.ObjectId.isValid(req.body.venueId)) {
          const venue = await Venue.findById(req.body.venueId);
          if (venue) {
            tournament.venueId = venue._id as mongoose.Types.ObjectId;
          }
        } else {
          tournament.venueId = null;
        }
      }
      if (req.body.organizerName !== undefined) {
        tournament.organizerName = sanitizeText(req.body.organizerName, 120) || tournament.organizerName;
      }
      if (req.body.season !== undefined) {
        tournament.season = sanitizeText(req.body.season, 60);
      }
      if (req.body.groupCount !== undefined) {
        tournament.groupCount = Math.max(1, Math.min(8, Number(req.body.groupCount) || 2));
      }
      if (req.body.qualificationRules !== undefined) {
        tournament.qualificationRules = sanitizeText(req.body.qualificationRules, 400);
      }
      if (typeof req.body.registrationOpen === 'boolean') {
        tournament.registrationOpen = req.body.registrationOpen;
      }
      if (typeof req.body.requireRosterApproval === 'boolean') {
        tournament.requireRosterApproval = req.body.requireRosterApproval;
      }
      if (
        req.body.paymentMode !== undefined ||
        req.body.registrationFee !== undefined ||
        req.body.securityDepositAmount !== undefined ||
        req.body.refundPolicy !== undefined ||
        req.body.paymentInstructions !== undefined
      ) {
        const payCfg = resolveTournamentPaymentInput(req.body, tournament);
        if (payCfg.error) {
          res.status(400).json({ message: payCfg.error });
          return;
        }
        tournament.paymentMode = payCfg.paymentMode;
        tournament.registrationFee = payCfg.registrationFee;
        tournament.securityDepositAmount = payCfg.securityDepositAmount;
        tournament.refundPolicy = payCfg.refundPolicy;
        tournament.paymentInstructions = payCfg.paymentInstructions;
      }
      if (req.body.prizeMoney !== undefined) {
        tournament.prizeMoney = sanitizeText(req.body.prizeMoney, 120);
      }
      if (req.body.prizes !== undefined) {
        tournament.prizes = sanitizeTournamentPrizes(req.body.prizes) || {};
      }
      if (req.body.customAwardFields !== undefined) {
        tournament.customAwardFields = sanitizeCustomAwardFields(req.body.customAwardFields) || [];
      }
      if (req.body.description !== undefined) {
        tournament.description = sanitizeText(req.body.description, 1500);
      }
      if (req.body.rules !== undefined) {
        tournament.rules = sanitizeText(req.body.rules, 2000);
      }

      if (req.body.applicantPhone !== undefined) {
        const cleanPhone = sanitizeText(req.body.applicantPhone, 30);
        if (cleanPhone.replace(/\D/g, '').length < 7) {
          res.status(400).json({ message: 'Please provide a valid phone number.' });
          return;
        }
        tournament.applicantPhone = cleanPhone;
      }

      if (req.body.aadhaarDriveLink !== undefined) {
        const linkRes = sanitizeExternalUrl(req.body.aadhaarDriveLink, 600);
        if (!linkRes.valid) {
          res.status(400).json({ message: 'Invalid Aadhaar Drive link.' });
          return;
        }
        tournament.aadhaarDriveLink = linkRes.url;
        if (linkRes.url) tournament.aadhaarInputMode = 'LINK';
      }

      if (req.body.aadhaarDocFileId && mongoose.Types.ObjectId.isValid(req.body.aadhaarDocFileId)) {
        const stored = await StoredFile.findById(req.body.aadhaarDocFileId);
        if (stored && stored.ownerUserId?.toString() === req.user!._id.toString()) {
          tournament.aadhaarDocFileId = stored._id as mongoose.Types.ObjectId;
          tournament.aadhaarDocMeta = {
            fileId: stored._id.toString(),
            fileName: stored.fileName,
            mimeType: stored.mimeType,
            sizeBytes: stored.sizeBytes,
            source: stored.source,
            driveFileId: stored.driveFileId || '',
            url: stored.cloudinaryUrl || '',
            cloudinaryPublicId: stored.cloudinaryPublicId || '',
            uploadedAt: stored.createdAt || new Date(),
          };
          tournament.aadhaarInputMode = 'UPLOAD';
          stored.tournamentId = tournament._id as mongoose.Types.ObjectId;
          await stored.save();
        }
      }

      if (req.body.creationFeeProofLink !== undefined) {
        const linkRes = sanitizeExternalUrl(req.body.creationFeeProofLink, 600);
        if (!linkRes.valid) {
          res.status(400).json({ message: 'Invalid payment proof link.' });
          return;
        }
        tournament.creationFeeProofLink = linkRes.url;
        if (linkRes.url && tournament.creationFeeAmount > 0) {
          tournament.creationFeePaymentStatus = 'PROOF_SUBMITTED';
        }
      }

      if (req.body.creationFeePaymentRef !== undefined) {
        tournament.creationFeePaymentRef = sanitizeText(req.body.creationFeePaymentRef, 200);
        if (tournament.creationFeePaymentRef && tournament.creationFeeAmount > 0) {
          tournament.creationFeePaymentStatus = 'PROOF_SUBMITTED';
        }
      }

      if (
        req.body.creationFeeProofFileId &&
        mongoose.Types.ObjectId.isValid(req.body.creationFeeProofFileId)
      ) {
        const storedProof = await StoredFile.findById(req.body.creationFeeProofFileId);
        if (storedProof && storedProof.ownerUserId?.toString() === req.user!._id.toString()) {
          tournament.creationFeeProofFileId = storedProof._id as mongoose.Types.ObjectId;
          tournament.creationFeeProofMeta = {
            fileId: storedProof._id.toString(),
            fileName: storedProof.fileName,
            mimeType: storedProof.mimeType,
            sizeBytes: storedProof.sizeBytes,
            source: storedProof.source,
            driveFileId: storedProof.driveFileId || '',
            url: storedProof.cloudinaryUrl || '',
            cloudinaryPublicId: storedProof.cloudinaryPublicId || '',
            uploadedAt: storedProof.createdAt || new Date(),
          };
          if (tournament.creationFeeAmount > 0) {
            tournament.creationFeePaymentStatus = 'PROOF_SUBMITTED';
          }
          storedProof.tournamentId = tournament._id as mongoose.Types.ObjectId;
          await storedProof.save();
        }
      }

      const wasRejected = tournament.approvalStatus === 'REJECTED';
      if (wasRejected) {
        tournament.approvalStatus = 'PENDING_VERIFICATION';
        tournament.rejectionReason = '';
      }

      const organiserDiffs = computeTournamentOrganiserDiffs(
        beforeTournamentSnapshot,
        tournament.toObject ? tournament.toObject() : { ...tournament }
      );
      if (organiserDiffs.length > 0) {
        tournament.hasUnverifiedUpdates = true;
        tournament.lastUpdatedFields = organiserDiffs;
        tournament.lastUpdatedAt = new Date();
      }

      tournament.updatedBy = req.user!._id as mongoose.Types.ObjectId;
      await tournament.save();

      if (organiserDiffs.length > 0) {
        await recordVerificationAudit({
          entityType: 'TOURNAMENT_ORGANISER',
          entityId: tournament._id.toString(),
          action: wasRejected ? 'ORGANISER_APPLICATION_RESUBMITTED' : 'ORGANISER_APPLICATION_UPDATED',
          actor: req.user!,
          previousStatus: beforeTournamentSnapshot.approvalStatus,
          newStatus: tournament.approvalStatus,
          remarks: `Updated ${organiserDiffs.length} field(s): ${organiserDiffs.map((d) => d.label).join(', ')}`.slice(0, 480),
          metadata: { changedFields: organiserDiffs, tournamentName: tournament.name },
        });
      }

      if (wasRejected || organiserDiffs.length > 0) {
        await notifyTournamentAdminsAndOrganizers({
          type: 'TOURNAMENT_APPLICATION_SUBMITTED',
          title: wasRejected
            ? `Tournament Application Resubmitted · ${tournament.name}`
            : `Tournament Application Updated · ${tournament.name}`,
          message: wasRejected
            ? `${req.user!.name} updated & resubmitted "${tournament.name}" for verification.`
            : `${req.user!.name} updated ${organiserDiffs.length} detail(s) on "${tournament.name}": ${organiserDiffs.map((d) => d.label).slice(0, 4).join(', ')}.`,
          entityType: 'Tournament',
          entityId: tournament._id.toString(),
          link: `/admin/tournaments?tab=applications&highlight=${tournament._id.toString()}`,
          dedupeKeyPrefix: `tour-upd-${tournament._id.toString()}-${Date.now()}`,
          metadata: {
            tournamentId: tournament._id.toString(),
            view: 'applications',
          },
        });
      }

      res.json({
        tournament: serializeTournamentApplication(tournament.toObject()),
        message: wasRejected
          ? 'Application updated and resubmitted for verification.'
          : 'Application updated.',
      });
    } catch (err) {
      console.error('[TournamentApply] Update error:', err);
      res.status(500).json({ message: 'Failed to update tournament application.' });
    }
  }
);

router.get(
  '/admin/tournament-applications',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const canApprove =
        req.user!.role === 'SUPER_ADMIN' ||
        req.user!.role === 'ADMIN' ||
        (await hasGranularPermission(req.user!, 'tournaments:approve')) ||
        Boolean(req.user!.permissions?.manageTournaments);
      if (!canApprove) {
        res.status(403).json({ message: 'Forbidden: Tournament approval permission required.' });
        return;
      }

      let query: Record<string, unknown> = {
        $or: [{ isSubmittedByUser: true }, { hasPendingPostApprovalEdit: true }],
      };
      if (
        typeof req.query.approvalStatus === 'string' &&
        ['PENDING_VERIFICATION', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'].includes(
          req.query.approvalStatus
        )
      ) {
        if (req.query.approvalStatus === 'PENDING_VERIFICATION') {
          query = {
            $or: [
              { isSubmittedByUser: true, approvalStatus: 'PENDING_VERIFICATION' },
              { hasPendingPostApprovalEdit: true },
            ],
          };
        } else {
          query = { isSubmittedByUser: true, approvalStatus: req.query.approvalStatus };
        }
      }

      const docs = await Tournament.find(query)
        .select(
          '+applicantEmail +applicantPhone +aadhaarDocFileId +aadhaarDocMeta +aadhaarDriveLink +creationFeeProofFileId +creationFeeProofMeta +creationFeeProofLink +creationFeePaymentRef'
        )
        .sort({ createdAt: -1 })
        .lean();

      const syncedDocs = await syncTournamentStatuses(Tournament, docs as any[]);

      res.json({
        applications: syncedDocs.map((d) => serializeTournamentApplication(d)),
      });
    } catch (err) {
      console.error('[AdminTournamentApps] List error:', err);
      res.status(500).json({ message: 'Failed to load tournament applications.' });
    }
  }
);

router.post(
  '/admin/tournament-applications/:id/review',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const canApprove =
        req.user!.role === 'SUPER_ADMIN' ||
        req.user!.role === 'ADMIN' ||
        (await hasGranularPermission(req.user!, 'tournaments:approve'));
      if (!canApprove) {
        res.status(403).json({ message: 'Forbidden: Admin approval permission required.' });
        return;
      }

      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid tournament ID.' });
        return;
      }

      const decision = String(req.body?.decision || '').toUpperCase();
      if (!['APPROVE', 'UNDER_REVIEW', 'REJECT'].includes(decision)) {
        res.status(400).json({ message: 'Decision must be APPROVE, UNDER_REVIEW, or REJECT.' });
        return;
      }

      const tournament = await Tournament.findById(id).select(
        '+applicantEmail +applicantPhone +aadhaarDocFileId +aadhaarDocMeta +aadhaarDriveLink +creationFeeProofFileId +creationFeeProofMeta +creationFeeProofLink +creationFeePaymentRef'
      );
      if (!tournament) {
        res.status(404).json({ message: 'Tournament application not found.' });
        return;
      }

      const reason = sanitizeText(req.body?.rejectionReason || req.body?.notes, 500);
      if (decision === 'REJECT' && !reason) {
        res.status(400).json({
          message: 'Please provide a rejection reason so the applicant knows what to fix.',
        });
        return;
      }

      const prevTournamentApprovalStatus = tournament.approvalStatus;
      const verifiedOrganiserDiffs = Array.isArray(tournament.lastUpdatedFields)
        ? tournament.lastUpdatedFields
        : [];
      tournament.reviewedBy = req.user!._id as mongoose.Types.ObjectId;
      tournament.reviewedByName = req.user!.name;
      tournament.reviewedAt = new Date();
      tournament.updatedBy = req.user!._id as mongoose.Types.ObjectId;

      if (decision === 'APPROVE') {
        tournament.approvalStatus = 'APPROVED';
        tournament.isPublished = true;
        tournament.rejectionReason = '';
        tournament.hasUnverifiedUpdates = false;
        tournament.lastUpdatedFields = [];
        tournament.lastUpdatedAt = null;
        if (reason) tournament.reviewNotes = reason;
        if ((tournament.creationFeeAmount || 0) > 0) {
          tournament.creationFeePaymentStatus = 'VERIFIED';
          const requestedRefund = String(req.body?.refundStatus || '').toUpperCase();
          tournament.creationFeeRefundStatus = ['REFUND_INITIATED', 'REFUNDED'].includes(
            requestedRefund
          )
            ? (requestedRefund as 'REFUND_INITIATED' | 'REFUNDED')
            : tournament.creationFeeRefundStatus === 'REFUNDED'
              ? 'REFUNDED'
              : 'REFUND_INITIATED';
        }
      } else if (decision === 'UNDER_REVIEW') {
        tournament.approvalStatus = 'UNDER_REVIEW';
        tournament.isPublished = false;
        tournament.rejectionReason = '';
        tournament.reviewNotes = reason || 'Currently under admin review.';
        if ((tournament.creationFeeAmount || 0) > 0 && tournament.creationFeePaymentStatus === 'REJECTED') {
          tournament.creationFeePaymentStatus = 'PROOF_SUBMITTED';
        }
      } else {
        tournament.approvalStatus = 'REJECTED';
        tournament.isPublished = false;
        tournament.rejectionReason = reason;
        tournament.reviewNotes = reason;
        if ((tournament.creationFeeAmount || 0) > 0) {
          tournament.creationFeePaymentStatus = 'REJECTED';
        }
      }

      await tournament.save();

      await recordVerificationAudit({
        entityType: 'TOURNAMENT_ORGANISER',
        entityId: tournament._id.toString(),
        action: `ORGANISER_APPLICATION_${decision}`,
        actor: req.user!,
        previousStatus: prevTournamentApprovalStatus,
        newStatus: tournament.approvalStatus,
        remarks: reason || `${tournament.name} -> ${tournament.approvalStatus}`,
        metadata: {
          tournamentName: tournament.name,
          ...(verifiedOrganiserDiffs.length > 0 ? { changedFields: verifiedOrganiserDiffs } : {}),
        },
      });

      await recordActivity(
        req.user!,
        decision === 'APPROVE'
          ? 'APPROVE_TOURNAMENT_APPLICATION'
          : decision === 'UNDER_REVIEW'
            ? 'MARK_TOURNAMENT_APPLICATION_UNDER_REVIEW'
            : 'REJECT_TOURNAMENT_APPLICATION',
        'Tournament',
        tournament._id.toString(),
        `${tournament.name} -> ${tournament.approvalStatus}`
      );

      const targetUserId = tournament.applicantUserId || tournament.createdBy;
      if (targetUserId) {
        const feeRefundNote =
          decision === 'APPROVE' && (tournament.creationFeeAmount || 0) > 0
            ? ` Your 100% refundable deposit (${tournament.creationFeeCurrency} ${tournament.creationFeeAmount}) refund has been initiated.`
            : '';

        await notifyUser({
          userId: targetUserId,
          type:
            decision === 'APPROVE'
              ? 'TOURNAMENT_APPLICATION_APPROVED'
              : decision === 'UNDER_REVIEW'
                ? 'TOURNAMENT_APPLICATION_UNDER_REVIEW'
                : 'TOURNAMENT_APPLICATION_REJECTED',
          title:
            decision === 'APPROVE'
              ? `Tournament Approved & Live · ${tournament.name}`
              : decision === 'UNDER_REVIEW'
                ? `Tournament Under Review · ${tournament.name}`
                : `Tournament Request Declined · ${tournament.name}`,
          message:
            decision === 'APPROVE'
              ? `Congratulations! Your tournament "${tournament.name}" has been verified by Admin and is now public on MaidanLive.${feeRefundNote}`
              : decision === 'UNDER_REVIEW'
                ? `Your tournament "${tournament.name}" is marked Under Review by Admin${reason ? `: ${reason}` : '.'}`
                : `Your request for "${tournament.name}" was declined by Admin: ${reason}`,
          entityType: 'Tournament',
          entityId: tournament._id.toString(),
          link:
            decision === 'APPROVE'
              ? `/tournaments/${tournament._id.toString()}`
              : `/tournaments?tab=my-applications&highlight=${tournament._id.toString()}`,
          dedupeKey: `tour-review-${tournament._id.toString()}-${decision}-${Date.now()}`,
          metadata: {
            tournamentId: tournament._id.toString(),
            applicationId: tournament._id.toString(),
            decision,
          },
        });

        if (decision === 'APPROVE' && prevTournamentApprovalStatus !== 'APPROVED') {
          const priorCycles = await ApprovalCelebrationEvent.countDocuments({
            userId: targetUserId,
            entityType: 'tournament',
            entityId: tournament._id.toString(),
          });
          await triggerApprovalCelebration({
            userId: targetUserId,
            entityType: 'tournament',
            entityId: tournament._id.toString(),
            entityName: tournament.name,
            approvalCycle: priorCycles + 1,
            targetRoute: `/tournaments/${tournament._id.toString()}`,
            skipNotification: true,
          });
        }
      }

      if (decision === 'APPROVE') {
        await dispatchMatchNotifications({
          type: 'TOURNAMENT_PUBLISHED',
          title: 'New Tournament Published',
          message: `${tournament.name} (${tournament.sportType} · ${tournament.format}) is now live on MaidanLive.`,
          entityType: 'Tournament',
          entityId: tournament._id.toString(),
          link: `/tournaments/${tournament._id.toString()}`,
          dedupeKey: `tournament-published-${tournament._id.toString()}-${Date.now()}`,
          includeAllSpectatorsIfNoFollowers: true,
        });
      }

      const serialized = serializeTournamentApplication(tournament.toObject());
      emitTournamentEvent(tournament._id.toString(), 'tournament:updated', {
        tournament: stripPrivateTournamentFields(serialized),
      });

      res.json({
        tournament: serialized,
        message:
          decision === 'APPROVE'
            ? 'Tournament verified, published publicly, and applicant notified in real time.'
            : decision === 'UNDER_REVIEW'
              ? 'Tournament marked Under Review and applicant notified.'
              : 'Tournament request declined and applicant notified in real time.',
      });
    } catch (err) {
      console.error('[AdminTournamentApps] Review error:', err);
      res.status(500).json({ message: 'Failed to review tournament application.' });
    }
  }
);

router.patch(
  '/admin/tournament-applications/:id/refund',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const canApprove =
        req.user!.role === 'SUPER_ADMIN' ||
        req.user!.role === 'ADMIN' ||
        (await hasGranularPermission(req.user!, 'tournaments:approve'));
      if (!canApprove) {
        res.status(403).json({ message: 'Forbidden: Admin approval permission required.' });
        return;
      }

      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid tournament ID.' });
        return;
      }

      const nextStatus = String(req.body?.refundStatus || '').toUpperCase();
      if (!['HELD', 'REFUND_INITIATED', 'REFUNDED'].includes(nextStatus)) {
        res.status(400).json({ message: 'Invalid refund status.' });
        return;
      }

      const tournament = await Tournament.findById(id).select(
        '+applicantEmail +applicantPhone +aadhaarDocFileId +aadhaarDocMeta +aadhaarDriveLink +creationFeeProofFileId +creationFeeProofMeta +creationFeeProofLink +creationFeePaymentRef'
      );
      if (!tournament) {
        res.status(404).json({ message: 'Tournament application not found.' });
        return;
      }
      if ((tournament.creationFeeAmount || 0) <= 0) {
        res.status(400).json({ message: 'No refundable creation fee applies to this application.' });
        return;
      }

      tournament.creationFeeRefundStatus = nextStatus as 'HELD' | 'REFUND_INITIATED' | 'REFUNDED';
      tournament.updatedBy = req.user!._id as mongoose.Types.ObjectId;
      await tournament.save();

      const targetUserId = tournament.applicantUserId || tournament.createdBy;
      if (targetUserId && (nextStatus === 'REFUND_INITIATED' || nextStatus === 'REFUNDED')) {
        await notifyUser({
          userId: targetUserId,
          type: 'TOURNAMENT_FEE_REFUNDED',
          title:
            nextStatus === 'REFUNDED'
              ? `100% Fee Refund Completed · ${tournament.name}`
              : `Fee Refund Initiated · ${tournament.name}`,
          message:
            nextStatus === 'REFUNDED'
              ? `Your 100% refundable tournament deposit (${tournament.creationFeeCurrency} ${tournament.creationFeeAmount}) for "${tournament.name}" has been refunded.`
              : `Your 100% refundable tournament deposit (${tournament.creationFeeCurrency} ${tournament.creationFeeAmount}) for "${tournament.name}" refund has been initiated.`,
          entityType: 'Tournament',
          entityId: tournament._id.toString(),
          link: `/tournaments?tab=my-applications&highlight=${tournament._id.toString()}`,
          dedupeKey: `tour-refund-${tournament._id.toString()}-${nextStatus}-${Date.now()}`,
          metadata: {
            tournamentId: tournament._id.toString(),
            applicationId: tournament._id.toString(),
            refundStatus: nextStatus,
          },
        });
      }

      res.json({
        tournament: serializeTournamentApplication(tournament.toObject()),
        message: `Refund status updated to ${nextStatus.replace(/_/g, ' ')}.`,
      });
    } catch (err) {
      console.error('[AdminTournamentApps] Refund error:', err);
      res.status(500).json({ message: 'Failed to update refund status.' });
    }
  }
);

// ==================== 1-TIME POST-APPROVAL TOURNAMENT EDIT (BEFORE MATCHES START) ====================
router.post(
  '/tournaments/my-applications/:id/post-approval-edit',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid tournament ID.' });
        return;
      }

      const tournament = await Tournament.findById(id).select(
        '+applicantEmail +applicantPhone +aadhaarDocFileId +aadhaarDocMeta +aadhaarDriveLink +creationFeeProofFileId +creationFeeProofMeta +creationFeeProofLink +creationFeePaymentRef'
      );
      if (!tournament) {
        res.status(404).json({ message: 'Tournament not found.' });
        return;
      }

      const isOwner =
        (tournament.applicantUserId &&
          tournament.applicantUserId.toString() === req.user!._id.toString()) ||
        tournament.createdBy.toString() === req.user!._id.toString();
      if (!isOwner) {
        res.status(403).json({ message: 'Forbidden: Only the tournament organiser can request an edit.' });
        return;
      }

      if (tournament.approvalStatus !== 'APPROVED') {
        res.status(400).json({
          message: 'Use the standard application edit form while the tournament is awaiting initial approval.',
        });
        return;
      }

      if ((tournament.postApprovalEditCount || 0) >= 1) {
        res.status(409).json({
          message: 'You have already used your 1-time post-approval tournament edit.',
        });
        return;
      }

      if (tournament.hasPendingPostApprovalEdit) {
        res.status(409).json({
          message: 'A post-approval edit is already awaiting admin verification.',
        });
        return;
      }

      // Enforce "before matches start" guard
      const tFilter = buildIdMatchFilter(id);
      const [startedStreams, startedFixtures] = await Promise.all([
        LiveStream.countDocuments({ tournamentId: tFilter, status: { $in: ['LIVE', 'ENDED'] } }),
        Fixture.countDocuments({ tournamentId: tFilter, status: { $in: ['LIVE', 'COMPLETED'] } }),
      ]);
      const startTimeMs = tournament.startDate ? new Date(tournament.startDate).getTime() : NaN;
      const startDatePassed = Number.isFinite(startTimeMs) && startTimeMs <= Date.now();
      if (
        startedStreams > 0 ||
        startedFixtures > 0 ||
        tournament.status === 'COMPLETED' ||
        startDatePassed
      ) {
        res.status(409).json({
          message: 'Tournament matches have already started or completed; post-approval edits are locked.',
        });
        return;
      }

      const currentSnapshot = tournament.toObject ? tournament.toObject() : { ...tournament };
      const proposedData: Record<string, any> = {};

      if (req.body.name !== undefined) {
        const cleanName = sanitizeText(req.body.name, 160);
        if (cleanName.length < 3) {
          res.status(400).json({ message: 'Tournament name must be at least 3 characters.' });
          return;
        }
        proposedData.name = cleanName;
      }
      if (req.body.sportType !== undefined) {
        const VALID_SPORTS = ['Cricket', 'Kabaddi', 'Football', 'Volleyball', 'Other'];
        if (VALID_SPORTS.includes(req.body.sportType)) {
          proposedData.sportType = req.body.sportType;
        }
      }
      if (req.body.format !== undefined) {
        const VALID_FORMATS = ['KNOCKOUT', 'LEAGUE', 'GROUP_STAGE', 'GROUP_KNOCKOUT'];
        if (VALID_FORMATS.includes(req.body.format)) {
          proposedData.format = req.body.format;
        }
      }
      if (req.body.location !== undefined) {
        const cleanLoc = sanitizeText(req.body.location, 160);
        if (!cleanLoc) {
          res.status(400).json({ message: 'Ground / city location is required.' });
          return;
        }
        proposedData.location = cleanLoc;
      }
      if (req.body.googleMapsUrl !== undefined) {
        const mapsCheck = sanitizeGoogleMapsUrl(req.body.googleMapsUrl);
        if (!mapsCheck.valid) {
          res.status(400).json({ message: 'Invalid Google Maps link.' });
          return;
        }
        proposedData.googleMapsUrl = mapsCheck.url;
      }

      if (
        req.body.latitude !== undefined ||
        req.body.longitude !== undefined ||
        req.body.location !== undefined ||
        req.body.googleMapsUrl !== undefined
      ) {
        const resolvedCoords = await resolveLocationCoordinates({
          location: proposedData.location ?? tournament.location,
          googleMapsUrl: proposedData.googleMapsUrl ?? tournament.googleMapsUrl,
          latitude: req.body.latitude,
          longitude: req.body.longitude,
        });
        if (resolvedCoords.latitude != null && resolvedCoords.longitude != null) {
          proposedData.latitude = resolvedCoords.latitude;
          proposedData.longitude = resolvedCoords.longitude;
        }
      }

      if (req.body.startDate !== undefined) {
        proposedData.startDate = req.body.startDate ? new Date(req.body.startDate).toISOString() : null;
      }
      if (req.body.endDate !== undefined) {
        proposedData.endDate = req.body.endDate ? new Date(req.body.endDate).toISOString() : null;
      }
      if (req.body.logoUrl !== undefined) {
        proposedData.logoUrl = sanitizeImageUrl(req.body.logoUrl);
      }
      if (req.body.galleryImages !== undefined) {
        proposedData.galleryImages = sanitizeTournamentGalleryImages(req.body.galleryImages);
      }
      if (req.body.venueId !== undefined) {
        if (req.body.venueId && mongoose.Types.ObjectId.isValid(req.body.venueId)) {
          const venue = await Venue.findById(req.body.venueId).lean();
          if (venue) proposedData.venueId = String(venue._id);
        } else {
          proposedData.venueId = null;
        }
      }
      if (req.body.organizerName !== undefined) {
        proposedData.organizerName = sanitizeText(req.body.organizerName, 120) || tournament.organizerName;
      }
      if (req.body.season !== undefined) {
        proposedData.season = sanitizeText(req.body.season, 60);
      }
      if (req.body.groupCount !== undefined) {
        proposedData.groupCount = Math.max(1, Math.min(8, Number(req.body.groupCount) || 2));
      }
      if (req.body.qualificationRules !== undefined) {
        proposedData.qualificationRules = sanitizeText(req.body.qualificationRules, 400);
      }
      if (typeof req.body.registrationOpen === 'boolean') {
        proposedData.registrationOpen = req.body.registrationOpen;
      }
      if (typeof req.body.requireRosterApproval === 'boolean') {
        proposedData.requireRosterApproval = req.body.requireRosterApproval;
      }
      if (
        req.body.paymentMode !== undefined ||
        req.body.registrationFee !== undefined ||
        req.body.securityDepositAmount !== undefined ||
        req.body.refundPolicy !== undefined ||
        req.body.paymentInstructions !== undefined
      ) {
        const payCfg = resolveTournamentPaymentInput(req.body, tournament);
        if (payCfg.error) {
          res.status(400).json({ message: payCfg.error });
          return;
        }
        proposedData.paymentMode = payCfg.paymentMode;
        proposedData.registrationFee = payCfg.registrationFee;
        proposedData.securityDepositAmount = payCfg.securityDepositAmount;
        proposedData.refundPolicy = payCfg.refundPolicy;
        proposedData.paymentInstructions = payCfg.paymentInstructions;
      }
      if (req.body.prizeMoney !== undefined) {
        proposedData.prizeMoney = sanitizeText(req.body.prizeMoney, 120);
      }
      if (req.body.prizes !== undefined) {
        proposedData.prizes = sanitizeTournamentPrizes(req.body.prizes) || {};
      }
      if (req.body.customAwardFields !== undefined) {
        proposedData.customAwardFields = sanitizeCustomAwardFields(req.body.customAwardFields) || [];
      }
      if (req.body.description !== undefined) {
        proposedData.description = sanitizeText(req.body.description, 1500);
      }
      if (req.body.rules !== undefined) {
        proposedData.rules = sanitizeText(req.body.rules, 2000);
      }
      if (req.body.applicantPhone !== undefined) {
        const cleanPhone = sanitizeText(req.body.applicantPhone, 30);
        if (cleanPhone.replace(/\D/g, '').length < 7) {
          res.status(400).json({ message: 'Please provide a valid phone number.' });
          return;
        }
        proposedData.applicantPhone = cleanPhone;
      }

      const mergedPreview = { ...currentSnapshot, ...proposedData };
      const diffs = computeTournamentOrganiserDiffs(currentSnapshot, mergedPreview);
      if (diffs.length === 0) {
        res.status(400).json({ message: 'No changes detected in your tournament update.' });
        return;
      }

      const submittedAt = new Date();
      tournament.pendingUpdates = {
        data: proposedData,
        changedFields: diffs,
        submittedAt: submittedAt.toISOString(),
        submittedBy: req.user!._id.toString(),
        submittedByName: req.user!.name,
      };
      tournament.hasPendingPostApprovalEdit = true;
      tournament.hasUnverifiedUpdates = true;
      tournament.lastUpdatedFields = diffs;
      tournament.lastUpdatedAt = submittedAt;
      tournament.updatedBy = req.user!._id as mongoose.Types.ObjectId;
      await tournament.save();

      await recordVerificationAudit({
        entityType: 'TOURNAMENT_ORGANISER',
        entityId: tournament._id.toString(),
        action: 'ORGANISER_POST_APPROVAL_EDIT_SUBMITTED',
        actor: req.user!,
        previousStatus: tournament.approvalStatus,
        newStatus: tournament.approvalStatus,
        remarks: `1-time post-approval edit requested (${diffs.length} field(s)): ${diffs.map((d) => d.label).join(', ')}`.slice(0, 480),
        metadata: { changedFields: diffs, tournamentName: tournament.name },
      });

      await notifyTournamentAdminsAndOrganizers({
        type: 'TOURNAMENT_APPLICATION_SUBMITTED',
        title: `Post-Approval Edit Request · ${tournament.name}`,
        message: `${req.user!.name} submitted their 1-time post-approval edit (${diffs.length} field(s)) for "${tournament.name}". Review to publish changes.`,
        entityType: 'Tournament',
        entityId: tournament._id.toString(),
        link: `/admin/tournaments?tab=applications&highlight=${tournament._id.toString()}`,
        dedupeKeyPrefix: `tour-post-edit-${tournament._id.toString()}-${Date.now()}`,
        metadata: {
          tournamentId: tournament._id.toString(),
          view: 'applications',
        },
      });

      res.json({
        tournament: serializeTournamentApplication(tournament.toObject()),
        message: 'Edit submitted for Admin verification. Live details will update after Admin approves.',
      });
    } catch (err) {
      console.error('[TournamentPostApprovalEdit] Submit error:', err);
      res.status(500).json({ message: 'Failed to submit tournament edit request.' });
    }
  }
);

router.post(
  '/admin/tournament-applications/:id/review-post-approval-edit',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const canApprove =
        req.user!.role === 'SUPER_ADMIN' ||
        req.user!.role === 'ADMIN' ||
        (await hasGranularPermission(req.user!, 'tournaments:approve'));
      if (!canApprove) {
        res.status(403).json({ message: 'Forbidden: Admin approval permission required.' });
        return;
      }

      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid tournament ID.' });
        return;
      }

      const decision = String(req.body?.decision || '').toUpperCase();
      if (!['APPROVE', 'REJECT'].includes(decision)) {
        res.status(400).json({ message: 'Decision must be APPROVE or REJECT.' });
        return;
      }

      const tournament = await Tournament.findById(id).select(
        '+applicantEmail +applicantPhone +aadhaarDocFileId +aadhaarDocMeta +aadhaarDriveLink +creationFeeProofFileId +creationFeeProofMeta +creationFeeProofLink +creationFeePaymentRef'
      );
      if (!tournament) {
        res.status(404).json({ message: 'Tournament not found.' });
        return;
      }

      if (!tournament.hasPendingPostApprovalEdit || !tournament.pendingUpdates?.data) {
        res.status(400).json({ message: 'No pending post-approval edit found for this tournament.' });
        return;
      }

      const reason = sanitizeText(req.body?.rejectionReason || req.body?.notes, 500);
      if (decision === 'REJECT' && !reason) {
        res.status(400).json({ message: 'Please provide a reason for rejecting this edit.' });
        return;
      }

      const proposedData = tournament.pendingUpdates.data as Record<string, any>;
      const pendingDiffs = Array.isArray(tournament.pendingUpdates.changedFields)
        ? tournament.pendingUpdates.changedFields
        : tournament.lastUpdatedFields || [];

      if (decision === 'APPROVE') {
        for (const [k, v] of Object.entries(proposedData)) {
          if (k === 'startDate' || k === 'endDate') {
            (tournament as any)[k] = v ? new Date(v) : null;
          } else if (k === 'venueId') {
            (tournament as any).venueId = v && mongoose.Types.ObjectId.isValid(v) ? v : null;
          } else {
            (tournament as any)[k] = v;
          }
        }
        if (tournament.statusOverrideMode !== 'MANUAL') {
          const autoStatus = computeDateDrivenTournamentStatus(
            tournament.startDate,
            tournament.endDate
          );
          if (autoStatus) tournament.status = autoStatus;
        }
        tournament.postApprovalEditCount = (tournament.postApprovalEditCount || 0) + 1;
        tournament.reviewNotes = reason || 'Post-approval edit approved and published.';
      } else {
        tournament.reviewNotes = reason;
      }

      tournament.pendingUpdates = null;
      tournament.hasPendingPostApprovalEdit = false;
      tournament.hasUnverifiedUpdates = false;
      tournament.lastUpdatedFields = [];
      tournament.lastUpdatedAt = null;
      tournament.reviewedBy = req.user!._id as mongoose.Types.ObjectId;
      tournament.reviewedByName = req.user!.name;
      tournament.reviewedAt = new Date();
      tournament.updatedBy = req.user!._id as mongoose.Types.ObjectId;

      await tournament.save();

      await recordVerificationAudit({
        entityType: 'TOURNAMENT_ORGANISER',
        entityId: tournament._id.toString(),
        action: `ORGANISER_POST_APPROVAL_EDIT_${decision}`,
        actor: req.user!,
        previousStatus: tournament.approvalStatus,
        newStatus: tournament.approvalStatus,
        remarks:
          reason ||
          `${decision === 'APPROVE' ? 'Approved' : 'Rejected'} 1-time post-approval edit for ${tournament.name}`,
        metadata: {
          tournamentName: tournament.name,
          changedFields: pendingDiffs,
        },
      });

      const targetUserId = tournament.applicantUserId || tournament.createdBy;
      if (targetUserId) {
        await notifyUser({
          userId: targetUserId,
          type:
            decision === 'APPROVE'
              ? 'TOURNAMENT_APPLICATION_APPROVED'
              : 'TOURNAMENT_APPLICATION_REJECTED',
          title:
            decision === 'APPROVE'
              ? `Tournament Edit Published · ${tournament.name}`
              : `Tournament Edit Declined · ${tournament.name}`,
          message:
            decision === 'APPROVE'
              ? `Your 1-time tournament update for "${tournament.name}" was approved by Admin and is now live.`
              : `Your post-approval edit for "${tournament.name}" was declined: ${reason}`,
          entityType: 'Tournament',
          entityId: tournament._id.toString(),
          link: `/tournaments/${tournament._id.toString()}`,
          dedupeKey: `tour-post-edit-review-${tournament._id.toString()}-${decision}-${Date.now()}`,
        });
      }

      const serialized = serializeTournamentApplication(tournament.toObject());
      if (decision === 'APPROVE') {
        emitTournamentEvent(tournament._id.toString(), 'tournament:updated', {
          tournament: stripPrivateTournamentFields(serialized),
        });
      }

      res.json({
        tournament: serialized,
        message:
          decision === 'APPROVE'
            ? 'Post-approval edit approved and reflected live.'
            : 'Post-approval edit rejected; live tournament unchanged.',
      });
    } catch (err) {
      console.error('[AdminTournamentApps] Review post-approval edit error:', err);
      res.status(500).json({ message: 'Failed to review post-approval tournament edit.' });
    }
  }
);

// ==================== TEAM TOURNAMENT REGISTRATION WORKFLOW ====================
router.post(
  '/tournaments/:id/register',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const isAdminCaller = Boolean(
        req.user && ADMIN_PORTAL_ROLES.includes(req.user.role) && req.authPortal === 'admin'
      );
      if (!isAdminCaller) {
        const completedPlayer = await findCompletedPlayerProfile(req.user?._id);
        if (!completedPlayer) {
          res.status(412).json({
            code: 'PLAYER_ID_REQUIRED',
            message: 'Complete your Player ID registration before joining a tournament.',
          });
          return;
        }
      }
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid tournament ID.' });
        return;
      }

      const rawTournament = await Tournament.findById(id);
      if (!rawTournament) {
        res.status(404).json({ message: 'Tournament not found.' });
        return;
      }

      const syncedTournament =
        (await syncSingleTournamentStatus(Tournament, rawTournament.toObject())) || rawTournament;
      const tournament = rawTournament;

      if (tournament.isPublished === false || tournament.approvalStatus !== 'APPROVED') {
        res.status(403).json({
          message: 'Team registration is only available once the tournament is approved and published.',
        });
        return;
      }

      if (syncedTournament.status !== 'UPCOMING') {
        res.status(400).json({
          message: 'Team registration is closed because this tournament has already started.',
        });
        return;
      }

      if (tournament.registrationOpen === false) {
        res.status(400).json({
          message: 'Team registration is currently closed for this tournament.',
        });
        return;
      }

      const rawTeamIdPre =
        req.body.teamId && mongoose.Types.ObjectId.isValid(String(req.body.teamId))
          ? String(req.body.teamId)
          : '';
      const existing = await TournamentRegistration.findOne({
        tournamentId: id,
        captainUserId: req.user!._id,
        status: { $in: ['PENDING', 'PENDING_REAPPROVAL', 'APPROVED'] },
      });
      if (existing) {
        const sameTeamConflict =
          Boolean(rawTeamIdPre) && Boolean(existing.teamId) && String(existing.teamId) === rawTeamIdPre;
        res.status(409).json({
          ...(sameTeamConflict ? { code: 'TEAM_ALREADY_REGISTERED' } : {}),
          message: sameTeamConflict
            ? `"${existing.teamName}" already has an active registration in this tournament.`
            : 'You already have an active registration for this tournament.',
          registration: { ...existing.toObject(), id: existing._id.toString() },
        });
        return;
      }

      const teamName = sanitizeText(req.body.teamName, 120);
      const captainName = sanitizeText(req.body.captainName, 120) || req.user!.name;
      if (!teamName || !captainName) {
        res.status(400).json({ message: 'Team name and captain name are required.' });
        return;
      }

      const requestedMode = String(req.body.registrationMode || '').toUpperCase();
      const rawTeamId = rawTeamIdPre;
      const registrationMode: 'MY_TEAM' | 'CREATE_NEW_TEAM' | 'MANUAL' =
        requestedMode === 'MY_TEAM' && rawTeamId
          ? 'MY_TEAM'
          : requestedMode === 'CREATE_NEW_TEAM'
            ? 'CREATE_NEW_TEAM'
            : rawTeamId
              ? 'MY_TEAM'
              : 'MANUAL';

      let resolvedTeamId: mongoose.Types.ObjectId | null = null;
      if (registrationMode === 'MY_TEAM') {
        if (!rawTeamId) {
          res.status(400).json({ message: 'Please select an existing team for MY_TEAM registration.' });
          return;
        }
        const selectedTeam: any = await Team.findById(rawTeamId).lean();
        if (!selectedTeam || selectedTeam.status === 'ARCHIVED') {
          res.status(404).json({ message: 'Selected team was not found or is archived.' });
          return;
        }
        const uidStr = String(req.user!._id);
        const isCreator = selectedTeam.createdBy && String(selectedTeam.createdBy) === uidStr;
        const memberPerm: any = isCreator
          ? null
          : await TeamMembership.findOne({
              teamId: rawTeamId,
              userId: uidStr,
              status: 'APPROVED',
            }).lean();
        const roleUpper = String(memberPerm?.roleInTeam || '').toUpperCase();
        const canRegisterTeam =
          isCreator ||
          ['CAPTAIN', 'VICE_CAPTAIN', 'MANAGER', 'COACH'].includes(roleUpper) ||
          Boolean(memberPerm?.permissions?.editTeam || memberPerm?.permissions?.lockRoster);
        if (!canRegisterTeam) {
          res.status(403).json({
            message: 'You must be Captain, Manager, Coach, or Creator of this team to register it.',
          });
          return;
        }

        const duplicateTeamReg = await TournamentRegistration.findOne({
          tournamentId: id,
          teamId: rawTeamId,
          status: { $in: ['PENDING', 'PENDING_REAPPROVAL', 'APPROVED'] },
        }).lean();
        if (duplicateTeamReg) {
          res.status(409).json({
            code: 'TEAM_ALREADY_REGISTERED',
            message: `"${selectedTeam.name}" already has an active registration in this tournament.`,
          });
          return;
        }
        resolvedTeamId = selectedTeam._id as mongoose.Types.ObjectId;
      }

      const rosterCheck = normalizeAndValidateRoster(req.body.roster, tournament.sportType);
      if ('error' in rosterCheck) {
        res.status(400).json({ message: rosterCheck.error });
        return;
      }
      const roster = rosterCheck.roster;

      if (roster.length === 0) {
        res.status(400).json({ message: 'Please add at least one player to your team roster.' });
        return;
      }

      const dupConflict = await findDuplicateTournamentPlayerIds({
        tournamentId: id,
        roster,
      });
      if (dupConflict) {
        res.status(409).json({
          code: 'DUPLICATE_PLAYER_IN_TOURNAMENT',
          uniquePlayerId: dupConflict.uniquePlayerId,
          conflictingTeamName: dupConflict.conflictingTeamName,
          message: `Player ID "${dupConflict.uniquePlayerId}" is already registered in "${dupConflict.conflictingTeamName}" for this tournament.`,
        });
        return;
      }

      if (registrationMode === 'CREATE_NEW_TEAM') {
        const newTeam: any = await Team.create({
          name: teamName,
          shortName: sanitizeText(req.body.teamShortName, 12).toUpperCase() || teamName.slice(0, 3).toUpperCase(),
          logoUrl: sanitizeImageUrl(req.body.teamLogoUrl),
          sportType: tournament.sportType,
          city: sanitizeText(req.body.city, 100),
          captainName,
          status: 'ACTIVE',
          createdBy: req.user!._id,
          updatedBy: req.user!._id,
        });
        resolvedTeamId = newTeam._id as mongoose.Types.ObjectId;
        await TeamMembership.create({
          teamId: newTeam._id,
          userId: req.user!._id,
          roleInTeam: 'CAPTAIN',
          permissions: getDefaultPermissionsForRole('CAPTAIN'),
          status: 'APPROVED',
          joinedVia: 'CREATOR',
          joinedAt: new Date(),
        });
        await TeamActivity.create({
          teamId: newTeam._id,
          actorUserId: req.user!._id,
          actorName: req.user!.name,
          actionType: 'TEAM_CREATED',
          metadata: { source: 'TOURNAMENT_REGISTRATION', tournamentId: String(tournament._id) },
        }).catch(() => {});
      }

      let verificationDocId: mongoose.Types.ObjectId | null = null;
      let verificationDocMeta: IStoredDocMeta | null = null;
      let resolvedVerificationDocUrl = sanitizeImageUrl(req.body.verificationDocUrl);
      if (req.body.verificationDocId && mongoose.Types.ObjectId.isValid(req.body.verificationDocId)) {
        const stored = await StoredFile.findById(req.body.verificationDocId);
        if (stored && stored.ownerUserId?.toString() === req.user!._id.toString()) {
          verificationDocId = stored._id as mongoose.Types.ObjectId;
          verificationDocMeta = {
            fileId: stored._id.toString(),
            fileName: stored.fileName,
            mimeType: stored.mimeType,
            sizeBytes: stored.sizeBytes,
            source: stored.source,
            driveFileId: stored.driveFileId || '',
            url: stored.cloudinaryUrl || '',
            cloudinaryPublicId: stored.cloudinaryPublicId || '',
            uploadedAt: stored.createdAt || new Date(),
          };
          if (stored.cloudinaryUrl) {
            resolvedVerificationDocUrl = stored.cloudinaryUrl;
          }
          stored.tournamentId = tournament._id as mongoose.Types.ObjectId;
          await stored.save();
        }
      }

      // Unified member accounts retain full team registration privileges without separate Captain role mutation.

      const payCfg = resolveTournamentPaymentConfig(tournament);
      const paymentStatus: PaymentVerificationStatus =
        payCfg.paymentType !== 'NONE' && payCfg.amount > 0 ? 'PAYMENT_PENDING' : 'NOT_REQUIRED';
      const refundStatus: DepositRefundStatus =
        payCfg.paymentType === 'SECURITY_DEPOSIT' && payCfg.amount > 0 ? 'HELD' : 'NOT_APPLICABLE';

      const reg = await TournamentRegistration.create({
        tournamentId: tournament._id,
        captainUserId: req.user!._id,
        teamId: resolvedTeamId,
        registrationMode,
        teamName,
        teamShortName: sanitizeText(req.body.teamShortName, 12).toUpperCase() || teamName.slice(0, 3).toUpperCase(),
        teamLogoUrl: sanitizeImageUrl(req.body.teamLogoUrl),
        city: sanitizeText(req.body.city, 100),
        captainName,
        captainPhone: sanitizeText(req.body.captainPhone, 30) || req.user!.phone || '',
        captainEmail: sanitizeText(req.body.captainEmail, 160) || req.user!.email,
        verificationDocUrl: resolvedVerificationDocUrl,
        verificationDocId,
        verificationDocMeta,
        verificationNotes: sanitizeText(req.body.verificationNotes, 500),
        roster,
        rosterLocked: Boolean(tournament.rosterLocked),
        feeAmount: payCfg.amount,
        feeStatus: payCfg.amount > 0 ? 'PENDING' : 'WAIVED',
        paymentType: payCfg.paymentType,
        paymentStatus,
        refundStatus,
        paymentHistory: [],
        editCount: 0,
        maxEditsAfterApproval: 2,
        editHistory: [],
        status: 'PENDING',
      });

      if (verificationDocId) {
        await StoredFile.updateOne({ _id: verificationDocId }, { $set: { registrationId: reg._id } });
      }

      await recordActivity(
        req.user!,
        'SUBMIT_TOURNAMENT_REGISTRATION',
        'TournamentRegistration',
        reg._id.toString(),
        `${teamName} -> ${tournament.name}`
      );

      await notifyTournamentAdminsAndOrganizers({
        tournamentId: tournament._id,
        type: 'REGISTRATION_SUBMITTED',
        title: `New Team Registration · ${tournament.name}`,
        message: `Captain ${captainName} registered team "${teamName}" (${roster.length} players).`,
        entityType: 'TournamentRegistration',
        entityId: reg._id.toString(),
        link: `/admin/registrations?highlight=${reg._id.toString()}`,
        dedupeKeyPrefix: `reg-sub-${reg._id.toString()}`,
        metadata: {
          tournamentId: tournament._id.toString(),
          registrationId: reg._id.toString(),
        },
      });

      res.status(201).json({
        registration: { ...reg.toObject(), id: reg._id.toString() },
        message: 'Team registration submitted for organizer approval.',
      });
    } catch (err) {
      console.error('[Registrations] Submit error:', err);
      res.status(500).json({ message: 'Failed to submit tournament registration.' });
    }
  }
);

router.get(
  '/tournaments/:id/my-registration',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid tournament ID.' });
        return;
      }
      const reg = await TournamentRegistration.findOne({
        tournamentId: id,
        captainUserId: req.user!._id,
      })
        .select(
          '+verificationDocUrl +verificationDocId +verificationDocMeta +verificationNotes +paymentProofFileId +paymentProofMeta +previousApprovalSnapshot'
        )
        .sort({ createdAt: -1 })
        .lean();

      let outReg: any = reg ? { ...reg, id: reg._id.toString() } : null;
      if (outReg && req.authPortal !== 'admin') {
        delete outReg.lastUpdatedFields;
        if (Array.isArray(outReg.editHistory)) {
          outReg.editHistory = outReg.editHistory.map((item: any) => {
            const { changedFields: _omitChanged, previousData: _omitPrev, ...restItem } = item || {};
            return {
              ...restItem,
              changesSummary: 'Submitted for admin verification',
            };
          });
        }
      }
      res.json({ registration: outReg });
    } catch (err) {
      console.error('[Registrations] My registration error:', err);
      res.status(500).json({ message: 'Failed to load your registration.' });
    }
  }
);

// Public approved tournament registrations (STRICTLY omits private verification docs, payment proof & phone/email)
router.get('/tournaments/:id/registrations', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid tournament ID.' });
      return;
    }
    const regs = await TournamentRegistration.find({
      tournamentId: id,
      status: 'APPROVED',
    })
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      registrations: regs.map((r) => ({
        ...stripPrivateRegistrationFields(r),
        id: r._id.toString(),
      })),
    });
  } catch (err) {
    console.error('[Registrations] Public list error:', err);
    res.status(500).json({ message: 'Failed to load approved registrations.' });
  }
});

router.patch(
  '/registrations/:id',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid registration ID.' });
        return;
      }
      const reg = await TournamentRegistration.findById(id).select(
        '+verificationDocUrl +verificationDocId +verificationDocMeta +verificationNotes +paymentProofFileId +paymentProofMeta +previousApprovalSnapshot'
      );
      if (!reg) {
        res.status(404).json({ message: 'Registration not found.' });
        return;
      }
      if (reg.captainUserId.toString() !== req.user!._id.toString()) {
        res.status(403).json({ message: 'Forbidden: Only the submitting captain can edit this registration.' });
        return;
      }
      if (reg.status === 'WITHDRAWN') {
        res.status(409).json({ message: 'Withdrawn registrations cannot be edited.' });
        return;
      }

      const isPostApprovalEdit = reg.status === 'APPROVED' || reg.status === 'PENDING_REAPPROVAL';
      const maxEdits = reg.maxEditsAfterApproval || 2;
      if (isPostApprovalEdit && (reg.editCount || 0) >= maxEdits) {
        res.status(403).json({
          message: `Maximum ${maxEdits} post-approval team edits reached. Further editing is disabled.`,
        });
        return;
      }

      const parentTournament = reg.tournamentId
        ? await Tournament.findById(reg.tournamentId).lean()
        : null;
      const syncedParent = parentTournament
        ? await syncSingleTournamentStatus(Tournament, parentTournament as any)
        : null;
      if (syncedParent && syncedParent.status === 'COMPLETED') {
        res.status(400).json({ message: 'Registrations cannot be edited after the tournament is completed.' });
        return;
      }

      if (reg.rosterLocked || parentTournament?.rosterLocked) {
        res.status(409).json({
          code: 'ROSTER_LOCKED',
          message:
            'This team roster is locked for the tournament. Ask the tournament organizer to unlock or replace a player.',
        });
        return;
      }

      let parsedRoster: IRosterPlayerEntry[] | null = null;
      if (Array.isArray(req.body.roster)) {
        const rosterCheck = normalizeAndValidateRoster(
          req.body.roster,
          parentTournament?.sportType || null
        );
        if ('error' in rosterCheck) {
          res.status(400).json({ message: rosterCheck.error });
          return;
        }
        if (rosterCheck.roster.length === 0) {
          res.status(400).json({ message: 'Please keep at least one player in your team roster.' });
          return;
        }
        const dupConflict = await findDuplicateTournamentPlayerIds({
          tournamentId: String(reg.tournamentId),
          roster: rosterCheck.roster,
          excludeRegistrationId: reg._id.toString(),
        });
        if (dupConflict) {
          res.status(409).json({
            code: 'DUPLICATE_PLAYER_IN_TOURNAMENT',
            uniquePlayerId: dupConflict.uniquePlayerId,
            conflictingTeamName: dupConflict.conflictingTeamName,
            message: `Player ID "${dupConflict.uniquePlayerId}" is already registered in "${dupConflict.conflictingTeamName}" for this tournament.`,
          });
          return;
        }
        parsedRoster = rosterCheck.roster;
      }

      const previousSnapshot = {
        teamName: reg.teamName,
        teamShortName: reg.teamShortName,
        teamLogoUrl: reg.teamLogoUrl,
        city: reg.city,
        captainName: reg.captainName,
        captainPhone: reg.captainPhone,
        verificationDocId: reg.verificationDocId ? String(reg.verificationDocId) : '',
        verificationDocUrl: reg.verificationDocUrl || '',
        verificationDocMeta: reg.verificationDocMeta ? { ...reg.verificationDocMeta } : null,
        roster: Array.isArray(reg.roster)
          ? reg.roster.map((p: any) => (p.toObject ? p.toObject() : { ...p }))
          : [],
        verificationNotes: reg.verificationNotes || '',
      };

      const changedFields: string[] = [];
      if (req.body.teamName !== undefined) {
        const clean = sanitizeText(req.body.teamName, 120);
        if (clean && clean !== reg.teamName) {
          changedFields.push('Team Name');
          reg.teamName = clean;
        }
      }
      if (req.body.teamShortName !== undefined) {
        const nextShort = sanitizeText(req.body.teamShortName, 12).toUpperCase();
        if (nextShort !== reg.teamShortName) {
          changedFields.push('Short Name');
          reg.teamShortName = nextShort;
        }
      }
      if (req.body.teamLogoUrl !== undefined) {
        const nextLogo = sanitizeImageUrl(req.body.teamLogoUrl);
        if (nextLogo !== reg.teamLogoUrl) {
          changedFields.push('Team Logo');
          reg.teamLogoUrl = nextLogo;
        }
      }
      if (req.body.city !== undefined) {
        const nextCity = sanitizeText(req.body.city, 100);
        if (nextCity !== reg.city) {
          changedFields.push('City');
          reg.city = nextCity;
        }
      }
      if (req.body.captainName !== undefined) {
        const nextCap = sanitizeText(req.body.captainName, 120);
        if (nextCap && nextCap !== reg.captainName) {
          changedFields.push('Captain Name');
          reg.captainName = nextCap;
        }
      }
      if (req.body.captainPhone !== undefined) {
        const nextPhone = sanitizeText(req.body.captainPhone, 30);
        if (nextPhone !== reg.captainPhone) {
          changedFields.push('Captain Phone');
          reg.captainPhone = nextPhone;
        }
      }
      if (req.body.verificationDocUrl !== undefined) {
        reg.verificationDocUrl = sanitizeImageUrl(req.body.verificationDocUrl);
      }
      if (req.body.verificationDocId !== undefined) {
        if (req.body.verificationDocId && mongoose.Types.ObjectId.isValid(req.body.verificationDocId)) {
          const stored = await StoredFile.findById(req.body.verificationDocId);
          if (stored && stored.ownerUserId?.toString() === req.user!._id.toString()) {
            reg.verificationDocId = stored._id as mongoose.Types.ObjectId;
            reg.verificationDocMeta = {
              fileId: stored._id.toString(),
              fileName: stored.fileName,
              mimeType: stored.mimeType,
              sizeBytes: stored.sizeBytes,
              source: stored.source,
              driveFileId: stored.driveFileId || '',
              url: stored.cloudinaryUrl || '',
              cloudinaryPublicId: stored.cloudinaryPublicId || '',
              uploadedAt: stored.createdAt || new Date(),
            };
            if (stored.cloudinaryUrl) {
              reg.verificationDocUrl = stored.cloudinaryUrl;
            }
            stored.tournamentId = reg.tournamentId;
            stored.registrationId = reg._id as mongoose.Types.ObjectId;
            await stored.save();
            changedFields.push('Verification Document');
          }
        }
      }
      if (req.body.verificationNotes !== undefined) {
        const nextNotes = sanitizeText(req.body.verificationNotes, 500);
        if (nextNotes !== reg.verificationNotes) {
          changedFields.push('Notes');
          reg.verificationNotes = nextNotes;
        }
      }
      const previousPublicIds = Array.isArray(reg.roster)
        ? reg.roster
            .map((p: any) => String(p?.avatarPublicId || '').trim())
            .filter((pid: string) => pid.startsWith('maidanlive/players/'))
        : [];

      if (parsedRoster) {
        changedFields.push(`Roster (${parsedRoster.length} players)`);
        reg.roster = parsedRoster;
      }

      const structuredTeamDiffs = computeTeamRegistrationDiffs(previousSnapshot, {
        teamName: reg.teamName,
        teamShortName: reg.teamShortName,
        teamLogoUrl: reg.teamLogoUrl,
        city: reg.city,
        captainName: reg.captainName,
        captainPhone: reg.captainPhone,
        verificationDocId: reg.verificationDocId ? String(reg.verificationDocId) : '',
        verificationDocUrl: reg.verificationDocUrl || '',
        verificationDocMeta: reg.verificationDocMeta,
        verificationNotes: reg.verificationNotes || '',
        roster: Array.isArray(reg.roster)
          ? reg.roster.map((p: any) => (p.toObject ? p.toObject() : { ...p }))
          : [],
      });

      if (structuredTeamDiffs.length > 0) {
        reg.lastUpdatedFields = structuredTeamDiffs;
        reg.lastUpdatedAt = new Date();
        reg.hasUnverifiedUpdates = true;
      }

      const cleanupRemovedRosterPhotos = () => {
        if (!parsedRoster || previousPublicIds.length === 0) return;
        const nextSet = new Set(
          (reg.roster || []).map((p: any) => String(p?.avatarPublicId || '').trim()).filter(Boolean)
        );
        for (const oldPid of previousPublicIds) {
          if (!nextSet.has(oldPid)) {
            void deleteFromCloudinary(oldPid);
          }
        }
      };

      if (isPostApprovalEdit) {
        const prevStatus = reg.status;
        if (!reg.previousApprovalSnapshot) {
          reg.previousApprovalSnapshot = previousSnapshot;
        }
        const nextEditNumber = (reg.editCount || 0) + 1;
        reg.editCount = nextEditNumber;
        reg.status = 'PENDING_REAPPROVAL';

        const summary =
          structuredTeamDiffs.length > 0
            ? `Updated (${structuredTeamDiffs.length}): ${structuredTeamDiffs.map((d) => d.label).join(', ')}`
            : changedFields.length > 0
              ? `Updated: ${Array.from(new Set(changedFields)).join(', ')}`
              : 'Updated team registration details';

        const historyList = Array.isArray(reg.editHistory) ? reg.editHistory : [];
        historyList.push({
          editNumber: nextEditNumber,
          editedBy: req.user!._id as mongoose.Types.ObjectId,
          editedByName: req.user!.name || reg.captainName,
          editedAt: new Date(),
          previousStatus: prevStatus,
          changesSummary: summary,
          changedFields: structuredTeamDiffs,
          previousData: previousSnapshot,
          reviewStatus: 'PENDING_REAPPROVAL',
        });
        reg.editHistory = historyList;

        // Suspend active approved participation in tournament until reapproval
        if (reg.teamId) {
          const tournament = await Tournament.findById(reg.tournamentId);
          if (tournament && Array.isArray(tournament.teamIds)) {
            const teamIdStr = reg.teamId.toString();
            const filtered = tournament.teamIds.filter((tid: any) => tid.toString() !== teamIdStr);
            if (filtered.length !== tournament.teamIds.length) {
              tournament.teamIds = filtered;
              await tournament.save();
            }
          }
        }

        await reg.save();
        cleanupRemovedRosterPhotos();

        await recordVerificationAudit({
          entityType: 'TEAM',
          entityId: reg._id.toString(),
          action: 'TEAM_REGISTRATION_POST_APPROVAL_UPDATED',
          actor: req.user!,
          previousStatus: prevStatus,
          newStatus: reg.status,
          remarks: summary.slice(0, 480),
          metadata: {
            teamName: reg.teamName,
            tournamentId: reg.tournamentId.toString(),
            changedFields: structuredTeamDiffs,
          },
        });

        await recordActivity(
          req.user!,
          'EDIT_APPROVED_TEAM_REGISTRATION',
          'TournamentRegistration',
          id,
          `${reg.teamName} edit #${nextEditNumber}/2 -> PENDING_REAPPROVAL`
        );

        await notifyTournamentAdminsAndOrganizers({
          tournamentId: reg.tournamentId,
          type: 'TEAM_EDITED',
          title: `Approved Team Edited · ${reg.teamName}`,
          message: `Captain ${reg.captainName} updated "${reg.teamName}" (${structuredTeamDiffs.length || changedFields.length} change(s)). Status is now Pending Reapproval.`,
          entityType: 'TournamentRegistration',
          entityId: reg._id.toString(),
          link: `/admin/registrations?status=PENDING_REAPPROVAL&highlight=${reg._id.toString()}`,
          dedupeKeyPrefix: `team-edit-${reg._id.toString()}-${nextEditNumber}-${Date.now()}`,
          metadata: {
            tournamentId: reg.tournamentId.toString(),
            registrationId: reg._id.toString(),
            status: 'PENDING_REAPPROVAL',
          },
        });

        res.json({
          registration: { ...reg.toObject(), id: reg._id.toString() },
          message: 'Your team details have been updated and are awaiting Admin/Organizer approval.',
        });
        return;
      }

      const prevDirectStatus = reg.status;
      if (reg.status === 'REJECTED') reg.status = 'PENDING';
      await reg.save();
      cleanupRemovedRosterPhotos();

      if (structuredTeamDiffs.length > 0) {
        await recordVerificationAudit({
          entityType: 'TEAM',
          entityId: reg._id.toString(),
          action: 'TEAM_REGISTRATION_UPDATED',
          actor: req.user!,
          previousStatus: prevDirectStatus,
          newStatus: reg.status,
          remarks: `Updated ${structuredTeamDiffs.length} field(s): ${structuredTeamDiffs.map((d) => d.label).join(', ')}`.slice(0, 480),
          metadata: {
            teamName: reg.teamName,
            tournamentId: reg.tournamentId.toString(),
            changedFields: structuredTeamDiffs,
          },
        });
      }

      await recordActivity(
        req.user!,
        'EDIT_TOURNAMENT_REGISTRATION',
        'TournamentRegistration',
        id,
        `${reg.teamName} updated`
      );

      res.json({
        registration: { ...reg.toObject(), id: reg._id.toString() },
        message: 'Registration details updated.',
      });
    } catch (err) {
      console.error('[Registrations] Edit error:', err);
      res.status(500).json({ message: 'Failed to update registration.' });
    }
  }
);

router.post(
  '/registrations/:id/withdraw',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid registration ID.' });
        return;
      }
      const reg = await TournamentRegistration.findById(id);
      if (!reg) {
        res.status(404).json({ message: 'Registration not found.' });
        return;
      }
      if (reg.captainUserId.toString() !== req.user!._id.toString()) {
        res.status(403).json({ message: 'Forbidden: Only the submitting captain can withdraw.' });
        return;
      }
      reg.status = 'WITHDRAWN';
      await reg.save();
      res.json({ registration: { ...reg.toObject(), id: reg._id.toString() } });
    } catch (err) {
      console.error('[Registrations] Withdraw error:', err);
      res.status(500).json({ message: 'Failed to withdraw registration.' });
    }
  }
);

// ==================== PAYMENT PROOF UPLOAD & VERIFICATION WORKFLOW ====================
router.post(
  '/registrations/:id/payment-proof',
  authenticate,
  handleSingleUpload,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid registration ID.' });
        return;
      }

      const reg = await TournamentRegistration.findById(id).select(
        '+verificationDocUrl +verificationDocId +verificationDocMeta +verificationNotes +paymentProofFileId +paymentProofMeta'
      );
      if (!reg) {
        res.status(404).json({ message: 'Registration not found.' });
        return;
      }
      if (reg.captainUserId.toString() !== req.user!._id.toString()) {
        res.status(403).json({ message: 'Forbidden: Only the submitting captain can upload payment proof.' });
        return;
      }

      const tournament = await Tournament.findById(reg.tournamentId);
      if (!tournament) {
        res.status(404).json({ message: 'Parent tournament not found.' });
        return;
      }

      const payCfg = resolveTournamentPaymentConfig(tournament);
      if (payCfg.paymentType === 'NONE' || payCfg.amount <= 0) {
        res.status(400).json({ message: 'No entry fee or security deposit is required for this tournament.' });
        return;
      }
      if (reg.paymentStatus === 'PAYMENT_APPROVED') {
        res.status(409).json({ message: 'Payment has already been verified and approved.' });
        return;
      }

      let fileIdStr = '';
      let fileMeta: IStoredDocMeta | null = null;

      if (req.body?.storedFileId && mongoose.Types.ObjectId.isValid(req.body.storedFileId)) {
        const existingStored = await StoredFile.findById(req.body.storedFileId);
        if (!existingStored || existingStored.ownerUserId?.toString() !== req.user!._id.toString()) {
          res.status(404).json({ message: 'Referenced payment proof file not found.' });
          return;
        }
        const errMsg = validateFileSpec({
          purpose: 'PAYMENT_PROOF',
          fileName: existingStored.fileName,
          mimeType: existingStored.mimeType,
          sizeBytes: existingStored.sizeBytes,
        });
        if (errMsg) {
          res.status(400).json({ message: errMsg });
          return;
        }
        existingStored.purpose = 'PAYMENT_PROOF';
        existingStored.tournamentId = tournament._id as mongoose.Types.ObjectId;
        existingStored.registrationId = reg._id as mongoose.Types.ObjectId;
        await existingStored.save();
        fileIdStr = existingStored._id.toString();
        fileMeta = {
          fileId: fileIdStr,
          fileName: existingStored.fileName,
          mimeType: existingStored.mimeType,
          sizeBytes: existingStored.sizeBytes,
          source: existingStored.source,
          driveFileId: existingStored.driveFileId || '',
          url: existingStored.cloudinaryUrl || '',
          cloudinaryPublicId: existingStored.cloudinaryPublicId || '',
          uploadedAt: existingStored.createdAt || new Date(),
        };
      } else {
        const storedRes = await createStoredFileFromRequest({
          req,
          purpose: 'PAYMENT_PROOF',
          tournamentId: tournament._id.toString(),
          registrationId: reg._id.toString(),
        });
        if ('error' in storedRes) {
          res.status(storedRes.status).json({ message: storedRes.error });
          return;
        }
        fileIdStr = storedRes.doc._id.toString();
        fileMeta = storedRes.meta;
      }

      const refNote = sanitizeText(req.body?.referenceNote, 300);
      reg.paymentType = payCfg.paymentType;
      reg.feeAmount = payCfg.amount;
      reg.paymentProofFileId = new mongoose.Types.ObjectId(fileIdStr);
      reg.paymentProofMeta = fileMeta;
      reg.paymentStatus = 'PROOF_SUBMITTED';
      reg.paymentSubmittedAt = new Date();
      reg.paymentRejectionReason = '';
      if (refNote) reg.paymentReferenceNote = refNote;
      if (payCfg.paymentType === 'SECURITY_DEPOSIT' && (!reg.refundStatus || reg.refundStatus === 'NOT_APPLICABLE')) {
        reg.refundStatus = 'HELD';
      }

      const history = Array.isArray(reg.paymentHistory) ? reg.paymentHistory : [];
      history.push({
        action: 'PROOF_SUBMITTED',
        status: 'PROOF_SUBMITTED',
        actorId: req.user!._id as mongoose.Types.ObjectId,
        actorName: req.user!.name || reg.captainName,
        timestamp: new Date(),
        notes: refNote || `Uploaded ${fileMeta.fileName}`,
        fileId: fileIdStr,
        fileName: fileMeta.fileName,
        fileUrl: fileMeta.url || '',
      });
      reg.paymentHistory = history;
      await reg.save();

      await recordActivity(
        req.user!,
        'SUBMIT_PAYMENT_PROOF',
        'TournamentRegistration',
        id,
        `${reg.teamName} (${payCfg.paymentType} ${payCfg.amount})`
      );

      await notifyTournamentAdminsAndOrganizers({
        tournamentId: tournament._id,
        type: 'PAYMENT_SUBMITTED',
        title: `Payment Proof Submitted · ${reg.teamName}`,
        message: `${reg.teamName} submitted ${payCfg.paymentType === 'SECURITY_DEPOSIT' ? 'refundable security deposit' : 'entry fee'} proof (${payCfg.amount}) for ${tournament.name}.`,
        entityType: 'TournamentRegistration',
        entityId: reg._id.toString(),
        link: `/admin/payments?registrationId=${reg._id.toString()}`,
        dedupeKeyPrefix: `pay-sub-${reg._id.toString()}-${Date.now()}`,
        metadata: {
          tournamentId: tournament._id.toString(),
          registrationId: reg._id.toString(),
        },
      });

      res.status(201).json({
        registration: { ...reg.toObject(), id: reg._id.toString() },
        message: 'Payment proof uploaded and submitted for verification.',
      });
    } catch (err) {
      console.error('[Payments] Proof upload error:', err);
      res.status(500).json({ message: 'Failed to submit payment proof.' });
    }
  }
);

router.get(
  '/payments/:registrationId/proof',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { registrationId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(registrationId)) {
        res.status(400).json({ message: 'Invalid registration ID.' });
        return;
      }

      const reg = await TournamentRegistration.findById(registrationId)
        .select('+paymentProofFileId +paymentProofMeta')
        .lean();
      if (!reg || !reg.paymentProofFileId) {
        res.status(404).json({ message: 'Payment proof not found.' });
        return;
      }

      const isOwner = reg.captainUserId?.toString() === req.user!._id.toString();
      let isAuthorizedAdmin = false;
      if (['SUPER_ADMIN', 'ADMIN', 'TOURNAMENT_ORGANIZER'].includes(req.user!.role)) {
        const hasPerm = await hasGranularPermission(req.user!, 'registrations:review');
        const canTournament = await canManageTournament(req.user!, reg.tournamentId.toString());
        isAuthorizedAdmin = hasPerm && canTournament;
      }

      if (!isOwner && !isAuthorizedAdmin) {
        res.status(403).json({ message: 'Forbidden: You are not authorized to view this payment proof.' });
        return;
      }

      const file = await StoredFile.findById(reg.paymentProofFileId).select('+dataBase64').lean();
      if (!file || (!file.cloudinaryUrl && !file.dataBase64)) {
        res.status(404).json({ message: 'Payment proof file missing from storage.' });
        return;
      }

      await sendStoredFileResponse(res, file, req.query.download === '1');
    } catch (err) {
      console.error('[Payments] Fetch proof error:', err);
      res.status(500).json({ message: 'Failed to retrieve payment proof.' });
    }
  }
);

router.get(
  '/admin/payments',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const ok = await hasGranularPermission(req.user!, 'registrations:review');
      if (!ok) {
        res.status(403).json({ message: 'Forbidden: Payment & registration verification permission required.' });
        return;
      }

      const query: Record<string, unknown> = {
        $or: [{ paymentType: { $in: ['ENTRY_FEE', 'SECURITY_DEPOSIT'] } }, { feeAmount: { $gt: 0 } }],
      };
      if (
        typeof req.query.paymentStatus === 'string' &&
        [
          'PAYMENT_PENDING',
          'PROOF_SUBMITTED',
          'UNDER_VERIFICATION',
          'PAYMENT_APPROVED',
          'PAYMENT_REJECTED',
        ].includes(req.query.paymentStatus)
      ) {
        query.paymentStatus = req.query.paymentStatus;
      }
      if (
        typeof req.query.tournamentId === 'string' &&
        mongoose.Types.ObjectId.isValid(req.query.tournamentId)
      ) {
        query.tournamentId = req.query.tournamentId;
      }

      const regs = await TournamentRegistration.find(query)
        .select('+paymentProofFileId +paymentProofMeta +verificationNotes')
        .populate('tournamentId', 'name sportType paymentMode registrationFee securityDepositAmount refundPolicy')
        .sort({ paymentSubmittedAt: -1, createdAt: -1 })
        .lean();

      const filtered = [];
      for (const r of regs as any[]) {
        const tid = r.tournamentId?._id?.toString() || r.tournamentId?.toString() || '';
        if (req.user!.role === 'TOURNAMENT_ORGANIZER' && tid) {
          const allowed = await canManageTournament(req.user!, tid);
          if (!allowed) continue;
        }
        filtered.push({
          ...r,
          id: r._id.toString(),
          tournament: r.tournamentId
            ? { ...r.tournamentId, id: r.tournamentId._id?.toString() || '' }
            : null,
        });
      }

      res.json({ payments: filtered });
    } catch (err) {
      console.error('[AdminPayments] List error:', err);
      res.status(500).json({ message: 'Failed to load payment verification queue.' });
    }
  }
);

router.post(
  '/admin/payments/:registrationId/verify',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const ok = await hasGranularPermission(req.user!, 'registrations:review');
      if (!ok) {
        res.status(403).json({ message: 'Forbidden: Payment verification permission required.' });
        return;
      }

      const { registrationId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(registrationId)) {
        res.status(400).json({ message: 'Invalid registration ID.' });
        return;
      }

      const reg = await TournamentRegistration.findById(registrationId).select(
        '+paymentProofFileId +paymentProofMeta'
      );
      if (!reg) {
        res.status(404).json({ message: 'Registration not found.' });
        return;
      }

      const allowed = await canManageTournament(req.user!, reg.tournamentId.toString());
      if (!allowed) {
        res.status(403).json({ message: 'Forbidden: Not authorized for this tournament.' });
        return;
      }

      const decision = String(req.body?.decision || '').toUpperCase();
      if (!['UNDER_VERIFICATION', 'APPROVE', 'REJECT'].includes(decision)) {
        res.status(400).json({ message: 'Decision must be UNDER_VERIFICATION, APPROVE, or REJECT.' });
        return;
      }

      if (decision === 'APPROVE' && reg.paymentStatus === 'PAYMENT_APPROVED') {
        res.status(409).json({ message: 'This payment has already been approved.' });
        return;
      }

      if (decision === 'APPROVE' && !reg.paymentProofFileId) {
        res.status(400).json({ message: 'Cannot approve payment without an uploaded payment proof.' });
        return;
      }

      const reason = sanitizeText(req.body?.rejectionReason || req.body?.notes, 500);
      if (decision === 'REJECT' && !reason) {
        res.status(400).json({ message: 'Rejection reason is required when rejecting payment.' });
        return;
      }

      const tournament = await Tournament.findById(reg.tournamentId).select('name paymentMode').lean();
      const history = Array.isArray(reg.paymentHistory) ? reg.paymentHistory : [];

      if (decision === 'UNDER_VERIFICATION') {
        reg.paymentStatus = 'UNDER_VERIFICATION';
        history.push({
          action: 'MARKED_UNDER_VERIFICATION',
          status: 'UNDER_VERIFICATION',
          actorId: req.user!._id as mongoose.Types.ObjectId,
          actorName: req.user!.name,
          timestamp: new Date(),
          notes: reason || 'Payment proof moved to verification review.',
        });
      } else if (decision === 'APPROVE') {
        reg.paymentStatus = 'PAYMENT_APPROVED';
        reg.feeStatus = 'PAID';
        reg.paymentVerifiedBy = req.user!._id as mongoose.Types.ObjectId;
        reg.paymentVerifiedByName = req.user!.name;
        reg.paymentVerifiedAt = new Date();
        reg.paymentRejectionReason = '';
        if (reg.paymentType === 'SECURITY_DEPOSIT') {
          reg.refundStatus = 'HELD';
        }
        history.push({
          action: 'PAYMENT_APPROVED',
          status: 'PAYMENT_APPROVED',
          actorId: req.user!._id as mongoose.Types.ObjectId,
          actorName: req.user!.name,
          timestamp: new Date(),
          notes: reason || 'Payment verified and approved.',
        });
      } else {
        reg.paymentStatus = 'PAYMENT_REJECTED';
        reg.feeStatus = 'PENDING';
        reg.paymentVerifiedBy = req.user!._id as mongoose.Types.ObjectId;
        reg.paymentVerifiedByName = req.user!.name;
        reg.paymentVerifiedAt = new Date();
        reg.paymentRejectionReason = reason;
        history.push({
          action: 'PAYMENT_REJECTED',
          status: 'PAYMENT_REJECTED',
          actorId: req.user!._id as mongoose.Types.ObjectId,
          actorName: req.user!.name,
          timestamp: new Date(),
          notes: reason,
        });
      }

      reg.paymentHistory = history;
      await reg.save();

      await recordActivity(
        req.user!,
        `PAYMENT_${decision}`,
        'TournamentRegistration',
        registrationId,
        `${reg.teamName} -> ${reg.paymentStatus}`
      );

      if (decision === 'APPROVE' || decision === 'REJECT') {
        await notifyUser({
          userId: reg.captainUserId,
          type: decision === 'APPROVE' ? 'PAYMENT_APPROVED' : 'PAYMENT_REJECTED',
          title:
            decision === 'APPROVE'
              ? `Payment Approved · ${reg.teamName}`
              : `Payment Rejected · ${reg.teamName}`,
          message:
            decision === 'APPROVE'
              ? `Your payment for "${reg.teamName}" in ${tournament?.name || 'Tournament'} has been verified and approved.`
              : `Your payment proof for "${reg.teamName}" was rejected: ${reason}`,
          entityType: 'TournamentRegistration',
          entityId: reg._id.toString(),
          link: `/tournaments/${reg.tournamentId.toString()}?tab=register`,
          dedupeKey: `pay-${decision}-${registrationId}-${Date.now()}`,
          metadata: {
            tournamentId: reg.tournamentId.toString(),
            registrationId: reg._id.toString(),
            tab: 'register',
          },
        });
      }

      res.json({
        registration: { ...reg.toObject(), id: reg._id.toString() },
        message:
          decision === 'APPROVE'
            ? 'Payment approved successfully.'
            : decision === 'REJECT'
              ? 'Payment rejected and captain notified.'
              : 'Payment marked as Under Verification.',
      });
    } catch (err) {
      console.error('[AdminPayments] Verify error:', err);
      res.status(500).json({ message: 'Failed to update payment verification.' });
    }
  }
);

router.patch(
  '/admin/payments/:registrationId/refund',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const ok = await hasGranularPermission(req.user!, 'registrations:review');
      if (!ok) {
        res.status(403).json({ message: 'Forbidden: Registration & deposit management permission required.' });
        return;
      }

      const { registrationId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(registrationId)) {
        res.status(400).json({ message: 'Invalid registration ID.' });
        return;
      }

      const reg = await TournamentRegistration.findById(registrationId).select(
        '+paymentProofFileId +paymentProofMeta'
      );
      if (!reg) {
        res.status(404).json({ message: 'Registration not found.' });
        return;
      }
      const allowed = await canManageTournament(req.user!, reg.tournamentId.toString());
      if (!allowed) {
        res.status(403).json({ message: 'Forbidden: Not authorized for this tournament.' });
        return;
      }
      if (reg.paymentType !== 'SECURITY_DEPOSIT') {
        res.status(400).json({ message: 'Refund tracking applies only to Refundable Security Deposits.' });
        return;
      }

      const nextStatus = String(req.body?.refundStatus || '').toUpperCase() as DepositRefundStatus;
      if (!['HELD', 'REFUND_INITIATED', 'REFUNDED', 'FORFEITED'].includes(nextStatus)) {
        res.status(400).json({ message: 'Invalid deposit refund status.' });
        return;
      }

      const note = sanitizeText(req.body?.notes, 300);
      reg.refundStatus = nextStatus;
      const history = Array.isArray(reg.paymentHistory) ? reg.paymentHistory : [];
      history.push({
        action: `DEPOSIT_${nextStatus}`,
        status: nextStatus,
        actorId: req.user!._id as mongoose.Types.ObjectId,
        actorName: req.user!.name,
        timestamp: new Date(),
        notes: note || `Security deposit status changed to ${nextStatus}`,
      });
      reg.paymentHistory = history;
      await reg.save();

      await notifyUser({
        userId: reg.captainUserId,
        type: 'REGISTRATION_REVIEWED',
        title: `Security Deposit Update · ${reg.teamName}`,
        message: `Your refundable security deposit status is now ${nextStatus.replace(/_/g, ' ')}.${note ? ` ${note}` : ''}`,
        entityType: 'TournamentRegistration',
        entityId: reg._id.toString(),
        link: `/tournaments/${reg.tournamentId.toString()}?tab=register`,
        dedupeKey: `dep-ref-${registrationId}-${nextStatus}-${Date.now()}`,
        metadata: {
          tournamentId: reg.tournamentId.toString(),
          registrationId: reg._id.toString(),
          tab: 'register',
        },
      });

      res.json({ registration: { ...reg.toObject(), id: reg._id.toString() } });
    } catch (err) {
      console.error('[AdminPayments] Refund error:', err);
      res.status(500).json({ message: 'Failed to update security deposit status.' });
    }
  }
);

router.get(
  '/admin/registrations',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const ok = await hasGranularPermission(req.user!, 'registrations:review');
      if (!ok) {
        res.status(403).json({ message: 'Forbidden: Registration review permission required.' });
        return;
      }

      const query: Record<string, unknown> = {};
      if (
        typeof req.query.status === 'string' &&
        ['PENDING', 'PENDING_REAPPROVAL', 'APPROVED', 'REJECTED', 'WITHDRAWN'].includes(req.query.status)
      ) {
        query.status = req.query.status;
      }
      if (
        typeof req.query.tournamentId === 'string' &&
        mongoose.Types.ObjectId.isValid(req.query.tournamentId)
      ) {
        query.tournamentId = req.query.tournamentId;
      }

      const regs = await TournamentRegistration.find(query)
        .select(
          '+verificationDocUrl +verificationDocId +verificationDocMeta +verificationNotes +paymentProofFileId +paymentProofMeta +previousApprovalSnapshot'
        )
        .populate('tournamentId', 'name sportType paymentMode registrationFee securityDepositAmount')
        .sort({ createdAt: -1 })
        .lean();

      res.json({
        registrations: regs.map((r: any) => ({
          ...r,
          id: r._id.toString(),
          tournament: r.tournamentId
            ? { ...r.tournamentId, id: r.tournamentId._id?.toString() || '' }
            : null,
        })),
      });
    } catch (err) {
      console.error('[AdminRegistrations] List error:', err);
      res.status(500).json({ message: 'Failed to load tournament registrations.' });
    }
  }
);

router.post(
  '/admin/registrations/:id/review',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const ok = await hasGranularPermission(req.user!, 'registrations:review');
      if (!ok) {
        res.status(403).json({ message: 'Forbidden: Registration review permission required.' });
        return;
      }

      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid registration ID.' });
        return;
      }

      const decision =
        req.body.decision === 'APPROVED'
          ? 'APPROVED'
          : req.body.decision === 'REJECTED'
            ? 'REJECTED'
            : null;
      if (!decision) {
        res.status(400).json({ message: 'Decision must be APPROVED or REJECTED.' });
        return;
      }

      const reg = await TournamentRegistration.findById(id).select(
        '+verificationDocUrl +verificationDocId +verificationDocMeta +verificationNotes +paymentProofFileId +paymentProofMeta +previousApprovalSnapshot'
      );
      if (!reg) {
        res.status(404).json({ message: 'Registration not found.' });
        return;
      }

      const tournament = await Tournament.findById(reg.tournamentId);
      if (!tournament) {
        res.status(404).json({ message: 'Parent tournament not found.' });
        return;
      }

      const allowed = await canManageTournament(req.user!, tournament._id.toString());
      if (!allowed) {
        res.status(403).json({ message: 'Forbidden: You are not authorized to review teams for this tournament.' });
        return;
      }

      const payCfg = resolveTournamentPaymentConfig(tournament);
      if (
        decision === 'APPROVED' &&
        payCfg.paymentType !== 'NONE' &&
        payCfg.amount > 0 &&
        reg.paymentStatus !== 'PAYMENT_APPROVED'
      ) {
        res.status(400).json({
          message: `Cannot approve team until ${
            payCfg.paymentType === 'SECURITY_DEPOSIT' ? 'refundable security deposit' : 'entry fee'
          } payment is verified and approved.`,
        });
        return;
      }

      const wasAlreadyApproved = reg.status === 'APPROVED';
      const wasPendingReapproval = reg.status === 'PENDING_REAPPROVAL';
      reg.status = decision;
      reg.reviewNotes = sanitizeText(req.body.reviewNotes, 400);
      reg.reviewedBy = req.user!._id as mongoose.Types.ObjectId;
      reg.reviewedAt = new Date();

      if (Array.isArray(reg.editHistory) && reg.editHistory.length > 0) {
        const lastIdx = reg.editHistory.length - 1;
        if (reg.editHistory[lastIdx].reviewStatus === 'PENDING_REAPPROVAL') {
          reg.editHistory[lastIdx].reviewStatus = decision;
          reg.editHistory[lastIdx].reviewedByName = req.user!.name;
          reg.editHistory[lastIdx].reviewedAt = new Date();
          reg.editHistory[lastIdx].reviewNotes = reg.reviewNotes;
        }
      }

      const staleCloudinaryPublicIds: string[] = [];

      if (decision === 'APPROVED') {
        if (!reg.teamId) {
          const team = await Team.create({
            name: reg.teamName,
            shortName: reg.teamShortName || reg.teamName.slice(0, 3).toUpperCase(),
            logoUrl: reg.teamLogoUrl || '',
            sportType: tournament.sportType,
            city: reg.city || '',
            captainName: reg.captainName,
            tournamentId: tournament._id,
            createdBy: req.user!._id,
            updatedBy: req.user!._id,
          });
          reg.teamId = team._id as mongoose.Types.ObjectId;
          await ensureCreatorMembership(team._id, req.user!._id, 'CREATOR');
          if (reg.captainUserId && String(reg.captainUserId) !== String(req.user!._id)) {
            await ensureCreatorMembership(team._id, reg.captainUserId, 'ROSTER_SYNC');
          }

          const uniqueRoster = dedupeRosterEntries(reg.roster || []);
          for (const entry of uniqueRoster) {
            await Player.create({
              name: entry.name,
              teamId: team._id,
              sportType: tournament.sportType,
              role: entry.role || '',
              jerseyNumber: entry.jerseyNumber ?? null,
              avatarUrl: entry.avatarUrl || '',
              avatarPublicId: entry.avatarUrl ? entry.avatarPublicId || '' : '',
              dateOfBirth: entry.dateOfBirth || '',
              isMinor: Boolean(entry.isMinor),
              isVerified: true,
              verifiedBy: req.user!._id,
              createdBy: req.user!._id,
              updatedBy: req.user!._id,
            });
          }
        } else {
          const existingLinkedTeam: any = await Team.findById(reg.teamId).select('tournamentId').lean();
          const isTournamentScopedTeam = Boolean(
            existingLinkedTeam?.tournamentId &&
              String(existingLinkedTeam.tournamentId) === String(tournament._id)
          );

          if (isTournamentScopedTeam) {
            // Non-destructive re-approval for tournament-scoped auto-created teams
            await Team.updateOne(
              { _id: reg.teamId },
              {
                $set: {
                  name: reg.teamName,
                  shortName: reg.teamShortName || reg.teamName.slice(0, 3).toUpperCase(),
                  logoUrl: reg.teamLogoUrl || '',
                  city: reg.city || '',
                  captainName: reg.captainName,
                  updatedBy: req.user!._id,
                },
              }
            );

            const existingPlayers = await Player.find({
              teamId: buildIdMatchFilter(String(reg.teamId)),
            }).select('+avatarPublicId');
            const existingByName = new Map<string, (typeof existingPlayers)[number]>();
            for (const ep of existingPlayers) {
              const key = String(ep.name || '').trim().toLowerCase();
              if (key && !existingByName.has(key)) {
                existingByName.set(key, ep);
              }
            }

            const matchedIds = new Set<string>();
            const uniqueRoster = dedupeRosterEntries(reg.roster || []);

            for (const entry of uniqueRoster) {
              const key = entry.name.trim().toLowerCase();
              const existing = existingByName.get(key);
              if (existing) {
                matchedIds.add(existing._id.toString());
                const prevPid = String(existing.avatarPublicId || '').trim();
                const nextUrl = entry.avatarUrl || '';
                const nextPid = nextUrl
                  ? entry.avatarPublicId || (nextUrl === existing.avatarUrl ? prevPid : '')
                  : '';

                existing.name = entry.name;
                existing.sportType = tournament.sportType;
                existing.role = entry.role || '';
                existing.jerseyNumber = entry.jerseyNumber ?? null;
                existing.dateOfBirth = entry.dateOfBirth || '';
                existing.isMinor = Boolean(entry.isMinor);
                existing.avatarUrl = nextUrl;
                existing.avatarPublicId = nextPid;
                existing.isVerified = true;
                existing.verifiedBy = req.user!._id as mongoose.Types.ObjectId;
                existing.updatedBy = req.user!._id as mongoose.Types.ObjectId;
                await existing.save();

                if (prevPid && prevPid !== nextPid && prevPid.startsWith('maidanlive/players/')) {
                  staleCloudinaryPublicIds.push(prevPid);
                }
              } else {
                await Player.create({
                  name: entry.name,
                  teamId: reg.teamId,
                  sportType: tournament.sportType,
                  role: entry.role || '',
                  jerseyNumber: entry.jerseyNumber ?? null,
                  avatarUrl: entry.avatarUrl || '',
                  avatarPublicId: entry.avatarUrl ? entry.avatarPublicId || '' : '',
                  dateOfBirth: entry.dateOfBirth || '',
                  isMinor: Boolean(entry.isMinor),
                  isVerified: true,
                  verifiedBy: req.user!._id,
                  createdBy: req.user!._id,
                  updatedBy: req.user!._id,
                });
              }
            }

            for (const ep of existingPlayers) {
              if (!matchedIds.has(ep._id.toString())) {
                const epPid = String(ep.avatarPublicId || '').trim();
                await deleteDocByAnyId(Player, ep._id.toString());
                if (epPid && epPid.startsWith('maidanlive/players/')) {
                  staleCloudinaryPublicIds.push(epPid);
                }
              }
            }
          }
          // Note: For persistent user-owned teams (MY_TEAM / CREATE_NEW_TEAM), TournamentRegistration.roster remains an isolated snapshot and never mutates/deletes live Team squad members.
        }

        const currentTeamIds = Array.isArray(tournament.teamIds) ? tournament.teamIds : [];
        if (!currentTeamIds.some((tid: any) => tid.toString() === reg.teamId!.toString())) {
          tournament.teamIds = [...currentTeamIds, reg.teamId as mongoose.Types.ObjectId];
          await tournament.save();
        }
      } else if (decision === 'REJECTED' && reg.teamId) {
        const currentTeamIds = Array.isArray(tournament.teamIds) ? tournament.teamIds : [];
        const filtered = currentTeamIds.filter((tid: any) => tid.toString() !== reg.teamId!.toString());
        if (filtered.length !== currentTeamIds.length) {
          tournament.teamIds = filtered;
          await tournament.save();
        }
      }

      const prevRegStatusForAudit = reg.status;
      const verifiedTeamDiffs = Array.isArray(reg.lastUpdatedFields) ? reg.lastUpdatedFields : [];
      if (decision === 'APPROVED') {
        reg.hasUnverifiedUpdates = false;
        reg.lastUpdatedFields = [];
        reg.lastUpdatedAt = null;
      }
      await reg.save();

      for (const oldPid of staleCloudinaryPublicIds) {
        void deleteFromCloudinary(oldPid);
      }

      await recordVerificationAudit({
        entityType: 'TEAM',
        entityId: reg._id.toString(),
        action:
          decision === 'APPROVED'
            ? wasPendingReapproval
              ? 'TEAM_REGISTRATION_REAPPROVED'
              : 'TEAM_REGISTRATION_APPROVED'
            : 'TEAM_REGISTRATION_REJECTED',
        actor: req.user!,
        previousStatus: prevRegStatusForAudit,
        newStatus: decision,
        remarks: reg.reviewNotes || `${reg.teamName} -> ${decision}`,
        metadata: {
          teamName: reg.teamName,
          tournamentId: reg.tournamentId.toString(),
          ...(verifiedTeamDiffs.length > 0 ? { changedFields: verifiedTeamDiffs } : {}),
        },
      });

      await recordActivity(
        req.user!,
        decision === 'APPROVED'
          ? wasPendingReapproval
            ? 'REAPPROVE_REGISTRATION'
            : 'APPROVE_REGISTRATION'
          : 'REJECT_REGISTRATION',
        'TournamentRegistration',
        id,
        `${reg.teamName} -> ${decision}`
      );

      await notifyUser({
        userId: reg.captainUserId,
        type: 'REGISTRATION_REVIEWED',
        title:
          decision === 'APPROVED'
            ? wasPendingReapproval
              ? `Updated Team Reapproved: ${reg.teamName}`
              : `Team Approved: ${reg.teamName}`
            : `Registration Update: ${reg.teamName}`,
        message:
          decision === 'APPROVED'
            ? wasPendingReapproval
              ? `Your edited team details for "${reg.teamName}" have been reapproved for ${tournament.name}!`
              : `Your team "${reg.teamName}" was approved for ${tournament.name}!`
            : `Your registration for "${reg.teamName}" in ${tournament.name} was declined. ${reg.reviewNotes || ''}`.trim(),
        entityType: 'TournamentRegistration',
        entityId: reg._id.toString(),
        link: `/tournaments/${tournament._id.toString()}?tab=register`,
        dedupeKey: `reg-review-${id}-${decision}-${Date.now()}`,
        metadata: {
          tournamentId: tournament._id.toString(),
          registrationId: reg._id.toString(),
          tab: 'register',
        },
      });

      if (decision === 'APPROVED' && !wasAlreadyApproved && reg.captainUserId && reg.teamId) {
        const priorTeamCycles = await ApprovalCelebrationEvent.countDocuments({
          userId: reg.captainUserId,
          entityType: 'team',
          entityId: reg.teamId.toString(),
        });
        await triggerApprovalCelebration({
          userId: reg.captainUserId,
          entityType: 'team',
          entityId: reg.teamId.toString(),
          entityName: reg.teamName,
          approvalCycle: priorTeamCycles + 1,
          targetRoute: `/teams/${reg.teamId.toString()}`,
          skipNotification: true,
        });
      }

      res.json({ registration: { ...reg.toObject(), id: reg._id.toString() } });
    } catch (err) {
      console.error('[AdminRegistrations] Review error:', err);
      res.status(500).json({ message: 'Failed to review tournament registration.' });
    }
  }
);

// ==================== ORGANIZER ROSTER LOCKING & REPLACEMENT WORKFLOW ====================
async function canOperateOrganizerRoster(
  user: AuthenticatedRequest['user'],
  tournament: any
): Promise<boolean> {
  if (!user || !tournament) return false;
  if (isTournamentPublisher(user, tournament)) return true;
  if (
    ['SUPER_ADMIN', 'ADMIN'].includes(user.role) ||
    (user.permissions?.manageTournaments && (await hasGranularPermission(user, 'registrations:review')))
  ) {
    return await canManageTournament(user, tournament._id.toString());
  }
  return false;
}

router.get(
  '/tournaments/:id/organizer-registrations',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid tournament ID.' });
        return;
      }
      const tournament: any = await Tournament.findById(id).lean();
      if (!tournament) {
        res.status(404).json({ message: 'Tournament not found.' });
        return;
      }
      if (!(await canOperateOrganizerRoster(req.user, tournament))) {
        res.status(403).json({
          message: 'Forbidden: Only the tournament organizer/publisher or authorized admin can inspect full rosters.',
        });
        return;
      }

      const regs: any[] = await TournamentRegistration.find({
        tournamentId: id,
        status: { $ne: 'WITHDRAWN' },
      })
        .sort({ createdAt: -1 })
        .lean();

      res.json({
        tournamentRosterLocked: Boolean(tournament.rosterLocked),
        requireRosterApproval: Boolean(tournament.requireRosterApproval),
        rosterLockHistory: tournament.rosterLockHistory || [],
        registrations: regs.map((r) => ({
          ...stripPrivateRegistrationFields(r),
          captainPhone: r.captainPhone || '',
          captainEmail: r.captainEmail || '',
          rosterLocked: Boolean(r.rosterLocked || tournament.rosterLocked),
          rosterLockHistory: r.rosterLockHistory || [],
          id: String(r._id),
        })),
      });
    } catch (err) {
      console.error('[OrganizerRegistrations] List error:', err);
      res.status(500).json({ message: 'Failed to load tournament registrations.' });
    }
  }
);

router.patch(
  '/tournaments/:id/roster-lock',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid tournament ID.' });
        return;
      }
      const tournament: any = await Tournament.findById(id);
      if (!tournament) {
        res.status(404).json({ message: 'Tournament not found.' });
        return;
      }
      if (!(await canOperateOrganizerRoster(req.user, tournament))) {
        res.status(403).json({
          message: 'Forbidden: Only the tournament organizer or admin can lock or unlock tournament rosters.',
        });
        return;
      }

      const lock = Boolean(req.body?.rosterLocked);
      const reason = sanitizeText(req.body?.reason, 300);
      if (reason.length < 3) {
        res.status(400).json({
          message: 'Please enter a reason (at least 3 characters) for changing tournament roster lock state.',
        });
        return;
      }

      const applyToRegistrations = req.body?.applyToRegistrations !== false;
      const now = new Date();
      tournament.rosterLocked = lock;
      tournament.rosterLockedAt = lock ? now : null;
      tournament.rosterLockedBy = lock ? (req.user!._id as mongoose.Types.ObjectId) : null;
      tournament.rosterLockHistory = [
        ...(Array.isArray(tournament.rosterLockHistory) ? tournament.rosterLockHistory : []),
        {
          action: lock ? 'TOURNAMENT_LOCKED' : 'TOURNAMENT_UNLOCKED',
          actorId: req.user!._id as mongoose.Types.ObjectId,
          actorName: req.user!.name,
          timestamp: now,
          reason,
        },
      ];
      await tournament.save();

      if (applyToRegistrations) {
        const activeRegs: any[] = await TournamentRegistration.find({
          tournamentId: id,
          status: { $in: ['PENDING', 'PENDING_REAPPROVAL', 'APPROVED'] },
        });
        for (const r of activeRegs) {
          r.rosterLocked = lock;
          r.rosterLockedAt = lock ? now : null;
          r.rosterLockedBy = lock ? (req.user!._id as mongoose.Types.ObjectId) : null;
          r.rosterLockHistory = [
            ...(Array.isArray(r.rosterLockHistory) ? r.rosterLockHistory : []),
            {
              action: lock ? 'LOCKED' : 'UNLOCKED',
              actorId: req.user!._id as mongoose.Types.ObjectId,
              actorName: req.user!.name,
              timestamp: now,
              reason: `Tournament-wide: ${reason}`,
            },
          ];
          await r.save();
          if (r.captainUserId) {
            await notifyUser({
              userId: r.captainUserId,
              type: lock ? 'ROSTER_LOCKED' : 'ROSTER_UNLOCKED',
              title: lock
                ? `Roster Locked · ${tournament.name}`
                : `Roster Unlocked · ${tournament.name}`,
              message: `${req.user!.name} ${lock ? 'locked' : 'unlocked'} team rosters for ${tournament.name}. Reason: ${reason}.`,
              entityType: 'TournamentRegistration',
              entityId: r._id.toString(),
              link: `/tournaments/${id}?tab=register`,
              dedupeKey: `reg-tour-lock-${r._id.toString()}-${lock}-${Date.now()}`,
              metadata: { tournamentId: id, registrationId: r._id.toString() },
            });
          }
        }
      }

      await recordVerificationAudit({
        entityType: 'TOURNAMENT_ORGANISER',
        entityId: id,
        action: lock ? 'TOURNAMENT_ROSTERS_LOCKED' : 'TOURNAMENT_ROSTERS_UNLOCKED',
        actor: req.user!,
        previousStatus: lock ? 'UNLOCKED' : 'LOCKED',
        newStatus: lock ? 'LOCKED' : 'UNLOCKED',
        remarks: reason,
        metadata: { tournamentName: tournament.name, applyToRegistrations },
      });

      emitTournamentEvent(id, 'tournament:updated', {
        tournament: stripPrivateTournamentFields({ ...tournament.toObject(), id }),
      });

      res.json({
        ok: true,
        rosterLocked: tournament.rosterLocked,
        rosterLockHistory: tournament.rosterLockHistory,
      });
    } catch (err) {
      console.error('[OrganizerRegistrations] Tournament roster-lock error:', err);
      res.status(500).json({ message: 'Failed to update tournament roster lock.' });
    }
  }
);

router.patch(
  '/tournaments/:id/registrations/:regId/roster-lock',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, regId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(regId)) {
        res.status(400).json({ message: 'Invalid tournament or registration ID.' });
        return;
      }
      const [tournament, reg]: any[] = await Promise.all([
        Tournament.findById(id),
        TournamentRegistration.findOne({ _id: regId, tournamentId: id }),
      ]);
      if (!tournament || !reg) {
        res.status(404).json({ message: 'Tournament or team registration not found.' });
        return;
      }
      if (!(await canOperateOrganizerRoster(req.user, tournament))) {
        res.status(403).json({
          message: 'Forbidden: Only the tournament organizer or authorized admin can lock/unlock a team roster.',
        });
        return;
      }

      const lock = Boolean(req.body?.rosterLocked);
      const reason = sanitizeText(req.body?.reason, 300);
      if (reason.length < 3) {
        res.status(400).json({
          message: 'Please provide a clear reason (at least 3 characters) to lock or unlock this roster.',
        });
        return;
      }

      const now = new Date();
      reg.rosterLocked = lock;
      reg.rosterLockedAt = lock ? now : null;
      reg.rosterLockedBy = lock ? (req.user!._id as mongoose.Types.ObjectId) : null;
      reg.rosterLockHistory = [
        ...(Array.isArray(reg.rosterLockHistory) ? reg.rosterLockHistory : []),
        {
          action: lock ? 'LOCKED' : 'UNLOCKED',
          actorId: req.user!._id as mongoose.Types.ObjectId,
          actorName: req.user!.name,
          timestamp: now,
          reason,
        },
      ];
      await reg.save();

      await recordVerificationAudit({
        entityType: 'TEAM',
        entityId: reg._id.toString(),
        action: lock ? 'REGISTRATION_ROSTER_LOCKED' : 'REGISTRATION_ROSTER_UNLOCKED',
        actor: req.user!,
        previousStatus: lock ? 'UNLOCKED' : 'LOCKED',
        newStatus: lock ? 'LOCKED' : 'UNLOCKED',
        remarks: reason,
        metadata: { tournamentId: id, teamName: reg.teamName },
      });

      if (reg.captainUserId) {
        await notifyUser({
          userId: reg.captainUserId,
          type: lock ? 'ROSTER_LOCKED' : 'ROSTER_UNLOCKED',
          title: lock
            ? `Roster Locked · ${reg.teamName}`
            : `Roster Unlocked · ${reg.teamName}`,
          message: `${req.user!.name} ${lock ? 'locked' : 'unlocked'} "${reg.teamName}" for ${tournament.name}. Reason: ${reason}.`,
          entityType: 'TournamentRegistration',
          entityId: reg._id.toString(),
          link: `/tournaments/${id}?tab=register`,
          dedupeKey: `reg-lock-${reg._id.toString()}-${lock}-${Date.now()}`,
          metadata: { tournamentId: id, registrationId: reg._id.toString() },
        });
      }

      res.json({
        ok: true,
        rosterLocked: reg.rosterLocked,
        rosterLockHistory: reg.rosterLockHistory,
      });
    } catch (err) {
      console.error('[OrganizerRegistrations] Registration roster-lock error:', err);
      res.status(500).json({ message: 'Failed to update registration roster lock.' });
    }
  }
);

router.post(
  '/tournaments/:id/registrations/:regId/replace-player',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, regId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(regId)) {
        res.status(400).json({ message: 'Invalid tournament or registration ID.' });
        return;
      }
      const [tournament, reg]: any[] = await Promise.all([
        Tournament.findById(id),
        TournamentRegistration.findOne({ _id: regId, tournamentId: id }),
      ]);
      if (!tournament || !reg) {
        res.status(404).json({ message: 'Tournament or team registration not found.' });
        return;
      }
      if (!(await canOperateOrganizerRoster(req.user, tournament))) {
        res.status(403).json({
          message: 'Forbidden: Only the tournament organizer or authorized admin can replace a player on a locked roster.',
        });
        return;
      }

      const reason = sanitizeText(req.body?.reason, 300);
      if (reason.length < 3) {
        res.status(400).json({
          message: 'A clear reason (at least 3 characters) is required for an organizer player replacement.',
        });
        return;
      }

      const outgoingName = sanitizeText(req.body?.outgoingPlayerName, 120);
      const outgoingIndexRaw = req.body?.outgoingIndex;
      const rawIncoming = req.body?.incomingPlayer;
      if (!rawIncoming || typeof rawIncoming !== 'object' || !sanitizeText(rawIncoming.name, 120)) {
        res.status(400).json({ message: 'Valid incomingPlayer with a name is required.' });
        return;
      }

      const currentRoster: any[] = Array.isArray(reg.roster)
        ? reg.roster.map((p: any) => (p.toObject ? p.toObject() : { ...p }))
        : [];
      let targetIdx = -1;
      if (
        typeof outgoingIndexRaw === 'number' &&
        Number.isInteger(outgoingIndexRaw) &&
        outgoingIndexRaw >= 0 &&
        outgoingIndexRaw < currentRoster.length
      ) {
        targetIdx = outgoingIndexRaw;
      } else if (outgoingName) {
        targetIdx = currentRoster.findIndex(
          (p) => String(p.name || '').trim().toLowerCase() === outgoingName.toLowerCase()
        );
      }

      if (targetIdx < 0) {
        res.status(404).json({ message: 'Outgoing player was not found on this registration roster.' });
        return;
      }

      const outgoing = currentRoster[targetIdx];
      const nextRoster = [...currentRoster];
      nextRoster[targetIdx] = rawIncoming;

      const validated = normalizeAndValidateRoster(nextRoster, tournament.sportType);
      if ('error' in validated) {
        res.status(400).json({ message: validated.error });
        return;
      }

      const dupConflict = await findDuplicateTournamentPlayerIds({
        tournamentId: id,
        roster: validated.roster,
        excludeRegistrationId: reg._id.toString(),
      });
      if (dupConflict) {
        res.status(409).json({
          code: 'DUPLICATE_PLAYER_IN_TOURNAMENT',
          uniquePlayerId: dupConflict.uniquePlayerId,
          conflictingTeamName: dupConflict.conflictingTeamName,
          message: `Player ID "${dupConflict.uniquePlayerId}" is already registered in "${dupConflict.conflictingTeamName}" for this tournament.`,
        });
        return;
      }

      const replacedIn = validated.roster[targetIdx];
      const now = new Date();
      reg.roster = validated.roster;
      reg.rosterLockHistory = [
        ...(Array.isArray(reg.rosterLockHistory) ? reg.rosterLockHistory : []),
        {
          action: 'PLAYER_REPLACED',
          actorId: req.user!._id as mongoose.Types.ObjectId,
          actorName: req.user!.name,
          timestamp: now,
          reason,
          replacedOutName: outgoing.name || '',
          replacedInName: replacedIn.name || '',
          replacedOutPlayerId: outgoing.uniquePlayerId || '',
          replacedInPlayerId: replacedIn.uniquePlayerId || '',
        },
      ];
      await reg.save();

      await recordVerificationAudit({
        entityType: 'TEAM',
        entityId: reg._id.toString(),
        action: 'ORGANIZER_ROSTER_PLAYER_REPLACED',
        actor: req.user!,
        previousStatus: outgoing.name || '',
        newStatus: replacedIn.name || '',
        remarks: `Replaced "${outgoing.name}" with "${replacedIn.name}". Reason: ${reason}`,
        metadata: {
          tournamentId: id,
          teamName: reg.teamName,
          outgoingPlayerId: outgoing.uniquePlayerId || '',
          incomingPlayerId: replacedIn.uniquePlayerId || '',
        },
      });

      if (reg.captainUserId) {
        await notifyUser({
          userId: reg.captainUserId,
          type: 'ROSTER_PLAYER_REPLACED',
          title: `Player Replaced · ${reg.teamName}`,
          message: `${req.user!.name} approved replacing "${outgoing.name}" with "${replacedIn.name}" on "${reg.teamName}" (${tournament.name}). Reason: ${reason}.`,
          entityType: 'TournamentRegistration',
          entityId: reg._id.toString(),
          link: `/tournaments/${id}?tab=register`,
          dedupeKey: `reg-replace-${reg._id.toString()}-${Date.now()}`,
          metadata: { tournamentId: id, registrationId: reg._id.toString() },
        });
      }

      res.json({
        ok: true,
        registration: { ...stripPrivateRegistrationFields(reg.toObject()), id: reg._id.toString() },
      });
    } catch (err) {
      console.error('[OrganizerRegistrations] Replace player error:', err);
      res.status(500).json({ message: 'Failed to replace player on roster.' });
    }
  }
);

// ==================== SPONSORS PUBLIC & IMPRESSION/CLICK TRACKING ====================
router.get('/sponsors/public', async (req: Request, res: Response) => {
  try {
    const query: Record<string, unknown> = { isPublished: true, isActive: true };
    if (
      typeof req.query.placement === 'string' &&
      ['live_match', 'home_feed', 'tournament_banner'].includes(req.query.placement)
    ) {
      query.placement = req.query.placement;
    }
    if (
      typeof req.query.tournamentId === 'string' &&
      mongoose.Types.ObjectId.isValid(req.query.tournamentId)
    ) {
      query.$or = [{ tournamentId: req.query.tournamentId }, { tournamentId: null }];
    }
    if (
      typeof req.query.liveStreamId === 'string' &&
      mongoose.Types.ObjectId.isValid(req.query.liveStreamId)
    ) {
      query.$or = [{ liveStreamId: req.query.liveStreamId }, { liveStreamId: null }];
    }

    const sponsors = await Sponsor.find(query).sort({ createdAt: -1 }).lean();
    res.json({ sponsors: sponsors.map((s) => ({ ...s, id: s._id.toString() })) });
  } catch (err) {
    console.error('[SponsorsV1] Public error:', err);
    res.status(500).json({ message: 'Failed to load public sponsors.' });
  }
});

router.post('/sponsors/:id/impression', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid sponsor ID.' });
      return;
    }
    await Sponsor.updateOne({ _id: id }, { $inc: { impressionsCount: 1 } });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ ok: false });
  }
});

router.post('/sponsors/:id/click', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid sponsor ID.' });
      return;
    }
    await Sponsor.updateOne({ _id: id }, { $inc: { clicksCount: 1 } });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ ok: false });
  }
});

// ==================== GEO LOCATION / GOOGLE MAPS URL RESOLUTION ====================
router.post('/geo/resolve', async (req: Request, res: Response) => {
  try {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items.slice(0, 15) : [];
    if (rawItems.length === 0) {
      res.json({ results: {} });
      return;
    }

    const entries = await Promise.all(
      rawItems.map(async (entry: any) => {
        const key = String(entry?.key || '').trim();
        if (!key || key.length > 500) return null;
        const googleMapsUrl = entry?.googleMapsUrl
          ? sanitizeGoogleMapsUrl(entry.googleMapsUrl)
          : { valid: true, url: '' };
        const locationText = sanitizeText(entry?.locationText || '', 180);
        const coords = await resolveLocationCoordinates({
          googleMapsUrl: googleMapsUrl.valid ? googleMapsUrl.url : '',
          location: locationText,
        });
        return [key, coords] as const;
      })
    );

    const results: Record<string, { latitude: number | null; longitude: number | null }> = {};
    for (const pair of entries) {
      if (pair) {
        results[pair[0]] = pair[1];
      }
    }
    res.json({ results });
  } catch (err) {
    console.error('[Geo] Resolve error:', err);
    res.status(500).json({ message: 'Failed to resolve location coordinates.' });
  }
});

router.get('/geo/autocomplete', async (req: Request, res: Response) => {
  try {
    const q = sanitizeText(String(req.query.q || ''), 120);
    if (q.length < 2) {
      res.json({ suggestions: [] });
      return;
    }
    const rawLat = req.query.lat;
    const rawLng = req.query.lng;
    const hasBias = isValidServerCoords(rawLat, rawLng);
    const suggestions = await autocompletePlaceServer(
      q,
      hasBias ? Number(rawLat) : null,
      hasBias ? Number(rawLng) : null
    );
    res.json({ suggestions });
  } catch (err) {
    console.error('[Geo] Autocomplete error:', err);
    res.json({ suggestions: [] });
  }
});

router.get('/geo/reverse', async (req: Request, res: Response) => {
  try {
    const rawLat = req.query.lat;
    const rawLng = req.query.lng;
    if (!isValidServerCoords(rawLat, rawLng)) {
      res.status(400).json({ message: 'Valid lat and lng query parameters are required.' });
      return;
    }
    const result = await reverseGeocodeServer(Number(rawLat), Number(rawLng));
    res.json({ result });
  } catch (err) {
    console.error('[Geo] Reverse error:', err);
    res.status(500).json({ message: 'Failed to reverse geocode coordinates.' });
  }
});

// ==================== BACKGROUND NOTIFICATION FEED FOR NATIVE SYNC ====================
router.get('/notifications/background-feed', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const uid = String(req.user!._id);
    if (req.user?.notificationPreferences?.browserPushEnabled === false) {
      res.json({ items: [], serverTime: new Date().toISOString() });
      return;
    }

    const rawSince = typeof req.query.since === 'string' ? req.query.since.trim() : '';
    const parsedSince = rawSince ? new Date(rawSince) : null;
    const defaultSince = new Date(Date.now() - 10 * 60 * 1000);
    const sinceDate =
      parsedSince && Number.isFinite(parsedSince.getTime()) && parsedSince.getTime() > Date.now() - 48 * 60 * 60 * 1000
        ? parsedSince
        : defaultSince;

    const items: Array<{
      id: string;
      title: string;
      body: string;
      url: string;
      tag: string;
      channelId: string;
      createdAt: string;
      senderAvatar?: string;
    }> = [];

    // 1. Recent unread direct messages in unmuted & unarchived conversations
    if (req.user?.notificationPreferences?.directMessages !== false) {
      const myConvs: any[] = await DirectConversation.find({
        participantIds: req.user!._id,
        lastMessageAt: { $gt: sinceDate },
      })
        .sort({ lastMessageAt: -1 })
        .limit(12)
        .lean();

      const notifyConvIds: string[] = [];
      const convMap = new Map<string, any>();
      for (const c of myConvs) {
        const cid = String(c._id);
        if (c.archivedByUser?.[uid] || c.deletedForUser?.[uid]) continue;
        const isMutedFlag = Boolean(c.mutedByUser?.[uid]);
        const mutedUntilStr = c.mutedUntilByUser?.[uid];
        const mutedUntilMs = mutedUntilStr ? new Date(mutedUntilStr).getTime() : null;
        const isMutedActive = isMutedFlag && (!mutedUntilMs || mutedUntilMs > Date.now());
        if (isMutedActive) continue;
        if (Number(c.unreadByUser?.[uid] || 0) <= 0) continue;
        notifyConvIds.push(cid);
        convMap.set(cid, c);
      }

      if (notifyConvIds.length > 0) {
        const recentMsgs: any[] = await DirectMessage.find({
          conversationId: { $in: notifyConvIds },
          senderUserId: { $ne: req.user!._id },
          isDeleted: { $ne: true },
          createdAt: { $gt: sinceDate },
        })
          .sort({ createdAt: -1 })
          .limit(8)
          .lean();

        const senderIds = Array.from(new Set(recentMsgs.map((m) => String(m.senderUserId))));
        const senders: any[] =
          senderIds.length > 0
            ? await User.find({ _id: { $in: senderIds } }).select('name avatarUrl').lean()
            : [];
        const senderMap = new Map<string, any>(senders.map((u) => [String(u._id), u]));

        const seenConv = new Set<string>();
        for (const m of recentMsgs) {
          if (Array.isArray(m.deletedForUserIds) && m.deletedForUserIds.includes(uid)) continue;
          const cid = String(m.conversationId);
          if (seenConv.has(cid)) continue;
          seenConv.add(cid);
          const conv = convMap.get(cid);
          const sender = senderMap.get(String(m.senderUserId));
          const isGroup = conv?.conversationType === 'group';
          const senderName = sender?.name || 'MaidanLive User';
          const preview =
            m.messageType === 'image'
              ? 'Sent a photo'
              : m.messageType === 'video'
                ? 'Sent a video'
                : m.messageType === 'audio'
                  ? 'Sent a voice message'
                  : String(m.text || conv?.lastMessageText || 'Sent a new message');

          items.push({
            id: `dm:${String(m._id)}`,
            title: isGroup ? `${senderName} in ${conv?.groupName || 'Sports Group'}` : senderName,
            body: preview.slice(0, 220),
            url: `/messages/${encodeURIComponent(cid)}`,
            tag: `dm-${cid}`,
            channelId: 'chat_messages',
            createdAt: new Date(m.createdAt).toISOString(),
            senderAvatar: (!isGroup ? sender?.avatarUrl : conv?.groupAvatarUrl) || '',
          });
        }
      }
    }

    // 2. Unread platform & social notifications since `sinceDate`
    const recentNotifs: any[] = await Notification.find({
      userId: req.user!._id,
      isRead: false,
      createdAt: { $gt: sinceDate },
    })
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();

    for (const n of recentNotifs) {
      const t = String(n.type || '').toUpperCase();
      const channelId =
        t === 'MATCH_LIVE' || t === 'SCORE_UPDATE' || t === 'WICKET' || t === 'MATCH_RESULT'
          ? 'live_match_alerts'
          : t === 'MATCH_STARTING'
            ? 'upcoming_match_reminders'
            : t === 'DIRECT_MESSAGE'
              ? 'chat_messages'
              : 'general_notifications';
      items.push({
        id: `notif:${String(n._id)}`,
        title: String(n.title || 'MaidanLive').slice(0, 120),
        body: String(n.message || '').slice(0, 220),
        url: String(n.link || '/notifications'),
        tag: String(n.dedupeKey || `notif-${String(n._id)}`),
        channelId,
        createdAt: new Date(n.createdAt).toISOString(),
      });
    }

    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({
      items: items.slice(0, 6),
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[BackgroundFeed] Error:', err);
    res.status(500).json({ message: 'Failed to load background notifications.' });
  }
});

export default router;

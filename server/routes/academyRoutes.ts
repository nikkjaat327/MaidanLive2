import { Router } from 'express';
import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import {
  authenticate,
  hasGranularPermission,
  optionalAuthenticate,
  requireAdminPortal,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import {
  Academy,
  AcademyBookmark,
  AcademyCoach,
  AcademyConnectionRequest,
  AcademyEnquiryMessage,
  AcademyEnquiryThread,
  AcademyMembership,
  AcademyReport,
  AcademySportProgram,
  type AcademyRole,
} from '../models/Academy.ts';
import { PlayerProfile, PlayerSportProfile } from '../models/PlayerProfile.ts';
import { findCompletedPlayerProfile } from '../utils/playerProfileHelper.ts';
import { SecurityPolicy } from '../models/SecurityPolicy.ts';
import { ADMIN_PORTAL_ROLES, User } from '../models/User.ts';
import { StoredFile } from '../models/StoredFile.ts';
import {
  VerificationAuditLog,
  recordVerificationAudit,
} from '../models/VerificationAuditLog.ts';
import {
  createIdentityDocAccessToken,
  validateAndEncryptAadhaar,
  verifyIdentityDocAccessToken,
} from '../utils/aadhaarCrypto.ts';
import { triggerApprovalCelebration } from '../utils/celebrations.ts';
import { notifyTournamentAdminsAndOrganizers, notifyUser } from '../utils/notifications.ts';
import { sanitizeExternalUrl, sanitizeGoogleMapsUrl, sanitizeImageUrl, sanitizeText } from '../utils/sanitize.ts';
import { emitEnquiryRealtimeEvent } from '../socket/index.ts';
import { computeAcademyUpdateDiffs } from '../utils/verificationDiff.ts';
import { cleanupRemovedOrReplacedMediaItems } from '../services/communityMediaStorage.ts';
import { lookupServerCoords, resolveLocationCoordinates } from '../utils/geocoding.ts';

function normalizeGenderBatches(raw: unknown): Array<'Boys' | 'Girls'> {
  if (!Array.isArray(raw)) return [];
  const out: Array<'Boys' | 'Girls'> = [];
  for (const item of raw) {
    const val = String(item || '').trim().toLowerCase();
    if (val === 'mixed' || val === 'all') {
      out.push('Boys', 'Girls');
    } else if (val === 'boys') {
      out.push('Boys');
    } else if (val === 'girls') {
      out.push('Girls');
    }
  }
  return Array.from(new Set(out));
}

const router = Router();

async function canVerifyAcademies(user: any): Promise<boolean> {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN' || user.role === 'MODERATOR') return true;
  if (await hasGranularPermission(user, 'academies:verify')) return true;
  if (await hasGranularPermission(user, 'academies:manage')) return true;
  return Boolean(user.permissions?.manageTeams || user.permissions?.manageVenues);
}

async function canViewVerificationLogs(user: any): Promise<boolean> {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') return true;
  if (await hasGranularPermission(user, 'verification_logs:view')) return true;
  return await hasGranularPermission(user, 'audit_logs:view');
}

function sendStoredBinary(res: Response, file: any, download = false) {
  const mime = file.mimeType || 'application/octet-stream';
  const safeName = String(file.fileName || 'document').replace(/[^a-zA-Z0-9._-]/g, '_');
  const buf = Buffer.from(file.dataBase64 || '', 'base64');
  res.setHeader('Content-Type', mime);
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `${download ? 'attachment' : 'inline'}; filename="${safeName}"`);
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.send(buf);
}

function sanitizePublicAcademy(academy: any, sports: any[], coaches: any[]) {
  const images = Array.isArray(academy.images) ? academy.images : [];
  const primaryImg = images.find((i: any) => i.isPrimary)?.url || images[0]?.url || academy.coverImageUrl || '';
  return {
    id: academy._id.toString(),
    name: academy.name,
    logoUrl: academy.logoUrl || '',
    coverImageUrl: academy.coverImageUrl || primaryImg,
    description: academy.description,
    ownerManagerName: academy.ownerManagerName,
    contactMobile: academy.contactMobile,
    contactEmail: academy.contactEmail || '',
    city: academy.city,
    state: academy.state,
    country: academy.country || 'India',
    fullAddress: academy.fullAddress,
    googleMapsUrl: academy.googleMapsUrl || '',
    ...( (() => {
      const lat = academy.latitude != null ? Number(academy.latitude) : null;
      const lng = academy.longitude != null ? Number(academy.longitude) : null;
      if (lat != null && lng != null) return { latitude: lat, longitude: lng };
      const fallback = lookupServerCoords([academy.city, academy.state].filter(Boolean).join(', '), academy.googleMapsUrl);
      return fallback ? { latitude: fallback.latitude, longitude: fallback.longitude } : { latitude: null, longitude: null };
    })() ),
    websiteUrl: academy.websiteUrl || '',
    socialLinks: academy.socialLinks || {},
    establishmentYear: academy.establishmentYear || null,
    facilities: academy.facilities || {},
    hostelDetails: academy.facilities?.hostelAvailable || academy.hostelDetails?.available
      ? academy.hostelDetails
      : { available: false, separateBoysGirls: false, hostelFee: null, foodCharges: null, roomSharingInfo: '', detailsText: '', photos: [] },
    feeDetails: academy.feeDetails || { feeDisplayMode: 'contact', currency: 'INR' },
    images,
    admissionOpen: academy.admissionOpen !== false,
    approvalStatus: academy.approvalStatus,
    viewsCount: Number(academy.viewsCount || 0),
    approvedAt: academy.approvedAt || null,
    createdAt: academy.createdAt,
    sports: sports.map((s) => ({
      id: s._id?.toString() || s.id,
      sportName: s.sportName,
      category: s.category || '',
      skillLevels: s.skillLevels || [],
      ageGroups: s.ageGroups || [],
      genderBatches: normalizeGenderBatches(s.genderBatches),
      coachingAvailable: s.coachingAvailable !== false,
      trainingDays: s.trainingDays || '',
      trainingTimings: s.trainingTimings || '',
      batchCapacity: s.batchCapacity ?? null,
      coachCount: s.coachCount ?? null,
      coachQualifications: s.coachQualifications || '',
      feeMode: ['inherit', 'exact', 'starting', 'contact'].includes(s.feeMode) ? s.feeMode : 'inherit',
      admissionFee: s.admissionFee ?? null,
      monthlyFee: s.monthlyFee ?? null,
      quarterlyFee: s.quarterlyFee ?? null,
      annualFee: s.annualFee ?? null,
      feeNotes: s.feeNotes || '',
    })),
    coaches: coaches.map((c) => ({
      id: c._id?.toString() || c.id,
      name: c.name,
      photoUrl: c.photoUrl || '',
      sportName: c.sportName || '',
      role: c.role || 'Coach',
      experienceYears: c.experienceYears ?? null,
      qualifications: c.qualifications || '',
      achievements: c.achievements || '',
      bio: c.bio || '',
    })),
  };
}

function normalizeAcademyOptionalSubPayload(body: any) {
  const parseOptSubFee = (val: any) =>
    val !== undefined && val !== '' && val !== null && Number.isFinite(Number(val))
      ? Math.max(0, Number(val))
      : null;

  const rawSports = Array.isArray(body?.sports) ? body.sports : [];
  const sports = rawSports
    .map((s: any) => {
      const rawFeeMode = String(s?.feeMode || 'inherit').trim();
      const feeMode = ['inherit', 'exact', 'starting', 'contact'].includes(rawFeeMode)
        ? rawFeeMode
        : 'inherit';
      return {
        sportName: sanitizeText(s?.sportName, 80),
        category: sanitizeText(s?.category, 100),
        skillLevels: Array.isArray(s?.skillLevels)
          ? s.skillLevels.filter((lvl: string) => ['Beginner', 'Intermediate', 'Advanced'].includes(lvl))
          : [],
        ageGroups: Array.isArray(s?.ageGroups)
          ? s.ageGroups.map((a: any) => sanitizeText(a, 60)).filter(Boolean)
          : [],
        genderBatches: normalizeGenderBatches(s?.genderBatches),
        coachingAvailable: s?.coachingAvailable !== false,
        trainingDays: sanitizeText(s?.trainingDays, 140),
        trainingTimings: sanitizeText(s?.trainingTimings, 220),
        batchCapacity: s?.batchCapacity !== undefined && s?.batchCapacity !== '' && s?.batchCapacity !== null
          ? Math.max(0, Number(s.batchCapacity) || 0)
          : null,
        coachCount: s?.coachCount !== undefined && s?.coachCount !== '' && s?.coachCount !== null
          ? Math.max(0, Number(s.coachCount) || 0)
          : null,
        coachQualifications: sanitizeText(s?.coachQualifications, 260),
        feeMode,
        admissionFee: feeMode === 'inherit' || feeMode === 'contact' ? null : parseOptSubFee(s?.admissionFee),
        monthlyFee: feeMode === 'inherit' || feeMode === 'contact' ? null : parseOptSubFee(s?.monthlyFee),
        quarterlyFee: feeMode === 'inherit' || feeMode === 'contact' ? null : parseOptSubFee(s?.quarterlyFee),
        annualFee: feeMode === 'inherit' || feeMode === 'contact' ? null : parseOptSubFee(s?.annualFee),
        feeNotes: feeMode === 'inherit' ? '' : sanitizeText(s?.feeNotes, 300),
      };
    })
    .filter((s: any) => Boolean(s.sportName));

  const rawCoaches = Array.isArray(body?.coaches) ? body.coaches : [];
  const coaches = rawCoaches
    .map((c: any) => ({
      name: sanitizeText(c?.name, 140),
      photoUrl: sanitizeImageUrl(c?.photoUrl || ''),
      sportName: sanitizeText(c?.sportName, 80),
      role: sanitizeText(c?.role || 'Coach', 100) || 'Coach',
      experienceYears:
        c?.experienceYears !== undefined && c?.experienceYears !== '' && c?.experienceYears !== null
          ? Math.max(0, Math.min(80, Number(c.experienceYears) || 0))
          : null,
      qualifications: sanitizeText(c?.qualifications, 260),
      achievements: sanitizeText(c?.achievements, 400),
      bio: sanitizeText(c?.bio, 600),
    }))
    .filter((c: any) => Boolean(c.name));

  const facIn = body?.facilities || {};
  const hostelAvailable = Boolean(facIn.hostelAvailable || body?.hostelDetails?.available);
  const facilities = {
    hostelAvailable,
    separateBoysGirlsHostel: hostelAvailable && Boolean(facIn.separateBoysGirlsHostel),
    foodAvailable: Boolean(facIn.foodAvailable),
    transportAvailable: Boolean(facIn.transportAvailable),
    gymFitnessArea: Boolean(facIn.gymFitnessArea),
    indoorTrainingArea: Boolean(facIn.indoorTrainingArea),
    outdoorGround: Boolean(facIn.outdoorGround),
    swimmingPool: Boolean(facIn.swimmingPool),
    medicalFirstAid: Boolean(facIn.medicalFirstAid),
    equipmentProvided: Boolean(facIn.equipmentProvided),
    changingRooms: Boolean(facIn.changingRooms),
    washrooms: Boolean(facIn.washrooms),
    parkingAvailable: Boolean(facIn.parkingAvailable),
  };

  const hostelIn = body?.hostelDetails || {};
  const hostelDetails = hostelAvailable
    ? {
        available: true,
        separateBoysGirls: Boolean(hostelIn.separateBoysGirls ?? facilities.separateBoysGirlsHostel),
        hostelFee:
          hostelIn.hostelFee !== undefined && hostelIn.hostelFee !== '' && hostelIn.hostelFee !== null
            ? Math.max(0, Number(hostelIn.hostelFee))
            : null,
        foodCharges:
          hostelIn.foodCharges !== undefined && hostelIn.foodCharges !== '' && hostelIn.foodCharges !== null
            ? Math.max(0, Number(hostelIn.foodCharges))
            : null,
        roomSharingInfo: sanitizeText(hostelIn.roomSharingInfo, 240),
        detailsText: sanitizeText(hostelIn.detailsText, 1000),
        photos: Array.isArray(hostelIn.photos)
          ? hostelIn.photos
              .map((ph: any) => ({
                url: sanitizeImageUrl(ph?.url || ''),
                fileId:
                  ph?.fileId && mongoose.Types.ObjectId.isValid(ph.fileId)
                    ? new mongoose.Types.ObjectId(ph.fileId)
                    : null,
              }))
              .filter((ph: any) => Boolean(ph.url))
              .slice(0, 5)
          : [],
      }
    : {
        available: false,
        separateBoysGirls: false,
        hostelFee: null,
        foodCharges: null,
        roomSharingInfo: '',
        detailsText: '',
        photos: [],
      };

  const feeIn = body?.feeDetails || {};
  const feeDisplayMode = ['exact', 'starting', 'contact'].includes(feeIn.feeDisplayMode)
    ? feeIn.feeDisplayMode
    : 'contact';
  const parseOptFee = (val: any) =>
    val !== undefined && val !== '' && val !== null && Number.isFinite(Number(val))
      ? Math.max(0, Number(val))
      : null;

  const feeDetails = {
    feeDisplayMode,
    currency: sanitizeText(feeIn.currency || 'INR', 12) || 'INR',
    admissionFee: parseOptFee(feeIn.admissionFee),
    monthlyFee: parseOptFee(feeIn.monthlyFee),
    quarterlyFee: parseOptFee(feeIn.quarterlyFee),
    halfYearlyFee: parseOptFee(feeIn.halfYearlyFee),
    annualFee: parseOptFee(feeIn.annualFee),
    registrationFee: parseOptFee(feeIn.registrationFee),
    trialClassAvailable: Boolean(feeIn.trialClassAvailable),
    freeTrialAvailable: Boolean(feeIn.freeTrialAvailable),
    trialFee: feeIn.freeTrialAvailable ? 0 : parseOptFee(feeIn.trialFee),
    scholarshipInfo: sanitizeText(feeIn.scholarshipInfo, 400),
    notes: sanitizeText(feeIn.notes, 500),
  };

  return { sports, coaches, facilities, hostelDetails, feeDetails };
}

function normalizeAndValidateImages(rawImages: any): { error?: string; images?: any[] } {
  const list = Array.isArray(rawImages) ? rawImages : [];
  const cleaned = list
    .map((img: any, idx: number) => ({
      url: sanitizeImageUrl(typeof img === 'string' ? img : img?.url || ''),
      fileId:
        img?.fileId && mongoose.Types.ObjectId.isValid(img.fileId)
          ? new mongoose.Types.ObjectId(img.fileId)
          : null,
      isPrimary: Boolean(img?.isPrimary),
      caption: sanitizeText(img?.caption, 160),
      order: idx,
    }))
    .filter((i: any) => Boolean(i.url));

  if (cleaned.length < 1) {
    return { error: 'Please upload at least 1 academy gallery image (minimum 1, maximum 5).' };
  }
  if (cleaned.length > 5) {
    return { error: 'Maximum 5 academy images are allowed.' };
  }

  let hasPrimary = cleaned.some((i: any) => i.isPrimary);
  return {
    images: cleaned.map((i: any, idx: number) => ({
      url: i.url,
      fileId: i.fileId,
      isPrimary: hasPrimary ? i.isPrimary : idx === 0,
      caption: i.caption,
    })),
  };
}

// ==================== OWNER / AUTHENTICATED ACADEMY ROUTES ====================

router.get(
  '/academies/me/summary',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const owned = await Academy.find({ ownerUserId: req.user!._id })
        .select('name approvalStatus admissionOpen city state hasPendingReverification')
        .sort({ createdAt: -1 })
        .lean();

      const threads = await AcademyEnquiryThread.find({
        academyOwnerUserId: req.user!._id,
      })
        .select('unreadForOwner')
        .lean();
      const unreadEnquiries = threads.reduce((sum, t: any) => sum + Number(t.unreadForOwner || 0), 0);

      res.json({
        ownedCount: owned.length,
        unreadEnquiries,
        academies: owned.map((a: any) => ({ ...a, id: a._id.toString() })),
      });
    } catch (err) {
      console.error('[AcademySummary] Error:', err);
      res.status(500).json({ message: 'Failed to load academy summary.' });
    }
  }
);

router.get(
  '/academies/me',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const owned: any[] = await Academy.find({ ownerUserId: req.user!._id })
        .select('+identityVerification.identityDocFileId')
        .sort({ createdAt: -1 })
        .lean();

      const academyIds = owned.map((a) => a._id);
      const [allSports, allCoaches, threads] = await Promise.all([
        academyIds.length ? AcademySportProgram.find({ academyId: { $in: academyIds } }).lean() : Promise.resolve([]),
        academyIds.length ? AcademyCoach.find({ academyId: { $in: academyIds } }).lean() : Promise.resolve([]),
        academyIds.length ? AcademyEnquiryThread.find({ academyId: { $in: academyIds } }).lean() : Promise.resolve([]),
      ]);

      const sportsMap = new Map<string, any[]>();
      for (const s of allSports) {
        const k = String(s.academyId);
        const arr = sportsMap.get(k) || [];
        arr.push({ ...s, id: s._id.toString() });
        sportsMap.set(k, arr);
      }

      const coachesMap = new Map<string, any[]>();
      for (const c of allCoaches) {
        const k = String(c.academyId);
        const arr = coachesMap.get(k) || [];
        arr.push({ ...c, id: c._id.toString() });
        coachesMap.set(k, arr);
      }

      const enquiryMap = new Map<string, { total: number; unread: number }>();
      for (const t of threads) {
        const k = String(t.academyId);
        const prev = enquiryMap.get(k) || { total: 0, unread: 0 };
        prev.total += 1;
        prev.unread += Number(t.unreadForOwner || 0);
        enquiryMap.set(k, prev);
      }

      res.json({
        academies: owned.map((a) => {
          const {
            lastUpdatedFields: _omitUpdatedFields,
            reviewHistory: _omitReviewHistory,
            pendingUpdates: rawPending,
            ...restAcademy
          } = a;
          let sanitizedPending = rawPending || null;
          if (sanitizedPending && typeof sanitizedPending === 'object') {
            const { changedFields: _omitChanged, ...restPending } = sanitizedPending as Record<string, any>;
            sanitizedPending = restPending;
          }
          return {
            ...restAcademy,
            pendingUpdates: sanitizedPending,
            id: a._id.toString(),
            identityVerification: {
              verificationMethod: a.identityVerification?.verificationMethod || 'AADHAAR',
              aadhaarMasked: a.identityVerification?.aadhaarMasked || '',
              alternativeIdType: a.identityVerification?.alternativeIdType || '',
              alternativeIdMasked: a.identityVerification?.alternativeIdMasked || '',
              hasIdentityDoc: Boolean(a.identityVerification?.identityDocFileId),
              identityDocName: a.identityVerification?.identityDocName || '',
              identityDocMimeType: a.identityVerification?.identityDocMimeType || '',
              status: a.identityVerification?.status || 'PENDING',
              retentionStatus: a.identityVerification?.retentionStatus || 'ACTIVE',
            },
            sports: (sportsMap.get(a._id.toString()) || []).map((s: any) => ({
              ...s,
              genderBatches: normalizeGenderBatches(s.genderBatches),
            })),
            coaches: coachesMap.get(a._id.toString()) || [],
            enquiryStats: enquiryMap.get(a._id.toString()) || { total: 0, unread: 0 },
          };
        }),
      });
    } catch (err) {
      console.error('[AcademiesMe] Error:', err);
      res.status(500).json({ message: 'Failed to load your academies.' });
    }
  }
);

router.get(
  '/academies/:id/owner',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const isAdminCaller = Boolean(
        req.user && ADMIN_PORTAL_ROLES.includes(req.user.role) && req.authPortal === 'admin'
      );
      if (!isAdminCaller) {
        res.status(403).json({
          message: 'Academy joining and invitations are currently disabled.',
        });
        return;
      }
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }

      const academy: any = await Academy.findById(id)
        .select('+identityVerification.identityDocFileId')
        .lean();
      if (!academy) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }

      const isOwner = academy.ownerUserId?.toString() === req.user!._id.toString();
      const isAdmin = req.authPortal === 'admin' && (await canVerifyAcademies(req.user));
      if (!isOwner && !isAdmin) {
        res.status(403).json({ message: 'Forbidden: Only the academy owner can access editable draft data.' });
        return;
      }

      const [sports, coaches] = await Promise.all([
        AcademySportProgram.find({ academyId: academy._id }).lean(),
        AcademyCoach.find({ academyId: academy._id }).lean(),
      ]);

      const outObj: any = { ...academy };
      if (!isAdmin) {
        delete outObj.lastUpdatedFields;
        delete outObj.reviewHistory;
        if (outObj.pendingUpdates && typeof outObj.pendingUpdates === 'object') {
          const { changedFields: _omitChanged, ...restPending } = outObj.pendingUpdates;
          outObj.pendingUpdates = restPending;
        }
      }
      outObj.id = academy._id.toString();
      outObj.identityVerification = {
        verificationMethod: academy.identityVerification?.verificationMethod || 'AADHAAR',
        aadhaarMasked: academy.identityVerification?.aadhaarMasked || '',
        alternativeIdType: academy.identityVerification?.alternativeIdType || '',
        alternativeIdMasked: academy.identityVerification?.alternativeIdMasked || '',
        hasIdentityDoc: Boolean(academy.identityVerification?.identityDocFileId),
        identityDocName: academy.identityVerification?.identityDocName || '',
        identityDocMimeType: academy.identityVerification?.identityDocMimeType || '',
        consentAccepted: Boolean(academy.identityVerification?.consentAccepted),
        status: academy.identityVerification?.status || 'PENDING',
        retentionStatus: academy.identityVerification?.retentionStatus || 'ACTIVE',
      };
      outObj.sports = sports.map((s: any) => ({
        ...s,
        id: s._id.toString(),
        genderBatches: normalizeGenderBatches(s.genderBatches),
      }));
      outObj.coaches = coaches.map((c: any) => ({ ...c, id: c._id.toString() }));

      res.json({ academy: outObj });
    } catch (err) {
      console.error('[AcademyOwnerDetail] Error:', err);
      res.status(500).json({ message: 'Failed to load academy for editing.' });
    }
  }
);

router.get(
  '/academies/bookmarks/me',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const bookmarks = await AcademyBookmark.find({ userId: req.user!._id }).lean();
      const rawIds = bookmarks
        .map((b: any) => String(b.academyId))
        .filter((id) => mongoose.Types.ObjectId.isValid(id));
      if (rawIds.length === 0) {
        res.json({ academyIds: [] });
        return;
      }
      const existingAcademies = await Academy.find({
        _id: { $in: rawIds },
        approvalStatus: 'APPROVED',
      })
        .select('_id')
        .lean();
      const validSet = new Set(existingAcademies.map((a: any) => String(a._id)));
      const academyIds = rawIds.filter((id) => validSet.has(id));
      res.json({ academyIds });
    } catch {
      res.status(500).json({ message: 'Failed to load bookmarks.' });
    }
  }
);

router.post(
  '/academies',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const name = sanitizeText(req.body?.name, 160);
      const description = sanitizeText(req.body?.description, 2500);
      const ownerManagerName = sanitizeText(req.body?.ownerManagerName, 140);
      const contactMobile = sanitizeText(req.body?.contactMobile, 24);
      const contactEmail = sanitizeText(req.body?.contactEmail, 160).toLowerCase();
      const city = sanitizeText(req.body?.city, 100);
      const state = sanitizeText(req.body?.state, 100);
      const country = sanitizeText(req.body?.country || 'India', 100) || 'India';
      const fullAddress = sanitizeText(req.body?.fullAddress, 450);

      if (
        !name ||
        !description ||
        !ownerManagerName ||
        !contactMobile ||
        !city ||
        !state ||
        !country ||
        !fullAddress
      ) {
        res.status(400).json({
          message:
            'Academy name, description, owner/manager name, contact mobile, city, state, country, and full address are required.',
        });
        return;
      }

      const cleanDigitsPhone = contactMobile.replace(/\D/g, '');
      if (cleanDigitsPhone.length < 8 || cleanDigitsPhone.length > 15) {
        res.status(400).json({ message: 'Please provide a valid contact mobile number.' });
        return;
      }

      const imageCheck = normalizeAndValidateImages(req.body?.images);
      if (imageCheck.error || !imageCheck.images) {
        res.status(400).json({ message: imageCheck.error });
        return;
      }

      // Mandatory Owner/Manager Identity Verification
      const idIn = req.body?.identityVerification || {};
      const verificationMethod =
        idIn?.verificationMethod === 'ALTERNATIVE_GOV_ID' ? 'ALTERNATIVE_GOV_ID' : 'AADHAAR';
      if (!Boolean(idIn?.consentAccepted)) {
        res.status(400).json({
          message: 'Explicit owner identity verification consent is required.',
        });
        return;
      }

      let aadhaarMasked = '';
      let aadhaarEncrypted = '';
      let aadhaarHash = '';
      let alternativeIdType = '';
      let alternativeIdMasked = '';

      if (verificationMethod === 'AADHAAR') {
        try {
          const enc = validateAndEncryptAadhaar(String(idIn?.aadhaarNumber || ''));
          aadhaarMasked = enc.masked;
          aadhaarEncrypted = enc.encrypted;
          aadhaarHash = enc.hash;
        } catch (err: any) {
          res.status(400).json({ message: err?.message || 'Valid 12-digit Aadhaar number required.' });
          return;
        }
      } else {
        alternativeIdType = sanitizeText(idIn?.alternativeIdType, 80);
        alternativeIdMasked = sanitizeText(idIn?.alternativeIdMasked, 40);
        if (!alternativeIdType || !alternativeIdMasked) {
          res.status(400).json({
            message: 'Alternative government ID type and masked identifier are required.',
          });
          return;
        }
      }

      const idDocId = String(idIn?.identityDocFileId || '').trim();
      if (!idDocId || !mongoose.Types.ObjectId.isValid(idDocId)) {
        res.status(400).json({ message: 'Owner identity verification document upload is required.' });
        return;
      }
      const idDoc: any = await StoredFile.findById(idDocId).lean();
      if (!idDoc || idDoc.ownerUserId?.toString() !== req.user!._id.toString()) {
        res.status(400).json({ message: 'Invalid identity document or permission denied.' });
        return;
      }

      const opt = normalizeAcademyOptionalSubPayload(req.body);
      const primaryUrl =
        imageCheck.images.find((i: any) => i.isPrimary)?.url || imageCheck.images[0]?.url || '';
      const estYearRaw = req.body?.establishmentYear;
      const establishmentYear =
        estYearRaw !== undefined && estYearRaw !== '' && estYearRaw !== null
          ? Number(estYearRaw)
          : null;

      const mapsUrl = sanitizeGoogleMapsUrl(req.body?.googleMapsUrl || '').url;
      const coords = await resolveLocationCoordinates({
        location: [city, state].filter(Boolean).join(', '),
        googleMapsUrl: mapsUrl,
        latitude: req.body?.latitude,
        longitude: req.body?.longitude,
      });

      const created = await Academy.create({
        ownerUserId: req.user!._id,
        name,
        logoUrl: sanitizeImageUrl(req.body?.logoUrl || ''),
        coverImageUrl: sanitizeImageUrl(req.body?.coverImageUrl || '') || primaryUrl,
        description,
        ownerManagerName,
        contactMobile,
        contactEmail,
        city,
        state,
        country,
        fullAddress,
        googleMapsUrl: mapsUrl,
        latitude: coords.latitude,
        longitude: coords.longitude,
        websiteUrl: sanitizeExternalUrl(req.body?.websiteUrl || '').url,
        socialLinks: {
          instagram: sanitizeExternalUrl(req.body?.socialLinks?.instagram || '').url,
          youtube: sanitizeExternalUrl(req.body?.socialLinks?.youtube || '').url,
          facebook: sanitizeExternalUrl(req.body?.socialLinks?.facebook || '').url,
          twitter: sanitizeExternalUrl(req.body?.socialLinks?.twitter || '').url,
        },
        establishmentYear:
          establishmentYear && Number.isInteger(establishmentYear) && establishmentYear >= 1850
            ? establishmentYear
            : null,
        facilities: opt.facilities,
        hostelDetails: opt.hostelDetails,
        feeDetails: opt.feeDetails,
        images: imageCheck.images,
        identityVerification: {
          verificationMethod,
          aadhaarMasked,
          aadhaarEncrypted,
          aadhaarHash,
          alternativeIdType,
          alternativeIdMasked,
          identityDocFileId: idDoc._id,
          identityDocName: idDoc.fileName,
          identityDocMimeType: idDoc.mimeType,
          consentAccepted: true,
          consentAcceptedAt: new Date(),
          status: 'PENDING',
          retentionStatus: 'ACTIVE',
          remarks: '',
        },
        admissionOpen: req.body?.admissionOpen !== false,
        approvalStatus: 'PENDING_APPROVAL',
        approvalCycle: 0,
        submittedAt: new Date(),
        reviewHistory: [
          {
            action: 'SUBMITTED',
            status: 'PENDING_APPROVAL',
            remarks: 'Academy registration submitted for admin verification.',
            actorId: req.user!._id,
            actorName: req.user!.name,
            createdAt: new Date(),
          },
        ],
      });

      const savedSports = opt.sports.length
        ? await AcademySportProgram.insertMany(
            opt.sports.map((s: any) => ({ ...s, academyId: created._id }))
          )
        : [];
      const savedCoaches = opt.coaches.length
        ? await AcademyCoach.insertMany(
            opt.coaches.map((c: any) => ({ ...c, academyId: created._id }))
          )
        : [];

      const ownerProfile: any = await PlayerProfile.findOne({ userId: req.user!._id })
        .select('_id')
        .lean()
        .catch(() => null);
      await AcademyMembership.create({
        academyId: created._id,
        userId: req.user!._id,
        playerProfileId: ownerProfile?._id || null,
        roleInAcademy: 'OWNER',
        joinedAt: new Date(),
        status: 'ACTIVE',
      }).catch(() => {});

      await recordVerificationAudit({
        entityType: 'ACADEMY',
        entityId: created._id.toString(),
        action: 'SUBMITTED',
        actor: req.user!,
        previousStatus: 'NEW',
        newStatus: 'PENDING_APPROVAL',
        remarks: `Academy submitted (${imageCheck.images.length} images, ${opt.sports.length} sports)`,
      });

      await notifyTournamentAdminsAndOrganizers({
        type: 'ACADEMY_SUBMITTED',
        title: `New Academy Registration · ${name}`,
        message: `${name} (${city}, ${state}) submitted a Sports Academy listing for review.`,
        entityType: 'Academy',
        entityId: created._id.toString(),
        link: `/admin/academies/${created._id.toString()}`,
        dedupeKeyPrefix: `academy-sub-${created._id.toString()}-${Date.now()}`,
      });

      const outObj: any = created.toObject();
      delete outObj.identityVerification?.aadhaarEncrypted;
      delete outObj.identityVerification?.aadhaarHash;
      delete outObj.identityVerification?.identityDocFileId;

      res.status(201).json({
        academy: {
          ...outObj,
          id: created._id.toString(),
          sports: savedSports.map((s: any) => ({ ...s.toObject(), id: s._id.toString() })),
          coaches: savedCoaches.map((c: any) => ({ ...c.toObject(), id: c._id.toString() })),
        },
      });
    } catch (err) {
      console.error('[CreateAcademy] Error:', err);
      res.status(500).json({ message: 'Failed to submit academy registration.' });
    }
  }
);

router.patch(
  '/academies/:id',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }

      const academy = await Academy.findById(id);
      if (!academy) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }

      const isOwner = academy.ownerUserId.toString() === req.user!._id.toString();
      const isAdmin = req.authPortal === 'admin' && (await canVerifyAcademies(req.user));
      if (!isOwner && !isAdmin) {
        res.status(403).json({ message: 'Forbidden: Only the academy owner or admin can edit this listing.' });
        return;
      }

      const isAlreadyApprovedOwnerEdit =
        academy.approvalStatus === 'APPROVED' && isOwner && !isAdmin;

      // Validate images if provided
      let validatedImages: any[] | null = null;
      if (req.body?.images !== undefined) {
        const imgCheck = normalizeAndValidateImages(req.body.images);
        if (imgCheck.error || !imgCheck.images) {
          res.status(400).json({ message: imgCheck.error });
          return;
        }
        validatedImages = imgCheck.images;
      }

      // Validate optional contactMobile if provided
      if (req.body?.contactMobile !== undefined) {
        const mob = sanitizeText(req.body.contactMobile, 24);
        const digits = mob.replace(/\D/g, '');
        if (!mob || digits.length < 8 || digits.length > 15) {
          res.status(400).json({ message: 'Please provide a valid contact mobile number.' });
          return;
        }
      }

      // Optional identity verification update
      let nextIdentityUpdate: Record<string, any> | null = null;
      if (req.body?.identityVerification && typeof req.body.identityVerification === 'object') {
        const idIn = req.body.identityVerification;
        const hasNewDocId =
          typeof idIn.identityDocFileId === 'string' && idIn.identityDocFileId.trim().length > 0;
        const hasNewAadhaar =
          typeof idIn.aadhaarNumber === 'string' && idIn.aadhaarNumber.replace(/[\s-]/g, '').length > 0;
        const hasNewAlt =
          idIn.verificationMethod === 'ALTERNATIVE_GOV_ID' &&
          (typeof idIn.alternativeIdType === 'string' || typeof idIn.alternativeIdMasked === 'string');

        if (hasNewDocId || hasNewAadhaar || hasNewAlt) {
          const verificationMethod =
            idIn.verificationMethod === 'ALTERNATIVE_GOV_ID' ? 'ALTERNATIVE_GOV_ID' : 'AADHAAR';
          const patchId: Record<string, any> = { verificationMethod };

          if (verificationMethod === 'AADHAAR' && hasNewAadhaar) {
            try {
              const enc = validateAndEncryptAadhaar(String(idIn.aadhaarNumber));
              patchId.aadhaarMasked = enc.masked;
              patchId.aadhaarEncrypted = enc.encrypted;
              patchId.aadhaarHash = enc.hash;
            } catch (err: any) {
              res.status(400).json({ message: err?.message || 'Valid 12-digit Aadhaar number required.' });
              return;
            }
          } else if (verificationMethod === 'ALTERNATIVE_GOV_ID') {
            const altType = sanitizeText(idIn.alternativeIdType, 80);
            const altMasked = sanitizeText(idIn.alternativeIdMasked, 40);
            if (!altType || !altMasked) {
              res.status(400).json({
                message: 'Alternative government ID type and identifier are required.',
              });
              return;
            }
            patchId.alternativeIdType = altType;
            patchId.alternativeIdMasked = altMasked;
          }

          if (hasNewDocId) {
            const idDocId = String(idIn.identityDocFileId).trim();
            if (!mongoose.Types.ObjectId.isValid(idDocId)) {
              res.status(400).json({ message: 'Invalid identity document ID.' });
              return;
            }
            const idDoc: any = await StoredFile.findById(idDocId).lean();
            if (!idDoc || idDoc.ownerUserId?.toString() !== req.user!._id.toString()) {
              res.status(400).json({ message: 'Invalid identity document or permission denied.' });
              return;
            }
            patchId.identityDocFileId = idDoc._id.toString();
            patchId.identityDocName = idDoc.fileName;
            patchId.identityDocMimeType = idDoc.mimeType;
          }

          nextIdentityUpdate = patchId;
        }
      }

      const opt = normalizeAcademyOptionalSubPayload(req.body);
      const [existingSports, existingCoaches] = await Promise.all([
        AcademySportProgram.find({ academyId: academy._id }).lean(),
        AcademyCoach.find({ academyId: academy._id }).lean(),
      ]);
      const beforeAcademySnapshot = academy.toObject ? academy.toObject() : { ...academy };
      const updateTimestamp = new Date().toISOString();

      if (isAlreadyApprovedOwnerEdit) {
        const queuedUpdates: Record<string, any> = {};

        if (req.body?.name !== undefined) {
          const v = sanitizeText(req.body.name, 160);
          if (v && v !== academy.name) queuedUpdates.name = v;
        }
        if (req.body?.description !== undefined) {
          const v = sanitizeText(req.body.description, 2500);
          if (v && v !== academy.description) queuedUpdates.description = v;
        }
        if (req.body?.ownerManagerName !== undefined) {
          const v = sanitizeText(req.body.ownerManagerName, 140);
          if (v && v !== academy.ownerManagerName) queuedUpdates.ownerManagerName = v;
        }
        if (req.body?.contactMobile !== undefined) {
          const v = sanitizeText(req.body.contactMobile, 24);
          if (v && v !== academy.contactMobile) queuedUpdates.contactMobile = v;
        }
        if (req.body?.contactEmail !== undefined) {
          const v = sanitizeText(req.body.contactEmail, 160).toLowerCase();
          if (v !== (academy.contactEmail || '')) queuedUpdates.contactEmail = v;
        }
        if (req.body?.city !== undefined) {
          const v = sanitizeText(req.body.city, 100);
          if (v && v !== academy.city) queuedUpdates.city = v;
        }
        if (req.body?.state !== undefined) {
          const v = sanitizeText(req.body.state, 100);
          if (v && v !== academy.state) queuedUpdates.state = v;
        }
        if (req.body?.country !== undefined) {
          const v = sanitizeText(req.body.country, 100);
          if (v && v !== academy.country) queuedUpdates.country = v;
        }
        if (req.body?.fullAddress !== undefined) {
          const v = sanitizeText(req.body.fullAddress, 450);
          if (v && v !== academy.fullAddress) queuedUpdates.fullAddress = v;
        }
        if (req.body?.googleMapsUrl !== undefined) {
          const v = sanitizeGoogleMapsUrl(req.body.googleMapsUrl).url;
          if (v !== (academy.googleMapsUrl || '')) queuedUpdates.googleMapsUrl = v;
        }
        if (
          req.body?.latitude !== undefined ||
          req.body?.longitude !== undefined ||
          req.body?.city !== undefined ||
          req.body?.state !== undefined ||
          req.body?.googleMapsUrl !== undefined
        ) {
          const nextCoords = await resolveLocationCoordinates({
            location: [queuedUpdates.city ?? academy.city, queuedUpdates.state ?? academy.state].filter(Boolean).join(', '),
            googleMapsUrl: queuedUpdates.googleMapsUrl ?? academy.googleMapsUrl,
            latitude: req.body?.latitude !== undefined ? req.body.latitude : undefined,
            longitude: req.body?.longitude !== undefined ? req.body.longitude : undefined,
          });
          if (nextCoords.latitude != null && nextCoords.longitude != null) {
            if (nextCoords.latitude !== academy.latitude) queuedUpdates.latitude = nextCoords.latitude;
            if (nextCoords.longitude !== academy.longitude) queuedUpdates.longitude = nextCoords.longitude;
          }
        }
        if (req.body?.websiteUrl !== undefined) {
          const v = sanitizeExternalUrl(req.body.websiteUrl).url;
          if (v !== (academy.websiteUrl || '')) queuedUpdates.websiteUrl = v;
        }
        if (req.body?.socialLinks && typeof req.body.socialLinks === 'object') {
          const nextSoc = {
            instagram: sanitizeExternalUrl(req.body.socialLinks.instagram || '').url,
            youtube: sanitizeExternalUrl(req.body.socialLinks.youtube || '').url,
            facebook: sanitizeExternalUrl(req.body.socialLinks.facebook || '').url,
            twitter: sanitizeExternalUrl(req.body.socialLinks.twitter || '').url,
          };
          if (JSON.stringify(nextSoc) !== JSON.stringify(academy.socialLinks || {})) {
            queuedUpdates.socialLinks = nextSoc;
          }
        }
        if (req.body?.establishmentYear !== undefined) {
          const y = Number(req.body.establishmentYear);
          const nextY = Number.isInteger(y) && y >= 1850 ? y : null;
          if (nextY !== (academy.establishmentYear ?? null)) queuedUpdates.establishmentYear = nextY;
        }
        if (req.body?.logoUrl !== undefined) {
          const nextLogo = sanitizeImageUrl(req.body.logoUrl);
          if (nextLogo !== (academy.logoUrl || '')) queuedUpdates.logoUrl = nextLogo;
        }
        if (req.body?.coverImageUrl !== undefined) {
          const nextCover = sanitizeImageUrl(req.body.coverImageUrl);
          if (nextCover !== (academy.coverImageUrl || '')) queuedUpdates.coverImageUrl = nextCover;
        }
        if (validatedImages) {
          const prevImgs = (academy.images || []).map((i: any) => ({
            url: i.url,
            isPrimary: Boolean(i.isPrimary),
          }));
          const nextImgs = validatedImages.map((i: any) => ({
            url: i.url,
            isPrimary: Boolean(i.isPrimary),
          }));
          if (JSON.stringify(prevImgs) !== JSON.stringify(nextImgs)) {
            queuedUpdates.images = validatedImages;
            if (!req.body?.coverImageUrl) {
              queuedUpdates.coverImageUrl =
                validatedImages.find((i: any) => i.isPrimary)?.url || validatedImages[0]?.url || '';
            }
          }
        }
        if (req.body?.facilities !== undefined || req.body?.hostelDetails !== undefined) {
          queuedUpdates.facilities = opt.facilities;
          queuedUpdates.hostelDetails = opt.hostelDetails;
        }
        if (req.body?.feeDetails !== undefined) {
          queuedUpdates.feeDetails = opt.feeDetails;
        }
        if (Array.isArray(req.body?.sports)) {
          queuedUpdates.sports = opt.sports;
        }
        if (Array.isArray(req.body?.coaches)) {
          queuedUpdates.coaches = opt.coaches;
        }
        if (req.body?.admissionOpen !== undefined) {
          const nextAdm = Boolean(req.body.admissionOpen);
          if (nextAdm !== Boolean(academy.admissionOpen)) queuedUpdates.admissionOpen = nextAdm;
        }
        if (nextIdentityUpdate) {
          queuedUpdates.identityVerificationUpdate = nextIdentityUpdate;
        }

        const candidateAfterAcademy = { ...beforeAcademySnapshot, ...queuedUpdates };
        const changedFields = computeAcademyUpdateDiffs({
          beforeAcademy: beforeAcademySnapshot,
          afterAcademy: candidateAfterAcademy,
          beforeSports: existingSports,
          afterSports: Array.isArray(queuedUpdates.sports) ? queuedUpdates.sports : existingSports,
          beforeCoaches: existingCoaches,
          afterCoaches: Array.isArray(queuedUpdates.coaches) ? queuedUpdates.coaches : existingCoaches,
          beforeIdentity: beforeAcademySnapshot.identityVerification || {},
          afterIdentity: nextIdentityUpdate || undefined,
          updatedAt: updateTimestamp,
        });

        // Prune queued sub-objects if no actual diffs were found in them
        const changedFieldNames = new Set(changedFields.map((d) => d.field));
        if (queuedUpdates.facilities && !changedFields.some((d) => d.field.startsWith('facilities.'))) {
          delete queuedUpdates.facilities;
        }
        if (queuedUpdates.hostelDetails && !changedFields.some((d) => d.field.startsWith('hostelDetails.'))) {
          delete queuedUpdates.hostelDetails;
        }
        if (queuedUpdates.feeDetails && !changedFields.some((d) => d.field.startsWith('feeDetails.'))) {
          delete queuedUpdates.feeDetails;
        }
        if (queuedUpdates.sports && !changedFields.some((d) => d.field.startsWith('sports.'))) {
          delete queuedUpdates.sports;
        }
        if (queuedUpdates.coaches && !changedFields.some((d) => d.field.startsWith('coaches.'))) {
          delete queuedUpdates.coaches;
        }

        const changedKeys = Object.keys(queuedUpdates);
        if (changedKeys.length > 0 || changedFieldNames.size > 0) {
          const mergedPending = {
            ...(academy.pendingUpdates || {}),
            ...queuedUpdates,
            changedFields,
            requestedAt: updateTimestamp,
          };
          academy.pendingUpdates = mergedPending;
          academy.hasPendingReverification = true;
          academy.lastUpdatedFields = changedFields;
          academy.lastUpdatedAt = new Date();
          const summaryLabels = changedFields.map((d) => d.label).join(', ');
          academy.reviewHistory.push({
            action: 'UPDATES_QUEUED',
            status: academy.approvalStatus,
            remarks: `Owner submitted updated details (${changedFields.length} change(s)): ${summaryLabels || changedKeys.join(', ')}`.slice(0, 480),
            actorId: req.user!._id as mongoose.Types.ObjectId,
            actorName: req.user!.name,
            createdAt: new Date(),
          });
          await academy.save();

          await recordVerificationAudit({
            entityType: 'ACADEMY',
            entityId: academy._id.toString(),
            action: 'ACADEMY_UPDATES_SUBMITTED',
            actor: req.user!,
            previousStatus: academy.approvalStatus,
            newStatus: academy.approvalStatus,
            remarks: `Queued ${changedFields.length} updated field(s): ${summaryLabels || changedKeys.join(', ')}`.slice(0, 480),
            metadata: { changedFields, changedKeys },
          });

          await notifyTournamentAdminsAndOrganizers({
            type: 'ACADEMY_SUBMITTED',
            title: `Academy Update Approval Needed · ${academy.name}`,
            message: `${academy.name} updated ${changedFields.length || changedKeys.length} field(s) awaiting Admin approval to publish.`,
            entityType: 'Academy',
            entityId: academy._id.toString(),
            link: `/admin/academies/${academy._id.toString()}`,
            dedupeKeyPrefix: `academy-upd-${academy._id.toString()}-${Date.now()}`,
          });
        }

        res.json({
          academy: { ...academy.toObject(), id: academy._id.toString() },
          pendingReverificationTriggered:
            changedKeys.length > 0 || changedFieldNames.size > 0 || Boolean(academy.hasPendingReverification),
        });
        return;
      }

      // Direct edits for Admin OR pending/rejected/info-required academies
      if (req.body?.name !== undefined) {
        const v = sanitizeText(req.body.name, 160);
        if (v) academy.name = v;
      }
      if (req.body?.ownerManagerName !== undefined) {
        const v = sanitizeText(req.body.ownerManagerName, 140);
        if (v) academy.ownerManagerName = v;
      }
      if (req.body?.contactMobile !== undefined) {
        const v = sanitizeText(req.body.contactMobile, 24);
        if (v) academy.contactMobile = v;
      }
      if (req.body?.fullAddress !== undefined) {
        const v = sanitizeText(req.body.fullAddress, 450);
        if (v) academy.fullAddress = v;
      }
      if (req.body?.city !== undefined) {
        const v = sanitizeText(req.body.city, 100);
        if (v) academy.city = v;
      }
      if (req.body?.state !== undefined) {
        const v = sanitizeText(req.body.state, 100);
        if (v) academy.state = v;
      }
      if (req.body?.country !== undefined) {
        const v = sanitizeText(req.body.country, 100);
        if (v) academy.country = v;
      }
      if (req.body?.description !== undefined) {
        const v = sanitizeText(req.body.description, 2500);
        if (v) academy.description = v;
      }
      if (req.body?.logoUrl !== undefined) academy.logoUrl = sanitizeImageUrl(req.body.logoUrl);
      if (req.body?.coverImageUrl !== undefined) {
        academy.coverImageUrl = sanitizeImageUrl(req.body.coverImageUrl);
      }
      if (validatedImages) {
        academy.images = validatedImages;
        if (!academy.coverImageUrl || !req.body?.coverImageUrl) {
          academy.coverImageUrl =
            validatedImages.find((i: any) => i.isPrimary)?.url || validatedImages[0]?.url || '';
        }
      }
      if (req.body?.contactEmail !== undefined) {
        academy.contactEmail = sanitizeText(req.body.contactEmail, 160).toLowerCase();
      }
      if (req.body?.googleMapsUrl !== undefined) {
        academy.googleMapsUrl = sanitizeGoogleMapsUrl(req.body.googleMapsUrl).url;
      }
      if (
        req.body?.latitude !== undefined ||
        req.body?.longitude !== undefined ||
        req.body?.city !== undefined ||
        req.body?.state !== undefined ||
        req.body?.googleMapsUrl !== undefined
      ) {
        const nextCoords = await resolveLocationCoordinates({
          location: [academy.city, academy.state].filter(Boolean).join(', '),
          googleMapsUrl: academy.googleMapsUrl,
          latitude: req.body?.latitude !== undefined ? req.body.latitude : undefined,
          longitude: req.body?.longitude !== undefined ? req.body.longitude : undefined,
        });
        if (nextCoords.latitude != null && nextCoords.longitude != null) {
          academy.latitude = nextCoords.latitude;
          academy.longitude = nextCoords.longitude;
        }
      }
      if (req.body?.websiteUrl !== undefined) {
        academy.websiteUrl = sanitizeExternalUrl(req.body.websiteUrl).url;
      }
      if (req.body?.socialLinks && typeof req.body.socialLinks === 'object') {
        academy.socialLinks = {
          instagram: sanitizeExternalUrl(req.body.socialLinks.instagram || '').url,
          youtube: sanitizeExternalUrl(req.body.socialLinks.youtube || '').url,
          facebook: sanitizeExternalUrl(req.body.socialLinks.facebook || '').url,
          twitter: sanitizeExternalUrl(req.body.socialLinks.twitter || '').url,
        };
      }
      if (req.body?.establishmentYear !== undefined) {
        const y = Number(req.body.establishmentYear);
        academy.establishmentYear = Number.isInteger(y) && y >= 1850 ? y : null;
      }
      if (req.body?.admissionOpen !== undefined) {
        academy.admissionOpen = Boolean(req.body.admissionOpen);
      }
      if (req.body?.facilities !== undefined || req.body?.hostelDetails !== undefined) {
        academy.facilities = opt.facilities;
        academy.hostelDetails = opt.hostelDetails;
      }
      if (req.body?.feeDetails !== undefined) {
        academy.feeDetails = opt.feeDetails;
      }
      if (nextIdentityUpdate) {
        academy.identityVerification.verificationMethod = nextIdentityUpdate.verificationMethod;
        if (nextIdentityUpdate.aadhaarMasked) {
          academy.identityVerification.aadhaarMasked = nextIdentityUpdate.aadhaarMasked;
          academy.identityVerification.aadhaarEncrypted = nextIdentityUpdate.aadhaarEncrypted;
          academy.identityVerification.aadhaarHash = nextIdentityUpdate.aadhaarHash;
        }
        if (nextIdentityUpdate.alternativeIdType) {
          academy.identityVerification.alternativeIdType = nextIdentityUpdate.alternativeIdType;
          academy.identityVerification.alternativeIdMasked = nextIdentityUpdate.alternativeIdMasked;
        }
        if (nextIdentityUpdate.identityDocFileId) {
          academy.identityVerification.identityDocFileId = new mongoose.Types.ObjectId(
            nextIdentityUpdate.identityDocFileId
          );
          academy.identityVerification.identityDocName = nextIdentityUpdate.identityDocName;
          academy.identityVerification.identityDocMimeType = nextIdentityUpdate.identityDocMimeType;
        }
        academy.identityVerification.status = 'PENDING';
      }

      const directChangedFields = computeAcademyUpdateDiffs({
        beforeAcademy: beforeAcademySnapshot,
        afterAcademy: academy.toObject ? academy.toObject() : { ...academy },
        beforeSports: existingSports,
        afterSports: Array.isArray(req.body?.sports) ? opt.sports : existingSports,
        beforeCoaches: existingCoaches,
        afterCoaches: Array.isArray(req.body?.coaches) ? opt.coaches : existingCoaches,
        beforeIdentity: beforeAcademySnapshot.identityVerification || {},
        afterIdentity: nextIdentityUpdate || undefined,
        updatedAt: updateTimestamp,
      });

      if (directChangedFields.length > 0) {
        academy.lastUpdatedFields = directChangedFields;
        academy.lastUpdatedAt = new Date();
      }

      const prevDirectStatus = academy.approvalStatus;
      if (
        (academy.approvalStatus === 'REJECTED' ||
          academy.approvalStatus === 'ADDITIONAL_INFO_REQUIRED') &&
        isOwner &&
        !isAdmin
      ) {
        academy.approvalStatus = 'PENDING_APPROVAL';
        academy.rejectionReason = '';
        academy.infoRequestReason = '';
        academy.submittedAt = new Date();
        academy.reviewHistory.push({
          action: 'RESUBMITTED',
          status: 'PENDING_APPROVAL',
          remarks:
            directChangedFields.length > 0
              ? `Owner updated ${directChangedFields.length} field(s): ${directChangedFields.map((d) => d.label).join(', ')}`.slice(0, 480)
              : 'Academy owner updated listing and resubmitted for review.',
          actorId: req.user!._id as mongoose.Types.ObjectId,
          actorName: req.user!.name,
          createdAt: new Date(),
        });

        await notifyTournamentAdminsAndOrganizers({
          type: 'ACADEMY_SUBMITTED',
          title: `Academy Resubmitted · ${academy.name}`,
          message: `${academy.name} updated details and resubmitted for review.`,
          entityType: 'Academy',
          entityId: academy._id.toString(),
          link: `/admin/academies/${academy._id.toString()}`,
          dedupeKeyPrefix: `academy-resub-${academy._id.toString()}-${Date.now()}`,
        });
      }

      await academy.save();

      const oldAcademyUrls: Array<{ url?: string }> = [
        ...(beforeAcademySnapshot.logoUrl ? [{ url: beforeAcademySnapshot.logoUrl }] : []),
        ...(beforeAcademySnapshot.coverImageUrl
          ? [{ url: beforeAcademySnapshot.coverImageUrl }]
          : []),
        ...(Array.isArray(beforeAcademySnapshot.images) ? beforeAcademySnapshot.images : []),
      ];
      const newAcademyUrls: Array<{ url?: string }> = [
        ...(academy.logoUrl ? [{ url: academy.logoUrl }] : []),
        ...(academy.coverImageUrl ? [{ url: academy.coverImageUrl }] : []),
        ...(Array.isArray(academy.images) ? academy.images : []),
      ];
      void cleanupRemovedOrReplacedMediaItems(oldAcademyUrls, newAcademyUrls);

      if (Array.isArray(req.body?.sports)) {
        await AcademySportProgram.deleteMany({ academyId: academy._id });
        if (opt.sports.length > 0) {
          await AcademySportProgram.insertMany(
            opt.sports.map((s: any) => ({ ...s, academyId: academy._id }))
          );
        }
      }

      if (Array.isArray(req.body?.coaches)) {
        await AcademyCoach.deleteMany({ academyId: academy._id });
        if (opt.coaches.length > 0) {
          await AcademyCoach.insertMany(
            opt.coaches.map((c: any) => ({ ...c, academyId: academy._id }))
          );
        }
      }

      if (directChangedFields.length > 0) {
        await recordVerificationAudit({
          entityType: 'ACADEMY',
          entityId: academy._id.toString(),
          action: isOwner && !isAdmin ? 'ACADEMY_DETAILS_UPDATED' : 'ADMIN_ACADEMY_UPDATED',
          actor: req.user!,
          previousStatus: prevDirectStatus,
          newStatus: academy.approvalStatus,
          remarks: `Updated ${directChangedFields.length} field(s): ${directChangedFields.map((d) => d.label).join(', ')}`.slice(0, 480),
          metadata: { changedFields: directChangedFields },
        });
      }

      res.json({
        academy: { ...academy.toObject(), id: academy._id.toString() },
        pendingReverificationTriggered: false,
      });
    } catch (err) {
      console.error('[UpdateAcademy] Error:', err);
      res.status(500).json({ message: 'Failed to update academy listing.' });
    }
  }
);

router.patch(
  '/academies/:id/admission',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }
      const academy = await Academy.findById(id);
      if (!academy) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }
      if (academy.ownerUserId.toString() !== req.user!._id.toString()) {
        res.status(403).json({ message: 'Forbidden: Only academy owner can toggle admissions.' });
        return;
      }
      academy.admissionOpen =
        req.body?.admissionOpen !== undefined
          ? Boolean(req.body.admissionOpen)
          : !academy.admissionOpen;
      await academy.save();
      res.json({ id: academy._id.toString(), admissionOpen: academy.admissionOpen });
    } catch {
      res.status(500).json({ message: 'Failed to update admission status.' });
    }
  }
);

router.patch(
  '/academies/:id/cover',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }
      const academy = await Academy.findById(id);
      if (!academy) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }
      const isOwner = academy.ownerUserId.toString() === req.user!._id.toString();
      const isAdmin =
        req.authPortal === 'admin' && (await canVerifyAcademies(req.user!));
      if (!isOwner && !isAdmin) {
        res.status(403).json({
          message: 'Forbidden: Only the academy owner or an authorized admin can update the cover photo.',
        });
        return;
      }

      const rawCover =
        typeof req.body?.coverImageUrl === 'string' ? req.body.coverImageUrl.trim() : '';
      if (rawCover) {
        const sanitizedCover = sanitizeImageUrl(rawCover);
        if (!sanitizedCover) {
          res.status(400).json({
            message: 'Invalid cover photo URL. Upload the image instead of submitting a temporary URL.',
          });
          return;
        }
        academy.coverImageUrl = sanitizedCover;
      } else {
        academy.coverImageUrl = '';
      }

      await academy.save();
      res.json({ id: academy._id.toString(), coverImageUrl: academy.coverImageUrl || '' });
    } catch (err) {
      console.error('[AcademyCover] Update error:', err);
      res.status(500).json({ message: 'Failed to update academy cover photo.' });
    }
  }
);

// ==================== PUBLIC ACADEMY DIRECTORY & DETAIL ====================

router.get('/academies', async (req: Request, res: Response) => {
  try {
    const search = String(req.query.search || '').trim().toLowerCase();
    const sport = String(req.query.sport || '').trim().toLowerCase();
    const city = String(req.query.city || '').trim().toLowerCase();
    const state = String(req.query.state || '').trim().toLowerCase();
    const hostel = String(req.query.hostel || '').toLowerCase() === 'true';
    const admissionOpenOnly = String(req.query.admissionOpen || '').toLowerCase() === 'true';
    const genderBatch = String(req.query.genderBatch || '').trim().toLowerCase();
    const ageGroup = String(req.query.ageGroup || '').trim().toLowerCase();
    const level = String(req.query.level || '').trim().toLowerCase();
    const maxFeeRaw = req.query.maxFee ? Number(req.query.maxFee) : null;
    const facilityKeys = String(req.query.facilities || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const sortMode = String(req.query.sort || 'recent').toLowerCase();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(48, Math.max(1, Number(req.query.limit || 18)));

    const approved: any[] = await Academy.find({ approvalStatus: 'APPROVED' })
      .sort({ approvedAt: -1, createdAt: -1 })
      .lean();

    const academyIds = approved.map((a) => a._id);
    const [allSports, allCoaches] = await Promise.all([
      academyIds.length ? AcademySportProgram.find({ academyId: { $in: academyIds } }).lean() : Promise.resolve([]),
      academyIds.length ? AcademyCoach.find({ academyId: { $in: academyIds } }).lean() : Promise.resolve([]),
    ]);

    const sportsByAc = new Map<string, any[]>();
    for (const s of allSports) {
      const k = String(s.academyId);
      const arr = sportsByAc.get(k) || [];
      arr.push(s);
      sportsByAc.set(k, arr);
    }

    const coachesByAc = new Map<string, any[]>();
    for (const c of allCoaches) {
      const k = String(c.academyId);
      const arr = coachesByAc.get(k) || [];
      arr.push(c);
      coachesByAc.set(k, arr);
    }

    let filtered = approved.filter((a) => {
      const acSports = sportsByAc.get(String(a._id)) || [];
      if (city && !String(a.city || '').toLowerCase().includes(city)) return false;
      if (state && !String(a.state || '').toLowerCase().includes(state)) return false;
      if (hostel && !a.facilities?.hostelAvailable && !a.hostelDetails?.available) return false;
      if (admissionOpenOnly && a.admissionOpen === false) return false;

      if (facilityKeys.length > 0) {
        const fac = a.facilities || {};
        if (!facilityKeys.every((fk) => Boolean(fac[fk]))) return false;
      }

      if (maxFeeRaw !== null && Number.isFinite(maxFeeRaw) && maxFeeRaw > 0) {
        const feeVals = [
          a.feeDetails?.monthlyFee,
          a.feeDetails?.admissionFee,
          ...acSports.flatMap((s: any) => [s.monthlyFee, s.admissionFee]),
        ].filter((v) => typeof v === 'number' && v > 0);
        if (feeVals.length > 0 && Math.min(...feeVals) > maxFeeRaw) return false;
      }

      if (sport && !acSports.some((s) => String(s.sportName || '').toLowerCase() === sport)) {
        return false;
      }
      if (
        genderBatch &&
        !acSports.some((s) =>
          normalizeGenderBatches(s.genderBatches).some(
            (g) => g.toLowerCase() === genderBatch
          )
        )
      ) {
        return false;
      }
      if (
        ageGroup &&
        !acSports.some((s) =>
          (s.ageGroups || []).some((ag: string) => ag.toLowerCase().includes(ageGroup))
        )
      ) {
        return false;
      }
      if (
        level &&
        !acSports.some((s) =>
          (s.skillLevels || []).some((lv: string) => lv.toLowerCase() === level)
        )
      ) {
        return false;
      }

      if (search) {
        const hay = [
          a.name,
          a.city,
          a.state,
          a.description,
          ...acSports.map((s) => `${s.sportName} ${s.category}`),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(search)) return false;
      }

      return true;
    });

    if (sortMode === 'alpha') {
      filtered = [...filtered].sort((a, b) =>
        String(a.name || '').localeCompare(String(b.name || ''))
      );
    } else if (sortMode === 'location') {
      filtered = [...filtered].sort((a, b) =>
        `${a.city || ''} ${a.state || ''}`.localeCompare(`${b.city || ''} ${b.state || ''}`)
      );
    } else {
      filtered = [...filtered].sort(
        (a, b) =>
          new Date(b.approvedAt || b.createdAt).getTime() -
          new Date(a.approvedAt || a.createdAt).getTime()
      );
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const slice = filtered.slice((page - 1) * limit, page * limit);

    const academiesNeedingGeo = slice
      .filter((a) => (a.latitude == null || a.longitude == null) && (a.googleMapsUrl || a.city))
      .slice(0, 5);
    if (academiesNeedingGeo.length > 0 && process.env.NODE_ENV !== 'test') {
      void (async () => {
        for (const a of academiesNeedingGeo) {
          const coords = await resolveLocationCoordinates({
            googleMapsUrl: a.googleMapsUrl,
            location: [a.fullAddress, a.city, a.state].filter(Boolean).join(', '),
          });
          if (coords.latitude != null && coords.longitude != null) {
            await Academy.updateOne(
              { _id: a._id, $or: [{ latitude: null }, { latitude: { $exists: false } }] },
              { $set: { latitude: coords.latitude, longitude: coords.longitude } }
            ).catch(() => {});
          }
        }
      })();
    }

    res.json({
      academies: slice.map((a) =>
        sanitizePublicAcademy(
          a,
          sportsByAc.get(String(a._id)) || [],
          coachesByAc.get(String(a._id)) || []
        )
      ),
      total,
      page,
      totalPages,
    });
  } catch (err) {
    console.error('[PublicAcademies] Error:', err);
    res.status(500).json({ message: 'Failed to load sports academies.' });
  }
});

// ==================== ACADEMY CONNECTION, ROLE & AFFILIATION NETWORK ====================

async function getAcademyAffiliationMode(): Promise<'SINGLE' | 'MULTIPLE'> {
  const policy: any = await SecurityPolicy.findOne({ key: 'default' }).lean().catch(() => null);
  return policy?.academyAffiliationMode === 'SINGLE' ? 'SINGLE' : 'MULTIPLE';
}

async function resolveAcademyActorRole(academy: any, userId: string): Promise<AcademyRole | null> {
  if (!academy || !userId) return null;
  if (academy.ownerUserId?.toString() === userId) return 'OWNER';
  if (!mongoose.Types.ObjectId.isValid(userId)) return null;
  const membership: any = await AcademyMembership.findOne({
    academyId: academy._id,
    userId: new mongoose.Types.ObjectId(userId),
    status: 'ACTIVE',
  }).lean();
  return (membership?.roleInAcademy as AcademyRole) || null;
}

async function getAcademyOwnerAndManagerIds(academy: any): Promise<string[]> {
  const ids = new Set<string>();
  if (academy?.ownerUserId) ids.add(academy.ownerUserId.toString());
  const staffMembers: any[] = await AcademyMembership.find({
    academyId: academy._id,
    status: 'ACTIVE',
  }).lean();
  for (const m of staffMembers) {
    if (m.roleInAcademy === 'OWNER' || m.roleInAcademy === 'MANAGER') {
      ids.add(String(m.userId));
    }
  }
  return Array.from(ids);
}

async function syncPlayerProfileLinkedAcademies(userId: mongoose.Types.ObjectId | string) {
  const uidObj =
    typeof userId === 'string' && mongoose.Types.ObjectId.isValid(userId)
      ? new mongoose.Types.ObjectId(userId)
      : userId;
  const profile = await PlayerProfile.findOne({ userId: uidObj });
  if (!profile) return;

  const memberships: any[] = await AcademyMembership.find({ userId: uidObj }).lean();
  const activeIds = new Set<string>();
  const inactiveIds = new Set<string>();
  for (const m of memberships) {
    const aid = String(m.academyId || '');
    if (!aid) continue;
    if (m.status === 'ACTIVE') {
      activeIds.add(aid);
    } else if (m.status === 'REMOVED' || m.status === 'LEFT') {
      inactiveIds.add(aid);
    }
  }

  // Backward compatibility: retain legacy linkedAcademyIds unless explicitly REMOVED or LEFT
  const legacyIds = Array.isArray(profile.linkedAcademyIds)
    ? profile.linkedAcademyIds.map((x: any) => String(x)).filter(Boolean)
    : [];
  for (const legId of legacyIds) {
    if (!inactiveIds.has(legId)) {
      activeIds.add(legId);
    }
  }

  profile.linkedAcademyIds = Array.from(activeIds)
    .filter((id) => mongoose.Types.ObjectId.isValid(id))
    .map((id) => new mongoose.Types.ObjectId(id));
  await profile.save();
}

async function getOtherActiveAffiliation(
  userId: mongoose.Types.ObjectId | string,
  excludeAcademyId?: string
): Promise<{ academyId: string } | null> {
  const uidObj =
    typeof userId === 'string' && mongoose.Types.ObjectId.isValid(userId)
      ? new mongoose.Types.ObjectId(userId)
      : userId;
  const uidStr = String(uidObj);
  const excludeStr = String(excludeAcademyId || '');

  const memberships: any[] = await AcademyMembership.find({
    userId: uidObj,
    status: 'ACTIVE',
  }).lean();

  const inactiveIds = new Set<string>();
  const allMemberships: any[] = await AcademyMembership.find({ userId: uidObj }).lean();
  for (const m of allMemberships) {
    if (m.status === 'REMOVED' || m.status === 'LEFT') {
      inactiveIds.add(String(m.academyId));
    }
  }

  for (const m of memberships) {
    const aid = String(m.academyId || '');
    if (!aid || aid === excludeStr) continue;
    // Do not block a player solely because they own their own separate academy
    if (m.roleInAcademy !== 'OWNER') {
      return { academyId: aid };
    }
  }

  const profile: any = await PlayerProfile.findOne({ userId: uidObj })
    .select('linkedAcademyIds')
    .lean();
  const legacyIds: string[] = Array.isArray(profile?.linkedAcademyIds)
    ? profile.linkedAcademyIds.map((x: any) => String(x)).filter(Boolean)
    : [];
  if (legacyIds.length > 0) {
    const candidateIds = legacyIds.filter((aid) => aid !== excludeStr && !inactiveIds.has(aid));
    if (candidateIds.length > 0) {
      const legacyAcademies: any[] = await Academy.find({
        _id: { $in: candidateIds.filter((id) => mongoose.Types.ObjectId.isValid(id)) },
      })
        .select('ownerUserId')
        .lean();
      for (const ac of legacyAcademies) {
        if (String(ac.ownerUserId || '') !== uidStr) {
          return { academyId: ac._id.toString() };
        }
      }
    }
  }
  return null;
}

function serializeConnectionRequest(reqDoc: any, academyMap: Map<string, any>, playerMap: Map<string, any>, userMap: Map<string, any>) {
  const aid = String(reqDoc.academyId || '');
  const uid = String(reqDoc.userId || '');
  const ac = academyMap.get(aid);
  const p = playerMap.get(uid);
  const u = userMap.get(uid);
  return {
    id: reqDoc._id.toString(),
    academyId: aid,
    academy: ac
      ? {
          id: ac._id.toString(),
          name: ac.name,
          city: ac.city || '',
          state: ac.state || '',
          logoUrl: ac.logoUrl || '',
          approvalStatus: ac.approvalStatus,
          isVerified: ac.approvalStatus === 'APPROVED',
        }
      : null,
    userId: uid,
    playerProfileId: reqDoc.playerProfileId ? String(reqDoc.playerProfileId) : p?._id?.toString() || null,
    uniquePlayerId: reqDoc.uniquePlayerId || p?.uniquePlayerId || '',
    playerName: p?.fullName || u?.name || 'Player',
    playerPhotoUrl: p?.profilePhotoUrl || u?.avatarUrl || '',
    playerCity: p?.city || '',
    playerState: p?.state || '',
    isVerifiedPlayer: p?.approvalStatus === 'APPROVED' && Boolean(p?.uniquePlayerId),
    direction: reqDoc.direction,
    requestedRole: reqDoc.requestedRole || 'PLAYER',
    message: reqDoc.message || '',
    status: reqDoc.status,
    rejectionReason: reqDoc.rejectionReason || '',
    reviewedAt: reqDoc.reviewedAt || null,
    createdAt: reqDoc.createdAt,
    updatedAt: reqDoc.updatedAt,
  };
}

router.get(
  '/academies/connections/me',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.user!._id;
      const [affiliationMode, membershipsRaw, requestsRaw, myProfile] = await Promise.all([
        getAcademyAffiliationMode(),
        AcademyMembership.find({ userId: uid }).sort({ updatedAt: -1 }).lean(),
        AcademyConnectionRequest.find({ userId: uid }).sort({ createdAt: -1 }).lean(),
        PlayerProfile.findOne({ userId: uid }).select('linkedAcademyIds approvedAt createdAt').lean(),
      ]);

      const membershipByAcademy = new Map<string, any>();
      for (const m of membershipsRaw as any[]) {
        membershipByAcademy.set(String(m.academyId), m);
      }

      const extraLegacyAcademyIds: string[] = [];
      for (const leg of (myProfile as any)?.linkedAcademyIds || []) {
        const lid = String(leg || '');
        if (lid && !membershipByAcademy.has(lid)) {
          extraLegacyAcademyIds.push(lid);
        }
      }

      const allAcademyIds = Array.from(
        new Set([
          ...(membershipsRaw as any[]).map((m) => String(m.academyId)),
          ...(requestsRaw as any[]).map((r) => String(r.academyId)),
          ...extraLegacyAcademyIds,
        ])
      ).filter((id) => mongoose.Types.ObjectId.isValid(id));

      const academies: any[] = allAcademyIds.length
        ? await Academy.find({ _id: { $in: allAcademyIds } })
            .select('name city state logoUrl approvalStatus ownerUserId')
            .lean()
        : [];
      const academyMap = new Map<string, any>();
      for (const a of academies) academyMap.set(a._id.toString(), a);

      const emptyPlayerMap = new Map<string, any>();
      const emptyUserMap = new Map<string, any>();

      const activeMemberships = (membershipsRaw as any[])
        .filter((m) => m.status === 'ACTIVE')
        .map((m) => {
          const ac = academyMap.get(String(m.academyId));
          if (!ac) return null;
          return {
            id: m._id.toString(),
            academyId: String(m.academyId),
            userId: String(m.userId),
            roleInAcademy: m.roleInAcademy || 'PLAYER',
            status: 'ACTIVE',
            joinedAt: m.joinedAt || m.createdAt,
            isOwner: String(ac.ownerUserId || '') === uid.toString(),
            academy: {
              id: ac._id.toString(),
              name: ac.name,
              city: ac.city || '',
              state: ac.state || '',
              logoUrl: ac.logoUrl || '',
              approvalStatus: ac.approvalStatus,
              isVerified: ac.approvalStatus === 'APPROVED',
            },
          };
        })
        .filter(Boolean);

      for (const legId of extraLegacyAcademyIds) {
        const ac = academyMap.get(legId);
        if (!ac || ac.approvalStatus !== 'APPROVED') continue;
        activeMemberships.push({
          id: `legacy-${legId}`,
          academyId: legId,
          userId: uid.toString(),
          roleInAcademy: String(ac.ownerUserId || '') === uid.toString() ? 'OWNER' : 'PLAYER',
          status: 'ACTIVE',
          joinedAt: (myProfile as any)?.approvedAt || (myProfile as any)?.createdAt || new Date().toISOString(),
          isOwner: String(ac.ownerUserId || '') === uid.toString(),
          academy: {
            id: ac._id.toString(),
            name: ac.name,
            city: ac.city || '',
            state: ac.state || '',
            logoUrl: ac.logoUrl || '',
            approvalStatus: ac.approvalStatus,
            isVerified: ac.approvalStatus === 'APPROVED',
          },
        });
      }

      const incomingInvitations = (requestsRaw as any[])
        .filter((r) => r.status === 'PENDING' && r.direction === 'ACADEMY_TO_PLAYER')
        .map((r) => serializeConnectionRequest(r, academyMap, emptyPlayerMap, emptyUserMap));

      const outgoingRequests = (requestsRaw as any[])
        .filter((r) => r.status === 'PENDING' && r.direction === 'PLAYER_TO_ACADEMY')
        .map((r) => serializeConnectionRequest(r, academyMap, emptyPlayerMap, emptyUserMap));

      const history = [
        ...(membershipsRaw as any[])
          .filter((m) => m.status === 'REMOVED' || m.status === 'LEFT')
          .map((m) => {
            const ac = academyMap.get(String(m.academyId));
            return {
              id: m._id.toString(),
              kind: 'MEMBERSHIP' as const,
              academyId: String(m.academyId),
              academyName: ac?.name || 'Academy',
              status: m.status,
              roleInAcademy: m.roleInAcademy || 'PLAYER',
              reason: m.status === 'REMOVED' ? m.removedReason || '' : m.leftReason || '',
              timestamp: m.status === 'REMOVED' ? m.removedAt || m.updatedAt : m.leftAt || m.updatedAt,
            };
          }),
        ...(requestsRaw as any[])
          .filter((r) => r.status === 'REJECTED' || r.status === 'CANCELLED')
          .map((r) => {
            const ac = academyMap.get(String(r.academyId));
            return {
              id: r._id.toString(),
              kind: 'REQUEST' as const,
              academyId: String(r.academyId),
              academyName: ac?.name || 'Academy',
              direction: r.direction,
              status: r.status,
              roleInAcademy: r.requestedRole || 'PLAYER',
              reason: r.rejectionReason || '',
              timestamp: r.reviewedAt || r.updatedAt,
            };
          }),
      ].sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());

      res.json({
        affiliationMode,
        memberships: activeMemberships,
        incomingInvitations,
        outgoingRequests,
        history,
      });
    } catch (err) {
      console.error('[MyAcademyConnections] Error:', err);
      res.status(500).json({ message: 'Failed to load your academy connections.' });
    }
  }
);

router.post(
  '/academies/connection-requests/:requestId/respond',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { requestId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(requestId)) {
        res.status(400).json({ message: 'Invalid connection request ID.' });
        return;
      }

      const rawDecision = String(req.body?.decision || '').trim().toUpperCase();
      const decision =
        rawDecision === 'ACCEPT' || rawDecision === 'APPROVE'
          ? 'ACCEPT'
          : rawDecision === 'REJECT' || rawDecision === 'DECLINE'
            ? 'REJECT'
            : '';
      if (!decision) {
        res.status(400).json({ message: 'Decision must be ACCEPT or REJECT.' });
        return;
      }

      const isAdminCaller = Boolean(
        req.user && ADMIN_PORTAL_ROLES.includes(req.user.role) && req.authPortal === 'admin'
      );

      const reqDoc = await AcademyConnectionRequest.findById(requestId);
      if (!reqDoc) {
        res.status(404).json({ message: 'Academy connection request not found.' });
        return;
      }
      if (reqDoc.status !== 'PENDING') {
        res.status(409).json({ message: `This request has already been ${reqDoc.status.toLowerCase()}.` });
        return;
      }

      const academy: any = await Academy.findById(reqDoc.academyId).lean();
      if (!academy) {
        res.status(404).json({ message: 'Associated academy not found.' });
        return;
      }

      const actorUid = req.user!._id.toString();
      if (reqDoc.direction === 'PLAYER_TO_ACADEMY') {
        const actorRole = await resolveAcademyActorRole(academy, actorUid);
        if (actorRole !== 'OWNER' && actorRole !== 'MANAGER' && !isAdminCaller) {
          res.status(403).json({
            message: 'Forbidden: Only the Academy Owner or Manager can approve or reject player connection requests.',
          });
          return;
        }
      } else {
        if (reqDoc.userId.toString() !== actorUid && !isAdminCaller) {
          res.status(403).json({
            message: 'Forbidden: Only the invited player can accept or decline this invitation.',
          });
          return;
        }
      }

      if (decision === 'ACCEPT' && !isAdminCaller) {
        const joiningProfile = await findCompletedPlayerProfile(reqDoc.userId);
        if (!joiningProfile) {
          res.status(412).json({
            code: 'PLAYER_ID_REQUIRED',
            message:
              reqDoc.direction === 'ACADEMY_TO_PLAYER'
                ? 'Complete your Player ID registration before joining an academy.'
                : 'This player must complete their Verified Player ID before joining the academy.',
          });
          return;
        }
      }

      const reason = sanitizeText(req.body?.reason || req.body?.remarks, 400);

      if (decision === 'REJECT') {
        reqDoc.status = 'REJECTED';
        reqDoc.reviewedBy = req.user!._id as mongoose.Types.ObjectId;
        reqDoc.reviewedAt = new Date();
        reqDoc.rejectionReason = reason;
        await reqDoc.save();

        if (reqDoc.direction === 'PLAYER_TO_ACADEMY') {
          await notifyUser({
            userId: reqDoc.userId,
            type: 'ACADEMY_CONNECTION_REJECTED',
            title: `Academy Request Declined · ${academy.name}`,
            message: reason
              ? `${academy.name} declined your connection request: ${reason}`
              : `${academy.name} declined your connection request.`,
            entityType: 'Academy',
            entityId: academy._id.toString(),
            link: '/my-player-id?tab=academies',
            dedupeKey: `acad-conn-rej-${reqDoc._id.toString()}`,
            metadata: { academyId: academy._id.toString(), direction: reqDoc.direction },
          });
        } else {
          const staffIds = await getAcademyOwnerAndManagerIds(academy);
          await Promise.all(
            staffIds.map((sid) =>
              notifyUser({
                userId: sid,
                type: 'ACADEMY_CONNECTION_REJECTED',
                title: `Invitation Declined · ${academy.name}`,
                message: `${req.user!.name} declined your academy invitation${reason ? `: ${reason}` : '.'}`,
                entityType: 'Academy',
                entityId: academy._id.toString(),
                link: `/my-academy?tab=connections&academyId=${academy._id.toString()}`,
                dedupeKey: `acad-inv-rej-${reqDoc._id.toString()}-${sid}`,
                metadata: { academyId: academy._id.toString(), direction: reqDoc.direction },
              })
            )
          );
        }

        res.json({ request: { ...reqDoc.toObject(), id: reqDoc._id.toString() } });
        return;
      }

      // ACCEPT path
      if (academy.approvalStatus === 'SUSPENDED') {
        res.status(400).json({ message: 'Cannot activate membership while academy is suspended.' });
        return;
      }

      const affiliationMode = await getAcademyAffiliationMode();
      if (affiliationMode === 'SINGLE') {
        const conflict = await getOtherActiveAffiliation(reqDoc.userId, academy._id.toString());
        if (conflict) {
          res.status(409).json({
            message:
              'Single-academy affiliation policy is enabled. The player must leave their current academy before joining another.',
            code: 'SINGLE_ACADEMY_CONFLICT',
          });
          return;
        }
      }

      const targetProfile: any = await PlayerProfile.findOne({ userId: reqDoc.userId })
        .select('_id fullName')
        .lean();

      let membership = await AcademyMembership.findOne({
        academyId: academy._id,
        userId: reqDoc.userId,
      });
      const now = new Date();
      const assignedRole: AcademyRole = ['PLAYER', 'COACH', 'MANAGER'].includes(reqDoc.requestedRole)
        ? (reqDoc.requestedRole as AcademyRole)
        : 'PLAYER';

      if (membership) {
        const wasActive = membership.status === 'ACTIVE';
        membership.status = 'ACTIVE';
        if (membership.roleInAcademy !== 'OWNER') {
          membership.roleInAcademy = assignedRole;
        }
        if (!wasActive) {
          membership.joinedAt = now;
        }
        membership.playerProfileId = (targetProfile?._id || reqDoc.playerProfileId || null) as any;
        membership.removedReason = '';
        membership.leftReason = '';
        membership.removedByUserId = null;
        membership.removedAt = null;
        membership.leftAt = null;
        await membership.save();
      } else {
        membership = await AcademyMembership.create({
          academyId: academy._id,
          userId: reqDoc.userId,
          playerProfileId: targetProfile?._id || reqDoc.playerProfileId || null,
          roleInAcademy:
            academy.ownerUserId?.toString() === reqDoc.userId.toString() ? 'OWNER' : assignedRole,
          joinedAt: now,
          status: 'ACTIVE',
        });
      }

      reqDoc.status = 'APPROVED';
      reqDoc.reviewedBy = req.user!._id as mongoose.Types.ObjectId;
      reqDoc.reviewedAt = now;
      await reqDoc.save();

      // Cancel any other redundant pending requests between the same academy & user
      const extraPending = await AcademyConnectionRequest.find({
        academyId: academy._id,
        userId: reqDoc.userId,
        status: 'PENDING',
      });
      for (const ep of extraPending) {
        if (ep._id.toString() !== reqDoc._id.toString()) {
          ep.status = 'CANCELLED';
          await ep.save();
        }
      }

      await syncPlayerProfileLinkedAcademies(reqDoc.userId);

      if (reqDoc.direction === 'PLAYER_TO_ACADEMY') {
        await notifyUser({
          userId: reqDoc.userId,
          type: 'ACADEMY_CONNECTION_APPROVED',
          title: `Academy Connected · ${academy.name}`,
          message: `Your connection request to ${academy.name} was approved as ${membership.roleInAcademy}.`,
          entityType: 'Academy',
          entityId: academy._id.toString(),
          link: '/my-player-id?tab=academies',
          dedupeKey: `acad-conn-app-${reqDoc._id.toString()}`,
          metadata: { academyId: academy._id.toString(), direction: reqDoc.direction },
        });
      } else {
        const staffIds = await getAcademyOwnerAndManagerIds(academy);
        const memberName = targetProfile?.fullName || req.user!.name;
        await Promise.all(
          staffIds.map((sid) =>
            notifyUser({
              userId: sid,
              type: 'ACADEMY_CONNECTION_APPROVED',
              title: `Invitation Accepted · ${memberName}`,
              message: `${memberName} accepted your invitation to join ${academy.name} as ${membership!.roleInAcademy}.`,
              entityType: 'Academy',
              entityId: academy._id.toString(),
              link: `/my-academy?tab=connections&academyId=${academy._id.toString()}`,
              dedupeKey: `acad-inv-app-${reqDoc._id.toString()}-${sid}`,
              metadata: { academyId: academy._id.toString(), direction: reqDoc.direction },
            })
          )
        );
      }

      res.json({
        request: { ...reqDoc.toObject(), id: reqDoc._id.toString() },
        membership: {
          ...membership.toObject(),
          id: membership._id.toString(),
          academyId: academy._id.toString(),
          userId: reqDoc.userId.toString(),
        },
      });
    } catch (err) {
      console.error('[RespondAcademyConnection] Error:', err);
      res.status(500).json({ message: 'Failed to process academy connection response.' });
    }
  }
);

router.delete(
  '/academies/connection-requests/:requestId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { requestId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(requestId)) {
        res.status(400).json({ message: 'Invalid request ID.' });
        return;
      }

      const reqDoc = await AcademyConnectionRequest.findById(requestId);
      if (!reqDoc) {
        res.status(404).json({ message: 'Connection request not found.' });
        return;
      }
      if (reqDoc.status !== 'PENDING') {
        res.status(409).json({ message: 'Only pending connection requests can be cancelled.' });
        return;
      }

      const academy: any = await Academy.findById(reqDoc.academyId).lean();
      const actorUid = req.user!._id.toString();
      const actorRole = academy ? await resolveAcademyActorRole(academy, actorUid) : null;
      const canCancel =
        reqDoc.userId.toString() === actorUid ||
        reqDoc.initiatedByUserId?.toString() === actorUid ||
        actorRole === 'OWNER' ||
        actorRole === 'MANAGER';

      if (!canCancel) {
        res.status(403).json({ message: 'Forbidden: You cannot cancel this request.' });
        return;
      }

      reqDoc.status = 'CANCELLED';
      await reqDoc.save();
      res.json({ ok: true, id: reqDoc._id.toString() });
    } catch (err) {
      console.error('[CancelAcademyConnection] Error:', err);
      res.status(500).json({ message: 'Failed to cancel connection request.' });
    }
  }
);

router.get(
  '/academies/players/lookup',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const q = sanitizeText(req.query.q || req.query.search, 80).toLowerCase();
      if (!q || q.length < 2) {
        res.json({ players: [] });
        return;
      }

      const approvedProfiles: any[] = await PlayerProfile.find({ approvalStatus: 'APPROVED' })
        .select('userId uniquePlayerId fullName profilePhotoUrl city state privacySettings')
        .lean();

      const exactIdMatch = /^ml-ply-\d+$/i.test(q);
      const matched = approvedProfiles.filter((p) => {
        const allowSearch = p.privacySettings?.allowPublicSearch !== false;
        if (!allowSearch && !exactIdMatch) return false;
        const pid = String(p.uniquePlayerId || '').toLowerCase();
        if (exactIdMatch) return pid === q;
        return [p.fullName, p.uniquePlayerId, p.city, p.state]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(q));
      });

      const slice = matched.slice(0, 20);
      const profileIds = slice.map((p) => p._id);
      const sportsList: any[] = profileIds.length
        ? await PlayerSportProfile.find({ playerProfileId: { $in: profileIds } })
            .select('playerProfileId sportName playingRole')
            .lean()
        : [];
      const sportsByProfile = new Map<string, any[]>();
      for (const s of sportsList) {
        const k = String(s.playerProfileId);
        const arr = sportsByProfile.get(k) || [];
        arr.push({ sportName: s.sportName, playingRole: s.playingRole || '' });
        sportsByProfile.set(k, arr);
      }

      res.json({
        players: slice.map((p) => ({
          playerProfileId: p._id.toString(),
          userId: String(p.userId),
          uniquePlayerId: p.uniquePlayerId || '',
          fullName: p.fullName,
          profilePhotoUrl: p.profilePhotoUrl || '',
          city: p.privacySettings?.showCity !== false ? p.city || '' : '',
          state: p.privacySettings?.showCity !== false ? p.state || '' : '',
          sports: sportsByProfile.get(p._id.toString()) || [],
        })),
      });
    } catch (err) {
      console.error('[AcademyPlayerLookup] Error:', err);
      res.status(500).json({ message: 'Failed to search players.' });
    }
  }
);

router.get(
  '/academies/:id/members',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }

      const academy: any = await Academy.findById(id).lean();
      if (!academy) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }

      const callerUid = req.user?._id?.toString() || '';
      const actorRole = callerUid ? await resolveAcademyActorRole(academy, callerUid) : null;
      const isStaff = actorRole === 'OWNER' || actorRole === 'MANAGER' || actorRole === 'COACH';
      const isAdmin = req.user && req.authPortal === 'admin' && (await canVerifyAcademies(req.user));

      if (academy.approvalStatus !== 'APPROVED' && !isStaff && !isAdmin) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }

      const activeMemberships: any[] = await AcademyMembership.find({
        academyId: academy._id,
        status: 'ACTIVE',
      })
        .sort({ joinedAt: 1 })
        .lean();

      const memberUserIds = Array.from(new Set(activeMemberships.map((m) => String(m.userId)))).filter(
        (uid) => mongoose.Types.ObjectId.isValid(uid)
      );

      // Include legacy PlayerProfiles linked directly via linkedAcademyIds if no explicit membership exists yet
      const explicitUsers = new Set<string>(memberUserIds);
      const removedOrLeft: any[] = await AcademyMembership.find({
        academyId: academy._id,
      }).lean();
      const excludedUsers = new Set<string>();
      for (const rm of removedOrLeft) {
        if (rm.status === 'REMOVED' || rm.status === 'LEFT') {
          excludedUsers.add(String(rm.userId));
        }
      }

      const allProfiles: any[] = await PlayerProfile.find({ approvalStatus: 'APPROVED' })
        .select('userId uniquePlayerId fullName profilePhotoUrl city state privacySettings approvedAt createdAt')
        .lean();

      const profileByUser = new Map<string, any>();
      for (const p of allProfiles) {
        profileByUser.set(String(p.userId), p);
      }

      const legacyMembers: any[] = [];
      for (const p of allProfiles) {
        const uid = String(p.userId);
        if (explicitUsers.has(uid) || excludedUsers.has(uid)) continue;
        const linked = Array.isArray(p.linkedAcademyIds)
          ? p.linkedAcademyIds.map((x: any) => String(x))
          : [];
        if (linked.includes(academy._id.toString())) {
          legacyMembers.push({
            id: `legacy-${p._id.toString()}`,
            userId: uid,
            roleInAcademy: academy.ownerUserId?.toString() === uid ? 'OWNER' : 'PLAYER',
            joinedAt: p.approvedAt || p.createdAt,
            profile: p,
          });
        }
      }

      const allRelevantUserIds = Array.from(
        new Set([...memberUserIds, ...legacyMembers.map((l) => l.userId)])
      ).filter((uid) => mongoose.Types.ObjectId.isValid(uid));

      const users: any[] = allRelevantUserIds.length
        ? await User.find({ _id: { $in: allRelevantUserIds } })
            .select('name avatarUrl')
            .lean()
        : [];
      const userMap = new Map<string, any>();
      for (const u of users) userMap.set(u._id.toString(), u);

      const profileIds = allRelevantUserIds
        .map((uid) => profileByUser.get(uid)?._id)
        .filter(Boolean);
      const sportsList: any[] = profileIds.length
        ? await PlayerSportProfile.find({ playerProfileId: { $in: profileIds } })
            .select('playerProfileId sportName playingRole')
            .lean()
        : [];
      const sportsByProfile = new Map<string, any[]>();
      for (const s of sportsList) {
        const k = String(s.playerProfileId);
        const arr = sportsByProfile.get(k) || [];
        arr.push({ sportName: s.sportName, playingRole: s.playingRole || '' });
        sportsByProfile.set(k, arr);
      }

      const serializeMember = (m: {
        id: string;
        userId: string;
        roleInAcademy: AcademyRole;
        joinedAt: any;
        profile?: any;
      }) => {
        const p = m.profile || profileByUser.get(m.userId);
        const u = userMap.get(m.userId);
        // Respect player privacy unless academy staff/admin is viewing
        if (p && p.privacySettings?.showAcademyAffiliations === false && !isStaff && !isAdmin) {
          return null;
        }
        // Only show players with approved player profiles on public listing unless they hold coaching/management role
        if (!p && m.roleInAcademy === 'PLAYER' && !isStaff && !isAdmin) {
          return null;
        }
        return {
          id: m.id,
          userId: m.userId,
          playerProfileId: p?._id?.toString() || null,
          uniquePlayerId: p?.uniquePlayerId || '',
          fullName: p?.fullName || u?.name || 'Member',
          profilePhotoUrl: p?.profilePhotoUrl || u?.avatarUrl || '',
          city: p?.privacySettings?.showCity !== false ? p?.city || '' : '',
          state: p?.privacySettings?.showCity !== false ? p?.state || '' : '',
          roleInAcademy: m.roleInAcademy,
          joinedAt: m.joinedAt,
          isVerifiedPlayer: Boolean(p?.uniquePlayerId),
          sports: p?._id ? sportsByProfile.get(p._id.toString()) || [] : [],
        };
      };

      const members = [
        ...activeMemberships.map((m) =>
          serializeMember({
            id: m._id.toString(),
            userId: String(m.userId),
            roleInAcademy: (m.roleInAcademy || 'PLAYER') as AcademyRole,
            joinedAt: m.joinedAt || m.createdAt,
          })
        ),
        ...legacyMembers.map((l) => serializeMember(l)),
      ].filter(Boolean);

      res.json({ members });
    } catch (err) {
      console.error('[AcademyPublicMembers] Error:', err);
      res.status(500).json({ message: 'Failed to load academy members.' });
    }
  }
);

router.get(
  '/academies/:id/connections',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }

      const academy: any = await Academy.findById(id).lean();
      if (!academy) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }

      const actorUid = req.user!._id.toString();
      const myRole = await resolveAcademyActorRole(academy, actorUid);
      const isAdmin = req.authPortal === 'admin' && (await canVerifyAcademies(req.user));
      if (!myRole && !isAdmin) {
        res.status(403).json({ message: 'Forbidden: Only academy management or coaching staff can view connections.' });
        return;
      }
      if (myRole === 'PLAYER' && !isAdmin) {
        res.status(403).json({ message: 'Forbidden: Players cannot access academy management controls.' });
        return;
      }

      const [affiliationMode, membershipsRaw, requestsRaw] = await Promise.all([
        getAcademyAffiliationMode(),
        AcademyMembership.find({ academyId: academy._id }).sort({ updatedAt: -1 }).lean(),
        AcademyConnectionRequest.find({ academyId: academy._id }).sort({ createdAt: -1 }).lean(),
      ]);

      const userIds = Array.from(
        new Set([
          ...(membershipsRaw as any[]).map((m) => String(m.userId)),
          ...(requestsRaw as any[]).map((r) => String(r.userId)),
          String(academy.ownerUserId),
        ])
      ).filter((uid) => mongoose.Types.ObjectId.isValid(uid));

      const [users, profiles] = await Promise.all([
        userIds.length ? User.find({ _id: { $in: userIds } }).select('name avatarUrl').lean() : Promise.resolve([]),
        userIds.length
          ? PlayerProfile.find({ userId: { $in: userIds } })
              .select('userId uniquePlayerId fullName profilePhotoUrl city state approvalStatus')
              .lean()
          : Promise.resolve([]),
      ]);

      const userMap = new Map<string, any>();
      for (const u of users as any[]) userMap.set(u._id.toString(), u);
      const playerMap = new Map<string, any>();
      for (const p of profiles as any[]) playerMap.set(String(p.userId), p);
      const academyMap = new Map<string, any>([[academy._id.toString(), academy]]);

      const profileIds = (profiles as any[]).map((p) => p._id);
      const sportsList: any[] = profileIds.length
        ? await PlayerSportProfile.find({ playerProfileId: { $in: profileIds } })
            .select('playerProfileId sportName playingRole')
            .lean()
        : [];
      const sportsByProfile = new Map<string, any[]>();
      for (const s of sportsList) {
        const k = String(s.playerProfileId);
        const arr = sportsByProfile.get(k) || [];
        arr.push({ sportName: s.sportName, playingRole: s.playingRole || '' });
        sportsByProfile.set(k, arr);
      }

      const activeMembers = (membershipsRaw as any[])
        .filter((m) => m.status === 'ACTIVE')
        .map((m) => {
          const uid = String(m.userId);
          const p = playerMap.get(uid);
          const u = userMap.get(uid);
          return {
            id: m._id.toString(),
            academyId: academy._id.toString(),
            userId: uid,
            playerProfileId: p?._id?.toString() || (m.playerProfileId ? String(m.playerProfileId) : null),
            uniquePlayerId: p?.uniquePlayerId || '',
            fullName: p?.fullName || u?.name || academy.ownerManagerName || 'Member',
            profilePhotoUrl: p?.profilePhotoUrl || u?.avatarUrl || '',
            city: p?.city || '',
            state: p?.state || '',
            roleInAcademy:
              uid === String(academy.ownerUserId) ? ('OWNER' as AcademyRole) : (m.roleInAcademy || 'PLAYER'),
            isOwner: uid === String(academy.ownerUserId),
            isVerifiedPlayer: p?.approvalStatus === 'APPROVED' && Boolean(p?.uniquePlayerId),
            joinedAt: m.joinedAt || m.createdAt,
            sports: p?._id ? sportsByProfile.get(p._id.toString()) || [] : [],
          };
        });

      const incomingRequests = (requestsRaw as any[])
        .filter((r) => r.status === 'PENDING' && r.direction === 'PLAYER_TO_ACADEMY')
        .map((r) => serializeConnectionRequest(r, academyMap, playerMap, userMap));

      const outgoingInvitations = (requestsRaw as any[])
        .filter((r) => r.status === 'PENDING' && r.direction === 'ACADEMY_TO_PLAYER')
        .map((r) => serializeConnectionRequest(r, academyMap, playerMap, userMap));

      const history = [
        ...(membershipsRaw as any[])
          .filter((m) => m.status === 'REMOVED' || m.status === 'LEFT')
          .map((m) => {
            const uid = String(m.userId);
            const p = playerMap.get(uid);
            const u = userMap.get(uid);
            return {
              id: m._id.toString(),
              kind: 'MEMBERSHIP' as const,
              userId: uid,
              playerName: p?.fullName || u?.name || 'Member',
              uniquePlayerId: p?.uniquePlayerId || '',
              status: m.status,
              roleInAcademy: m.roleInAcademy || 'PLAYER',
              reason: m.status === 'REMOVED' ? m.removedReason || '' : m.leftReason || '',
              timestamp: m.status === 'REMOVED' ? m.removedAt || m.updatedAt : m.leftAt || m.updatedAt,
            };
          }),
        ...(requestsRaw as any[])
          .filter((r) => r.status === 'REJECTED' || r.status === 'CANCELLED')
          .map((r) => {
            const uid = String(r.userId);
            const p = playerMap.get(uid);
            const u = userMap.get(uid);
            return {
              id: r._id.toString(),
              kind: 'REQUEST' as const,
              userId: uid,
              playerName: p?.fullName || u?.name || 'Player',
              uniquePlayerId: r.uniquePlayerId || p?.uniquePlayerId || '',
              direction: r.direction,
              status: r.status,
              roleInAcademy: r.requestedRole || 'PLAYER',
              reason: r.rejectionReason || '',
              timestamp: r.reviewedAt || r.updatedAt,
            };
          }),
      ].sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());

      res.json({
        myRole: myRole || (isAdmin ? 'OWNER' : null),
        affiliationMode,
        members: activeMembers,
        incomingRequests,
        outgoingInvitations,
        history,
      });
    } catch (err) {
      console.error('[AcademyConnections] Error:', err);
      res.status(500).json({ message: 'Failed to load academy connections.' });
    }
  }
);

router.post(
  '/academies/:id/connection-requests',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }

      const academy: any = await Academy.findById(id).lean();
      if (!academy || academy.approvalStatus !== 'APPROVED') {
        res.status(404).json({ message: 'Approved academy not found.' });
        return;
      }

      const uid = req.user!._id;
      const uidStr = uid.toString();

      const profile = await findCompletedPlayerProfile(uid);
      if (!profile) {
        res.status(412).json({
          code: 'PLAYER_ID_REQUIRED',
          message: 'Complete your Player ID registration before requesting to join an academy.',
        });
        return;
      }

      const existingMember = await AcademyMembership.findOne({
        academyId: academy._id,
        userId: uid,
        status: 'ACTIVE',
      }).lean();
      if (existingMember) {
        res.status(409).json({ message: 'You are already connected to this academy.' });
        return;
      }

      const existingPending = await AcademyConnectionRequest.findOne({
        academyId: academy._id,
        userId: uid,
        status: 'PENDING',
      }).lean();
      if (existingPending) {
        res.status(409).json({
          message:
            existingPending.direction === 'ACADEMY_TO_PLAYER'
              ? 'This academy has already sent you an invitation. Please respond from My Player ID.'
              : 'You already have a pending connection request for this academy.',
        });
        return;
      }

      const affiliationMode = await getAcademyAffiliationMode();
      if (affiliationMode === 'SINGLE') {
        const conflict = await getOtherActiveAffiliation(uid, academy._id.toString());
        if (conflict) {
          res.status(409).json({
            message:
              'Single-academy affiliation policy is active. Please leave your current academy before requesting to join another.',
            code: 'SINGLE_ACADEMY_CONFLICT',
          });
          return;
        }
      }

      const message = sanitizeText(req.body?.message, 500);
      const created = await AcademyConnectionRequest.create({
        academyId: academy._id,
        userId: uid,
        playerProfileId: profile._id,
        uniquePlayerId: profile.uniquePlayerId || '',
        direction: 'PLAYER_TO_ACADEMY',
        requestedRole: 'PLAYER',
        message,
        status: 'PENDING',
        initiatedByUserId: uid,
      });

      const staffIds = await getAcademyOwnerAndManagerIds(academy);
      await Promise.all(
        staffIds
          .filter((sid) => sid !== uidStr)
          .map((sid) =>
            notifyUser({
              userId: sid,
              type: 'ACADEMY_CONNECTION_REQUEST',
              title: `New Player Connection Request · ${academy.name}`,
              message: `${profile.fullName}${profile.uniquePlayerId ? ` (${profile.uniquePlayerId})` : ''} requested to join ${academy.name}.`,
              entityType: 'Academy',
              entityId: academy._id.toString(),
              link: `/my-academy?tab=connections&academyId=${academy._id.toString()}`,
              dedupeKey: `acad-req-${created._id.toString()}-${sid}`,
              metadata: {
                direction: 'PLAYER_TO_ACADEMY',
                academyId: academy._id.toString(),
                requestId: created._id.toString(),
              },
            })
          )
      );

      res.status(201).json({
        request: {
          ...created.toObject(),
          id: created._id.toString(),
          academyId: academy._id.toString(),
          userId: uidStr,
        },
      });
    } catch (err) {
      console.error('[RequestAcademyConnection] Error:', err);
      res.status(500).json({ message: 'Failed to submit academy connection request.' });
    }
  }
);

router.post(
  '/academies/:id/invitations',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }

      const academy: any = await Academy.findById(id).lean();
      if (!academy) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }
      if (academy.approvalStatus === 'SUSPENDED' || academy.approvalStatus === 'REJECTED') {
        res.status(400).json({ message: 'Cannot send invitations from a rejected or suspended academy.' });
        return;
      }

      const actorUid = req.user!._id.toString();
      const actorRole = await resolveAcademyActorRole(academy, actorUid);
      if (actorRole !== 'OWNER' && actorRole !== 'MANAGER' && actorRole !== 'COACH') {
        res.status(403).json({
          message: 'Forbidden: Only Academy Owners, Managers, or Coaches can invite players.',
        });
        return;
      }

      const rawRole = String(req.body?.requestedRole || 'PLAYER').trim().toUpperCase();
      const requestedRole: 'PLAYER' | 'COACH' | 'MANAGER' = ['PLAYER', 'COACH', 'MANAGER'].includes(rawRole)
        ? (rawRole as 'PLAYER' | 'COACH' | 'MANAGER')
        : 'PLAYER';

      if (actorRole === 'COACH' && requestedRole !== 'PLAYER') {
        res.status(403).json({ message: 'Coaches can only invite players.' });
        return;
      }
      if (actorRole === 'MANAGER' && requestedRole === 'MANAGER') {
        res.status(403).json({ message: 'Only the Academy Owner can invite Managers.' });
        return;
      }

      const uniquePlayerId = sanitizeText(req.body?.uniquePlayerId, 40).toUpperCase();
      const playerProfileId = String(req.body?.playerProfileId || '').trim();
      const targetUserIdInput = String(req.body?.userId || '').trim();

      let targetProfile: any = null;
      if (uniquePlayerId) {
        targetProfile = await PlayerProfile.findOne({ uniquePlayerId }).lean();
      } else if (playerProfileId && mongoose.Types.ObjectId.isValid(playerProfileId)) {
        targetProfile = await PlayerProfile.findById(playerProfileId).lean();
      } else if (targetUserIdInput && mongoose.Types.ObjectId.isValid(targetUserIdInput)) {
        targetProfile = await PlayerProfile.findOne({
          userId: new mongoose.Types.ObjectId(targetUserIdInput),
        }).lean();
      }

      const resolvedUserId =
        targetProfile?.userId?.toString() ||
        (mongoose.Types.ObjectId.isValid(targetUserIdInput) ? targetUserIdInput : '');
      if (!resolvedUserId) {
        res.status(404).json({ message: 'Player profile or user not found.' });
        return;
      }
      if (targetProfile && targetProfile.approvalStatus !== 'APPROVED') {
        res.status(400).json({ message: 'Only approved Player ID profiles can be invited.' });
        return;
      }
      if (resolvedUserId === academy.ownerUserId?.toString()) {
        res.status(400).json({ message: 'The academy owner is already part of this academy.' });
        return;
      }

      const targetUidObj = new mongoose.Types.ObjectId(resolvedUserId);
      const existingMember = await AcademyMembership.findOne({
        academyId: academy._id,
        userId: targetUidObj,
        status: 'ACTIVE',
      }).lean();
      if (existingMember) {
        res.status(409).json({ message: 'This player is already connected to your academy.' });
        return;
      }

      const existingPending = await AcademyConnectionRequest.findOne({
        academyId: academy._id,
        userId: targetUidObj,
        status: 'PENDING',
      }).lean();
      if (existingPending) {
        res.status(409).json({
          message:
            existingPending.direction === 'PLAYER_TO_ACADEMY'
              ? 'This player already requested to join. Approve their incoming request instead.'
              : 'An active invitation has already been sent to this player.',
        });
        return;
      }

      const affiliationMode = await getAcademyAffiliationMode();
      if (affiliationMode === 'SINGLE') {
        const conflict = await getOtherActiveAffiliation(targetUidObj, academy._id.toString());
        if (conflict) {
          res.status(409).json({
            message:
              'Single-academy affiliation policy is active. This player is already connected to another academy.',
            code: 'SINGLE_ACADEMY_CONFLICT',
          });
          return;
        }
      }

      const message = sanitizeText(req.body?.message, 500);
      const created = await AcademyConnectionRequest.create({
        academyId: academy._id,
        userId: targetUidObj,
        playerProfileId: targetProfile?._id || null,
        uniquePlayerId: targetProfile?.uniquePlayerId || uniquePlayerId || '',
        direction: 'ACADEMY_TO_PLAYER',
        requestedRole,
        message,
        status: 'PENDING',
        initiatedByUserId: req.user!._id,
      });

      await notifyUser({
        userId: targetUidObj,
        type: 'ACADEMY_CONNECTION_REQUEST',
        title: `Academy Invitation · ${academy.name}`,
        message: `${academy.name} invited you to connect as ${requestedRole}. Accept or decline from My Player ID.`,
        entityType: 'Academy',
        entityId: academy._id.toString(),
        link: '/my-player-id?tab=academies',
        dedupeKey: `acad-inv-${created._id.toString()}`,
        metadata: {
          direction: 'ACADEMY_TO_PLAYER',
          academyId: academy._id.toString(),
          requestId: created._id.toString(),
        },
      });

      res.status(201).json({
        request: {
          ...created.toObject(),
          id: created._id.toString(),
          academyId: academy._id.toString(),
          userId: resolvedUserId,
        },
      });
    } catch (err) {
      console.error('[InvitePlayerToAcademy] Error:', err);
      res.status(500).json({ message: 'Failed to send academy invitation.' });
    }
  }
);

router.patch(
  '/academies/:id/members/:userId/role',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, userId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(userId)) {
        res.status(400).json({ message: 'Invalid academy or user ID.' });
        return;
      }

      const academy: any = await Academy.findById(id).lean();
      if (!academy) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }

      const actorUid = req.user!._id.toString();
      const actorRole = await resolveAcademyActorRole(academy, actorUid);
      if (actorRole !== 'OWNER') {
        res.status(403).json({
          message: 'Forbidden: Only the Academy Owner can assign or change member roles.',
        });
        return;
      }

      if (academy.ownerUserId?.toString() === userId) {
        res.status(400).json({ message: 'Academy owner role cannot be reassigned here.' });
        return;
      }

      const nextRole = String(req.body?.roleInAcademy || '').trim().toUpperCase();
      if (!['PLAYER', 'COACH', 'MANAGER'].includes(nextRole)) {
        res.status(400).json({ message: 'Role must be PLAYER, COACH, or MANAGER.' });
        return;
      }

      const membership = await AcademyMembership.findOne({
        academyId: academy._id,
        userId: new mongoose.Types.ObjectId(userId),
        status: 'ACTIVE',
      });
      if (!membership) {
        res.status(404).json({ message: 'Active academy member not found.' });
        return;
      }

      membership.roleInAcademy = nextRole as AcademyRole;
      await membership.save();

      res.json({
        membership: {
          ...membership.toObject(),
          id: membership._id.toString(),
          academyId: academy._id.toString(),
          userId,
        },
      });
    } catch (err) {
      console.error('[UpdateAcademyMemberRole] Error:', err);
      res.status(500).json({ message: 'Failed to update member role.' });
    }
  }
);

router.post(
  '/academies/:id/members/:userId/remove',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, userId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(userId)) {
        res.status(400).json({ message: 'Invalid academy or user ID.' });
        return;
      }

      const reason = sanitizeText(req.body?.reason, 400);
      if (!reason || reason.length < 3) {
        res.status(400).json({ message: 'A removal reason (minimum 3 characters) is required.' });
        return;
      }

      const academy: any = await Academy.findById(id).lean();
      if (!academy) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }

      if (academy.ownerUserId?.toString() === userId) {
        res.status(400).json({ message: 'The Academy Owner cannot be removed from their own academy.' });
        return;
      }

      const actorUid = req.user!._id.toString();
      const actorRole = await resolveAcademyActorRole(academy, actorUid);
      if (actorRole !== 'OWNER' && actorRole !== 'MANAGER') {
        res.status(403).json({
          message: 'Forbidden: Only Academy Owners or Managers can remove members.',
        });
        return;
      }

      const targetUidObj = new mongoose.Types.ObjectId(userId);
      let membership = await AcademyMembership.findOne({
        academyId: academy._id,
        userId: targetUidObj,
        status: 'ACTIVE',
      });

      if (!membership) {
        // Check legacy PlayerProfile linkedAcademyIds
        const legacyProfile: any = await PlayerProfile.findOne({ userId: targetUidObj }).lean();
        const isLegacyLinked =
          Array.isArray(legacyProfile?.linkedAcademyIds) &&
          legacyProfile.linkedAcademyIds.map((x: any) => String(x)).includes(academy._id.toString());
        if (!isLegacyLinked) {
          res.status(404).json({ message: 'Active academy member not found.' });
          return;
        }
        membership = await AcademyMembership.create({
          academyId: academy._id,
          userId: targetUidObj,
          playerProfileId: legacyProfile._id,
          roleInAcademy: 'PLAYER',
          joinedAt: legacyProfile.approvedAt || legacyProfile.createdAt || new Date(),
          status: 'ACTIVE',
        });
      }

      if (actorRole === 'MANAGER' && membership.roleInAcademy !== 'PLAYER') {
        res.status(403).json({
          message: 'Forbidden: Managers can only remove players. Only the Academy Owner can remove coaches or managers.',
        });
        return;
      }

      const now = new Date();
      membership.status = 'REMOVED';
      membership.removedReason = reason;
      membership.removedByUserId = req.user!._id as mongoose.Types.ObjectId;
      membership.removedAt = now;
      await membership.save();

      await syncPlayerProfileLinkedAcademies(targetUidObj);

      await notifyUser({
        userId: targetUidObj,
        type: 'ACADEMY_MEMBER_REMOVED',
        title: `Removed from ${academy.name}`,
        message: `You were removed from ${academy.name}. Reason: ${reason}`,
        entityType: 'Academy',
        entityId: academy._id.toString(),
        link: '/my-player-id?tab=academies',
        dedupeKey: `acad-rem-${academy._id.toString()}-${userId}-${Date.now()}`,
        metadata: { academyId: academy._id.toString(), reason },
      });

      if (academy.ownerUserId?.toString() && academy.ownerUserId.toString() !== actorUid) {
        await notifyUser({
          userId: academy.ownerUserId,
          type: 'ACADEMY_MEMBER_REMOVED',
          title: `Member Removed · ${academy.name}`,
          message: `${req.user!.name} removed a member from ${academy.name}. Reason: ${reason}`,
          entityType: 'Academy',
          entityId: academy._id.toString(),
          link: `/my-academy?tab=connections&academyId=${academy._id.toString()}`,
          dedupeKey: `acad-rem-owner-${academy._id.toString()}-${userId}-${Date.now()}`,
        });
      }

      res.json({
        ok: true,
        membership: {
          ...membership.toObject(),
          id: membership._id.toString(),
          academyId: academy._id.toString(),
          userId,
        },
      });
    } catch (err) {
      console.error('[RemoveAcademyMember] Error:', err);
      res.status(500).json({ message: 'Failed to remove academy member.' });
    }
  }
);

router.post(
  '/academies/:id/leave',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }

      const reason = sanitizeText(req.body?.reason, 400);
      if (!reason || reason.length < 3) {
        res.status(400).json({ message: 'Please provide a reason for leaving (minimum 3 characters).' });
        return;
      }

      const academy: any = await Academy.findById(id).lean();
      if (!academy) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }

      const uid = req.user!._id;
      const uidStr = uid.toString();
      if (academy.ownerUserId?.toString() === uidStr) {
        res.status(400).json({ message: 'Academy owners cannot leave their own academy.' });
        return;
      }

      let membership = await AcademyMembership.findOne({
        academyId: academy._id,
        userId: uid,
        status: 'ACTIVE',
      });

      if (!membership) {
        const legacyProfile: any = await PlayerProfile.findOne({ userId: uid }).lean();
        const isLegacyLinked =
          Array.isArray(legacyProfile?.linkedAcademyIds) &&
          legacyProfile.linkedAcademyIds.map((x: any) => String(x)).includes(academy._id.toString());
        if (!isLegacyLinked) {
          res.status(404).json({ message: 'Active academy membership not found.' });
          return;
        }
        membership = await AcademyMembership.create({
          academyId: academy._id,
          userId: uid,
          playerProfileId: legacyProfile._id,
          roleInAcademy: 'PLAYER',
          joinedAt: legacyProfile.approvedAt || legacyProfile.createdAt || new Date(),
          status: 'ACTIVE',
        });
      }

      const now = new Date();
      membership.status = 'LEFT';
      membership.leftReason = reason;
      membership.leftAt = now;
      await membership.save();

      await syncPlayerProfileLinkedAcademies(uid);

      const staffIds = await getAcademyOwnerAndManagerIds(academy);
      await Promise.all(
        staffIds
          .filter((sid) => sid !== uidStr)
          .map((sid) =>
            notifyUser({
              userId: sid,
              type: 'ACADEMY_MEMBER_LEFT',
              title: `Member Left · ${academy.name}`,
              message: `${req.user!.name} left ${academy.name}. Reason: ${reason}`,
              entityType: 'Academy',
              entityId: academy._id.toString(),
              link: `/my-academy?tab=connections&academyId=${academy._id.toString()}`,
              dedupeKey: `acad-left-${academy._id.toString()}-${uidStr}-${Date.now()}-${sid}`,
              metadata: { academyId: academy._id.toString(), reason, userId: uidStr },
            })
          )
      );

      res.json({
        ok: true,
        membership: {
          ...membership.toObject(),
          id: membership._id.toString(),
          academyId: academy._id.toString(),
          userId: uidStr,
        },
      });
    } catch (err) {
      console.error('[LeaveAcademy] Error:', err);
      res.status(500).json({ message: 'Failed to leave academy.' });
    }
  }
);

router.get(
  '/academies/:id',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }

      const academy: any = await Academy.findById(id).lean();
      if (!academy) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }

      const isOwner =
        req.user && academy.ownerUserId?.toString() === req.user._id.toString();
      const isAdmin =
        req.user && req.authPortal === 'admin' && (await canVerifyAcademies(req.user));

      if (academy.approvalStatus !== 'APPROVED' && !isOwner && !isAdmin) {
        res.status(404).json({ message: 'Academy listing not found.' });
        return;
      }

      if (academy.approvalStatus === 'APPROVED' && !isOwner && !isAdmin) {
        await Academy.updateOne({ _id: academy._id }, { $inc: { viewsCount: 1 } }).catch(() => {});
        academy.viewsCount = Number(academy.viewsCount || 0) + 1;
      }

      const [sports, coaches] = await Promise.all([
        AcademySportProgram.find({ academyId: academy._id }).lean(),
        AcademyCoach.find({ academyId: academy._id }).lean(),
      ]);

      res.json({
        academy: {
          ...sanitizePublicAcademy(academy, sports, coaches),
          canEditCover: Boolean(isOwner || isAdmin),
        },
      });
    } catch (err) {
      console.error('[AcademyDetail] Error:', err);
      res.status(500).json({ message: 'Failed to load academy details.' });
    }
  }
);

router.post(
  '/academies/:id/bookmark',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }
      const existing = await AcademyBookmark.findOne({
        userId: req.user!._id,
        academyId: new mongoose.Types.ObjectId(id),
      });
      if (existing) {
        await AcademyBookmark.deleteOne({ _id: existing._id });
        res.json({ bookmarked: false });
        return;
      }
      await AcademyBookmark.create({
        userId: req.user!._id,
        academyId: new mongoose.Types.ObjectId(id),
      });
      res.json({ bookmarked: true });
    } catch {
      res.status(500).json({ message: 'Failed to toggle academy bookmark.' });
    }
  }
);

router.post(
  '/academies/:id/report',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }
      const reason = sanitizeText(req.body?.reason, 160);
      const details = sanitizeText(req.body?.details, 800);
      if (!reason) {
        res.status(400).json({ message: 'Please provide a reason for reporting.' });
        return;
      }
      await AcademyReport.create({
        academyId: new mongoose.Types.ObjectId(id),
        reporterUserId: req.user!._id,
        reason,
        details,
        status: 'OPEN',
      });
      res.status(201).json({ ok: true, message: 'Report submitted to administrators.' });
    } catch {
      res.status(500).json({ message: 'Failed to submit report.' });
    }
  }
);

// ==================== ACADEMY ADMISSION ENQUIRY REAL-TIME CHAT ====================

function serializeEnquiryThread(t: any) {
  const plain = typeof t?.toObject === 'function' ? t.toObject() : t || {};
  const id = String(plain._id || plain.id || '');
  return {
    ...plain,
    _id: id,
    id,
    academyId: String(plain.academyId || ''),
    academyOwnerUserId: String(plain.academyOwnerUserId || ''),
    enquirerUserId: String(plain.enquirerUserId || ''),
    lastMessageAt: plain.lastMessageAt ? new Date(plain.lastMessageAt).toISOString() : new Date().toISOString(),
  };
}

function serializeEnquiryMessage(m: any) {
  const plain = typeof m?.toObject === 'function' ? m.toObject() : m || {};
  const id = String(plain._id || plain.id || '');
  return {
    ...plain,
    _id: id,
    id,
    threadId: String(plain.threadId || ''),
    academyId: String(plain.academyId || ''),
    senderUserId: String(plain.senderUserId || ''),
    createdAt: plain.createdAt ? new Date(plain.createdAt).toISOString() : new Date().toISOString(),
  };
}

router.post(
  '/academies/:id/enquiries',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }
      const academy: any = await Academy.findById(id).lean();
      if (!academy || academy.approvalStatus !== 'APPROVED') {
        res.status(404).json({ message: 'Approved academy not found.' });
        return;
      }

      if (academy.ownerUserId.toString() === req.user!._id.toString()) {
        res.status(400).json({ message: 'You cannot send an admission enquiry to your own academy.' });
        return;
      }

      const initialMessage = sanitizeText(req.body?.message, 1500);
      const enquiryKind = req.body?.enquiryKind === 'TRIAL_BOOKING' ? 'TRIAL_BOOKING' : 'GENERAL';
      const rawTrial = req.body?.trialBooking && typeof req.body.trialBooking === 'object' ? req.body.trialBooking : null;

      let trialBooking: Record<string, any> | null = null;
      if (enquiryKind === 'TRIAL_BOOKING' && rawTrial) {
        const myProfile: any = await PlayerProfile.findOne({
          userId: req.user!._id,
          approvalStatus: 'APPROVED',
        })
          .select('uniquePlayerId')
          .lean()
          .catch(() => null);
        trialBooking = {
          sportProgramId: rawTrial.sportProgramId ? sanitizeText(rawTrial.sportProgramId, 48) : '',
          sportName: sanitizeText(rawTrial.sportName || req.body?.sportInterest, 80),
          preferredDate: sanitizeText(rawTrial.preferredDate, 40),
          preferredSlot: sanitizeText(rawTrial.preferredSlot, 80),
          experienceLevel: sanitizeText(rawTrial.experienceLevel, 40),
          playerUniqueId: myProfile?.uniquePlayerId || '',
          status: 'REQUESTED',
          updatedAt: new Date(),
        };
      }

      if (!initialMessage && !trialBooking) {
        res.status(400).json({ message: 'Please write an enquiry message.' });
        return;
      }

      const finalMessage =
        initialMessage ||
        `Trial Request (${trialBooking?.sportName || 'Academy'}): ${trialBooking?.preferredDate || 'Flexible Date'} · ${trialBooking?.preferredSlot || 'Any Batch'}`;

      const sportInterest = sanitizeText(req.body?.sportInterest || trialBooking?.sportName, 80);
      const ageGroup = sanitizeText(req.body?.ageGroup, 60);
      const enquirerMobile = sanitizeText(req.body?.mobile || req.user!.phone, 24);

      let thread = await AcademyEnquiryThread.findOne({
        academyId: academy._id,
        enquirerUserId: req.user!._id,
      });

      if (!thread) {
        thread = await AcademyEnquiryThread.create({
          academyId: academy._id,
          academyName: academy.name,
          academyOwnerUserId: academy.ownerUserId,
          enquirerUserId: req.user!._id,
          enquirerName: req.user!.name,
          enquirerMobile,
          sportInterest,
          ageGroup,
          enquiryKind,
          trialBooking,
          lastMessagePreview: finalMessage.slice(0, 200),
          lastMessageAt: new Date(),
          unreadForOwner: 1,
          unreadForEnquirer: 0,
          status: 'OPEN',
        });
      } else {
        if (sportInterest) thread.sportInterest = sportInterest;
        if (ageGroup) thread.ageGroup = ageGroup;
        if (enquirerMobile) thread.enquirerMobile = enquirerMobile;
        if (enquiryKind === 'TRIAL_BOOKING' && trialBooking) {
          thread.enquiryKind = 'TRIAL_BOOKING';
          thread.trialBooking = trialBooking as any;
        }
        thread.lastMessagePreview = finalMessage.slice(0, 200);
        thread.lastMessageAt = new Date();
        thread.unreadForOwner = Number(thread.unreadForOwner || 0) + 1;
        await thread.save();
      }

      const msg = await AcademyEnquiryMessage.create({
        threadId: thread._id,
        academyId: academy._id,
        senderUserId: req.user!._id,
        senderName: req.user!.name,
        senderRole: 'ENQUIRER',
        message: finalMessage,
        isRead: false,
      });

      const threadPayload = serializeEnquiryThread(thread);
      const msgPayload = serializeEnquiryMessage(msg);
      const ownerId = threadPayload.academyOwnerUserId;
      const enquirerId = threadPayload.enquirerUserId;

      emitEnquiryRealtimeEvent(
        { userIds: [ownerId, enquirerId], threadId: threadPayload.id },
        'enquiry:message',
        {
          threadId: threadPayload.id,
          academyId: threadPayload.academyId,
          thread: threadPayload,
          message: msgPayload,
        }
      );

      await notifyUser({
        userId: ownerId,
        type: 'ACADEMY_ENQUIRY_NEW',
        title:
          enquiryKind === 'TRIAL_BOOKING'
            ? `New Trial Booking · ${academy.name}`
            : `New Admission Enquiry · ${academy.name}`,
        message: `${req.user!.name}: "${finalMessage.slice(0, 120)}"`,
        entityType: 'AcademyEnquiryThread',
        entityId: threadPayload.id,
        link: `/my-academy?tab=enquiries&thread=${threadPayload.id}`,
        dedupeKey: `acad-enq-${msgPayload.id}`,
      });

      res.status(201).json({
        thread: threadPayload,
        message: msgPayload,
      });
    } catch (err) {
      console.error('[AcademyEnquiryStart] Error:', err);
      res.status(500).json({ message: 'Failed to send admission enquiry.' });
    }
  }
);

router.patch(
  '/enquiries/:threadId/trial-status',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { threadId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(threadId)) {
        res.status(400).json({ message: 'Invalid thread ID.' });
        return;
      }
      const thread = await AcademyEnquiryThread.findById(threadId);
      if (!thread) {
        res.status(404).json({ message: 'Enquiry thread not found.' });
        return;
      }
      if (thread.academyOwnerUserId.toString() !== req.user!._id.toString()) {
        res.status(403).json({ message: 'Only the academy owner can confirm or reschedule trials.' });
        return;
      }

      const rawStatus = String(req.body?.status || '').trim().toUpperCase();
      if (!['CONFIRMED', 'RESCHEDULED'].includes(rawStatus)) {
        res.status(400).json({ message: 'Invalid trial status.' });
        return;
      }
      const note = sanitizeText(req.body?.note, 300);
      const currentMeta = (thread.trialBooking || {}) as Record<string, any>;
      thread.enquiryKind = 'TRIAL_BOOKING';
      thread.trialBooking = {
        ...currentMeta,
        sportName: currentMeta.sportName || thread.sportInterest || 'Trial Session',
        preferredDate: sanitizeText(req.body?.preferredDate, 40) || currentMeta.preferredDate || '',
        preferredSlot: sanitizeText(req.body?.preferredSlot, 80) || currentMeta.preferredSlot || '',
        experienceLevel: currentMeta.experienceLevel || '',
        playerUniqueId: currentMeta.playerUniqueId || '',
        status: rawStatus as 'CONFIRMED' | 'RESCHEDULED',
        updatedAt: new Date(),
      };

      const statusText =
        rawStatus === 'CONFIRMED'
          ? `Trial confirmed for ${thread.trialBooking.preferredDate || 'selected date'} (${thread.trialBooking.preferredSlot || 'scheduled slot'}).${note ? ` Note: ${note}` : ''}`
          : `New trial slot suggested: ${thread.trialBooking.preferredDate || 'TBD'} (${thread.trialBooking.preferredSlot || 'TBD'}).${note ? ` Note: ${note}` : ''}`;

      const msg = await AcademyEnquiryMessage.create({
        threadId: thread._id,
        academyId: thread.academyId,
        senderUserId: req.user!._id,
        senderName: req.user!.name,
        senderRole: 'ACADEMY_OWNER',
        message: statusText,
        isRead: false,
      });

      thread.lastMessagePreview = statusText.slice(0, 200);
      thread.lastMessageAt = new Date();
      thread.unreadForEnquirer = Number(thread.unreadForEnquirer || 0) + 1;
      await thread.save();

      const threadPayload = serializeEnquiryThread(thread);
      const msgPayload = serializeEnquiryMessage(msg);
      emitEnquiryRealtimeEvent(
        {
          userIds: [threadPayload.enquirerUserId, threadPayload.academyOwnerUserId],
          threadId: threadPayload.id,
        },
        'enquiry:message',
        {
          threadId: threadPayload.id,
          academyId: threadPayload.academyId,
          thread: threadPayload,
          message: msgPayload,
        }
      );

      await notifyUser({
        userId: threadPayload.enquirerUserId,
        type: 'ACADEMY_ENQUIRY_NEW',
        title: `Trial ${rawStatus === 'CONFIRMED' ? 'Confirmed' : 'Updated'} · ${thread.academyName}`,
        message: statusText.slice(0, 120),
        entityType: 'AcademyEnquiryThread',
        entityId: threadPayload.id,
        link: `/academies/${threadPayload.academyId}?enquiry=${threadPayload.id}`,
        dedupeKey: `acad-trial-${msgPayload.id}`,
      });

      res.json({ thread: threadPayload, message: msgPayload });
    } catch (err) {
      console.error('[AcademyTrialStatus] Error:', err);
      res.status(500).json({ message: 'Failed to update trial booking status.' });
    }
  }
);

router.get(
  '/enquiries/me',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const uid = req.user!._id;
      const [sent, received] = await Promise.all([
        AcademyEnquiryThread.find({ enquirerUserId: uid }).sort({ lastMessageAt: -1 }).lean(),
        AcademyEnquiryThread.find({ academyOwnerUserId: uid }).sort({ lastMessageAt: -1 }).lean(),
      ]);

      const totalUnread =
        sent.reduce((sum, t: any) => sum + Number(t.unreadForEnquirer || 0), 0) +
        received.reduce((sum, t: any) => sum + Number(t.unreadForOwner || 0), 0);

      res.json({
        sentThreads: sent.map((t: any) => serializeEnquiryThread(t)),
        receivedThreads: received.map((t: any) => serializeEnquiryThread(t)),
        totalUnread,
      });
    } catch (err) {
      console.error('[EnquiriesMe] Error:', err);
      res.status(500).json({ message: 'Failed to load enquiries.' });
    }
  }
);

router.get(
  '/enquiries/:threadId/messages',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { threadId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(threadId)) {
        res.status(400).json({ message: 'Invalid enquiry thread ID.' });
        return;
      }
      const thread: any = await AcademyEnquiryThread.findById(threadId).lean();
      if (!thread) {
        res.status(404).json({ message: 'Enquiry thread not found.' });
        return;
      }

      const uid = req.user!._id.toString();
      const isParticipant =
        thread.enquirerUserId?.toString() === uid || thread.academyOwnerUserId?.toString() === uid;
      if (!isParticipant) {
        res.status(403).json({ message: 'Forbidden: Only enquiry participants can view messages.' });
        return;
      }

      const messages = await AcademyEnquiryMessage.find({ threadId: thread._id })
        .sort({ createdAt: 1 })
        .lean();

      res.json({
        thread: serializeEnquiryThread(thread),
        messages: messages.map((m: any) => serializeEnquiryMessage(m)),
      });
    } catch {
      res.status(500).json({ message: 'Failed to load enquiry conversation.' });
    }
  }
);

router.post(
  '/enquiries/:threadId/messages',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { threadId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(threadId)) {
        res.status(400).json({ message: 'Invalid enquiry thread ID.' });
        return;
      }
      const thread = await AcademyEnquiryThread.findById(threadId);
      if (!thread) {
        res.status(404).json({ message: 'Enquiry thread not found.' });
        return;
      }

      const uid = req.user!._id.toString();
      const isOwner = thread.academyOwnerUserId.toString() === uid;
      const isEnquirer = thread.enquirerUserId.toString() === uid;
      if (!isOwner && !isEnquirer) {
        res.status(403).json({ message: 'Forbidden: Not a participant of this enquiry thread.' });
        return;
      }

      const text = sanitizeText(req.body?.message, 1500);
      if (!text) {
        res.status(400).json({ message: 'Message cannot be empty.' });
        return;
      }

      const senderRole = isOwner ? 'ACADEMY_OWNER' : 'ENQUIRER';
      const msg = await AcademyEnquiryMessage.create({
        threadId: thread._id,
        academyId: thread.academyId,
        senderUserId: req.user!._id,
        senderName: req.user!.name,
        senderRole,
        message: text,
        isRead: false,
      });

      thread.lastMessagePreview = text.slice(0, 200);
      thread.lastMessageAt = new Date();
      if (isOwner) {
        thread.unreadForEnquirer = Number(thread.unreadForEnquirer || 0) + 1;
      } else {
        thread.unreadForOwner = Number(thread.unreadForOwner || 0) + 1;
      }
      await thread.save();

      const threadPayload = serializeEnquiryThread(thread);
      const msgPayload = serializeEnquiryMessage(msg);
      const recipientId = isOwner
        ? threadPayload.enquirerUserId
        : threadPayload.academyOwnerUserId;

      emitEnquiryRealtimeEvent(
        { userIds: [recipientId, uid], threadId: threadPayload.id },
        'enquiry:message',
        {
          threadId: threadPayload.id,
          academyId: threadPayload.academyId,
          thread: threadPayload,
          message: msgPayload,
        }
      );

      await notifyUser({
        userId: recipientId,
        type: 'ACADEMY_ENQUIRY_NEW',
        title: `New Message · ${thread.academyName}`,
        message: `${req.user!.name}: "${text.slice(0, 120)}"`,
        entityType: 'AcademyEnquiryThread',
        entityId: threadPayload.id,
        link: isOwner
          ? `/academies/${threadPayload.academyId}?enquiry=${threadPayload.id}`
          : `/my-academy?tab=enquiries&thread=${threadPayload.id}`,
        dedupeKey: `acad-msg-${msgPayload.id}`,
      });

      res.status(201).json({
        message: msgPayload,
        thread: threadPayload,
      });
    } catch (err) {
      console.error('[EnquiryMessageSend] Error:', err);
      res.status(500).json({ message: 'Failed to send message.' });
    }
  }
);

router.post(
  '/enquiries/:threadId/read',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { threadId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(threadId)) {
        res.status(400).json({ message: 'Invalid thread ID.' });
        return;
      }
      const thread = await AcademyEnquiryThread.findById(threadId);
      if (!thread) {
        res.status(404).json({ message: 'Enquiry thread not found.' });
        return;
      }

      const uid = req.user!._id.toString();
      const isOwner = thread.academyOwnerUserId.toString() === uid;
      const isEnquirer = thread.enquirerUserId.toString() === uid;
      if (!isOwner && !isEnquirer) {
        res.status(403).json({ message: 'Forbidden.' });
        return;
      }

      if (isOwner) thread.unreadForOwner = 0;
      if (isEnquirer) thread.unreadForEnquirer = 0;
      await thread.save();

      await AcademyEnquiryMessage.updateMany(
        {
          threadId: thread._id,
          senderRole: isOwner ? 'ENQUIRER' : 'ACADEMY_OWNER',
          isRead: false,
        },
        { $set: { isRead: true, readAt: new Date() } }
      );

      const threadPayload = serializeEnquiryThread(thread);
      emitEnquiryRealtimeEvent(
        {
          userIds: [threadPayload.academyOwnerUserId, threadPayload.enquirerUserId],
          threadId: threadPayload.id,
        },
        'enquiry:read',
        {
          threadId: threadPayload.id,
          thread: threadPayload,
          readByUserId: uid,
        }
      );

      res.json({ ok: true, thread: threadPayload });
    } catch {
      res.status(500).json({ message: 'Failed to mark enquiry as read.' });
    }
  }
);

// ==================== ADMIN ACADEMY MANAGEMENT & AUDIT LOGS ====================

router.get(
  '/admin/academies',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!(await canVerifyAcademies(req.user))) {
        res.status(403).json({ message: 'Forbidden: Academy verification permission required.' });
        return;
      }

      const statusFilter = String(req.query.status || 'ALL').toUpperCase();
      const search = String(req.query.search || '').trim().toLowerCase();

      const academies: any[] = await Academy.find({})
        .sort({ submittedAt: -1, createdAt: -1 })
        .lean();

      const ids = academies.map((a) => a._id);
      const sports = ids.length ? await AcademySportProgram.find({ academyId: { $in: ids } }).lean() : [];
      const sportsMap = new Map<string, string[]>();
      for (const s of sports) {
        const k = String(s.academyId);
        const arr = sportsMap.get(k) || [];
        arr.push(s.sportName);
        sportsMap.set(k, arr);
      }

      const counts = {
        all: academies.length,
        pending: 0,
        pendingApproval: 0,
        underReview: 0,
        infoRequired: 0,
        approved: 0,
        rejected: 0,
        suspended: 0,
        pendingUpdates: 0,
      };
      for (const a of academies) {
        if (a.approvalStatus === 'PENDING_APPROVAL' || a.approvalStatus === 'VERIFICATION_PENDING') {
          counts.pendingApproval += 1;
          counts.pending += 1;
        } else if (a.approvalStatus === 'UNDER_REVIEW') {
          counts.underReview += 1;
          counts.pending += 1;
        } else if (a.approvalStatus === 'ADDITIONAL_INFO_REQUIRED') {
          counts.infoRequired += 1;
          counts.pending += 1;
        } else if (a.approvalStatus === 'APPROVED') {
          counts.approved += 1;
        } else if (a.approvalStatus === 'REJECTED') {
          counts.rejected += 1;
        } else if (a.approvalStatus === 'SUSPENDED') {
          counts.suspended += 1;
        }
        if (a.hasPendingReverification) counts.pendingUpdates += 1;
      }

      const filtered = academies.filter((a) => {
        if (
          statusFilter === 'PENDING' &&
          !['PENDING_APPROVAL', 'VERIFICATION_PENDING', 'UNDER_REVIEW', 'ADDITIONAL_INFO_REQUIRED'].includes(
            a.approvalStatus
          )
        ) {
          return false;
        }
        if (
          statusFilter === 'PENDING_APPROVAL' &&
          !['PENDING_APPROVAL', 'VERIFICATION_PENDING'].includes(a.approvalStatus)
        ) {
          return false;
        }
        if (statusFilter === 'UNDER_REVIEW' && a.approvalStatus !== 'UNDER_REVIEW') return false;
        if (
          (statusFilter === 'ADDITIONAL_INFO_REQUIRED' || statusFilter === 'INFO_REQUIRED') &&
          a.approvalStatus !== 'ADDITIONAL_INFO_REQUIRED'
        ) {
          return false;
        }
        if (statusFilter === 'APPROVED' && a.approvalStatus !== 'APPROVED') return false;
        if (statusFilter === 'REJECTED' && a.approvalStatus !== 'REJECTED') return false;
        if (statusFilter === 'SUSPENDED' && a.approvalStatus !== 'SUSPENDED') return false;
        if (statusFilter === 'PENDING_UPDATES' && !a.hasPendingReverification) return false;
        if (search) {
          const hay = [
            a.name,
            a.ownerManagerName,
            a.city,
            a.state,
            a.country,
            a.contactMobile,
            ...(sportsMap.get(a._id.toString()) || []),
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      res.json({
        academies: filtered.map((a) => ({
          id: a._id.toString(),
          name: a.name,
          logoUrl: a.logoUrl || '',
          coverImageUrl: a.coverImageUrl || a.images?.[0]?.url || '',
          ownerManagerName: a.ownerManagerName,
          contactMobile: a.contactMobile,
          contactEmail: a.contactEmail || '',
          city: a.city,
          state: a.state,
          country: a.country,
          approvalStatus: a.approvalStatus,
          admissionOpen: a.admissionOpen !== false,
          hasPendingReverification: Boolean(a.hasPendingReverification),
          lastUpdatedFieldsCount: Array.isArray(a.lastUpdatedFields) ? a.lastUpdatedFields.length : 0,
          lastUpdatedAt: a.lastUpdatedAt || null,
          imagesCount: Array.isArray(a.images) ? a.images.length : 0,
          sports: sportsMap.get(a._id.toString()) || [],
          aadhaarMasked: a.identityVerification?.aadhaarMasked || '',
          verificationMethod: a.identityVerification?.verificationMethod || 'AADHAAR',
          alternativeIdMasked: a.identityVerification?.alternativeIdMasked || '',
          adminRemarks: a.adminRemarks || '',
          rejectionReason: a.rejectionReason || '',
          infoRequestReason: a.infoRequestReason || '',
          suspensionReason: a.suspensionReason || '',
          reviewedByName: a.reviewedByName || '',
          reviewedAt: a.reviewedAt || null,
          viewsCount: Number(a.viewsCount || 0),
          submittedAt: a.submittedAt || a.createdAt,
        })),
        counts,
      });
    } catch (err) {
      console.error('[AdminAcademiesList] Error:', err);
      res.status(500).json({ message: 'Failed to load academies.' });
    }
  }
);

router.get(
  '/admin/academies/:id',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!(await canVerifyAcademies(req.user))) {
        res.status(403).json({ message: 'Forbidden: Academy verification permission required.' });
        return;
      }
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }
      const academy: any = await Academy.findById(id)
        .select('+identityVerification.identityDocFileId')
        .lean();
      if (!academy) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }

      const [sports, coaches, reports, auditLogs] = await Promise.all([
        AcademySportProgram.find({ academyId: academy._id }).lean(),
        AcademyCoach.find({ academyId: academy._id }).lean(),
        AcademyReport.find({ academyId: academy._id }).sort({ createdAt: -1 }).lean(),
        VerificationAuditLog.find({
          entityId: academy._id.toString(),
          entityType: { $in: ['ACADEMY', 'RESTRICTED_DOC'] },
        })
          .sort({ createdAt: -1 })
          .limit(30)
          .lean(),
      ]);

      res.json({
        academy: {
          ...academy,
          id: academy._id.toString(),
          identityVerification: {
            verificationMethod: academy.identityVerification?.verificationMethod || 'AADHAAR',
            aadhaarMasked: academy.identityVerification?.aadhaarMasked || '',
            alternativeIdType: academy.identityVerification?.alternativeIdType || '',
            alternativeIdMasked: academy.identityVerification?.alternativeIdMasked || '',
            hasIdentityDoc: Boolean(academy.identityVerification?.identityDocFileId),
            identityDocName: academy.identityVerification?.identityDocName || '',
            identityDocMimeType: academy.identityVerification?.identityDocMimeType || '',
            consentAccepted: Boolean(academy.identityVerification?.consentAccepted),
            consentAcceptedAt: academy.identityVerification?.consentAcceptedAt || null,
            status: academy.identityVerification?.status || 'PENDING',
            remarks: academy.identityVerification?.remarks || '',
          },
          sports: sports.map((s: any) => ({
            ...s,
            id: s._id.toString(),
            genderBatches: normalizeGenderBatches(s.genderBatches),
          })),
          coaches: coaches.map((c: any) => ({ ...c, id: c._id.toString() })),
          reports: reports.map((r: any) => ({ ...r, id: r._id.toString() })),
        },
        auditLogs: auditLogs.map((l: any) => ({ ...l, id: l._id.toString() })),
      });
    } catch (err) {
      console.error('[AdminAcademyDetail] Error:', err);
      res.status(500).json({ message: 'Failed to load academy verification details.' });
    }
  }
);

router.post(
  '/admin/academies/:id/identity-doc-token',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!(await canVerifyAcademies(req.user))) {
        res.status(403).json({ message: 'Forbidden.' });
        return;
      }
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }
      const academy: any = await Academy.findById(id)
        .select('+identityVerification.identityDocFileId')
        .lean();
      if (!academy || !academy.identityVerification?.identityDocFileId) {
        res.status(404).json({ message: 'Identity document not available.' });
        return;
      }

      const issued = createIdentityDocAccessToken({
        fileId: academy.identityVerification.identityDocFileId.toString(),
        viewerId: req.user!._id.toString(),
        entityType: 'ACADEMY',
        entityId: id,
        ttlSeconds: 180,
      });

      res.json({
        url: `/api/admin/academies/${id}/identity-doc?docToken=${encodeURIComponent(issued.token)}`,
        expiresAt: issued.expiresAt,
      });
    } catch {
      res.status(500).json({ message: 'Failed to issue identity document preview link.' });
    }
  }
);

router.get(
  '/admin/academies/:id/identity-doc',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }
      const academy: any = await Academy.findById(id)
        .select('+identityVerification.identityDocFileId')
        .lean();
      if (!academy || !academy.identityVerification?.identityDocFileId) {
        res.status(404).json({ message: 'Identity document not found.' });
        return;
      }

      const fileId = academy.identityVerification.identityDocFileId.toString();
      let actor: any = null;
      const docToken = String(req.query.docToken || '').trim();
      if (docToken) {
        const verified = verifyIdentityDocAccessToken(docToken);
        if (
          verified &&
          verified.entityType === 'ACADEMY' &&
          verified.entityId === id &&
          verified.fileId === fileId
        ) {
          actor = {
            _id: new mongoose.Types.ObjectId(verified.viewerId),
            name: 'Verified Admin',
            role: 'ADMIN',
          };
        }
      }

      if (!actor) {
        if (!req.user) {
          res.status(401).json({ message: 'Authentication required.' });
          return;
        }
        const isAdmin = req.authPortal === 'admin' && (await canVerifyAcademies(req.user));
        const isOwner = academy.ownerUserId?.toString() === req.user._id.toString();
        if (!isAdmin && !isOwner) {
          res.status(403).json({ message: 'Forbidden: Unauthorized access to owner identity document.' });
          return;
        }
        actor = req.user;
      }

      const file: any = await StoredFile.findById(fileId).select('+dataBase64').lean();
      if (!file || !file.dataBase64) {
        res.status(404).json({ message: 'Stored document data not found.' });
        return;
      }

      await recordVerificationAudit({
        entityType: 'RESTRICTED_DOC',
        entityId: id,
        action: 'VIEW_ACADEMY_IDENTITY_DOC',
        actor,
        remarks: `Restricted owner identity document viewed for academy ${academy.name}`,
      });

      sendStoredBinary(res, file, req.query.download === '1');
    } catch {
      res.status(500).json({ message: 'Failed to retrieve academy identity document.' });
    }
  }
);

const PUBLISHABLE_ACADEMY_UPDATE_FIELDS = new Set([
  'name',
  'ownerManagerName',
  'contactMobile',
  'contactEmail',
  'city',
  'state',
  'country',
  'fullAddress',
  'description',
  'googleMapsUrl',
  'latitude',
  'longitude',
  'websiteUrl',
  'socialLinks',
  'establishmentYear',
  'logoUrl',
  'coverImageUrl',
  'images',
  'facilities',
  'hostelDetails',
  'feeDetails',
  'admissionOpen',
]);

async function applyPendingUpdatesToAcademy(academy: any, pending: Record<string, any> | null | undefined) {
  if (!pending || typeof pending !== 'object') return;
  for (const [k, v] of Object.entries(pending)) {
    if (PUBLISHABLE_ACADEMY_UPDATE_FIELDS.has(k)) {
      (academy as any)[k] = v;
    }
  }
  if (pending.identityVerificationUpdate && typeof pending.identityVerificationUpdate === 'object') {
    const idUp = pending.identityVerificationUpdate;
    if (idUp.verificationMethod) {
      academy.identityVerification.verificationMethod = idUp.verificationMethod;
    }
    if (idUp.aadhaarMasked) {
      academy.identityVerification.aadhaarMasked = idUp.aadhaarMasked;
      academy.identityVerification.aadhaarEncrypted = idUp.aadhaarEncrypted;
      academy.identityVerification.aadhaarHash = idUp.aadhaarHash;
    }
    if (idUp.alternativeIdType) {
      academy.identityVerification.alternativeIdType = idUp.alternativeIdType;
      academy.identityVerification.alternativeIdMasked = idUp.alternativeIdMasked;
    }
    if (idUp.identityDocFileId) {
      academy.identityVerification.identityDocFileId = new mongoose.Types.ObjectId(
        idUp.identityDocFileId
      );
      academy.identityVerification.identityDocName = idUp.identityDocName || '';
      academy.identityVerification.identityDocMimeType = idUp.identityDocMimeType || '';
    }
    academy.identityVerification.status = 'VERIFIED';
  }
  if (Array.isArray(pending.sports)) {
    await AcademySportProgram.deleteMany({ academyId: academy._id });
    if (pending.sports.length > 0) {
      await AcademySportProgram.insertMany(
        pending.sports.map((s: any) => ({ ...s, academyId: academy._id }))
      );
    }
  }
  if (Array.isArray(pending.coaches)) {
    await AcademyCoach.deleteMany({ academyId: academy._id });
    if (pending.coaches.length > 0) {
      await AcademyCoach.insertMany(
        pending.coaches.map((c: any) => ({ ...c, academyId: academy._id }))
      );
    }
  }
}

router.post(
  '/admin/academies/:id/review',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!(await canVerifyAcademies(req.user))) {
        res.status(403).json({ message: 'Forbidden: Academy verification permission required.' });
        return;
      }

      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid academy ID.' });
        return;
      }

      const decision = String(req.body?.decision || '').toUpperCase();
      if (
        ![
          'APPROVE',
          'APPROVE_UPDATES',
          'REJECT_UPDATES',
          'REJECT',
          'REQUEST_INFO',
          'SUSPEND',
          'RESTORE',
          'UNDER_REVIEW',
        ].includes(decision)
      ) {
        res.status(400).json({ message: 'Invalid academy review decision.' });
        return;
      }

      const remarks = sanitizeText(req.body?.remarks || req.body?.reason, 500);
      if (['REJECT', 'REJECT_UPDATES', 'REQUEST_INFO', 'SUSPEND'].includes(decision) && !remarks) {
        res.status(400).json({ message: 'Please provide remarks explaining this decision.' });
        return;
      }

      const academy = await Academy.findById(id);
      if (!academy) {
        res.status(404).json({ message: 'Academy not found.' });
        return;
      }

      const previousStatus = academy.approvalStatus;
      let shouldCelebrate = false;

      const verifiedDiffs = Array.isArray(academy.pendingUpdates?.changedFields)
        ? academy.pendingUpdates.changedFields
        : Array.isArray(academy.lastUpdatedFields)
          ? academy.lastUpdatedFields
          : [];

      let prevAcademyMedia: Array<{ url?: string }> = [];
      if (
        (decision === 'APPROVE' && academy.hasPendingReverification && academy.pendingUpdates) ||
        decision === 'APPROVE_UPDATES'
      ) {
        prevAcademyMedia = [
          ...(academy.logoUrl ? [{ url: academy.logoUrl }] : []),
          ...(academy.coverImageUrl ? [{ url: academy.coverImageUrl }] : []),
          ...(Array.isArray(academy.images) ? academy.images : []),
        ];
      }

      if (decision === 'APPROVE') {
        academy.approvalStatus = 'APPROVED';
        academy.approvedAt = academy.approvedAt || new Date();
        academy.rejectionReason = '';
        academy.infoRequestReason = '';
        academy.suspensionReason = '';
        academy.adminRemarks = remarks || academy.adminRemarks || '';
        academy.identityVerification.status = 'VERIFIED';
        academy.identityVerification.verifiedBy = req.user!._id as mongoose.Types.ObjectId;
        academy.identityVerification.verifiedAt = new Date();
        if (academy.hasPendingReverification && academy.pendingUpdates) {
          await applyPendingUpdatesToAcademy(academy, academy.pendingUpdates);
          academy.pendingUpdates = null;
          academy.hasPendingReverification = false;
        }
        academy.lastUpdatedFields = [];
        academy.lastUpdatedAt = null;
        if (previousStatus !== 'APPROVED') {
          academy.approvalCycle = Number(academy.approvalCycle || 0) + 1;
          shouldCelebrate = true;
        }
      } else if (decision === 'APPROVE_UPDATES') {
        await applyPendingUpdatesToAcademy(academy, academy.pendingUpdates);
        academy.pendingUpdates = null;
        academy.hasPendingReverification = false;
        academy.lastUpdatedFields = [];
        academy.lastUpdatedAt = null;
        if (remarks) academy.adminRemarks = remarks;
      } else if (decision === 'REJECT_UPDATES') {
        const rejectedPending = academy.pendingUpdates || {};
        const rejectedPendingMedia: Array<{ url?: string }> = [
          ...(rejectedPending.logoUrl ? [{ url: rejectedPending.logoUrl }] : []),
          ...(rejectedPending.coverImageUrl ? [{ url: rejectedPending.coverImageUrl }] : []),
          ...(Array.isArray(rejectedPending.images) ? rejectedPending.images : []),
        ];
        const liveAcademyMedia: Array<{ url?: string }> = [
          ...(academy.logoUrl ? [{ url: academy.logoUrl }] : []),
          ...(academy.coverImageUrl ? [{ url: academy.coverImageUrl }] : []),
          ...(Array.isArray(academy.images) ? academy.images : []),
        ];
        void cleanupRemovedOrReplacedMediaItems(rejectedPendingMedia, liveAcademyMedia);
        academy.pendingUpdates = null;
        academy.hasPendingReverification = false;
        academy.lastUpdatedFields = [];
        academy.lastUpdatedAt = null;
        academy.adminRemarks = remarks;
      } else if (decision === 'REJECT') {
        academy.approvalStatus = 'REJECTED';
        academy.rejectionReason = remarks;
        academy.adminRemarks = remarks;
        academy.identityVerification.status = 'REJECTED';
        academy.identityVerification.remarks = remarks;
      } else if (decision === 'REQUEST_INFO') {
        academy.approvalStatus = 'ADDITIONAL_INFO_REQUIRED';
        academy.infoRequestReason = remarks;
        academy.adminRemarks = remarks;
        academy.identityVerification.status = 'INFO_REQUIRED';
        academy.identityVerification.remarks = remarks;
      } else if (decision === 'SUSPEND') {
        academy.approvalStatus = 'SUSPENDED';
        academy.suspensionReason = remarks;
        academy.adminRemarks = remarks;
      } else if (decision === 'RESTORE') {
        academy.approvalStatus = 'APPROVED';
        academy.suspensionReason = '';
        academy.adminRemarks = remarks || 'Academy restored to directory.';
        if (previousStatus !== 'APPROVED') {
          academy.approvalCycle = Number(academy.approvalCycle || 0) + 1;
          shouldCelebrate = true;
        }
      } else if (decision === 'UNDER_REVIEW') {
        academy.approvalStatus = 'UNDER_REVIEW';
        if (remarks) academy.adminRemarks = remarks;
      }

      academy.reviewedBy = req.user!._id as mongoose.Types.ObjectId;
      academy.reviewedByName = req.user!.name;
      academy.reviewedAt = new Date();
      if (prevAcademyMedia.length > 0) {
        const nextAcademyMedia: Array<{ url?: string }> = [
          ...(academy.logoUrl ? [{ url: academy.logoUrl }] : []),
          ...(academy.coverImageUrl ? [{ url: academy.coverImageUrl }] : []),
          ...(Array.isArray(academy.images) ? academy.images : []),
        ];
        void cleanupRemovedOrReplacedMediaItems(prevAcademyMedia, nextAcademyMedia);
      }
      academy.reviewHistory.push({
        action: decision,
        status: academy.approvalStatus,
        remarks: remarks || `${decision} by ${req.user!.name}`,
        actorId: req.user!._id as mongoose.Types.ObjectId,
        actorName: req.user!.name,
        createdAt: new Date(),
      });

      await academy.save();

      const [latestSports, latestCoaches] = await Promise.all([
        AcademySportProgram.find({ academyId: academy._id }).lean(),
        AcademyCoach.find({ academyId: academy._id }).lean(),
      ]);

      await recordVerificationAudit({
        entityType: 'ACADEMY',
        entityId: academy._id.toString(),
        action: `ACADEMY_${decision}`,
        actor: req.user!,
        previousStatus,
        newStatus: academy.approvalStatus,
        remarks,
        ...(verifiedDiffs.length > 0 ? { metadata: { changedFields: verifiedDiffs } } : {}),
      });

      const ownerId = academy.ownerUserId.toString();
      if (shouldCelebrate) {
        await triggerApprovalCelebration({
          userId: ownerId,
          entityType: 'academy',
          entityId: academy._id.toString(),
          entityName: academy.name,
          approvalCycle: academy.approvalCycle,
          targetRoute: `/my-academy?academyId=${academy._id.toString()}`,
        });
      }

      await notifyUser({
        userId: ownerId,
        type:
          decision === 'APPROVE' || decision === 'APPROVE_UPDATES' || decision === 'RESTORE'
            ? 'ACADEMY_APPROVED'
            : decision === 'REJECT'
              ? 'ACADEMY_REJECTED'
              : decision === 'SUSPEND'
                ? 'ACADEMY_SUSPENDED'
                : 'ACADEMY_INFO_REQUIRED',
        title:
          decision === 'APPROVE'
            ? `Sports Academy Approved · ${academy.name}`
            : decision === 'APPROVE_UPDATES'
              ? `Academy Updates Approved & Published · ${academy.name}`
              : decision === 'REJECT_UPDATES'
                ? `Academy Update Request Declined · ${academy.name}`
                : decision === 'REJECT'
                  ? `Academy Listing Rejected · ${academy.name}`
                  : decision === 'SUSPEND'
                    ? `Academy Suspended · ${academy.name}`
                    : `Academy Review Update · ${academy.name}`,
        message:
          decision === 'APPROVE'
            ? `"${academy.name}" is now verified and listed in the MaidanLive Academy Directory.`
            : decision === 'APPROVE_UPDATES'
              ? `Your edited details for "${academy.name}" were approved and are now published live.`
              : remarks || 'Your academy listing status has been updated by Admin.',
        entityType: 'Academy',
        entityId: academy._id.toString(),
        link: `/my-academy?academyId=${academy._id.toString()}`,
        dedupeKey: `academy-review-${academy._id.toString()}-${decision}-${Date.now()}`,
      });

      res.json({
        academy: {
          ...academy.toObject(),
          id: academy._id.toString(),
          sports: latestSports.map((s: any) => ({ ...s, id: s._id.toString() })),
          coaches: latestCoaches.map((c: any) => ({ ...c, id: c._id.toString() })),
        },
      });
    } catch (err) {
      console.error('[AdminAcademyReview] Error:', err);
      res.status(500).json({ message: 'Failed to review academy listing.' });
    }
  }
);

router.get(
  '/admin/verification-audit-logs',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!(await canViewVerificationLogs(req.user))) {
        res.status(403).json({ message: 'Forbidden: Verification audit logs permission required.' });
        return;
      }

      const entityType = String(req.query.entityType || '').trim().toUpperCase();
      const search = String(req.query.search || '').trim().toLowerCase();
      const limit = Math.min(200, Math.max(10, Number(req.query.limit || 100)));

      const query: Record<string, any> = {};
      if (
        entityType &&
        [
          'PLAYER_PROFILE',
          'PLAYER_ACHIEVEMENT',
          'ACADEMY',
          'TOURNAMENT_ORGANISER',
          'TEAM',
          'RESTRICTED_DOC',
        ].includes(entityType)
      ) {
        query.entityType = entityType;
      }

      const logs: any[] = await VerificationAuditLog.find(query)
        .sort({ createdAt: -1 })
        .limit(limit * 2)
        .lean();

      const filtered = search
        ? logs.filter((l) =>
            [l.action, l.actorName, l.entityType, l.entityId, l.remarks, l.newStatus]
              .filter(Boolean)
              .join(' ')
              .toLowerCase()
              .includes(search)
          )
        : logs;

      res.json({
        logs: filtered.slice(0, limit).map((l) => ({ ...l, id: l._id.toString() })),
      });
    } catch (err) {
      console.error('[VerificationAuditLogs] Error:', err);
      res.status(500).json({ message: 'Failed to load verification audit logs.' });
    }
  }
);

export default router;

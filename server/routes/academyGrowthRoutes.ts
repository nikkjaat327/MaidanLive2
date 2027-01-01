import mongoose from 'mongoose';
import { Router } from 'express';
import type { Response } from 'express';
import { Academy, AcademyMembership } from '../models/Academy.ts';
import { AcademyReportCard, AcademyTrialSlot } from '../models/AcademyGrowth.ts';
import { ADMIN_PORTAL_ROLES, User } from '../models/User.ts';
import {
  authenticate,
  optionalAuthenticate,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { notifyUser } from '../utils/notifications.ts';
import { sanitizeText } from '../utils/sanitize.ts';

const router = Router();

const STAFF_ROLES = new Set(['OWNER', 'COACH', 'MANAGER']);

async function resolveAcademyAccess(academyId: string, userId?: string | null, role?: string) {
  if (!mongoose.Types.ObjectId.isValid(academyId)) return null;
  const academy = await Academy.findById(academyId).select('_id name ownerUserId approvalStatus').lean();
  if (!academy) return null;
  if (!userId) {
    return { academy, isStaff: false, isMember: false };
  }
  const isAdmin = Boolean(role && ADMIN_PORTAL_ROLES.includes(role as any));
  const isOwner = String(academy.ownerUserId) === userId;
  const membership = await AcademyMembership.findOne({
    academyId: academy._id,
    userId: new mongoose.Types.ObjectId(userId),
    status: 'ACTIVE',
  })
    .select('roleInAcademy')
    .lean();
  const isStaff = isAdmin || isOwner || Boolean(membership && STAFF_ROLES.has(membership.roleInAcademy));
  const isMember = isStaff || Boolean(membership);
  return { academy, isStaff, isMember };
}

function serializeSlot(doc: any, viewerUserId: string | null, includeBookings: boolean) {
  const bookings = Array.isArray(doc.bookings) ? doc.bookings : [];
  const isBookedByMe = Boolean(
    viewerUserId && bookings.some((b: any) => String(b.userId) === viewerUserId)
  );
  return {
    id: String(doc._id),
    academyId: String(doc.academyId),
    sport: String(doc.sport || ''),
    batchLabel: String(doc.batchLabel || 'Open Trial'),
    slotDate: doc.slotDate ? new Date(doc.slotDate).toISOString() : new Date().toISOString(),
    timeWindow: String(doc.timeWindow || ''),
    coachName: String(doc.coachName || ''),
    maxSeats: Number(doc.maxSeats || 0),
    bookedCount: Number(doc.bookedCount || 0),
    seatsLeft: Math.max(0, Number(doc.maxSeats || 0) - Number(doc.bookedCount || 0)),
    feeAmount: Number(doc.feeAmount || 0),
    status: doc.status === 'CLOSED' ? 'CLOSED' : 'OPEN',
    isBookedByMe,
    bookings: includeBookings
      ? bookings.map((b: any) => ({
          userId: String(b.userId),
          playerName: String(b.playerName || 'Player'),
          contactPhone: String(b.contactPhone || ''),
          ageGroup: String(b.ageGroup || ''),
          bookedAt: b.bookedAt ? new Date(b.bookedAt).toISOString() : new Date().toISOString(),
        }))
      : undefined,
  };
}

function serializeReportCard(doc: any) {
  return {
    id: String(doc._id),
    academyId: String(doc.academyId),
    academyName: String(doc.academyName || ''),
    studentUserId: String(doc.studentUserId),
    studentName: String(doc.studentName || 'Student'),
    coachName: String(doc.coachName || 'Coach'),
    sport: String(doc.sport || ''),
    termLabel: String(doc.termLabel || ''),
    scores: {
      fitness: Number(doc.scores?.fitness || 0),
      technique: Number(doc.scores?.technique || 0),
      discipline: Number(doc.scores?.discipline || 0),
      matchSense: Number(doc.scores?.matchSense || 0),
      overall: Number(doc.scores?.overall || 0),
    },
    strengths: Array.isArray(doc.strengths) ? doc.strengths.map(String) : [],
    focusAreas: Array.isArray(doc.focusAreas) ? doc.focusAreas.map(String) : [],
    coachNote: String(doc.coachNote || ''),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  };
}

/**
 * GET /api/academies/my/report-cards
 * Authenticated player/student fetches their own coach report cards across all academies.
 */
router.get(
  '/academies/my/report-cards',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.user!._id);
      const cards = await AcademyReportCard.find({
        studentUserId: new mongoose.Types.ObjectId(userId),
      })
        .sort({ createdAt: -1 })
        .limit(40)
        .lean();
      res.json({ reportCards: cards.map(serializeReportCard) });
    } catch (err) {
      console.error('[academyGrowth] GET my report-cards failed:', err);
      res.status(500).json({ error: 'Could not load report cards.' });
    }
  }
);

/**
 * GET /api/academies/:id/trial-slots
 * Publicly list open upcoming trial slots for an academy. Staff also receive booking roster.
 */
router.get(
  '/academies/:id/trial-slots',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const viewerId = req.user?._id ? String(req.user._id) : null;
      const access = await resolveAcademyAccess(req.params.id, viewerId, req.user?.role);
      if (!access) {
        res.status(404).json({ error: 'Academy not found.' });
        return;
      }
      const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const filter: Record<string, any> = {
        academyId: access.academy._id,
        ...(access.isStaff ? {} : { slotDate: { $gte: cutoff }, status: 'OPEN' }),
      };
      const slots = await AcademyTrialSlot.find(filter)
        .sort({ slotDate: 1 })
        .limit(30)
        .lean();
      res.json({
        slots: slots.map((s) => serializeSlot(s, viewerId, access.isStaff)),
        canManage: access.isStaff,
      });
    } catch (err) {
      console.error('[academyGrowth] GET trial-slots failed:', err);
      res.status(500).json({ error: 'Could not load trial slots.' });
    }
  }
);

/**
 * POST /api/academies/:id/trial-slots
 * Academy owner/coach/manager publishes a new bookable trial slot.
 */
router.post(
  '/academies/:id/trial-slots',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.user!._id);
      const access = await resolveAcademyAccess(req.params.id, userId, req.user?.role);
      if (!access) {
        res.status(404).json({ error: 'Academy not found.' });
        return;
      }
      if (!access.isStaff) {
        res.status(403).json({ error: 'Only academy owners or coaches can publish trial slots.' });
        return;
      }

      const sport = sanitizeText(String(req.body?.sport || ''), 60);
      const batchLabel = sanitizeText(String(req.body?.batchLabel || 'Open Trial'), 80) || 'Open Trial';
      const timeWindow = sanitizeText(String(req.body?.timeWindow || ''), 60);
      const coachName = sanitizeText(String(req.body?.coachName || ''), 100);
      const slotDate = new Date(String(req.body?.slotDate || ''));
      const maxSeats = Math.round(Number(req.body?.maxSeats || 12));
      const feeAmount = Math.max(0, Math.round(Number(req.body?.feeAmount || 0)));

      if (!sport || !timeWindow || Number.isNaN(slotDate.getTime())) {
        res.status(400).json({ error: 'Sport, valid date, and time window are required.' });
        return;
      }
      if (!Number.isFinite(maxSeats) || maxSeats < 1 || maxSeats > 200) {
        res.status(400).json({ error: 'Seats must be between 1 and 200.' });
        return;
      }
      if (!Number.isFinite(feeAmount) || feeAmount > 100000) {
        res.status(400).json({ error: 'Invalid trial fee amount.' });
        return;
      }

      const created = await AcademyTrialSlot.create({
        academyId: access.academy._id,
        sport,
        batchLabel,
        slotDate,
        timeWindow,
        coachName,
        maxSeats,
        bookedCount: 0,
        feeAmount,
        status: 'OPEN',
        bookings: [],
        createdBy: new mongoose.Types.ObjectId(userId),
      });

      res.status(201).json({ slot: serializeSlot(created, userId, true) });
    } catch (err) {
      console.error('[academyGrowth] POST trial-slots failed:', err);
      res.status(500).json({ error: 'Could not create trial slot.' });
    }
  }
);

/**
 * POST /api/academies/:id/trial-slots/:slotId/book
 * Atomic seat-checked booking preventing race-condition overbooking or duplicate booking.
 */
router.post(
  '/academies/:id/trial-slots/:slotId/book',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.user!._id);
      const { id, slotId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(slotId)) {
        res.status(400).json({ error: 'Invalid academy or slot ID.' });
        return;
      }
      const userObjId = new mongoose.Types.ObjectId(userId);
      const userDoc = await User.findById(userObjId).select('name phone').lean();
      const playerName =
        sanitizeText(String(req.body?.playerName || userDoc?.name || 'Player'), 100) || 'Player';
      const contactPhone = sanitizeText(String(req.body?.contactPhone || (userDoc as any)?.phone || ''), 30);
      const ageGroup = sanitizeText(String(req.body?.ageGroup || ''), 40);

      const academy = await Academy.findById(id).select('_id name ownerUserId').lean();
      if (!academy) {
        res.status(404).json({ error: 'Academy not found.' });
        return;
      }

      const booked = await AcademyTrialSlot.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(slotId),
          academyId: academy._id,
          status: 'OPEN',
          'bookings.userId': { $ne: userObjId },
          $expr: { $lt: ['$bookedCount', '$maxSeats'] },
        },
        {
          $inc: { bookedCount: 1 },
          $push: {
            bookings: {
              userId: userObjId,
              playerName,
              contactPhone,
              ageGroup,
              bookedAt: new Date(),
            },
          },
        },
        { new: true }
      ).lean();

      if (!booked) {
        const existing = await AcademyTrialSlot.findOne({
          _id: new mongoose.Types.ObjectId(slotId),
          academyId: academy._id,
        }).lean();
        if (!existing) {
          res.status(404).json({ error: 'Trial slot not found.' });
          return;
        }
        if (existing.status !== 'OPEN') {
          res.status(409).json({ error: 'This trial slot is closed.' });
          return;
        }
        if ((existing.bookings || []).some((b: any) => String(b.userId) === userId)) {
          res.status(409).json({ error: 'You already booked this trial slot.' });
          return;
        }
        res.status(409).json({ error: 'All seats for this trial slot are full.' });
        return;
      }

      // Notify academy owner non-blockingly
      if (academy.ownerUserId && String(academy.ownerUserId) !== userId) {
        void notifyUser({
          userId: academy.ownerUserId,
          type: 'ACADEMY_ENQUIRY_NEW',
          title: `New Trial Booking · ${academy.name}`,
          message: `${playerName} booked ${booked.sport} (${booked.timeWindow}).`,
          entityType: 'academy',
          entityId: String(academy._id),
          link: `/academies/${academy._id}`,
          dedupeKey: `academy-trial-book:${slotId}:${userId}`,
          respectPreference: false,
        });
      }

      res.json({ slot: serializeSlot(booked, userId, false) });
    } catch (err) {
      console.error('[academyGrowth] POST book trial slot failed:', err);
      res.status(500).json({ error: 'Could not book trial slot.' });
    }
  }
);

/**
 * DELETE /api/academies/:id/trial-slots/:slotId/book
 * Cancel caller's own booking and release the seat atomically.
 */
router.delete(
  '/academies/:id/trial-slots/:slotId/book',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.user!._id);
      const { id, slotId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(slotId)) {
        res.status(400).json({ error: 'Invalid academy or slot ID.' });
        return;
      }
      const userObjId = new mongoose.Types.ObjectId(userId);
      const updated = await AcademyTrialSlot.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(slotId),
          academyId: new mongoose.Types.ObjectId(id),
          'bookings.userId': userObjId,
          bookedCount: { $gt: 0 },
        },
        {
          $inc: { bookedCount: -1 },
          $pull: { bookings: { userId: userObjId } },
        },
        { new: true }
      ).lean();

      if (!updated) {
        res.status(404).json({ error: 'Active booking not found for this slot.' });
        return;
      }
      res.json({ slot: serializeSlot(updated, userId, false) });
    } catch (err) {
      console.error('[academyGrowth] DELETE book trial slot failed:', err);
      res.status(500).json({ error: 'Could not cancel trial booking.' });
    }
  }
);

/**
 * PATCH /api/academies/:id/trial-slots/:slotId/close
 * Academy staff toggles OPEN/CLOSED on a trial slot.
 */
router.patch(
  '/academies/:id/trial-slots/:slotId/close',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.user!._id);
      const access = await resolveAcademyAccess(req.params.id, userId, req.user?.role);
      if (!access) {
        res.status(404).json({ error: 'Academy not found.' });
        return;
      }
      if (!access.isStaff) {
        res.status(403).json({ error: 'Only academy staff can manage trial slots.' });
        return;
      }
      const slotId = req.params.slotId;
      if (!mongoose.Types.ObjectId.isValid(slotId)) {
        res.status(400).json({ error: 'Invalid slot ID.' });
        return;
      }
      const nextStatus = req.body?.status === 'OPEN' ? 'OPEN' : 'CLOSED';
      const updated = await AcademyTrialSlot.findOneAndUpdate(
        { _id: new mongoose.Types.ObjectId(slotId), academyId: access.academy._id },
        { $set: { status: nextStatus } },
        { new: true }
      ).lean();
      if (!updated) {
        res.status(404).json({ error: 'Trial slot not found.' });
        return;
      }
      res.json({ slot: serializeSlot(updated, userId, true) });
    } catch (err) {
      console.error('[academyGrowth] PATCH close trial slot failed:', err);
      res.status(500).json({ error: 'Could not update slot status.' });
    }
  }
);

/**
 * GET /api/academies/:id/report-cards
 * Staff sees all academy report cards; members see only their own.
 */
router.get(
  '/academies/:id/report-cards',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.user!._id);
      const access = await resolveAcademyAccess(req.params.id, userId, req.user?.role);
      if (!access) {
        res.status(404).json({ error: 'Academy not found.' });
        return;
      }
      const filter: Record<string, any> = { academyId: access.academy._id };
      if (!access.isStaff) {
        filter.studentUserId = new mongoose.Types.ObjectId(userId);
      }
      const cards = await AcademyReportCard.find(filter).sort({ createdAt: -1 }).limit(50).lean();
      res.json({
        reportCards: cards.map(serializeReportCard),
        canManage: access.isStaff,
      });
    } catch (err) {
      console.error('[academyGrowth] GET report-cards failed:', err);
      res.status(500).json({ error: 'Could not load report cards.' });
    }
  }
);

/**
 * POST /api/academies/:id/report-cards
 * Staff issues a structured coach report card (1–10 scores + strengths/focus areas/note).
 */
router.post(
  '/academies/:id/report-cards',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.user!._id);
      const access = await resolveAcademyAccess(req.params.id, userId, req.user?.role);
      if (!access) {
        res.status(404).json({ error: 'Academy not found.' });
        return;
      }
      if (!access.isStaff) {
        res.status(403).json({ error: 'Only academy owners or coaches can issue report cards.' });
        return;
      }

      const studentUserId = String(req.body?.studentUserId || '');
      if (!mongoose.Types.ObjectId.isValid(studentUserId)) {
        res.status(400).json({ error: 'Valid student user ID is required.' });
        return;
      }
      const studentDoc = await User.findById(studentUserId).select('name').lean();
      if (!studentDoc) {
        res.status(404).json({ error: 'Student account not found.' });
        return;
      }
      const coachDoc = await User.findById(userId).select('name').lean();

      const clampScore = (val: unknown) => {
        const n = Math.round(Number(val));
        if (!Number.isFinite(n)) return 7;
        return Math.min(10, Math.max(1, n));
      };
      const fitness = clampScore(req.body?.scores?.fitness);
      const technique = clampScore(req.body?.scores?.technique);
      const discipline = clampScore(req.body?.scores?.discipline);
      const matchSense = clampScore(req.body?.scores?.matchSense);
      const overall = Math.round(((fitness + technique + discipline + matchSense) / 4) * 10) / 10;

      const sport = sanitizeText(String(req.body?.sport || 'Sports'), 60) || 'Sports';
      const termLabel = sanitizeText(String(req.body?.termLabel || 'Monthly Review'), 60) || 'Monthly Review';
      const strengths = Array.isArray(req.body?.strengths)
        ? req.body.strengths.map((s: unknown) => sanitizeText(String(s || ''), 80)).filter(Boolean).slice(0, 6)
        : [];
      const focusAreas = Array.isArray(req.body?.focusAreas)
        ? req.body.focusAreas.map((s: unknown) => sanitizeText(String(s || ''), 80)).filter(Boolean).slice(0, 6)
        : [];
      const coachNote = sanitizeText(String(req.body?.coachNote || ''), 600);

      const created = await AcademyReportCard.create({
        academyId: access.academy._id,
        academyName: access.academy.name,
        studentUserId: new mongoose.Types.ObjectId(studentUserId),
        studentName: sanitizeText(studentDoc.name || 'Student', 100) || 'Student',
        coachUserId: new mongoose.Types.ObjectId(userId),
        coachName: sanitizeText(coachDoc?.name || 'Coach', 100) || 'Coach',
        sport,
        termLabel,
        scores: { fitness, technique, discipline, matchSense, overall },
        strengths,
        focusAreas,
        coachNote,
      });

      void notifyUser({
        userId: studentUserId,
        type: 'SYSTEM',
        title: `New Coach Report Card · ${access.academy.name}`,
        message: `${termLabel} evaluation published (${overall}/10 overall).`,
        entityType: 'academy',
        entityId: String(access.academy._id),
        link: `/academies/${access.academy._id}`,
        dedupeKey: `academy-report:${String(created._id)}`,
        respectPreference: false,
      });

      res.status(201).json({ reportCard: serializeReportCard(created) });
    } catch (err) {
      console.error('[academyGrowth] POST report-cards failed:', err);
      res.status(500).json({ error: 'Could not publish report card.' });
    }
  }
);

export default router;

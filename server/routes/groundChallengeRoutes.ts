import mongoose from 'mongoose';
import { Router } from 'express';
import type { Response } from 'express';
import {
  GroundChallenge,
  type ChallengePostType,
} from '../models/GroundChallenge.ts';
import { User } from '../models/User.ts';
import {
  authenticate,
  optionalAuthenticate,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { notifyUser } from '../utils/notifications.ts';
import { sanitizeText } from '../utils/sanitize.ts';

const router = Router();

const VALID_POST_TYPES = new Set<ChallengePostType>(['OPPONENT_WANTED', 'NEED_PLAYERS']);
const VALID_SKILLS = new Set(['OPEN', 'CASUAL', 'INTERMEDIATE', 'COMPETITIVE']);
const VALID_SURFACES = new Set(['TURF', 'MAT', 'GRASS', 'CONCRETE', 'INDOOR', 'OTHER']);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function serializeChallenge(doc: any, viewerId: string | null) {
  const requests = Array.isArray(doc.requests) ? doc.requests : [];
  const isOwner = Boolean(viewerId && String(doc.createdBy) === viewerId);
  const myRequest = viewerId
    ? requests.find((r: any) => String(r.userId) === viewerId) || null
    : null;
  return {
    id: String(doc._id),
    postType: doc.postType as ChallengePostType,
    createdBy: String(doc.createdBy),
    creatorName: String(doc.creatorName || 'Captain'),
    teamId: doc.teamId ? String(doc.teamId) : null,
    teamName: String(doc.teamName || ''),
    sport: String(doc.sport || ''),
    city: String(doc.city || ''),
    groundName: String(doc.groundName || ''),
    locationLabel: String(doc.locationLabel || ''),
    latitude:
      typeof doc.latitude === 'number' && Number.isFinite(doc.latitude) ? doc.latitude : null,
    longitude:
      typeof doc.longitude === 'number' && Number.isFinite(doc.longitude) ? doc.longitude : null,
    matchDate: doc.matchDate ? new Date(doc.matchDate).toISOString() : new Date().toISOString(),
    timeWindow: String(doc.timeWindow || ''),
    skillLevel: String(doc.skillLevel || 'OPEN'),
    surfaceType: String(doc.surfaceType || 'TURF'),
    hasFloodlights: Boolean(doc.hasFloodlights),
    feePerPlayer: Number(doc.feePerPlayer || 0),
    spotsNeeded: Number(doc.spotsNeeded || 1),
    acceptedCount: Number(doc.acceptedCount || 0),
    spotsLeft: Math.max(0, Number(doc.spotsNeeded || 1) - Number(doc.acceptedCount || 0)),
    availabilityTag:
      doc.status === 'FULL' || doc.status === 'CLOSED'
        ? 'BOOKED'
        : Math.max(0, Number(doc.spotsNeeded || 1) - Number(doc.acceptedCount || 0)) <= 2
          ? 'FILLING_FAST'
          : 'AVAILABLE_NOW',
    notes: String(doc.notes || ''),
    status: String(doc.status || 'OPEN'),
    isOwner,
    myRequestStatus: myRequest ? String(myRequest.status) : null,
    pendingCount: requests.filter((r: any) => r.status === 'PENDING').length,
    requests: isOwner
      ? requests.map((r: any) => ({
          userId: String(r.userId),
          userName: String(r.userName || 'Player'),
          teamName: String(r.teamName || ''),
          message: String(r.message || ''),
          status: String(r.status || 'PENDING'),
          createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
        }))
      : undefined,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  };
}

/**
 * GET /api/grounds/challenges
 * Publicly browse open friendly challenges and fill-in player slots.
 */
router.get(
  '/grounds/challenges',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const viewerId = req.user?._id ? String(req.user._id) : null;
      const filter: Record<string, any> = {};

      const typeParam = typeof req.query.type === 'string' ? req.query.type.toUpperCase() : '';
      if (VALID_POST_TYPES.has(typeParam as ChallengePostType)) {
        filter.postType = typeParam;
      }
      const sportParam = typeof req.query.sport === 'string' ? sanitizeText(req.query.sport, 60) : '';
      if (sportParam && sportParam.toLowerCase() !== 'all') {
        filter.sport = new RegExp(`^${escapeRegex(sportParam)}$`, 'i');
      }
      const cityParam = typeof req.query.city === 'string' ? sanitizeText(req.query.city, 80) : '';
      if (cityParam && cityParam.toLowerCase() !== 'all') {
        filter.city = new RegExp(escapeRegex(cityParam), 'i');
      }
      const surfaceParam = typeof req.query.surface === 'string' ? req.query.surface.toUpperCase() : '';
      if (VALID_SURFACES.has(surfaceParam)) {
        filter.surfaceType = surfaceParam;
      }
      if (req.query.floodlights === 'true') {
        filter.hasFloodlights = true;
      }
      const mine = req.query.mine === 'true' && Boolean(viewerId);
      if (mine && viewerId) {
        filter.$or = [
          { createdBy: new mongoose.Types.ObjectId(viewerId) },
          { 'requests.userId': new mongoose.Types.ObjectId(viewerId) },
        ];
      } else {
        const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
        filter.status = { $in: ['OPEN', 'FULL'] };
        filter.matchDate = { $gte: cutoff };
      }

      const docs = await GroundChallenge.find(filter)
        .sort({ matchDate: 1, createdAt: -1 })
        .limit(40)
        .lean();

      res.json({
        challenges: docs.map((d) => serializeChallenge(d, viewerId)),
      });
    } catch (err) {
      console.error('[grounds] GET challenges failed:', err);
      res.status(500).json({ error: 'Could not load open grounds.' });
    }
  }
);

/**
 * POST /api/grounds/challenges
 * Authenticated user/captain creates an opponent challenge or fill-in player opening.
 */
router.post(
  '/grounds/challenges',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.user!._id);
      const rawType = typeof req.body?.postType === 'string' ? req.body.postType.toUpperCase() : '';
      if (!VALID_POST_TYPES.has(rawType as ChallengePostType)) {
        res.status(400).json({ error: 'Post type must be OPPONENT_WANTED or NEED_PLAYERS.' });
        return;
      }

      const sport = sanitizeText(String(req.body?.sport || ''), 60);
      const city = sanitizeText(String(req.body?.city || ''), 80);
      const groundName = sanitizeText(String(req.body?.groundName || ''), 140);
      const timeWindow = sanitizeText(String(req.body?.timeWindow || ''), 60);
      const teamName = sanitizeText(String(req.body?.teamName || ''), 120);
      const notes = sanitizeText(String(req.body?.notes || ''), 400);
      const matchDate = new Date(String(req.body?.matchDate || ''));

      const rawLat = req.body?.latitude;
      const rawLng = req.body?.longitude;
      const parsedLat =
        rawLat !== null && rawLat !== undefined && rawLat !== '' ? Number(rawLat) : NaN;
      const parsedLng =
        rawLng !== null && rawLng !== undefined && rawLng !== '' ? Number(rawLng) : NaN;
      const hasCoords =
        Number.isFinite(parsedLat) &&
        Number.isFinite(parsedLng) &&
        parsedLat >= -90 &&
        parsedLat <= 90 &&
        parsedLng >= -180 &&
        parsedLng <= 180;
      const latitude = hasCoords ? Number(parsedLat.toFixed(6)) : null;
      const longitude = hasCoords ? Number(parsedLng.toFixed(6)) : null;
      const locationLabel = sanitizeText(String(req.body?.locationLabel || ''), 180);

      if (!sport || !timeWindow || Number.isNaN(matchDate.getTime())) {
        res.status(400).json({ error: 'Sport, valid date, and time window are required.' });
        return;
      }

      const hasManualLocation = Boolean(city || groundName);
      if (!hasManualLocation && !hasCoords) {
        res.status(400).json({
          error: 'Please enter city, ground/turf name, or add your current location.',
        });
        return;
      }

      const rawSkill = typeof req.body?.skillLevel === 'string' ? req.body.skillLevel.toUpperCase() : 'OPEN';
      const skillLevel = VALID_SKILLS.has(rawSkill) ? rawSkill : 'OPEN';
      const rawSurface = typeof req.body?.surfaceType === 'string' ? req.body.surfaceType.toUpperCase() : 'TURF';
      const surfaceType = VALID_SURFACES.has(rawSurface) ? rawSurface : 'TURF';
      const hasFloodlights = Boolean(req.body?.hasFloodlights);
      const rawFee = Number(req.body?.feePerPlayer || 0);
      const feePerPlayer = Number.isFinite(rawFee) ? Math.min(50000, Math.max(0, Math.round(rawFee))) : 0;
      const rawSpots = rawType === 'OPPONENT_WANTED' ? 1 : Math.round(Number(req.body?.spotsNeeded || 2));
      const spotsNeeded = Math.min(30, Math.max(1, Number.isFinite(rawSpots) ? rawSpots : 1));

      let teamId: mongoose.Types.ObjectId | null = null;
      if (typeof req.body?.teamId === 'string' && mongoose.Types.ObjectId.isValid(req.body.teamId)) {
        teamId = new mongoose.Types.ObjectId(req.body.teamId);
      }

      const userDoc = await User.findById(userId).select('name').lean();
      const creatorName = sanitizeText(userDoc?.name || 'Captain', 100) || 'Captain';

      const created = await GroundChallenge.create({
        postType: rawType as ChallengePostType,
        createdBy: new mongoose.Types.ObjectId(userId),
        creatorName,
        teamId,
        teamName,
        sport,
        city,
        groundName,
        locationLabel,
        latitude,
        longitude,
        matchDate,
        timeWindow,
        skillLevel: skillLevel as any,
        surfaceType: surfaceType as any,
        hasFloodlights,
        feePerPlayer,
        availabilityTag: spotsNeeded <= 2 ? 'FILLING_FAST' : 'AVAILABLE_NOW',
        spotsNeeded,
        acceptedCount: 0,
        notes,
        status: 'OPEN',
        requests: [],
      });

      res.status(201).json({ challenge: serializeChallenge(created, userId) });
    } catch (err) {
      console.error('[grounds] POST challenge failed:', err);
      res.status(500).json({ error: 'Could not publish challenge.' });
    }
  }
);

/**
 * POST /api/grounds/challenges/:id/request
 * Authenticated player or opposing captain sends a join/challenge request.
 */
router.post(
  '/grounds/challenges/:id/request',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.user!._id);
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ error: 'Invalid challenge ID.' });
        return;
      }
      const userObjId = new mongoose.Types.ObjectId(userId);
      const userDoc = await User.findById(userObjId).select('name').lean();
      const userName = sanitizeText(userDoc?.name || 'Player', 100) || 'Player';
      const teamName = sanitizeText(String(req.body?.teamName || ''), 100);
      const message = sanitizeText(String(req.body?.message || ''), 240);

      const updated = await GroundChallenge.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(id),
          status: 'OPEN',
          createdBy: { $ne: userObjId },
          'requests.userId': { $ne: userObjId },
        },
        {
          $push: {
            requests: {
              userId: userObjId,
              userName,
              teamName,
              message,
              status: 'PENDING',
              createdAt: new Date(),
            },
          },
        },
        { new: true }
      ).lean();

      if (!updated) {
        const existing = await GroundChallenge.findById(id).lean();
        if (!existing) {
          res.status(404).json({ error: 'Opening not found.' });
          return;
        }
        if (String(existing.createdBy) === userId) {
          res.status(400).json({ error: 'You cannot request your own posting.' });
          return;
        }
        if (existing.status !== 'OPEN') {
          res.status(409).json({ error: 'This opening is no longer accepting requests.' });
          return;
        }
        res.status(409).json({ error: 'You have already sent a request for this opening.' });
        return;
      }

      void notifyUser({
        userId: updated.createdBy,
        type: 'SYSTEM',
        title:
          updated.postType === 'OPPONENT_WANTED'
            ? `New Friendly Challenge · ${updated.sport}`
            : `New Fill-In Request · ${updated.sport}`,
        message: `${userName}${teamName ? ` (${teamName})` : ''} responded for ${
          updated.groundName || updated.locationLabel || updated.city || 'the ground'
        }.`,
        entityType: 'ground_challenge',
        entityId: String(updated._id),
        link: '/grounds',
        dedupeKey: `ground-req:${String(updated._id)}:${userId}`,
        respectPreference: false,
      });

      res.json({ challenge: serializeChallenge(updated, userId) });
    } catch (err) {
      console.error('[grounds] POST request failed:', err);
      res.status(500).json({ error: 'Could not send request.' });
    }
  }
);

/**
 * PATCH /api/grounds/challenges/:id/requests/:reqUserId
 * Creator accepts or declines a request atomically (blocks overbooking).
 */
router.patch(
  '/grounds/challenges/:id/requests/:reqUserId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.user!._id);
      const { id, reqUserId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(reqUserId)) {
        res.status(400).json({ error: 'Invalid ID.' });
        return;
      }
      const action = req.body?.action === 'ACCEPT' ? 'ACCEPT' : req.body?.action === 'DECLINE' ? 'DECLINE' : null;
      if (!action) {
        res.status(400).json({ error: 'Action must be ACCEPT or DECLINE.' });
        return;
      }

      const challengeObjId = new mongoose.Types.ObjectId(id);
      const ownerObjId = new mongoose.Types.ObjectId(userId);
      const reqObjId = new mongoose.Types.ObjectId(reqUserId);

      if (action === 'DECLINE') {
        const updated = await GroundChallenge.findOneAndUpdate(
          {
            _id: challengeObjId,
            createdBy: ownerObjId,
            requests: { $elemMatch: { userId: reqObjId, status: 'PENDING' } },
          },
          { $set: { 'requests.$.status': 'DECLINED' } },
          { new: true }
        ).lean();
        if (!updated) {
          res.status(404).json({ error: 'Pending request not found or unauthorized.' });
          return;
        }
        res.json({ challenge: serializeChallenge(updated, userId) });
        return;
      }

      // Atomic seat check so concurrent accepts can never exceed spotsNeeded
      let updated = await GroundChallenge.findOneAndUpdate(
        {
          _id: challengeObjId,
          createdBy: ownerObjId,
          status: 'OPEN',
          requests: { $elemMatch: { userId: reqObjId, status: 'PENDING' } },
          $expr: { $lt: ['$acceptedCount', '$spotsNeeded'] },
        },
        {
          $inc: { acceptedCount: 1 },
          $set: { 'requests.$.status': 'ACCEPTED' },
        },
        { new: true }
      ).lean();

      if (!updated) {
        res.status(409).json({ error: 'Unable to accept request (slots may be full or already processed).' });
        return;
      }

      if (updated.acceptedCount >= updated.spotsNeeded) {
        const closedFull = await GroundChallenge.findByIdAndUpdate(
          updated._id,
          { $set: { status: 'FULL' } },
          { new: true }
        ).lean();
        if (closedFull) updated = closedFull;
      }

      void notifyUser({
        userId: reqObjId,
        type: 'SYSTEM',
        title: `Request Accepted · ${updated.sport}`,
        message: `You are confirmed for ${
          updated.groundName || updated.locationLabel || updated.city || 'the ground'
        } (${updated.timeWindow}).`,
        entityType: 'ground_challenge',
        entityId: String(updated._id),
        link: '/grounds',
        dedupeKey: `ground-accept:${String(updated._id)}:${reqUserId}`,
        respectPreference: false,
      });

      res.json({ challenge: serializeChallenge(updated, userId) });
    } catch (err) {
      console.error('[grounds] PATCH request failed:', err);
      res.status(500).json({ error: 'Could not process request.' });
    }
  }
);

/**
 * PATCH /api/grounds/challenges/:id/close
 * Creator closes an opening.
 */
router.patch(
  '/grounds/challenges/:id/close',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.user!._id);
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ error: 'Invalid challenge ID.' });
        return;
      }
      const updated = await GroundChallenge.findOneAndUpdate(
        { _id: new mongoose.Types.ObjectId(id), createdBy: new mongoose.Types.ObjectId(userId) },
        { $set: { status: 'CLOSED' } },
        { new: true }
      ).lean();
      if (!updated) {
        res.status(404).json({ error: 'Opening not found or unauthorized.' });
        return;
      }
      res.json({ challenge: serializeChallenge(updated, userId) });
    } catch (err) {
      console.error('[grounds] PATCH close failed:', err);
      res.status(500).json({ error: 'Could not close opening.' });
    }
  }
);

export default router;

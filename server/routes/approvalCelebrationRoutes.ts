import { Router } from 'express';
import type { Response } from 'express';
import mongoose from 'mongoose';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.ts';
import { ApprovalCelebrationEvent } from '../models/ApprovalCelebrationEvent.ts';

const router = Router();

router.get(
  '/celebrations/pending',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const events = await ApprovalCelebrationEvent.find({
        userId: req.user!._id,
        status: 'pending',
      })
        .sort({ createdAt: 1 })
        .limit(20)
        .lean();

      res.json({
        celebrations: events.map((ev: any) => ({
          ...ev,
          id: ev._id.toString(),
        })),
      });
    } catch (err) {
      console.error('[Celebrations] Pending fetch error:', err);
      res.status(500).json({ message: 'Failed to load pending approval celebrations.' });
    }
  }
);

router.post(
  '/celebrations/:eventId/acknowledge',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { eventId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(eventId)) {
        res.status(400).json({ message: 'Invalid celebration event ID.' });
        return;
      }

      const event = await ApprovalCelebrationEvent.findById(eventId);
      if (!event) {
        res.status(404).json({ message: 'Celebration event not found.' });
        return;
      }

      if (event.userId.toString() !== req.user!._id.toString()) {
        res.status(403).json({ message: 'Forbidden: Cannot acknowledge another user celebration.' });
        return;
      }

      if (event.status !== 'seen') {
        event.status = 'seen';
        event.seenAt = new Date();
        await event.save();
      }

      res.json({
        ok: true,
        celebration: {
          ...event.toObject(),
          id: event._id.toString(),
        },
      });
    } catch (err) {
      console.error('[Celebrations] Acknowledge error:', err);
      res.status(500).json({ message: 'Failed to acknowledge celebration.' });
    }
  }
);

export default router;

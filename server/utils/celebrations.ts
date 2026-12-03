import mongoose from 'mongoose';
import {
  ApprovalCelebrationEvent,
  type CelebrationEntityType,
} from '../models/ApprovalCelebrationEvent.ts';
import { emitUserCelebration } from '../socket/index.ts';
import { notifyUser } from './notifications.ts';

function buildCelebrationCopy(params: {
  entityType: CelebrationEntityType;
  entityName: string;
  uniquePlayerId?: string;
}): { title: string; message: string; ctaLabel: string } {
  switch (params.entityType) {
    case 'player':
      return {
        title: 'Congratulations! Your Player Profile Is Verified',
        message: params.uniquePlayerId
          ? `Your official MaidanLive Player ID (${params.uniquePlayerId}) is now active. Share your verified player profile across teams and tournaments.`
          : 'Your official MaidanLive Player ID is now active. Share your verified player profile across teams and tournaments.',
        ctaLabel: 'Go to My Player Profile',
      };
    case 'team':
      return {
        title: 'Congratulations! Your Team Has Been Approved',
        message: `${params.entityName} is now officially registered and ready on MaidanLive.`,
        ctaLabel: 'View My Team',
      };
    case 'tournament':
      return {
        title: 'Congratulations! Your Tournament Is Approved',
        message: `${params.entityName} is approved and live on MaidanLive. Teams can now explore and register.`,
        ctaLabel: 'View Tournament',
      };
    case 'academy':
      return {
        title: 'Congratulations! Your Sports Academy Is Live',
        message: `${params.entityName} is verified and published in the MaidanLive Academy Directory.`,
        ctaLabel: 'View My Academy',
      };
  }
}

export async function triggerApprovalCelebration(params: {
  userId: mongoose.Types.ObjectId | string;
  entityType: CelebrationEntityType;
  entityId: string;
  entityName: string;
  approvalCycle: number;
  targetRoute: string;
  uniquePlayerId?: string;
  metadata?: Record<string, unknown>;
  skipNotification?: boolean;
}): Promise<any | null> {
  try {
    const uid = params.userId?.toString();
    if (!uid || !mongoose.Types.ObjectId.isValid(uid)) return null;

    const cycle = Math.max(1, Number(params.approvalCycle || 1));
    const dedupeKey = `${uid}:${params.entityType}:${params.entityId}:cycle:${cycle}`;
    const copy = buildCelebrationCopy({
      entityType: params.entityType,
      entityName: params.entityName,
      uniquePlayerId: params.uniquePlayerId,
    });

    const existing = await ApprovalCelebrationEvent.findOne({ dedupeKey }).lean();
    if (existing) {
      return existing;
    }

    const created = await ApprovalCelebrationEvent.create({
      userId: new mongoose.Types.ObjectId(uid),
      entityType: params.entityType,
      entityId: String(params.entityId),
      entityName: String(params.entityName || '').slice(0, 180),
      title: copy.title,
      message: copy.message,
      ctaLabel: copy.ctaLabel,
      targetRoute: params.targetRoute,
      status: 'pending',
      dedupeKey,
      approvalCycle: cycle,
      approvedAt: new Date(),
      seenAt: null,
      metadata: {
        ...(params.metadata || {}),
        ...(params.uniquePlayerId ? { uniquePlayerId: params.uniquePlayerId } : {}),
      },
    });

    const payload = {
      ...created.toObject(),
      id: created._id.toString(),
    };

    emitUserCelebration(uid, payload);

    if (!params.skipNotification) {
      await notifyUser({
        userId: uid,
        type: 'APPROVAL_CELEBRATION',
        title: copy.title,
        message: copy.message,
        entityType:
          params.entityType === 'player'
            ? 'PlayerProfile'
            : params.entityType === 'academy'
              ? 'Academy'
              : params.entityType === 'team'
                ? 'Team'
                : 'Tournament',
        entityId: String(params.entityId),
        link: params.targetRoute,
        dedupeKey: `notif-${dedupeKey}`,
        metadata: {
          celebrationEventId: created._id.toString(),
          celebrationEntityType: params.entityType,
          targetRoute: params.targetRoute,
          ...(params.uniquePlayerId ? { uniquePlayerId: params.uniquePlayerId } : {}),
        },
      });
    }

    return payload;
  } catch (err) {
    console.error('[Celebrations] triggerApprovalCelebration error:', err);
    return null;
  }
}

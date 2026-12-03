import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type CelebrationEntityType = 'player' | 'team' | 'tournament' | 'academy';
export type CelebrationStatus = 'pending' | 'seen';

export interface IApprovalCelebrationEvent extends Document {
  userId: mongoose.Types.ObjectId;
  entityType: CelebrationEntityType;
  entityId: string;
  entityName: string;
  title: string;
  message: string;
  ctaLabel: string;
  targetRoute: string;
  status: CelebrationStatus;
  dedupeKey: string;
  approvalCycle: number;
  approvedAt: Date;
  seenAt?: Date | null;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const approvalCelebrationEventSchema = new Schema<IApprovalCelebrationEvent>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    entityType: {
      type: String,
      enum: ['player', 'team', 'tournament', 'academy'],
      required: true,
      index: true,
    },
    entityId: { type: String, required: true, trim: true, index: true },
    entityName: { type: String, required: true, trim: true, maxlength: 180 },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 450 },
    ctaLabel: { type: String, required: true, trim: true, maxlength: 80 },
    targetRoute: { type: String, required: true, trim: true, maxlength: 260 },
    status: {
      type: String,
      enum: ['pending', 'seen'],
      default: 'pending',
      index: true,
    },
    dedupeKey: { type: String, required: true, trim: true, unique: true },
    approvalCycle: { type: Number, default: 1, min: 1 },
    approvedAt: { type: Date, default: Date.now },
    seenAt: { type: Date, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

approvalCelebrationEventSchema.index({ userId: 1, status: 1, createdAt: 1 });

const MongooseApprovalCelebrationEvent = mongoose.model<IApprovalCelebrationEvent>(
  'ApprovalCelebrationEvent',
  approvalCelebrationEventSchema
);
export const ApprovalCelebrationEvent = createDualModel<IApprovalCelebrationEvent>(
  'approvalcelebrationevents',
  MongooseApprovalCelebrationEvent
);

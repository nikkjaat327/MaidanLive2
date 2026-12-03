import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type VerificationAuditEntityType =
  | 'PLAYER_PROFILE'
  | 'PLAYER_ACHIEVEMENT'
  | 'ACADEMY'
  | 'TOURNAMENT_ORGANISER'
  | 'TEAM'
  | 'RESTRICTED_DOC';

export interface IVerificationAuditLog extends Document {
  entityType: VerificationAuditEntityType;
  entityId: string;
  action: string;
  actorUserId: mongoose.Types.ObjectId;
  actorName: string;
  actorRole: string;
  previousStatus: string;
  newStatus: string;
  remarks: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const verificationAuditLogSchema = new Schema<IVerificationAuditLog>(
  {
    entityType: {
      type: String,
      enum: [
        'PLAYER_PROFILE',
        'PLAYER_ACHIEVEMENT',
        'ACADEMY',
        'TOURNAMENT_ORGANISER',
        'TEAM',
        'RESTRICTED_DOC',
      ],
      required: true,
      index: true,
    },
    entityId: { type: String, required: true, trim: true, index: true },
    action: { type: String, required: true, trim: true, maxlength: 120, index: true },
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actorName: { type: String, required: true, trim: true, maxlength: 140 },
    actorRole: { type: String, required: true, trim: true, maxlength: 60 },
    previousStatus: { type: String, trim: true, default: '', maxlength: 60 },
    newStatus: { type: String, trim: true, default: '', maxlength: 60 },
    remarks: { type: String, trim: true, default: '', maxlength: 500 },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

verificationAuditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });

const MongooseVerificationAuditLog = mongoose.model<IVerificationAuditLog>(
  'VerificationAuditLog',
  verificationAuditLogSchema
);
export const VerificationAuditLog = createDualModel<IVerificationAuditLog>(
  'verificationauditlogs',
  MongooseVerificationAuditLog
);

export async function recordVerificationAudit(params: {
  entityType: VerificationAuditEntityType;
  entityId: string;
  action: string;
  actor: { _id: any; name: string; role: string };
  previousStatus?: string;
  newStatus?: string;
  remarks?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await VerificationAuditLog.create({
      entityType: params.entityType,
      entityId: String(params.entityId),
      action: params.action,
      actorUserId: params.actor._id,
      actorName: params.actor.name || 'Admin',
      actorRole: params.actor.role || 'ADMIN',
      previousStatus: params.previousStatus || '',
      newStatus: params.newStatus || '',
      remarks: params.remarks || '',
      metadata: params.metadata || {},
    });
  } catch (err) {
    console.warn('[VerificationAudit] Log write warning:', err);
  }
}

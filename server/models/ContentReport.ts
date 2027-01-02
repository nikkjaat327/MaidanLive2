import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type ReportTargetType =
  | 'post'
  | 'comment'
  | 'reel'
  | 'reel_comment'
  | 'huddle'
  | 'user'
  | 'direct_message'
  | 'team_invite';

export type ReportReason =
  | 'SPAM'
  | 'HARASSMENT'
  | 'HATE_SPEECH'
  | 'INAPPROPRIATE_MEDIA'
  | 'IMPERSONATION'
  | 'SCAM'
  | 'OTHER';

export type ReportStatus = 'OPEN' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED';

export interface IContentReport extends Document {
  reporterUserId: mongoose.Types.ObjectId;
  targetType: ReportTargetType;
  targetId: string;
  reportedUserId?: mongoose.Types.ObjectId | null;
  reason: ReportReason;
  details: string;
  contextSnapshot: Record<string, unknown>;
  status: ReportStatus;
  actionTaken: string;
  adminNotes: string;
  reviewedBy?: mongoose.Types.ObjectId | null;
  reviewedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const contentReportSchema = new Schema<IContentReport>(
  {
    reporterUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetType: {
      type: String,
      enum: ['post', 'comment', 'reel', 'reel_comment', 'huddle', 'user', 'direct_message', 'team_invite'],
      required: true,
      index: true,
    },
    targetId: { type: String, required: true, trim: true, index: true },
    reportedUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    reason: {
      type: String,
      enum: [
        'SPAM',
        'HARASSMENT',
        'HATE_SPEECH',
        'INAPPROPRIATE_MEDIA',
        'IMPERSONATION',
        'SCAM',
        'OTHER',
      ],
      required: true,
    },
    details: { type: String, trim: true, default: '', maxlength: 600 },
    contextSnapshot: { type: Schema.Types.Mixed, default: {} },
    status: {
      type: String,
      enum: ['OPEN', 'REVIEWED', 'RESOLVED', 'DISMISSED'],
      default: 'OPEN',
      index: true,
    },
    actionTaken: { type: String, trim: true, default: '' },
    adminNotes: { type: String, trim: true, default: '', maxlength: 500 },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

contentReportSchema.index({ status: 1, createdAt: -1 });

const MongooseContentReport = mongoose.model<IContentReport>('ContentReport', contentReportSchema);
export const ContentReport = createDualModel<IContentReport>(
  'contentreports',
  MongooseContentReport
);

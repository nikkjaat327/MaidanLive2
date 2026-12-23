import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type AcademyAffiliationMode = 'SINGLE' | 'MULTIPLE';

export interface ISecurityPolicy extends Document {
  key: string;
  enforceAdmin2FA: boolean;
  maxFailedLoginAttempts: number;
  lockoutMinutes: number;
  providerSwitchGraceSeconds: number;
  requirePlayerAdminApproval: boolean;
  academyAffiliationMode: AcademyAffiliationMode;
  lastPlayerSeq: number;
  retiredUniquePlayerIds: string[];
  vapidPublicKey?: string;
  vapidPrivateKey?: string;
  splashImageUrl?: string;
  splashDurationMs?: number;
  updatedBy?: mongoose.Types.ObjectId | null;
  updatedByName: string;
  createdAt: Date;
  updatedAt: Date;
}

const securityPolicySchema = new Schema<ISecurityPolicy>(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    enforceAdmin2FA: { type: Boolean, default: false },
    maxFailedLoginAttempts: { type: Number, default: 5, min: 3, max: 20 },
    lockoutMinutes: { type: Number, default: 15, min: 1, max: 1440 },
    providerSwitchGraceSeconds: { type: Number, default: 15, min: 5, max: 120 },
    requirePlayerAdminApproval: { type: Boolean, default: false },
    academyAffiliationMode: {
      type: String,
      enum: ['SINGLE', 'MULTIPLE'],
      default: 'MULTIPLE',
    },
    lastPlayerSeq: { type: Number, default: 0, min: 0 },
    retiredUniquePlayerIds: { type: [String], default: [] },
    vapidPublicKey: { type: String, trim: true, default: '' },
    vapidPrivateKey: { type: String, trim: true, default: '' },
    splashImageUrl: { type: String, trim: true, default: '' },
    splashDurationMs: { type: Number, default: 4000, min: 500, max: 15000 },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    updatedByName: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

const MongooseSecurityPolicy = mongoose.model<ISecurityPolicy>(
  'SecurityPolicy',
  securityPolicySchema
);
export const SecurityPolicy = createDualModel<ISecurityPolicy>(
  'securitypolicies',
  MongooseSecurityPolicy
);

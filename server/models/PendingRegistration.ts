import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export interface IPendingRegistration extends Document {
  verificationTokenHash: string;
  name: string;
  username: string;
  usernameNormalized: string;
  email: string;
  phone: string;
  phoneNormalized?: string;
  passwordHash: string;
  favoriteSport: string;
  city: string;
  requireEmailOtp: boolean;
  requireMobileOtp: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  emailOtpHash: string;
  emailOtpExpiresAt?: Date | null;
  emailOtpAttempts: number;
  emailLastSentAt?: Date | null;
  mobileVerificationSessionId: string;
  mobileOtpExpiresAt?: Date | null;
  mobileOtpAttempts: number;
  mobileLastSentAt?: Date | null;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const pendingRegistrationSchema = new Schema<IPendingRegistration>(
  {
    verificationTokenHash: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    username: { type: String, required: true, trim: true, lowercase: true, maxlength: 30 },
    usernameNormalized: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 30,
      index: true,
    },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160, index: true },
    phone: { type: String, trim: true, default: '' },
    phoneNormalized: { type: String, trim: true, sparse: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    favoriteSport: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    requireEmailOtp: { type: Boolean, default: false },
    requireMobileOtp: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
    phoneVerified: { type: Boolean, default: false },
    emailOtpHash: { type: String, default: '', select: false },
    emailOtpExpiresAt: { type: Date, default: null },
    emailOtpAttempts: { type: Number, default: 0, min: 0 },
    emailLastSentAt: { type: Date, default: null },
    mobileVerificationSessionId: { type: String, default: '', select: false },
    mobileOtpExpiresAt: { type: Date, default: null },
    mobileOtpAttempts: { type: Number, default: 0, min: 0 },
    mobileLastSentAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

pendingRegistrationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const MongoosePendingRegistration = mongoose.model<IPendingRegistration>(
  'PendingRegistration',
  pendingRegistrationSchema
);

export const PendingRegistration = createDualModel<IPendingRegistration>(
  'pendingregistrations',
  MongoosePendingRegistration
);

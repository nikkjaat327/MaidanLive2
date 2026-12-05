import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export interface IPushSubscription extends Document {
  userId: mongoose.Types.ObjectId;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  platform: 'web' | 'android';
  deviceToken: string;
  userAgent: string;
  lastSuccessAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const pushSubscriptionSchema = new Schema<IPushSubscription>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    endpoint: { type: String, required: true, trim: true, unique: true, index: true },
    keys: {
      p256dh: { type: String, default: '' },
      auth: { type: String, default: '' },
    },
    platform: { type: String, enum: ['web', 'android'], default: 'web', index: true },
    deviceToken: { type: String, trim: true, default: '' },
    userAgent: { type: String, trim: true, default: '', maxlength: 300 },
    lastSuccessAt: { type: Date, default: null },
  },
  { timestamps: true }
);

pushSubscriptionSchema.index({ userId: 1, platform: 1 });

const MongoosePushSubscription = mongoose.model<IPushSubscription>(
  'PushSubscription',
  pushSubscriptionSchema
);
export const PushSubscription = createDualModel<IPushSubscription>(
  'pushsubscriptions',
  MongoosePushSubscription
);

import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type FollowStatus = 'ACCEPTED' | 'PENDING' | 'REJECTED' | 'CANCELLED';

export interface IUserFollow extends Document {
  followerUserId: mongoose.Types.ObjectId;
  followingUserId: mongoose.Types.ObjectId;
  status: FollowStatus;
  respondedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userFollowSchema = new Schema<IUserFollow>(
  {
    followerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    followingUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['ACCEPTED', 'PENDING', 'REJECTED', 'CANCELLED'],
      default: 'ACCEPTED',
      index: true,
    },
    respondedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userFollowSchema.index({ followerUserId: 1, followingUserId: 1 }, { unique: true });
userFollowSchema.index({ followingUserId: 1, status: 1 });
userFollowSchema.index({ followingUserId: 1, status: 1, createdAt: -1 });
userFollowSchema.index({ followerUserId: 1, status: 1 });

const MongooseUserFollow = mongoose.model<IUserFollow>('UserFollow', userFollowSchema);
export const UserFollow = createDualModel<IUserFollow>('userfollows', MongooseUserFollow);

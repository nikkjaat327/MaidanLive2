import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export interface ITeamBlock extends Document {
  teamId: mongoose.Types.ObjectId;
  blockedUserId: mongoose.Types.ObjectId;
  blockedByUserId: mongoose.Types.ObjectId;
  reason: string;
  isActive: boolean;
  unblockedByUserId?: mongoose.Types.ObjectId | null;
  unblockedAt?: Date | null;
  unblockReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const teamBlockSchema = new Schema<ITeamBlock>(
  {
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true, index: true },
    blockedUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    blockedByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true, trim: true, maxlength: 300 },
    isActive: { type: Boolean, default: true, index: true },
    unblockedByUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    unblockedAt: { type: Date, default: null },
    unblockReason: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true }
);

teamBlockSchema.index({ teamId: 1, blockedUserId: 1 }, { unique: true });

const MongooseTeamBlock = mongoose.model<ITeamBlock>('TeamBlock', teamBlockSchema);
export const TeamBlock = createDualModel<ITeamBlock>('teamblocks', MongooseTeamBlock);

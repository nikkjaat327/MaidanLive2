import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type TeamRsvpStatus = 'IN' | 'OUT' | 'MAYBE';

export interface ITeamMatchRsvp extends Document {
  teamId: mongoose.Types.ObjectId;
  fixtureKey: string;
  fixtureTitle: string;
  matchDate?: Date | null;
  venue: string;
  userId: mongoose.Types.ObjectId;
  userName: string;
  status: TeamRsvpStatus;
  note: string;
  updatedAt: Date;
  createdAt: Date;
}

const teamMatchRsvpSchema = new Schema<ITeamMatchRsvp>(
  {
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true, index: true },
    fixtureKey: { type: String, required: true, trim: true, maxlength: 100 },
    fixtureTitle: { type: String, trim: true, maxlength: 140, default: 'Upcoming Match' },
    matchDate: { type: Date, default: null },
    venue: { type: String, trim: true, maxlength: 140, default: '' },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userName: { type: String, trim: true, maxlength: 100, default: 'Player' },
    status: {
      type: String,
      enum: ['IN', 'OUT', 'MAYBE'],
      required: true,
      default: 'IN',
    },
    note: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

teamMatchRsvpSchema.index({ teamId: 1, fixtureKey: 1, userId: 1 }, { unique: true });

const MongooseTeamMatchRsvp = mongoose.model<ITeamMatchRsvp>('TeamMatchRsvp', teamMatchRsvpSchema);
export const TeamMatchRsvp = createDualModel<ITeamMatchRsvp>('teammatchrsvps', MongooseTeamMatchRsvp);

export interface ITeamFeeEntry {
  userId: mongoose.Types.ObjectId;
  userName: string;
  amount: number;
  status: 'PENDING' | 'PAID';
  paidAt?: Date | null;
  note: string;
}

export interface ITeamFeeCycle extends Document {
  teamId: mongoose.Types.ObjectId;
  title: string;
  amountPerPlayer: number;
  dueDate?: Date | null;
  createdBy: mongoose.Types.ObjectId;
  entries: ITeamFeeEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const teamFeeEntrySchema = new Schema<ITeamFeeEntry>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, trim: true, maxlength: 100, default: 'Player' },
    amount: { type: Number, required: true, min: 0, max: 1000000 },
    status: { type: String, enum: ['PENDING', 'PAID'], default: 'PENDING' },
    paidAt: { type: Date, default: null },
    note: { type: String, trim: true, maxlength: 160, default: '' },
  },
  { _id: false }
);

const teamFeeCycleSchema = new Schema<ITeamFeeCycle>(
  {
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    amountPerPlayer: { type: Number, required: true, min: 1, max: 1000000 },
    dueDate: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    entries: { type: [teamFeeEntrySchema], default: [] },
  },
  { timestamps: true }
);

teamFeeCycleSchema.index({ teamId: 1, createdAt: -1 });

const MongooseTeamFeeCycle = mongoose.model<ITeamFeeCycle>('TeamFeeCycle', teamFeeCycleSchema);
export const TeamFeeCycle = createDualModel<ITeamFeeCycle>('teamfeecycles', MongooseTeamFeeCycle);

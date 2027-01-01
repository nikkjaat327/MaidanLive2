import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export interface ITrialSlotBooking {
  userId: mongoose.Types.ObjectId;
  playerName: string;
  contactPhone: string;
  ageGroup: string;
  bookedAt: Date;
}

export interface IAcademyTrialSlot extends Document {
  academyId: mongoose.Types.ObjectId;
  sport: string;
  batchLabel: string;
  slotDate: Date;
  timeWindow: string;
  coachName: string;
  maxSeats: number;
  bookedCount: number;
  feeAmount: number;
  status: 'OPEN' | 'CLOSED';
  bookings: ITrialSlotBooking[];
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const trialBookingSchema = new Schema<ITrialSlotBooking>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    playerName: { type: String, required: true, trim: true, maxlength: 100 },
    contactPhone: { type: String, trim: true, maxlength: 30, default: '' },
    ageGroup: { type: String, trim: true, maxlength: 40, default: '' },
    bookedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const academyTrialSlotSchema = new Schema<IAcademyTrialSlot>(
  {
    academyId: { type: Schema.Types.ObjectId, ref: 'Academy', required: true, index: true },
    sport: { type: String, required: true, trim: true, maxlength: 60 },
    batchLabel: { type: String, trim: true, maxlength: 80, default: 'Open Trial' },
    slotDate: { type: Date, required: true, index: true },
    timeWindow: { type: String, required: true, trim: true, maxlength: 60 },
    coachName: { type: String, trim: true, maxlength: 100, default: '' },
    maxSeats: { type: Number, required: true, min: 1, max: 200 },
    bookedCount: { type: Number, default: 0, min: 0 },
    feeAmount: { type: Number, default: 0, min: 0, max: 100000 },
    status: { type: String, enum: ['OPEN', 'CLOSED'], default: 'OPEN' },
    bookings: { type: [trialBookingSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

academyTrialSlotSchema.index({ academyId: 1, slotDate: 1 });

const MongooseAcademyTrialSlot = mongoose.model<IAcademyTrialSlot>(
  'AcademyTrialSlot',
  academyTrialSlotSchema
);
export const AcademyTrialSlot = createDualModel<IAcademyTrialSlot>(
  'academytrialslots',
  MongooseAcademyTrialSlot
);

export interface IAcademyReportCard extends Document {
  academyId: mongoose.Types.ObjectId;
  academyName: string;
  studentUserId: mongoose.Types.ObjectId;
  studentName: string;
  coachUserId: mongoose.Types.ObjectId;
  coachName: string;
  sport: string;
  termLabel: string;
  scores: {
    fitness: number;
    technique: number;
    discipline: number;
    matchSense: number;
    overall: number;
  };
  strengths: string[];
  focusAreas: string[];
  coachNote: string;
  createdAt: Date;
  updatedAt: Date;
}

const academyReportCardSchema = new Schema<IAcademyReportCard>(
  {
    academyId: { type: Schema.Types.ObjectId, ref: 'Academy', required: true, index: true },
    academyName: { type: String, trim: true, maxlength: 140, default: '' },
    studentUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    studentName: { type: String, required: true, trim: true, maxlength: 100 },
    coachUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    coachName: { type: String, trim: true, maxlength: 100, default: 'Coach' },
    sport: { type: String, required: true, trim: true, maxlength: 60 },
    termLabel: { type: String, required: true, trim: true, maxlength: 60 },
    scores: {
      fitness: { type: Number, required: true, min: 1, max: 10 },
      technique: { type: Number, required: true, min: 1, max: 10 },
      discipline: { type: Number, required: true, min: 1, max: 10 },
      matchSense: { type: Number, required: true, min: 1, max: 10 },
      overall: { type: Number, required: true, min: 1, max: 10 },
    },
    strengths: { type: [String], default: [] },
    focusAreas: { type: [String], default: [] },
    coachNote: { type: String, trim: true, maxlength: 600, default: '' },
  },
  { timestamps: true }
);

academyReportCardSchema.index({ studentUserId: 1, createdAt: -1 });
academyReportCardSchema.index({ academyId: 1, createdAt: -1 });

const MongooseAcademyReportCard = mongoose.model<IAcademyReportCard>(
  'AcademyReportCard',
  academyReportCardSchema
);
export const AcademyReportCard = createDualModel<IAcademyReportCard>(
  'academyreportcards',
  MongooseAcademyReportCard
);

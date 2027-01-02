import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type ChallengePostType = 'OPPONENT_WANTED' | 'NEED_PLAYERS';
export type ChallengeStatus = 'OPEN' | 'FULL' | 'CLOSED';
export type ChallengeRequestStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED';

export interface IChallengeRequest {
  userId: mongoose.Types.ObjectId;
  userName: string;
  teamName: string;
  message: string;
  status: ChallengeRequestStatus;
  createdAt: Date;
}

export interface IGroundChallenge extends Document {
  postType: ChallengePostType;
  createdBy: mongoose.Types.ObjectId;
  creatorName: string;
  teamId?: mongoose.Types.ObjectId | null;
  teamName: string;
  sport: string;
  city?: string;
  groundName?: string;
  locationLabel?: string;
  latitude?: number | null;
  longitude?: number | null;
  matchDate: Date;
  timeWindow: string;
  skillLevel: 'OPEN' | 'CASUAL' | 'INTERMEDIATE' | 'COMPETITIVE';
  surfaceType?: 'TURF' | 'MAT' | 'GRASS' | 'CONCRETE' | 'INDOOR' | 'OTHER';
  hasFloodlights?: boolean;
  feePerPlayer?: number;
  availabilityTag?: 'AVAILABLE_NOW' | 'FILLING_FAST' | 'BOOKED';
  spotsNeeded: number;
  acceptedCount: number;
  notes: string;
  status: ChallengeStatus;
  requests: IChallengeRequest[];
  createdAt: Date;
  updatedAt: Date;
}

const challengeRequestSchema = new Schema<IChallengeRequest>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, required: true, trim: true, maxlength: 100 },
    teamName: { type: String, trim: true, maxlength: 100, default: '' },
    message: { type: String, trim: true, maxlength: 240, default: '' },
    status: {
      type: String,
      enum: ['PENDING', 'ACCEPTED', 'DECLINED'],
      default: 'PENDING',
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const groundChallengeSchema = new Schema<IGroundChallenge>(
  {
    postType: {
      type: String,
      enum: ['OPPONENT_WANTED', 'NEED_PLAYERS'],
      required: true,
      index: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    creatorName: { type: String, trim: true, maxlength: 100, default: 'Captain' },
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', default: null },
    teamName: { type: String, trim: true, maxlength: 120, default: '' },
    sport: { type: String, required: true, trim: true, maxlength: 60, index: true },
    city: { type: String, required: false, trim: true, maxlength: 80, default: '', index: true },
    groundName: { type: String, required: false, trim: true, maxlength: 140, default: '' },
    locationLabel: { type: String, trim: true, maxlength: 180, default: '' },
    latitude: { type: Number, default: null, min: -90, max: 90 },
    longitude: { type: Number, default: null, min: -180, max: 180 },
    matchDate: { type: Date, required: true, index: true },
    timeWindow: { type: String, required: true, trim: true, maxlength: 60 },
    skillLevel: {
      type: String,
      enum: ['OPEN', 'CASUAL', 'INTERMEDIATE', 'COMPETITIVE'],
      default: 'OPEN',
    },
    surfaceType: {
      type: String,
      enum: ['TURF', 'MAT', 'GRASS', 'CONCRETE', 'INDOOR', 'OTHER'],
      default: 'TURF',
    },
    hasFloodlights: { type: Boolean, default: false },
    feePerPlayer: { type: Number, default: 0, min: 0, max: 50000 },
    availabilityTag: {
      type: String,
      enum: ['AVAILABLE_NOW', 'FILLING_FAST', 'BOOKED'],
      default: 'AVAILABLE_NOW',
    },
    spotsNeeded: { type: Number, required: true, min: 1, max: 30, default: 1 },
    acceptedCount: { type: Number, default: 0, min: 0 },
    notes: { type: String, trim: true, maxlength: 400, default: '' },
    status: {
      type: String,
      enum: ['OPEN', 'FULL', 'CLOSED'],
      default: 'OPEN',
      index: true,
    },
    requests: { type: [challengeRequestSchema], default: [] },
  },
  { timestamps: true }
);

groundChallengeSchema.index({ status: 1, city: 1, matchDate: 1 });

const MongooseGroundChallenge = mongoose.model<IGroundChallenge>(
  'GroundChallenge',
  groundChallengeSchema
);
export const GroundChallenge = createDualModel<IGroundChallenge>(
  'groundchallenges',
  MongooseGroundChallenge
);

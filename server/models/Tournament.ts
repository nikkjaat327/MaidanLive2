import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import type { SportType } from './LiveStream.ts';
import { createDualModel } from '../db/dualModel.ts';

export type TournamentFormat = 'KNOCKOUT' | 'LEAGUE' | 'GROUP_STAGE' | 'GROUP_KNOCKOUT';
export type TournamentPaymentMode = 'NONE' | 'ENTRY_FEE' | 'SECURITY_DEPOSIT';

export interface ITournamentPosition {
  rank: number;
  label: string;
  teamId?: mongoose.Types.ObjectId | null;
  teamName: string;
  prizeNote?: string;
}

export interface ITournamentBestPlayer {
  mode: 'NONE' | 'PLAYER' | 'MANUAL';
  playerId?: mongoose.Types.ObjectId | null;
  playerName: string;
  teamId?: mongoose.Types.ObjectId | null;
  teamName?: string;
  title?: string;
  performanceNote?: string;
}

export interface ITournamentCustomAwardField {
  id: string;
  label: string;
  value: string;
}

export interface ITournamentPrizeTier {
  amount?: string;
  label?: string;
}

export interface ITournamentPrizes {
  first?: ITournamentPrizeTier;
  second?: ITournamentPrizeTier;
  third?: ITournamentPrizeTier;
}

export type TournamentApprovalStatus =
  | 'APPROVED'
  | 'PENDING_VERIFICATION'
  | 'UNDER_REVIEW'
  | 'REJECTED';
export type TournamentStatusOverrideMode = 'AUTO' | 'MANUAL';

export interface ITournamentStatusHistoryItem {
  status: 'UPCOMING' | 'ONGOING' | 'COMPLETED';
  mode: TournamentStatusOverrideMode;
  reason: string;
  actorId?: mongoose.Types.ObjectId | null;
  actorName: string;
  changedAt: Date;
}
export type TournamentCreationFeePaymentStatus =
  | 'NOT_REQUIRED'
  | 'PENDING'
  | 'PROOF_SUBMITTED'
  | 'VERIFIED'
  | 'REJECTED';
export type TournamentCreationFeeRefundStatus =
  | 'NOT_APPLICABLE'
  | 'HELD'
  | 'REFUND_INITIATED'
  | 'REFUNDED';

export interface ITournament extends Document {
  name: string;
  sportType: SportType;
  format: TournamentFormat;
  logoUrl: string;
  galleryImages?: string[];
  location: string;
  googleMapsUrl: string;
  latitude?: number | null;
  longitude?: number | null;
  venueId?: mongoose.Types.ObjectId | null;
  startDate?: Date | null;
  endDate?: Date | null;
  status: 'UPCOMING' | 'ONGOING' | 'COMPLETED';
  statusOverrideMode?: TournamentStatusOverrideMode;
  statusOverrideReason?: string;
  statusChangedBy?: mongoose.Types.ObjectId | null;
  statusChangedByName?: string;
  statusChangedAt?: Date | null;
  statusHistory?: ITournamentStatusHistoryItem[];
  description: string;
  rules: string;
  volleyballRules?: Record<string, unknown> | null;
  prizeMoney: string;
  prizes?: ITournamentPrizes;
  registrationOpen: boolean;
  paymentMode: TournamentPaymentMode;
  registrationFee: number;
  securityDepositAmount: number;
  refundPolicy: string;
  paymentInstructions: string;
  groupCount: number;
  qualificationRules: string;
  organizerName: string;
  season: string;
  isPublished: boolean;
  approvalStatus: TournamentApprovalStatus;
  isSubmittedByUser: boolean;
  applicantUserId?: mongoose.Types.ObjectId | null;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  aadhaarInputMode: 'UPLOAD' | 'LINK' | '';
  aadhaarDocFileId?: mongoose.Types.ObjectId | null;
  aadhaarDocMeta?: Record<string, any> | null;
  aadhaarDriveLink: string;
  creationFeeAmount: number;
  creationFeeCurrency: string;
  creationFeeRefundable: boolean;
  creationFeePaymentStatus: TournamentCreationFeePaymentStatus;
  creationFeeRefundStatus: TournamentCreationFeeRefundStatus;
  creationFeeProofFileId?: mongoose.Types.ObjectId | null;
  creationFeeProofMeta?: Record<string, any> | null;
  creationFeeProofLink: string;
  creationFeePaymentRef: string;
  reviewedBy?: mongoose.Types.ObjectId | null;
  reviewedByName: string;
  reviewedAt?: Date | null;
  rejectionReason: string;
  reviewNotes?: string;
  hasUnverifiedUpdates?: boolean;
  lastUpdatedFields?: Array<Record<string, unknown>>;
  lastUpdatedAt?: Date | null;
  postApprovalEditCount?: number;
  hasPendingPostApprovalEdit?: boolean;
  pendingUpdates?: Record<string, any> | null;
  followersCount?: number;
  teamIds: mongoose.Types.ObjectId[];
  positions: ITournamentPosition[];
  bestPlayer?: ITournamentBestPlayer | null;
  customAwardFields: ITournamentCustomAwardField[];
  requireRosterApproval?: boolean;
  rosterLocked?: boolean;
  rosterLockedAt?: Date | null;
  rosterLockedBy?: mongoose.Types.ObjectId | null;
  rosterLockHistory?: Array<{
    action: 'LOCKED' | 'UNLOCKED' | 'TOURNAMENT_LOCKED' | 'TOURNAMENT_UNLOCKED' | 'PLAYER_REPLACED';
    actorId?: mongoose.Types.ObjectId | null;
    actorName: string;
    timestamp: Date;
    reason: string;
    registrationId?: string;
    metadata?: Record<string, unknown>;
  }>;
  createdBy: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const prizeTierSchema = new Schema(
  {
    amount: { type: String, trim: true, default: '', maxlength: 80 },
    label: { type: String, trim: true, default: '', maxlength: 120 },
  },
  { _id: false }
);

const tournamentSchema = new Schema<ITournament>(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    sportType: {
      type: String,
      enum: ['Cricket', 'Kabaddi', 'Football', 'Volleyball', 'Other'],
      default: 'Cricket',
      index: true,
    },
    format: {
      type: String,
      enum: ['KNOCKOUT', 'LEAGUE', 'GROUP_STAGE', 'GROUP_KNOCKOUT'],
      default: 'LEAGUE',
    },
    logoUrl: { type: String, trim: true, default: '' },
    galleryImages: { type: [String], default: [] },
    location: { type: String, trim: true, default: '', maxlength: 160 },
    googleMapsUrl: { type: String, trim: true, default: '', maxlength: 600 },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    venueId: { type: Schema.Types.ObjectId, ref: 'Venue', default: null },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    status: {
      type: String,
      enum: ['UPCOMING', 'ONGOING', 'COMPLETED'],
      default: 'UPCOMING',
      index: true,
    },
    statusOverrideMode: {
      type: String,
      enum: ['AUTO', 'MANUAL'],
      default: 'AUTO',
    },
    statusOverrideReason: { type: String, trim: true, default: '', maxlength: 500 },
    statusChangedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    statusChangedByName: { type: String, trim: true, default: '', maxlength: 120 },
    statusChangedAt: { type: Date, default: null },
    statusHistory: [
      {
        status: { type: String, enum: ['UPCOMING', 'ONGOING', 'COMPLETED'], required: true },
        mode: { type: String, enum: ['AUTO', 'MANUAL'], default: 'AUTO' },
        reason: { type: String, trim: true, default: '', maxlength: 500 },
        actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
        actorName: { type: String, trim: true, default: '', maxlength: 120 },
        changedAt: { type: Date, default: Date.now },
      },
    ],
    description: { type: String, trim: true, default: '', maxlength: 1500 },
    rules: { type: String, trim: true, default: '', maxlength: 2000 },
    volleyballRules: { type: Schema.Types.Mixed, default: null },
    prizeMoney: { type: String, trim: true, default: '', maxlength: 120 },
    prizes: {
      type: {
        first: { type: prizeTierSchema, default: undefined },
        second: { type: prizeTierSchema, default: undefined },
        third: { type: prizeTierSchema, default: undefined },
      },
      default: undefined,
    },
    registrationOpen: { type: Boolean, default: true },
    requireRosterApproval: { type: Boolean, default: false },
    rosterLocked: { type: Boolean, default: false },
    rosterLockedAt: { type: Date, default: null },
    rosterLockedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    rosterLockHistory: [
      {
        action: { type: String, trim: true, required: true },
        actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
        actorName: { type: String, trim: true, default: '' },
        timestamp: { type: Date, default: Date.now },
        reason: { type: String, trim: true, default: '', maxlength: 500 },
        registrationId: { type: String, trim: true, default: '' },
        metadata: { type: Schema.Types.Mixed, default: {} },
      },
    ],
    paymentMode: {
      type: String,
      enum: ['NONE', 'ENTRY_FEE', 'SECURITY_DEPOSIT'],
      default: 'NONE',
    },
    registrationFee: { type: Number, default: 0, min: 0 },
    securityDepositAmount: { type: Number, default: 0, min: 0 },
    refundPolicy: { type: String, trim: true, default: '', maxlength: 600 },
    paymentInstructions: { type: String, trim: true, default: '', maxlength: 600 },
    groupCount: { type: Number, default: 2, min: 1, max: 8 },
    qualificationRules: { type: String, trim: true, default: '', maxlength: 400 },
    organizerName: { type: String, trim: true, default: '', maxlength: 120 },
    season: { type: String, trim: true, default: '', maxlength: 60 },
    isPublished: { type: Boolean, default: true, index: true },
    approvalStatus: {
      type: String,
      enum: ['APPROVED', 'PENDING_VERIFICATION', 'UNDER_REVIEW', 'REJECTED'],
      default: 'APPROVED',
      index: true,
    },
    isSubmittedByUser: { type: Boolean, default: false, index: true },
    applicantUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    applicantName: { type: String, trim: true, default: '', maxlength: 120 },
    applicantEmail: { type: String, trim: true, default: '', maxlength: 160, select: false },
    applicantPhone: { type: String, trim: true, default: '', maxlength: 30, select: false },
    aadhaarInputMode: {
      type: String,
      enum: ['UPLOAD', 'LINK', ''],
      default: '',
    },
    aadhaarDocFileId: { type: Schema.Types.ObjectId, ref: 'StoredFile', default: null, select: false },
    aadhaarDocMeta: { type: Schema.Types.Mixed, default: null, select: false },
    aadhaarDriveLink: { type: String, trim: true, default: '', maxlength: 600, select: false },
    creationFeeAmount: { type: Number, default: 0, min: 0 },
    creationFeeCurrency: { type: String, trim: true, default: 'INR', maxlength: 10 },
    creationFeeRefundable: { type: Boolean, default: false },
    creationFeePaymentStatus: {
      type: String,
      enum: ['NOT_REQUIRED', 'PENDING', 'PROOF_SUBMITTED', 'VERIFIED', 'REJECTED'],
      default: 'NOT_REQUIRED',
    },
    creationFeeRefundStatus: {
      type: String,
      enum: ['NOT_APPLICABLE', 'HELD', 'REFUND_INITIATED', 'REFUNDED'],
      default: 'NOT_APPLICABLE',
    },
    creationFeeProofFileId: { type: Schema.Types.ObjectId, ref: 'StoredFile', default: null, select: false },
    creationFeeProofMeta: { type: Schema.Types.Mixed, default: null, select: false },
    creationFeeProofLink: { type: String, trim: true, default: '', maxlength: 600, select: false },
    creationFeePaymentRef: { type: String, trim: true, default: '', maxlength: 200, select: false },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedByName: { type: String, trim: true, default: '', maxlength: 120 },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, default: '', maxlength: 500 },
    reviewNotes: { type: String, trim: true, default: '', maxlength: 500 },
    hasUnverifiedUpdates: { type: Boolean, default: false },
    lastUpdatedFields: { type: [Schema.Types.Mixed], default: [] },
    lastUpdatedAt: { type: Date, default: null },
    postApprovalEditCount: { type: Number, default: 0, min: 0 },
    hasPendingPostApprovalEdit: { type: Boolean, default: false, index: true },
    pendingUpdates: { type: Schema.Types.Mixed, default: null },
    followersCount: { type: Number, default: 0, min: 0 },
    teamIds: [{ type: Schema.Types.ObjectId, ref: 'Team' }],
    positions: [
      {
        rank: { type: Number, required: true, min: 1 },
        label: { type: String, trim: true, required: true, maxlength: 80 },
        teamId: { type: Schema.Types.ObjectId, ref: 'Team', default: null },
        teamName: { type: String, trim: true, default: '', maxlength: 140 },
        prizeNote: { type: String, trim: true, default: '', maxlength: 240 },
      },
    ],
    bestPlayer: {
      mode: { type: String, enum: ['NONE', 'PLAYER', 'MANUAL'], default: 'NONE' },
      playerId: { type: Schema.Types.ObjectId, ref: 'Player', default: null },
      playerName: { type: String, trim: true, default: '', maxlength: 140 },
      teamId: { type: Schema.Types.ObjectId, ref: 'Team', default: null },
      teamName: { type: String, trim: true, default: '', maxlength: 140 },
      title: { type: String, trim: true, default: 'Player of the Tournament', maxlength: 100 },
      performanceNote: { type: String, trim: true, default: '', maxlength: 240 },
    },
    customAwardFields: [
      {
        id: { type: String, trim: true, required: true, maxlength: 60 },
        label: { type: String, trim: true, required: true, maxlength: 100 },
        value: { type: String, trim: true, default: '', maxlength: 240 },
      },
    ],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

tournamentSchema.index({ isPublished: 1, approvalStatus: 1, status: 1 });

const MongooseTournament = mongoose.model<ITournament>('Tournament', tournamentSchema);
export const Tournament = createDualModel<ITournament>('tournaments', MongooseTournament);

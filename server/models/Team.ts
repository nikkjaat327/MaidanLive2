import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import type { SportType } from './LiveStream.ts';
import { createDualModel } from '../db/dualModel.ts';

export interface ITeamLineupSlot {
  slotKey: string;
  positionLabel: string;
  row: number;
  col: number;
  membershipId?: string;
  playerId?: string;
  playerName: string;
  jerseyNumber?: number | null;
  avatarUrl?: string;
  isCaptain?: boolean;
  isKeeper?: boolean;
}

export interface ITeamStartingLineup {
  formationLabel: string;
  updatedAt?: Date | null;
  updatedBy?: mongoose.Types.ObjectId | null;
  updatedByName?: string;
  slots: ITeamLineupSlot[];
}

export interface ITeam extends Document {
  name: string;
  shortName: string;
  logoUrl: string;
  sportType: SportType;
  city: string;
  captainName: string;
  bio: string;
  recruitingOpen: boolean;
  recruitingNote: string;
  recruitingRoles: string[];
  startingLineup?: ITeamStartingLineup | null;
  followersCount: number;
  tournamentId?: mongoose.Types.ObjectId | null;
  status: 'ACTIVE' | 'ARCHIVED' | 'DELETED' | 'UNDER_REVIEW';
  archivedAt?: Date | null;
  archivedBy?: mongoose.Types.ObjectId | null;
  archiveReason?: string;
  deletedAt?: Date | null;
  deletedBy?: mongoose.Types.ObjectId | null;
  deleteReason?: string;
  scheduledPermanentDeleteAt?: Date | null;
  lastUpdatedFields?: Array<Record<string, unknown>>;
  lastUpdatedAt?: Date | null;
  createdBy: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const teamSchema = new Schema<ITeam>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    shortName: { type: String, trim: true, default: '', maxlength: 12 },
    logoUrl: { type: String, trim: true, default: '' },
    sportType: {
      type: String,
      enum: ['Cricket', 'Kabaddi', 'Football', 'Volleyball', 'Other'],
      default: 'Cricket',
      index: true,
    },
    city: { type: String, trim: true, default: '', maxlength: 100 },
    captainName: { type: String, trim: true, default: '', maxlength: 120 },
    bio: { type: String, trim: true, default: '', maxlength: 600 },
    recruitingOpen: { type: Boolean, default: false, index: true },
    recruitingNote: { type: String, trim: true, default: '', maxlength: 240 },
    recruitingRoles: { type: [String], default: [] },
    startingLineup: { type: Schema.Types.Mixed, default: null },
    followersCount: { type: Number, default: 0, min: 0 },
    tournamentId: { type: Schema.Types.ObjectId, ref: 'Tournament', default: null },
    status: {
      type: String,
      enum: ['ACTIVE', 'ARCHIVED', 'DELETED', 'UNDER_REVIEW'],
      default: 'ACTIVE',
      index: true,
    },
    archivedAt: { type: Date, default: null },
    archivedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    archiveReason: { type: String, trim: true, default: '', maxlength: 300 },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    deleteReason: { type: String, trim: true, default: '', maxlength: 300 },
    scheduledPermanentDeleteAt: { type: Date, default: null, index: true },
    lastUpdatedFields: { type: [Schema.Types.Mixed], default: [] },
    lastUpdatedAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

teamSchema.index({ name: 1, sportType: 1 });
teamSchema.index({ createdBy: 1, status: 1 });
teamSchema.index({ status: 1, scheduledPermanentDeleteAt: 1 });

const MongooseTeam = mongoose.model<ITeam>('Team', teamSchema);
export const Team = createDualModel<ITeam>('teams', MongooseTeam);

import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type TeamRoleInTeam = 'CAPTAIN' | 'VICE_CAPTAIN' | 'PLAYER' | 'MANAGER' | 'COACH';
export type TeamMembershipStatus =
  | 'APPROVED'
  | 'INVITED'
  | 'PENDING_REQUEST'
  | 'REJECTED'
  | 'LEFT'
  | 'REMOVED';
export type TeamJoinedVia =
  | 'CREATOR'
  | 'USER_INVITE'
  | 'LINK_INVITE'
  | 'QR_INVITE'
  | 'DIRECT_REQUEST'
  | 'ROSTER_SYNC';

export interface ITeamMembership extends Document {
  teamId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  playerId?: mongoose.Types.ObjectId | null;
  playerProfileId?: mongoose.Types.ObjectId | null;
  roleInTeam: TeamRoleInTeam;
  status: TeamMembershipStatus;
  joinedVia: TeamJoinedVia;
  requestMessage?: string;
  invitedByUserId?: mongoose.Types.ObjectId | null;
  joinedAt?: Date | null;
  removedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const teamMembershipSchema = new Schema<ITeamMembership>(
  {
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    playerId: { type: Schema.Types.ObjectId, ref: 'Player', default: null },
    playerProfileId: { type: Schema.Types.ObjectId, ref: 'PlayerProfile', default: null },
    roleInTeam: {
      type: String,
      enum: ['CAPTAIN', 'VICE_CAPTAIN', 'PLAYER', 'MANAGER', 'COACH'],
      default: 'PLAYER',
    },
    status: {
      type: String,
      enum: ['APPROVED', 'INVITED', 'PENDING_REQUEST', 'REJECTED', 'LEFT', 'REMOVED'],
      default: 'APPROVED',
      index: true,
    },
    joinedVia: {
      type: String,
      enum: ['CREATOR', 'USER_INVITE', 'LINK_INVITE', 'QR_INVITE', 'DIRECT_REQUEST', 'ROSTER_SYNC'],
      default: 'CREATOR',
    },
    requestMessage: { type: String, trim: true, maxlength: 300, default: '' },
    invitedByUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    joinedAt: { type: Date, default: null },
    removedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

teamMembershipSchema.index({ teamId: 1, userId: 1 }, { unique: true });

const MongooseTeamMembership = mongoose.model<ITeamMembership>(
  'TeamMembership',
  teamMembershipSchema
);
export const TeamMembership = createDualModel<ITeamMembership>(
  'teammemberships',
  MongooseTeamMembership
);

export type TeamInviteType = 'DIRECT_USER' | 'LINK_OR_QR';
export type TeamInviteStatus = 'ACTIVE' | 'ACCEPTED' | 'DECLINED' | 'REVOKED' | 'EXPIRED';

export interface ITeamInvitation extends Document {
  teamId: mongoose.Types.ObjectId;
  createdByUserId: mongoose.Types.ObjectId;
  inviteType: TeamInviteType;
  targetUserId?: mongoose.Types.ObjectId | null;
  targetUniquePlayerId?: string;
  token: string;
  tokenHash: string;
  requiresCaptainApproval: boolean;
  maxUses?: number | null;
  usesCount: number;
  expiresAt?: Date | null;
  status: TeamInviteStatus;
  respondedByUserId?: mongoose.Types.ObjectId | null;
  respondedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const teamInvitationSchema = new Schema<ITeamInvitation>(
  {
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true, index: true },
    createdByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    inviteType: {
      type: String,
      enum: ['DIRECT_USER', 'LINK_OR_QR'],
      required: true,
    },
    targetUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    targetUniquePlayerId: { type: String, trim: true, default: '' },
    token: { type: String, required: true, unique: true, index: true },
    tokenHash: { type: String, trim: true, default: '', index: true },
    requiresCaptainApproval: { type: Boolean, default: false },
    maxUses: { type: Number, default: null },
    usesCount: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['ACTIVE', 'ACCEPTED', 'DECLINED', 'REVOKED', 'EXPIRED'],
      default: 'ACTIVE',
      index: true,
    },
    respondedByUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    respondedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const MongooseTeamInvitation = mongoose.model<ITeamInvitation>(
  'TeamInvitation',
  teamInvitationSchema
);
export const TeamInvitation = createDualModel<ITeamInvitation>(
  'teaminvitations',
  MongooseTeamInvitation
);

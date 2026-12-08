import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type TeamActivityActionType =
  | 'TEAM_CREATED'
  | 'TEAM_EDITED'
  | 'MEMBER_INVITED'
  | 'INVITE_RESENT'
  | 'INVITE_REVOKED'
  | 'JOIN_REQUESTED'
  | 'JOIN_APPROVED'
  | 'JOIN_REJECTED'
  | 'MEMBER_REMOVED'
  | 'MEMBER_LEFT'
  | 'ROLE_CHANGED'
  | 'PERMISSIONS_UPDATED'
  | 'CAPTAIN_TRANSFERRED'
  | 'USER_BLOCKED'
  | 'USER_UNBLOCKED'
  | 'TEAM_ARCHIVED'
  | 'TEAM_UNARCHIVED'
  | 'TEAM_DELETED'
  | 'TEAM_RESTORED';

export interface ITeamActivity extends Document {
  teamId: mongoose.Types.ObjectId;
  actorUserId: mongoose.Types.ObjectId;
  actorName: string;
  actionType: TeamActivityActionType;
  targetUserId?: mongoose.Types.ObjectId | null;
  targetName?: string;
  reason?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const teamActivitySchema = new Schema<ITeamActivity>(
  {
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true, index: true },
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actorName: { type: String, required: true, trim: true, maxlength: 120 },
    actionType: {
      type: String,
      enum: [
        'TEAM_CREATED',
        'TEAM_EDITED',
        'MEMBER_INVITED',
        'INVITE_RESENT',
        'INVITE_REVOKED',
        'JOIN_REQUESTED',
        'JOIN_APPROVED',
        'JOIN_REJECTED',
        'MEMBER_REMOVED',
        'MEMBER_LEFT',
        'ROLE_CHANGED',
        'PERMISSIONS_UPDATED',
        'CAPTAIN_TRANSFERRED',
        'USER_BLOCKED',
        'USER_UNBLOCKED',
        'TEAM_ARCHIVED',
        'TEAM_UNARCHIVED',
        'TEAM_DELETED',
        'TEAM_RESTORED',
      ],
      required: true,
      index: true,
    },
    targetUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    targetName: { type: String, trim: true, maxlength: 120, default: '' },
    reason: { type: String, trim: true, maxlength: 350, default: '' },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

teamActivitySchema.index({ teamId: 1, createdAt: -1 });

const MongooseTeamActivity = mongoose.model<ITeamActivity>('TeamActivity', teamActivitySchema);
export const TeamActivity = createDualModel<ITeamActivity>(
  'teamactivities',
  MongooseTeamActivity
);

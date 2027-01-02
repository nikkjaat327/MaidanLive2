import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type NotificationType =
  | 'MATCH_STARTING'
  | 'MATCH_LIVE'
  | 'FOLLOWED_TEAM'
  | 'SCORE_UPDATE'
  | 'WICKET'
  | 'INNINGS_BREAK'
  | 'SECOND_INNINGS_STARTED'
  | 'MATCH_RESULT'
  | 'MATCH_COMPLETED'
  | 'TOURNAMENT_PUBLISHED'
  | 'TOURNAMENT_APPLICATION_SUBMITTED'
  | 'TOURNAMENT_APPLICATION_UNDER_REVIEW'
  | 'TOURNAMENT_APPLICATION_APPROVED'
  | 'TOURNAMENT_APPLICATION_REJECTED'
  | 'TOURNAMENT_FEE_REFUNDED'
  | 'FIXTURE_PUBLISHED'
  | 'FIXTURE_UPDATED'
  | 'TEAM_EDITED'
  | 'REGISTRATION_SUBMITTED'
  | 'REGISTRATION_REVIEWED'
  | 'PAYMENT_SUBMITTED'
  | 'PAYMENT_APPROVED'
  | 'PAYMENT_REJECTED'
  | 'PLAYER_PROFILE_SUBMITTED'
  | 'PLAYER_PROFILE_APPROVED'
  | 'PLAYER_PROFILE_REJECTED'
  | 'PLAYER_PROFILE_INFO_REQUIRED'
  | 'PLAYER_ACHIEVEMENT_VERIFIED'
  | 'PLAYER_ACHIEVEMENT_REJECTED'
  | 'PLAYER_ACHIEVEMENT_INFO_REQUIRED'
  | 'ACADEMY_SUBMITTED'
  | 'ACADEMY_APPROVED'
  | 'ACADEMY_REJECTED'
  | 'ACADEMY_INFO_REQUIRED'
  | 'ACADEMY_SUSPENDED'
  | 'ACADEMY_ENQUIRY_NEW'
  | 'APPROVAL_CELEBRATION'
  | 'NEW_FOLLOWER'
  | 'FOLLOW_BACK'
  | 'FOLLOW_REQUEST'
  | 'FOLLOW_REQUEST_ACCEPTED'
  | 'POST_LIKE'
  | 'POST_COMMENT'
  | 'COMMENT_REPLY'
  | 'USER_MENTION'
  | 'STORY_MENTION'
  | 'POST_MENTION'
  | 'MATCH_HIGHLIGHT_MENTION'
  | 'TEAM_UPDATE_MENTION'
  | 'TOURNAMENT_UPDATE_MENTION'
  | 'FOLLOWED_USER_POST'
  | 'DIRECT_MESSAGE'
  | 'GROUP_INVITE'
  | 'GROUP_JOIN_REQUEST'
  | 'GROUP_JOIN_APPROVED'
  | 'TEAM_INVITE'
  | 'TEAM_JOIN_REQUEST'
  | 'TEAM_JOIN_APPROVED'
  | 'TEAM_JOIN_REJECTED'
  | 'TEAM_MEMBER_REMOVED'
  | 'TEAM_MEMBER_LEFT'
  | 'TEAM_CAPTAIN_TRANSFERRED'
  | 'TEAM_USER_BLOCKED'
  | 'TEAM_USER_UNBLOCKED'
  | 'ACADEMY_CONNECTION_REQUEST'
  | 'ACADEMY_CONNECTION_APPROVED'
  | 'ACADEMY_CONNECTION_REJECTED'
  | 'ACADEMY_MEMBER_REMOVED'
  | 'ACADEMY_MEMBER_LEFT'
  | 'ROSTER_LOCKED'
  | 'ROSTER_UNLOCKED'
  | 'ROSTER_PLAYER_REPLACED'
  | 'MODERATION_WARNING'
  | 'NOTE_REMINDER_INVITE'
  | 'NOTE_REMINDER_APPROVED'
  | 'NOTE_REMINDER_DECLINED'
  | 'SYSTEM';

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  entityType: string;
  entityId: string;
  link: string;
  metadata?: Record<string, string>;
  dedupeKey: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'MATCH_STARTING',
        'MATCH_LIVE',
        'FOLLOWED_TEAM',
        'SCORE_UPDATE',
        'WICKET',
        'INNINGS_BREAK',
        'SECOND_INNINGS_STARTED',
        'MATCH_RESULT',
        'MATCH_COMPLETED',
        'TOURNAMENT_PUBLISHED',
        'TOURNAMENT_APPLICATION_SUBMITTED',
        'TOURNAMENT_APPLICATION_UNDER_REVIEW',
        'TOURNAMENT_APPLICATION_APPROVED',
        'TOURNAMENT_APPLICATION_REJECTED',
        'TOURNAMENT_FEE_REFUNDED',
        'FIXTURE_PUBLISHED',
        'FIXTURE_UPDATED',
        'TEAM_EDITED',
        'REGISTRATION_SUBMITTED',
        'REGISTRATION_REVIEWED',
        'PAYMENT_SUBMITTED',
        'PAYMENT_APPROVED',
        'PAYMENT_REJECTED',
        'PLAYER_PROFILE_SUBMITTED',
        'PLAYER_PROFILE_APPROVED',
        'PLAYER_PROFILE_REJECTED',
        'PLAYER_PROFILE_INFO_REQUIRED',
        'PLAYER_ACHIEVEMENT_VERIFIED',
        'PLAYER_ACHIEVEMENT_REJECTED',
        'PLAYER_ACHIEVEMENT_INFO_REQUIRED',
        'ACADEMY_SUBMITTED',
        'ACADEMY_APPROVED',
        'ACADEMY_REJECTED',
        'ACADEMY_INFO_REQUIRED',
        'ACADEMY_SUSPENDED',
        'ACADEMY_ENQUIRY_NEW',
        'APPROVAL_CELEBRATION',
        'NEW_FOLLOWER',
        'FOLLOW_BACK',
        'FOLLOW_REQUEST',
        'FOLLOW_REQUEST_ACCEPTED',
        'POST_LIKE',
        'POST_COMMENT',
        'COMMENT_REPLY',
        'USER_MENTION',
        'STORY_MENTION',
        'POST_MENTION',
        'MATCH_HIGHLIGHT_MENTION',
        'TEAM_UPDATE_MENTION',
        'TOURNAMENT_UPDATE_MENTION',
        'FOLLOWED_USER_POST',
        'DIRECT_MESSAGE',
        'GROUP_INVITE',
        'GROUP_JOIN_REQUEST',
        'GROUP_JOIN_APPROVED',
        'TEAM_INVITE',
        'TEAM_JOIN_REQUEST',
        'TEAM_JOIN_APPROVED',
        'TEAM_JOIN_REJECTED',
        'TEAM_MEMBER_REMOVED',
        'TEAM_MEMBER_LEFT',
        'TEAM_CAPTAIN_TRANSFERRED',
        'TEAM_USER_BLOCKED',
        'TEAM_USER_UNBLOCKED',
        'ACADEMY_CONNECTION_REQUEST',
        'ACADEMY_CONNECTION_APPROVED',
        'ACADEMY_CONNECTION_REJECTED',
        'ACADEMY_MEMBER_REMOVED',
        'ACADEMY_MEMBER_LEFT',
        'ROSTER_LOCKED',
        'ROSTER_UNLOCKED',
        'ROSTER_PLAYER_REPLACED',
        'MODERATION_WARNING',
        'NOTE_REMINDER_INVITE',
        'NOTE_REMINDER_APPROVED',
        'NOTE_REMINDER_DECLINED',
        'SYSTEM',
      ],
      default: 'SYSTEM',
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 400 },
    entityType: { type: String, trim: true, default: '' },
    entityId: { type: String, trim: true, default: '' },
    link: { type: String, trim: true, default: '' },
    metadata: { type: Schema.Types.Mixed, default: {} },
    dedupeKey: { type: String, trim: true, default: '' },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, dedupeKey: 1 }, { unique: true, sparse: true });

const MongooseNotification = mongoose.model<INotification>('Notification', notificationSchema);
export const Notification = createDualModel<INotification>('notifications', MongooseNotification);

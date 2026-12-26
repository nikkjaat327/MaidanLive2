import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type HuddleMediaType = 'image' | 'video' | 'text';
export type HuddlePrivacy = 'public' | 'followers' | 'team_only';
export type HuddleCleanupStatus = 'active' | 'cleanup_pending' | 'deleted';

export interface IHuddleMentionedUser {
  userId?: mongoose.Types.ObjectId | null;
  playerProfileId?: mongoose.Types.ObjectId | null;
  name: string;
  username: string;
  avatarUrl: string;
}

export interface IHuddle extends Document {
  authorUserId: mongoose.Types.ObjectId;
  mediaType: HuddleMediaType;
  mediaUrl: string;
  mediaPublicId: string;
  mediaResourceType: 'image' | 'video' | '';
  thumbnailUrl: string;
  durationSeconds?: number | null;
  mediaWidth?: number | null;
  mediaHeight?: number | null;
  aspectRatio?: string;
  caption: string;
  textCard?: {
    text: string;
    bgStyle: string;
  };
  sportType: string;
  privacy: HuddlePrivacy;
  teamId?: mongoose.Types.ObjectId | null;
  linkedTournamentId?: mongoose.Types.ObjectId | null;
  linkedAcademyId?: mongoose.Types.ObjectId | null;
  mentionedUsers: IHuddleMentionedUser[];
  showMentionedPeople: boolean;
  sharedFromReel?: {
    reelId?: mongoose.Types.ObjectId | null;
    creatorUserId?: mongoose.Types.ObjectId | null;
    creatorName?: string;
    creatorUsername?: string;
    creatorAvatarUrl?: string;
  } | null;
  sharedFromHuddle?: {
    huddleId?: mongoose.Types.ObjectId | null;
    creatorUserId?: mongoose.Types.ObjectId | null;
    creatorName?: string;
    creatorUsername?: string;
    creatorAvatarUrl?: string;
  } | null;
  reshareTransform?: {
    scale: number;
    panX: number;
    panY: number;
  } | null;
  expiresAt: Date;
  cleanupStatus: HuddleCleanupStatus;
  cleanupAttempts: number;
  lastCleanupError?: string;
  viewsCount: number;
  isHidden: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const huddleSchema = new Schema<IHuddle>(
  {
    authorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mediaType: {
      type: String,
      enum: ['image', 'video', 'text'],
      required: true,
    },
    mediaUrl: { type: String, trim: true, default: '' },
    mediaPublicId: { type: String, trim: true, default: '' },
    mediaResourceType: {
      type: String,
      enum: ['image', 'video', ''],
      default: '',
    },
    thumbnailUrl: { type: String, trim: true, default: '' },
    durationSeconds: { type: Number, default: null },
    mediaWidth: { type: Number, default: null },
    mediaHeight: { type: Number, default: null },
    aspectRatio: { type: String, trim: true, default: '', maxlength: 16 },
    caption: { type: String, trim: true, default: '', maxlength: 400 },
    textCard: {
      text: { type: String, trim: true, default: '', maxlength: 260 },
      bgStyle: { type: String, trim: true, default: 'ember', maxlength: 40 },
    },
    sportType: { type: String, trim: true, default: '', maxlength: 50 },
    privacy: {
      type: String,
      enum: ['public', 'followers', 'team_only'],
      default: 'public',
      index: true,
    },
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', default: null },
    linkedTournamentId: { type: Schema.Types.ObjectId, ref: 'Tournament', default: null },
    linkedAcademyId: { type: Schema.Types.ObjectId, ref: 'Academy', default: null },
    mentionedUsers: {
      type: [
        new Schema(
          {
            userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
            playerProfileId: { type: Schema.Types.ObjectId, ref: 'PlayerProfile', default: null },
            name: { type: String, trim: true, default: '', maxlength: 120 },
            username: { type: String, trim: true, default: '', maxlength: 60 },
            avatarUrl: { type: String, trim: true, default: '', maxlength: 500 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    showMentionedPeople: { type: Boolean, default: true },
    sharedFromReel: {
      reelId: { type: Schema.Types.ObjectId, ref: 'Reel', default: null },
      creatorUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      creatorName: { type: String, trim: true, default: '', maxlength: 120 },
      creatorUsername: { type: String, trim: true, default: '', maxlength: 60 },
      creatorAvatarUrl: { type: String, trim: true, default: '', maxlength: 500 },
    },
    sharedFromHuddle: {
      huddleId: { type: Schema.Types.ObjectId, ref: 'Huddle', default: null },
      creatorUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      creatorName: { type: String, trim: true, default: '', maxlength: 120 },
      creatorUsername: { type: String, trim: true, default: '', maxlength: 60 },
      creatorAvatarUrl: { type: String, trim: true, default: '', maxlength: 500 },
    },
    reshareTransform: {
      scale: { type: Number, default: 1 },
      panX: { type: Number, default: 0 },
      panY: { type: Number, default: 0 },
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
    cleanupStatus: {
      type: String,
      enum: ['active', 'cleanup_pending', 'deleted'],
      default: 'active',
      index: true,
    },
    cleanupAttempts: { type: Number, default: 0, min: 0 },
    lastCleanupError: { type: String, trim: true, default: '', maxlength: 300 },
    viewsCount: { type: Number, default: 0, min: 0 },
    isHidden: { type: Boolean, default: false, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

huddleSchema.index({ expiresAt: 1, cleanupStatus: 1 });

const MongooseHuddle = mongoose.model<IHuddle>('Huddle', huddleSchema);
export const Huddle = createDualModel<IHuddle>('huddles', MongooseHuddle);

export interface IHuddleView extends Document {
  huddleId: mongoose.Types.ObjectId;
  viewerUserId: mongoose.Types.ObjectId;
  viewedAt: Date;
}

const huddleViewSchema = new Schema<IHuddleView>(
  {
    huddleId: { type: Schema.Types.ObjectId, ref: 'Huddle', required: true, index: true },
    viewerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    viewedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

huddleViewSchema.index({ huddleId: 1, viewerUserId: 1 }, { unique: true });

const MongooseHuddleView = mongoose.model<IHuddleView>('HuddleView', huddleViewSchema);
export const HuddleView = createDualModel<IHuddleView>('huddleviews', MongooseHuddleView);

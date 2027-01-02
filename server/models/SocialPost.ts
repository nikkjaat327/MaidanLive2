import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type SocialPostCategory =
  | 'SPORTS_POST'
  | 'TEAM_UPDATE'
  | 'PLAYER_UPDATE'
  | 'TOURNAMENT_ANNOUNCEMENT'
  | 'ACADEMY_ANNOUNCEMENT'
  | 'MATCH_MEDIA'
  | 'SPORTS_EVENT'
  | 'GENERAL';

export interface SocialPostMediaItem {
  type: 'image' | 'video';
  url: string;
  publicId?: string;
  resourceType?: string;
  thumbnailUrl?: string;
  durationSeconds?: number | null;
  width?: number | null;
  height?: number | null;
  skillId?: string;
}

export interface TournamentAnnouncementMeta {
  pamphletTitle?: string;
  scheduleSummary?: string;
  registrationNote?: string;
  matchDate?: string;
  city?: string;
}

export type SocialPostApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type SocialTagEntityType =
  | 'user'
  | 'player'
  | 'team'
  | 'tournament'
  | 'academy'
  | 'match';

export interface ISocialCaptionMention {
  entityType: SocialTagEntityType;
  entityId: string;
  displayName: string;
  username?: string;
  avatarUrl?: string;
  isVerified?: boolean;
}

export interface ISocialMediaTag {
  id: string;
  mediaIndex: number;
  entityType: SocialTagEntityType;
  entityId: string;
  displayName: string;
  username?: string;
  avatarUrl?: string;
  isVerified?: boolean;
  x: number;
  y: number;
  scale?: number;
  rotation?: number;
  styleVariant?: string;
  isVisible: boolean;
  approvalStatus: 'approved' | 'pending' | 'rejected';
  taggedBy?: mongoose.Types.ObjectId | null;
}

export interface ISocialPost extends Document {
  authorUserId: mongoose.Types.ObjectId;
  category: SocialPostCategory;
  sportType: string;
  caption: string;
  location: string;
  mediaItems: SocialPostMediaItem[];
  linkedTournamentId?: mongoose.Types.ObjectId | null;
  linkedAcademyId?: mongoose.Types.ObjectId | null;
  linkedTeamId?: mongoose.Types.ObjectId | null;
  linkedPlayerProfileId?: mongoose.Types.ObjectId | null;
  linkedPlayerId?: mongoose.Types.ObjectId | null;
  tournamentMeta?: TournamentAnnouncementMeta;
  taggedUserIds: mongoose.Types.ObjectId[];
  captionMentions: ISocialCaptionMention[];
  mediaTags: ISocialMediaTag[];
  showMediaTags: boolean;
  allowShareToStory?: boolean;
  hashtags: string[];
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  bookmarksCount: number;
  approvalStatus: SocialPostApprovalStatus;
  reviewedBy?: mongoose.Types.ObjectId | null;
  reviewedAt?: Date | null;
  rejectionReason?: string;
  isHidden: boolean;
  hiddenReason?: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const socialPostSchema = new Schema<ISocialPost>(
  {
    authorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: {
      type: String,
      enum: [
        'SPORTS_POST',
        'TEAM_UPDATE',
        'PLAYER_UPDATE',
        'TOURNAMENT_ANNOUNCEMENT',
        'ACADEMY_ANNOUNCEMENT',
        'MATCH_MEDIA',
        'SPORTS_EVENT',
        'GENERAL',
      ],
      default: 'SPORTS_POST',
      index: true,
    },
    sportType: { type: String, trim: true, default: '', maxlength: 50, index: true },
    caption: { type: String, trim: true, default: '', maxlength: 2200 },
    location: { type: String, trim: true, default: '', maxlength: 140 },
    mediaItems: [
      {
        type: { type: String, enum: ['image', 'video'], required: true },
        url: { type: String, required: true, trim: true },
        publicId: { type: String, trim: true, default: '' },
        resourceType: { type: String, trim: true, default: 'image' },
        thumbnailUrl: { type: String, trim: true, default: '' },
        durationSeconds: { type: Number, default: null },
        width: { type: Number, default: null },
        height: { type: Number, default: null },
        skillId: { type: String, trim: true, default: '' },
      },
    ],
    linkedTournamentId: { type: Schema.Types.ObjectId, ref: 'Tournament', default: null, index: true },
    linkedAcademyId: { type: Schema.Types.ObjectId, ref: 'Academy', default: null, index: true },
    linkedTeamId: { type: Schema.Types.ObjectId, ref: 'Team', default: null, index: true },
    linkedPlayerProfileId: {
      type: Schema.Types.ObjectId,
      ref: 'PlayerProfile',
      default: null,
      index: true,
    },
    linkedPlayerId: { type: Schema.Types.ObjectId, ref: 'Player', default: null, index: true },
    tournamentMeta: {
      pamphletTitle: { type: String, trim: true, default: '', maxlength: 160 },
      scheduleSummary: { type: String, trim: true, default: '', maxlength: 400 },
      registrationNote: { type: String, trim: true, default: '', maxlength: 240 },
      matchDate: { type: String, trim: true, default: '', maxlength: 80 },
      city: { type: String, trim: true, default: '', maxlength: 100 },
    },
    taggedUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    captionMentions: {
      type: [
        new Schema(
          {
            entityType: {
              type: String,
              enum: ['user', 'player', 'team', 'tournament', 'academy', 'match'],
              required: true,
            },
            entityId: { type: String, required: true, trim: true, maxlength: 80 },
            displayName: { type: String, trim: true, default: '', maxlength: 140 },
            username: { type: String, trim: true, default: '', maxlength: 60 },
            avatarUrl: { type: String, trim: true, default: '', maxlength: 500 },
            isVerified: { type: Boolean, default: false },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    mediaTags: {
      type: [
        new Schema(
          {
            id: { type: String, required: true, trim: true, maxlength: 64 },
            mediaIndex: { type: Number, default: 0, min: 0, max: 9 },
            entityType: {
              type: String,
              enum: ['user', 'player', 'team', 'tournament', 'academy', 'match'],
              required: true,
            },
            entityId: { type: String, required: true, trim: true, maxlength: 80 },
            displayName: { type: String, trim: true, default: '', maxlength: 140 },
            username: { type: String, trim: true, default: '', maxlength: 60 },
            avatarUrl: { type: String, trim: true, default: '', maxlength: 500 },
            isVerified: { type: Boolean, default: false },
            x: { type: Number, default: 50, min: 0, max: 100 },
            y: { type: Number, default: 50, min: 0, max: 100 },
            scale: { type: Number, default: 1, min: 0.4, max: 2.5 },
            rotation: { type: Number, default: 0, min: -180, max: 180 },
            styleVariant: { type: String, trim: true, default: 'glass-dark', maxlength: 40 },
            isVisible: { type: Boolean, default: true },
            approvalStatus: {
              type: String,
              enum: ['approved', 'pending', 'rejected'],
              default: 'approved',
            },
            taggedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    showMediaTags: { type: Boolean, default: true },
    allowShareToStory: { type: Boolean, default: true },
    hashtags: [{ type: String, trim: true, lowercase: true }],
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    sharesCount: { type: Number, default: 0, min: 0 },
    bookmarksCount: { type: Number, default: 0, min: 0 },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'APPROVED',
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, default: '', maxlength: 300 },
    isHidden: { type: Boolean, default: false, index: true },
    hiddenReason: { type: String, trim: true, default: '', maxlength: 240 },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

socialPostSchema.index({ createdAt: -1, isDeleted: 1, isHidden: 1, approvalStatus: 1 });
socialPostSchema.index({ approvalStatus: 1, createdAt: -1 });
socialPostSchema.index({ category: 1, sportType: 1, createdAt: -1 });

const MongooseSocialPost = mongoose.model<ISocialPost>('SocialPost', socialPostSchema);
export const SocialPost = createDualModel<ISocialPost>('socialposts', MongooseSocialPost);

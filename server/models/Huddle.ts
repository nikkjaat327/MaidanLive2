import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type HuddleMediaType = 'image' | 'video' | 'text';
export type HuddlePrivacy = 'public' | 'followers' | 'team_only' | 'close_friends' | 'custom';
export type HuddleCleanupStatus = 'active' | 'cleanup_pending' | 'deleted';

export interface IHuddleMentionedUser {
  userId?: mongoose.Types.ObjectId | null;
  playerProfileId?: mongoose.Types.ObjectId | null;
  name: string;
  username: string;
  avatarUrl: string;
  isVisible?: boolean;
  x?: number;
  y?: number;
  scale?: number;
  rotation?: number;
  styleVariant?: string;
}

export type HuddleEntityMentionType = 'team' | 'academy' | 'tournament';

export interface IHuddleEntityMention {
  entityType: HuddleEntityMentionType;
  entityId: mongoose.Types.ObjectId;
  name: string;
  logoUrl: string;
  subtitle: string;
  sportType: string;
  isVerified: boolean;
  isVisible?: boolean;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  styleVariant: string;
}

export interface IHuddleInteractiveSticker {
  id: string;
  type: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  styleVariant?: string;
  displayMode?: 'compact' | 'expanded';
  matchId?: string;
  streamId?: string;
  tournamentId?: string;
  academyId?: string;
  teamId?: string;
  playerProfileId?: string;
  challengeId?: string;
  matchMemoryId?: string;
  question?: string;
  optionA?: string;
  optionB?: string;
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaType?: string;
  templateId?: string;
  sport?: string;
  selectedStatKeys?: string[];
  statsSnapshot?: Record<string, unknown> | null;
  scoreSnapshot?: Record<string, unknown> | null;
  accent?: string;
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
  muteOriginalAudio?: boolean;
  audioUrl?: string;
  audioPublicId?: string;
  caption: string;
  textCard?: {
    text: string;
    bgStyle: string;
  };
  sportType: string;
  privacy: HuddlePrivacy;
  teamId?: mongoose.Types.ObjectId | null;
  hiddenFromUserIds?: mongoose.Types.ObjectId[];
  allowedUserIds?: mongoose.Types.ObjectId[];
  allowReshare?: boolean;
  linkSticker?: {
    url: string;
    label?: string;
    x?: number;
    y?: number;
  } | null;
  isArchived?: boolean;
  linkedTournamentId?: mongoose.Types.ObjectId | null;
  linkedAcademyId?: mongoose.Types.ObjectId | null;
  mentionedUsers: IHuddleMentionedUser[];
  showMentionedPeople: boolean;
  entityMentions: IHuddleEntityMention[];
  interactiveStickers: IHuddleInteractiveSticker[];
  replayGroupId?: string;
  replayOrder?: number | null;
  replayTotal?: number | null;
  teamHuddleId?: mongoose.Types.ObjectId | null;
  teamHuddleContributor?: {
    userId?: mongoose.Types.ObjectId | null;
    name?: string;
    username?: string;
    avatarUrl?: string;
  } | null;
  matchMemoryId?: mongoose.Types.ObjectId | null;
  challengeId?: mongoose.Types.ObjectId | null;
  academySpotlight?: {
    academyId?: mongoose.Types.ObjectId | null;
    templateId?: string;
    ctaType?: string;
    ctaLabel?: string;
  } | null;
  achievementMeta?: {
    sourceMatchId?: string;
    milestoneKey?: string;
    title?: string;
    sport?: string;
    statsSnapshot?: Record<string, unknown> | null;
    verified?: boolean;
  } | null;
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
  sharedFromPost?: {
    postId?: mongoose.Types.ObjectId | null;
    creatorUserId?: mongoose.Types.ObjectId | null;
    creatorName?: string;
    creatorUsername?: string;
    creatorAvatarUrl?: string;
    captionPreview?: string;
    mediaPreviewUrl?: string;
    mediaType?: 'image' | 'video' | 'text';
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
    muteOriginalAudio: { type: Boolean, default: false },
    audioUrl: { type: String, trim: true, default: '', maxlength: 500 },
    audioPublicId: { type: String, trim: true, default: '', maxlength: 200 },
    caption: { type: String, trim: true, default: '', maxlength: 400 },
    textCard: {
      text: { type: String, trim: true, default: '', maxlength: 260 },
      bgStyle: { type: String, trim: true, default: 'ember', maxlength: 40 },
    },
    sportType: { type: String, trim: true, default: '', maxlength: 50 },
    privacy: {
      type: String,
      enum: ['public', 'followers', 'team_only', 'close_friends', 'custom'],
      default: 'public',
      index: true,
    },
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', default: null },
    hiddenFromUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    allowedUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    allowReshare: { type: Boolean, default: true },
    linkSticker: {
      type: new Schema(
        {
          url: { type: String, trim: true, default: '', maxlength: 500 },
          label: { type: String, trim: true, default: '', maxlength: 60 },
          x: { type: Number, default: 50 },
          y: { type: Number, default: 78 },
        },
        { _id: false }
      ),
      default: null,
    },
    isArchived: { type: Boolean, default: false, index: true },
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
            isVisible: { type: Boolean, default: true },
            x: { type: Number, default: null },
            y: { type: Number, default: null },
            scale: { type: Number, default: null },
            rotation: { type: Number, default: null },
            styleVariant: { type: String, trim: true, default: '', maxlength: 40 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    showMentionedPeople: { type: Boolean, default: true },
    entityMentions: {
      type: [
        new Schema(
          {
            entityType: {
              type: String,
              enum: ['team', 'academy', 'tournament'],
              required: true,
            },
            entityId: { type: Schema.Types.ObjectId, required: true },
            name: { type: String, trim: true, default: '', maxlength: 160 },
            logoUrl: { type: String, trim: true, default: '', maxlength: 500 },
            subtitle: { type: String, trim: true, default: '', maxlength: 160 },
            sportType: { type: String, trim: true, default: '', maxlength: 60 },
            isVerified: { type: Boolean, default: false },
            isVisible: { type: Boolean, default: true },
            x: { type: Number, default: 50 },
            y: { type: Number, default: 50 },
            scale: { type: Number, default: 1 },
            rotation: { type: Number, default: 0 },
            styleVariant: { type: String, trim: true, default: 'glass-dark', maxlength: 40 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    interactiveStickers: {
      type: [Schema.Types.Mixed] as any,
      default: [],
    },
    replayGroupId: { type: String, trim: true, default: '', index: true },
    replayOrder: { type: Number, default: null },
    replayTotal: { type: Number, default: null },
    teamHuddleId: { type: Schema.Types.ObjectId, ref: 'TeamHuddleSession', default: null, index: true },
    teamHuddleContributor: {
      type: Schema.Types.Mixed,
      default: null,
    },
    matchMemoryId: { type: Schema.Types.ObjectId, ref: 'MatchMemory', default: null },
    challengeId: { type: Schema.Types.ObjectId, ref: 'SportsChallenge', default: null },
    academySpotlight: {
      type: Schema.Types.Mixed,
      default: null,
    },
    achievementMeta: {
      type: Schema.Types.Mixed,
      default: null,
    },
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
    sharedFromPost: {
      postId: { type: Schema.Types.ObjectId, ref: 'SocialPost', default: null },
      creatorUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      creatorName: { type: String, trim: true, default: '', maxlength: 120 },
      creatorUsername: { type: String, trim: true, default: '', maxlength: 60 },
      creatorAvatarUrl: { type: String, trim: true, default: '', maxlength: 500 },
      captionPreview: { type: String, trim: true, default: '', maxlength: 300 },
      mediaPreviewUrl: { type: String, trim: true, default: '', maxlength: 500 },
      mediaType: { type: String, enum: ['image', 'video', 'text'], default: 'text' },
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

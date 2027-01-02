import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type ReelUploadStatus = 'UPLOADING' | 'UPLOADED' | 'FAILED';
export type ReelProcessingStatus = 'PENDING' | 'READY' | 'FAILED';

export interface IReel extends Document {
  authorUserId: mongoose.Types.ObjectId;
  caption: string;
  sportType: string;
  skillTag: string;
  language: string;
  allowDownload: boolean;
  coverTimestampSeconds?: number | null;
  playbackUrl: string;
  dataSaverUrl: string;
  thumbnailUrl: string;
  rawUrl: string;
  cloudinaryPublicId: string;
  storageProvider: 'cloudinary' | 'local';
  mimeType: string;
  bytes: number;
  durationSeconds: number;
  width?: number | null;
  height?: number | null;
  aspectRatio: string;
  uploadStatus: ReelUploadStatus;
  processingStatus: ReelProcessingStatus;
  processingError: string;
  likesCount: number;
  bookmarksCount: number;
  commentsCount: number;
  sharesCount: number;
  viewsCount: number;
  isHidden: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const reelSchema = new Schema<IReel>(
  {
    authorUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    caption: { type: String, trim: true, default: '', maxlength: 1000 },
    sportType: { type: String, trim: true, default: '', maxlength: 60, index: true },
    skillTag: { type: String, trim: true, default: '', maxlength: 60, index: true },
    language: { type: String, trim: true, default: '', maxlength: 40, index: true },
    allowDownload: { type: Boolean, default: true },
    coverTimestampSeconds: { type: Number, default: null, min: 0 },
    playbackUrl: { type: String, trim: true, required: true },
    dataSaverUrl: { type: String, trim: true, default: '' },
    thumbnailUrl: { type: String, trim: true, default: '' },
    rawUrl: { type: String, trim: true, required: true },
    cloudinaryPublicId: { type: String, trim: true, default: '', index: true },
    storageProvider: {
      type: String,
      enum: ['cloudinary', 'local'],
      default: 'cloudinary',
    },
    mimeType: { type: String, trim: true, default: 'video/mp4' },
    bytes: { type: Number, default: 0 },
    durationSeconds: { type: Number, default: 0 },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    aspectRatio: { type: String, trim: true, default: '9:16' },
    uploadStatus: {
      type: String,
      enum: ['UPLOADING', 'UPLOADED', 'FAILED'],
      default: 'UPLOADED',
    },
    processingStatus: {
      type: String,
      enum: ['PENDING', 'READY', 'FAILED'],
      default: 'READY',
    },
    processingError: { type: String, trim: true, default: '' },
    likesCount: { type: Number, default: 0 },
    bookmarksCount: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },
    sharesCount: { type: Number, default: 0 },
    viewsCount: { type: Number, default: 0 },
    isHidden: { type: Boolean, default: false, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

reelSchema.index({ isDeleted: 1, isHidden: 1, createdAt: -1 });
reelSchema.index({ authorUserId: 1, isDeleted: 1, createdAt: -1 });
reelSchema.index({ sportType: 1, isDeleted: 1, createdAt: -1 });
reelSchema.index({ skillTag: 1, isDeleted: 1, createdAt: -1 });

export interface IReelLike extends Document {
  reelId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  createdAt: Date;
}

const reelLikeSchema = new Schema<IReelLike>(
  {
    reelId: { type: Schema.Types.ObjectId, ref: 'Reel', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

reelLikeSchema.index({ reelId: 1, userId: 1 }, { unique: true });

export interface IReelBookmark extends Document {
  reelId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  createdAt: Date;
}

const reelBookmarkSchema = new Schema<IReelBookmark>(
  {
    reelId: { type: Schema.Types.ObjectId, ref: 'Reel', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

reelBookmarkSchema.index({ reelId: 1, userId: 1 }, { unique: true });
reelBookmarkSchema.index({ userId: 1, createdAt: -1 });

export interface IReelComment extends Document {
  reelId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  parentCommentId?: mongoose.Types.ObjectId | null;
  text: string;
  commentKind: 'COMMENT' | 'COACH_FEEDBACK';
  feedbackFocus: string;
  likesCount: number;
  isHidden: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const reelCommentSchema = new Schema<IReelComment>(
  {
    reelId: { type: Schema.Types.ObjectId, ref: 'Reel', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    parentCommentId: {
      type: Schema.Types.ObjectId,
      ref: 'ReelComment',
      default: null,
      index: true,
    },
    text: { type: String, trim: true, required: true, maxlength: 600 },
    commentKind: {
      type: String,
      enum: ['COMMENT', 'COACH_FEEDBACK'],
      default: 'COMMENT',
    },
    feedbackFocus: { type: String, trim: true, default: '', maxlength: 60 },
    likesCount: { type: Number, default: 0 },
    isHidden: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

reelCommentSchema.index({ reelId: 1, isDeleted: 1, createdAt: 1 });

export interface IReelCommentLike extends Document {
  commentId: mongoose.Types.ObjectId;
  reelId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  createdAt: Date;
}

const reelCommentLikeSchema = new Schema<IReelCommentLike>(
  {
    commentId: { type: Schema.Types.ObjectId, ref: 'ReelComment', required: true, index: true },
    reelId: { type: Schema.Types.ObjectId, ref: 'Reel', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

reelCommentLikeSchema.index({ commentId: 1, userId: 1 }, { unique: true });

const MongooseReel = mongoose.model<IReel>('Reel', reelSchema);
export const Reel = createDualModel<IReel>('reels', MongooseReel);

const MongooseReelLike = mongoose.model<IReelLike>('ReelLike', reelLikeSchema);
export const ReelLike = createDualModel<IReelLike>('reellikes', MongooseReelLike);

const MongooseReelBookmark = mongoose.model<IReelBookmark>('ReelBookmark', reelBookmarkSchema);
export const ReelBookmark = createDualModel<IReelBookmark>('reelbookmarks', MongooseReelBookmark);

const MongooseReelComment = mongoose.model<IReelComment>('ReelComment', reelCommentSchema);
export const ReelComment = createDualModel<IReelComment>('reelcomments', MongooseReelComment);

const MongooseReelCommentLike = mongoose.model<IReelCommentLike>(
  'ReelCommentLike',
  reelCommentLikeSchema
);
export const ReelCommentLike = createDualModel<IReelCommentLike>(
  'reelcommentlikes',
  MongooseReelCommentLike
);

export type ReelFeedbackValue = 'INTERESTED' | 'NOT_INTERESTED';

export interface IReelFeedback extends Document {
  reelId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  value: ReelFeedbackValue;
  createdAt: Date;
  updatedAt: Date;
}

const reelFeedbackSchema = new Schema<IReelFeedback>(
  {
    reelId: { type: Schema.Types.ObjectId, ref: 'Reel', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    value: {
      type: String,
      enum: ['INTERESTED', 'NOT_INTERESTED'],
      required: true,
    },
  },
  { timestamps: true }
);

reelFeedbackSchema.index({ reelId: 1, userId: 1 }, { unique: true });

const MongooseReelFeedback = mongoose.model<IReelFeedback>('ReelFeedback', reelFeedbackSchema);
export const ReelFeedback = createDualModel<IReelFeedback>('reelfeedbacks', MongooseReelFeedback);


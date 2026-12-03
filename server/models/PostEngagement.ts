import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export interface IPostLike extends Document {
  postId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  createdAt: Date;
}

const postLikeSchema = new Schema<IPostLike>(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'SocialPost', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true }
);

postLikeSchema.index({ postId: 1, userId: 1 }, { unique: true });

const MongoosePostLike = mongoose.model<IPostLike>('PostLike', postLikeSchema);
export const PostLike = createDualModel<IPostLike>('postlikes', MongoosePostLike);

export interface IPostBookmark extends Document {
  postId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  createdAt: Date;
}

const postBookmarkSchema = new Schema<IPostBookmark>(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'SocialPost', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true }
);

postBookmarkSchema.index({ postId: 1, userId: 1 }, { unique: true });

const MongoosePostBookmark = mongoose.model<IPostBookmark>('PostBookmark', postBookmarkSchema);
export const PostBookmark = createDualModel<IPostBookmark>('postbookmarks', MongoosePostBookmark);

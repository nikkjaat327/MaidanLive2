import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export interface IPostComment extends Document {
  postId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  parentCommentId?: mongoose.Types.ObjectId | null;
  text: string;
  mentionUserIds: mongoose.Types.ObjectId[];
  isHidden: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const postCommentSchema = new Schema<IPostComment>(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'SocialPost', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    parentCommentId: { type: Schema.Types.ObjectId, ref: 'PostComment', default: null, index: true },
    text: { type: String, required: true, trim: true, maxlength: 800 },
    mentionUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    isHidden: { type: Boolean, default: false, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

postCommentSchema.index({ postId: 1, createdAt: 1 });

const MongoosePostComment = mongoose.model<IPostComment>('PostComment', postCommentSchema);
export const PostComment = createDualModel<IPostComment>('postcomments', MongoosePostComment);

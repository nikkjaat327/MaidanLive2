import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type ConversationStatus = 'ACTIVE' | 'REQUEST';
export type DirectMessageType = 'text' | 'image' | 'video';

export interface IDirectConversation extends Document {
  participantIds: mongoose.Types.ObjectId[];
  participantKey: string;
  status: ConversationStatus;
  requestedByUserId?: mongoose.Types.ObjectId | null;
  lastMessageText: string;
  lastMessageType: DirectMessageType;
  lastMessageSenderId?: mongoose.Types.ObjectId | null;
  lastMessageAt: Date;
  unreadByUser: Record<string, number>;
  lastReadAtByUser: Record<string, string>;
  mutedByUser: Record<string, boolean>;
  mutedUntilByUser: Record<string, string | null>;
  pinnedByUser: Record<string, boolean>;
  archivedByUser: Record<string, boolean>;
  markedUnreadByUser: Record<string, boolean>;
  clearedAtByUser: Record<string, string>;
  deletedForUser: Record<string, boolean>;
  createdAt: Date;
  updatedAt: Date;
}

const directConversationSchema = new Schema<IDirectConversation>(
  {
    participantIds: {
      type: [Schema.Types.ObjectId],
      ref: 'User',
      required: true,
      index: true,
    },
    participantKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'REQUEST'],
      default: 'ACTIVE',
      index: true,
    },
    requestedByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    lastMessageText: { type: String, trim: true, default: '', maxlength: 300 },
    lastMessageType: {
      type: String,
      enum: ['text', 'image', 'video'],
      default: 'text',
    },
    lastMessageSenderId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    lastMessageAt: { type: Date, default: Date.now, index: true },
    unreadByUser: { type: Schema.Types.Mixed, default: {} },
    lastReadAtByUser: { type: Schema.Types.Mixed, default: {} },
    mutedByUser: { type: Schema.Types.Mixed, default: {} },
    mutedUntilByUser: { type: Schema.Types.Mixed, default: {} },
    pinnedByUser: { type: Schema.Types.Mixed, default: {} },
    archivedByUser: { type: Schema.Types.Mixed, default: {} },
    markedUnreadByUser: { type: Schema.Types.Mixed, default: {} },
    clearedAtByUser: { type: Schema.Types.Mixed, default: {} },
    deletedForUser: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export interface DirectMessageReplySnapshot {
  id: string;
  senderUserId: string;
  senderName: string;
  messageType: DirectMessageType;
  text: string;
}

export interface DirectMessageReaction {
  userId: string;
  emoji: string;
}

export interface IDirectMessage extends Document {
  conversationId: mongoose.Types.ObjectId;
  senderUserId: mongoose.Types.ObjectId;
  recipientUserId: mongoose.Types.ObjectId;
  messageType: DirectMessageType;
  text: string;
  mediaUrl: string;
  mediaPublicId: string;
  thumbnailUrl: string;
  durationSeconds?: number | null;
  replyToMessageId?: mongoose.Types.ObjectId | null;
  replyToSnapshot?: DirectMessageReplySnapshot | null;
  reactions: DirectMessageReaction[];
  deletedForUserIds: string[];
  deliveredAt?: Date | null;
  seenAt?: Date | null;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const directMessageReactionSchema = new Schema<DirectMessageReaction>(
  {
    userId: { type: String, required: true },
    emoji: { type: String, required: true, maxlength: 16 },
  },
  { _id: false }
);

const directMessageSchema = new Schema<IDirectMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'DirectConversation',
      required: true,
      index: true,
    },
    senderUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recipientUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    messageType: {
      type: String,
      enum: ['text', 'image', 'video'],
      default: 'text',
    },
    text: { type: String, trim: true, default: '', maxlength: 2000 },
    mediaUrl: { type: String, trim: true, default: '' },
    mediaPublicId: { type: String, trim: true, default: '' },
    thumbnailUrl: { type: String, trim: true, default: '' },
    durationSeconds: { type: Number, default: null },
    replyToMessageId: {
      type: Schema.Types.ObjectId,
      ref: 'DirectMessage',
      default: null,
    },
    replyToSnapshot: { type: Schema.Types.Mixed, default: null },
    reactions: { type: [directMessageReactionSchema], default: [] },
    deletedForUserIds: { type: [String], default: [] },
    deliveredAt: { type: Date, default: null },
    seenAt: { type: Date, default: null },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

directMessageSchema.index({ conversationId: 1, createdAt: 1 });

const MongooseDirectConversation = mongoose.model<IDirectConversation>(
  'DirectConversation',
  directConversationSchema
);
export const DirectConversation = createDualModel<IDirectConversation>(
  'directconversations',
  MongooseDirectConversation
);

const MongooseDirectMessage = mongoose.model<IDirectMessage>(
  'DirectMessage',
  directMessageSchema
);
export const DirectMessage = createDualModel<IDirectMessage>(
  'directmessages',
  MongooseDirectMessage
);

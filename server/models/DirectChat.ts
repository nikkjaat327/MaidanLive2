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
  },
  { timestamps: true }
);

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
  deliveredAt?: Date | null;
  seenAt?: Date | null;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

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

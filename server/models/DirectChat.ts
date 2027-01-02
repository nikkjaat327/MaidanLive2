import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type ConversationStatus = 'ACTIVE' | 'REQUEST';
export type ConversationType = 'direct' | 'group';
export type DirectMessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'shared_huddle'
  | 'huddle_mention'
  | 'post_mention'
  | 'story_reshare'
  | 'post_share'
  | 'shared_post'
  | 'shared_reel'
  | 'shared_match'
  | 'shared_tournament'
  | 'shared_academy'
  | 'shared_player'
  | 'group_invite'
  | 'team_alarm'
  | 'system';

export interface GroupSettings {
  editInfoPermission: 'all' | 'admins';
  sendMessagePermission: 'all' | 'admins';
  addMemberPermission: 'all' | 'admins';
  requireAdminApproval: boolean;
}

export interface GroupInviteEntry {
  userId: string;
  invitedByUserId: string;
  createdAt: string;
}

export interface GroupJoinRequestEntry {
  userId: string;
  requestedAt: string;
  via: string;
}

export interface IDirectConversation extends Document {
  conversationType: ConversationType;
  participantIds: mongoose.Types.ObjectId[];
  participantKey: string;
  status: ConversationStatus;
  requestedByUserId?: mongoose.Types.ObjectId | null;
  groupName: string;
  groupDescription: string;
  groupAvatarUrl: string;
  creatorUserId?: mongoose.Types.ObjectId | null;
  groupAdminIds: mongoose.Types.ObjectId[];
  invitedUserIds: mongoose.Types.ObjectId[];
  groupInvites: GroupInviteEntry[];
  pendingApprovalUserIds: mongoose.Types.ObjectId[];
  groupJoinRequests: GroupJoinRequestEntry[];
  groupInviteToken: string;
  groupSettings: GroupSettings;
  isVerified?: boolean;
  verifiedType?: 'team' | 'tournament' | null;
  pinnedMessageId?: mongoose.Types.ObjectId | null;
  pinnedMessageSnapshot?: Record<string, any> | null;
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
    conversationType: {
      type: String,
      enum: ['direct', 'group'],
      default: 'direct',
      index: true,
    },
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
    groupName: { type: String, trim: true, default: '', maxlength: 100 },
    groupDescription: { type: String, trim: true, default: '', maxlength: 400 },
    groupAvatarUrl: { type: String, trim: true, default: '' },
    creatorUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    groupAdminIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
    invitedUserIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [], index: true },
    groupInvites: { type: Schema.Types.Mixed, default: [] },
    pendingApprovalUserIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
    groupJoinRequests: { type: Schema.Types.Mixed, default: [] },
    groupInviteToken: { type: String, trim: true, default: '', index: true },
    groupSettings: {
      type: Schema.Types.Mixed,
      default: {
        editInfoPermission: 'admins',
        sendMessagePermission: 'all',
        addMemberPermission: 'admins',
        requireAdminApproval: false,
      },
    },
    isVerified: { type: Boolean, default: false },
    verifiedType: { type: String, enum: ['team', 'tournament', null], default: null },
    pinnedMessageId: { type: Schema.Types.ObjectId, ref: 'DirectMessage', default: null },
    pinnedMessageSnapshot: { type: Schema.Types.Mixed, default: null },
    lastMessageText: { type: String, trim: true, default: '', maxlength: 300 },
    lastMessageType: {
      type: String,
      enum: [
        'text',
        'image',
        'video',
        'audio',
        'shared_huddle',
        'huddle_mention',
        'post_mention',
        'story_reshare',
        'post_share',
        'shared_post',
        'shared_reel',
        'shared_match',
        'shared_tournament',
        'shared_academy',
        'shared_player',
        'group_invite',
        'team_alarm',
        'system',
      ],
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
  recipientUserId?: mongoose.Types.ObjectId | null;
  messageType: DirectMessageType;
  text: string;
  mediaUrl: string;
  mediaPublicId: string;
  thumbnailUrl: string;
  durationSeconds?: number | null;
  sharedPayload?: Record<string, any> | null;
  replyToMessageId?: mongoose.Types.ObjectId | null;
  replyToSnapshot?: DirectMessageReplySnapshot | null;
  reactions: DirectMessageReaction[];
  deletedForUserIds: string[];
  deliveredByUser?: Record<string, string>;
  seenByUser?: Record<string, string>;
  deliveredAt?: Date | null;
  seenAt?: Date | null;
  idempotencyKey?: string;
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
      required: false,
      default: null,
      index: true,
    },
    messageType: {
      type: String,
      enum: [
        'text',
        'image',
        'video',
        'audio',
        'shared_huddle',
        'huddle_mention',
        'post_mention',
        'story_reshare',
        'post_share',
        'shared_post',
        'shared_reel',
        'shared_match',
        'shared_tournament',
        'shared_academy',
        'shared_player',
        'group_invite',
        'team_alarm',
        'system',
      ],
      default: 'text',
    },
    text: { type: String, trim: true, default: '', maxlength: 2000 },
    mediaUrl: { type: String, trim: true, default: '' },
    mediaPublicId: { type: String, trim: true, default: '' },
    thumbnailUrl: { type: String, trim: true, default: '' },
    durationSeconds: { type: Number, default: null },
    sharedPayload: { type: Schema.Types.Mixed, default: null },
    replyToMessageId: {
      type: Schema.Types.ObjectId,
      ref: 'DirectMessage',
      default: null,
    },
    replyToSnapshot: { type: Schema.Types.Mixed, default: null },
    reactions: { type: [directMessageReactionSchema], default: [] },
    deletedForUserIds: { type: [String], default: [] },
    deliveredByUser: { type: Schema.Types.Mixed, default: {} },
    seenByUser: { type: Schema.Types.Mixed, default: {} },
    deliveredAt: { type: Date, default: null },
    seenAt: { type: Date, default: null },
    idempotencyKey: { type: String, trim: true, maxlength: 180, default: undefined },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

directConversationSchema.index({ participantIds: 1, lastMessageAt: -1 });
directConversationSchema.index({ status: 1, participantIds: 1 });

directMessageSchema.index({ conversationId: 1, createdAt: 1 });
directMessageSchema.index({ conversationId: 1, isDeleted: 1, createdAt: -1 });
directMessageSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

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

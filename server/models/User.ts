import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type UserRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'TOURNAMENT_ORGANIZER'
  | 'BROADCASTER'
  | 'MODERATOR'
  | 'SCORER'
  | 'CAPTAIN'
  | 'SPECTATOR';

export const ADMIN_PORTAL_ROLES: UserRole[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'TOURNAMENT_ORGANIZER',
  'BROADCASTER',
  'MODERATOR',
  'SCORER',
];

export const ALL_GRANULAR_PERMISSIONS = [
  'admin_portal:access',
  'analytics:view',
  'tournaments:create',
  'tournaments:approve',
  'tournaments:manage',
  'tournaments:delete',
  'teams:register',
  'teams:approve',
  'teams:manage',
  'players:manage',
  'players:verify',
  'academies:manage',
  'academies:verify',
  'verification_logs:view',
  'matches:create',
  'matches:manage',
  'matches:assign_scorers',
  'matches:score',
  'matches:manage_stream',
  'matches:publish_replay',
  'broadcast:control',
  'broadcast:manage_cameras',
  'broadcast:manage_overlays',
  'broadcast:stream_control',
  'broadcast:record_control',
  'broadcast:assign_broadcasters',
  'broadcast:override',
  'registrations:review',
  'sponsors:manage',
  'users:view',
  'users:create_admin',
  'users:manage_roles',
  'users:manage_status',
  'users:reset_password',
  'permissions:manage',
  'audit_logs:view',
  'security:manage',
] as const;

export type GranularPermission = (typeof ALL_GRANULAR_PERMISSIONS)[number];

export interface UserPermissions {
  manageStreams: boolean;
  manageScores: boolean;
  manageTournaments: boolean;
  manageTeams: boolean;
  managePlayers: boolean;
  moderateChat: boolean;
  manageSponsors: boolean;
  manageVenues: boolean;
  declareResults: boolean;
}

export type ChatPrivacySetting = 'everyone' | 'followers' | 'mutuals';

export type StoryAudienceSetting = 'public' | 'followers' | 'team_only' | 'close_friends' | 'custom';
export type StoryReplyPrivacySetting = 'everyone' | 'followers' | 'off';
export type StoryMentionPrivacySetting = 'everyone' | 'following' | 'nobody';

export interface IStorySettings {
  defaultAudience: StoryAudienceSetting;
  whoCanReply: StoryReplyPrivacySetting;
  whoCanMention: StoryMentionPrivacySetting;
  allowResharing: boolean;
  archiveEnabled: boolean;
  autoPlayNextSlide: boolean;
  defaultMuted: boolean;
  showProgressBars: boolean;
  showProfileHeader: boolean;
  enableEmojiReactions: boolean;
  enableReplies: boolean;
  enableSharing: boolean;
  closeFriendsIds: mongoose.Types.ObjectId[];
  hideStoryFromUserIds: mongoose.Types.ObjectId[];
  customAllowedUserIds: mongoose.Types.ObjectId[];
  mutedStoryAuthorIds: mongoose.Types.ObjectId[];
}

export interface INotificationPreferences {
  matchStart: boolean;
  matchLive: boolean;
  matchDelayed?: boolean;
  matchResumed?: boolean;
  followedTeams: boolean;
  favoritePlayers?: boolean;
  scoreUpdates: boolean;
  matchResults: boolean;
  tournamentUpdates: boolean;
  browserPushEnabled: boolean;
  socialFollows?: boolean;
  socialLikes?: boolean;
  socialComments?: boolean;
  socialMentions?: boolean;
  followedUserPosts?: boolean;
  teamInvites?: boolean;
  directMessages?: boolean;
}

export interface IUser extends Document {
  name: string;
  username?: string;
  usernameNormalized?: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  permissions: UserPermissions;
  granularPermissions: string[];
  assignedStreamIds: mongoose.Types.ObjectId[];
  assignedTournamentIds: mongoose.Types.ObjectId[];
  followedTeamIds: mongoose.Types.ObjectId[];
  followedPlayerIds: mongoose.Types.ObjectId[];
  followedTournamentIds: mongoose.Types.ObjectId[];
  remindedStreamIds?: mongoose.Types.ObjectId[];
  remindedTournamentIds?: mongoose.Types.ObjectId[];
  notificationPreferences: INotificationPreferences;
  avatarUrl?: string;
  coverPhotoUrl?: string;
  bio?: string;
  city?: string;
  isPrivateProfile?: boolean;
  chatPrivacy?: ChatPrivacySetting;
  storySettings?: IStorySettings;
  blockedUserIds?: mongoose.Types.ObjectId[];
  mutedUserIds?: mongoose.Types.ObjectId[];
  followersCount?: number;
  followingCount?: number;
  suspendedUntil?: Date | null;
  suspensionReason?: string;
  warningCount?: number;
  chatMutedUntil?: Date | null;
  chatMutedReason: string;
  isActive: boolean;
  phone?: string;
  phoneNormalized?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  accountStatus?: 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED';
  authProvider?: 'local' | 'google' | 'apple';
  providerSubject?: string;
  verificationCompletedAt?: Date | null;
  favoriteSport?: string;
  failedLoginAttempts: number;
  lockedUntil?: Date | null;
  totpEnabled: boolean;
  totpSecret: string;
  totpVerifiedAt?: Date | null;
  passwordResetTokenHash?: string;
  passwordResetExpiresAt?: Date | null;
  lastLoginAt?: Date;
  lastSeenAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    username: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 30,
      unique: true,
      sparse: true,
    },
    usernameNormalized: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 30,
      unique: true,
      sparse: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: [
        'SUPER_ADMIN',
        'ADMIN',
        'TOURNAMENT_ORGANIZER',
        'BROADCASTER',
        'MODERATOR',
        'SCORER',
        'CAPTAIN',
        'SPECTATOR',
      ],
      default: 'SPECTATOR',
      index: true,
    },
    permissions: {
      manageStreams: { type: Boolean, default: false },
      manageScores: { type: Boolean, default: false },
      manageTournaments: { type: Boolean, default: false },
      manageTeams: { type: Boolean, default: false },
      managePlayers: { type: Boolean, default: false },
      moderateChat: { type: Boolean, default: false },
      manageSponsors: { type: Boolean, default: false },
      manageVenues: { type: Boolean, default: false },
      declareResults: { type: Boolean, default: true },
    },
    granularPermissions: [{ type: String, trim: true }],
    assignedStreamIds: [{ type: Schema.Types.ObjectId, ref: 'LiveStream' }],
    assignedTournamentIds: [{ type: Schema.Types.ObjectId, ref: 'Tournament' }],
    followedTeamIds: [{ type: Schema.Types.ObjectId, ref: 'Team', index: true }],
    followedPlayerIds: [{ type: Schema.Types.ObjectId, ref: 'Player', index: true }],
    followedTournamentIds: [{ type: Schema.Types.ObjectId, ref: 'Tournament', index: true }],
    remindedStreamIds: [{ type: Schema.Types.ObjectId, ref: 'LiveStream', index: true }],
    remindedTournamentIds: [{ type: Schema.Types.ObjectId, ref: 'Tournament', index: true }],
    notificationPreferences: {
      matchStart: { type: Boolean, default: true },
      matchLive: { type: Boolean, default: true },
      matchDelayed: { type: Boolean, default: true },
      matchResumed: { type: Boolean, default: true },
      followedTeams: { type: Boolean, default: true },
      favoritePlayers: { type: Boolean, default: true },
      scoreUpdates: { type: Boolean, default: false },
      matchResults: { type: Boolean, default: true },
      tournamentUpdates: { type: Boolean, default: true },
      browserPushEnabled: { type: Boolean, default: true },
      socialFollows: { type: Boolean, default: true },
      socialLikes: { type: Boolean, default: true },
      socialComments: { type: Boolean, default: true },
      socialMentions: { type: Boolean, default: true },
      followedUserPosts: { type: Boolean, default: true },
      teamInvites: { type: Boolean, default: true },
      directMessages: { type: Boolean, default: true },
    },
    avatarUrl: { type: String, trim: true, default: '' },
    coverPhotoUrl: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, default: '', maxlength: 300 },
    city: { type: String, trim: true, default: '', maxlength: 100 },
    isPrivateProfile: { type: Boolean, default: false },
    chatPrivacy: {
      type: String,
      enum: ['everyone', 'followers', 'mutuals'],
      default: 'everyone',
    },
    storySettings: {
      defaultAudience: {
        type: String,
        enum: ['public', 'followers', 'team_only', 'close_friends', 'custom'],
        default: 'public',
      },
      whoCanReply: {
        type: String,
        enum: ['everyone', 'followers', 'off'],
        default: 'everyone',
      },
      whoCanMention: {
        type: String,
        enum: ['everyone', 'following', 'nobody'],
        default: 'everyone',
      },
      allowResharing: { type: Boolean, default: true },
      archiveEnabled: { type: Boolean, default: true },
      autoPlayNextSlide: { type: Boolean, default: true },
      defaultMuted: { type: Boolean, default: false },
      showProgressBars: { type: Boolean, default: true },
      showProfileHeader: { type: Boolean, default: true },
      enableEmojiReactions: { type: Boolean, default: true },
      enableReplies: { type: Boolean, default: true },
      enableSharing: { type: Boolean, default: true },
      closeFriendsIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      hideStoryFromUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      customAllowedUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      mutedStoryAuthorIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    },
    blockedUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    mutedUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    followersCount: { type: Number, default: 0, min: 0 },
    followingCount: { type: Number, default: 0, min: 0 },
    suspendedUntil: { type: Date, default: null },
    suspensionReason: { type: String, trim: true, default: '', maxlength: 240 },
    warningCount: { type: Number, default: 0, min: 0 },
    chatMutedUntil: { type: Date, default: null },
    chatMutedReason: { type: String, trim: true, default: '', maxlength: 240 },
    isActive: { type: Boolean, default: true, index: true },
    phone: { type: String, trim: true, default: '' },
    phoneNormalized: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    emailVerified: { type: Boolean, default: false },
    phoneVerified: { type: Boolean, default: false },
    accountStatus: {
      type: String,
      enum: ['ACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED'],
      default: 'ACTIVE',
      index: true,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'apple'],
      default: 'local',
    },
    providerSubject: {
      type: String,
      trim: true,
      maxlength: 160,
      unique: true,
      sparse: true,
    },
    verificationCompletedAt: { type: Date, default: null },
    favoriteSport: { type: String, trim: true, default: '' },
    failedLoginAttempts: { type: Number, default: 0, min: 0 },
    lockedUntil: { type: Date, default: null },
    totpEnabled: { type: Boolean, default: false },
    totpSecret: { type: String, default: '', select: false },
    totpVerifiedAt: { type: Date, default: null },
    passwordResetTokenHash: { type: String, default: '', select: false },
    passwordResetExpiresAt: { type: Date, default: null },
    lastLoginAt: { type: Date },
    lastSeenAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, isActive: 1 });

const MongooseUser = mongoose.model<IUser>('User', userSchema);
export const User = createDualModel<IUser>('users', MongooseUser);

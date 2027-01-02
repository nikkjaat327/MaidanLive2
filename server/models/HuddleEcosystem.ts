import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export interface IHuddleStickerVote extends Document {
  huddleId: mongoose.Types.ObjectId;
  stickerId: string;
  userId: mongoose.Types.ObjectId;
  choice: 'A' | 'B';
  createdAt: Date;
  updatedAt: Date;
}

const huddleStickerVoteSchema = new Schema<IHuddleStickerVote>(
  {
    huddleId: { type: Schema.Types.ObjectId, ref: 'Huddle', required: true, index: true },
    stickerId: { type: String, required: true, trim: true, maxlength: 80 },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    choice: { type: String, enum: ['A', 'B'], required: true },
  },
  { timestamps: true }
);
huddleStickerVoteSchema.index({ huddleId: 1, stickerId: 1, userId: 1 }, { unique: true });

export const HuddleStickerVote = createDualModel<IHuddleStickerVote>(
  'huddlestickervotes',
  mongoose.model<IHuddleStickerVote>('HuddleStickerVote', huddleStickerVoteSchema)
);

export interface IHuddleQuestionReply extends Document {
  huddleId: mongoose.Types.ObjectId;
  stickerId: string;
  authorUserId: mongoose.Types.ObjectId;
  senderUserId: mongoose.Types.ObjectId;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

const huddleQuestionReplySchema = new Schema<IHuddleQuestionReply>(
  {
    huddleId: { type: Schema.Types.ObjectId, ref: 'Huddle', required: true, index: true },
    stickerId: { type: String, required: true, trim: true, maxlength: 80 },
    authorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    senderUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

export const HuddleQuestionReply = createDualModel<IHuddleQuestionReply>(
  'huddlequestionreplies',
  mongoose.model<IHuddleQuestionReply>('HuddleQuestionReply', huddleQuestionReplySchema)
);

export interface ITeamHuddleSession extends Document {
  teamId: mongoose.Types.ObjectId;
  createdByUserId: mongoose.Types.ObjectId;
  title: string;
  prompt: string;
  invitedUserIds: mongoose.Types.ObjectId[];
  status: 'OPEN' | 'PUBLISHED' | 'CLOSED';
  publishedHuddleIds: mongoose.Types.ObjectId[];
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const teamHuddleSessionSchema = new Schema<ITeamHuddleSession>(
  {
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true, index: true },
    createdByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    prompt: { type: String, trim: true, default: '', maxlength: 240 },
    invitedUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['OPEN', 'PUBLISHED', 'CLOSED'], default: 'OPEN', index: true },
    publishedHuddleIds: [{ type: Schema.Types.ObjectId, ref: 'Huddle' }],
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
      index: true,
    },
  },
  { timestamps: true }
);

export const TeamHuddleSession = createDualModel<ITeamHuddleSession>(
  'teamhuddlesessions',
  mongoose.model<ITeamHuddleSession>('TeamHuddleSession', teamHuddleSessionSchema)
);

export interface ITeamHuddleContribution extends Document {
  sessionId: mongoose.Types.ObjectId;
  teamId: mongoose.Types.ObjectId;
  contributorUserId: mongoose.Types.ObjectId;
  contributorName: string;
  contributorUsername: string;
  contributorAvatarUrl: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  mediaPublicId: string;
  thumbnailUrl: string;
  durationSeconds?: number | null;
  caption: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedByUserId?: mongoose.Types.ObjectId | null;
  reviewedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const teamHuddleContributionSchema = new Schema<ITeamHuddleContribution>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: 'TeamHuddleSession', required: true, index: true },
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true, index: true },
    contributorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contributorName: { type: String, trim: true, default: '', maxlength: 120 },
    contributorUsername: { type: String, trim: true, default: '', maxlength: 60 },
    contributorAvatarUrl: { type: String, trim: true, default: '', maxlength: 500 },
    mediaType: { type: String, enum: ['image', 'video'], required: true },
    mediaUrl: { type: String, required: true, trim: true, maxlength: 800 },
    mediaPublicId: { type: String, trim: true, default: '', maxlength: 200 },
    thumbnailUrl: { type: String, trim: true, default: '', maxlength: 800 },
    durationSeconds: { type: Number, default: null },
    caption: { type: String, trim: true, default: '', maxlength: 240 },
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING', index: true },
    reviewedByUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const TeamHuddleContribution = createDualModel<ITeamHuddleContribution>(
  'teamhuddlecontributions',
  mongoose.model<ITeamHuddleContribution>('TeamHuddleContribution', teamHuddleContributionSchema)
);

export interface IMatchMemoryMediaItem {
  mediaType: 'image' | 'video' | 'highlight';
  url: string;
  thumbnailUrl?: string;
  caption?: string;
  timestampSeconds?: number | null;
  sourceHighlightId?: string;
  uploadedAt?: string;
}

export interface IMatchMemory extends Document {
  matchId?: mongoose.Types.ObjectId | null;
  tournamentId?: mongoose.Types.ObjectId | null;
  title: string;
  coverUrl: string;
  date?: Date | null;
  venue: string;
  sportType: string;
  teamAName: string;
  teamALogo: string;
  teamAScoreLabel: string;
  teamBName: string;
  teamBLogo: string;
  teamBScoreLabel: string;
  resultSummary: string;
  createdByUserId: mongoose.Types.ObjectId;
  mediaItems: IMatchMemoryMediaItem[];
  achievements: Array<{ title: string; playerName: string; statLine: string }>;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const matchMemorySchema = new Schema<IMatchMemory>(
  {
    matchId: { type: Schema.Types.ObjectId, ref: 'LiveStream', default: null, index: true },
    tournamentId: { type: Schema.Types.ObjectId, ref: 'Tournament', default: null, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    coverUrl: { type: String, trim: true, default: '', maxlength: 800 },
    date: { type: Date, default: Date.now },
    venue: { type: String, trim: true, default: '', maxlength: 160 },
    sportType: { type: String, trim: true, default: 'Cricket', maxlength: 50 },
    teamAName: { type: String, trim: true, default: '', maxlength: 120 },
    teamALogo: { type: String, trim: true, default: '', maxlength: 500 },
    teamAScoreLabel: { type: String, trim: true, default: '', maxlength: 60 },
    teamBName: { type: String, trim: true, default: '', maxlength: 120 },
    teamBLogo: { type: String, trim: true, default: '', maxlength: 500 },
    teamBScoreLabel: { type: String, trim: true, default: '', maxlength: 60 },
    resultSummary: { type: String, trim: true, default: '', maxlength: 260 },
    createdByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mediaItems: { type: [Schema.Types.Mixed] as any, default: [] },
    achievements: { type: [Schema.Types.Mixed] as any, default: [] },
    isPublic: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const MatchMemory = createDualModel<IMatchMemory>(
  'matchmemories',
  mongoose.model<IMatchMemory>('MatchMemory', matchMemorySchema)
);

export interface ISportsChallenge extends Document {
  creatorUserId: mongoose.Types.ObjectId;
  title: string;
  sportType: string;
  description: string;
  rules: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Pro';
  timeLimitSeconds: number;
  mediaUrl: string;
  thumbnailUrl: string;
  durationSeconds?: number | null;
  sourceHuddleId?: mongoose.Types.ObjectId | null;
  status: 'OPEN' | 'COMPLETED';
  participantsCount: number;
  responsesCount: number;
  expiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const sportsChallengeSchema = new Schema<ISportsChallenge>(
  {
    creatorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    sportType: { type: String, required: true, trim: true, maxlength: 50, index: true },
    description: { type: String, trim: true, default: '', maxlength: 500 },
    rules: { type: String, trim: true, default: '', maxlength: 500 },
    difficulty: { type: String, enum: ['Beginner', 'Intermediate', 'Pro'], default: 'Intermediate' },
    timeLimitSeconds: { type: Number, default: 15, min: 5, max: 60 },
    mediaUrl: { type: String, trim: true, default: '', maxlength: 800 },
    thumbnailUrl: { type: String, trim: true, default: '', maxlength: 800 },
    durationSeconds: { type: Number, default: null },
    sourceHuddleId: { type: Schema.Types.ObjectId, ref: 'Huddle', default: null },
    status: { type: String, enum: ['OPEN', 'COMPLETED'], default: 'OPEN', index: true },
    participantsCount: { type: Number, default: 0, min: 0 },
    responsesCount: { type: Number, default: 0, min: 0 },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true }
);

export const SportsChallenge = createDualModel<ISportsChallenge>(
  'sportschallenges',
  mongoose.model<ISportsChallenge>('SportsChallenge', sportsChallengeSchema)
);

export interface IChallengeResponse extends Document {
  challengeId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  huddleId?: mongoose.Types.ObjectId | null;
  videoUrl: string;
  thumbnailUrl: string;
  caption: string;
  likesCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const challengeResponseSchema = new Schema<IChallengeResponse>(
  {
    challengeId: { type: Schema.Types.ObjectId, ref: 'SportsChallenge', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    huddleId: { type: Schema.Types.ObjectId, ref: 'Huddle', default: null },
    videoUrl: { type: String, required: true, trim: true, maxlength: 800 },
    thumbnailUrl: { type: String, trim: true, default: '', maxlength: 800 },
    caption: { type: String, trim: true, default: '', maxlength: 240 },
    likesCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const ChallengeResponse = createDualModel<IChallengeResponse>(
  'challengeresponses',
  mongoose.model<IChallengeResponse>('ChallengeResponse', challengeResponseSchema)
);

export interface IHuddleReaction extends Document {
  huddleId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  emoji: string;
  createdAt: Date;
  updatedAt: Date;
}

const huddleReactionSchema = new Schema<IHuddleReaction>(
  {
    huddleId: { type: Schema.Types.ObjectId, ref: 'Huddle', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    emoji: { type: String, required: true, trim: true, maxlength: 16 },
  },
  { timestamps: true }
);
huddleReactionSchema.index({ huddleId: 1, userId: 1, emoji: 1 }, { unique: true });

export const HuddleReaction = createDualModel<IHuddleReaction>(
  'huddlereactions',
  mongoose.model<IHuddleReaction>('HuddleReaction', huddleReactionSchema)
);

export interface IStoryHighlight extends Document {
  ownerUserId: mongoose.Types.ObjectId;
  title: string;
  coverUrl: string;
  huddleIds: mongoose.Types.ObjectId[];
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const storyHighlightSchema = new Schema<IStoryHighlight>(
  {
    ownerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 40 },
    coverUrl: { type: String, trim: true, default: '', maxlength: 800 },
    huddleIds: [{ type: Schema.Types.ObjectId, ref: 'Huddle' }],
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);
storyHighlightSchema.index({ ownerUserId: 1, order: 1, createdAt: -1 });

export const StoryHighlight = createDualModel<IStoryHighlight>(
  'storyhighlights',
  mongoose.model<IStoryHighlight>('StoryHighlight', storyHighlightSchema)
);



import mongoose, { Schema, type Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export interface IScoreboardTemplate extends Document {
  name: string;
  description: string;
  sport: string;
  scope: 'global' | 'tournament' | 'match';
  tournamentId?: mongoose.Types.ObjectId | null;
  matchId?: mongoose.Types.ObjectId | null;
  ownerUserId: mongoose.Types.ObjectId;
  isDefault: boolean;
  status: 'draft' | 'published';
  version: number;
  draftConfig: Record<string, unknown>;
  publishedConfig: Record<string, unknown>;
  previousPublishedConfig?: Record<string, unknown> | null;
  createdByName: string;
  updatedByName: string;
  createdAt: Date;
  updatedAt: Date;
}

const ScoreboardTemplateSchema = new Schema<IScoreboardTemplate>(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, default: '', trim: true, maxlength: 400 },
    sport: {
      type: String,
      enum: ['Cricket', 'Kabaddi', 'Football', 'Volleyball', 'Other', 'All'],
      default: 'All',
    },
    scope: {
      type: String,
      enum: ['global', 'tournament', 'match'],
      default: 'global',
    },
    tournamentId: { type: Schema.Types.ObjectId, ref: 'Tournament', default: null },
    matchId: { type: Schema.Types.ObjectId, ref: 'LiveStream', default: null },
    ownerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    isDefault: { type: Boolean, default: false },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    version: { type: Number, default: 1, min: 1 },
    draftConfig: { type: Schema.Types.Mixed, default: {} },
    publishedConfig: { type: Schema.Types.Mixed, default: {} },
    previousPublishedConfig: { type: Schema.Types.Mixed, default: null },
    createdByName: { type: String, default: '' },
    updatedByName: { type: String, default: '' },
  },
  { timestamps: true }
);

ScoreboardTemplateSchema.index({ sport: 1, scope: 1, isDefault: -1, updatedAt: -1 });
ScoreboardTemplateSchema.index({ matchId: 1 });
ScoreboardTemplateSchema.index({ tournamentId: 1 });

const RawScoreboardTemplate =
  mongoose.models.ScoreboardTemplate ||
  mongoose.model<IScoreboardTemplate>('ScoreboardTemplate', ScoreboardTemplateSchema);

export const ScoreboardTemplate = createDualModel<IScoreboardTemplate>(
  'scoreboardtemplates',
  RawScoreboardTemplate as any
);

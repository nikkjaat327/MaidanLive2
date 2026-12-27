import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';
import type {
  GraphicsAnimationConfig,
  GraphicsDataFieldDef,
  GraphicsSportCategory,
  GraphicsTemplateCategory,
  GraphicsTemplateSettings,
  GraphicsTemplateStatus,
  GraphicsTemplateType,
  VisualCanvasElement,
} from '../../src/types/graphicsStudio.ts';

export interface IGraphicsTemplate extends Document {
  templateId: string;
  name: string;
  description: string;
  sport: GraphicsSportCategory;
  category: GraphicsTemplateCategory;
  type: GraphicsTemplateType;
  status: GraphicsTemplateStatus;
  version: string;
  authorId?: mongoose.Types.ObjectId | null;
  authorName: string;
  thumbnailUrl: string;
  width: number;
  height: number;
  transparentBackground: boolean;
  html: string;
  css: string;
  js: string;
  elements: VisualCanvasElement[];
  dataFields: GraphicsDataFieldDef[];
  settings: GraphicsTemplateSettings;
  animation: GraphicsAnimationConfig;
  tags: string[];
  favoriteBy: string[];
  usageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const graphicsTemplateSchema = new Schema<IGraphicsTemplate>(
  {
    templateId: { type: String, required: true, unique: true, trim: true, index: true, maxlength: 100 },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, default: '', trim: true, maxlength: 600 },
    sport: {
      type: String,
      enum: ['cricket', 'football', 'kabaddi', 'volleyball', 'common'],
      default: 'common',
      index: true,
    },
    category: { type: String, default: 'scoreboard', trim: true, index: true, maxlength: 60 },
    type: { type: String, enum: ['code', 'visual'], default: 'code', index: true },
    status: {
      type: String,
      enum: ['draft', 'pending_approval', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    version: { type: String, default: '1.0.0', trim: true, maxlength: 32 },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    authorName: { type: String, default: 'Operator', trim: true, maxlength: 120 },
    thumbnailUrl: { type: String, default: '', trim: true, maxlength: 1200 },
    width: { type: Number, default: 1920, min: 100, max: 3840 },
    height: { type: Number, default: 1080, min: 60, max: 2160 },
    transparentBackground: { type: Boolean, default: true },
    html: { type: String, default: '', maxlength: 150000 },
    css: { type: String, default: '', maxlength: 150000 },
    js: { type: String, default: '', maxlength: 150000 },
    elements: { type: Schema.Types.Mixed, default: [] },
    dataFields: { type: Schema.Types.Mixed, default: [] },
    settings: { type: Schema.Types.Mixed, default: {} },
    animation: { type: Schema.Types.Mixed, default: {} },
    tags: { type: [String], default: [] },
    favoriteBy: { type: [String], default: [] },
    usageCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

const MongooseGraphicsTemplate = mongoose.model<IGraphicsTemplate>(
  'GraphicsTemplate',
  graphicsTemplateSchema
);

export const GraphicsTemplate = createDualModel<IGraphicsTemplate>(
  'graphicstemplates',
  MongooseGraphicsTemplate
);

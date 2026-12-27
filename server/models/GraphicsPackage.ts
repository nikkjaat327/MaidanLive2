import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';
import type { GraphicsSportCategory } from '../../src/types/graphicsStudio.ts';

export interface IGraphicsPackage extends Document {
  name: string;
  description: string;
  sport: GraphicsSportCategory;
  templateIds: string[];
  createdBy?: mongoose.Types.ObjectId | null;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}

const graphicsPackageSchema = new Schema<IGraphicsPackage>(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    sport: {
      type: String,
      enum: ['cricket', 'football', 'kabaddi', 'volleyball', 'common'],
      default: 'common',
      index: true,
    },
    templateIds: { type: [String], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    createdByName: { type: String, default: 'Operator', trim: true, maxlength: 120 },
  },
  { timestamps: true }
);

const MongooseGraphicsPackage = mongoose.model<IGraphicsPackage>(
  'GraphicsPackage',
  graphicsPackageSchema
);

export const GraphicsPackage = createDualModel<IGraphicsPackage>(
  'graphicspackages',
  MongooseGraphicsPackage
);

import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';
import type {
  GraphicsHistoryItem,
  GraphicsPlaylistItem,
  GraphicsPreviewSlot,
  GraphicsProgramSlot,
} from '../../src/types/graphicsStudio.ts';

export interface IGraphicsPlayoutState extends Document {
  matchId: mongoose.Types.ObjectId;
  preview: GraphicsPreviewSlot | null;
  program: GraphicsProgramSlot;
  playlist: GraphicsPlaylistItem[];
  history: GraphicsHistoryItem[];
  obsSourceConfigured: boolean;
  lastUpdatedBy?: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const graphicsPlayoutStateSchema = new Schema<IGraphicsPlayoutState>(
  {
    matchId: {
      type: Schema.Types.ObjectId,
      ref: 'LiveStream',
      required: true,
      unique: true,
      index: true,
    },
    preview: { type: Schema.Types.Mixed, default: null },
    program: {
      type: Schema.Types.Mixed,
      default: {
        activationId: '',
        templateId: '',
        templateVersion: '',
        templateSnapshot: null,
        data: {},
        status: 'idle',
        visible: false,
        obsSynced: false,
        obsError: '',
        activatedByName: '',
        activatedAt: null,
        confirmedAt: null,
      },
    },
    playlist: { type: Schema.Types.Mixed, default: [] },
    history: { type: Schema.Types.Mixed, default: [] },
    obsSourceConfigured: { type: Boolean, default: false },
    lastUpdatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

const MongooseGraphicsPlayoutState = mongoose.model<IGraphicsPlayoutState>(
  'GraphicsPlayoutState',
  graphicsPlayoutStateSchema
);

export const GraphicsPlayoutState = createDualModel<IGraphicsPlayoutState>(
  'graphicsplayoutstates',
  MongooseGraphicsPlayoutState
);

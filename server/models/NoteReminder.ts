import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type DefaultReminderToneId =
  | 'classic_whistle'
  | 'stadium_chime'
  | 'soft_bell'
  | 'sports_horn';

export type ReminderShareStatus = 'none' | 'pending' | 'approved' | 'declined';

export interface INoteReminder extends Document {
  ownerId: mongoose.Types.ObjectId;
  title: string;
  content: string;
  color: string;
  isPinned: boolean;
  isDone: boolean;
  reminderAt: Date | null;
  toneType: 'default' | 'custom';
  defaultToneId: DefaultReminderToneId;
  customToneUrl: string;
  customToneName: string;
  customToneStartSec: number;
  customToneDurationSec: number;
  sharedWithUserId: mongoose.Types.ObjectId | null;
  shareStatus: ReminderShareStatus;
  respondedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const noteReminderSchema = new Schema<INoteReminder>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    content: { type: String, trim: true, maxlength: 2000, default: '' },
    color: { type: String, trim: true, maxlength: 20, default: '#EA580C' },
    isPinned: { type: Boolean, default: false },
    isDone: { type: Boolean, default: false },
    reminderAt: { type: Date, default: null, index: true },
    toneType: { type: String, enum: ['default', 'custom'], default: 'default' },
    defaultToneId: {
      type: String,
      enum: ['classic_whistle', 'stadium_chime', 'soft_bell', 'sports_horn'],
      default: 'classic_whistle',
    },
    customToneUrl: { type: String, trim: true, default: '' },
    customToneName: { type: String, trim: true, maxlength: 140, default: '' },
    customToneStartSec: { type: Number, default: 0, min: 0 },
    customToneDurationSec: { type: Number, default: 10, min: 1, max: 10 },
    sharedWithUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    shareStatus: {
      type: String,
      enum: ['none', 'pending', 'approved', 'declined'],
      default: 'none',
      index: true,
    },
    respondedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

noteReminderSchema.index({ ownerId: 1, isPinned: -1, updatedAt: -1 });
noteReminderSchema.index({ sharedWithUserId: 1, shareStatus: 1, reminderAt: 1 });

const MongooseNoteReminder = mongoose.model<INoteReminder>('NoteReminder', noteReminderSchema);
export const NoteReminder = createDualModel<INoteReminder>('note_reminders', MongooseNoteReminder);

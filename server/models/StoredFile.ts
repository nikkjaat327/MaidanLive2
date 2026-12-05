import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type StoredFilePurpose =
  | 'VERIFICATION_DOC'
  | 'PAYMENT_PROOF'
  | 'PLAYER_IDENTITY_DOC'
  | 'ACHIEVEMENT_PROOF'
  | 'ACADEMY_IDENTITY_DOC'
  | 'ACADEMY_IMAGE'
  | 'PLAYER_AVATAR'
  | 'TOURNAMENT_IMAGE'
  | 'COMMUNITY_MEDIA';
export type StoredFileSource = 'DEVICE' | 'GOOGLE_DRIVE';

export interface IStoredFile extends Document {
  ownerUserId?: mongoose.Types.ObjectId | null;
  tournamentId?: mongoose.Types.ObjectId | null;
  registrationId?: mongoose.Types.ObjectId | null;
  purpose: StoredFilePurpose;
  source: StoredFileSource;
  isRestricted: boolean;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  driveFileId: string;
  driveWebViewLink: string;
  cloudinaryUrl: string;
  cloudinaryPublicId: string;
  dataBase64: string;
  createdAt: Date;
  updatedAt: Date;
}

const storedFileSchema = new Schema<IStoredFile>(
  {
    ownerUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    tournamentId: { type: Schema.Types.ObjectId, ref: 'Tournament', default: null, index: true },
    registrationId: {
      type: Schema.Types.ObjectId,
      ref: 'TournamentRegistration',
      default: null,
      index: true,
    },
    purpose: {
      type: String,
      enum: [
        'VERIFICATION_DOC',
        'PAYMENT_PROOF',
        'PLAYER_IDENTITY_DOC',
        'ACHIEVEMENT_PROOF',
        'ACADEMY_IDENTITY_DOC',
        'ACADEMY_IMAGE',
        'PLAYER_AVATAR',
        'TOURNAMENT_IMAGE',
        'COMMUNITY_MEDIA',
      ],
      default: 'VERIFICATION_DOC',
      index: true,
    },
    source: {
      type: String,
      enum: ['DEVICE', 'GOOGLE_DRIVE'],
      default: 'DEVICE',
    },
    isRestricted: { type: Boolean, default: false, index: true },
    fileName: { type: String, required: true, trim: true, maxlength: 260 },
    mimeType: { type: String, required: true, trim: true, maxlength: 120 },
    sizeBytes: { type: Number, required: true, min: 0 },
    driveFileId: { type: String, trim: true, default: '', maxlength: 200 },
    driveWebViewLink: { type: String, trim: true, default: '', maxlength: 500 },
    cloudinaryUrl: { type: String, trim: true, default: '', maxlength: 1000 },
    cloudinaryPublicId: { type: String, trim: true, default: '', maxlength: 300 },
    dataBase64: { type: String, default: '', select: false },
  },
  { timestamps: true }
);

const MongooseStoredFile = mongoose.model<IStoredFile>('StoredFile', storedFileSchema);
export const StoredFile = createDualModel<IStoredFile>('storedfiles', MongooseStoredFile);

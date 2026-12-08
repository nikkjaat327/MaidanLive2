import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';
import { SecurityPolicy } from './SecurityPolicy.ts';

export type PlayerApprovalStatus =
  | 'PENDING_APPROVAL'
  | 'VERIFICATION_PENDING'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ADDITIONAL_INFO_REQUIRED';

export type AchievementVerificationStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'ADDITIONAL_INFO_REQUIRED';

export type AchievementLevel =
  | 'National Player'
  | 'State Player'
  | 'District Player'
  | 'University Level'
  | 'School Level'
  | 'Club Level'
  | 'Professional'
  | 'Other';

export interface IPlayerReviewHistoryEntry {
  action: string;
  status: string;
  remarks: string;
  actorId?: mongoose.Types.ObjectId | null;
  actorName: string;
  createdAt: Date;
}

export interface IPlayerProfile extends Document {
  userId: mongoose.Types.ObjectId;
  uniquePlayerId?: string | null;
  uniquePlayerSeq?: number | null;
  fullName: string;
  profilePhotoUrl: string;
  profilePhotoFileId?: mongoose.Types.ObjectId | null;
  dateOfBirth: string;
  isMinor: boolean;
  gender: 'Male' | 'Female' | 'Other' | 'Prefer not to say';
  mobileNumber: string;
  email: string;
  city: string;
  state: string;
  country: string;
  fullAddress: string;
  emergencyContact: string;
  minorProtection: {
    isMinor: boolean;
    guardianName: string;
    guardianMobile: string;
    guardianRelation: string;
    guardianConsentAccepted: boolean;
    guardianConsentAt?: Date | null;
  };
  identityVerification: {
    verificationMethod: 'AADHAAR' | 'ALTERNATIVE_GOV_ID' | 'NONE';
    aadhaarMasked: string;
    aadhaarEncrypted: string;
    aadhaarHash: string;
    alternativeIdType: string;
    alternativeIdMasked: string;
    identityDocFileId?: mongoose.Types.ObjectId | null;
    identityDocName: string;
    identityDocMimeType: string;
    consentAccepted: boolean;
    consentAcceptedAt?: Date | null;
    status: 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED' | 'INFO_REQUIRED';
    retentionStatus: 'ACTIVE' | 'DELETION_REQUESTED' | 'PURGED';
    deletionRequestedAt?: Date | null;
    verifiedBy?: mongoose.Types.ObjectId | null;
    verifiedAt?: Date | null;
    remarks: string;
  };
  privacySettings: {
    showCity: boolean;
    showEmail: boolean;
    showPhone: boolean;
    showAcademyAffiliations: boolean;
    allowPublicSearch: boolean;
  };
  availabilityStatus: 'NONE' | 'OPEN_TO_JOIN' | 'LOOKING_FOR_TRIALS';
  availabilityNote: string;
  linkedAcademyIds: mongoose.Types.ObjectId[];
  approvalStatus: PlayerApprovalStatus;
  approvalCycle: number;
  adminRemarks: string;
  rejectionReason: string;
  infoRequestReason: string;
  reviewedBy?: mongoose.Types.ObjectId | null;
  reviewedByName: string;
  reviewedAt?: Date | null;
  submittedAt?: Date | null;
  approvedAt?: Date | null;
  hasUnverifiedUpdates?: boolean;
  lastUpdatedFields?: Array<Record<string, unknown>>;
  lastUpdatedAt?: Date | null;
  reviewHistory: IPlayerReviewHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const playerProfileSchema = new Schema<IPlayerProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    uniquePlayerId: {
      type: String,
      trim: true,
      default: null,
      index: { unique: true, sparse: true },
    },
    uniquePlayerSeq: { type: Number, default: null, index: true },
    fullName: { type: String, required: true, trim: true, maxlength: 140 },
    profilePhotoUrl: { type: String, trim: true, default: '' },
    profilePhotoFileId: { type: Schema.Types.ObjectId, ref: 'StoredFile', default: null },
    dateOfBirth: { type: String, required: true, trim: true, maxlength: 20 },
    isMinor: { type: Boolean, default: false, index: true },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other', 'Prefer not to say'],
      default: 'Male',
    },
    mobileNumber: { type: String, required: true, trim: true, maxlength: 24 },
    email: { type: String, trim: true, lowercase: true, default: '', maxlength: 160 },
    city: { type: String, required: true, trim: true, maxlength: 100, index: true },
    state: { type: String, required: true, trim: true, maxlength: 100, index: true },
    country: { type: String, required: true, trim: true, default: 'India', maxlength: 100 },
    fullAddress: { type: String, trim: true, default: '', maxlength: 400 },
    emergencyContact: { type: String, trim: true, default: '', maxlength: 120 },
    minorProtection: {
      isMinor: { type: Boolean, default: false },
      guardianName: { type: String, trim: true, default: '', maxlength: 120 },
      guardianMobile: { type: String, trim: true, default: '', maxlength: 24 },
      guardianRelation: { type: String, trim: true, default: '', maxlength: 60 },
      guardianConsentAccepted: { type: Boolean, default: false },
      guardianConsentAt: { type: Date, default: null },
    },
    identityVerification: {
      verificationMethod: {
        type: String,
        enum: ['AADHAAR', 'ALTERNATIVE_GOV_ID', 'NONE'],
        default: 'NONE',
      },
      aadhaarMasked: { type: String, trim: true, default: '' },
      aadhaarEncrypted: { type: String, default: '', select: false },
      aadhaarHash: { type: String, default: '', select: false },
      alternativeIdType: { type: String, trim: true, default: '', maxlength: 80 },
      alternativeIdMasked: { type: String, trim: true, default: '', maxlength: 40 },
      identityDocFileId: {
        type: Schema.Types.ObjectId,
        ref: 'StoredFile',
        default: null,
        select: false,
      },
      identityDocName: { type: String, trim: true, default: '', maxlength: 200 },
      identityDocMimeType: { type: String, trim: true, default: '', maxlength: 120 },
      consentAccepted: { type: Boolean, default: false },
      consentAcceptedAt: { type: Date, default: null },
      status: {
        type: String,
        enum: ['NOT_SUBMITTED', 'PENDING', 'VERIFIED', 'REJECTED', 'INFO_REQUIRED'],
        default: 'NOT_SUBMITTED',
      },
      retentionStatus: {
        type: String,
        enum: ['ACTIVE', 'DELETION_REQUESTED', 'PURGED'],
        default: 'ACTIVE',
      },
      deletionRequestedAt: { type: Date, default: null },
      verifiedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      verifiedAt: { type: Date, default: null },
      remarks: { type: String, trim: true, default: '', maxlength: 400 },
    },
    privacySettings: {
      showCity: { type: Boolean, default: true },
      showEmail: { type: Boolean, default: false },
      showPhone: { type: Boolean, default: false },
      showAcademyAffiliations: { type: Boolean, default: true },
      allowPublicSearch: { type: Boolean, default: true },
    },
    availabilityStatus: {
      type: String,
      enum: ['NONE', 'OPEN_TO_JOIN', 'LOOKING_FOR_TRIALS'],
      default: 'NONE',
      index: true,
    },
    availabilityNote: { type: String, trim: true, default: '', maxlength: 160 },
    linkedAcademyIds: [{ type: Schema.Types.ObjectId, ref: 'Academy' }],
    approvalStatus: {
      type: String,
      enum: [
        'PENDING_APPROVAL',
        'VERIFICATION_PENDING',
        'UNDER_REVIEW',
        'APPROVED',
        'REJECTED',
        'ADDITIONAL_INFO_REQUIRED',
      ],
      default: 'PENDING_APPROVAL',
      index: true,
    },
    approvalCycle: { type: Number, default: 0, min: 0 },
    adminRemarks: { type: String, trim: true, default: '', maxlength: 500 },
    rejectionReason: { type: String, trim: true, default: '', maxlength: 500 },
    infoRequestReason: { type: String, trim: true, default: '', maxlength: 500 },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedByName: { type: String, trim: true, default: '', maxlength: 120 },
    reviewedAt: { type: Date, default: null },
    submittedAt: { type: Date, default: Date.now },
    approvedAt: { type: Date, default: null },
    hasUnverifiedUpdates: { type: Boolean, default: false, index: true },
    lastUpdatedFields: { type: [Schema.Types.Mixed], default: [] },
    lastUpdatedAt: { type: Date, default: null },
    reviewHistory: [
      {
        action: { type: String, trim: true, required: true },
        status: { type: String, trim: true, required: true },
        remarks: { type: String, trim: true, default: '' },
        actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
        actorName: { type: String, trim: true, default: '' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

playerProfileSchema.index({ approvalStatus: 1, createdAt: -1 });
playerProfileSchema.index({ city: 1, state: 1, approvalStatus: 1 });

const MongoosePlayerProfile = mongoose.model<IPlayerProfile>('PlayerProfile', playerProfileSchema);
export const PlayerProfile = createDualModel<IPlayerProfile>('playerprofiles', MongoosePlayerProfile);

export interface IPlayerSportProfile extends Document {
  playerProfileId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  sportName: string;
  playingRole: string;
  battingStyle: string;
  bowlingStyle: string;
  preferredFoot: string;
  playingPosition: string;
  jerseyNumber: string;
  experienceLevel: string;
  additionalDetails: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const playerSportProfileSchema = new Schema<IPlayerSportProfile>(
  {
    playerProfileId: {
      type: Schema.Types.ObjectId,
      ref: 'PlayerProfile',
      required: true,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sportName: { type: String, required: true, trim: true, maxlength: 80, index: true },
    playingRole: { type: String, trim: true, default: '', maxlength: 100 },
    battingStyle: { type: String, trim: true, default: '', maxlength: 80 },
    bowlingStyle: { type: String, trim: true, default: '', maxlength: 80 },
    preferredFoot: { type: String, trim: true, default: '', maxlength: 40 },
    playingPosition: { type: String, trim: true, default: '', maxlength: 100 },
    jerseyNumber: { type: String, trim: true, default: '', maxlength: 20 },
    experienceLevel: { type: String, trim: true, default: '', maxlength: 60 },
    additionalDetails: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

playerSportProfileSchema.index({ playerProfileId: 1, sportName: 1 });

const MongoosePlayerSportProfile = mongoose.model<IPlayerSportProfile>(
  'PlayerSportProfile',
  playerSportProfileSchema
);
export const PlayerSportProfile = createDualModel<IPlayerSportProfile>(
  'playersportprofiles',
  MongoosePlayerSportProfile
);

export interface IPlayerAchievement extends Document {
  playerProfileId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  level: AchievementLevel;
  title: string;
  sportName: string;
  organizationOrTournament: string;
  year: number;
  description: string;
  proofFileId: mongoose.Types.ObjectId;
  proofFileName: string;
  proofMimeType: string;
  verificationStatus: AchievementVerificationStatus;
  verificationRemarks: string;
  verifiedBy?: mongoose.Types.ObjectId | null;
  verifiedByName: string;
  verifiedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const playerAchievementSchema = new Schema<IPlayerAchievement>(
  {
    playerProfileId: {
      type: Schema.Types.ObjectId,
      ref: 'PlayerProfile',
      required: true,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    level: {
      type: String,
      enum: [
        'National Player',
        'State Player',
        'District Player',
        'University Level',
        'School Level',
        'Club Level',
        'Professional',
        'Other',
      ],
      default: 'Club Level',
    },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    sportName: { type: String, required: true, trim: true, maxlength: 80 },
    organizationOrTournament: { type: String, trim: true, default: '', maxlength: 180 },
    year: { type: Number, required: true, min: 1950, max: 2100 },
    description: { type: String, trim: true, default: '', maxlength: 600 },
    proofFileId: { type: Schema.Types.ObjectId, ref: 'StoredFile', required: true },
    proofFileName: { type: String, required: true, trim: true, maxlength: 260 },
    proofMimeType: { type: String, required: true, trim: true, maxlength: 120 },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'VERIFIED', 'REJECTED', 'ADDITIONAL_INFO_REQUIRED'],
      default: 'PENDING',
      index: true,
    },
    verificationRemarks: { type: String, trim: true, default: '', maxlength: 500 },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedByName: { type: String, trim: true, default: '', maxlength: 120 },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

playerAchievementSchema.index({ playerProfileId: 1, verificationStatus: 1 });

const MongoosePlayerAchievement = mongoose.model<IPlayerAchievement>(
  'PlayerAchievement',
  playerAchievementSchema
);
export const PlayerAchievement = createDualModel<IPlayerAchievement>(
  'playerachievements',
  MongoosePlayerAchievement
);

export function computeAgeYearsFromDob(dobYmd: string, refDate = new Date()): number | null {
  const clean = String(dobYmd || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
  const parsed = new Date(`${clean}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  let age = refDate.getUTCFullYear() - parsed.getUTCFullYear();
  const m = refDate.getUTCMonth() - parsed.getUTCMonth();
  if (m < 0 || (m === 0 && refDate.getUTCDate() < parsed.getUTCDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 110 ? age : null;
}

export async function allocateNextUniquePlayerId(): Promise<{
  uniquePlayerSeq: number;
  uniquePlayerId: string;
}> {
  const [latest, policy] = await Promise.all([
    PlayerProfile.find({ uniquePlayerSeq: { $gt: 0 } })
      .sort({ uniquePlayerSeq: -1 })
      .limit(1)
      .lean(),
    SecurityPolicy.findOne({ key: 'default' }).lean(),
  ]);

  const retiredSet = new Set<string>(
    Array.isArray(policy?.retiredUniquePlayerIds)
      ? policy.retiredUniquePlayerIds.map((id: string) => String(id).toUpperCase())
      : []
  );

  let retiredMaxSeq = 0;
  for (const rid of retiredSet) {
    const m = /^(?:MLP|ML-PLY)-(\d+)$/i.exec(rid);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > retiredMaxSeq) retiredMaxSeq = n;
    }
  }

  let nextSeq =
    Math.max(
      Number(latest[0]?.uniquePlayerSeq || 0),
      Number(policy?.lastPlayerSeq || 0),
      retiredMaxSeq
    ) + 1;

  for (let attempt = 0; attempt < 50; attempt++) {
    const candidate = `MLP-${String(nextSeq).padStart(7, '0')}`;
    if (!retiredSet.has(candidate)) {
      const exists = await PlayerProfile.findOne({ uniquePlayerId: candidate }).select('_id').lean();
      if (!exists) {
        await SecurityPolicy.findOneAndUpdate(
          { key: 'default' },
          {
            $setOnInsert: { key: 'default' },
            $max: { lastPlayerSeq: nextSeq },
          },
          { upsert: true, new: true }
        ).catch(async () => {
          // SQLite dualModel fallback without $max
          const cur = await SecurityPolicy.findOne({ key: 'default' });
          if (cur) {
            cur.lastPlayerSeq = Math.max(Number(cur.lastPlayerSeq || 0), nextSeq);
            await cur.save();
          } else {
            await SecurityPolicy.create({ key: 'default', lastPlayerSeq: nextSeq });
          }
        });
        return { uniquePlayerSeq: nextSeq, uniquePlayerId: candidate };
      }
    }
    nextSeq += 1;
  }

  const fallbackSeq = Math.max(nextSeq, (Date.now() % 9000000) + 1000000);
  return {
    uniquePlayerSeq: fallbackSeq,
    uniquePlayerId: `MLP-${String(fallbackSeq).padStart(7, '0')}`,
  };
}

export async function retireUniquePlayerId(uniquePlayerId?: string | null, uniquePlayerSeq?: number | null) {
  const cleanId = String(uniquePlayerId || '').trim().toUpperCase();
  if (!cleanId) return;
  let policy = await SecurityPolicy.findOne({ key: 'default' });
  if (!policy) {
    policy = await SecurityPolicy.create({
      key: 'default',
      lastPlayerSeq: Number(uniquePlayerSeq || 0),
      retiredUniquePlayerIds: [cleanId],
    });
    return;
  }
  const existingRetired = Array.isArray(policy.retiredUniquePlayerIds)
    ? policy.retiredUniquePlayerIds.map((id: string) => String(id).toUpperCase())
    : [];
  if (!existingRetired.includes(cleanId)) {
    existingRetired.push(cleanId);
    policy.retiredUniquePlayerIds = existingRetired;
  }
  const seqFromIdMatch = /^(?:MLP|ML-PLY)-(\d+)$/i.exec(cleanId);
  const seqNum = Math.max(
    Number(policy.lastPlayerSeq || 0),
    Number(uniquePlayerSeq || 0),
    seqFromIdMatch ? Number(seqFromIdMatch[1]) : 0
  );
  policy.lastPlayerSeq = seqNum;
  await policy.save();
}

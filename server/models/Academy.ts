import mongoose, { Schema } from 'mongoose';
import type { Document } from 'mongoose';
import { createDualModel } from '../db/dualModel.ts';

export type AcademyApprovalStatus =
  | 'PENDING_APPROVAL'
  | 'VERIFICATION_PENDING'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ADDITIONAL_INFO_REQUIRED'
  | 'SUSPENDED';

export interface IAcademyImageEntry {
  url: string;
  fileId?: mongoose.Types.ObjectId | null;
  isPrimary?: boolean;
  caption?: string;
}

export interface IAcademyReviewHistoryEntry {
  action: string;
  status: string;
  remarks: string;
  actorId?: mongoose.Types.ObjectId | null;
  actorName: string;
  createdAt: Date;
}

export interface IAcademy extends Document {
  ownerUserId: mongoose.Types.ObjectId;
  name: string;
  logoUrl: string;
  logoFileId?: mongoose.Types.ObjectId | null;
  coverImageUrl: string;
  coverImageFileId?: mongoose.Types.ObjectId | null;
  description: string;
  ownerManagerName: string;
  contactMobile: string;
  contactEmail: string;
  city: string;
  state: string;
  country: string;
  fullAddress: string;
  googleMapsUrl: string;
  latitude?: number | null;
  longitude?: number | null;
  websiteUrl: string;
  socialLinks: {
    instagram: string;
    youtube: string;
    facebook: string;
    twitter: string;
  };
  establishmentYear?: number | null;
  facilities: {
    hostelAvailable: boolean;
    separateBoysGirlsHostel: boolean;
    foodAvailable: boolean;
    transportAvailable: boolean;
    gymFitnessArea: boolean;
    indoorTrainingArea: boolean;
    outdoorGround: boolean;
    swimmingPool: boolean;
    medicalFirstAid: boolean;
    equipmentProvided: boolean;
    changingRooms: boolean;
    washrooms: boolean;
    parkingAvailable: boolean;
  };
  hostelDetails: {
    available: boolean;
    separateBoysGirls: boolean;
    hostelFee: number | null;
    foodCharges: number | null;
    roomSharingInfo: string;
    detailsText: string;
    photos: Array<{ url: string; fileId?: mongoose.Types.ObjectId | null }>;
  };
  feeDetails: {
    feeDisplayMode: 'exact' | 'starting' | 'contact';
    currency: string;
    admissionFee: number | null;
    monthlyFee: number | null;
    quarterlyFee: number | null;
    halfYearlyFee: number | null;
    annualFee: number | null;
    registrationFee: number | null;
    trialClassAvailable: boolean;
    freeTrialAvailable: boolean;
    trialFee: number | null;
    scholarshipInfo: string;
    notes: string;
  };
  images: IAcademyImageEntry[];
  identityVerification: {
    verificationMethod: 'AADHAAR' | 'ALTERNATIVE_GOV_ID';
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
    status: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'INFO_REQUIRED';
    retentionStatus: 'ACTIVE' | 'DELETION_REQUESTED' | 'PURGED';
    deletionRequestedAt?: Date | null;
    verifiedBy?: mongoose.Types.ObjectId | null;
    verifiedAt?: Date | null;
    remarks: string;
  };
  admissionOpen: boolean;
  approvalStatus: AcademyApprovalStatus;
  approvalCycle: number;
  hasPendingReverification: boolean;
  pendingUpdates?: Record<string, any> | null;
  lastUpdatedFields?: Array<Record<string, unknown>>;
  lastUpdatedAt?: Date | null;
  viewsCount: number;
  adminRemarks: string;
  rejectionReason: string;
  infoRequestReason: string;
  suspensionReason: string;
  reviewedBy?: mongoose.Types.ObjectId | null;
  reviewedByName: string;
  reviewedAt?: Date | null;
  submittedAt?: Date | null;
  approvedAt?: Date | null;
  reviewHistory: IAcademyReviewHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const academySchema = new Schema<IAcademy>(
  {
    ownerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 160, index: true },
    logoUrl: { type: String, trim: true, default: '' },
    logoFileId: { type: Schema.Types.ObjectId, ref: 'StoredFile', default: null },
    coverImageUrl: { type: String, trim: true, default: '' },
    coverImageFileId: { type: Schema.Types.ObjectId, ref: 'StoredFile', default: null },
    description: { type: String, required: true, trim: true, maxlength: 2500 },
    ownerManagerName: { type: String, required: true, trim: true, maxlength: 140 },
    contactMobile: { type: String, required: true, trim: true, maxlength: 24 },
    contactEmail: { type: String, trim: true, lowercase: true, default: '', maxlength: 160 },
    city: { type: String, required: true, trim: true, maxlength: 100, index: true },
    state: { type: String, required: true, trim: true, maxlength: 100, index: true },
    country: { type: String, required: true, trim: true, default: 'India', maxlength: 100 },
    fullAddress: { type: String, required: true, trim: true, maxlength: 450 },
    googleMapsUrl: { type: String, trim: true, default: '', maxlength: 600 },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    websiteUrl: { type: String, trim: true, default: '', maxlength: 400 },
    socialLinks: {
      instagram: { type: String, trim: true, default: '', maxlength: 300 },
      youtube: { type: String, trim: true, default: '', maxlength: 300 },
      facebook: { type: String, trim: true, default: '', maxlength: 300 },
      twitter: { type: String, trim: true, default: '', maxlength: 300 },
    },
    establishmentYear: { type: Number, default: null, min: 1850, max: 2100 },
    facilities: {
      hostelAvailable: { type: Boolean, default: false },
      separateBoysGirlsHostel: { type: Boolean, default: false },
      foodAvailable: { type: Boolean, default: false },
      transportAvailable: { type: Boolean, default: false },
      gymFitnessArea: { type: Boolean, default: false },
      indoorTrainingArea: { type: Boolean, default: false },
      outdoorGround: { type: Boolean, default: false },
      swimmingPool: { type: Boolean, default: false },
      medicalFirstAid: { type: Boolean, default: false },
      equipmentProvided: { type: Boolean, default: false },
      changingRooms: { type: Boolean, default: false },
      washrooms: { type: Boolean, default: false },
      parkingAvailable: { type: Boolean, default: false },
    },
    hostelDetails: {
      available: { type: Boolean, default: false },
      separateBoysGirls: { type: Boolean, default: false },
      hostelFee: { type: Number, default: null, min: 0 },
      foodCharges: { type: Number, default: null, min: 0 },
      roomSharingInfo: { type: String, trim: true, default: '', maxlength: 240 },
      detailsText: { type: String, trim: true, default: '', maxlength: 1000 },
      photos: [
        {
          url: { type: String, trim: true, default: '' },
          fileId: { type: Schema.Types.ObjectId, ref: 'StoredFile', default: null },
        },
      ],
    },
    feeDetails: {
      feeDisplayMode: {
        type: String,
        enum: ['exact', 'starting', 'contact'],
        default: 'contact',
      },
      currency: { type: String, trim: true, default: 'INR', maxlength: 12 },
      admissionFee: { type: Number, default: null, min: 0 },
      monthlyFee: { type: Number, default: null, min: 0 },
      quarterlyFee: { type: Number, default: null, min: 0 },
      halfYearlyFee: { type: Number, default: null, min: 0 },
      annualFee: { type: Number, default: null, min: 0 },
      registrationFee: { type: Number, default: null, min: 0 },
      trialClassAvailable: { type: Boolean, default: false },
      freeTrialAvailable: { type: Boolean, default: false },
      trialFee: { type: Number, default: null, min: 0 },
      scholarshipInfo: { type: String, trim: true, default: '', maxlength: 400 },
      notes: { type: String, trim: true, default: '', maxlength: 500 },
    },
    images: {
      type: [
        {
          url: { type: String, required: true, trim: true },
          fileId: { type: Schema.Types.ObjectId, ref: 'StoredFile', default: null },
          isPrimary: { type: Boolean, default: false },
          caption: { type: String, trim: true, default: '', maxlength: 160 },
        },
      ],
      default: [],
    },
    identityVerification: {
      verificationMethod: {
        type: String,
        enum: ['AADHAAR', 'ALTERNATIVE_GOV_ID'],
        default: 'AADHAAR',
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
        enum: ['PENDING', 'VERIFIED', 'REJECTED', 'INFO_REQUIRED'],
        default: 'PENDING',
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
    admissionOpen: { type: Boolean, default: true, index: true },
    approvalStatus: {
      type: String,
      enum: [
        'PENDING_APPROVAL',
        'VERIFICATION_PENDING',
        'UNDER_REVIEW',
        'APPROVED',
        'REJECTED',
        'ADDITIONAL_INFO_REQUIRED',
        'SUSPENDED',
      ],
      default: 'PENDING_APPROVAL',
      index: true,
    },
    approvalCycle: { type: Number, default: 0, min: 0 },
    hasPendingReverification: { type: Boolean, default: false, index: true },
    pendingUpdates: { type: Schema.Types.Mixed, default: null },
    lastUpdatedFields: { type: [Schema.Types.Mixed], default: [] },
    lastUpdatedAt: { type: Date, default: null },
    viewsCount: { type: Number, default: 0, min: 0 },
    adminRemarks: { type: String, trim: true, default: '', maxlength: 500 },
    rejectionReason: { type: String, trim: true, default: '', maxlength: 500 },
    infoRequestReason: { type: String, trim: true, default: '', maxlength: 500 },
    suspensionReason: { type: String, trim: true, default: '', maxlength: 500 },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedByName: { type: String, trim: true, default: '', maxlength: 120 },
    reviewedAt: { type: Date, default: null },
    submittedAt: { type: Date, default: Date.now },
    approvedAt: { type: Date, default: null },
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

academySchema.index({ approvalStatus: 1, createdAt: -1 });
academySchema.index({ city: 1, state: 1, approvalStatus: 1 });

const MongooseAcademy = mongoose.model<IAcademy>('Academy', academySchema);
export const Academy = createDualModel<IAcademy>('academies', MongooseAcademy);

export interface IAcademySportProgram extends Document {
  academyId: mongoose.Types.ObjectId;
  sportName: string;
  category: string;
  skillLevels: Array<'Beginner' | 'Intermediate' | 'Advanced'>;
  ageGroups: string[];
  genderBatches: Array<'Boys' | 'Girls'>;
  coachingAvailable: boolean;
  trainingDays: string;
  trainingTimings: string;
  batchCapacity?: number | null;
  coachCount?: number | null;
  coachQualifications: string;
  feeMode?: 'inherit' | 'exact' | 'starting' | 'contact';
  admissionFee?: number | null;
  monthlyFee?: number | null;
  quarterlyFee?: number | null;
  annualFee?: number | null;
  feeNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const academySportProgramSchema = new Schema<IAcademySportProgram>(
  {
    academyId: { type: Schema.Types.ObjectId, ref: 'Academy', required: true, index: true },
    sportName: { type: String, required: true, trim: true, maxlength: 80, index: true },
    category: { type: String, trim: true, default: '', maxlength: 100 },
    skillLevels: [{ type: String, enum: ['Beginner', 'Intermediate', 'Advanced'] }],
    ageGroups: [{ type: String, trim: true, maxlength: 60 }],
    genderBatches: [{ type: String, enum: ['Boys', 'Girls', 'All', 'Mixed'] }],
    coachingAvailable: { type: Boolean, default: true },
    trainingDays: { type: String, trim: true, default: '', maxlength: 140 },
    trainingTimings: { type: String, trim: true, default: '', maxlength: 220 },
    batchCapacity: { type: Number, default: null, min: 0 },
    coachCount: { type: Number, default: null, min: 0 },
    coachQualifications: { type: String, trim: true, default: '', maxlength: 260 },
    feeMode: {
      type: String,
      enum: ['inherit', 'exact', 'starting', 'contact'],
      default: 'inherit',
    },
    admissionFee: { type: Number, default: null, min: 0 },
    monthlyFee: { type: Number, default: null, min: 0 },
    quarterlyFee: { type: Number, default: null, min: 0 },
    annualFee: { type: Number, default: null, min: 0 },
    feeNotes: { type: String, trim: true, default: '', maxlength: 300 },
  },
  { timestamps: true }
);

academySportProgramSchema.pre('validate', function () {
  if (Array.isArray(this.genderBatches)) {
    const out: Array<'Boys' | 'Girls'> = [];
    for (const raw of this.genderBatches as unknown[]) {
      const val = String(raw || '').trim();
      if (val === 'Mixed' || val === 'All') {
        out.push('Boys', 'Girls');
      } else if (val === 'Boys' || val === 'Girls') {
        out.push(val);
      }
    }
    this.genderBatches = Array.from(new Set(out));
  }
});

const MongooseAcademySportProgram = mongoose.model<IAcademySportProgram>(
  'AcademySportProgram',
  academySportProgramSchema
);
export const AcademySportProgram = createDualModel<IAcademySportProgram>(
  'academysportprograms',
  MongooseAcademySportProgram
);

export interface IAcademyCoach extends Document {
  academyId: mongoose.Types.ObjectId;
  name: string;
  photoUrl: string;
  sportName: string;
  role: string;
  experienceYears?: number | null;
  qualifications: string;
  achievements: string;
  bio: string;
  createdAt: Date;
  updatedAt: Date;
}

const academyCoachSchema = new Schema<IAcademyCoach>(
  {
    academyId: { type: Schema.Types.ObjectId, ref: 'Academy', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    photoUrl: { type: String, trim: true, default: '' },
    sportName: { type: String, trim: true, default: '', maxlength: 80 },
    role: { type: String, trim: true, default: 'Coach', maxlength: 100 },
    experienceYears: { type: Number, default: null, min: 0, max: 80 },
    qualifications: { type: String, trim: true, default: '', maxlength: 260 },
    achievements: { type: String, trim: true, default: '', maxlength: 400 },
    bio: { type: String, trim: true, default: '', maxlength: 600 },
  },
  { timestamps: true }
);

const MongooseAcademyCoach = mongoose.model<IAcademyCoach>('AcademyCoach', academyCoachSchema);
export const AcademyCoach = createDualModel<IAcademyCoach>(
  'academycoaches',
  MongooseAcademyCoach
);

export interface IAcademyTrialBookingMeta {
  sportProgramId?: string;
  sportName: string;
  preferredDate: string;
  preferredSlot: string;
  experienceLevel: string;
  playerUniqueId: string;
  status: 'REQUESTED' | 'CONFIRMED' | 'RESCHEDULED';
  updatedAt?: Date | null;
}

export interface IAcademyEnquiryThread extends Document {
  academyId: mongoose.Types.ObjectId;
  academyName: string;
  academyOwnerUserId: mongoose.Types.ObjectId;
  enquirerUserId: mongoose.Types.ObjectId;
  enquirerName: string;
  enquirerMobile: string;
  sportInterest: string;
  ageGroup: string;
  enquiryKind: 'GENERAL' | 'TRIAL_BOOKING';
  trialBooking?: IAcademyTrialBookingMeta | null;
  lastMessagePreview: string;
  lastMessageAt: Date;
  unreadForOwner: number;
  unreadForEnquirer: number;
  status: 'OPEN' | 'CLOSED';
  createdAt: Date;
  updatedAt: Date;
}

const academyEnquiryThreadSchema = new Schema<IAcademyEnquiryThread>(
  {
    academyId: { type: Schema.Types.ObjectId, ref: 'Academy', required: true, index: true },
    academyName: { type: String, required: true, trim: true, maxlength: 160 },
    academyOwnerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    enquirerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    enquirerName: { type: String, required: true, trim: true, maxlength: 140 },
    enquirerMobile: { type: String, trim: true, default: '', maxlength: 24 },
    sportInterest: { type: String, trim: true, default: '', maxlength: 80 },
    ageGroup: { type: String, trim: true, default: '', maxlength: 60 },
    enquiryKind: { type: String, enum: ['GENERAL', 'TRIAL_BOOKING'], default: 'GENERAL' },
    trialBooking: { type: Schema.Types.Mixed, default: null },
    lastMessagePreview: { type: String, trim: true, default: '', maxlength: 240 },
    lastMessageAt: { type: Date, default: Date.now, index: true },
    unreadForOwner: { type: Number, default: 0, min: 0 },
    unreadForEnquirer: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['OPEN', 'CLOSED'], default: 'OPEN' },
  },
  { timestamps: true }
);

academyEnquiryThreadSchema.index({ academyId: 1, enquirerUserId: 1 }, { unique: true });

const MongooseAcademyEnquiryThread = mongoose.model<IAcademyEnquiryThread>(
  'AcademyEnquiryThread',
  academyEnquiryThreadSchema
);
export const AcademyEnquiryThread = createDualModel<IAcademyEnquiryThread>(
  'academyenquirythreads',
  MongooseAcademyEnquiryThread
);

export interface IAcademyEnquiryMessage extends Document {
  threadId: mongoose.Types.ObjectId;
  academyId: mongoose.Types.ObjectId;
  senderUserId: mongoose.Types.ObjectId;
  senderName: string;
  senderRole: 'ENQUIRER' | 'ACADEMY_OWNER';
  message: string;
  isRead: boolean;
  readAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const academyEnquiryMessageSchema = new Schema<IAcademyEnquiryMessage>(
  {
    threadId: {
      type: Schema.Types.ObjectId,
      ref: 'AcademyEnquiryThread',
      required: true,
      index: true,
    },
    academyId: { type: Schema.Types.ObjectId, ref: 'Academy', required: true, index: true },
    senderUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    senderName: { type: String, required: true, trim: true, maxlength: 140 },
    senderRole: { type: String, enum: ['ENQUIRER', 'ACADEMY_OWNER'], required: true },
    message: { type: String, required: true, trim: true, maxlength: 1500 },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

academyEnquiryMessageSchema.index({ threadId: 1, createdAt: 1 });

const MongooseAcademyEnquiryMessage = mongoose.model<IAcademyEnquiryMessage>(
  'AcademyEnquiryMessage',
  academyEnquiryMessageSchema
);
export const AcademyEnquiryMessage = createDualModel<IAcademyEnquiryMessage>(
  'academyenquirymessages',
  MongooseAcademyEnquiryMessage
);

export interface IAcademyBookmark extends Document {
  userId: mongoose.Types.ObjectId;
  academyId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const academyBookmarkSchema = new Schema<IAcademyBookmark>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    academyId: { type: Schema.Types.ObjectId, ref: 'Academy', required: true, index: true },
  },
  { timestamps: true }
);

academyBookmarkSchema.index({ userId: 1, academyId: 1 }, { unique: true });

const MongooseAcademyBookmark = mongoose.model<IAcademyBookmark>(
  'AcademyBookmark',
  academyBookmarkSchema
);
export const AcademyBookmark = createDualModel<IAcademyBookmark>(
  'academybookmarks',
  MongooseAcademyBookmark
);

export interface IAcademyReport extends Document {
  academyId: mongoose.Types.ObjectId;
  reporterUserId: mongoose.Types.ObjectId;
  reason: string;
  details: string;
  status: 'OPEN' | 'REVIEWED' | 'DISMISSED';
  createdAt: Date;
  updatedAt: Date;
}

const academyReportSchema = new Schema<IAcademyReport>(
  {
    academyId: { type: Schema.Types.ObjectId, ref: 'Academy', required: true, index: true },
    reporterUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true, trim: true, maxlength: 160 },
    details: { type: String, trim: true, default: '', maxlength: 800 },
    status: { type: String, enum: ['OPEN', 'REVIEWED', 'DISMISSED'], default: 'OPEN' },
  },
  { timestamps: true }
);

const MongooseAcademyReport = mongoose.model<IAcademyReport>('AcademyReport', academyReportSchema);
export const AcademyReport = createDualModel<IAcademyReport>(
  'academyreports',
  MongooseAcademyReport
);

export type AcademyRole = 'OWNER' | 'COACH' | 'MANAGER' | 'PLAYER';
export type AcademyMembershipStatus = 'ACTIVE' | 'REMOVED' | 'LEFT';

export interface IAcademyMembership extends Document {
  academyId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  playerProfileId?: mongoose.Types.ObjectId | null;
  roleInAcademy: AcademyRole;
  joinedAt: Date;
  status: AcademyMembershipStatus;
  removedReason: string;
  leftReason: string;
  removedByUserId?: mongoose.Types.ObjectId | null;
  removedAt?: Date | null;
  leftAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const academyMembershipSchema = new Schema<IAcademyMembership>(
  {
    academyId: { type: Schema.Types.ObjectId, ref: 'Academy', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    playerProfileId: {
      type: Schema.Types.ObjectId,
      ref: 'PlayerProfile',
      default: null,
      index: true,
    },
    roleInAcademy: {
      type: String,
      enum: ['OWNER', 'COACH', 'MANAGER', 'PLAYER'],
      default: 'PLAYER',
    },
    joinedAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['ACTIVE', 'REMOVED', 'LEFT'],
      default: 'ACTIVE',
      index: true,
    },
    removedReason: { type: String, trim: true, default: '', maxlength: 400 },
    leftReason: { type: String, trim: true, default: '', maxlength: 400 },
    removedByUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    removedAt: { type: Date, default: null },
    leftAt: { type: Date, default: null },
  },
  { timestamps: true }
);

academyMembershipSchema.index({ academyId: 1, userId: 1 }, { unique: true });
academyMembershipSchema.index({ userId: 1, status: 1 });
academyMembershipSchema.index({ academyId: 1, status: 1 });

const MongooseAcademyMembership = mongoose.model<IAcademyMembership>(
  'AcademyMembership',
  academyMembershipSchema
);
export const AcademyMembership = createDualModel<IAcademyMembership>(
  'academymemberships',
  MongooseAcademyMembership
);

export type AcademyConnectionDirection = 'PLAYER_TO_ACADEMY' | 'ACADEMY_TO_PLAYER';
export type AcademyConnectionStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface IAcademyConnectionRequest extends Document {
  academyId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  playerProfileId?: mongoose.Types.ObjectId | null;
  uniquePlayerId: string;
  direction: AcademyConnectionDirection;
  requestedRole: 'PLAYER' | 'COACH' | 'MANAGER';
  message: string;
  status: AcademyConnectionStatus;
  initiatedByUserId?: mongoose.Types.ObjectId | null;
  reviewedBy?: mongoose.Types.ObjectId | null;
  reviewedAt?: Date | null;
  rejectionReason: string;
  createdAt: Date;
  updatedAt: Date;
}

const academyConnectionRequestSchema = new Schema<IAcademyConnectionRequest>(
  {
    academyId: { type: Schema.Types.ObjectId, ref: 'Academy', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    playerProfileId: { type: Schema.Types.ObjectId, ref: 'PlayerProfile', default: null },
    uniquePlayerId: { type: String, trim: true, default: '' },
    direction: {
      type: String,
      enum: ['PLAYER_TO_ACADEMY', 'ACADEMY_TO_PLAYER'],
      required: true,
    },
    requestedRole: {
      type: String,
      enum: ['PLAYER', 'COACH', 'MANAGER'],
      default: 'PLAYER',
    },
    message: { type: String, trim: true, default: '', maxlength: 500 },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'],
      default: 'PENDING',
      index: true,
    },
    initiatedByUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, default: '', maxlength: 400 },
  },
  { timestamps: true }
);

academyConnectionRequestSchema.index({ academyId: 1, userId: 1, status: 1 });
academyConnectionRequestSchema.index({ userId: 1, status: 1 });

const MongooseAcademyConnectionRequest = mongoose.model<IAcademyConnectionRequest>(
  'AcademyConnectionRequest',
  academyConnectionRequestSchema
);
export const AcademyConnectionRequest = createDualModel<IAcademyConnectionRequest>(
  'academyconnectionrequests',
  MongooseAcademyConnectionRequest
);

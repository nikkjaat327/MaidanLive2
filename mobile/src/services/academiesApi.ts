import { customerApi, getViewerApi, publicApi } from '../api/client';

export type AcademyRole = 'OWNER' | 'PLAYER' | 'COACH' | 'MANAGER';

export type AcademyApprovalStatus =
  | 'PENDING_APPROVAL'
  | 'VERIFICATION_PENDING'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ADDITIONAL_INFO_REQUIRED'
  | 'SUSPENDED';

export interface AcademySummaryRef {
  id: string;
  name: string;
  city?: string;
  state?: string;
  logoUrl?: string;
  isVerified?: boolean;
}

export interface AcademyMembershipItem {
  id: string;
  academyId: string;
  userId?: string;
  playerProfileId?: string | null;
  uniquePlayerId?: string;
  fullName?: string;
  profilePhotoUrl?: string;
  city?: string;
  state?: string;
  roleInAcademy: AcademyRole;
  status?: 'ACTIVE' | 'REMOVED' | 'LEFT';
  isOwner?: boolean;
  isVerifiedPlayer?: boolean;
  joinedAt?: string | null;
  sports?: Array<{ sportName: string; playingRole?: string }>;
  academy?: AcademySummaryRef | null;
}

export interface AcademyConnectionRequestItem {
  id: string;
  academyId: string;
  requestedRole: 'PLAYER' | 'COACH' | 'MANAGER' | string;
  message?: string;
  status?: string;
  createdAt?: string;
  academy?: AcademySummaryRef | null;
}

export interface AcademyConnectionRequestData {
  id: string;
  academyId: string;
  academy?: AcademySummaryRef | null;
  userId: string;
  playerProfileId?: string | null;
  uniquePlayerId?: string;
  playerName?: string;
  playerPhotoUrl?: string;
  playerCity?: string;
  playerState?: string;
  isVerifiedPlayer?: boolean;
  direction: 'PLAYER_TO_ACADEMY' | 'ACADEMY_TO_PLAYER';
  requestedRole: 'PLAYER' | 'COACH' | 'MANAGER';
  message?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  rejectionReason?: string;
  reviewedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AcademyConnectionHistoryItem {
  id: string;
  kind: 'MEMBERSHIP' | 'REQUEST';
  academyId?: string;
  academyName?: string;
  userId?: string;
  playerName?: string;
  uniquePlayerId?: string;
  direction?: 'PLAYER_TO_ACADEMY' | 'ACADEMY_TO_PLAYER';
  status: string;
  roleInAcademy: string;
  reason?: string;
  timestamp?: string | null;
}

export interface AcademyPlayerLookupItem {
  playerProfileId: string;
  userId: string;
  uniquePlayerId: string;
  fullName: string;
  profilePhotoUrl?: string;
  city?: string;
  state?: string;
  sports?: Array<{ sportName: string; playingRole?: string }>;
}

export interface AcademyConnectionsResponse {
  myRole: AcademyRole | null;
  affiliationMode: 'SINGLE' | 'MULTIPLE';
  members: AcademyMembershipItem[];
  incomingRequests: AcademyConnectionRequestData[];
  outgoingInvitations: AcademyConnectionRequestData[];
  history: AcademyConnectionHistoryItem[];
}

export interface MyAcademyConnectionsResponse {
  affiliationMode: 'SINGLE' | 'MULTIPLE';
  memberships: AcademyMembershipItem[];
  incomingInvitations: AcademyConnectionRequestItem[];
  outgoingRequests: AcademyConnectionRequestItem[];
  history: Array<Record<string, unknown>>;
}

export interface AcademyImageEntry {
  url: string;
  fileId?: string | null;
  isPrimary?: boolean;
  caption?: string;
}

export interface AcademySportProgram {
  id?: string;
  sportName: string;
  category?: string;
  skillLevels: Array<'Beginner' | 'Intermediate' | 'Advanced'>;
  ageGroups: string[];
  genderBatches: Array<'Boys' | 'Girls'>;
  coachingAvailable?: boolean;
  trainingDays?: string;
  trainingTimings?: string;
  batchCapacity?: number | null;
  coachCount?: number | null;
  coachQualifications?: string;
  feeMode?: 'inherit' | 'exact' | 'starting' | 'contact' | '';
  admissionFee?: number | null;
  monthlyFee?: number | null;
  quarterlyFee?: number | null;
  annualFee?: number | null;
  feeNotes?: string;
}

export interface AcademyCoach {
  id?: string;
  name: string;
  photoUrl?: string;
  sportName?: string;
  role?: string;
  experienceYears?: number | null;
  qualifications?: string;
  achievements?: string;
  bio?: string;
}

export interface AcademyFacilities {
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
}

export interface AcademyHostelDetails {
  available: boolean;
  separateBoysGirls: boolean;
  hostelFee: number | null;
  foodCharges: number | null;
  roomSharingInfo: string;
  detailsText: string;
  photos?: Array<{ url: string; fileId?: string | null }>;
}

export interface AcademyFeeDetails {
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
}

export interface AcademyData {
  id: string;
  _id?: string;
  name: string;
  logoUrl?: string;
  coverImageUrl?: string;
  canEditCover?: boolean;
  description: string;
  ownerManagerName: string;
  contactMobile: string;
  contactEmail?: string;
  city: string;
  state: string;
  country: string;
  fullAddress: string;
  googleMapsUrl?: string;
  latitude?: number | null;
  longitude?: number | null;
  websiteUrl?: string;
  socialLinks?: {
    instagram?: string;
    youtube?: string;
    facebook?: string;
    twitter?: string;
  };
  establishmentYear?: number | null;
  facilities: AcademyFacilities;
  hostelDetails: AcademyHostelDetails;
  feeDetails: AcademyFeeDetails;
  images: AcademyImageEntry[];
  admissionOpen: boolean;
  approvalStatus: AcademyApprovalStatus;
  hasPendingReverification?: boolean;
  pendingUpdates?: Record<string, unknown> | null;
  identityVerification?: {
    verificationMethod: 'AADHAAR' | 'ALTERNATIVE_GOV_ID';
    aadhaarMasked?: string;
    alternativeIdType?: string;
    alternativeIdMasked?: string;
    hasIdentityDoc: boolean;
    identityDocName?: string;
    identityDocMimeType?: string;
    status?: string;
    remarks?: string;
  };
  adminRemarks?: string;
  rejectionReason?: string;
  infoRequestReason?: string;
  suspensionReason?: string;
  viewsCount?: number;
  approvedAt?: string | null;
  submittedAt?: string | null;
  createdAt?: string;
  sports: AcademySportProgram[];
  coaches: AcademyCoach[];
  enquiryStats?: { total: number; unread: number };
}

export interface AcademyTrialBookingMeta {
  sportProgramId?: string;
  sportName: string;
  preferredDate: string;
  preferredSlot: string;
  experienceLevel: string;
  playerUniqueId?: string;
  status: 'REQUESTED' | 'CONFIRMED' | 'RESCHEDULED';
  updatedAt?: string | null;
}

export interface AcademyEnquiryThread {
  id: string;
  academyId: string;
  academyName: string;
  academyOwnerUserId: string;
  enquirerUserId: string;
  enquirerName: string;
  enquirerMobile: string;
  sportInterest?: string;
  ageGroup?: string;
  enquiryKind?: 'GENERAL' | 'TRIAL_BOOKING';
  trialBooking?: AcademyTrialBookingMeta | null;
  lastMessagePreview: string;
  lastMessageAt: string;
  unreadForOwner: number;
  unreadForEnquirer: number;
  status: 'OPEN' | 'CLOSED';
}

export interface AcademyEnquiryMessage {
  id: string;
  threadId: string;
  academyId: string;
  senderUserId: string;
  senderName: string;
  senderRole: 'ENQUIRER' | 'ACADEMY_OWNER';
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AcademyPublicListParams {
  search?: string;
  sport?: string;
  city?: string;
  state?: string;
  hostel?: boolean;
  admissionOpen?: boolean;
  genderBatch?: string;
  ageGroup?: string;
  level?: string;
  maxFee?: number;
  facilities?: string[];
  sort?: 'recent' | 'alpha' | 'location';
  page?: number;
  limit?: number;
}

export interface AcademyPublicListResponse {
  academies: AcademyData[];
  total: number;
  page: number;
  totalPages: number;
}

export interface MyAcademySummaryResponse {
  ownedCount: number;
  unreadEnquiries: number;
  academies: Array<{
    id: string;
    name: string;
    approvalStatus: string;
    admissionOpen: boolean;
    city: string;
    state: string;
    hasPendingReverification?: boolean;
  }>;
}

export type AcademyFacilityFilterKey =
  | 'gymFitnessArea'
  | 'indoorTrainingArea'
  | 'outdoorGround'
  | 'swimmingPool'
  | 'medicalFirstAid'
  | 'transportAvailable'
  | 'foodAvailable'
  | 'equipmentProvided';

export const ACADEMY_FACILITY_FILTERS: Array<{
  key: AcademyFacilityFilterKey;
  label: string;
  shortLabel: string;
}> = [
  { key: 'gymFitnessArea', label: 'Gym', shortLabel: 'Gym' },
  { key: 'indoorTrainingArea', label: 'Indoor', shortLabel: 'Indoor' },
  { key: 'outdoorGround', label: 'Outdoor Ground', shortLabel: 'Ground' },
  { key: 'swimmingPool', label: 'Pool', shortLabel: 'Pool' },
  { key: 'medicalFirstAid', label: 'Medical Aid', shortLabel: 'Medical' },
  { key: 'transportAvailable', label: 'Transport', shortLabel: 'Transport' },
  { key: 'foodAvailable', label: 'Mess / Food', shortLabel: 'Mess' },
  { key: 'equipmentProvided', label: 'Equipment', shortLabel: 'Equipment' },
];

export const ACADEMY_SPORT_OPTIONS = [
  'Cricket',
  'Kabaddi',
  'Football',
  'Volleyball',
  'Other',
] as const;

export function formatAcademyFeeSummary(ac: AcademyData): string {
  const customSports = (ac.sports || []).filter(
    (sp) =>
      sp &&
      (sp.feeMode === 'exact' || sp.feeMode === 'starting') &&
      ((sp.monthlyFee !== null && sp.monthlyFee !== undefined) ||
        (sp.annualFee !== null && sp.annualFee !== undefined))
  );
  const f = ac.feeDetails;
  if ((!f || f.feeDisplayMode === 'contact') && customSports.length > 0) {
    const minMonthly = customSports
      .map((s) => s.monthlyFee)
      .filter((v): v is number => typeof v === 'number' && v >= 0);
    if (minMonthly.length > 0) {
      return `From ₹${Math.min(...minMonthly).toLocaleString('en-IN')}/mo`;
    }
    const minAnnual = customSports
      .map((s) => s.annualFee)
      .filter((v): v is number => typeof v === 'number' && v >= 0);
    if (minAnnual.length > 0) {
      return `From ₹${Math.min(...minAnnual).toLocaleString('en-IN')}/yr`;
    }
  }
  if (!f || f.feeDisplayMode === 'contact') return 'Contact for Fees';
  const suffix = customSports.length > 0 ? ' (Game-wise)' : '';
  if (f.monthlyFee !== null && f.monthlyFee !== undefined) {
    return `${f.feeDisplayMode === 'starting' ? 'From ' : ''}₹${f.monthlyFee.toLocaleString('en-IN')}/mo${suffix}`;
  }
  if (f.annualFee !== null && f.annualFee !== undefined) {
    return `${f.feeDisplayMode === 'starting' ? 'From ' : ''}₹${f.annualFee.toLocaleString('en-IN')}/yr${suffix}`;
  }
  return 'Contact for Fees';
}

export const academiesApi = {
  async listPublicAcademies(
    params?: AcademyPublicListParams
  ): Promise<AcademyPublicListResponse> {
    const query = {
      ...params,
      facilities: params?.facilities?.length ? params.facilities.join(',') : undefined,
    };
    const { data } = await publicApi.get<AcademyPublicListResponse>('/academies', {
      params: query,
    });
    return {
      academies: Array.isArray(data?.academies) ? data.academies : [],
      total: Number(data?.total || 0),
      page: Number(data?.page || 1),
      totalPages: Math.max(1, Number(data?.totalPages || 1)),
    };
  },

  async getAcademyDetail(id: string): Promise<AcademyData> {
    const api = await getViewerApi();
    const { data } = await api.get<{ academy: AcademyData }>(
      `/academies/${encodeURIComponent(id)}`
    );
    return data.academy;
  },

  async getMySummary(): Promise<MyAcademySummaryResponse> {
    const { data } = await customerApi.get<MyAcademySummaryResponse>(
      '/academies/me/summary'
    );
    return {
      ownedCount: Number(data?.ownedCount || 0),
      unreadEnquiries: Number(data?.unreadEnquiries || 0),
      academies: Array.isArray(data?.academies) ? data.academies : [],
    };
  },

  async getMyAcademies(): Promise<AcademyData[]> {
    const { data } = await customerApi.get<{ academies: AcademyData[] }>('/academies/me');
    return Array.isArray(data?.academies) ? data.academies : [];
  },

  async getMyBookmarks(): Promise<string[]> {
    const { data } = await customerApi.get<{ academyIds: string[] }>(
      '/academies/bookmarks/me'
    );
    return Array.isArray(data?.academyIds) ? data.academyIds : [];
  },

  async toggleBookmark(id: string): Promise<{ bookmarked: boolean }> {
    const { data } = await customerApi.post<{ bookmarked: boolean }>(
      `/academies/${encodeURIComponent(id)}/bookmark`
    );
    return data;
  },

  async startEnquiry(
    academyId: string,
    payload: {
      message: string;
      sportInterest?: string;
      ageGroup?: string;
      mobile?: string;
      enquiryKind?: 'GENERAL' | 'TRIAL_BOOKING';
      trialBooking?: {
        sportProgramId?: string;
        sportName: string;
        preferredDate: string;
        preferredSlot: string;
        experienceLevel?: string;
      };
    }
  ): Promise<{ thread: AcademyEnquiryThread; message: AcademyEnquiryMessage }> {
    const { data } = await customerApi.post<{
      thread: AcademyEnquiryThread;
      message: AcademyEnquiryMessage;
    }>(`/academies/${encodeURIComponent(academyId)}/enquiries`, payload);
    return data;
  },

  async getMyConnections(): Promise<MyAcademyConnectionsResponse> {
    const { data } = await customerApi.get<MyAcademyConnectionsResponse>(
      '/academies/connections/me'
    );
    return {
      affiliationMode: data?.affiliationMode === 'SINGLE' ? 'SINGLE' : 'MULTIPLE',
      memberships: Array.isArray(data?.memberships) ? data.memberships : [],
      incomingInvitations: Array.isArray(data?.incomingInvitations)
        ? data.incomingInvitations
        : [],
      outgoingRequests: Array.isArray(data?.outgoingRequests) ? data.outgoingRequests : [],
      history: Array.isArray(data?.history) ? data.history : [],
    };
  },

  async respondToConnectionRequest(
    requestId: string,
    decision: 'ACCEPT' | 'REJECT',
    reason?: string
  ): Promise<void> {
    await customerApi.post(
      `/academies/connection-requests/${encodeURIComponent(requestId)}/respond`,
      { decision, reason }
    );
  },

  async cancelConnectionRequest(requestId: string): Promise<void> {
    await customerApi.delete(
      `/academies/connection-requests/${encodeURIComponent(requestId)}`
    );
  },

  async leaveAcademy(academyId: string, reason: string): Promise<void> {
    await customerApi.post(`/academies/${encodeURIComponent(academyId)}/leave`, {
      reason,
    });
  },

  async getAcademyPublicMembers(academyId: string): Promise<AcademyMembershipItem[]> {
    const api = await getViewerApi();
    const { data } = await api.get<{ members: AcademyMembershipItem[] }>(
      `/academies/${encodeURIComponent(academyId)}/members`
    );
    return Array.isArray(data?.members) ? data.members : [];
  },

  async requestAcademyConnection(academyId: string, message?: string): Promise<void> {
    await customerApi.post(
      `/academies/${encodeURIComponent(academyId)}/connection-requests`,
      { message }
    );
  },

  async reportAcademy(academyId: string, reason: string, details?: string): Promise<void> {
    await customerApi.post(`/academies/${encodeURIComponent(academyId)}/report`, {
      reason,
      details,
    });
  },

  async listMyEnquiries(): Promise<{
    sentThreads: AcademyEnquiryThread[];
    receivedThreads: AcademyEnquiryThread[];
    totalUnread: number;
  }> {
    const { data } = await customerApi.get<{
      sentThreads?: AcademyEnquiryThread[];
      receivedThreads?: AcademyEnquiryThread[];
      totalUnread?: number;
    }>('/enquiries/me');
    return {
      sentThreads: Array.isArray(data?.sentThreads) ? data.sentThreads : [],
      receivedThreads: Array.isArray(data?.receivedThreads) ? data.receivedThreads : [],
      totalUnread: Number(data?.totalUnread || 0),
    };
  },

  async getEnquiryMessages(threadId: string): Promise<{
    thread: AcademyEnquiryThread;
    messages: AcademyEnquiryMessage[];
  }> {
    const { data } = await customerApi.get<{
      thread: AcademyEnquiryThread;
      messages: AcademyEnquiryMessage[];
    }>(`/enquiries/${encodeURIComponent(threadId)}/messages`);
    return {
      thread: data.thread,
      messages: Array.isArray(data?.messages) ? data.messages : [],
    };
  },

  async sendEnquiryMessage(
    threadId: string,
    message: string
  ): Promise<{ message: AcademyEnquiryMessage; thread: AcademyEnquiryThread }> {
    const { data } = await customerApi.post<{
      message: AcademyEnquiryMessage;
      thread: AcademyEnquiryThread;
    }>(`/enquiries/${encodeURIComponent(threadId)}/messages`, { message });
    return data;
  },

  async markEnquiryRead(threadId: string): Promise<void> {
    await customerApi.post(`/enquiries/${encodeURIComponent(threadId)}/read`);
  },

  async getOwnerAcademyDetail(id: string): Promise<AcademyData> {
    const { data } = await customerApi.get<{ academy: AcademyData }>(
      `/academies/${encodeURIComponent(id)}/owner`
    );
    return data.academy;
  },

  async createAcademy(payload: Record<string, unknown>): Promise<AcademyData> {
    const { data } = await customerApi.post<{ academy: AcademyData }>('/academies', payload);
    return data.academy;
  },

  async updateAcademy(
    id: string,
    payload: Record<string, unknown>
  ): Promise<{ academy: AcademyData; pendingReverificationTriggered: boolean }> {
    const { data } = await customerApi.patch<{
      academy: AcademyData;
      pendingReverificationTriggered: boolean;
    }>(`/academies/${encodeURIComponent(id)}`, payload);
    return data;
  },

  async toggleAdmission(
    id: string,
    admissionOpen?: boolean
  ): Promise<{ id: string; admissionOpen: boolean }> {
    const { data } = await customerApi.patch<{ id: string; admissionOpen: boolean }>(
      `/academies/${encodeURIComponent(id)}/admission`,
      admissionOpen !== undefined ? { admissionOpen } : {}
    );
    return data;
  },

  async updateCover(
    id: string,
    coverImageUrl: string
  ): Promise<{ id: string; coverImageUrl: string }> {
    const { data } = await customerApi.patch<{ id: string; coverImageUrl: string }>(
      `/academies/${encodeURIComponent(id)}/cover`,
      { coverImageUrl }
    );
    return data;
  },

  async getAcademyConnections(academyId: string): Promise<AcademyConnectionsResponse> {
    const { data } = await customerApi.get<AcademyConnectionsResponse>(
      `/academies/${encodeURIComponent(academyId)}/connections`
    );
    return {
      myRole: data?.myRole ?? null,
      affiliationMode: data?.affiliationMode === 'SINGLE' ? 'SINGLE' : 'MULTIPLE',
      members: Array.isArray(data?.members) ? data.members : [],
      incomingRequests: Array.isArray(data?.incomingRequests) ? data.incomingRequests : [],
      outgoingInvitations: Array.isArray(data?.outgoingInvitations)
        ? data.outgoingInvitations
        : [],
      history: Array.isArray(data?.history) ? data.history : [],
    };
  },

  async searchPlayersForAcademy(q: string): Promise<AcademyPlayerLookupItem[]> {
    const { data } = await customerApi.get<{ players?: AcademyPlayerLookupItem[] }>(
      '/academies/players/lookup',
      { params: { q } }
    );
    return Array.isArray(data?.players) ? data.players : [];
  },

  async invitePlayerToAcademy(
    academyId: string,
    payload: {
      uniquePlayerId?: string;
      playerProfileId?: string;
      userId?: string;
      requestedRole?: 'PLAYER' | 'COACH' | 'MANAGER';
      message?: string;
    }
  ): Promise<{ request: AcademyConnectionRequestData }> {
    const { data } = await customerApi.post<{ request: AcademyConnectionRequestData }>(
      `/academies/${encodeURIComponent(academyId)}/invitations`,
      payload
    );
    return data;
  },

  async updateMemberRole(
    academyId: string,
    userId: string,
    roleInAcademy: 'PLAYER' | 'COACH' | 'MANAGER'
  ): Promise<{ membership: AcademyMembershipItem }> {
    const { data } = await customerApi.patch<{ membership: AcademyMembershipItem }>(
      `/academies/${encodeURIComponent(academyId)}/members/${encodeURIComponent(userId)}/role`,
      { roleInAcademy }
    );
    return data;
  },

  async removeAcademyMember(
    academyId: string,
    userId: string,
    reason: string
  ): Promise<{ ok: boolean; membership: AcademyMembershipItem }> {
    const { data } = await customerApi.post<{
      ok: boolean;
      membership: AcademyMembershipItem;
    }>(
      `/academies/${encodeURIComponent(academyId)}/members/${encodeURIComponent(userId)}/remove`,
      { reason }
    );
    return data;
  },

  async updateTrialBookingStatus(
    threadId: string,
    payload: {
      status: 'CONFIRMED' | 'RESCHEDULED';
      preferredDate?: string;
      preferredSlot?: string;
      note?: string;
    }
  ): Promise<{ thread: AcademyEnquiryThread; message: AcademyEnquiryMessage }> {
    const { data } = await customerApi.patch<{
      thread: AcademyEnquiryThread;
      message: AcademyEnquiryMessage;
    }>(`/enquiries/${encodeURIComponent(threadId)}/trial-status`, payload);
    return data;
  },
};

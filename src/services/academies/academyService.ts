import type {
  AcademyConnectionHistoryItem,
  AcademyConnectionRequestData,
  AcademyData,
  AcademyEnquiryMessage,
  AcademyEnquiryThread,
  AcademyMembershipData,
  AcademyRole,
  VerificationAuditLogEntry,
} from '../../types/index.ts';
import { adminApi, customerApi, getViewerApi, publicApi } from '../api/httpClient.ts';

export const academyService = {
  async getMySummary(): Promise<{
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
  }> {
    const { data } = await customerApi.get('/academies/me/summary');
    return data;
  },

  async getMyAcademies(): Promise<AcademyData[]> {
    const { data } = await customerApi.get<{ academies: AcademyData[] }>('/academies/me');
    return data.academies || [];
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

  async updateAcademy(id: string, payload: Record<string, unknown>) {
    const { data } = await customerApi.patch<{
      academy: AcademyData;
      pendingReverificationTriggered: boolean;
    }>(`/academies/${encodeURIComponent(id)}`, payload);
    return data;
  },

  async toggleAdmission(id: string, admissionOpen?: boolean) {
    const { data } = await customerApi.patch<{ id: string; admissionOpen: boolean }>(
      `/academies/${encodeURIComponent(id)}/admission`,
      admissionOpen !== undefined ? { admissionOpen } : {}
    );
    return data;
  },

  async updateCoverPhoto(id: string, coverImageUrl: string): Promise<{ id: string; coverImageUrl: string }> {
    const { data } = await customerApi.patch<{ id: string; coverImageUrl: string }>(
      `/academies/${encodeURIComponent(id)}/cover`,
      { coverImageUrl }
    );
    return data;
  },

  async listPublicAcademies(params?: {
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
  }): Promise<{ academies: AcademyData[]; total: number; page: number; totalPages: number }> {
    const query = {
      ...params,
      facilities: params?.facilities?.length ? params.facilities.join(',') : undefined,
    };
    const { data } = await publicApi.get('/academies', { params: query });
    return data;
  },

  async getAcademyDetail(id: string): Promise<AcademyData> {
    const { data } = await getViewerApi().get<{ academy: AcademyData }>(
      `/academies/${encodeURIComponent(id)}`
    );
    return data.academy;
  },

  async getMyBookmarks(): Promise<string[]> {
    const { data } = await customerApi.get<{ academyIds: string[] }>('/academies/bookmarks/me');
    return data.academyIds || [];
  },

  async toggleBookmark(id: string): Promise<{ bookmarked: boolean }> {
    const { data } = await customerApi.post<{ bookmarked: boolean }>(
      `/academies/${encodeURIComponent(id)}/bookmark`
    );
    return data;
  },

  async reportAcademy(id: string, reason: string, details?: string) {
    const { data } = await customerApi.post(`/academies/${encodeURIComponent(id)}/report`, {
      reason,
      details,
    });
    return data;
  },

  // Academy Connection, Role & Affiliation Network
  async getMyConnections(): Promise<{
    affiliationMode: 'SINGLE' | 'MULTIPLE';
    memberships: AcademyMembershipData[];
    incomingInvitations: AcademyConnectionRequestData[];
    outgoingRequests: AcademyConnectionRequestData[];
    history: AcademyConnectionHistoryItem[];
  }> {
    const { data } = await customerApi.get('/academies/connections/me');
    return data;
  },

  async getAcademyPublicMembers(academyId: string): Promise<AcademyMembershipData[]> {
    const { data } = await getViewerApi().get<{ members: AcademyMembershipData[] }>(
      `/academies/${encodeURIComponent(academyId)}/members`
    );
    return data.members || [];
  },

  async getAcademyConnections(academyId: string): Promise<{
    myRole: AcademyRole | null;
    affiliationMode: 'SINGLE' | 'MULTIPLE';
    members: AcademyMembershipData[];
    incomingRequests: AcademyConnectionRequestData[];
    outgoingInvitations: AcademyConnectionRequestData[];
    history: AcademyConnectionHistoryItem[];
  }> {
    const { data } = await customerApi.get(
      `/academies/${encodeURIComponent(academyId)}/connections`
    );
    return data;
  },

  async searchPlayersForAcademy(q: string): Promise<
    Array<{
      playerProfileId: string;
      userId: string;
      uniquePlayerId: string;
      fullName: string;
      profilePhotoUrl?: string;
      city?: string;
      state?: string;
      sports?: Array<{ sportName: string; playingRole?: string }>;
    }>
  > {
    const { data } = await customerApi.get('/academies/players/lookup', {
      params: { q },
    });
    return data.players || [];
  },

  async requestAcademyConnection(academyId: string, message?: string) {
    const { data } = await customerApi.post<{ request: AcademyConnectionRequestData }>(
      `/academies/${encodeURIComponent(academyId)}/connection-requests`,
      { message }
    );
    return data;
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
  ) {
    const { data } = await customerApi.post<{ request: AcademyConnectionRequestData }>(
      `/academies/${encodeURIComponent(academyId)}/invitations`,
      payload
    );
    return data;
  },

  async respondToConnectionRequest(
    requestId: string,
    decision: 'ACCEPT' | 'REJECT',
    reason?: string
  ) {
    const { data } = await customerApi.post<{
      request: AcademyConnectionRequestData;
      membership?: AcademyMembershipData;
    }>(`/academies/connection-requests/${encodeURIComponent(requestId)}/respond`, {
      decision,
      reason,
    });
    return data;
  },

  async cancelConnectionRequest(requestId: string) {
    const { data } = await customerApi.delete<{ ok: boolean; id: string }>(
      `/academies/connection-requests/${encodeURIComponent(requestId)}`
    );
    return data;
  },

  async updateMemberRole(
    academyId: string,
    userId: string,
    roleInAcademy: 'PLAYER' | 'COACH' | 'MANAGER'
  ) {
    const { data } = await customerApi.patch<{ membership: AcademyMembershipData }>(
      `/academies/${encodeURIComponent(academyId)}/members/${encodeURIComponent(userId)}/role`,
      { roleInAcademy }
    );
    return data;
  },

  async removeAcademyMember(academyId: string, userId: string, reason: string) {
    const { data } = await customerApi.post<{ ok: boolean; membership: AcademyMembershipData }>(
      `/academies/${encodeURIComponent(academyId)}/members/${encodeURIComponent(userId)}/remove`,
      { reason }
    );
    return data;
  },

  async leaveAcademy(academyId: string, reason: string) {
    const { data } = await customerApi.post<{ ok: boolean; membership: AcademyMembershipData }>(
      `/academies/${encodeURIComponent(academyId)}/leave`,
      { reason }
    );
    return data;
  },

  // Real-Time Enquiries & Trial Bookings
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
    const { data } = await customerApi.post(
      `/academies/${encodeURIComponent(academyId)}/enquiries`,
      payload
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
    const { data } = await customerApi.patch(
      `/enquiries/${encodeURIComponent(threadId)}/trial-status`,
      payload
    );
    return data;
  },

  async listMyEnquiries(): Promise<{
    sentThreads: AcademyEnquiryThread[];
    receivedThreads: AcademyEnquiryThread[];
    totalUnread: number;
  }> {
    const { data } = await customerApi.get('/enquiries/me');
    return data;
  },

  async getEnquiryMessages(threadId: string): Promise<{
    thread: AcademyEnquiryThread;
    messages: AcademyEnquiryMessage[];
  }> {
    const { data } = await customerApi.get(`/enquiries/${encodeURIComponent(threadId)}/messages`);
    return data;
  },

  async sendEnquiryMessage(threadId: string, message: string) {
    const { data } = await customerApi.post<{
      message: AcademyEnquiryMessage;
      thread: AcademyEnquiryThread;
    }>(`/enquiries/${encodeURIComponent(threadId)}/messages`, { message });
    return data;
  },

  async markEnquiryRead(threadId: string) {
    const { data } = await customerApi.post(`/enquiries/${encodeURIComponent(threadId)}/read`);
    return data;
  },

  // Admin Verification & Audit Logs
  async adminListAcademies(params?: { status?: string; search?: string }) {
    const { data } = await adminApi.get('/admin/academies', { params });
    return data as {
      academies: Array<{
        id: string;
        name: string;
        logoUrl: string;
        coverImageUrl: string;
        ownerManagerName: string;
        contactMobile: string;
        contactEmail?: string;
        city: string;
        state: string;
        country: string;
        approvalStatus: string;
        admissionOpen: boolean;
        hasPendingReverification: boolean;
        imagesCount: number;
        sports: string[];
        aadhaarMasked: string;
        verificationMethod?: string;
        alternativeIdMasked?: string;
        adminRemarks?: string;
        rejectionReason?: string;
        infoRequestReason?: string;
        suspensionReason?: string;
        reviewedByName?: string;
        reviewedAt?: string | null;
        viewsCount?: number;
        lastUpdatedFieldsCount?: number;
        lastUpdatedAt?: string | null;
        submittedAt: string;
      }>;
      counts: {
        all: number;
        pending: number;
        pendingApproval: number;
        underReview: number;
        infoRequired: number;
        approved: number;
        rejected: number;
        suspended: number;
        pendingUpdates: number;
      };
    };
  },

  async adminGetAcademyDetail(id: string) {
    const { data } = await adminApi.get<{
      academy: AcademyData;
      auditLogs: VerificationAuditLogEntry[];
    }>(`/admin/academies/${encodeURIComponent(id)}`);
    return data;
  },

  async adminGetIdentityDocPreviewUrl(id: string): Promise<string> {
    const { data } = await adminApi.post<{ url: string }>(
      `/admin/academies/${encodeURIComponent(id)}/identity-doc-token`
    );
    return data.url;
  },

  async adminReviewAcademy(
    id: string,
    decision:
      | 'APPROVE'
      | 'APPROVE_UPDATES'
      | 'REJECT_UPDATES'
      | 'REJECT'
      | 'REQUEST_INFO'
      | 'SUSPEND'
      | 'RESTORE'
      | 'UNDER_REVIEW',
    remarks?: string
  ) {
    const { data } = await adminApi.post(`/admin/academies/${encodeURIComponent(id)}/review`, {
      decision,
      remarks,
    });
    return data;
  },

  async adminListVerificationAuditLogs(params?: {
    entityType?: string;
    search?: string;
    limit?: number;
  }): Promise<VerificationAuditLogEntry[]> {
    const { data } = await adminApi.get<{ logs: VerificationAuditLogEntry[] }>(
      '/admin/verification-audit-logs',
      { params }
    );
    return data.logs || [];
  },
};

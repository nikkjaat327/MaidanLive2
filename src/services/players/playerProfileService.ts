import type {
  AchievementVerificationStatus,
  PlayerAchievementEntry,
  PlayerProfileData,
  PlayerProfileSummary,
  PlayerSportEntry,
  PublicPlayerProfileData,
  VerificationAuditLogEntry,
} from '../../types/index.ts';
import {
  ADMIN_TOKEN_KEY,
  CUSTOMER_TOKEN_KEY,
  adminApi,
  customerApi,
  publicApi,
} from '../api/httpClient.ts';

export interface PlayerRegistrationPolicy {
  requirePlayerAdminApproval: boolean;
  academyAffiliationMode: 'SINGLE' | 'MULTIPLE';
  identityVerificationOptional: boolean;
}

export interface PlayerRegistrationPayload {
  fullName: string;
  profilePhotoUrl?: string;
  profilePhotoFileId?: string | null;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other' | 'Prefer not to say';
  mobileNumber: string;
  email?: string;
  city: string;
  state: string;
  country: string;
  fullAddress?: string;
  emergencyContact?: string;
  minorProtection?: {
    guardianName: string;
    guardianMobile: string;
    guardianRelation: string;
    guardianConsentAccepted: boolean;
  };
  sports: PlayerSportEntry[];
  achievements: PlayerAchievementEntry[];
  linkedAcademyIds?: string[];
  identityVerification?: {
    verificationMethod: 'AADHAAR' | 'ALTERNATIVE_GOV_ID' | 'NONE';
    aadhaarNumber?: string;
    alternativeIdType?: string;
    alternativeIdMasked?: string;
    identityDocFileId?: string;
    consentAccepted?: boolean;
  };
}

export const playerProfileService = {
  async getRegistrationPolicy(): Promise<PlayerRegistrationPolicy> {
    const { data } = await publicApi.get<PlayerRegistrationPolicy>('/player-profiles/policy');
    return data;
  },

  async uploadPublicImage(
    file: File,
    purpose: 'PLAYER_AVATAR' | 'ACADEMY_IMAGE' | 'TOURNAMENT_IMAGE' = 'PLAYER_AVATAR',
    portal: 'customer' | 'admin' = 'customer',
    onUploadProgress?: (percent: number) => void
  ) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('purpose', purpose);
    const client = portal === 'admin' ? adminApi : customerApi;
    const { data } = await client.post<{
      fileId: string;
      url: string;
      fileName: string;
      mimeType: string;
      sizeBytes: number;
    }>('/media/public-image', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onUploadProgress
        ? (evt) => {
            const total = evt.total || file.size || 0;
            if (total > 0) {
              const pct = Math.min(99, Math.max(1, Math.round((evt.loaded / total) * 100)));
              onUploadProgress(pct);
            }
          }
        : undefined,
    });
    onUploadProgress?.(100);
    return data;
  },

  async uploadRestrictedDoc(
    file: File,
    purpose: 'PLAYER_IDENTITY_DOC' | 'ACHIEVEMENT_PROOF' | 'ACADEMY_IDENTITY_DOC'
  ) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('purpose', purpose);
    const { data } = await customerApi.post<{
      fileId: string;
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      purpose: string;
    }>('/media/restricted-doc', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async getMySummary(): Promise<PlayerProfileSummary> {
    const { data } = await customerApi.get<PlayerProfileSummary>('/player-profiles/me/summary');
    return data;
  },

  async getMyProfile(): Promise<{
    profile: PlayerProfileData | null;
    sports: PlayerSportEntry[];
    achievements: PlayerAchievementEntry[];
    linkedAcademies: Array<{ id: string; name: string; city: string; state: string; logoUrl?: string }>;
  }> {
    const { data } = await customerApi.get('/player-profiles/me');
    return data;
  },

  async submitRegistration(payload: PlayerRegistrationPayload) {
    const { data } = await customerApi.post('/player-profiles', payload);
    return data;
  },

  async updateMyProfile(payload: Partial<PlayerRegistrationPayload>) {
    const { data } = await customerApi.put('/player-profiles/me', payload);
    return data;
  },

  async deleteMyProfile(): Promise<{ message: string; retiredUniquePlayerId?: string | null }> {
    const { data } = await customerApi.delete<{ message: string; retiredUniquePlayerId?: string | null }>(
      '/player-profiles/me'
    );
    return data;
  },

  async updatePrivacy(privacy: Partial<PlayerProfileData['privacySettings']>) {
    const { data } = await customerApi.patch('/player-profiles/me/privacy', privacy);
    return data;
  },

  async updateMyAvailability(payload: {
    availabilityStatus: 'NONE' | 'OPEN_TO_JOIN' | 'LOOKING_FOR_TRIALS';
    availabilityNote?: string;
  }): Promise<{ availabilityStatus: 'NONE' | 'OPEN_TO_JOIN' | 'LOOKING_FOR_TRIALS'; availabilityNote: string }> {
    const { data } = await customerApi.patch('/player-profiles/me/availability', payload);
    return data;
  },

  async updateMyPhoto(payload: {
    profilePhotoUrl: string;
    profilePhotoFileId: string | null;
  }): Promise<{ profile: PlayerProfileData }> {
    const { data } = await customerApi.patch('/player-profiles/me/photo', payload);
    return data;
  },

  async requestIdentityDeletion() {
    const { data } = await customerApi.post('/player-profiles/me/identity-retention');
    return data;
  },

  async fetchMyIdentityDocBlob(): Promise<{ blob: Blob; mimeType: string }> {
    const res = await customerApi.get<Blob>('/player-profiles/me/identity-doc', {
      responseType: 'blob',
    });
    return {
      blob: res.data,
      mimeType: String(res.headers['content-type'] || res.data.type || 'application/octet-stream'),
    };
  },

  async fetchMyRestrictedDocBlob(fileId: string): Promise<{ blob: Blob; mimeType: string }> {
    const res = await customerApi.get<Blob>(
      `/player-profiles/me/restricted-doc/${encodeURIComponent(fileId)}`,
      { responseType: 'blob' }
    );
    return {
      blob: res.data,
      mimeType: String(res.headers['content-type'] || res.data.type || 'application/octet-stream'),
    };
  },

  async listPublicVerifiedPlayers(params?: {
    search?: string;
    sport?: string;
    city?: string;
    state?: string;
    availability?: string;
    verifiedOnly?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    players: PublicPlayerProfileData[];
    total: number;
    allProfilesTotal?: number;
    verifiedTotal?: number;
    selfInAllProfilesTotal?: boolean;
    selfInVerifiedTotal?: boolean;
    page: number;
    totalPages: number;
  }> {
    const hasCustomerToken =
      typeof window !== 'undefined' && Boolean(window.localStorage.getItem(CUSTOMER_TOKEN_KEY));
    const client = hasCustomerToken ? customerApi : publicApi;
    const { data } = await client.get('/player-profiles/public', { params });
    return data;
  },

  async getPublicVerifiedPlayer(identifier: string): Promise<PublicPlayerProfileData> {
    const hasCustomerToken =
      typeof window !== 'undefined' && Boolean(window.localStorage.getItem(CUSTOMER_TOKEN_KEY));
    const hasAdminToken =
      typeof window !== 'undefined' && Boolean(window.localStorage.getItem(ADMIN_TOKEN_KEY));
    const client = hasCustomerToken ? customerApi : hasAdminToken ? adminApi : publicApi;
    const { data } = await client.get<{ player: PublicPlayerProfileData }>(
      `/player-profiles/public/${encodeURIComponent(identifier)}`
    );
    return data.player;
  },

  // Admin Verification Endpoints
  async adminListPlayerProfiles(params?: { status?: string; search?: string }) {
    const { data } = await adminApi.get('/admin/player-profiles', { params });
    return data as {
      profiles: Array<{
        id: string;
        userId: string;
        uniquePlayerId: string | null;
        fullName: string;
        profilePhotoUrl: string;
        gender: string;
        isMinor: boolean;
        mobileNumber: string;
        email: string;
        city: string;
        state: string;
        country: string;
        approvalStatus: string;
        identityVerificationStatus?: string;
        hasIdentityDoc?: boolean;
        hasAchievementCertificate?: boolean;
        hasVerifiedAchievementCert?: boolean;
        hasVerificationBadge?: boolean;
        submittedAt: string;
        approvedAt: string | null;
        aadhaarMasked: string;
        verificationMethod: string;
        sports: string[];
        achievementsSummary: { total: number; pending: number; verified: number };
        hasUnverifiedUpdates?: boolean;
        lastUpdatedFieldsCount?: number;
      }>;
      counts: {
        all: number;
        pending: number;
        approved: number;
        verifiedBadge?: number;
        rejected: number;
        infoRequired: number;
      };
    };
  },

  async adminGetPlayerProfileDetail(id: string) {
    const { data } = await adminApi.get<{
      profile: PlayerProfileData;
      sports: PlayerSportEntry[];
      achievements: PlayerAchievementEntry[];
      auditLogs: VerificationAuditLogEntry[];
    }>(`/admin/player-profiles/${encodeURIComponent(id)}`);
    return data;
  },

  async adminGetIdentityDocPreviewUrl(id: string): Promise<string> {
    const { data } = await adminApi.post<{ url: string }>(
      `/admin/player-profiles/${encodeURIComponent(id)}/identity-doc-token`
    );
    return data.url;
  },

  async adminGetAchievementProofPreviewUrl(achievementId: string): Promise<string> {
    const { data } = await adminApi.post<{ url: string }>(
      `/admin/achievements/${encodeURIComponent(achievementId)}/proof-token`
    );
    return data.url;
  },

  async adminReviewPlayerProfile(
    id: string,
    decision: 'APPROVE' | 'REJECT' | 'REQUEST_INFO' | 'UNDER_REVIEW',
    remarks?: string
  ) {
    const { data } = await adminApi.post(`/admin/player-profiles/${encodeURIComponent(id)}/review`, {
      decision,
      remarks,
    });
    return data;
  },

  async adminListAchievements(status = 'PENDING') {
    const { data } = await adminApi.get('/admin/achievements', { params: { status } });
    return data.achievements as Array<
      PlayerAchievementEntry & {
        id: string;
        playerName: string;
        uniquePlayerId: string | null;
        playerCity: string;
        playerApprovalStatus: string;
      }
    >;
  },

  async adminVerifyAchievement(
    achievementId: string,
    status: AchievementVerificationStatus,
    remarks?: string
  ) {
    const { data } = await adminApi.post(
      `/admin/achievements/${encodeURIComponent(achievementId)}/verify`,
      { status, remarks }
    );
    return data.achievement;
  },
};

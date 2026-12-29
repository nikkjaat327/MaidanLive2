import { customerApi, getViewerApi, publicApi } from '../api/client';

export interface PlayerSportEntry {
  id?: string;
  sportName: string;
  primaryRole?: string;
  secondaryRole?: string;
  playingRole?: string;
  playingPosition?: string;
  preferredFoot?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  experienceLevel?: string;
  jerseyNumber?: number | string | null;
}

export interface PlayerAchievementEntry {
  id?: string;
  title: string;
  level?: string;
  year?: number | string;
  sportName?: string;
  description?: string;
  verificationStatus?: string;
}

export interface PublicPlayerCardStats {
  summary: {
    tournamentsCount: number;
    matchesCount: number;
    mvpAwards: number;
    runs: number;
    wickets: number;
    raidPoints: number;
    tacklePoints: number;
    goals: number;
    assists: number;
    attackPoints: number;
    blockPoints: number;
  };
  cricket: {
    matches: number;
    runs: number;
    ballsFaced: number;
    fours: number;
    sixes: number;
    highestScore: number;
    battingAverage: number;
    strikeRate: number;
    wickets: number;
    oversBowledBalls: number;
    runsConceded: number;
    bowlingAverage: number;
    economy: number;
    bestBowling: string;
    catches: number;
  };
  kabaddi: {
    matches: number;
    raidPoints: number;
    tacklePoints: number;
    bonusPoints: number;
    superRaids: number;
    superTackles: number;
    totalPoints: number;
  };
  football: {
    matches: number;
    goals: number;
    assists: number;
    saves: number;
    yellowCards: number;
    redCards: number;
  };
  volleyball: {
    matches: number;
    attackPoints: number;
    blockPoints: number;
    serveAces: number;
  };
  matchHistory: Array<{
    matchId: string;
    matchTitle?: string;
    teamAName?: string;
    teamBName?: string;
    sportType?: string;
    tournamentName?: string;
    matchDate?: string;
    resultDescription?: string;
    performanceSummary?: string;
    status?: string;
    isMvp?: boolean;
  }>;
  tournaments: Array<{
    id: string;
    name: string;
    sportType?: string;
    teamName?: string;
    location?: string;
    status?: string;
    logoUrl?: string;
  }>;
}

export type PlayerCardStats = PublicPlayerCardStats;

export interface PublicVerifiedPlayer {
  id: string;
  userId?: string;
  username?: string;
  uniquePlayerId?: string | null;
  fullName: string;
  profilePhotoUrl?: string;
  gender?: string;
  isMinor?: boolean;
  ageYears?: number | null;
  ageGroupLabel?: string;
  city?: string;
  state?: string;
  country?: string;
  email?: string;
  mobileNumber?: string;
  joinedAt?: string | null;
  approvedAt?: string | null;
  privacySettings?: {
    showCity?: boolean;
    showEmail?: boolean;
    showPhone?: boolean;
    showAcademyAffiliations?: boolean;
  };
  isVerifiedPlayer?: boolean;
  isIdentityVerified?: boolean;
  hasVerificationBadge?: boolean;
  identityStatus?: string;
  availabilityStatus?: 'NONE' | 'OPEN_TO_JOIN' | 'LOOKING_FOR_TRIALS' | string;
  availabilityNote?: string;
  sports?: PlayerSportEntry[];
  achievements?: PlayerAchievementEntry[];
  verifiedAchievements?: Array<{
    id: string;
    title: string;
    level?: string;
    sportName?: string;
    year?: number | string;
    organizationOrTournament?: string;
    description?: string;
  }>;
  linkedAcademies?: Array<{
    id: string;
    name: string;
    city?: string;
    state?: string;
    logoUrl?: string;
    isVerified?: boolean;
    joinedAt?: string | null;
  }>;
  followStatus?: 'NONE' | 'PENDING' | 'ACCEPTED';
  followersCount?: number;
  cardStats?: PublicPlayerCardStats;
}

export interface PublicVerifiedPlayersPage {
  players: PublicVerifiedPlayer[];
  total: number;
  allProfilesTotal?: number;
  verifiedTotal?: number;
  selfInAllProfilesTotal?: boolean;
  selfInVerifiedTotal?: boolean;
  page: number;
  totalPages: number;
}

export interface RosterPlayerItem {
  id: string;
  _id?: string;
  userId?: string;
  username?: string | null;
  uniquePlayerId?: string | null;
  name: string;
  teamId?: { _id?: string; id?: string; name?: string; shortName?: string } | string | null;
  sportType?: string;
  role?: string;
  position?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  bio?: string;
  jerseyNumber?: number | null;
  avatarUrl?: string;
  isVerified?: boolean;
  followersCount?: number;
}

export interface MyPlayerSummary {
  hasProfile: boolean;
  isApproved?: boolean;
  approvalStatus?: string | null;
  uniquePlayerId?: string | null;
  fullName?: string;
  profilePhotoUrl?: string;
  hasVerificationBadge?: boolean;
}

export interface RosterPlayerDetailResponse {
  player: RosterPlayerItem;
  totals: Record<string, number>;
  matchStats: Array<Record<string, any>>;
}

export type AchievementLevel =
  | 'National Player'
  | 'State Player'
  | 'District Player'
  | 'University Level'
  | 'School Level'
  | 'Club Level'
  | 'Professional'
  | 'Other';

export type PlayerApprovalStatus =
  | 'PENDING_APPROVAL'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'INFO_REQUIRED';

export interface PlayerRegistrationSportInput {
  id?: string;
  _id?: string;
  sportName: string;
  playingRole?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  preferredFoot?: string;
  playingPosition?: string;
  jerseyNumber?: string;
  experienceLevel?: string;
}

export interface PlayerRegistrationAchievementInput {
  id?: string;
  _id?: string;
  level: AchievementLevel;
  title: string;
  sportName: string;
  organizationOrTournament?: string;
  year: number | string;
  description?: string;
  proofFileId: string;
  proofFileName: string;
  proofMimeType: string;
  verificationStatus?: string;
  verificationRemarks?: string;
}

export interface MyPlayerProfileData {
  id: string;
  _id?: string;
  userId?: string;
  uniquePlayerId?: string | null;
  fullName: string;
  profilePhotoUrl?: string;
  profilePhotoFileId?: string | null;
  dateOfBirth: string;
  isMinor: boolean;
  gender: 'Male' | 'Female' | 'Other' | 'Prefer not to say';
  mobileNumber: string;
  email: string;
  city: string;
  state: string;
  country: string;
  fullAddress?: string;
  emergencyContact?: string;
  minorProtection?: {
    isMinor?: boolean;
    guardianName: string;
    guardianMobile: string;
    guardianRelation: string;
    guardianConsentAccepted: boolean;
    guardianConsentAt?: string | null;
  };
  identityVerification: {
    verificationMethod: 'AADHAAR' | 'ALTERNATIVE_GOV_ID' | 'NONE';
    aadhaarMasked?: string;
    alternativeIdType?: string;
    alternativeIdMasked?: string;
    hasIdentityDoc: boolean;
    identityDocName?: string;
    identityDocMimeType?: string;
    consentAccepted: boolean;
    status: 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED' | 'INFO_REQUIRED';
    retentionStatus?: 'ACTIVE' | 'DELETION_REQUESTED' | 'PURGED';
    remarks?: string;
  };
  privacySettings: {
    showCity: boolean;
    showEmail: boolean;
    showPhone: boolean;
    showAcademyAffiliations: boolean;
    allowPublicSearch: boolean;
  };
  linkedAcademyIds?: string[];
  availabilityStatus?: 'NONE' | 'OPEN_TO_JOIN' | 'LOOKING_FOR_TRIALS';
  availabilityNote?: string;
  approvalStatus: PlayerApprovalStatus;
  hasVerificationBadge?: boolean;
  adminRemarks?: string;
  rejectionReason?: string;
  infoRequestReason?: string;
  submittedAt?: string | null;
  approvedAt?: string | null;
}

export interface MyPlayerProfileResponse {
  profile: MyPlayerProfileData | null;
  sports: PlayerRegistrationSportInput[];
  achievements: PlayerRegistrationAchievementInput[];
  linkedAcademies: Array<{
    id: string;
    name: string;
    city: string;
    state: string;
    logoUrl?: string;
  }>;
}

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
  sports: PlayerRegistrationSportInput[];
  achievements: Array<Omit<PlayerRegistrationAchievementInput, 'year'> & { year: number }>;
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

function dedupeById<T extends { id?: string; _id?: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const id = String(item.id || item._id || '');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(item.id ? item : { ...item, id });
  }
  return out;
}

export const playersApi = {
  async getRegistrationPolicy(): Promise<PlayerRegistrationPolicy> {
    const { data } = await publicApi.get<PlayerRegistrationPolicy>('/player-profiles/policy');
    return data;
  },

  async getMyProfile(): Promise<MyPlayerProfileResponse> {
    const { data } = await customerApi.get<MyPlayerProfileResponse>('/player-profiles/me');
    return {
      profile: data?.profile ?? null,
      sports: Array.isArray(data?.sports) ? data.sports : [],
      achievements: Array.isArray(data?.achievements) ? data.achievements : [],
      linkedAcademies: Array.isArray(data?.linkedAcademies) ? data.linkedAcademies : [],
    };
  },

  async submitRegistration(
    payload: PlayerRegistrationPayload
  ): Promise<{ profile: MyPlayerProfileData; sports?: PlayerRegistrationSportInput[]; achievements?: PlayerRegistrationAchievementInput[] }> {
    const { data } = await customerApi.post('/player-profiles', payload);
    return data;
  },

  async updateMyProfile(
    payload: Partial<PlayerRegistrationPayload>
  ): Promise<{ profile: MyPlayerProfileData; sports?: PlayerRegistrationSportInput[]; achievements?: PlayerRegistrationAchievementInput[] }> {
    const { data } = await customerApi.put('/player-profiles/me', payload);
    return data;
  },

  async updateMyPhoto(payload: {
    profilePhotoUrl: string;
    profilePhotoFileId: string | null;
  }): Promise<{ profile: MyPlayerProfileData }> {
    const { data } = await customerApi.patch('/player-profiles/me/photo', payload);
    return data;
  },

  async requestIdentityDeletion(): Promise<{ message?: string }> {
    const { data } = await customerApi.post('/player-profiles/me/identity-retention');
    return data;
  },

  async updatePrivacy(
    privacy: Partial<MyPlayerProfileData['privacySettings']>
  ): Promise<{ privacySettings?: MyPlayerProfileData['privacySettings'] }> {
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

  async deleteMyProfile(): Promise<{ message: string; retiredUniquePlayerId?: string | null }> {
    const { data } = await customerApi.delete<{
      message: string;
      retiredUniquePlayerId?: string | null;
    }>('/player-profiles/me');
    return data;
  },

  async listPublicVerifiedPlayers(params?: {
    search?: string;
    sport?: string;
    city?: string;
    availability?: string;
    verifiedOnly?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PublicVerifiedPlayersPage> {
    const client = await getViewerApi();
    const { data } = await client.get<PublicVerifiedPlayersPage>(
      '/player-profiles/public',
      { params }
    );
    return {
      players: Array.isArray(data?.players) ? data.players : [],
      total: data?.total ?? 0,
      allProfilesTotal: data?.allProfilesTotal,
      verifiedTotal: data?.verifiedTotal,
      selfInAllProfilesTotal: data?.selfInAllProfilesTotal,
      selfInVerifiedTotal: data?.selfInVerifiedTotal,
      page: data?.page ?? 1,
      totalPages: data?.totalPages ?? 1,
    };
  },

  async getPublicVerifiedPlayer(identifier: string): Promise<PublicVerifiedPlayer> {
    const client = await getViewerApi();
    const { data } = await client.get<{ player: PublicVerifiedPlayer }>(
      `/player-profiles/public/${encodeURIComponent(identifier)}`
    );
    return data.player;
  },

  async listRosterPlayers(params?: {
    teamId?: string;
    sportType?: string;
    search?: string;
  }): Promise<RosterPlayerItem[]> {
    const { data } = await publicApi.get<{ players?: RosterPlayerItem[] }>('/players', {
      params,
    });
    return dedupeById(Array.isArray(data?.players) ? data.players : []);
  },

  async getRosterPlayerProfile(id: string): Promise<RosterPlayerDetailResponse> {
    const { data } = await publicApi.get<RosterPlayerDetailResponse>(
      `/players/${encodeURIComponent(id)}`
    );
    const p = data.player;
    return {
      player: p?.id ? p : { ...p, id: String(p?._id || id) },
      totals: data.totals ?? {},
      matchStats: Array.isArray(data.matchStats) ? data.matchStats : [],
    };
  },

  async getMyPlayerSummary(): Promise<MyPlayerSummary> {
    const { data } = await customerApi.get<MyPlayerSummary>('/player-profiles/me/summary');
    return data;
  },

  async followPlayer(
    playerId: string
  ): Promise<{ followed: boolean; followersCount: number; followedPlayerIds: string[] }> {
    const { data } = await customerApi.post(`/players/${encodeURIComponent(playerId)}/follow`);
    return data;
  },

  async unfollowPlayer(
    playerId: string
  ): Promise<{ followed: boolean; followersCount: number; followedPlayerIds: string[] }> {
    const { data } = await customerApi.delete(`/players/${encodeURIComponent(playerId)}/follow`);
    return data;
  },

  async toggleFollowUser(userId: string): Promise<{
    followStatus: 'NONE' | 'PENDING' | 'ACCEPTED';
    followsMe?: boolean;
    isMutual?: boolean;
    followersCount: number;
  }> {
    const { data } = await customerApi.post(
      `/community/users/${encodeURIComponent(userId)}/follow`
    );
    return data;
  },
};

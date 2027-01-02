import {
  clearSessionTokens,
  customerApi,
  getStoredRefreshToken,
  publicApi,
  saveSessionTokens,
} from '../api/client';

export interface CustomerUserPermissions {
  manageStreams?: boolean;
  manageScores?: boolean;
  manageTournaments?: boolean;
  manageTeams?: boolean;
  managePlayers?: boolean;
  moderateChat?: boolean;
  manageSponsors?: boolean;
  manageVenues?: boolean;
  declareResults?: boolean;
}

export interface CustomerUser {
  id: string;
  _id?: string;
  name: string;
  username?: string;
  email: string;
  phone?: string;
  role?: string;
  permissions?: CustomerUserPermissions;
  granularPermissions?: string[];
  assignedStreamIds?: string[];
  assignedTournamentIds?: string[];
  avatarUrl?: string;
  coverPhotoUrl?: string;
  bio?: string;
  city?: string;
  favoriteSport?: string;
  isPrivateProfile?: boolean;
  chatPrivacy?: 'everyone' | 'followers' | 'mutuals';
  isVerifiedPlayer?: boolean;
  uniquePlayerId?: string;
  totpEnabled?: boolean;
  twoFactorEnabled?: boolean;
  followersCount?: number;
  followingCount?: number;
  followedTeamIds?: string[];
  followedPlayerIds?: string[];
  followedTournamentIds?: string[];
  notificationPreferences?: Partial<Record<string, boolean>>;
}

export interface UserSessionItem {
  id: string;
  portal?: string;
  userAgent?: string;
  ipAddress?: string;
  lastActiveAt?: string;
  expiresAt?: string;
  createdAt?: string;
  isCurrent?: boolean;
}

export interface TwoFactorSetupResponse {
  manualSecret: string;
  otpAuthUri: string;
  qrDataUrl?: string;
}

export interface LoginResponse {
  token?: string;
  refreshToken?: string;
  user?: CustomerUser;
  requires2FA?: boolean;
  message?: string;
}

export const authApi = {
  async login(payload: {
    email: string;
    password: string;
    totpCode?: string;
  }): Promise<LoginResponse> {
    const { data } = await publicApi.post<LoginResponse>('/auth/login', {
      email: payload.email.trim(),
      identifier: payload.email.trim(),
      password: payload.password,
      ...(payload.totpCode ? { totpCode: payload.totpCode.trim() } : {}),
    });
    if (data?.token) {
      await saveSessionTokens(data.token, data.refreshToken);
    }
    return data;
  },

  async fetchMe(): Promise<CustomerUser> {
    const { data } = await customerApi.get<{ user: CustomerUser }>('/auth/me');
    const u = data.user;
    return u?.id ? u : { ...u, id: String(u?._id || '') };
  },

  async updateProfile(payload: {
    name?: string;
    username?: string;
    email?: string;
    bio?: string;
    city?: string;
    favoriteSport?: string;
    phone?: string;
    avatarUrl?: string;
    coverPhotoUrl?: string;
    isPrivateProfile?: boolean;
    chatPrivacy?: 'everyone' | 'followers' | 'mutuals';
  }): Promise<CustomerUser> {
    const { data } = await customerApi.patch<{ user: CustomerUser }>('/auth/me', payload);
    const u = data.user;
    return u?.id ? u : { ...u, id: String(u?._id || '') };
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ message: string }> {
    const { data } = await customerApi.patch<{ message: string }>(
      '/auth/change-password',
      payload
    );
    return data;
  },

  async listSessions(): Promise<UserSessionItem[]> {
    const { data } = await customerApi.get<{ sessions: UserSessionItem[] }>('/auth/sessions');
    return Array.isArray(data?.sessions) ? data.sessions : [];
  },

  async revokeSession(sessionId: string): Promise<{ ok: boolean; message?: string }> {
    const { data } = await customerApi.delete<{ ok: boolean; message?: string }>(
      `/auth/sessions/${encodeURIComponent(sessionId)}`
    );
    return data;
  },

  async logoutAllSessions(): Promise<{ ok: boolean; message?: string }> {
    const { data } = await customerApi.post<{ ok: boolean; message?: string }>(
      '/auth/logout-all'
    );
    return data;
  },

  async setup2FA(): Promise<TwoFactorSetupResponse> {
    const { data } = await customerApi.post<TwoFactorSetupResponse>('/auth/2fa/setup');
    return data;
  },

  async verifyEnable2FA(code: string): Promise<{ ok: boolean; user: CustomerUser }> {
    const { data } = await customerApi.post<{ ok: boolean; user: CustomerUser }>(
      '/auth/2fa/verify-enable',
      { code: code.trim() }
    );
    return data;
  },

  async disable2FA(password: string): Promise<{ ok: boolean; user: CustomerUser }> {
    const { data } = await customerApi.post<{ ok: boolean; user: CustomerUser }>(
      '/auth/2fa/disable',
      { password }
    );
    return data;
  },

  async logout(): Promise<void> {
    try {
      const refreshToken = await getStoredRefreshToken();
      await customerApi.post('/auth/logout', { refreshToken }).catch(() => {});
    } finally {
      await clearSessionTokens();
    }
  },

  async forgotPassword(email: string): Promise<{ message: string; resetToken?: string }> {
    const { data } = await publicApi.post<{ message: string; resetToken?: string }>(
      '/auth/forgot-password',
      { email: email.trim() }
    );
    return data;
  },

  async resetPassword(payload: {
    token: string;
    newPassword: string;
  }): Promise<{ message: string }> {
    const { data } = await publicApi.post<{ message: string }>('/auth/reset-password', payload);
    return data;
  },

  async checkUsernameAvailability(username: string): Promise<{
    available: boolean;
    valid: boolean;
    message: string;
  }> {
    const { data } = await publicApi.get('/auth/username-availability', {
      params: { username: username.trim() },
    });
    return data;
  },

  async register(payload: {
    name: string;
    username: string;
    email: string;
    password: string;
    phone?: string;
    countryCode?: string;
    favoriteSport?: string;
    city?: string;
  }): Promise<RegisterResult> {
    const { data } = await publicApi.post<RegisterResult>('/auth/register', payload);
    if (data?.token && data?.user) {
      await saveSessionTokens(data.token, data.refreshToken);
    }
    return data;
  },

  async verifyEmailOtp(verificationToken: string, otp: string): Promise<OtpVerifyResult> {
    const { data } = await publicApi.post<OtpVerifyResult>('/auth/register/verify-email', {
      verificationToken,
      otp: otp.trim(),
    });
    if (data?.completed && data?.token && data?.user) {
      await saveSessionTokens(data.token, data.refreshToken);
    }
    return data;
  },

  async verifyMobileOtp(verificationToken: string, otp: string): Promise<OtpVerifyResult> {
    const { data } = await publicApi.post<OtpVerifyResult>('/auth/register/verify-mobile', {
      verificationToken,
      otp: otp.trim(),
    });
    if (data?.completed && data?.token && data?.user) {
      await saveSessionTokens(data.token, data.refreshToken);
    }
    return data;
  },

  async resendEmailOtp(verificationToken: string): Promise<{
    pending: PendingRegistrationState;
    message: string;
  }> {
    const { data } = await publicApi.post('/auth/register/resend-email', {
      verificationToken,
    });
    return data;
  },

  async resendMobileOtp(verificationToken: string): Promise<{
    pending: PendingRegistrationState;
    message: string;
  }> {
    const { data } = await publicApi.post('/auth/register/resend-mobile', {
      verificationToken,
    });
    return data;
  },

  async cancelPendingRegistration(verificationToken: string): Promise<void> {
    await publicApi.post('/auth/register/cancel', { verificationToken }).catch(() => {});
  },
};

export interface PendingRegistrationState {
  name: string;
  username: string;
  maskedEmail: string;
  maskedPhone: string;
  requireEmailOtp: boolean;
  requireMobileOtp: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  emailCooldownSeconds?: number;
  mobileCooldownSeconds?: number;
}

export interface RegisterResult {
  token?: string;
  refreshToken?: string;
  user?: CustomerUser;
  requiresVerification?: boolean;
  verificationToken?: string;
  pending?: PendingRegistrationState;
  message?: string;
}

export interface OtpVerifyResult {
  verified: boolean;
  completed: boolean;
  token?: string;
  refreshToken?: string;
  user?: CustomerUser;
  pending: PendingRegistrationState;
  message?: string;
}

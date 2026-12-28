import { customerApi } from '../api/client';

export type AcademyRole = 'OWNER' | 'PLAYER' | 'COACH' | 'MANAGER';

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
  roleInAcademy: AcademyRole;
  isOwner?: boolean;
  joinedAt?: string | null;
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

export interface MyAcademyConnectionsResponse {
  affiliationMode: 'SINGLE' | 'MULTIPLE';
  memberships: AcademyMembershipItem[];
  incomingInvitations: AcademyConnectionRequestItem[];
  outgoingRequests: AcademyConnectionRequestItem[];
  history: Array<Record<string, unknown>>;
}

export const academiesApi = {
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
};

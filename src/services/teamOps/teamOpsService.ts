import { customerApi } from '../api/httpClient.ts';

export type TeamRsvpStatus = 'IN' | 'OUT' | 'MAYBE';

export interface TeamRsvpItem {
  id: string;
  teamId: string;
  fixtureKey: string;
  fixtureTitle: string;
  matchDate: string | null;
  venue: string;
  userId: string;
  userName: string;
  status: TeamRsvpStatus;
  note: string;
  updatedAt: string;
}

export interface TeamRsvpSummary {
  fixtureKey: string;
  counts: { IN: number; OUT: number; MAYBE: number };
  myStatus: TeamRsvpStatus | null;
  myNote: string;
  responses: TeamRsvpItem[];
  canManage: boolean;
}

export interface TeamFeeEntry {
  userId: string;
  userName: string;
  amount: number;
  status: 'PENDING' | 'PAID';
  paidAt: string | null;
  note: string;
}

export interface TeamFeeCycle {
  id: string;
  teamId: string;
  title: string;
  amountPerPlayer: number;
  dueDate: string | null;
  entries: TeamFeeEntry[];
  totalExpected: number;
  totalCollected: number;
  paidCount: number;
  totalCount: number;
  createdAt: string;
}

export const teamOpsService = {
  async getRsvp(teamId: string, fixtureKey = 'next-match'): Promise<TeamRsvpSummary> {
    const { data } = await customerApi.get<TeamRsvpSummary>(
      `/teams/${encodeURIComponent(teamId)}/rsvp`,
      { params: { fixtureKey } }
    );
    return data;
  },

  async saveRsvp(
    teamId: string,
    payload: {
      fixtureKey?: string;
      fixtureTitle?: string;
      matchDate?: string | null;
      venue?: string;
      status: TeamRsvpStatus;
      note?: string;
    }
  ): Promise<{ rsvp: TeamRsvpItem; counts: { IN: number; OUT: number; MAYBE: number }; responses: TeamRsvpItem[] }> {
    const { data } = await customerApi.put(
      `/teams/${encodeURIComponent(teamId)}/rsvp`,
      payload
    );
    return data;
  },

  async getFees(teamId: string): Promise<{ cycles: TeamFeeCycle[]; canManage: boolean }> {
    const { data } = await customerApi.get<{ cycles: TeamFeeCycle[]; canManage: boolean }>(
      `/teams/${encodeURIComponent(teamId)}/fees`
    );
    return data;
  },

  async createFeeCycle(
    teamId: string,
    payload: { title: string; amountPerPlayer: number; dueDate?: string | null }
  ): Promise<TeamFeeCycle> {
    const { data } = await customerApi.post<{ cycle: TeamFeeCycle }>(
      `/teams/${encodeURIComponent(teamId)}/fees`,
      payload
    );
    return data.cycle;
  },

  async updateFeeEntry(
    teamId: string,
    cycleId: string,
    memberUserId: string,
    status: 'PAID' | 'PENDING'
  ): Promise<TeamFeeCycle> {
    const { data } = await customerApi.patch<{ cycle: TeamFeeCycle }>(
      `/teams/${encodeURIComponent(teamId)}/fees/${encodeURIComponent(cycleId)}/entries/${encodeURIComponent(memberUserId)}`,
      { status }
    );
    return data.cycle;
  },

  async sendFeeReminder(teamId: string, cycleId: string, memberUserId: string): Promise<void> {
    await customerApi.post(
      `/teams/${encodeURIComponent(teamId)}/fees/${encodeURIComponent(cycleId)}/remind/${encodeURIComponent(memberUserId)}`
    );
  },
};

import { customerApi, getViewerApi } from '../api/httpClient.ts';

export interface TrialSlotBookingItem {
  userId: string;
  playerName: string;
  contactPhone: string;
  ageGroup: string;
  bookedAt: string;
}

export interface AcademyTrialSlotItem {
  id: string;
  academyId: string;
  sport: string;
  batchLabel: string;
  slotDate: string;
  timeWindow: string;
  coachName: string;
  maxSeats: number;
  bookedCount: number;
  seatsLeft: number;
  feeAmount: number;
  status: 'OPEN' | 'CLOSED';
  isBookedByMe: boolean;
  bookings?: TrialSlotBookingItem[];
}

export interface AcademyReportCardItem {
  id: string;
  academyId: string;
  academyName: string;
  studentUserId: string;
  studentName: string;
  coachName: string;
  sport: string;
  termLabel: string;
  scores: {
    fitness: number;
    technique: number;
    discipline: number;
    matchSense: number;
    overall: number;
  };
  strengths: string[];
  focusAreas: string[];
  coachNote: string;
  createdAt: string;
}

export const academyGrowthService = {
  async getTrialSlots(academyId: string): Promise<{ slots: AcademyTrialSlotItem[]; canManage: boolean }> {
    const client = getViewerApi();
    const { data } = await client.get<{ slots: AcademyTrialSlotItem[]; canManage: boolean }>(
      `/academies/${encodeURIComponent(academyId)}/trial-slots`
    );
    return data;
  },

  async createTrialSlot(
    academyId: string,
    payload: {
      sport: string;
      batchLabel?: string;
      slotDate: string;
      timeWindow: string;
      coachName?: string;
      maxSeats: number;
      feeAmount?: number;
    }
  ): Promise<AcademyTrialSlotItem> {
    const { data } = await customerApi.post<{ slot: AcademyTrialSlotItem }>(
      `/academies/${encodeURIComponent(academyId)}/trial-slots`,
      payload
    );
    return data.slot;
  },

  async bookTrialSlot(
    academyId: string,
    slotId: string,
    payload?: { playerName?: string; contactPhone?: string; ageGroup?: string }
  ): Promise<AcademyTrialSlotItem> {
    const { data } = await customerApi.post<{ slot: AcademyTrialSlotItem }>(
      `/academies/${encodeURIComponent(academyId)}/trial-slots/${encodeURIComponent(slotId)}/book`,
      payload || {}
    );
    return data.slot;
  },

  async cancelTrialBooking(academyId: string, slotId: string): Promise<AcademyTrialSlotItem> {
    const { data } = await customerApi.delete<{ slot: AcademyTrialSlotItem }>(
      `/academies/${encodeURIComponent(academyId)}/trial-slots/${encodeURIComponent(slotId)}/book`
    );
    return data.slot;
  },

  async toggleTrialSlotStatus(
    academyId: string,
    slotId: string,
    status: 'OPEN' | 'CLOSED'
  ): Promise<AcademyTrialSlotItem> {
    const { data } = await customerApi.patch<{ slot: AcademyTrialSlotItem }>(
      `/academies/${encodeURIComponent(academyId)}/trial-slots/${encodeURIComponent(slotId)}/close`,
      { status }
    );
    return data.slot;
  },

  async getReportCards(academyId: string): Promise<{ reportCards: AcademyReportCardItem[]; canManage: boolean }> {
    const { data } = await customerApi.get<{ reportCards: AcademyReportCardItem[]; canManage: boolean }>(
      `/academies/${encodeURIComponent(academyId)}/report-cards`
    );
    return data;
  },

  async createReportCard(
    academyId: string,
    payload: {
      studentUserId: string;
      sport: string;
      termLabel: string;
      scores: { fitness: number; technique: number; discipline: number; matchSense: number };
      strengths?: string[];
      focusAreas?: string[];
      coachNote?: string;
    }
  ): Promise<AcademyReportCardItem> {
    const { data } = await customerApi.post<{ reportCard: AcademyReportCardItem }>(
      `/academies/${encodeURIComponent(academyId)}/report-cards`,
      payload
    );
    return data.reportCard;
  },

  async getMyReportCards(): Promise<AcademyReportCardItem[]> {
    const { data } = await customerApi.get<{ reportCards: AcademyReportCardItem[] }>(
      '/academies/my/report-cards'
    );
    return data.reportCards || [];
  },
};

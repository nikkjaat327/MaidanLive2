import { customerApi } from '../api/client';

export type CelebrationEntityType = 'player' | 'team' | 'tournament' | 'academy';

export interface ApprovalCelebrationItem {
  id: string;
  entityType: CelebrationEntityType;
  entityId: string;
  entityName: string;
  title: string;
  message: string;
  ctaLabel: string;
  targetRoute: string;
  approvedAt?: string;
  metadata?: Record<string, unknown>;
}

export const celebrationsApi = {
  async getPending(): Promise<ApprovalCelebrationItem[]> {
    const { data } = await customerApi.get<{ celebrations?: ApprovalCelebrationItem[] }>(
      '/celebrations/pending'
    );
    return Array.isArray(data?.celebrations) ? data.celebrations : [];
  },

  async acknowledge(eventId: string): Promise<void> {
    await customerApi.post(`/celebrations/${encodeURIComponent(eventId)}/acknowledge`);
  },
};

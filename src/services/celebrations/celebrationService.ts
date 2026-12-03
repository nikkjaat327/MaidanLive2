import type { ApprovalCelebrationData } from '../../types/index.ts';
import { adminApi, customerApi } from '../api/httpClient.ts';

export const celebrationService = {
  async getPending(portal: 'customer' | 'admin' = 'customer'): Promise<ApprovalCelebrationData[]> {
    const client = portal === 'admin' ? adminApi : customerApi;
    const { data } = await client.get<{ celebrations: ApprovalCelebrationData[] }>(
      '/celebrations/pending'
    );
    return data.celebrations || [];
  },

  async acknowledge(
    eventId: string,
    portal: 'customer' | 'admin' = 'customer'
  ): Promise<ApprovalCelebrationData> {
    const client = portal === 'admin' ? adminApi : customerApi;
    const { data } = await client.post<{ celebration: ApprovalCelebrationData }>(
      `/celebrations/${encodeURIComponent(eventId)}/acknowledge`
    );
    return data.celebration;
  },
};

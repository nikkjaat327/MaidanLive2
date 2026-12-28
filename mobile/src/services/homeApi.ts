import { getViewerApi, publicApi } from '../api/client';
import {
  LiveStreamData,
  ReelsFeedPage,
  SponsorData,
  TournamentData,
} from '../types/models';

function dedupeById<T extends { id?: string; _id?: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const key = String(item.id || item._id || '');
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item.id ? item : { ...item, id: key });
  }
  return out;
}

export const homeApi = {
  async getStreams(params?: {
    status?: string;
    gameName?: string;
    limit?: number;
  }): Promise<LiveStreamData[]> {
    const client = await getViewerApi();
    const { data } = await client.get<{ streams?: LiveStreamData[] }>('/live', { params });
    return dedupeById(Array.isArray(data?.streams) ? data.streams : []);
  },

  async getReplays(gameName?: string): Promise<LiveStreamData[]> {
    const client = await getViewerApi();
    const { data } = await client.get<{ replays?: LiveStreamData[] }>('/live/replays', {
      params: gameName && gameName !== 'ALL' ? { gameName } : undefined,
    });
    return dedupeById(Array.isArray(data?.replays) ? data.replays : []);
  },

  async getTournaments(params?: {
    sportType?: string;
    status?: string;
  }): Promise<TournamentData[]> {
    const { data } = await publicApi.get<{ tournaments?: TournamentData[] }>('/tournaments', {
      params,
    });
    return dedupeById(Array.isArray(data?.tournaments) ? data.tournaments : []);
  },

  async getReels(params?: {
    sportType?: string;
    limit?: number;
    feedMode?: 'for-you' | 'following' | 'verified';
  }): Promise<ReelsFeedPage> {
    const client = await getViewerApi();
    const cleanParams: Record<string, string | number> = {
      limit: params?.limit ?? 12,
    };
    if (params?.sportType && params.sportType !== 'ALL') {
      cleanParams.sportType = params.sportType;
    }
    if (params?.feedMode && params.feedMode !== 'for-you') {
      cleanParams.feedMode = params.feedMode;
    }
    const { data } = await client.get<ReelsFeedPage>('/reels', { params: cleanParams });
    return {
      reels: Array.isArray(data?.reels) ? data.reels : [],
      page: data?.page ?? 1,
      limit: data?.limit ?? 12,
      nextCursor: data?.nextCursor ?? null,
      hasMore: Boolean(data?.hasMore),
    };
  },

  async getSponsors(placement: SponsorData['placement'] = 'home_feed'): Promise<SponsorData[]> {
    const { data } = await publicApi.get<{ sponsors?: SponsorData[] }>('/v1/sponsors/public', {
      params: { placement },
    });
    return dedupeById(Array.isArray(data?.sponsors) ? data.sponsors : []);
  },

  async trackSponsorImpression(id: string): Promise<void> {
    if (!id) return;
    await publicApi.post(`/v1/sponsors/${encodeURIComponent(id)}/impression`).catch(() => {});
  },

  async trackSponsorClick(id: string): Promise<void> {
    if (!id) return;
    await publicApi.post(`/v1/sponsors/${encodeURIComponent(id)}/click`).catch(() => {});
  },
};

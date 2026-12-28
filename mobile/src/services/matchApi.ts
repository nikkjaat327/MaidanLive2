import { getViewerApi } from '../api/client';
import { MatchDetailBundleResponse } from '../types/models';

export const matchApi = {
  async getMatchDetail(id: string): Promise<MatchDetailBundleResponse> {
    const cleanId = id.trim();
    const client = await getViewerApi();
    const { data } = await client.get<MatchDetailBundleResponse>(
      `/live/${encodeURIComponent(cleanId)}/detail`
    );
    return {
      ...data,
      stream: data.stream?.id ? data.stream : { ...data.stream, id: cleanId },
      history: Array.isArray(data?.history) ? data.history : [],
      highlights: Array.isArray(data?.highlights) ? data.highlights : [],
      publicSponsors: Array.isArray(data?.publicSponsors) ? data.publicSponsors : [],
      playerStats: Array.isArray(data?.playerStats) ? data.playerStats : [],
      lineupPlayers: data?.lineupPlayers || { teamA: [], teamB: [] },
    };
  },
};

import { adminApi, publicApi } from '../api/httpClient.ts';
import type {
  GraphicsPackageData,
  GraphicsPlayoutStateData,
  GraphicsProgramSlot,
  GraphicsSportCategory,
  GraphicsTemplateData,
  GraphicsTemplateStatus,
} from '../../types/graphicsStudio.ts';

export interface GraphicsDataSchemaField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'image' | 'time';
  description: string;
}

export const graphicsEngineService = {
  async listTemplates(params?: {
    sport?: string;
    category?: string;
    status?: string;
    search?: string;
    mine?: boolean;
    favorites?: boolean;
  }): Promise<GraphicsTemplateData[]> {
    const res = await adminApi.get('/graphics/templates', { params });
    return Array.isArray(res.data?.templates) ? res.data.templates : [];
  },

  async getTemplate(idOrSlug: string): Promise<GraphicsTemplateData> {
    const res = await adminApi.get(`/graphics/templates/${encodeURIComponent(idOrSlug)}`);
    return res.data.template;
  },

  async createTemplate(payload: Partial<GraphicsTemplateData>): Promise<GraphicsTemplateData> {
    const res = await adminApi.post('/graphics/templates', payload);
    return res.data.template;
  },

  async updateTemplate(
    idOrSlug: string,
    payload: Partial<GraphicsTemplateData>
  ): Promise<GraphicsTemplateData> {
    const res = await adminApi.put(`/graphics/templates/${encodeURIComponent(idOrSlug)}`, payload);
    return res.data.template;
  },

  async deleteTemplate(idOrSlug: string): Promise<void> {
    await adminApi.delete(`/graphics/templates/${encodeURIComponent(idOrSlug)}`);
  },

  async duplicateTemplate(idOrSlug: string): Promise<GraphicsTemplateData> {
    const res = await adminApi.post(`/graphics/templates/${encodeURIComponent(idOrSlug)}/duplicate`);
    return res.data.template;
  },

  async toggleFavorite(idOrSlug: string): Promise<GraphicsTemplateData> {
    const res = await adminApi.post(`/graphics/templates/${encodeURIComponent(idOrSlug)}/favorite`);
    return res.data.template;
  },

  async changeStatus(
    idOrSlug: string,
    status: GraphicsTemplateStatus
  ): Promise<GraphicsTemplateData> {
    const res = await adminApi.post(`/graphics/templates/${encodeURIComponent(idOrSlug)}/status`, {
      status,
    });
    return res.data.template;
  },

  async getDataSchemas(): Promise<Record<GraphicsSportCategory, GraphicsDataSchemaField[]>> {
    const res = await adminApi.get('/graphics/data-schemas');
    return res.data?.schemas || {};
  },

  async listPackages(): Promise<GraphicsPackageData[]> {
    const res = await adminApi.get('/graphics/packages');
    return Array.isArray(res.data?.packages) ? res.data.packages : [];
  },

  async createPackage(payload: {
    name: string;
    description?: string;
    sport?: GraphicsSportCategory;
    templateIds?: string[];
  }): Promise<GraphicsPackageData> {
    const res = await adminApi.post('/graphics/packages', payload);
    return res.data.package;
  },

  async deletePackage(id: string): Promise<void> {
    await adminApi.delete(`/graphics/packages/${encodeURIComponent(id)}`);
  },

  async getMatchLiveData(matchId: string): Promise<Record<string, unknown>> {
    const res = await adminApi.get(`/graphics/matches/${encodeURIComponent(matchId)}/live-data`);
    return res.data?.data || {};
  },

  async getPlayoutStatus(matchId: string): Promise<GraphicsPlayoutStateData> {
    const res = await adminApi.get('/graphics/program/status', { params: { matchId } });
    return res.data.state;
  },

  async setPreview(payload: {
    matchId: string;
    templateId: string;
    data?: Record<string, unknown>;
    templateOverride?: Record<string, unknown>;
  }): Promise<GraphicsPlayoutStateData> {
    const res = await adminApi.post('/graphics/preview', payload);
    return res.data.state;
  },

  async takeToProgram(payload: {
    matchId: string;
    templateId?: string;
    data?: Record<string, unknown>;
  }): Promise<GraphicsPlayoutStateData> {
    const res = await adminApi.post('/graphics/program/take', payload);
    return res.data.state;
  },

  async updateActiveProgram(payload: {
    matchId: string;
    data: Record<string, unknown>;
  }): Promise<GraphicsPlayoutStateData> {
    const res = await adminApi.post('/graphics/program/update', payload);
    return res.data.state;
  },

  async hideProgram(matchId: string): Promise<GraphicsPlayoutStateData> {
    const res = await adminApi.post('/graphics/program/hide', { matchId });
    return res.data.state;
  },

  async clearProgram(matchId: string): Promise<GraphicsPlayoutStateData> {
    const res = await adminApi.post('/graphics/program/clear', { matchId });
    return res.data.state;
  },

  async ensureObsSource(payload: {
    matchId: string;
    width?: number;
    height?: number;
    visible?: boolean;
    refreshCache?: boolean;
  }): Promise<{ ok: boolean; obsSynced: boolean; sourceName: string; error?: string }> {
    const res = await adminApi.post('/graphics/obs/ensure-source', payload);
    return res.data;
  },

  async addPlaylistItem(payload: {
    matchId: string;
    templateId: string;
    data?: Record<string, unknown>;
  }): Promise<GraphicsPlayoutStateData> {
    const res = await adminApi.post('/graphics/playlist', payload);
    return res.data.state;
  },

  async reorderPlaylist(
    matchId: string,
    orderedItemIds: string[]
  ): Promise<GraphicsPlayoutStateData> {
    const res = await adminApi.put(`/graphics/playlist/${encodeURIComponent(matchId)}`, {
      orderedItemIds,
    });
    return res.data.state;
  },

  async removePlaylistItem(matchId: string, itemId: string): Promise<GraphicsPlayoutStateData> {
    const res = await adminApi.delete(
      `/graphics/playlist/${encodeURIComponent(matchId)}/${encodeURIComponent(itemId)}`
    );
    return res.data.state;
  },

  // Public-safe OBS Browser Source endpoints (Program ONLY, never Preview)
  async getProgramRendererState(matchId: string): Promise<{
    matchId: string;
    program: GraphicsProgramSlot;
    liveData: Record<string, unknown>;
  }> {
    const res = await publicApi.get(`/graphics/renderer/${encodeURIComponent(matchId)}`);
    return res.data;
  },

  async confirmProgramActivation(matchId: string, activationId: string): Promise<void> {
    await publicApi.post('/graphics/program/confirm', { matchId, activationId });
  },
};

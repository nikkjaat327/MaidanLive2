import { adminApi } from '../api/httpClient.ts';
import type { BroadcastOverlayConfig } from '../../types/index.ts';
import type {
  LowerThirdAutoRule,
  LowerThirdOverlayTemplate,
  LowerThirdSystemConfig,
  ScoreboardDesignerSport,
  ScoreboardTemplateRecord,
} from '../../types/scoreboardDesigner.ts';
import { broadcastGraphicsService } from './broadcastGraphicsService.ts';

export type LowerThirdControlCommand =
  | 'SHOW_SCOREBOARD'
  | 'HIDE_SCOREBOARD'
  | 'SHOW_OVERLAY'
  | 'RETURN_TO_SCOREBOARD'
  | 'STOP_CURRENT_OVERLAY'
  | 'PAUSE_AUTO_OVERLAYS'
  | 'RESUME_AUTO_OVERLAYS';

export const scoreboardDesignerService = {
  async listTemplates(params?: {
    sport?: ScoreboardDesignerSport | 'All' | string;
    matchId?: string;
    tournamentId?: string | null;
  }): Promise<ScoreboardTemplateRecord[]> {
    const { data } = await adminApi.get<{ templates: ScoreboardTemplateRecord[] }>(
      '/obs/scoreboard-templates',
      {
        params: {
          ...(params?.sport ? { sport: params.sport } : {}),
          ...(params?.matchId ? { matchId: params.matchId } : {}),
          ...(params?.tournamentId ? { tournamentId: params.tournamentId } : {}),
        },
      }
    );
    return data.templates || [];
  },

  async createTemplate(payload: {
    name: string;
    description?: string;
    sport?: ScoreboardDesignerSport | 'All';
    scope?: 'global' | 'tournament' | 'match';
    matchId?: string;
    tournamentId?: string | null;
    draftConfig: Record<string, unknown>;
    publishNow?: boolean;
  }): Promise<ScoreboardTemplateRecord> {
    const { data } = await adminApi.post<{ template: ScoreboardTemplateRecord }>(
      '/obs/scoreboard-templates',
      payload
    );
    return data.template;
  },

  async updateTemplate(
    templateId: string,
    payload: {
      name?: string;
      description?: string;
      sport?: ScoreboardDesignerSport | 'All';
      isDefault?: boolean;
      draftConfig?: Record<string, unknown>;
    }
  ): Promise<ScoreboardTemplateRecord> {
    const { data } = await adminApi.patch<{ template: ScoreboardTemplateRecord }>(
      `/obs/scoreboard-templates/${templateId}`,
      payload
    );
    return data.template;
  },

  async duplicateTemplate(templateId: string, name?: string): Promise<ScoreboardTemplateRecord> {
    const { data } = await adminApi.post<{ template: ScoreboardTemplateRecord }>(
      `/obs/scoreboard-templates/${templateId}/duplicate`,
      { name }
    );
    return data.template;
  },

  async publishTemplate(
    templateId: string,
    draftConfig?: Record<string, unknown>
  ): Promise<ScoreboardTemplateRecord> {
    const { data } = await adminApi.post<{ template: ScoreboardTemplateRecord }>(
      `/obs/scoreboard-templates/${templateId}/publish`,
      draftConfig ? { draftConfig } : {}
    );
    return data.template;
  },

  async revertTemplate(templateId: string): Promise<ScoreboardTemplateRecord> {
    const { data } = await adminApi.post<{ template: ScoreboardTemplateRecord }>(
      `/obs/scoreboard-templates/${templateId}/revert`
    );
    return data.template;
  },

  async exportTemplate(templateId: string): Promise<Record<string, unknown>> {
    const { data } = await adminApi.get<Record<string, unknown>>(
      `/obs/scoreboard-templates/${templateId}/export`
    );
    return data;
  },

  async importTemplate(payload: {
    template: Record<string, unknown>;
    scope?: 'global' | 'tournament' | 'match';
    matchId?: string;
  }): Promise<ScoreboardTemplateRecord> {
    const { data } = await adminApi.post<{ template: ScoreboardTemplateRecord }>(
      '/obs/scoreboard-templates/import',
      payload
    );
    return data.template;
  },

  async applyTemplateToMatch(
    templateId: string,
    matchId: string,
    options?: { useDraft?: boolean }
  ): Promise<{ overlayConfig: BroadcastOverlayConfig; version: number; template: ScoreboardTemplateRecord }> {
    const { data } = await adminApi.post<{
      overlayConfig: BroadcastOverlayConfig;
      version: number;
      template: ScoreboardTemplateRecord;
    }>(`/obs/scoreboard-templates/${templateId}/apply/${matchId}`, options || {});
    return data;
  },

  async deleteTemplate(templateId: string): Promise<void> {
    await adminApi.delete(`/obs/scoreboard-templates/${templateId}`);
  },

  async controlLowerThirdLive(
    matchId: string,
    payload: {
      command: LowerThirdControlCommand;
      overlay?: Partial<LowerThirdOverlayTemplate> | null;
      overlayId?: string;
      durationSeconds?: number;
    }
  ): Promise<{ overlayConfig: BroadcastOverlayConfig; lowerThirdSystem: LowerThirdSystemConfig }> {
    const { data } = await adminApi.post<{
      overlayConfig: BroadcastOverlayConfig;
      lowerThirdSystem: LowerThirdSystemConfig;
    }>(`/live/${matchId}/overlay/lower-third/control`, payload);
    return data;
  },

  async saveLowerThirdLibrary(
    matchId: string,
    payload: {
      savedOverlays?: LowerThirdOverlayTemplate[];
      autoRules?: LowerThirdAutoRule[];
    }
  ): Promise<{ overlayConfig: BroadcastOverlayConfig; lowerThirdSystem: LowerThirdSystemConfig }> {
    const { data } = await adminApi.put<{
      overlayConfig: BroadcastOverlayConfig;
      lowerThirdSystem: LowerThirdSystemConfig;
    }>(`/live/${matchId}/overlay/lower-third/library`, payload);
    return data;
  },

  async uploadGraphicsAsset(params: {
    file: File;
    name?: string;
    assetType?: 'logo' | 'banner' | 'promo' | 'background';
    matchId?: string;
  }): Promise<string> {
    const asset = await broadcastGraphicsService.uploadAsset({
      file: params.file,
      name: params.name,
      assetType: params.assetType || 'banner',
      scope: params.matchId ? 'match' : 'global',
      matchId: params.matchId,
    });
    return asset.url;
  },
};

import { ObsControllerProfile } from '../../models/ObsControllerProfile.ts';
import {
  ensurePersistentGraphicsBrowserSource,
  isMatchBridgeOnline,
} from '../../services/obsControllerService.ts';
import { MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE } from '../../../src/types/graphicsStudio.ts';
import { emitGraphicsObsStatusEvent } from './graphics.socket.ts';

export async function getGraphicsObsStatus(matchId: string): Promise<{
  obsConnected: boolean;
  bridgeOnline: boolean;
  activeScene: string;
  sourceName: string;
}> {
  const profile: any = await ObsControllerProfile.findOne({ matchId }).lean();
  const bridgeOnline =
    profile?.connectionMode === 'local_agent'
      ? await isMatchBridgeOnline(matchId).catch(() => false)
      : false;
  const obsConnected = Boolean(
    profile &&
      profile.connectionStatus === 'CONNECTED' &&
      (profile.connectionMode === 'direct_ws' || bridgeOnline)
  );
  return {
    obsConnected,
    bridgeOnline,
    activeScene: String(profile?.activeObsScene || ''),
    sourceName: MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE,
  };
}

/**
 * Ensures the ONE persistent transparent Browser Source (`MAIDANLIVE_GRAPHICS_PROGRAM`)
 * exists in the active OBS scene and points to the dedicated Program Renderer URL.
 * Reuses the existing OBS WebSocket / Local Agent Bridge — never opens a duplicate connection.
 */
export async function syncPersistentGraphicsProgramSource(params: {
  matchId: string;
  viewerUrl: string;
  width?: number;
  height?: number;
  visible?: boolean;
  refreshCache?: boolean;
}): Promise<{ ok: boolean; obsSynced: boolean; error?: string; sourceName: string }> {
  const status = await getGraphicsObsStatus(params.matchId);
  if (!status.obsConnected) {
    emitGraphicsObsStatusEvent(params.matchId, 'graphics:obs:disconnected', {
      sourceName: MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE,
      message: 'OBS Studio is not connected.',
    });
    return {
      ok: false,
      obsSynced: false,
      sourceName: MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE,
      error: 'OBS Studio is disconnected. Connect OBS in Studio Settings before going on air.',
    };
  }

  try {
    await ensurePersistentGraphicsBrowserSource({
      matchId: params.matchId,
      sceneName: status.activeScene || undefined,
      sourceName: MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE,
      url: params.viewerUrl,
      width: params.width || 1920,
      height: params.height || 1080,
      visible: params.visible !== false,
      refreshCache: Boolean(params.refreshCache),
    });
    emitGraphicsObsStatusEvent(params.matchId, 'graphics:obs:connected', {
      sourceName: MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE,
      sceneName: status.activeScene,
    });
    return {
      ok: true,
      obsSynced: true,
      sourceName: MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE,
    };
  } catch (err: any) {
    const message = String(err?.message || 'Failed to configure OBS Browser Source.');
    emitGraphicsObsStatusEvent(params.matchId, 'graphics:obs:error', {
      sourceName: MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE,
      message,
    });
    return {
      ok: false,
      obsSynced: false,
      sourceName: MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE,
      error: message,
    };
  }
}

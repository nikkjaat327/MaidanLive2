import { emitBroadcastStudioEvent, getSocketIO } from '../../../backend/realtime/socket.ts';

/**
 * Private Preview events ONLY reach authenticated operators inside `broadcast-studio:<matchId>`.
 * They MUST NEVER emit to the public/OBS `graphics-program:<matchId>` room!
 */
export function emitGraphicsPreviewEvent(
  matchId: string,
  payload: Record<string, unknown>
): void {
  if (!matchId) return;
  emitBroadcastStudioEvent(matchId, 'graphics:preview', {
    matchId,
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Program events reach the isolated OBS Browser Source room `graphics-program:<matchId>`
 * AND mirror status back to authenticated operators in `broadcast-studio:<matchId>`.
 */
export function emitGraphicsProgramEvent(
  matchId: string,
  event:
    | 'graphics:program:take'
    | 'graphics:program:updated'
    | 'graphics:program:hide'
    | 'graphics:program:cleared'
    | 'graphics:program:confirmed'
    | 'graphics:data:updated',
  payload: Record<string, unknown>
): void {
  if (!matchId) return;
  const enriched = {
    matchId,
    ...payload,
    timestamp: new Date().toISOString(),
  };
  const io = getSocketIO();
  if (io) {
    io.to(`graphics-program:${matchId}`).emit(event, enriched);
  }
  emitBroadcastStudioEvent(matchId, event, enriched);
}

export function emitGraphicsObsStatusEvent(
  matchId: string,
  event: 'graphics:obs:connected' | 'graphics:obs:disconnected' | 'graphics:obs:error',
  payload: Record<string, unknown>
): void {
  if (!matchId) return;
  emitBroadcastStudioEvent(matchId, event, {
    matchId,
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

export function emitGraphicsTemplatePublishedEvent(payload: Record<string, unknown>): void {
  const io = getSocketIO();
  if (io) {
    io.emit('graphics:template:published', {
      ...payload,
      timestamp: new Date().toISOString(),
    });
  }
}

export {
  initSocketServer,
  getSocketIO,
  emitStreamEvent,
  emitRoomOnlyEvent,
  emitBroadcastStudioEvent,
  emitCameraCompanionEvent,
  registerObsAgentHandlers,
  emitTournamentEvent,
  emitUserNotification,
  emitUserCelebration,
  emitUserEnquiryEvent,
  emitEnquiryRealtimeEvent,
  isUserOnline,
  emitDirectChatEvent,
  getActiveRoomViewerCount,
  getAllActiveViewerCounts,
  invalidateViewerVisibilityCache,
} from '../../backend/realtime/socket.ts';
export type { ObsAgentContext } from '../../backend/realtime/socket.ts';



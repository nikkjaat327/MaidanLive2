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
  emitUserNotificationDeleted,
  emitUserCelebration,
  emitUserEnquiryEvent,
  emitEnquiryRealtimeEvent,
  isUserOnline,
  isUserInDmConversation,
  emitDirectChatEvent,
  emitCommunityEvent,
  getActiveRoomViewerCount,
  getAllActiveViewerCounts,
  getSocketMonitoringStats,
  closeSocketServer,
  invalidateViewerVisibilityCache,
} from '../../backend/realtime/socket.ts';
export type { ObsAgentContext } from '../../backend/realtime/socket.ts';



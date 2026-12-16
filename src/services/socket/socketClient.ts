import { io, Socket } from 'socket.io-client';
import { API_ORIGIN, markServerAwake } from '../api/httpClient.ts';
import { getSocketOrigin } from '../../utils/appOrigin.ts';
import { updateSocketDiagState } from '../../utils/realtimeDiagnostics.ts';
import { syncStreamLifecycleInViewerCache } from '../../utils/viewerCache.ts';

let socketInstance: Socket | null = null;
let lifecycleListenersAttached = false;
let feedRoomRefCount = 0;
let communityRoomRefCount = 0;
let dmPresenceRoomRefCount = 0;
const matchRoomRefCounts = new Map<string, number>();
const streamRoomRefCounts = new Map<string, number>();

function emitRoomJoinWithAck(
  sock: Socket,
  event: 'match:join' | 'stream:join',
  cleanId: string,
  refMap: Map<string, number>,
  attempt = 0
): void {
  if (!sock.connected || (refMap.get(cleanId) || 0) <= 0) return;
  sock.emit(event, cleanId, (res?: { ok?: boolean }) => {
    if (res?.ok) return;
    if (attempt < 2 && sock.connected && (refMap.get(cleanId) || 0) > 0 && typeof window !== 'undefined') {
      window.setTimeout(() => {
        emitRoomJoinWithAck(sock, event, cleanId, refMap, attempt + 1);
      }, 350 * (attempt + 1));
    }
  });
}

export function getSocketTransportName(socket: Socket | null = socketInstance): string {
  try {
    const engine = (socket as unknown as { io?: { engine?: { transport?: { name?: string } } } })
      ?.io?.engine;
    return engine?.transport?.name || (socket?.connected ? 'connected' : 'disconnected');
  } catch {
    return socket?.connected ? 'connected' : 'disconnected';
  }
}

export function retainMatchRoom(matchId?: string | null): () => void {
  const cleanId = typeof matchId === 'string' ? matchId.trim() : '';
  if (!cleanId) return () => {};

  const sock = getSocketClient();
  const nextCount = (matchRoomRefCounts.get(cleanId) || 0) + 1;
  matchRoomRefCounts.set(cleanId, nextCount);
  if (nextCount === 1 && sock.connected) {
    emitRoomJoinWithAck(sock, 'match:join', cleanId, matchRoomRefCounts);
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    const prev = matchRoomRefCounts.get(cleanId) || 0;
    const remaining = Math.max(0, prev - 1);
    if (remaining === 0) {
      matchRoomRefCounts.delete(cleanId);
      if (socketInstance?.connected && (streamRoomRefCounts.get(cleanId) || 0) === 0) {
        socketInstance.emit('match:leave', cleanId);
      }
    } else {
      matchRoomRefCounts.set(cleanId, remaining);
    }
  };
}

export function retainStreamRoom(streamId?: string | null): () => void {
  const cleanId = typeof streamId === 'string' ? streamId.trim() : '';
  if (!cleanId) return () => {};

  const sock = getSocketClient();
  const nextCount = (streamRoomRefCounts.get(cleanId) || 0) + 1;
  streamRoomRefCounts.set(cleanId, nextCount);
  if (nextCount === 1 && sock.connected) {
    emitRoomJoinWithAck(sock, 'stream:join', cleanId, streamRoomRefCounts);
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    const prev = streamRoomRefCounts.get(cleanId) || 0;
    const remaining = Math.max(0, prev - 1);
    if (remaining === 0) {
      streamRoomRefCounts.delete(cleanId);
      if (socketInstance?.connected) {
        socketInstance.emit('stream:leave', cleanId);
        if ((matchRoomRefCounts.get(cleanId) || 0) > 0) {
          emitRoomJoinWithAck(socketInstance, 'match:join', cleanId, matchRoomRefCounts);
        }
      }
    } else {
      streamRoomRefCounts.set(cleanId, remaining);
    }
  };
}

export function retainFeedRoom(): () => void {
  const sock = getSocketClient();
  feedRoomRefCount += 1;
  if (feedRoomRefCount === 1 && sock.connected) {
    sock.emit('feed:join');
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    feedRoomRefCount = Math.max(0, feedRoomRefCount - 1);
    if (feedRoomRefCount === 0 && socketInstance?.connected) {
      socketInstance.emit('feed:leave');
    }
  };
}

export function retainCommunityRoom(): () => void {
  const sock = getSocketClient();
  communityRoomRefCount += 1;
  if (communityRoomRefCount === 1 && sock.connected) {
    sock.emit('community:join');
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    communityRoomRefCount = Math.max(0, communityRoomRefCount - 1);
    if (communityRoomRefCount === 0 && socketInstance?.connected) {
      socketInstance.emit('community:leave');
    }
  };
}

export function retainDmPresenceRoom(): () => void {
  const sock = getSocketClient();
  dmPresenceRoomRefCount += 1;
  if (dmPresenceRoomRefCount === 1 && sock.connected) {
    sock.emit('dm:presence:join');
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    dmPresenceRoomRefCount = Math.max(0, dmPresenceRoomRefCount - 1);
    if (dmPresenceRoomRefCount === 0 && socketInstance?.connected) {
      socketInstance.emit('dm:presence:leave');
    }
  };
}

export function getSocketClient(): Socket {
  if (!socketInstance) {
    const socketOrigin = getSocketOrigin() || API_ORIGIN;
    const opts = {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      upgrade: true,
      rememberUpgrade: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      randomizationFactor: 0.5,
      timeout: 15000,
      autoConnect: true,
    };
    socketInstance = socketOrigin ? io(socketOrigin, opts) : io(opts);

    if (!lifecycleListenersAttached) {
      lifecycleListenersAttached = true;
      const sock = socketInstance;

      const syncTransport = () => {
        updateSocketDiagState({
          socketConnected: sock.connected,
          transport: getSocketTransportName(sock),
        });
      };

      sock.on('connect', () => {
        markServerAwake();
        syncTransport();
        if (feedRoomRefCount > 0) {
          sock.emit('feed:join');
        }
        if (communityRoomRefCount > 0) {
          sock.emit('community:join');
        }
        if (dmPresenceRoomRefCount > 0) {
          sock.emit('dm:presence:join');
        }
        for (const [cleanId, count] of matchRoomRefCounts.entries()) {
          if (count > 0) {
            emitRoomJoinWithAck(sock, 'match:join', cleanId, matchRoomRefCounts);
          }
        }
        for (const [cleanId, count] of streamRoomRefCounts.entries()) {
          if (count > 0) {
            emitRoomJoinWithAck(sock, 'stream:join', cleanId, streamRoomRefCounts);
          }
        }
        try {
          const engine = (sock as unknown as {
            io?: { engine?: { on?: (ev: string, cb: () => void) => void } };
          })?.io?.engine;
          engine?.on?.('upgrade', () => {
            syncTransport();
          });
        } catch {
          // Ignore engine listener errors
        }
      });

      sock.on('disconnect', () => {
        updateSocketDiagState({
          socketConnected: false,
          transport: 'disconnected',
        });
      });

      // Keep local viewer caches in sync whenever broadcast lifecycle events arrive
      sock.on('live:started', (payload: any) => syncStreamLifecycleInViewerCache('started', payload));
      sock.on('live:updated', (payload: any) => syncStreamLifecycleInViewerCache('updated', payload));
      sock.on('live:ended', (payload: any) => syncStreamLifecycleInViewerCache('ended', payload));
      sock.on('live:deleted', (payload: any) => syncStreamLifecycleInViewerCache('deleted', payload));

      try {
        sock.io?.on?.('reconnect', () => {
          updateSocketDiagState({
            socketConnected: sock.connected,
            transport: getSocketTransportName(sock),
            incrementReconnect: true,
          });
        });
      } catch {
        // Ignore manager listener errors
      }

      if (typeof window !== 'undefined') {
        window.addEventListener('online', () => {
          if (!sock.connected) {
            sock.connect();
          }
        });
      }

      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (
            document.visibilityState === 'visible' &&
            (typeof navigator === 'undefined' || navigator.onLine) &&
            !sock.connected
          ) {
            sock.connect();
          }
        });
      }
    }
  }
  return socketInstance;
}


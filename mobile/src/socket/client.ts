import { io, Socket } from 'socket.io-client';
import { API_ORIGIN } from '../api/client';

const RAW_SOCKET_URL = (process.env.EXPO_PUBLIC_SOCKET_URL || '').trim().replace(/\/+$/, '');
const SOCKET_URL = RAW_SOCKET_URL || API_ORIGIN;

let socketInstance: Socket | null = null;
let feedRoomRefCount = 0;
let communityRoomRefCount = 0;
let dmPresenceRefCount = 0;
const matchRoomRefCounts = new Map<string, number>();

export function getSocketClient(): Socket {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1200,
      reconnectionDelayMax: 8000,
    });

    socketInstance.on('connect', () => {
      if (feedRoomRefCount > 0) {
        socketInstance?.emit('feed:join');
      }
      if (communityRoomRefCount > 0) {
        socketInstance?.emit('community:join');
      }
      if (dmPresenceRefCount > 0) {
        socketInstance?.emit('dm:presence:join');
      }
      for (const [matchId, count] of matchRoomRefCounts.entries()) {
        if (count > 0) {
          socketInstance?.emit('match:join', matchId);
        }
      }
    });
  }
  return socketInstance;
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
  dmPresenceRefCount += 1;
  if (dmPresenceRefCount === 1 && sock.connected) {
    sock.emit('dm:presence:join');
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    dmPresenceRefCount = Math.max(0, dmPresenceRefCount - 1);
    if (dmPresenceRefCount === 0 && socketInstance?.connected) {
      socketInstance.emit('dm:presence:leave');
    }
  };
}

export function retainMatchRoom(matchId?: string | null): () => void {
  const cleanId = typeof matchId === 'string' ? matchId.trim() : '';
  if (!cleanId) return () => {};

  const sock = getSocketClient();
  const nextCount = (matchRoomRefCounts.get(cleanId) || 0) + 1;
  matchRoomRefCounts.set(cleanId, nextCount);
  if (nextCount === 1 && sock.connected) {
    sock.emit('match:join', cleanId);
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    const prev = matchRoomRefCounts.get(cleanId) || 0;
    const remaining = Math.max(0, prev - 1);
    if (remaining === 0) {
      matchRoomRefCounts.delete(cleanId);
      if (socketInstance?.connected) {
        socketInstance.emit('match:leave', cleanId);
      }
    } else {
      matchRoomRefCounts.set(cleanId, remaining);
    }
  };
}

export function resetSocketForAuthChange(leavingUserId?: string): void {
  if (!socketInstance?.connected) return;
  if (leavingUserId) {
    socketInstance.emit('user:leave', { userId: leavingUserId });
  } else {
    socketInstance.emit('user:leave', {});
  }
}

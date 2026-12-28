import { io, Socket } from 'socket.io-client';
import { API_ORIGIN } from '../api/client';

const RAW_SOCKET_URL = (process.env.EXPO_PUBLIC_SOCKET_URL || '').trim().replace(/\/+$/, '');
const SOCKET_URL = RAW_SOCKET_URL || API_ORIGIN || 'http://10.0.2.2:3000';

let socketInstance: Socket | null = null;
let feedRoomRefCount = 0;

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

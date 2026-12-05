import { useEffect, useRef, useState } from 'react';
import { getSocketClient } from '../services/socket/socketClient.ts';

export function useSocket(streamId?: string, onReconnect?: () => void) {
  const [connected, setConnected] = useState<boolean>(() => getSocketClient().connected);
  const onReconnectRef = useRef(onReconnect);

  useEffect(() => {
    onReconnectRef.current = onReconnect;
  }, [onReconnect]);

  useEffect(() => {
    const socket = getSocketClient();
    const mountedAtMs = Date.now();
    let sawDisconnectSinceMount = false;

    const joinStreamRoom = () => {
      if (streamId) {
        socket.emit('stream:join', streamId);
      }
    };

    const handleConnect = () => {
      setConnected(true);
      joinStreamRoom();
      // Only trigger authoritative HTTP resync when recovering from a real disconnect
      // or if the initial handshake took long enough (>2.5s) to risk missing live events.
      if (sawDisconnectSinceMount || Date.now() - mountedAtMs >= 2500) {
        sawDisconnectSinceMount = false;
        onReconnectRef.current?.();
      }
    };

    const handleDisconnect = () => {
      sawDisconnectSinceMount = true;
      setConnected(false);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    if (socket.connected) {
      setConnected(true);
      joinStreamRoom();
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      if (streamId) {
        socket.emit('stream:leave', streamId);
      }
    };
  }, [streamId]);

  return { connected, socket: getSocketClient() };
}


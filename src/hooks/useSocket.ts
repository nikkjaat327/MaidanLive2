import { useEffect, useRef, useState } from 'react';
import { getSocketClient, retainStreamRoom } from '../services/socket/socketClient.ts';

export function useSocket(streamId?: string, onReconnect?: () => void) {
  const [connected, setConnected] = useState<boolean>(() => getSocketClient().connected);
  const onReconnectRef = useRef(onReconnect);

  useEffect(() => {
    onReconnectRef.current = onReconnect;
  }, [onReconnect]);

  useEffect(() => {
    const socket = getSocketClient();
    const releaseStream = streamId ? retainStreamRoom(streamId) : null;
    const mountedAtMs = Date.now();
    let sawDisconnectSinceMount = false;

    const handleConnect = () => {
      setConnected(true);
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
    }

    return () => {
      releaseStream?.();
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
    };
  }, [streamId]);

  return { connected, socket: getSocketClient() };
}


import { useCallback, useEffect, useRef, useState } from 'react';
import { BroadcastOverlayConfig } from '../types/index.ts';
import {
  BROADCAST_EVENT_KEYS,
  BroadcastEventKey,
  BroadcastEventTriggerPayload,
  normalizeEventAnimationsConfig,
} from '../utils/eventAnimations.ts';
import { getSocketClient, retainMatchRoom } from '../services/socket/socketClient.ts';

export interface ActiveBroadcastEventItem {
  payload: BroadcastEventTriggerPayload;
  durationMs: number;
  instanceKey: string;
  sticky?: boolean;
}

export type BroadcastEventPhase =
  | 'idle'
  | 'scoreboard_exit'
  | 'event_active'
  | 'event_exit'
  | 'scoreboard_enter';

const VALID_EVENT_KEY_SET = new Set<string>(BROADCAST_EVENT_KEYS);
export const SCOREBOARD_EXIT_MS = 280;
export const EVENT_EXIT_MS = 320;
export const SCOREBOARD_ENTER_MS = 300;

export function useBroadcastEventQueue({
  matchId,
  overlayConfig,
  allowLiveSocket = true,
}: {
  matchId?: string;
  overlayConfig: BroadcastOverlayConfig;
  allowLiveSocket?: boolean;
}) {
  const [queue, setQueue] = useState<BroadcastEventTriggerPayload[]>([]);
  const [stagedItem, setStagedItem] = useState<ActiveBroadcastEventItem | null>(null);
  const [eventPhase, setEventPhase] = useState<BroadcastEventPhase>('idle');

  const seenEventIdsRef = useRef<Set<string>>(new Set());
  const eventAnimationsRef = useRef(normalizeEventAnimationsConfig(overlayConfig?.eventAnimations));
  const phaseRef = useRef<BroadcastEventPhase>('idle');
  const timersRef = useRef<number[]>([]);

  phaseRef.current = eventPhase;

  const clearPhaseTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    eventAnimationsRef.current = normalizeEventAnimationsConfig(overlayConfig?.eventAnimations);
  }, [overlayConfig?.eventAnimations]);

  useEffect(() => {
    return () => {
      clearPhaseTimers();
    };
  }, [clearPhaseTimers]);

  // Clear queue if match changes
  useEffect(() => {
    clearPhaseTimers();
    seenEventIdsRef.current.clear();
    setQueue([]);
    setStagedItem(null);
    setEventPhase('idle');
  }, [matchId, clearPhaseTimers]);

  const enqueuePayload = useCallback(
    (payload: BroadcastEventTriggerPayload, options?: { bypassEnabledCheck?: boolean; bypassDedup?: boolean }) => {
      if (!payload || !VALID_EVENT_KEY_SET.has(payload.eventKey)) return;
      const rules = eventAnimationsRef.current;
      const rule = rules[payload.eventKey as BroadcastEventKey];
      if (!options?.bypassEnabledCheck && rule && rule.enabled === false) {
        return;
      }

      if (!options?.bypassDedup && payload.eventId) {
        if (seenEventIdsRef.current.has(payload.eventId)) return;
        seenEventIdsRef.current.add(payload.eventId);
        if (seenEventIdsRef.current.size > 300) {
          const oldest = seenEventIdsRef.current.values().next().value;
          if (oldest) seenEventIdsRef.current.delete(oldest);
        }
      }

      setQueue((prev) => [...prev.slice(-14), payload]);
    },
    []
  );

  // Subscribe to Socket.IO live broadcast event triggers
  useEffect(() => {
    if (!allowLiveSocket || !matchId) return;
    const socket = getSocketClient();
    const releaseMatch = retainMatchRoom(matchId);

    const handleEventAnimation = (payload: BroadcastEventTriggerPayload) => {
      if (!payload) return;
      if (payload.streamId && String(payload.streamId) !== String(matchId)) return;
      enqueuePayload(payload);
    };

    socket.on('broadcast:event_animation', handleEventAnimation);

    return () => {
      releaseMatch();
      socket.off('broadcast:event_animation', handleEventAnimation);
    };
  }, [allowLiveSocket, matchId, enqueuePayload]);

  // Pop next item when fully idle (after previous scoreboard_enter has finished)
  useEffect(() => {
    if (eventPhase !== 'idle' || stagedItem || queue.length === 0) return;
    const [next, ...rest] = queue;
    const rule = eventAnimationsRef.current[next.eventKey];
    const durationSec = rule?.durationSeconds ?? 4;
    const durationMs = Math.max(1500, Math.min(15000, Math.round(durationSec * 1000)));
    setQueue(rest);
    setStagedItem({
      payload: next,
      durationMs,
      instanceKey: `${next.eventId || next.eventKey}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sticky: false,
    });
    setEventPhase('scoreboard_exit');
  }, [eventPhase, stagedItem, queue]);

  // Sequential 4-phase choreography:
  // 1) scoreboard_exit (scoreboard slides down)
  // 2) event_active (event slides up from bottom & holds for durationMs - EVENT_EXIT_MS)
  // 3) event_exit (event slides down to bottom)
  // 4) scoreboard_enter (scoreboard slides up from bottom to original position)
  // -> idle
  useEffect(() => {
    clearPhaseTimers();

    if (eventPhase === 'scoreboard_exit' && stagedItem) {
      const id = window.setTimeout(() => {
        setEventPhase('event_active');
      }, SCOREBOARD_EXIT_MS);
      timersRef.current.push(id);
      return clearPhaseTimers;
    }

    if (eventPhase === 'event_active' && stagedItem && !stagedItem.sticky) {
      const holdMs = Math.max(500, stagedItem.durationMs - EVENT_EXIT_MS);
      const id = window.setTimeout(() => {
        setEventPhase('event_exit');
      }, holdMs);
      timersRef.current.push(id);
      return clearPhaseTimers;
    }

    if (eventPhase === 'event_exit') {
      const id = window.setTimeout(() => {
        setStagedItem(null);
        setEventPhase('scoreboard_enter');
      }, EVENT_EXIT_MS);
      timersRef.current.push(id);
      return clearPhaseTimers;
    }

    if (eventPhase === 'scoreboard_enter') {
      const id = window.setTimeout(() => {
        setEventPhase('idle');
      }, SCOREBOARD_ENTER_MS);
      timersRef.current.push(id);
      return clearPhaseTimers;
    }

    return clearPhaseTimers;
  }, [eventPhase, stagedItem, clearPhaseTimers]);

  const triggerLocalPreview = useCallback(
    (
      payload: BroadcastEventTriggerPayload,
      replaceCurrent = true,
      options?: { sticky?: boolean; replayEntry?: boolean; durationMsOverride?: number }
    ) => {
      if (replaceCurrent) {
        clearPhaseTimers();
        setQueue([]);
        const sticky = Boolean(options?.sticky);
        const replayEntry = options?.replayEntry !== false;
        const rule = eventAnimationsRef.current[payload.eventKey];
        const durationSec = rule?.durationSeconds ?? 4;
        const durationMs =
          typeof options?.durationMsOverride === 'number'
            ? Math.max(1100, Math.min(15000, Math.round(options.durationMsOverride)))
            : Math.max(1500, Math.min(15000, Math.round(durationSec * 1000)));

        const currentPhase = phaseRef.current;

        setStagedItem((prev) => {
          const keepInstance =
            !replayEntry &&
            prev &&
            prev.payload.eventKey === payload.eventKey &&
            sticky;
          return {
            payload,
            durationMs,
            sticky,
            instanceKey: keepInstance
              ? prev.instanceKey
              : `preview-${payload.eventKey}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          };
        });

        // If the scoreboard is already hidden in event_active, swap cleanly in place;
        // otherwise slide the scoreboard down first before bringing the event up.
        if (currentPhase === 'event_active') {
          setEventPhase('event_active');
        } else {
          setEventPhase('scoreboard_exit');
        }
        return;
      }
      enqueuePayload(payload, { bypassEnabledCheck: true, bypassDedup: true });
    },
    [enqueuePayload, clearPhaseTimers]
  );

  const clearQueue = useCallback(() => {
    clearPhaseTimers();
    setQueue([]);
    setStagedItem(null);
    if (phaseRef.current !== 'idle') {
      setEventPhase('scoreboard_enter');
    }
  }, [clearPhaseTimers]);

  // Only expose activeItem while the event itself should be visible (event_active / event_exit)
  const activeItem =
    eventPhase === 'event_active' || eventPhase === 'event_exit' ? stagedItem : null;
  const isExiting = eventPhase === 'event_exit';

  return {
    activeItem,
    isExiting,
    eventPhase,
    queueLength: queue.length,
    triggerLocalPreview,
    clearQueue,
  };
}

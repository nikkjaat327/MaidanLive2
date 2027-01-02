/**
 * Per-entity serialized latest-action-wins queue for optimistic UI interactions
 * (likes, bookmarks, follows, comment likes, feedback).
 *
 * Guarantees:
 * - Only one network request runs per entity key at any moment.
 * - Rapid taps coalesce so only the latest desired state is sent next.
 * - In-flight tracking prevents stale Socket.IO broadcasts from overwriting active taps.
 * - No artificial delays or timeouts.
 */

interface QueueEntry<T = unknown> {
  running: boolean;
  seq: number;
  pendingDesired: boolean;
  pendingTask: (() => Promise<T>) | null;
  pendingOnSuccess: ((result: T, seq: number) => void) | null;
  pendingOnError: ((err: unknown, seq: number) => void) | null;
  lastCompletedAt: number;
}

const queues = new Map<string, QueueEntry<any>>();
const abortControllers = new Map<string, AbortController>();
let queueGeneration = 0;

function getEntry<T>(key: string): QueueEntry<T> {
  let entry = queues.get(key);
  if (!entry) {
    entry = {
      running: false,
      seq: 0,
      pendingDesired: false,
      pendingTask: null,
      pendingOnSuccess: null,
      pendingOnError: null,
      lastCompletedAt: 0,
    };
    queues.set(key, entry);
  }
  return entry;
}

export function enqueueLatestAction<T>(
  key: string,
  task: () => Promise<T>,
  callbacks: {
    onSuccess?: (result: T, seq: number) => void;
    onError?: (err: unknown, seq: number) => void;
  } = {}
): number {
  const entry = getEntry<T>(key);
  entry.seq += 1;
  const mySeq = entry.seq;
  entry.pendingDesired = true;
  entry.pendingTask = task;
  entry.pendingOnSuccess = callbacks.onSuccess ?? null;
  entry.pendingOnError = callbacks.onError ?? null;

  if (!entry.running) {
    void drainQueue(key, entry, queueGeneration);
  }
  return mySeq;
}

async function drainQueue<T>(key: string, entry: QueueEntry<T>, gen: number): Promise<void> {
  entry.running = true;
  try {
    while (gen === queueGeneration && entry.pendingDesired && entry.pendingTask) {
      const task = entry.pendingTask;
      const onSuccess = entry.pendingOnSuccess;
      const onError = entry.pendingOnError;
      const runSeq = entry.seq;
      entry.pendingDesired = false;
      entry.pendingTask = null;
      entry.pendingOnSuccess = null;
      entry.pendingOnError = null;
      try {
        const result = await task();
        // Only apply authoritative response if no newer tap or account reset occurred
        if (gen === queueGeneration && !entry.pendingDesired && runSeq === entry.seq) {
          onSuccess?.(result, runSeq);
        }
      } catch (err) {
        if (gen === queueGeneration && !entry.pendingDesired && runSeq === entry.seq) {
          onError?.(err, runSeq);
        }
      }
    }
  } finally {
    if (gen === queueGeneration) {
      entry.running = false;
      entry.lastCompletedAt = Date.now();
    }
  }
}

/**
 * Returns true if the entity key currently has a mutation in flight or queued,
 * or finished very recently (prevents out-of-order Socket.IO echoes from flickering UI).
 */
export function isInteractionActive(key: string, graceMs = 1500): boolean {
  const entry = queues.get(key);
  if (!entry) return false;
  if (entry.running || entry.pendingDesired) return true;
  return Date.now() - entry.lastCompletedAt < graceMs;
}

/**
 * Creates a fresh AbortController for a keyed read/search request, aborting the previous one.
 */
export function nextAbortSignal(key: string): AbortSignal {
  const prev = abortControllers.get(key);
  if (prev) prev.abort();
  const next = new AbortController();
  abortControllers.set(key, next);
  return next.signal;
}

export function abortKey(key: string): void {
  const prev = abortControllers.get(key);
  if (prev) {
    prev.abort();
    abortControllers.delete(key);
  }
}

/**
 * Cancels all in-flight keyed AbortControllers and discards queued optimistic
 * mutations (e.g. on logout or account switch so prior account requests cannot bleed).
 */
export function resetInteractionQueues(): void {
  queueGeneration += 1;
  for (const controller of abortControllers.values()) {
    try {
      controller.abort();
    } catch {
      // ignore
    }
  }
  abortControllers.clear();
  queues.clear();
}

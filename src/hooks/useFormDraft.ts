import { useCallback, useEffect, useRef, useState } from 'react';

interface StoredDraftEnvelope<T> {
  savedAt: string;
  data: T;
}

export function useFormDraft<T>({
  storageKey,
  value,
  enabled = true,
  onRestore,
  debounceMs = 600,
}: {
  storageKey: string | null;
  value: T;
  enabled?: boolean;
  onRestore: (draft: T) => void;
  debounceMs?: number;
}) {
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false);
  const [restoredAt, setRestoredAt] = useState<string | null>(null);
  const initializedKeyRef = useRef<string | null>(null);
  const onRestoreRef = useRef(onRestore);
  onRestoreRef.current = onRestore;

  useEffect(() => {
    if (!enabled || !storageKey || typeof window === 'undefined') return;
    if (initializedKeyRef.current === storageKey) return;
    initializedKeyRef.current = storageKey;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as StoredDraftEnvelope<T>;
      if (parsed && typeof parsed === 'object' && parsed.data) {
        onRestoreRef.current(parsed.data);
        setHasRestoredDraft(true);
        setRestoredAt(parsed.savedAt || null);
      }
    } catch {
      // Ignore malformed stored drafts
    }
  }, [enabled, storageKey]);

  useEffect(() => {
    if (!enabled || !storageKey || typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      try {
        const envelope: StoredDraftEnvelope<T> = {
          savedAt: new Date().toISOString(),
          data: value,
        };
        window.localStorage.setItem(storageKey, JSON.stringify(envelope));
      } catch {
        // Ignore storage quota / private mode failures
      }
    }, debounceMs);
    return () => window.clearTimeout(timer);
  }, [enabled, storageKey, value, debounceMs]);

  const clearDraft = useCallback(() => {
    if (!storageKey || typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    setHasRestoredDraft(false);
    setRestoredAt(null);
  }, [storageKey]);

  return {
    hasRestoredDraft,
    restoredAt,
    clearDraft,
    dismissRestoredNotice: () => setHasRestoredDraft(false),
  };
}

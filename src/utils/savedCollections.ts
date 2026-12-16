import { useCallback, useEffect, useState } from 'react';

export type SavedCollectionName = 'All Saved' | 'Match Clips' | 'Drills' | 'Tournaments';

export const SAVED_COLLECTION_CATEGORIES: Exclude<SavedCollectionName, 'All Saved'>[] = [
  'Match Clips',
  'Drills',
  'Tournaments',
];

const EVENT_NAME = 'maidanlive:saved-collections-changed';

function storageKey(userId?: string | null) {
  return `maidanlive_saved_collections_${userId || 'guest'}`;
}

export function readSavedCollections(
  userId?: string | null
): Record<string, Exclude<SavedCollectionName, 'All Saved'>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: Record<string, Exclude<SavedCollectionName, 'All Saved'>> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === 'Match Clips' || v === 'Drills' || v === 'Tournaments') {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function writeSavedCollectionEntry(
  userId: string | null | undefined,
  postId: string,
  collection: Exclude<SavedCollectionName, 'All Saved'> | null
): void {
  if (typeof window === 'undefined') return;
  const current = readSavedCollections(userId);
  if (collection) {
    current[postId] = collection;
  } else {
    delete current[postId];
  }
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { userId: userId || 'guest' } }));
}

export function useSavedCollections(userId?: string | null) {
  const [collections, setCollections] = useState<
    Record<string, Exclude<SavedCollectionName, 'All Saved'>>
  >(() => readSavedCollections(userId));

  useEffect(() => {
    setCollections(readSavedCollections(userId));
    const sync = () => setCollections(readSavedCollections(userId));
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener('storage', sync);
    };
  }, [userId]);

  const assignCollection = useCallback(
    (postId: string, collection: Exclude<SavedCollectionName, 'All Saved'> | null) => {
      writeSavedCollectionEntry(userId, postId, collection);
      setCollections(readSavedCollections(userId));
    },
    [userId]
  );

  return { collections, assignCollection };
}

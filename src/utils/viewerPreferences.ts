import { useCallback, useEffect, useState } from 'react';
import { LiveStreamData } from '../types/index.ts';
import { requestPermission } from '../services/native/permissionService.ts';

const SPOILER_FREE_STORAGE_KEY = 'maidanlive_spoiler_free_mode';
const LOW_DATA_STORAGE_KEY = 'maidanlive_low_data_mode';
const REMINDERS_STORAGE_KEY = 'maidanlive_match_reminders_v1';
const FEED_AUDIO_MUTED_STORAGE_KEY = 'maidanlive_feed_audio_muted';

export const SPOILER_FREE_EVENT = 'maidanlive:spoiler-free-changed';
export const LOW_DATA_EVENT = 'maidanlive:low-data-changed';
export const MATCH_REMINDERS_EVENT = 'maidanlive:match-reminders-changed';
export const FEED_AUDIO_MUTED_EVENT = 'maidanlive:feed-audio-muted-changed';

export interface StoredMatchReminder {
  matchId: string;
  entityType?: 'match' | 'tournament';
  targetRoute?: string;
  title: string;
  sport: string;
  matchDate: string | null;
  createdAt: string;
  notifiedUpcomingAt?: string;
  notifiedLiveAt?: string;
}

export function getSpoilerFreePreference(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SPOILER_FREE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSpoilerFreePreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SPOILER_FREE_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota / private mode restrictions
  }
  window.dispatchEvent(new CustomEvent(SPOILER_FREE_EVENT, { detail: { enabled } }));
}

export function useSpoilerFreeMode() {
  const [spoilerFree, setSpoilerFreeState] = useState<boolean>(() => getSpoilerFreePreference());

  useEffect(() => {
    const sync = () => setSpoilerFreeState(getSpoilerFreePreference());
    window.addEventListener(SPOILER_FREE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SPOILER_FREE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setSpoilerFree = useCallback((next: boolean) => {
    setSpoilerFreePreference(next);
    setSpoilerFreeState(next);
  }, []);

  const toggleSpoilerFree = useCallback(() => {
    setSpoilerFreePreference(!getSpoilerFreePreference());
  }, []);

  return { spoilerFree, setSpoilerFree, toggleSpoilerFree };
}

export function getLowDataModePreference(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(LOW_DATA_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setLowDataModePreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOW_DATA_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota / private mode restrictions
  }
  window.dispatchEvent(new CustomEvent(LOW_DATA_EVENT, { detail: { enabled } }));
}

export function useLowDataMode() {
  const [lowDataMode, setLowDataState] = useState<boolean>(() => getLowDataModePreference());

  useEffect(() => {
    const sync = () => setLowDataState(getLowDataModePreference());
    window.addEventListener(LOW_DATA_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(LOW_DATA_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setLowDataMode = useCallback((next: boolean) => {
    setLowDataModePreference(next);
    setLowDataState(next);
  }, []);

  const toggleLowDataMode = useCallback(() => {
    setLowDataModePreference(!getLowDataModePreference());
  }, []);

  return { lowDataMode, setLowDataMode, toggleLowDataMode };
}

export function getStoredMatchReminders(): StoredMatchReminder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(REMINDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredMatchReminder =>
        Boolean(item && typeof item === 'object' && typeof item.matchId === 'string')
    );
  } catch {
    return [];
  }
}

function writeStoredMatchReminders(items: StoredMatchReminder[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(items.slice(0, 40)));
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(MATCH_REMINDERS_EVENT));
}

export function markReminderNotified(
  matchId: string,
  kind: 'upcoming' | 'live'
): void {
  const current = getStoredMatchReminders();
  const nowIso = new Date().toISOString();
  let changed = false;
  const next = current.map((item) => {
    if (item.matchId !== matchId) return item;
    if (kind === 'upcoming' && !item.notifiedUpcomingAt) {
      changed = true;
      return { ...item, notifiedUpcomingAt: nowIso };
    }
    if (kind === 'live' && !item.notifiedLiveAt) {
      changed = true;
      return { ...item, notifiedLiveAt: nowIso };
    }
    return item;
  });
  if (changed) {
    writeStoredMatchReminders(next);
  }
}

export function useMatchReminders() {
  const [reminders, setReminders] = useState<StoredMatchReminder[]>(() =>
    getStoredMatchReminders()
  );

  useEffect(() => {
    const sync = () => setReminders(getStoredMatchReminders());
    window.addEventListener(MATCH_REMINDERS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(MATCH_REMINDERS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isReminded = useCallback(
    (matchId?: string | null) =>
      Boolean(matchId && reminders.some((item) => item.matchId === matchId)),
    [reminders]
  );

  const toggleReminder = useCallback(
    async (stream: Pick<LiveStreamData, 'id' | 'matchTitle' | 'teamAName' | 'teamBName' | 'gameName' | 'matchDate'>) => {
      const current = getStoredMatchReminders();
      const exists = current.some((item) => item.matchId === stream.id);
      if (exists) {
        writeStoredMatchReminders(current.filter((item) => item.matchId !== stream.id));
        return false;
      }

      try {
        await requestPermission('notifications');
      } catch {
        // Safe fallback to in-app banner
      }

      const title =
        stream.matchTitle ||
        [stream.teamAName, stream.teamBName].filter(Boolean).join(' vs ') ||
        'Upcoming Match';

      const entry: StoredMatchReminder = {
        matchId: stream.id,
        entityType: 'match',
        targetRoute: `/live/${stream.id}`,
        title,
        sport: stream.gameName || 'Match',
        matchDate: stream.matchDate || null,
        createdAt: new Date().toISOString(),
      };
      writeStoredMatchReminders([entry, ...current]);
      return true;
    },
    []
  );

  const toggleTournamentReminder = useCallback(
    async (tournament: {
      id: string;
      name: string;
      sportType?: string;
      startDate?: string | null;
    }) => {
      const key = `tournament:${tournament.id}`;
      const current = getStoredMatchReminders();
      const exists = current.some(
        (item) => item.matchId === key || item.matchId === tournament.id
      );
      if (exists) {
        writeStoredMatchReminders(
          current.filter((item) => item.matchId !== key && item.matchId !== tournament.id)
        );
        return false;
      }

      try {
        await requestPermission('notifications');
      } catch {
        // Safe fallback to in-app banner
      }

      const entry: StoredMatchReminder = {
        matchId: key,
        entityType: 'tournament',
        targetRoute: `/tournaments/${tournament.id}`,
        title: tournament.name || 'Upcoming Tournament',
        sport: tournament.sportType || 'Tournament',
        matchDate: tournament.startDate || null,
        createdAt: new Date().toISOString(),
      };
      writeStoredMatchReminders([entry, ...current]);
      return true;
    },
    []
  );

  const isTournamentReminded = useCallback(
    (tournamentId?: string | null) =>
      Boolean(
        tournamentId &&
          reminders.some(
            (item) =>
              item.matchId === `tournament:${tournamentId}` || item.matchId === tournamentId
          )
      ),
    [reminders]
  );

  const removeReminder = useCallback((matchId: string) => {
    const current = getStoredMatchReminders();
    writeStoredMatchReminders(current.filter((item) => item.matchId !== matchId));
  }, []);

  return {
    reminders,
    isReminded,
    toggleReminder,
    isTournamentReminded,
    toggleTournamentReminder,
    removeReminder,
  };
}

export function getFeedAudioMutedPreference(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const val = window.localStorage.getItem(FEED_AUDIO_MUTED_STORAGE_KEY);
    return val === null ? true : val !== 'false';
  } catch {
    return true;
  }
}

export function setFeedAudioMutedPreference(muted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FEED_AUDIO_MUTED_STORAGE_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(FEED_AUDIO_MUTED_EVENT, { detail: { muted } }));
}

export function useFeedAudioMuted() {
  const [muted, setMutedState] = useState<boolean>(() => getFeedAudioMutedPreference());

  useEffect(() => {
    const sync = () => setMutedState(getFeedAudioMutedPreference());
    window.addEventListener(FEED_AUDIO_MUTED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(FEED_AUDIO_MUTED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setFeedMuted = useCallback((next: boolean) => {
    setFeedAudioMutedPreference(next);
    setMutedState(next);
  }, []);

  const toggleFeedMuted = useCallback(() => {
    setFeedAudioMutedPreference(!getFeedAudioMutedPreference());
  }, []);

  return { feedMuted: muted, setFeedMuted, toggleFeedMuted };
}

const PREFERRED_SPORT_STORAGE_KEY = 'maidanlive_preferred_sport';
export const PREFERRED_SPORT_EVENT = 'maidanlive:preferred-sport-changed';

export function getPreferredSportPreference(): string {
  if (typeof window === 'undefined') return 'ALL';
  try {
    const val = window.localStorage.getItem(PREFERRED_SPORT_STORAGE_KEY);
    return val && val.trim() ? val.trim() : 'ALL';
  } catch {
    return 'ALL';
  }
}

export function setPreferredSportPreference(sport: string): void {
  if (typeof window === 'undefined') return;
  const clean = sport && sport.trim() ? sport.trim() : 'ALL';
  try {
    window.localStorage.setItem(PREFERRED_SPORT_STORAGE_KEY, clean);
  } catch {
    // Ignore storage quota / private mode restrictions
  }
  window.dispatchEvent(new CustomEvent(PREFERRED_SPORT_EVENT, { detail: { sport: clean } }));
}

export function usePreferredSport() {
  const [preferredSport, setPreferredSportState] = useState<string>(() =>
    getPreferredSportPreference()
  );

  useEffect(() => {
    const sync = () => setPreferredSportState(getPreferredSportPreference());
    window.addEventListener(PREFERRED_SPORT_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PREFERRED_SPORT_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setPreferredSport = useCallback((sport: string) => {
    setPreferredSportPreference(sport);
    setPreferredSportState(sport && sport.trim() ? sport.trim() : 'ALL');
  }, []);

  return { preferredSport, setPreferredSport };
}


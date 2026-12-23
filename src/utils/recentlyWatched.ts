export interface RecentMatchEntry {
  id: string;
  title: string;
  teamAName: string;
  teamBName: string;
  sport: string;
  status: string;
  tournamentName?: string;
  progressPercent?: number;
  currentTimeSec?: number;
  durationSec?: number;
  visitedAt: string;
}

export interface RecentTournamentEntry {
  id: string;
  name: string;
  sportType: string;
  location?: string;
  visitedAt: string;
}

export interface RecentTeamEntry {
  id: string;
  name: string;
  sportType: string;
  logoUrl?: string;
  visitedAt: string;
}

const MATCHES_KEY = 'maidanlive_recent_matches_v1';
const MATCHES_CLEARED_KEY = 'maidanlive_recent_matches_cleared_at_v1';
const TOURNAMENTS_KEY = 'maidanlive_recent_tournaments_v1';
const TEAMS_KEY = 'maidanlive_recent_teams_v1';
export const RECENT_MATCHES_CHANGED_EVENT = 'maidanlive:recent-matches-changed';

function notifyMatchesChanged(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(RECENT_MATCHES_CHANGED_EVENT));
}

function readList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList<T extends { id: string }>(key: string, entry: T, maxItems: number): void {
  try {
    const current = readList<T>(key).filter((item) => item.id !== entry.id);
    const next = [entry, ...current].slice(0, maxItems);
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
}

export const recentlyWatchedStore = {
  recordMatch(entry: Omit<RecentMatchEntry, 'visitedAt'>): void {
    if (!entry.id) return;
    const existing = readList<RecentMatchEntry>(MATCHES_KEY).find((item) => item.id === entry.id);
    const nextProgress =
      typeof entry.progressPercent === 'number'
        ? Math.max(0, Math.min(100, Math.round(entry.progressPercent)))
        : typeof existing?.progressPercent === 'number'
        ? existing.progressPercent
        : undefined;
    writeList<RecentMatchEntry>(
      MATCHES_KEY,
      {
        ...existing,
        ...entry,
        ...(typeof nextProgress === 'number' ? { progressPercent: nextProgress } : {}),
        visitedAt: new Date().toISOString(),
      },
      12
    );
    notifyMatchesChanged();
  },
  updateMatchProgress(
    id: string,
    progressPercent: number,
    currentTimeSec?: number,
    durationSec?: number
  ): void {
    if (!id) return;
    try {
      const clamped = Math.max(0, Math.min(100, Math.round(progressPercent)));
      const list = readList<RecentMatchEntry>(MATCHES_KEY);
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) return;
      const updated: RecentMatchEntry = {
        ...list[idx],
        progressPercent: clamped,
        ...(typeof currentTimeSec === 'number' ? { currentTimeSec } : {}),
        ...(typeof durationSec === 'number' ? { durationSec } : {}),
        visitedAt: new Date().toISOString(),
      };
      const next = [updated, ...list.filter((_, i) => i !== idx)].slice(0, 12);
      localStorage.setItem(MATCHES_KEY, JSON.stringify(next));
      notifyMatchesChanged();
    } catch {
      // Ignore quota errors
    }
  },
  getMatches(): RecentMatchEntry[] {
    const clearedAt = this.getLastClearedAt();
    const list = readList<RecentMatchEntry>(MATCHES_KEY);
    if (!clearedAt) return list;
    return list.filter((item) => {
      const ts = new Date(item.visitedAt).getTime();
      return Number.isFinite(ts) && ts > clearedAt;
    });
  },
  clearMatches(): void {
    try {
      localStorage.setItem(MATCHES_KEY, '[]');
      localStorage.setItem(MATCHES_CLEARED_KEY, String(Date.now()));
    } catch {
      // ignore
    }
    notifyMatchesChanged();
  },
  getLastClearedAt(): number {
    try {
      const raw = Number(localStorage.getItem(MATCHES_CLEARED_KEY) || 0);
      return Number.isFinite(raw) ? raw : 0;
    } catch {
      return 0;
    }
  },
  recordTournament(entry: Omit<RecentTournamentEntry, 'visitedAt'>): void {
    if (!entry.id) return;
    writeList<RecentTournamentEntry>(
      TOURNAMENTS_KEY,
      { ...entry, visitedAt: new Date().toISOString() },
      8
    );
  },
  getTournaments(): RecentTournamentEntry[] {
    return readList<RecentTournamentEntry>(TOURNAMENTS_KEY);
  },
  recordTeam(entry: Omit<RecentTeamEntry, 'visitedAt'>): void {
    if (!entry.id) return;
    writeList<RecentTeamEntry>(
      TEAMS_KEY,
      { ...entry, visitedAt: new Date().toISOString() },
      8
    );
  },
  getTeams(): RecentTeamEntry[] {
    return readList<RecentTeamEntry>(TEAMS_KEY);
  },
};

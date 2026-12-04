import type { LiveStreamData, MatchSquadPlayer, PlayerData } from '../types/index.ts';

export const MAX_MATCH_SQUAD_PLAYERS = 30;

export const SPORT_PLAYER_POSITIONS: Record<string, string[]> = {
  Cricket: [
    'Batsman',
    'Opening Batsman',
    'Bowler',
    'All-Rounder',
    'Wicketkeeper',
    'Captain',
    'Substitute',
  ],
  Kabaddi: [
    'Raider',
    'Left Corner',
    'Right Corner',
    'Left Cover',
    'Right Cover',
    'Left In',
    'Right In',
    'All-Rounder',
    'Substitute',
  ],
  Football: [
    'Goalkeeper',
    'Defender',
    'Midfielder',
    'Forward',
    'Striker',
    'Winger',
    'Substitute',
  ],
  Volleyball: [
    'Setter',
    'Outside Hitter',
    'Middle Blocker',
    'Opposite Hitter',
    'Libero',
    'Defensive Specialist',
    'Substitute',
  ],
  Other: [
    'Player',
    'Captain',
    'Forward',
    'Defender',
    'Goalkeeper',
    'Substitute',
  ],
};

export function getPositionsForSport(sport?: string | null): string[] {
  const key = typeof sport === 'string' ? sport.trim() : '';
  return SPORT_PLAYER_POSITIONS[key] || SPORT_PLAYER_POSITIONS.Other;
}

function cleanPlainString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function createMatchSquadPlayerId(prefix = 'sp'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeMatchSquadPlayers(input: unknown): MatchSquadPlayer[] {
  if (!Array.isArray(input)) return [];
  const out: MatchSquadPlayer[] = [];
  const seenNames = new Set<string>();

  for (const item of input) {
    if (out.length >= MAX_MATCH_SQUAD_PLAYERS) break;
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const raw = item as Record<string, unknown>;
    const name = cleanPlainString(raw.name, 100);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);

    const id = cleanPlainString(raw.id, 64) || createMatchSquadPlayerId();
    const position = cleanPlainString(raw.position, 80);
    const jerseyNumber = cleanPlainString(raw.jerseyNumber, 16);

    out.push({
      id,
      name,
      ...(position ? { position } : {}),
      ...(jerseyNumber ? { jerseyNumber } : {}),
    });
  }

  return out;
}

function resolveDbTeamId(teamId: PlayerData['teamId']): string {
  if (!teamId) return '';
  if (typeof teamId === 'object') {
    return String(teamId._id || teamId.id || '');
  }
  return String(teamId);
}

export function dbPlayersToMatchSquad(players: PlayerData[]): MatchSquadPlayer[] {
  const out: MatchSquadPlayer[] = [];
  const seen = new Set<string>();
  for (const p of players) {
    const name = cleanPlainString(p.name, 100);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const position = cleanPlainString(p.position || p.role || '', 80);
    const jerseyNumber =
      p.jerseyNumber !== undefined && p.jerseyNumber !== null
        ? cleanPlainString(String(p.jerseyNumber), 16)
        : '';
    out.push({
      id: String(p.id || p._id || createMatchSquadPlayerId('dbp')),
      name,
      ...(position ? { position } : {}),
      ...(jerseyNumber ? { jerseyNumber } : {}),
    });
  }
  return out;
}

export function mergeMatchTeamPlayers(
  stream: Pick<LiveStreamData, 'teamAId' | 'teamBId' | 'teamAPlayers' | 'teamBPlayers'> | null | undefined,
  dbPlayers: PlayerData[],
  side: 'A' | 'B'
): MatchSquadPlayer[] {
  const drafted = normalizeMatchSquadPlayers(
    side === 'A' ? stream?.teamAPlayers : stream?.teamBPlayers
  );
  const teamId = side === 'A' ? stream?.teamAId : stream?.teamBId;
  const dbTeamPlayers = teamId
    ? dbPlayersToMatchSquad(dbPlayers.filter((p) => resolveDbTeamId(p.teamId) === String(teamId)))
    : [];

  const merged: MatchSquadPlayer[] = [];
  const seen = new Set<string>();
  for (const p of [...drafted, ...dbTeamPlayers]) {
    const key = p.name.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(p);
  }
  return merged;
}

export function mergeAllMatchPlayers(
  stream: Pick<LiveStreamData, 'teamAId' | 'teamBId' | 'teamAPlayers' | 'teamBPlayers'> | null | undefined,
  dbPlayers: PlayerData[]
): MatchSquadPlayer[] {
  const a = mergeMatchTeamPlayers(stream, dbPlayers, 'A');
  const b = mergeMatchTeamPlayers(stream, dbPlayers, 'B');
  const fallback = dbPlayersToMatchSquad(dbPlayers);
  const merged: MatchSquadPlayer[] = [];
  const seen = new Set<string>();
  for (const p of [...a, ...b, ...fallback]) {
    const key = p.name.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(p);
  }
  return merged;
}

export function getCricketSquadPools(
  stream: Pick<LiveStreamData, 'teamAId' | 'teamBId' | 'teamAPlayers' | 'teamBPlayers'> | null | undefined,
  dbPlayers: PlayerData[],
  battingSide: 'A' | 'B'
): {
  battingSquad: MatchSquadPlayer[];
  bowlingSquad: MatchSquadPlayer[];
} {
  const sideA = mergeMatchTeamPlayers(stream, dbPlayers, 'A');
  const sideB = mergeMatchTeamPlayers(stream, dbPlayers, 'B');
  const anyTeamSpecific = sideA.length > 0 || sideB.length > 0;
  const fallbackPool = anyTeamSpecific ? [] : dbPlayersToMatchSquad(dbPlayers);

  const rawBat = battingSide === 'A' ? sideA : sideB;
  const rawBowl = battingSide === 'A' ? sideB : sideA;

  return {
    battingSquad: rawBat.length > 0 ? rawBat : fallbackPool,
    bowlingSquad: rawBowl.length > 0 ? rawBowl : fallbackPool,
  };
}

export function formatSquadPlayerOptionLabel(p: MatchSquadPlayer): string {
  const num = p.jerseyNumber ? `#${p.jerseyNumber} ` : '';
  const pos = p.position ? ` — ${p.position}` : '';
  return `${num}${p.name}${pos}`;
}

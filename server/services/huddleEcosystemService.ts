import mongoose from 'mongoose';
import { LiveStream } from '../models/LiveStream.ts';
import { LiveScore } from '../models/LiveScore.ts';
import { Team } from '../models/Team.ts';
import { TeamMembership } from '../models/TeamSocial.ts';
import { Academy, AcademyMembership } from '../models/Academy.ts';
import { Tournament } from '../models/Tournament.ts';
import { Player } from '../models/Player.ts';
import { PlayerProfile, PlayerSportProfile } from '../models/PlayerProfile.ts';
import { PlayerMatchStat } from '../models/PlayerMatchStat.ts';
import { SportsChallenge, MatchMemory } from '../models/HuddleEcosystem.ts';
import type {
  IHuddleEntityMention,
  IHuddleInteractiveSticker,
  HuddleEntityMentionType,
} from '../models/Huddle.ts';
import { sanitizeImageUrl, sanitizeText } from '../utils/sanitize.ts';
import { notifyUser } from '../utils/notifications.ts';
import { formatCricketOvers } from '../../src/utils/cricketScoring.ts';

export const ALLOWED_ENTITY_STYLE_VARIANTS = [
  'glass-dark',
  'orange-accent',
  'white-pill',
  'outline-neon',
] as const;

export const ALLOWED_INTERACTIVE_STICKER_TYPES = new Set([
  'live_score',
  'player_stats',
  'poll',
  'match_prediction',
  'questions',
  'watch_live',
  'join_tournament',
  'team_academy_tag',
  'player_id_card',
  'match_result',
  'match_countdown',
  'tournament_countdown',
  'find_teammates',
  'academy_spotlight',
  'challenge_card',
  'sports_moment',
  'match_memory_card',
]);

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Number(n.toFixed(3))));
}

export interface LiveScoreSnapshot {
  matchId: string;
  streamId: string;
  tournamentId: string | null;
  tournamentName: string;
  matchTitle: string;
  sportType: string;
  status: 'UPCOMING' | 'LIVE' | 'ENDED';
  isLive: boolean;
  venue: string;
  teamAName: string;
  teamALogo: string;
  teamAScoreLabel: string;
  teamASubLabel: string;
  teamBName: string;
  teamBLogo: string;
  teamBScoreLabel: string;
  teamBSubLabel: string;
  statusFooter: string;
  updatedAt: string;
}

export async function buildAuthoritativeLiveScoreSnapshot(
  matchId: string
): Promise<LiveScoreSnapshot | null> {
  if (!mongoose.Types.ObjectId.isValid(matchId)) return null;
  const stream: any = await LiveStream.findById(matchId).lean();
  if (!stream) return null;

  const score: any = await LiveScore.findOne({ liveStreamId: stream._id }).lean();
  const sport = String(score?.sportType || stream.gameName || 'Cricket');
  const details: any = score?.sportSpecificDetails || {};

  let teamAScoreLabel = String(Number(score?.teamAScore ?? 0));
  let teamBScoreLabel = String(Number(score?.teamBScore ?? 0));
  let teamASubLabel = '';
  let teamBSubLabel = '';

  if (sport === 'Cricket') {
    const c = details.cricket || details;
    const inn1 = Array.isArray(c?.innings) ? c.innings[0] : null;
    const inn2 = Array.isArray(c?.innings) ? c.innings[1] : null;
    if (inn1) {
      const runs1 = Number(inn1.runs ?? inn1.score ?? 0);
      const wkts1 = Number(inn1.wickets ?? 0);
      const balls1 = Number(inn1.balls ?? inn1.totalBalls ?? 0);
      const ov1 = inn1.oversFormatted || (balls1 > 0 ? formatCricketOvers(balls1) : String(inn1.overs ?? '0.0'));
      const side1 = inn1.battingSide === 'B' ? 'B' : 'A';
      if (side1 === 'A') {
        teamAScoreLabel = `${runs1}/${wkts1}`;
        teamASubLabel = `(${ov1})`;
      } else {
        teamBScoreLabel = `${runs1}/${wkts1}`;
        teamBSubLabel = `(${ov1})`;
      }
    } else if (typeof c?.teamAWickets === 'number' || typeof c?.teamAOvers !== 'undefined') {
      teamAScoreLabel = `${Number(score?.teamAScore ?? c?.teamARuns ?? 0)}/${Number(c?.teamAWickets ?? 0)}`;
      const ovA = c?.teamABalls ? formatCricketOvers(Number(c.teamABalls)) : String(c?.teamAOvers ?? '0.0');
      teamASubLabel = `(${ovA})`;
    } else {
      const wA = Number(details.wicketsA ?? details.teamAWickets ?? 0);
      const bA = Number(details.ballsA ?? details.teamABalls ?? 0);
      const oA = details.oversA || (bA > 0 ? formatCricketOvers(bA) : '');
      if (oA || wA > 0) {
        teamAScoreLabel = `${Number(score?.teamAScore ?? 0)}/${wA}`;
        if (oA) teamASubLabel = `(${oA})`;
      }
    }

    if (inn2) {
      const runs2 = Number(inn2.runs ?? inn2.score ?? 0);
      const wkts2 = Number(inn2.wickets ?? 0);
      const balls2 = Number(inn2.balls ?? inn2.totalBalls ?? 0);
      const ov2 = inn2.oversFormatted || (balls2 > 0 ? formatCricketOvers(balls2) : String(inn2.overs ?? '0.0'));
      const side2 = inn2.battingSide === 'A' ? 'A' : 'B';
      if (side2 === 'A') {
        teamAScoreLabel = `${runs2}/${wkts2}`;
        teamASubLabel = `(${ov2})`;
      } else {
        teamBScoreLabel = `${runs2}/${wkts2}`;
        teamBSubLabel = `(${ov2})`;
      }
    } else if (typeof c?.teamBWickets === 'number' || typeof c?.teamBOvers !== 'undefined') {
      teamBScoreLabel = `${Number(score?.teamBScore ?? c?.teamBRuns ?? 0)}/${Number(c?.teamBWickets ?? 0)}`;
      const ovB = c?.teamBBalls ? formatCricketOvers(Number(c.teamBBalls)) : String(c?.teamBOvers ?? '0.0');
      teamBSubLabel = `(${ovB})`;
    } else {
      const wB = Number(details.wicketsB ?? details.teamBWickets ?? 0);
      const bB = Number(details.ballsB ?? details.teamBBalls ?? 0);
      const oB = details.oversB || (bB > 0 ? formatCricketOvers(bB) : '');
      if (oB || wB > 0) {
        teamBScoreLabel = `${Number(score?.teamBScore ?? 0)}/${wB}`;
        if (oB) teamBSubLabel = `(${oB})`;
      }
    }
  } else if (sport === 'Football') {
    const mins = details.minute ?? details.clock ?? details.matchMinute;
    if (mins !== undefined && mins !== null && String(mins).trim() !== '') {
      teamASubLabel = `${String(mins)}'`;
    }
  } else if (sport === 'Volleyball') {
    const setsA = details.setsA ?? details.teamASets;
    const setsB = details.setsB ?? details.teamBSets;
    if (setsA !== undefined) teamASubLabel = `Sets: ${setsA}`;
    if (setsB !== undefined) teamBSubLabel = `Sets: ${setsB}`;
  } else if (sport === 'Kabaddi') {
    const half = details.half ?? details.period;
    if (half) teamASubLabel = `Half ${half}`;
  }

  let statusFooter = String(score?.matchStatus || '').trim();
  if (score?.resultStatus === 'DECLARED' && score?.winnerTeamName) {
    statusFooter = score.winningMargin
      ? `${score.winnerTeamName} won by ${score.winningMargin}`
      : `${score.winnerTeamName} won`;
  } else if (score?.resultDescription) {
    statusFooter = String(score.resultDescription).trim();
  } else if (!statusFooter) {
    statusFooter =
      stream.status === 'LIVE'
        ? 'Live match in progress'
        : stream.status === 'ENDED'
          ? 'Match ended'
          : 'Upcoming match';
  }

  return {
    matchId: String(stream._id),
    streamId: String(stream._id),
    tournamentId: stream.tournamentId ? String(stream.tournamentId) : null,
    tournamentName: String(stream.tournamentName || stream.matchTitle || 'MaidanLive Match').trim(),
    matchTitle: String(
      stream.matchTitle || `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`
    ).trim(),
    sportType: sport,
    status: stream.status,
    isLive: stream.status === 'LIVE',
    venue: String(stream.location || '').trim(),
    teamAName: String(stream.teamAName || 'Team A').trim(),
    teamALogo: stream.teamALogo ? sanitizeImageUrl(stream.teamALogo) : '',
    teamAScoreLabel,
    teamASubLabel,
    teamBName: String(stream.teamBName || 'Team B').trim(),
    teamBLogo: stream.teamBLogo ? sanitizeImageUrl(stream.teamBLogo) : '',
    teamBScoreLabel,
    teamBSubLabel,
    statusFooter: sanitizeText(statusFooter, 160),
    updatedAt: score?.lastUpdatedAt
      ? new Date(score.lastUpdatedAt).toISOString()
      : new Date(stream.updatedAt || Date.now()).toISOString(),
  };
}

export async function resolveVerifiedEntityMentions(
  rawEntityMentions: unknown
): Promise<IHuddleEntityMention[]> {
  if (!Array.isArray(rawEntityMentions) || rawEntityMentions.length === 0) return [];

  const grouped: Record<HuddleEntityMentionType, any[]> = {
    team: [],
    academy: [],
    tournament: [],
  };

  for (const item of rawEntityMentions.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue;
    const entityType = String((item as any).entityType || '').toLowerCase() as HuddleEntityMentionType;
    if (!['team', 'academy', 'tournament'].includes(entityType)) continue;
    const entityId = String((item as any).entityId || (item as any).id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(entityId)) continue;
    grouped[entityType].push({ ...item, entityId });
  }

  const results: IHuddleEntityMention[] = [];
  const seenKey = new Set<string>();

  if (grouped.team.length > 0) {
    const ids = Array.from(new Set(grouped.team.map((g) => g.entityId)));
    const teams: any[] = await Team.find({ _id: { $in: ids }, status: { $ne: 'DELETED' } })
      .select('name logoUrl sportType city')
      .lean();
    const map = new Map(teams.map((t) => [String(t._id), t]));
    for (const reqItem of grouped.team) {
      const t = map.get(reqItem.entityId);
      const key = `team:${reqItem.entityId}`;
      if (!t || seenKey.has(key)) continue;
      seenKey.add(key);
      const styleVariant = ALLOWED_ENTITY_STYLE_VARIANTS.includes(reqItem.styleVariant)
        ? reqItem.styleVariant
        : 'glass-dark';
      results.push({
        entityType: 'team',
        entityId: t._id,
        name: sanitizeText(t.name, 140),
        logoUrl: t.logoUrl ? sanitizeImageUrl(t.logoUrl) : '',
        subtitle: `Team${t.sportType ? ` · ${t.sportType}` : ''}`,
        sportType: sanitizeText(t.sportType || '', 60),
        isVerified: false,
        isVisible: reqItem.isVisible !== false,
        x: clampNum(reqItem.x, 5, 95, 50),
        y: clampNum(reqItem.y, 8, 92, 58),
        scale: clampNum(reqItem.scale, 0.5, 2.5, 1),
        rotation: clampNum(reqItem.rotation, -180, 180, 0),
        styleVariant,
      });
    }
  }

  if (grouped.academy.length > 0) {
    const ids = Array.from(new Set(grouped.academy.map((g) => g.entityId)));
    const academies: any[] = await Academy.find({
      _id: { $in: ids },
      approvalStatus: 'APPROVED',
    })
      .select('name logoUrl city state')
      .lean();
    const map = new Map(academies.map((a) => [String(a._id), a]));
    for (const reqItem of grouped.academy) {
      const a = map.get(reqItem.entityId);
      const key = `academy:${reqItem.entityId}`;
      if (!a || seenKey.has(key)) continue;
      seenKey.add(key);
      const styleVariant = ALLOWED_ENTITY_STYLE_VARIANTS.includes(reqItem.styleVariant)
        ? reqItem.styleVariant
        : 'glass-dark';
      results.push({
        entityType: 'academy',
        entityId: a._id,
        name: sanitizeText(a.name, 140),
        logoUrl: a.logoUrl ? sanitizeImageUrl(a.logoUrl) : '',
        subtitle: `Academy${a.city ? ` · ${a.city}` : ' · Sports'}`,
        sportType: 'Multi-Sport',
        isVerified: true,
        isVisible: reqItem.isVisible !== false,
        x: clampNum(reqItem.x, 5, 95, 50),
        y: clampNum(reqItem.y, 8, 92, 66),
        scale: clampNum(reqItem.scale, 0.5, 2.5, 1),
        rotation: clampNum(reqItem.rotation, -180, 180, 0),
        styleVariant,
      });
    }
  }

  if (grouped.tournament.length > 0) {
    const ids = Array.from(new Set(grouped.tournament.map((g) => g.entityId)));
    const tournaments: any[] = await Tournament.find({
      _id: { $in: ids },
      isPublished: true,
      approvalStatus: 'APPROVED',
    })
      .select('name logoUrl sportType location')
      .lean();
    const map = new Map(tournaments.map((t) => [String(t._id), t]));
    for (const reqItem of grouped.tournament) {
      const t = map.get(reqItem.entityId);
      const key = `tournament:${reqItem.entityId}`;
      if (!t || seenKey.has(key)) continue;
      seenKey.add(key);
      const styleVariant = ALLOWED_ENTITY_STYLE_VARIANTS.includes(reqItem.styleVariant)
        ? reqItem.styleVariant
        : 'glass-dark';
      results.push({
        entityType: 'tournament',
        entityId: t._id,
        name: sanitizeText(t.name, 140),
        logoUrl: t.logoUrl ? sanitizeImageUrl(t.logoUrl) : '',
        subtitle: `Tournament${t.sportType ? ` · ${t.sportType}` : ''}`,
        sportType: sanitizeText(t.sportType || '', 60),
        isVerified: true,
        isVisible: reqItem.isVisible !== false,
        x: clampNum(reqItem.x, 5, 95, 50),
        y: clampNum(reqItem.y, 8, 92, 74),
        scale: clampNum(reqItem.scale, 0.5, 2.5, 1),
        rotation: clampNum(reqItem.rotation, -180, 180, 0),
        styleVariant,
      });
    }
  }

  return results.slice(0, 12);
}

export async function notifyEntityMentionAdmins(params: {
  huddle: any;
  author: any;
  entityMentions: IHuddleEntityMention[];
}): Promise<void> {
  const { huddle, author, entityMentions } = params;
  if (!entityMentions.length) return;
  const authorId = String(author._id);
  const authorLabel = author.username ? `@${author.username}` : author.name || 'An athlete';
  const huddleId = String(huddle._id);

  for (const m of entityMentions) {
    const eid = String(m.entityId);
    const recipients = new Set<string>();
    let link = '/updates';
    let entityLabel = m.name;

    try {
      if (m.entityType === 'team') {
        link = `/teams/${eid}`;
        const [team, adminMembers] = await Promise.all([
          Team.findById(eid).select('createdBy name').lean(),
          TeamMembership.find({
            teamId: eid,
            status: 'APPROVED',
            roleInTeam: { $in: ['CAPTAIN', 'VICE_CAPTAIN', 'MANAGER', 'COACH'] },
          })
            .select('userId')
            .lean(),
        ]);
        if (team?.createdBy) recipients.add(String(team.createdBy));
        for (const mem of adminMembers as any[]) {
          if (mem.userId) recipients.add(String(mem.userId));
        }
        if (team?.name) entityLabel = team.name;
      } else if (m.entityType === 'academy') {
        link = `/academies/${eid}`;
        const [academy, staffMembers] = await Promise.all([
          Academy.findById(eid).select('ownerUserId name').lean(),
          AcademyMembership.find({
            academyId: eid,
            status: 'ACTIVE',
            roleInAcademy: { $in: ['OWNER', 'MANAGER', 'COACH'] },
          })
            .select('userId')
            .lean(),
        ]);
        if (academy?.ownerUserId) recipients.add(String(academy.ownerUserId));
        for (const mem of staffMembers as any[]) {
          if (mem.userId) recipients.add(String(mem.userId));
        }
        if (academy?.name) entityLabel = academy.name;
      } else if (m.entityType === 'tournament') {
        link = `/tournaments/${eid}`;
        const tr: any = await Tournament.findById(eid)
          .select('createdBy applicantUserId name')
          .lean();
        if (tr?.createdBy) recipients.add(String(tr.createdBy));
        if (tr?.applicantUserId) recipients.add(String(tr.applicantUserId));
        if (tr?.name) entityLabel = tr.name;
      }

      recipients.delete(authorId);
      for (const uid of recipients) {
        if (!mongoose.Types.ObjectId.isValid(uid)) continue;
        await notifyUser({
          userId: uid,
          type: 'USER_MENTION',
          title: `${entityLabel} mentioned in a Huddle`,
          message: `${authorLabel} mentioned ${entityLabel} in a 24h Huddle.`,
          entityType: 'huddle',
          entityId: huddleId,
          link,
          dedupeKey: `huddle-entity-mention:${huddleId}:${m.entityType}:${eid}:${uid}`,
          respectPreference: true,
        });
      }
    } catch (err) {
      console.warn('[HuddleEcosystem] Entity mention notify failed:', err);
    }
  }
}

export interface VerifiedStatItem {
  key: string;
  label: string;
  value: string | number;
}

export interface VerifiedPlayerStatsResult {
  hasVerifiedProfile: boolean;
  playerProfileId: string | null;
  uniquePlayerId: string | null;
  fullName: string;
  avatarUrl: string;
  city: string;
  verified: boolean;
  availableSports: string[];
  selectedSport: string;
  matchesCount: number;
  seasonLabel: string;
  stats: VerifiedStatItem[];
  verifiedAt: string;
}

async function resolveLinkedPlayerIdsForProfile(profile: any): Promise<mongoose.Types.ObjectId[]> {
  const ids = new Set<string>();
  const userId = String(profile.userId);
  const byCreator = await Player.find({
    $or: [
      { createdBy: userId },
      { name: new RegExp(`^${escapeRegExp(String(profile.fullName || '').trim())}$`, 'i') },
    ],
  })
    .select('_id createdBy isVerified')
    .limit(20)
    .lean();

  for (const p of byCreator as any[]) {
    if (String(p.createdBy) === userId || p.isVerified) {
      ids.add(String(p._id));
    }
  }
  // Also include PlayerProfile _id itself in case stats were linked directly
  ids.add(String(profile._id));
  return Array.from(ids)
    .filter((id) => mongoose.Types.ObjectId.isValid(id))
    .map((id) => new mongoose.Types.ObjectId(id));
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function computeVerifiedPlayerStats(
  userId: string,
  requestedSport?: string
): Promise<VerifiedPlayerStatsResult | null> {
  if (!mongoose.Types.ObjectId.isValid(userId)) return null;
  const profile: any = await PlayerProfile.findOne({ userId }).lean();
  if (!profile) {
    return null;
  }

  const isVerified = profile.approvalStatus === 'APPROVED';
  const sportProfiles: any[] = await PlayerSportProfile.find({ playerProfileId: profile._id }).lean();
  const playerIds = await resolveLinkedPlayerIdsForProfile(profile);
  const allStatRows: any[] = playerIds.length
    ? await PlayerMatchStat.find({ playerId: { $in: playerIds } }).sort({ createdAt: -1 }).lean()
    : [];

  const sportsSet = new Set<string>();
  for (const sp of sportProfiles) {
    if (sp.sportName) sportsSet.add(String(sp.sportName));
  }
  for (const r of allStatRows) {
    if (r.sportType) sportsSet.add(String(r.sportType));
  }
  const availableSports = Array.from(sportsSet);
  const selectedSport =
    requestedSport && (availableSports.includes(requestedSport) || !availableSports.length)
      ? requestedSport
      : availableSports[0] || 'Cricket';

  const rows = allStatRows.filter(
    (r) => String(r.sportType || '').toLowerCase() === selectedSport.toLowerCase()
  );

  let minDate: Date | null = null;
  let maxDate: Date | null = null;
  const agg = {
    matches: 0,
    runs: 0,
    ballsFaced: 0,
    fours: 0,
    sixes: 0,
    wickets: 0,
    oversBowledBalls: 0,
    runsConceded: 0,
    catches: 0,
    raidPoints: 0,
    tacklePoints: 0,
    bonusPoints: 0,
    superRaids: 0,
    superTackles: 0,
    attackPoints: 0,
    blockPoints: 0,
    serveAces: 0,
    goals: 0,
    assists: 0,
    saves: 0,
    mvp: 0,
  };

  for (const r of rows) {
    agg.matches += Math.max(1, Number(r.appearances || 1));
    agg.runs += Number(r.runs || 0);
    agg.ballsFaced += Number(r.ballsFaced || 0);
    agg.fours += Number(r.fours || 0);
    agg.sixes += Number(r.sixes || 0);
    agg.wickets += Number(r.wickets || 0);
    agg.oversBowledBalls += Number(r.oversBowledBalls || 0);
    agg.runsConceded += Number(r.runsConceded || 0);
    agg.catches += Number(r.catches || 0);
    agg.raidPoints += Number(r.raidPoints || 0);
    agg.tacklePoints += Number(r.tacklePoints || 0);
    agg.bonusPoints += Number(r.bonusPoints || 0);
    agg.superRaids += Number(r.superRaids || 0);
    agg.superTackles += Number(r.superTackles || 0);
    agg.attackPoints += Number(r.attackPoints || 0);
    agg.blockPoints += Number(r.blockPoints || 0);
    agg.serveAces += Number(r.serveAces || 0);
    agg.goals += Number(r.goals || 0);
    agg.assists += Number(r.assists || 0);
    agg.saves += Number(r.saves || 0);
    if (r.isMvp) agg.mvp += 1;
    const d = r.createdAt ? new Date(r.createdAt) : null;
    if (d && !Number.isNaN(d.getTime())) {
      if (!minDate || d < minDate) minDate = d;
      if (!maxDate || d > maxDate) maxDate = d;
    }
  }

  let stats: VerifiedStatItem[] = [];
  const sportLower = selectedSport.toLowerCase();
  if (sportLower === 'cricket') {
    const sr = agg.ballsFaced > 0 ? ((agg.runs / agg.ballsFaced) * 100).toFixed(1) : '0.0';
    const econ =
      agg.oversBowledBalls > 0
        ? (agg.runsConceded / (agg.oversBowledBalls / 6)).toFixed(2)
        : '0.00';
    stats = [
      { key: 'matches', label: 'Matches', value: agg.matches },
      { key: 'runs', label: 'Runs', value: agg.runs },
      { key: 'wickets', label: 'Wickets', value: agg.wickets },
      { key: 'strikeRate', label: 'Strike Rate', value: sr },
      { key: 'economy', label: 'Economy', value: econ },
      { key: 'sixes', label: 'Sixes', value: agg.sixes },
      { key: 'fours', label: 'Fours', value: agg.fours },
      { key: 'catches', label: 'Catches', value: agg.catches },
      { key: 'mvp', label: 'MVP Awards', value: agg.mvp },
    ];
  } else if (sportLower === 'football') {
    stats = [
      { key: 'matches', label: 'Matches', value: agg.matches },
      { key: 'goals', label: 'Goals', value: agg.goals },
      { key: 'assists', label: 'Assists', value: agg.assists },
      { key: 'saves', label: 'Saves', value: agg.saves },
      { key: 'mvp', label: 'MVP Awards', value: agg.mvp },
    ];
  } else if (sportLower === 'kabaddi') {
    stats = [
      { key: 'matches', label: 'Matches', value: agg.matches },
      { key: 'raidPoints', label: 'Raid Pts', value: agg.raidPoints },
      { key: 'tacklePoints', label: 'Tackle Pts', value: agg.tacklePoints },
      { key: 'superRaids', label: 'Super Raids', value: agg.superRaids },
      { key: 'superTackles', label: 'Super Tackles', value: agg.superTackles },
      { key: 'bonusPoints', label: 'Bonus Pts', value: agg.bonusPoints },
      { key: 'mvp', label: 'MVP Awards', value: agg.mvp },
    ];
  } else if (sportLower === 'volleyball') {
    stats = [
      { key: 'matches', label: 'Matches', value: agg.matches },
      { key: 'attackPoints', label: 'Attack Pts', value: agg.attackPoints },
      { key: 'blockPoints', label: 'Block Pts', value: agg.blockPoints },
      { key: 'serveAces', label: 'Serve Aces', value: agg.serveAces },
      { key: 'mvp', label: 'MVP Awards', value: agg.mvp },
    ];
  } else {
    stats = [
      { key: 'matches', label: 'Matches', value: agg.matches },
      { key: 'mvp', label: 'MVP Awards', value: agg.mvp },
    ];
  }

  const seasonLabel =
    minDate && maxDate
      ? minDate.getFullYear() === maxDate.getFullYear()
        ? `Season ${maxDate.getFullYear()}`
        : `${minDate.getFullYear()}–${maxDate.getFullYear()}`
      : `Season ${new Date().getFullYear()}`;

  return {
    hasVerifiedProfile: isVerified,
    playerProfileId: String(profile._id),
    uniquePlayerId: profile.uniquePlayerId || null,
    fullName: String(profile.fullName || 'Verified Athlete'),
    avatarUrl: profile.profilePhotoUrl ? sanitizeImageUrl(profile.profilePhotoUrl) : '',
    city: String(profile.city || ''),
    verified: isVerified,
    availableSports,
    selectedSport,
    matchesCount: agg.matches,
    seasonLabel,
    stats,
    verifiedAt: profile.approvedAt
      ? new Date(profile.approvedAt).toISOString()
      : new Date().toISOString(),
  };
}

export async function detectVerifiedAchievements(userId: string) {
  if (!mongoose.Types.ObjectId.isValid(userId)) return [];
  const profile: any = await PlayerProfile.findOne({ userId }).lean();
  if (!profile || profile.approvalStatus !== 'APPROVED') return [];

  const playerIds = await resolveLinkedPlayerIdsForProfile(profile);
  if (!playerIds.length) return [];

  const statRows: any[] = await PlayerMatchStat.find({ playerId: { $in: playerIds } })
    .sort({ createdAt: -1 })
    .limit(40)
    .lean();

  if (!statRows.length) return [];
  const streamIds = Array.from(new Set(statRows.map((r) => String(r.liveStreamId)).filter(Boolean)));
  const streams: any[] = streamIds.length
    ? await LiveStream.find({ _id: { $in: streamIds } })
        .select('matchTitle tournamentName teamAName teamBName gameName endedAt createdAt')
        .lean()
    : [];
  const streamMap = new Map(streams.map((s) => [String(s._id), s]));

  const suggestions: Array<{
    milestoneKey: string;
    sourceMatchId: string;
    title: string;
    subtitle: string;
    sportType: string;
    matchTitle: string;
    date: string;
    verified: boolean;
    playerName: string;
    avatarUrl: string;
    stats: VerifiedStatItem[];
  }> = [];

  for (const r of statRows) {
    const mid = String(r.liveStreamId);
    const stream = streamMap.get(mid);
    const matchTitle =
      stream?.matchTitle || `${stream?.teamAName || 'Team A'} vs ${stream?.teamBName || 'Team B'}`;
    const sport = String(r.sportType || stream?.gameName || 'Cricket');
    const dateIso = new Date(stream?.endedAt || r.createdAt || Date.now()).toISOString();

    if (sport === 'Cricket' && Number(r.runs || 0) >= 100) {
      suggestions.push({
        milestoneKey: `century:${mid}`,
        sourceMatchId: mid,
        title: `CENTURY! ${r.runs} Runs`,
        subtitle: `Off ${r.ballsFaced || 0} balls · ${r.fours || 0}×4, ${r.sixes || 0}×6`,
        sportType: sport,
        matchTitle,
        date: dateIso,
        verified: true,
        playerName: profile.fullName,
        avatarUrl: profile.profilePhotoUrl || '',
        stats: [
          { key: 'runs', label: 'Runs', value: r.runs },
          { key: 'balls', label: 'Balls', value: r.ballsFaced || 0 },
          { key: 'fours', label: 'Fours', value: r.fours || 0 },
          { key: 'sixes', label: 'Sixes', value: r.sixes || 0 },
        ],
      });
    } else if (sport === 'Cricket' && Number(r.runs || 0) >= 50) {
      suggestions.push({
        milestoneKey: `fifty:${mid}`,
        sourceMatchId: mid,
        title: `HALF CENTURY! ${r.runs} Runs`,
        subtitle: `Off ${r.ballsFaced || 0} balls · ${r.fours || 0}×4, ${r.sixes || 0}×6`,
        sportType: sport,
        matchTitle,
        date: dateIso,
        verified: true,
        playerName: profile.fullName,
        avatarUrl: profile.profilePhotoUrl || '',
        stats: [
          { key: 'runs', label: 'Runs', value: r.runs },
          { key: 'balls', label: 'Balls', value: r.ballsFaced || 0 },
          { key: 'sixes', label: 'Sixes', value: r.sixes || 0 },
        ],
      });
    }

    if (sport === 'Cricket' && Number(r.wickets || 0) >= 3) {
      suggestions.push({
        milestoneKey: `wickets:${mid}`,
        sourceMatchId: mid,
        title: `${r.wickets >= 5 ? '5-WICKET HAUL!' : `${r.wickets} WICKETS!`}`,
        subtitle: `Conceded ${r.runsConceded || 0} runs`,
        sportType: sport,
        matchTitle,
        date: dateIso,
        verified: true,
        playerName: profile.fullName,
        avatarUrl: profile.profilePhotoUrl || '',
        stats: [
          { key: 'wickets', label: 'Wickets', value: r.wickets },
          { key: 'runsConceded', label: 'Runs', value: r.runsConceded || 0 },
          { key: 'catches', label: 'Catches', value: r.catches || 0 },
        ],
      });
    }

    if (sport === 'Football' && (Number(r.goals || 0) >= 2 || Number(r.assists || 0) >= 2)) {
      suggestions.push({
        milestoneKey: `fb-impact:${mid}`,
        sourceMatchId: mid,
        title: Number(r.goals || 0) >= 3 ? `HAT-TRICK! ${r.goals} Goals` : `MATCH IMPACT! ${r.goals || 0}G ${r.assists || 0}A`,
        subtitle: matchTitle,
        sportType: sport,
        matchTitle,
        date: dateIso,
        verified: true,
        playerName: profile.fullName,
        avatarUrl: profile.profilePhotoUrl || '',
        stats: [
          { key: 'goals', label: 'Goals', value: r.goals || 0 },
          { key: 'assists', label: 'Assists', value: r.assists || 0 },
        ],
      });
    }

    if (sport === 'Kabaddi' && (Number(r.raidPoints || 0) >= 10 || Number(r.tacklePoints || 0) >= 5)) {
      suggestions.push({
        milestoneKey: `kb-star:${mid}`,
        sourceMatchId: mid,
        title: Number(r.raidPoints || 0) >= 10 ? `SUPER 10! ${r.raidPoints} Raid Pts` : `HIGH 5! ${r.tacklePoints} Tackle Pts`,
        subtitle: matchTitle,
        sportType: sport,
        matchTitle,
        date: dateIso,
        verified: true,
        playerName: profile.fullName,
        avatarUrl: profile.profilePhotoUrl || '',
        stats: [
          { key: 'raidPoints', label: 'Raid Pts', value: r.raidPoints || 0 },
          { key: 'tacklePoints', label: 'Tackle Pts', value: r.tacklePoints || 0 },
        ],
      });
    }

    if (r.isMvp) {
      suggestions.push({
        milestoneKey: `mvp:${mid}`,
        sourceMatchId: mid,
        title: 'PLAYER OF THE MATCH',
        subtitle: matchTitle,
        sportType: sport,
        matchTitle,
        date: dateIso,
        verified: true,
        playerName: profile.fullName,
        avatarUrl: profile.profilePhotoUrl || '',
        stats: [
          { key: 'mvp', label: 'Award', value: 'MVP' },
          ...(sport === 'Cricket' ? [{ key: 'runs', label: 'Runs', value: r.runs || 0 }] : []),
          ...(sport === 'Football' ? [{ key: 'goals', label: 'Goals', value: r.goals || 0 }] : []),
        ],
      });
    }
  }

  return suggestions.slice(0, 15);
}

export async function resolveAndSanitizeInteractiveStickers(
  rawStickers: unknown,
  authorUserId: string
): Promise<IHuddleInteractiveSticker[]> {
  if (!Array.isArray(rawStickers) || rawStickers.length === 0) return [];
  const out: IHuddleInteractiveSticker[] = [];

  for (const raw of rawStickers.slice(0, 15)) {
    if (!raw || typeof raw !== 'object') continue;
    const type = String((raw as any).type || '').trim();
    if (!ALLOWED_INTERACTIVE_STICKER_TYPES.has(type)) continue;

    const id = sanitizeText(
      String((raw as any).id || `stk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
      80
    );
    const base: IHuddleInteractiveSticker = {
      id,
      type,
      x: clampNum((raw as any).x, 5, 95, 50),
      y: clampNum((raw as any).y, 8, 92, 50),
      scale: clampNum((raw as any).scale, 0.45, 2.5, 1),
      rotation: clampNum((raw as any).rotation, -180, 180, 0),
      styleVariant: sanitizeText((raw as any).styleVariant || 'glass-dark', 40),
      accent: sanitizeText((raw as any).accent || '', 30),
    };

    if (type === 'live_score') {
      const matchId = String((raw as any).matchId || (raw as any).streamId || '').trim();
      const snapshot = await buildAuthoritativeLiveScoreSnapshot(matchId);
      if (!snapshot) continue; // Reject invalid/nonexistent matchId
      base.matchId = snapshot.matchId;
      base.streamId = snapshot.streamId;
      base.tournamentId = snapshot.tournamentId || undefined;
      base.displayMode = (raw as any).displayMode === 'compact' ? 'compact' : 'expanded';
      base.scoreSnapshot = snapshot as unknown as Record<string, unknown>;
      out.push(base);
      continue;
    }

    if (type === 'player_stats') {
      const sport = sanitizeText((raw as any).sport || '', 40);
      const verifiedData = await computeVerifiedPlayerStats(authorUserId, sport || undefined);
      if (!verifiedData || !verifiedData.hasVerifiedProfile) continue; // Block fake/unverified player stats
      const requestedKeys: string[] = Array.isArray((raw as any).selectedStatKeys)
        ? (raw as any).selectedStatKeys.map((k: any) => String(k)).slice(0, 6)
        : [];
      const validKeys = verifiedData.stats.map((s) => s.key);
      const selectedStatKeys = requestedKeys.filter((k) => validKeys.includes(k));
      const finalKeys = selectedStatKeys.length > 0 ? selectedStatKeys : validKeys.slice(0, 4);
      base.playerProfileId = verifiedData.playerProfileId || undefined;
      base.sport = verifiedData.selectedSport;
      base.selectedStatKeys = finalKeys;
      base.statsSnapshot = {
        ...verifiedData,
        stats: verifiedData.stats.filter((s) => finalKeys.includes(s.key)),
      } as unknown as Record<string, unknown>;
      out.push(base);
      continue;
    }

    if (type === 'poll' || type === 'match_prediction') {
      base.question = sanitizeText((raw as any).question || (type === 'match_prediction' ? 'Who wins?' : 'Your pick?'), 120);
      base.optionA = sanitizeText((raw as any).optionA || 'Yes', 50);
      base.optionB = sanitizeText((raw as any).optionB || 'No', 50);
      out.push(base);
      continue;
    }

    if (type === 'questions') {
      base.question = sanitizeText((raw as any).question || 'Ask me anything!', 120);
      out.push(base);
      continue;
    }

    if (type === 'watch_live') {
      const streamId = String((raw as any).streamId || (raw as any).matchId || '').trim();
      if (streamId && mongoose.Types.ObjectId.isValid(streamId)) {
        const s: any = await LiveStream.findById(streamId).select('matchTitle status').lean();
        if (s) {
          base.streamId = String(s._id);
          base.matchId = String(s._id);
          base.title = sanitizeText((raw as any).title || s.matchTitle || 'Watch Live', 100);
          base.ctaLabel = s.status === 'LIVE' ? 'Watch Live' : 'View Match';
          out.push(base);
        }
      } else {
        base.title = sanitizeText((raw as any).title || 'Live Match', 100);
        base.ctaLabel = sanitizeText((raw as any).ctaLabel || 'Watch Live', 40);
        out.push(base);
      }
      continue;
    }

    if (type === 'join_tournament') {
      const tid = String((raw as any).tournamentId || '').trim();
      if (tid && mongoose.Types.ObjectId.isValid(tid)) {
        const tr: any = await Tournament.findById(tid).select('name sportType registrationOpen').lean();
        if (tr) {
          base.tournamentId = String(tr._id);
          base.title = sanitizeText(tr.name, 120);
          base.subtitle = sanitizeText(tr.sportType || '', 60);
          base.ctaLabel = tr.registrationOpen ? 'Join Tournament' : 'View Tournament';
          out.push(base);
        }
      } else {
        base.title = sanitizeText((raw as any).title || 'Tournament', 120);
        base.ctaLabel = sanitizeText((raw as any).ctaLabel || 'Explore Tournaments', 40);
        out.push(base);
      }
      continue;
    }

    if (type === 'academy_spotlight') {
      const aid = String((raw as any).academyId || '').trim();
      if (aid && mongoose.Types.ObjectId.isValid(aid)) {
        const ac: any = await Academy.findById(aid).select('name logoUrl city approvalStatus').lean();
        if (ac) {
          base.academyId = String(ac._id);
          base.templateId = sanitizeText((raw as any).templateId || 'training_session', 50);
          base.title = sanitizeText((raw as any).title || ac.name, 120);
          base.subtitle = sanitizeText((raw as any).subtitle || ac.city || 'Sports Academy', 140);
          base.ctaType = sanitizeText((raw as any).ctaType || 'view_academy', 40);
          base.ctaLabel = sanitizeText((raw as any).ctaLabel || 'View Academy', 40);
          base.statsSnapshot = {
            academyName: ac.name,
            logoUrl: ac.logoUrl || '',
            city: ac.city || '',
            verified: ac.approvalStatus === 'APPROVED',
          };
          out.push(base);
        }
      }
      continue;
    }

    if (type === 'challenge_card') {
      const cid = String((raw as any).challengeId || '').trim();
      if (cid && mongoose.Types.ObjectId.isValid(cid)) {
        const ch: any = await SportsChallenge.findById(cid).select('title sportType difficulty responsesCount').lean();
        if (ch) {
          base.challengeId = String(ch._id);
          base.title = sanitizeText(ch.title, 120);
          base.subtitle = `${ch.sportType} · ${ch.difficulty}`;
          base.ctaLabel = 'Accept Challenge';
          out.push(base);
        }
      }
      continue;
    }

    if (type === 'match_memory_card') {
      const mmid = String((raw as any).matchMemoryId || '').trim();
      if (mmid && mongoose.Types.ObjectId.isValid(mmid)) {
        const mm: any = await MatchMemory.findById(mmid).select('title sportType resultSummary').lean();
        if (mm) {
          base.matchMemoryId = String(mm._id);
          base.title = sanitizeText(mm.title, 120);
          base.subtitle = sanitizeText(mm.resultSummary || mm.sportType, 140);
          base.ctaLabel = 'View Memory';
          out.push(base);
        }
      }
      continue;
    }

    if (type === 'sports_moment') {
      const sourceMatchId = String((raw as any).matchId || '').trim();
      const verifiedSuggestions = await detectVerifiedAchievements(authorUserId);
      const matched = sourceMatchId
        ? verifiedSuggestions.find((s) => s.sourceMatchId === sourceMatchId)
        : null;
      if (!matched) continue; // Only allow verified server-detected achievements
      base.matchId = matched.sourceMatchId;
      base.sport = matched.sportType;
      base.title = sanitizeText((raw as any).title || matched.title, 120);
      base.subtitle = sanitizeText(matched.matchTitle, 140);
      base.statsSnapshot = matched as unknown as Record<string, unknown>;
      out.push(base);
      continue;
    }

    // Generic sports cards (match_result, countdown, find_teammates, player_id_card, team_academy_tag)
    base.title = sanitizeText((raw as any).title || '', 120);
    base.subtitle = sanitizeText((raw as any).subtitle || '', 160);
    base.ctaLabel = sanitizeText((raw as any).ctaLabel || '', 50);
    base.sport = sanitizeText((raw as any).sport || '', 40);
    out.push(base);
  }

  return out;
}

import { Router } from 'express';
import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import {
  authenticate,
  hasGranularPermission,
  optionalAuthenticate,
  requireAdminPortal,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { StoredFile, type StoredFilePurpose } from '../models/StoredFile.ts';
import {
  PlayerAchievement,
  PlayerProfile,
  PlayerSportProfile,
  allocateNextUniquePlayerId,
  computeAgeYearsFromDob,
  retireUniquePlayerId,
  type AchievementLevel,
  type AchievementVerificationStatus,
} from '../models/PlayerProfile.ts';
import { SecurityPolicy } from '../models/SecurityPolicy.ts';
import { Academy, AcademyConnectionRequest, AcademyMembership } from '../models/Academy.ts';
import { PlayerMatchStat } from '../models/PlayerMatchStat.ts';
import { LiveStream } from '../models/LiveStream.ts';
import { LiveScore } from '../models/LiveScore.ts';
import { TeamMembership } from '../models/TeamSocial.ts';
import { Tournament } from '../models/Tournament.ts';
import { TournamentRegistration } from '../models/TournamentRegistration.ts';
import { User } from '../models/User.ts';
import { UserFollow } from '../models/UserFollow.ts';
import {
  VerificationAuditLog,
  recordVerificationAudit,
} from '../models/VerificationAuditLog.ts';
import {
  createIdentityDocAccessToken,
  validateAndEncryptAadhaar,
  verifyIdentityDocAccessToken,
} from '../utils/aadhaarCrypto.ts';
import { triggerApprovalCelebration } from '../utils/celebrations.ts';
import { notifyTournamentAdminsAndOrganizers, notifyUser } from '../utils/notifications.ts';
import { sanitizeImageUrl, sanitizeText } from '../utils/sanitize.ts';
import {
  buildOptimizedCloudinaryUrl,
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} from '../services/cloudinaryService.ts';
import {
  cleanupReplacedMediaUrl,
  deleteStoredCommunityMedia,
} from '../services/communityMediaStorage.ts';
import { buildIdMatchFilter } from '../utils/mongoNormalize.ts';
import { computePlayerUpdateDiffs } from '../utils/verificationDiff.ts';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'image/avif',
  'image/gif',
]);
const DOC_MIMES = new Set(['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

function normalizeMimeAlias(rawMime: string): string {
  const m = String(rawMime || '').split(';')[0].trim().toLowerCase();
  if (m === 'application/x-pdf' || m === 'application/acrobat' || m === 'application/vnd.pdf') {
    return 'application/pdf';
  }
  if (m === 'image/pjpeg' || m === 'image/jpg') {
    return 'image/jpeg';
  }
  if (m === 'image/x-png') {
    return 'image/png';
  }
  return m;
}

function resolveRestrictedDocMime(file: Express.Multer.File): string {
  const normalized = normalizeMimeAlias(file.mimetype || '');
  if (DOC_MIMES.has(normalized)) {
    return normalized === 'image/jpg' ? 'image/jpeg' : normalized;
  }

  const lowerName = String(file.originalname || '').toLowerCase();
  if (lowerName.endsWith('.pdf')) return 'application/pdf';
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.webp')) return 'image/webp';

  const buf = file.buffer;
  if (buf && buf.length >= 4) {
    if (buf.subarray(0, 5).toString('ascii') === '%PDF-') return 'application/pdf';
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
    if (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return 'image/webp';
    }
  }

  return normalized;
}

function resolvePublicImageMime(file: Express.Multer.File): string {
  const normalized = normalizeMimeAlias(file.mimetype || '');
  if (IMAGE_MIMES.has(normalized)) {
    return normalized === 'image/jpg' ? 'image/jpeg' : normalized;
  }

  const lowerName = String(file.originalname || '').toLowerCase();
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.webp')) return 'image/webp';
  if (lowerName.endsWith('.heic')) return 'image/heic';
  if (lowerName.endsWith('.heif')) return 'image/heif';
  if (lowerName.endsWith('.avif')) return 'image/avif';
  if (lowerName.endsWith('.gif')) return 'image/gif';

  const buf = file.buffer;
  if (buf && buf.length >= 12) {
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
    if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
      return 'image/webp';
    }
    if (buf.subarray(4, 8).toString('ascii') === 'ftyp') {
      const brand = buf.subarray(8, 12).toString('ascii').toLowerCase();
      if (brand === 'heic' || brand === 'heix' || brand === 'hevc' || brand === 'hevx') return 'image/heic';
      if (brand === 'mif1' || brand === 'msf1' || brand === 'heif') return 'image/heif';
      if (brand === 'avif' || brand === 'avis') return 'image/avif';
    }
  }

  return normalized;
}

const ALLOWED_ACHIEVEMENT_LEVELS = new Set<AchievementLevel>([
  'National Player',
  'State Player',
  'District Player',
  'University Level',
  'School Level',
  'Club Level',
  'Professional',
  'Other',
]);

async function canVerifyPlayers(user: any): Promise<boolean> {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') return true;
  if (await hasGranularPermission(user, 'players:verify')) return true;
  if (await hasGranularPermission(user, 'players:manage')) return true;
  return Boolean(user.permissions?.managePlayers);
}

function sendStoredBinary(res: Response, file: any, download = false, req?: Request) {
  const mime = file.mimeType || 'application/octet-stream';
  const safeName = String(file.fileName || 'document').replace(/[^a-zA-Z0-9._-]/g, '_');
  const buf = Buffer.from(file.dataBase64 || '', 'base64');
  res.setHeader('Content-Type', mime);
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `${download ? 'attachment' : 'inline'}; filename="${safeName}"`);
  if (file.isRestricted) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  } else {
    const etag = `"ml-pub-${String(file._id || '')}-${buf.length}"`;
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('ETag', etag);
    if (req?.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }
  }
  res.send(buf);
}

async function getPlayerRegistrationPolicy() {
  const policy: any = await SecurityPolicy.findOne({ key: 'default' }).lean();
  return {
    requirePlayerAdminApproval: Boolean(policy?.requirePlayerAdminApproval),
    academyAffiliationMode:
      policy?.academyAffiliationMode === 'SINGLE' ? ('SINGLE' as const) : ('MULTIPLE' as const),
    identityVerificationOptional: true,
  };
}

async function computePlayerCardStats(profile: any) {
  const emptyStats = {
    summary: {
      tournamentsCount: 0,
      matchesCount: 0,
      mvpAwards: 0,
      runs: 0,
      wickets: 0,
      raidPoints: 0,
      tacklePoints: 0,
      goals: 0,
      assists: 0,
      attackPoints: 0,
      blockPoints: 0,
    },
    cricket: {
      matches: 0,
      runs: 0,
      ballsFaced: 0,
      fours: 0,
      sixes: 0,
      highestScore: 0,
      battingAverage: 0,
      strikeRate: 0,
      wickets: 0,
      oversBowledBalls: 0,
      runsConceded: 0,
      bowlingAverage: 0,
      economy: 0,
      bestBowling: '—',
      catches: 0,
    },
    kabaddi: {
      matches: 0,
      raidPoints: 0,
      tacklePoints: 0,
      bonusPoints: 0,
      superRaids: 0,
      superTackles: 0,
      totalPoints: 0,
    },
    football: {
      matches: 0,
      goals: 0,
      assists: 0,
      saves: 0,
      yellowCards: 0,
      redCards: 0,
    },
    volleyball: {
      matches: 0,
      attackPoints: 0,
      blockPoints: 0,
      serveAces: 0,
    },
    matchHistory: [] as any[],
    tournaments: [] as any[],
  };

  try {
    const membershipConditions: any[] = [{ playerProfileId: profile._id }];
    if (profile.userId) membershipConditions.push({ userId: profile.userId });
    const memberships = await TeamMembership.find({
      $or: membershipConditions,
      status: 'APPROVED',
    })
      .select('teamId playerId joinedAt')
      .lean();

    const playerIds = Array.from(
      new Set(memberships.map((m: any) => (m.playerId ? String(m.playerId) : '')).filter(Boolean))
    );
    const teamIds = Array.from(
      new Set(memberships.map((m: any) => (m.teamId ? String(m.teamId) : '')).filter(Boolean))
    );

    const statsList = playerIds.length
      ? await PlayerMatchStat.find({ playerId: { $in: playerIds } }).sort({ createdAt: -1 }).lean()
      : [];

    const streamIds = Array.from(
      new Set(statsList.map((s: any) => String(s.liveStreamId || '')).filter(Boolean))
    );

    const regQueryOr: any[] = [];
    if (teamIds.length > 0) regQueryOr.push({ teamId: { $in: teamIds } });
    if (profile.userId) regQueryOr.push({ captainUserId: profile.userId });
    const registrations = regQueryOr.length
      ? await TournamentRegistration.find({
          status: 'APPROVED',
          $or: regQueryOr,
        })
          .select('tournamentId teamName')
          .lean()
      : [];

    const statTournamentIds = statsList
      .map((s: any) => (s.tournamentId ? String(s.tournamentId) : ''))
      .filter(Boolean);
    const regTournamentIds = registrations
      .map((r: any) => (r.tournamentId ? String(r.tournamentId) : ''))
      .filter(Boolean);
    const allTournamentIds = Array.from(new Set([...statTournamentIds, ...regTournamentIds]));

    const [streams, scores, tournamentsDocs] = await Promise.all([
      streamIds.length
        ? LiveStream.find({ _id: { $in: streamIds } })
            .select('matchTitle gameName tournamentName teamAName teamBName status matchDate startedAt createdAt')
            .lean()
        : Promise.resolve([]),
      streamIds.length
        ? LiveScore.find({ liveStreamId: { $in: streamIds } })
            .select('liveStreamId resultDescription winningMargin winnerTeamName')
            .lean()
        : Promise.resolve([]),
      allTournamentIds.length
        ? Tournament.find({ _id: { $in: allTournamentIds }, approvalStatus: 'APPROVED' })
            .select('name sportType location status startDate logoUrl')
            .lean()
        : Promise.resolve([]),
    ]);

    const streamMap = new Map<string, any>();
    for (const st of streams as any[]) streamMap.set(String(st._id), st);
    const scoreMap = new Map<string, any>();
    for (const sc of scores as any[]) scoreMap.set(String(sc.liveStreamId), sc);
    const regTeamMap = new Map<string, string>();
    for (const rg of registrations as any[]) {
      if (rg.tournamentId && rg.teamName) {
        regTeamMap.set(String(rg.tournamentId), rg.teamName);
      }
    }

    let highestScore = 0;
    let bestWickets = -1;
    let bestRunsConceded = Number.MAX_SAFE_INTEGER;
    let mvpAwards = 0;

    for (const s of statsList as any[]) {
      const sport = String(s.sportType || '');
      const apps = Math.max(1, Number(s.appearances || 1));
      if (s.isMvp) mvpAwards += 1;
      if (sport === 'Cricket') {
        emptyStats.cricket.matches += apps;
        const r = Number(s.runs || 0);
        const w = Number(s.wickets || 0);
        const rc = Number(s.runsConceded || 0);
        emptyStats.cricket.runs += r;
        emptyStats.cricket.ballsFaced += Number(s.ballsFaced || 0);
        emptyStats.cricket.fours += Number(s.fours || 0);
        emptyStats.cricket.sixes += Number(s.sixes || 0);
        emptyStats.cricket.wickets += w;
        emptyStats.cricket.oversBowledBalls += Number(s.oversBowledBalls || 0);
        emptyStats.cricket.runsConceded += rc;
        emptyStats.cricket.catches += Number(s.catches || 0);
        if (r > highestScore) highestScore = r;
        if (w > bestWickets || (w === bestWickets && w > 0 && rc < bestRunsConceded)) {
          bestWickets = w;
          bestRunsConceded = rc;
        }
      } else if (sport === 'Kabaddi') {
        emptyStats.kabaddi.matches += apps;
        emptyStats.kabaddi.raidPoints += Number(s.raidPoints || 0);
        emptyStats.kabaddi.tacklePoints += Number(s.tacklePoints || 0);
        emptyStats.kabaddi.bonusPoints += Number(s.bonusPoints || 0);
        emptyStats.kabaddi.superRaids += Number(s.superRaids || 0);
        emptyStats.kabaddi.superTackles += Number(s.superTackles || 0);
      } else if (sport === 'Football') {
        emptyStats.football.matches += apps;
        emptyStats.football.goals += Number(s.goals || 0);
        emptyStats.football.assists += Number(s.assists || 0);
        emptyStats.football.saves += Number(s.saves || 0);
        emptyStats.football.yellowCards += Number(s.yellowCards || 0);
        emptyStats.football.redCards += Number(s.redCards || 0);
      } else if (sport === 'Volleyball') {
        emptyStats.volleyball.matches += apps;
        emptyStats.volleyball.attackPoints += Number(s.attackPoints || 0);
        emptyStats.volleyball.blockPoints += Number(s.blockPoints || 0);
        emptyStats.volleyball.serveAces += Number(s.serveAces || 0);
      }
    }

    emptyStats.cricket.highestScore = highestScore;
    emptyStats.cricket.battingAverage =
      emptyStats.cricket.matches > 0
        ? Number((emptyStats.cricket.runs / emptyStats.cricket.matches).toFixed(1))
        : 0;
    emptyStats.cricket.strikeRate =
      emptyStats.cricket.ballsFaced > 0
        ? Number(((emptyStats.cricket.runs * 100) / emptyStats.cricket.ballsFaced).toFixed(1))
        : 0;
    emptyStats.cricket.bowlingAverage =
      emptyStats.cricket.wickets > 0
        ? Number((emptyStats.cricket.runsConceded / emptyStats.cricket.wickets).toFixed(1))
        : 0;
    emptyStats.cricket.economy =
      emptyStats.cricket.oversBowledBalls > 0
        ? Number((emptyStats.cricket.runsConceded / (emptyStats.cricket.oversBowledBalls / 6)).toFixed(1))
        : 0;
    emptyStats.cricket.bestBowling =
      bestWickets > 0
        ? `${bestWickets}/${bestRunsConceded === Number.MAX_SAFE_INTEGER ? 0 : bestRunsConceded}`
        : '—';

    emptyStats.kabaddi.totalPoints =
      emptyStats.kabaddi.raidPoints +
      emptyStats.kabaddi.tacklePoints +
      emptyStats.kabaddi.bonusPoints;

    emptyStats.tournaments = (tournamentsDocs as any[]).map((t) => ({
      id: t._id.toString(),
      name: t.name,
      sportType: t.sportType || 'Cricket',
      location: t.location || '',
      status: t.status || 'UPCOMING',
      startDate: t.startDate || null,
      logoUrl: t.logoUrl || '',
      teamName: regTeamMap.get(t._id.toString()) || '',
    }));

    emptyStats.matchHistory = (statsList as any[]).slice(0, 25).map((s) => {
      const st = streamMap.get(String(s.liveStreamId));
      const sc = scoreMap.get(String(s.liveStreamId));
      const sport = String(s.sportType || st?.gameName || 'Cricket');
      let perf = '';
      if (sport === 'Cricket') {
        const parts: string[] = [];
        if (s.runs || s.ballsFaced) parts.push(`${s.runs || 0} (${s.ballsFaced || 0}b)`);
        if (s.wickets) parts.push(`${s.wickets}/${s.runsConceded || 0}`);
        if (s.catches) parts.push(`${s.catches} ct`);
        perf = parts.join(' · ') || 'Played';
      } else if (sport === 'Kabaddi') {
        perf = `${s.raidPoints || 0} Raid · ${s.tacklePoints || 0} Tackle · ${s.bonusPoints || 0} Bonus`;
      } else if (sport === 'Football') {
        perf = `${s.goals || 0}G · ${s.assists || 0}A${s.saves ? ` · ${s.saves} Saves` : ''}`;
      } else if (sport === 'Volleyball') {
        perf = `${s.attackPoints || 0} Atk · ${s.blockPoints || 0} Blk · ${s.serveAces || 0} Aces`;
      } else {
        perf = 'Match Appearance';
      }
      return {
        matchId: String(s.liveStreamId),
        matchTitle: st?.matchTitle || `${st?.teamAName || 'Team A'} vs ${st?.teamBName || 'Team B'}`,
        sportType: sport,
        tournamentName: st?.tournamentName || '',
        teamAName: st?.teamAName || '',
        teamBName: st?.teamBName || '',
        status: st?.status || 'ENDED',
        matchDate: st?.matchDate || st?.startedAt || st?.createdAt || s.createdAt || null,
        resultDescription: sc?.resultDescription || sc?.winningMargin || '',
        performanceSummary: perf,
        isMvp: Boolean(s.isMvp),
      };
    });

    const totalMatches = Math.max(
      streamIds.length,
      emptyStats.cricket.matches +
        emptyStats.kabaddi.matches +
        emptyStats.football.matches +
        emptyStats.volleyball.matches
    );

    emptyStats.summary = {
      tournamentsCount: emptyStats.tournaments.length,
      matchesCount: totalMatches,
      mvpAwards,
      runs: emptyStats.cricket.runs,
      wickets: emptyStats.cricket.wickets,
      raidPoints: emptyStats.kabaddi.raidPoints,
      tacklePoints: emptyStats.kabaddi.tacklePoints,
      goals: emptyStats.football.goals,
      assists: emptyStats.football.assists,
      attackPoints: emptyStats.volleyball.attackPoints,
      blockPoints: emptyStats.volleyball.blockPoints,
    };
  } catch (err) {
    console.warn('[ComputePlayerCardStats] Partial aggregation fallback:', err);
  }
  return emptyStats;
}

function hasUploadedIdentityDocument(profile: any): boolean {
  const idv = profile?.identityVerification;
  if (!idv || idv.verificationMethod === 'NONE') return false;
  return Boolean(idv.identityDocFileId || idv.identityDocName);
}

function computeHasVerificationBadge(
  profile: any,
  verifiedAchievementsWithProofCount: number
): boolean {
  const hasIdentityDoc = hasUploadedIdentityDocument(profile);
  const isIdentityVerified =
    hasIdentityDoc && profile?.identityVerification?.status === 'VERIFIED';
  return Boolean(isIdentityVerified && verifiedAchievementsWithProofCount > 0);
}

function sanitizePublicPlayerProfile(
  profile: any,
  sports: any[],
  verifiedAchievements: any[],
  linkedAcademies: any[],
  extra?: {
    cardStats?: any;
    followersCount?: number;
    followStatus?: 'NONE' | 'PENDING' | 'ACCEPTED';
    verifiedAchievementProofCount?: number;
    username?: string;
  }
) {
  const privacy = profile.privacySettings || {
    showCity: true,
    showEmail: false,
    showPhone: false,
    showAcademyAffiliations: true,
    allowPublicSearch: true,
  };
  const isMinor = Boolean(profile.isMinor);
  const ageYears = !isMinor ? computeAgeYearsFromDob(profile.dateOfBirth) : null;
  const joinedAt = profile.approvedAt || profile.createdAt || null;
  const hasIdentityDoc = hasUploadedIdentityDocument(profile);
  const isIdentityVerified =
    hasIdentityDoc && profile.identityVerification?.status === 'VERIFIED';
  const verifiedProofCount =
    typeof extra?.verifiedAchievementProofCount === 'number'
      ? extra.verifiedAchievementProofCount
      : verifiedAchievements.filter(
          (a) =>
            Boolean(a?.proofFileId) &&
            (!a?.verificationStatus || a.verificationStatus === 'VERIFIED')
        ).length;
  const hasVerificationBadge = computeHasVerificationBadge(profile, verifiedProofCount);

  return {
    id: profile._id.toString(),
    userId: profile.userId ? String(profile.userId) : undefined,
    username: extra?.username || undefined,
    uniquePlayerId: profile.uniquePlayerId || null,
    fullName: profile.fullName,
    profilePhotoUrl: profile.profilePhotoUrl || '',
    gender: profile.gender,
    isMinor,
    ageYears,
    ageGroupLabel: isMinor ? 'Minor Athlete (Protected)' : 'Senior Athlete',
    city: privacy.showCity !== false ? profile.city : '',
    state: privacy.showCity !== false ? profile.state : '',
    country: profile.country || 'India',
    email: !isMinor && privacy.showEmail ? profile.email : '',
    mobileNumber: !isMinor && privacy.showPhone ? profile.mobileNumber : '',
    privacySettings: {
      showCity: privacy.showCity !== false,
      showEmail: !isMinor && Boolean(privacy.showEmail),
      showPhone: !isMinor && Boolean(privacy.showPhone),
      showAcademyAffiliations: privacy.showAcademyAffiliations !== false,
    },
    isVerifiedPlayer: hasVerificationBadge,
    isIdentityVerified,
    hasVerificationBadge,
    identityStatus: profile.identityVerification?.status || 'NOT_SUBMITTED',
    approvedAt: profile.approvedAt || null,
    joinedAt,
    followersCount: extra?.followersCount ?? 0,
    followStatus: extra?.followStatus ?? 'NONE',
    availabilityStatus: profile.availabilityStatus || 'NONE',
    availabilityNote: profile.availabilityNote || '',
    sports: sports.map((s) => ({
      id: s._id.toString(),
      sportName: s.sportName,
      playingRole: s.playingRole || '',
      battingStyle: s.battingStyle || '',
      bowlingStyle: s.bowlingStyle || '',
      preferredFoot: s.preferredFoot || '',
      playingPosition: s.playingPosition || '',
      jerseyNumber: s.jerseyNumber || '',
      experienceLevel: s.experienceLevel || '',
      additionalDetails: s.additionalDetails || {},
    })),
    verifiedAchievements: verifiedAchievements.map((a) => ({
      id: a._id.toString(),
      level: a.level,
      title: a.title,
      sportName: a.sportName,
      organizationOrTournament: a.organizationOrTournament || '',
      year: a.year,
      description: a.description || '',
      verificationStatus: 'VERIFIED',
      verifiedAt: a.verifiedAt || null,
    })),
    linkedAcademies:
      privacy.showAcademyAffiliations !== false
        ? linkedAcademies.map((ac) => ({
            id: ac._id.toString(),
            name: ac.name,
            city: ac.city,
            state: ac.state,
            logoUrl: ac.logoUrl || '',
            joinedAt: ac.joinedAt || joinedAt,
            roleInAcademy: ac.roleInAcademy || 'PLAYER',
            isVerified: ac.approvalStatus === 'APPROVED',
          }))
        : [],
    ...(extra?.cardStats ? { cardStats: extra.cardStats } : {}),
  };
}

async function resolvePlayerLinkedAcademies(profile: any, onlyApproved = true) {
  if (!profile) return [];
  const memberships: any[] = profile.userId
    ? await AcademyMembership.find({ userId: profile.userId }).lean()
    : [];

  const activeMeta = new Map<string, { roleInAcademy: string; joinedAt: any }>();
  const inactiveIds = new Set<string>();
  for (const m of memberships) {
    const aid = String(m.academyId || '');
    if (!aid) continue;
    if (m.status === 'ACTIVE') {
      activeMeta.set(aid, {
        roleInAcademy: m.roleInAcademy || 'PLAYER',
        joinedAt: m.joinedAt || m.createdAt,
      });
    } else if (m.status === 'REMOVED' || m.status === 'LEFT') {
      inactiveIds.add(aid);
    }
  }

  const allIds = new Set<string>(activeMeta.keys());
  if (Array.isArray(profile.linkedAcademyIds)) {
    for (const rawAid of profile.linkedAcademyIds) {
      const aid = String(rawAid || '');
      if (aid && !inactiveIds.has(aid)) {
        allIds.add(aid);
      }
    }
  }

  const validIds = Array.from(allIds).filter((id) => mongoose.Types.ObjectId.isValid(id));
  if (validIds.length === 0) return [];

  const query: Record<string, any> = { _id: { $in: validIds } };
  if (onlyApproved) query.approvalStatus = 'APPROVED';

  const academies: any[] = await Academy.find(query)
    .select('name city state logoUrl approvalStatus createdAt')
    .lean();

  return academies.map((ac) => {
    const meta = activeMeta.get(ac._id.toString());
    return {
      ...ac,
      id: ac._id.toString(),
      joinedAt: meta?.joinedAt || profile.approvedAt || profile.createdAt || null,
      roleInAcademy: meta?.roleInAcademy || 'PLAYER',
      isVerified: ac.approvalStatus === 'APPROVED',
    };
  });
}

async function queuePendingAcademyRequestsForPlayer(opts: {
  userId: mongoose.Types.ObjectId;
  playerProfile: any;
  requestedAcademyIds: mongoose.Types.ObjectId[];
  policyMode: 'SINGLE' | 'MULTIPLE';
}) {
  const { userId, playerProfile, requestedAcademyIds, policyMode } = opts;
  if (!requestedAcademyIds.length) return [];

  const [existingMemberships, existingPending] = await Promise.all([
    AcademyMembership.find({ userId, status: 'ACTIVE' }).lean(),
    AcademyConnectionRequest.find({ userId, status: 'PENDING' }).lean(),
  ]);

  const activeSet = new Set<string>(
    (existingMemberships as any[]).map((m) => String(m.academyId))
  );
  for (const leg of playerProfile?.linkedAcademyIds || []) {
    activeSet.add(String(leg));
  }
  const pendingSet = new Set<string>(
    (existingPending as any[]).map((r) => String(r.academyId))
  );

  // Under SINGLE policy, do not enqueue new requests if user already has an active non-owner affiliation
  if (policyMode === 'SINGLE') {
    const nonOwnerActive = (existingMemberships as any[]).some(
      (m) => m.roleInAcademy !== 'OWNER'
    );
    if (nonOwnerActive || activeSet.size > 0) {
      // Check if any active membership is non-owner; if none in memberships but linkedAcademyIds has one, skip
      if (nonOwnerActive || (playerProfile?.linkedAcademyIds || []).length > 0) {
        return [];
      }
    }
  }

  const candidateIds = requestedAcademyIds
    .map((id) => id.toString())
    .filter((aid) => !activeSet.has(aid) && !pendingSet.has(aid));
  const limitedIds = policyMode === 'SINGLE' ? candidateIds.slice(0, 1) : candidateIds;
  if (!limitedIds.length) return [];

  const validAcademies: any[] = await Academy.find({
    _id: { $in: limitedIds.map((id) => new mongoose.Types.ObjectId(id)) },
    approvalStatus: 'APPROVED',
  })
    .select('name ownerUserId')
    .lean();

  const createdRequests: any[] = [];
  for (const ac of validAcademies) {
    const reqDoc = await AcademyConnectionRequest.create({
      academyId: ac._id,
      userId,
      playerProfileId: playerProfile._id,
      uniquePlayerId: playerProfile.uniquePlayerId || '',
      direction: 'PLAYER_TO_ACADEMY',
      requestedRole: 'PLAYER',
      message: 'Requested during Player ID profile setup.',
      status: 'PENDING',
      initiatedByUserId: userId,
    });
    createdRequests.push(reqDoc);

    const staffMembers: any[] = await AcademyMembership.find({
      academyId: ac._id,
      status: 'ACTIVE',
    }).lean();
    const staffIds = new Set<string>();
    if (ac.ownerUserId) staffIds.add(ac.ownerUserId.toString());
    for (const sm of staffMembers) {
      if (sm.roleInAcademy === 'OWNER' || sm.roleInAcademy === 'MANAGER') {
        staffIds.add(String(sm.userId));
      }
    }

    for (const sid of staffIds) {
      if (sid === userId.toString()) continue;
      await notifyUser({
        userId: sid,
        type: 'ACADEMY_CONNECTION_REQUEST',
        title: `New Player Connection Request · ${ac.name}`,
        message: `${playerProfile.fullName}${playerProfile.uniquePlayerId ? ` (${playerProfile.uniquePlayerId})` : ''} requested to connect with ${ac.name}.`,
        entityType: 'Academy',
        entityId: ac._id.toString(),
        link: `/my-academy?tab=connections&academyId=${ac._id.toString()}`,
        dedupeKey: `acad-reg-req-${reqDoc._id.toString()}-${sid}`,
        metadata: {
          direction: 'PLAYER_TO_ACADEMY',
          academyId: ac._id.toString(),
          requestId: reqDoc._id.toString(),
        },
      });
    }
  }

  return createdRequests;
}

// ==================== SHARED MEDIA / RESTRICTED DOC UPLOAD ROUTES ====================

router.post(
  '/media/public-image',
  authenticate,
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const file = req.file;
      if (!file || !file.buffer?.length) {
        res.status(400).json({ message: 'Please attach an image file (JPG, PNG, or WebP).' });
        return;
      }
      const mime = resolvePublicImageMime(file);
      if (!IMAGE_MIMES.has(mime)) {
        res.status(400).json({ message: 'Unsupported image format. Use JPG, JPEG, PNG, WebP, or HEIC.' });
        return;
      }
      const purposeRaw = String(req.body?.purpose || 'ACADEMY_IMAGE').toUpperCase();
      const purpose: StoredFilePurpose =
        purposeRaw === 'PLAYER_AVATAR'
          ? 'PLAYER_AVATAR'
          : purposeRaw === 'TOURNAMENT_IMAGE'
            ? 'TOURNAMENT_IMAGE'
            : 'ACADEMY_IMAGE';

      let url = '';
      let cloudinaryPublicId = '';
      if (isCloudinaryConfigured()) {
        try {
          const uploaded = await uploadBufferToCloudinary({
            buffer: file.buffer,
            fileName: file.originalname || 'image.jpg',
            mimeType: mime,
            folder:
              purpose === 'PLAYER_AVATAR'
                ? 'maidanlive/player-profiles'
                : purpose === 'TOURNAMENT_IMAGE'
                  ? 'maidanlive/tournaments'
                  : 'maidanlive/academies',
          });
          url = (uploaded.optimizedUrl || uploaded.url || '').replace(/^http:\/\//i, 'https://');
          cloudinaryPublicId = uploaded.publicId;
        } catch {
          // Fall back to DB StoredFile below
        }
      }

      const stored = await StoredFile.create({
        ownerUserId: req.user!._id,
        purpose,
        source: 'DEVICE',
        isRestricted: false,
        fileName: sanitizeText(file.originalname || 'image.jpg', 200) || 'image.jpg',
        mimeType: mime,
        sizeBytes: file.size || file.buffer.length,
        cloudinaryUrl: url,
        cloudinaryPublicId,
        dataBase64: url ? '' : file.buffer.toString('base64'),
      });

      const resolvedUrl = url || `/api/media/public/${stored._id.toString()}`;
      res.status(201).json({
        fileId: stored._id.toString(),
        url: resolvedUrl,
        fileName: stored.fileName,
        mimeType: stored.mimeType,
        sizeBytes: stored.sizeBytes,
      });
    } catch (err) {
      console.error('[MediaPublicUpload] Error:', err);
      res.status(500).json({ message: 'Failed to upload image.' });
    }
  }
);

router.get('/media/public/:fileId', async (req: Request, res: Response) => {
  try {
    const { fileId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(fileId)) {
      res.status(400).json({ message: 'Invalid image ID.' });
      return;
    }
    const file = await StoredFile.findById(fileId).select('+dataBase64').lean();
    if (!file || file.isRestricted) {
      res.status(404).json({ message: 'Image not found.' });
      return;
    }
    if (file.cloudinaryUrl) {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Access-Control-Allow-Origin', '*');
      const targetUrl = buildOptimizedCloudinaryUrl(String(file.cloudinaryUrl)).replace(
        /^http:\/\//i,
        'https://'
      );
      res.redirect(targetUrl);
      return;
    }
    if (!file.dataBase64) {
      res.status(404).json({ message: 'Image content unavailable.' });
      return;
    }
    sendStoredBinary(res, file, false, req);
  } catch {
    res.status(500).json({ message: 'Failed to load image.' });
  }
});

router.post(
  '/media/restricted-doc',
  authenticate,
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const file = req.file;
      if (!file || !file.buffer?.length) {
        res.status(400).json({ message: 'Please attach a verification or proof file.' });
        return;
      }
      const mime = resolveRestrictedDocMime(file);
      if (!DOC_MIMES.has(mime)) {
        res.status(400).json({ message: 'Unsupported document format. Use PDF, JPG, PNG, or WebP.' });
        return;
      }
      const purposeRaw = String(req.body?.purpose || 'ACHIEVEMENT_PROOF').toUpperCase();
      const allowedPurposes = new Set<StoredFilePurpose>([
        'PLAYER_IDENTITY_DOC',
        'ACHIEVEMENT_PROOF',
        'ACADEMY_IDENTITY_DOC',
      ]);
      const purpose: StoredFilePurpose = allowedPurposes.has(purposeRaw as StoredFilePurpose)
        ? (purposeRaw as StoredFilePurpose)
        : 'ACHIEVEMENT_PROOF';

      // Restricted docs are stored encrypted/access-controlled in StoredFile only (never public CDN URLs)
      const stored = await StoredFile.create({
        ownerUserId: req.user!._id,
        purpose,
        source: 'DEVICE',
        isRestricted: true,
        fileName: sanitizeText(file.originalname || 'document.pdf', 200) || 'document.pdf',
        mimeType: mime,
        sizeBytes: file.size || file.buffer.length,
        cloudinaryUrl: '',
        cloudinaryPublicId: '',
        dataBase64: file.buffer.toString('base64'),
      });

      res.status(201).json({
        fileId: stored._id.toString(),
        fileName: stored.fileName,
        mimeType: stored.mimeType,
        sizeBytes: stored.sizeBytes,
        purpose: stored.purpose,
      });
    } catch (err) {
      console.error('[RestrictedDocUpload] Error:', err);
      res.status(500).json({ message: 'Failed to store verification document.' });
    }
  }
);

router.get(
  '/player-profiles/me/identity-doc',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const profile: any = await PlayerProfile.findOne({ userId: req.user!._id })
        .select('+identityVerification.identityDocFileId')
        .lean();
      const fileId = profile?.identityVerification?.identityDocFileId;
      if (!fileId) {
        res.status(404).json({ message: 'No identity document attached.' });
        return;
      }
      const stored: any = await StoredFile.findById(fileId).lean();
      if (!stored || !stored.dataBase64) {
        res.status(404).json({ message: 'Identity document file not found.' });
        return;
      }
      const buf = Buffer.from(stored.dataBase64, 'base64');
      res.setHeader('Content-Type', stored.mimeType || 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${String(stored.fileName || 'identity-doc').replace(/["\r\n]/g, '')}"`
      );
      res.send(buf);
    } catch (err) {
      console.error('[MyIdentityDocPreview] Error:', err);
      res.status(500).json({ message: 'Failed to load identity document.' });
    }
  }
);

router.get(
  '/player-profiles/me/restricted-doc/:fileId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const fileId = String(req.params.fileId || '').trim();
      if (!mongoose.Types.ObjectId.isValid(fileId)) {
        res.status(400).json({ message: 'Invalid document ID.' });
        return;
      }
      const stored: any = await StoredFile.findById(fileId).lean();
      if (!stored || !stored.dataBase64) {
        res.status(404).json({ message: 'Document not found.' });
        return;
      }
      const isOwner = String(stored.ownerUserId || '') === String(req.user!._id);
      const allowedPurpose =
        stored.purpose === 'PLAYER_IDENTITY_DOC' || stored.purpose === 'ACHIEVEMENT_PROOF';
      if (!isOwner || !allowedPurpose) {
        res.status(403).json({ message: 'You do not have access to this document.' });
        return;
      }
      const buf = Buffer.from(stored.dataBase64, 'base64');
      res.setHeader('Content-Type', stored.mimeType || 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${String(stored.fileName || 'document').replace(/["\r\n]/g, '')}"`
      );
      res.send(buf);
    } catch (err) {
      console.error('[MyRestrictedDocPreview] Error:', err);
      res.status(500).json({ message: 'Failed to load document.' });
    }
  }
);

// ==================== CUSTOMER PLAYER PROFILE ROUTES ====================

router.get('/player-profiles/policy', async (_req: Request, res: Response) => {
  try {
    const policy = await getPlayerRegistrationPolicy();
    res.json(policy);
  } catch (err) {
    console.error('[PlayerProfilePolicy] Error:', err);
    res.json({
      requirePlayerAdminApproval: false,
      academyAffiliationMode: 'MULTIPLE',
      identityVerificationOptional: true,
    });
  }
});

router.get(
  '/player-profiles/me/summary',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const profile: any = await PlayerProfile.findOne({ userId: req.user!._id })
        .select(
          'approvalStatus uniquePlayerId fullName profilePhotoUrl adminRemarks identityVerification.verificationMethod identityVerification.identityDocName identityVerification.status'
        )
        .select('+identityVerification.identityDocFileId')
        .lean();
      if (!profile) {
        res.json({
          hasProfile: false,
          isApproved: false,
          approvalStatus: null,
          uniquePlayerId: null,
          hasIdentityDoc: false,
          hasAchievementCertificate: false,
          hasVerifiedAchievementCertificate: false,
          hasVerificationBadge: false,
        });
        return;
      }
      const [hasAchievementCertificate, hasVerifiedAchievementCertificate] = await Promise.all([
        PlayerAchievement.exists({
          playerProfileId: profile._id,
          proofFileId: { $ne: null },
        }).then(Boolean),
        PlayerAchievement.exists({
          playerProfileId: profile._id,
          proofFileId: { $ne: null },
          verificationStatus: 'VERIFIED',
        }).then(Boolean),
      ]);
      const hasIdentityDoc = hasUploadedIdentityDocument(profile);
      const hasVerificationBadge = computeHasVerificationBadge(
        profile,
        hasVerifiedAchievementCertificate ? 1 : 0
      );
      res.json({
        hasProfile: true,
        id: profile._id.toString(),
        isApproved: profile.approvalStatus === 'APPROVED',
        approvalStatus: profile.approvalStatus,
        uniquePlayerId: profile.uniquePlayerId || null,
        fullName: profile.fullName,
        profilePhotoUrl: profile.profilePhotoUrl || '',
        hasIdentityDoc,
        hasAchievementCertificate,
        hasVerifiedAchievementCertificate,
        hasVerificationBadge,
      });
    } catch (err) {
      console.error('[PlayerProfileSummary] Error:', err);
      res.status(500).json({ message: 'Failed to check player profile summary.' });
    }
  }
);

router.get(
  '/player-profiles/me',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const profile: any = await PlayerProfile.findOne({ userId: req.user!._id })
        .select('+identityVerification.identityDocFileId')
        .lean();
      if (!profile) {
        res.json({ profile: null, sports: [], achievements: [], linkedAcademies: [] });
        return;
      }

      const [sports, achievements, linkedAcademies] = await Promise.all([
        PlayerSportProfile.find({ playerProfileId: profile._id }).sort({ createdAt: 1 }).lean(),
        PlayerAchievement.find({ playerProfileId: profile._id }).sort({ year: -1, createdAt: -1 }).lean(),
        resolvePlayerLinkedAcademies(profile, false),
      ]);

      const verifiedProofCount = (achievements as any[]).filter(
        (a) => a.verificationStatus === 'VERIFIED' && Boolean(a.proofFileId)
      ).length;
      const hasVerificationBadge = computeHasVerificationBadge(profile, verifiedProofCount);

      const isAdminCaller = req.authPortal === 'admin';
      const {
        lastUpdatedFields: _omitUpdatedFields,
        reviewHistory: _omitReviewHistory,
        ...profileWithoutDiffs
      } = profile;

      const safeProfile = {
        ...(isAdminCaller ? profile : profileWithoutDiffs),
        id: profile._id.toString(),
        hasVerificationBadge,
        hasVerifiedAchievementCertificate: verifiedProofCount > 0,
        identityVerification: {
          verificationMethod: profile.identityVerification?.verificationMethod || 'AADHAAR',
          aadhaarMasked: profile.identityVerification?.aadhaarMasked || '',
          alternativeIdType: profile.identityVerification?.alternativeIdType || '',
          alternativeIdMasked: profile.identityVerification?.alternativeIdMasked || '',
          hasIdentityDoc: Boolean(profile.identityVerification?.identityDocFileId),
          identityDocName: profile.identityVerification?.identityDocName || '',
          consentAccepted: Boolean(profile.identityVerification?.consentAccepted),
          consentAcceptedAt: profile.identityVerification?.consentAcceptedAt || null,
          status: profile.identityVerification?.status || 'NOT_SUBMITTED',
          retentionStatus: profile.identityVerification?.retentionStatus || 'ACTIVE',
          deletionRequestedAt: profile.identityVerification?.deletionRequestedAt || null,
          remarks: profile.identityVerification?.remarks || '',
        },
      };

      res.json({
        profile: safeProfile,
        sports: sports.map((s: any) => ({ ...s, id: s._id.toString() })),
        achievements: achievements.map((a: any) => ({ ...a, id: a._id.toString() })),
        linkedAcademies: linkedAcademies.map((ac: any) => ({ ...ac, id: ac._id.toString() })),
      });
    } catch (err) {
      console.error('[PlayerProfileMe] Error:', err);
      res.status(500).json({ message: 'Failed to load your player profile.' });
    }
  }
);

async function parseAndValidatePlayerPayload(
  body: any,
  userId: string,
  isUpdate: boolean,
  existingProfile?: any
) {
  const fullName = sanitizeText(body?.fullName, 140);
  const dateOfBirth = sanitizeText(body?.dateOfBirth, 20);
  const gender = ['Male', 'Female', 'Other', 'Prefer not to say'].includes(body?.gender)
    ? body.gender
    : 'Male';
  const mobileNumber = sanitizeText(body?.mobileNumber, 24);
  const email = sanitizeText(body?.email, 160).toLowerCase();
  const city = sanitizeText(body?.city, 100);
  const state = sanitizeText(body?.state, 100);
  const country = sanitizeText(body?.country || 'India', 100) || 'India';
  const fullAddress = sanitizeText(body?.fullAddress, 400);
  const emergencyContact = sanitizeText(body?.emergencyContact, 120);
  const profilePhotoUrl = sanitizeImageUrl(body?.profilePhotoUrl || '');
  const profilePhotoFileId =
    body?.profilePhotoFileId && mongoose.Types.ObjectId.isValid(body.profilePhotoFileId)
      ? new mongoose.Types.ObjectId(body.profilePhotoFileId)
      : null;

  if (!fullName || !dateOfBirth || !mobileNumber || !city || !state || !country) {
    return {
      error: 'Full name, date of birth, mobile number, city, state, and country are required.',
    };
  }
  const cleanDigitsPhone = mobileNumber.replace(/\D/g, '');
  if (cleanDigitsPhone.length < 8 || cleanDigitsPhone.length > 15) {
    return { error: 'Please provide a valid mobile number (8-15 digits).' };
  }

  const ageYears = computeAgeYearsFromDob(dateOfBirth);
  if (ageYears === null || ageYears < 4) {
    return { error: 'Please provide a valid date of birth (YYYY-MM-DD).' };
  }
  const isMinor = ageYears < 18;

  const guardianName = sanitizeText(body?.minorProtection?.guardianName || body?.guardianName, 120);
  const guardianMobile = sanitizeText(
    body?.minorProtection?.guardianMobile || body?.guardianMobile,
    24
  );
  const guardianRelation = sanitizeText(
    body?.minorProtection?.guardianRelation || body?.guardianRelation,
    60
  );
  const guardianConsentAccepted = Boolean(
    body?.minorProtection?.guardianConsentAccepted ?? body?.guardianConsentAccepted
  );

  if (isMinor) {
    if (!guardianName || !guardianMobile || !guardianConsentAccepted) {
      return {
        error:
          'Parent or guardian name, mobile number, and explicit consent are required for players under 18.',
      };
    }
  }

  const rawSports = Array.isArray(body?.sports) ? body.sports : [];
  if (rawSports.length === 0) {
    return { error: 'Please select at least one sport and enter your playing details.' };
  }

  const normalizedSports: Array<{
    sportName: string;
    playingRole: string;
    battingStyle: string;
    bowlingStyle: string;
    preferredFoot: string;
    playingPosition: string;
    jerseyNumber: string;
    experienceLevel: string;
    additionalDetails: Record<string, unknown>;
  }> = [];
  const seenSports = new Set<string>();
  for (const s of rawSports) {
    const sportName = sanitizeText(s?.sportName, 80);
    if (!sportName) continue;
    const key = sportName.toLowerCase();
    if (seenSports.has(key)) continue;
    seenSports.add(key);
    normalizedSports.push({
      sportName,
      playingRole: sanitizeText(s?.playingRole, 100),
      battingStyle: sanitizeText(s?.battingStyle, 80),
      bowlingStyle: sanitizeText(s?.bowlingStyle, 80),
      preferredFoot: sanitizeText(s?.preferredFoot, 40),
      playingPosition: sanitizeText(s?.playingPosition, 100),
      jerseyNumber: sanitizeText(s?.jerseyNumber, 20),
      experienceLevel: sanitizeText(s?.experienceLevel, 60),
      additionalDetails:
        s?.additionalDetails && typeof s.additionalDetails === 'object' ? s.additionalDetails : {},
    });
  }
  if (normalizedSports.length === 0) {
    return { error: 'Please provide at least one valid sport entry.' };
  }

  // Validate Achievements (Optional array, but proof file is MANDATORY per achievement)
  const rawAchievements = Array.isArray(body?.achievements) ? body.achievements : [];
  const normalizedAchievements: Array<{
    id?: string;
    level: AchievementLevel;
    title: string;
    sportName: string;
    organizationOrTournament: string;
    year: number;
    description: string;
    proofFileId: string;
    proofFileName: string;
    proofMimeType: string;
  }> = [];

  for (let i = 0; i < rawAchievements.length; i++) {
    const ach = rawAchievements[i];
    const title = sanitizeText(ach?.title, 180);
    const sportName = sanitizeText(ach?.sportName, 80);
    const levelRaw = sanitizeText(ach?.level, 60) as AchievementLevel;
    const level = ALLOWED_ACHIEVEMENT_LEVELS.has(levelRaw) ? levelRaw : 'Other';
    const year = Number(ach?.year);
    const proofFileId = String(ach?.proofFileId || '').trim();

    if (!title || !sportName || !Number.isInteger(year) || year < 1950 || year > 2100) {
      return {
        error: `Achievement #${i + 1} must include a valid title, sport, and year.`,
      };
    }
    if (!proofFileId || !mongoose.Types.ObjectId.isValid(proofFileId)) {
      return {
        error: `Achievement "${title}" requires a valid supporting proof file upload.`,
      };
    }
    const proofDoc: any = await StoredFile.findById(proofFileId).lean();
    if (
      !proofDoc ||
      (proofDoc.ownerUserId?.toString() !== userId && !isUpdate)
    ) {
      return {
        error: `Supporting proof document for "${title}" was not found or belongs to another account.`,
      };
    }
    normalizedAchievements.push({
      ...(ach?.id && mongoose.Types.ObjectId.isValid(ach.id) ? { id: String(ach.id) } : {}),
      level,
      title,
      sportName,
      organizationOrTournament: sanitizeText(ach?.organizationOrTournament, 180),
      year,
      description: sanitizeText(ach?.description, 600),
      proofFileId: proofDoc._id.toString(),
      proofFileName: proofDoc.fileName || sanitizeText(ach?.proofFileName, 200) || 'proof',
      proofMimeType: proofDoc.mimeType || sanitizeText(ach?.proofMimeType, 120) || 'application/pdf',
    });
  }

  // Identity Verification (Optional for Player ID creation; required ONLY when user opts to submit ID docs)
  const idInput = body?.identityVerification || {};
  const rawAadhaar = String(idInput?.aadhaarNumber || '').trim();
  const rawAltIdMasked = sanitizeText(idInput?.alternativeIdMasked, 40);
  const rawDocFileId =
    idInput?.identityDocFileId && idInput.identityDocFileId !== 'KEEP_EXISTING'
      ? String(idInput.identityDocFileId).trim()
      : '';
  const explicitKeepExisting = idInput?.identityDocFileId === 'KEEP_EXISTING';
  const explicitNone =
    idInput?.verificationMethod === 'NONE' &&
    !rawAadhaar &&
    !rawAltIdMasked &&
    !rawDocFileId &&
    !explicitKeepExisting;
  const hasExistingIdentityDoc = Boolean(existingProfile?.identityVerification?.identityDocFileId);
  const hasSubmittedIdentity = explicitNone
    ? false
    : Boolean(rawAadhaar || rawAltIdMasked || rawDocFileId || (explicitKeepExisting && hasExistingIdentityDoc) || hasExistingIdentityDoc);

  let verificationMethod: 'AADHAAR' | 'ALTERNATIVE_GOV_ID' | 'NONE' = 'NONE';
  let aadhaarPayload: { masked: string; encrypted: string; hash: string } | null = null;
  let alternativeIdType = sanitizeText(idInput?.alternativeIdType, 80);
  let alternativeIdMasked = rawAltIdMasked;
  let identityDocFileId =
    hasSubmittedIdentity && hasExistingIdentityDoc
      ? String(existingProfile.identityVerification.identityDocFileId)
      : '';
  let identityDocName =
    hasSubmittedIdentity ? existingProfile?.identityVerification?.identityDocName || '' : '';
  let identityDocMimeType =
    hasSubmittedIdentity ? existingProfile?.identityVerification?.identityDocMimeType || '' : '';
  let consentAccepted = hasSubmittedIdentity
    ? Boolean(idInput?.consentAccepted ?? existingProfile?.identityVerification?.consentAccepted)
    : false;

  if (hasSubmittedIdentity) {
    verificationMethod =
      idInput?.verificationMethod === 'ALTERNATIVE_GOV_ID' ? 'ALTERNATIVE_GOV_ID' : 'AADHAAR';

    if (!consentAccepted) {
      return {
        error: 'Explicit identity verification consent is required when submitting identity documents.',
      };
    }

    if (verificationMethod === 'AADHAAR') {
      if (rawAadhaar) {
        try {
          const enc = validateAndEncryptAadhaar(rawAadhaar);
          aadhaarPayload = { masked: enc.masked, encrypted: enc.encrypted, hash: enc.hash };
        } catch (err: any) {
          return { error: err?.message || 'Invalid 12-digit Aadhaar number.' };
        }
      } else if (!existingProfile?.identityVerification?.aadhaarMasked) {
        return { error: 'A valid 12-digit Aadhaar number is required for Aadhaar verification.' };
      }
    } else {
      if (!alternativeIdType || !alternativeIdMasked) {
        if (!existingProfile?.identityVerification?.alternativeIdMasked) {
          return { error: 'Please specify the alternative government ID type and masked identifier.' };
        }
        alternativeIdType = existingProfile.identityVerification.alternativeIdType;
        alternativeIdMasked = existingProfile.identityVerification.alternativeIdMasked;
      }
    }

    if (rawDocFileId) {
      if (!mongoose.Types.ObjectId.isValid(rawDocFileId)) {
        return { error: 'Invalid identity verification document ID.' };
      }
      const idDoc: any = await StoredFile.findById(rawDocFileId).lean();
      if (!idDoc || idDoc.ownerUserId?.toString() !== userId) {
        return { error: 'Identity verification document not found or access denied.' };
      }
      identityDocFileId = idDoc._id.toString();
      identityDocName = idDoc.fileName;
      identityDocMimeType = idDoc.mimeType;
    }

    if (!identityDocFileId) {
      return { error: 'Please upload your Identity Verification document or leave identity verification blank to skip it for now.' };
    }
  }

  const rawLinkedAcademies = Array.isArray(body?.linkedAcademyIds) ? body.linkedAcademyIds : [];
  const linkedAcademyIds = rawLinkedAcademies
    .map((id: any) => String(id || '').trim())
    .filter((id: string) => mongoose.Types.ObjectId.isValid(id))
    .map((id: string) => new mongoose.Types.ObjectId(id));

  return {
    data: {
      fullName,
      profilePhotoUrl,
      profilePhotoFileId,
      dateOfBirth,
      isMinor,
      gender,
      mobileNumber,
      email: email || existingProfile?.email || '',
      city,
      state,
      country,
      fullAddress,
      emergencyContact,
      minorProtection: {
        isMinor,
        guardianName: isMinor ? guardianName : '',
        guardianMobile: isMinor ? guardianMobile : '',
        guardianRelation: isMinor ? guardianRelation : '',
        guardianConsentAccepted: isMinor ? guardianConsentAccepted : false,
        guardianConsentAt: isMinor
          ? existingProfile?.minorProtection?.guardianConsentAt || new Date()
          : null,
      },
      identityVerificationUpdate: {
        hasSubmittedIdentity,
        hasNewDocUpload: Boolean(rawDocFileId || rawAadhaar || rawAltIdMasked),
        verificationMethod,
        aadhaarPayload,
        alternativeIdType,
        alternativeIdMasked,
        identityDocFileId: identityDocFileId ? new mongoose.Types.ObjectId(identityDocFileId) : null,
        identityDocName,
        identityDocMimeType,
        consentAccepted: hasSubmittedIdentity ? true : false,
        consentAcceptedAt: hasSubmittedIdentity
          ? existingProfile?.identityVerification?.consentAcceptedAt || new Date()
          : null,
      },
      linkedAcademyIds,
      sports: normalizedSports,
      achievements: normalizedAchievements,
    },
  };
}

router.post(
  '/player-profiles',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const existing = await PlayerProfile.findOne({ userId: req.user!._id }).lean();
      if (existing) {
        res.status(409).json({
          message:
            'You already have a registered player profile. Use update to modify or resubmit your profile.',
          profileId: existing._id.toString(),
        });
        return;
      }

      const parsed = await parseAndValidatePlayerPayload(req.body, req.user!._id.toString(), false);
      if ('error' in parsed && parsed.error) {
        res.status(400).json({ message: parsed.error });
        return;
      }
      const d = parsed.data!;
      const idVer = d.identityVerificationUpdate;
      // Player IDs are always issued immediately without requiring admin approval.
      // Admin approval applies exclusively to verification documents for the Verified Badge.
      const instantApprove = true;
      const allocated = await allocateNextUniquePlayerId();
      const now = new Date();

      const created = await PlayerProfile.create({
        userId: req.user!._id,
        uniquePlayerId: allocated ? allocated.uniquePlayerId : null,
        uniquePlayerSeq: allocated ? allocated.uniquePlayerSeq : null,
        fullName: d.fullName,
        profilePhotoUrl: d.profilePhotoUrl,
        profilePhotoFileId: d.profilePhotoFileId,
        dateOfBirth: d.dateOfBirth,
        isMinor: d.isMinor,
        gender: d.gender,
        mobileNumber: d.mobileNumber,
        email: d.email || req.user!.email,
        city: d.city,
        state: d.state,
        country: d.country,
        fullAddress: d.fullAddress,
        emergencyContact: d.emergencyContact,
        minorProtection: d.minorProtection,
        identityVerification: {
          verificationMethod: idVer.verificationMethod,
          aadhaarMasked: idVer.aadhaarPayload?.masked || '',
          aadhaarEncrypted: idVer.aadhaarPayload?.encrypted || '',
          aadhaarHash: idVer.aadhaarPayload?.hash || '',
          alternativeIdType: idVer.alternativeIdType,
          alternativeIdMasked: idVer.alternativeIdMasked,
          identityDocFileId: idVer.identityDocFileId,
          identityDocName: idVer.identityDocName,
          identityDocMimeType: idVer.identityDocMimeType,
          consentAccepted: idVer.consentAccepted,
          consentAcceptedAt: idVer.consentAcceptedAt,
          status: idVer.hasSubmittedIdentity ? 'PENDING' : 'NOT_SUBMITTED',
          retentionStatus: 'ACTIVE',
          remarks: '',
        },
        privacySettings: {
          showCity: true,
          showEmail: false,
          showPhone: false,
          showAcademyAffiliations: true,
          allowPublicSearch: true,
        },
        linkedAcademyIds: [],
        approvalStatus: instantApprove ? 'APPROVED' : 'PENDING_APPROVAL',
        approvalCycle: instantApprove ? 1 : 0,
        submittedAt: now,
        approvedAt: instantApprove ? now : null,
        reviewHistory: [
          {
            action: instantApprove ? 'AUTO_ISSUED' : 'SUBMITTED',
            status: instantApprove ? 'APPROVED' : 'PENDING_APPROVAL',
            remarks: instantApprove
              ? `Player ID ${allocated!.uniquePlayerId} issued automatically.${
                  idVer.hasSubmittedIdentity
                    ? ' Optional identity verification submitted for admin review.'
                    : ''
                }`
              : 'Initial player registration submitted for admin verification.',
            actorId: req.user!._id,
            actorName: req.user!.name,
            createdAt: now,
          },
        ],
      });

      const createdSports = await PlayerSportProfile.insertMany(
        d.sports.map((s) => ({
          playerProfileId: created._id,
          userId: req.user!._id,
          ...s,
        }))
      );

      const createdAchievements = d.achievements.length
        ? await PlayerAchievement.insertMany(
            d.achievements.map((a) => ({
              playerProfileId: created._id,
              userId: req.user!._id,
              level: a.level,
              title: a.title,
              sportName: a.sportName,
              organizationOrTournament: a.organizationOrTournament,
              year: a.year,
              description: a.description,
              proofFileId: new mongoose.Types.ObjectId(a.proofFileId),
              proofFileName: a.proofFileName,
              proofMimeType: a.proofMimeType,
              verificationStatus: 'PENDING',
            }))
          )
        : [];

      await recordVerificationAudit({
        entityType: 'PLAYER_PROFILE',
        entityId: created._id.toString(),
        action: instantApprove ? 'PLAYER_ID_ISSUED' : 'SUBMITTED',
        actor: req.user!,
        previousStatus: 'NEW',
        newStatus: created.approvalStatus,
        remarks: instantApprove
          ? `Instant Player ID ${allocated!.uniquePlayerId} created (${d.sports.length} sport(s))`
          : `Player profile submitted (${d.sports.length} sport(s), ${d.achievements.length} achievement(s))`,
      });

      if (instantApprove && allocated) {
        await triggerApprovalCelebration({
          userId: req.user!._id.toString(),
          entityType: 'player',
          entityId: created._id.toString(),
          entityName: created.fullName,
          approvalCycle: 1,
          targetRoute: '/my-player-id',
          uniquePlayerId: allocated.uniquePlayerId,
        });

        await notifyUser({
          userId: req.user!._id,
          type: 'PLAYER_PROFILE_APPROVED',
          title: `Player ID Active · ${allocated.uniquePlayerId}`,
          message: `Your MaidanLive Player ID (${allocated.uniquePlayerId}) is ready!`,
          entityType: 'PlayerProfile',
          entityId: created._id.toString(),
          link: '/my-player-id',
          dedupeKey: `player-auto-${created._id.toString()}`,
          metadata: { uniquePlayerId: allocated.uniquePlayerId },
        });
      }

      if (idVer.hasSubmittedIdentity || createdAchievements.length > 0) {
        await notifyTournamentAdminsAndOrganizers({
          type: 'PLAYER_PROFILE_SUBMITTED',
          title: `Verification Docs Pending · ${d.fullName}`,
          message: `${d.fullName} (${allocated.uniquePlayerId}) uploaded verification document(s) for Verified Badge review.`,
          entityType: 'PlayerProfile',
          entityId: created._id.toString(),
          link: `/admin/player-registrations/${created._id.toString()}`,
          dedupeKeyPrefix: `player-reg-sub-${created._id.toString()}-${Date.now()}`,
        });
      }

      const pendingRequests: any[] = [];

      const outObj: any = created.toObject();
      delete outObj.identityVerification?.aadhaarEncrypted;
      delete outObj.identityVerification?.aadhaarHash;
      delete outObj.identityVerification?.identityDocFileId;

      res.status(201).json({
        profile: { ...outObj, id: created._id.toString() },
        sports: createdSports.map((s: any) => ({ ...s.toObject(), id: s._id.toString() })),
        achievements: createdAchievements.map((a: any) => ({
          ...a.toObject(),
          id: a._id.toString(),
        })),
        linkedAcademies: [],
        pendingConnectionRequests: pendingRequests.map((r: any) => ({
          id: r._id.toString(),
          academyId: String(r.academyId),
          direction: r.direction,
          status: r.status,
        })),
      });
    } catch (err) {
      console.error('[CreatePlayerProfile] Error:', err);
      res.status(500).json({ message: 'Failed to submit player registration.' });
    }
  }
);

router.put(
  '/player-profiles/me',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const existing: any = await PlayerProfile.findOne({ userId: req.user!._id }).select(
        '+identityVerification.aadhaarEncrypted +identityVerification.aadhaarHash +identityVerification.identityDocFileId'
      );
      if (!existing) {
        res.status(404).json({ message: 'Player registration profile not found.' });
        return;
      }

      const parsed = await parseAndValidatePlayerPayload(
        req.body,
        req.user!._id.toString(),
        true,
        existing
      );
      if ('error' in parsed && parsed.error) {
        res.status(400).json({ message: parsed.error });
        return;
      }
      const d = parsed.data!;
      const idVer = d.identityVerificationUpdate;

      const beforeProfileSnapshot = existing.toObject ? existing.toObject() : { ...existing };
      const [beforeSports, beforeAchievements] = await Promise.all([
        PlayerSportProfile.find({ playerProfileId: existing._id }).lean(),
        PlayerAchievement.find({ playerProfileId: existing._id }).lean(),
      ]);

      const wasRejectedOrNeedsInfo =
        existing.approvalStatus === 'REJECTED' ||
        existing.approvalStatus === 'ADDITIONAL_INFO_REQUIRED';

      existing.fullName = d.fullName;
      existing.profilePhotoUrl = d.profilePhotoUrl;
      existing.profilePhotoFileId = d.profilePhotoFileId;
      existing.dateOfBirth = d.dateOfBirth;
      existing.isMinor = d.isMinor;
      existing.gender = d.gender;
      existing.mobileNumber = d.mobileNumber;
      existing.email = d.email || existing.email;
      existing.city = d.city;
      existing.state = d.state;
      existing.country = d.country;
      existing.fullAddress = d.fullAddress;
      existing.emergencyContact = d.emergencyContact;
      existing.minorProtection = d.minorProtection;
      // Preserve approved/active linkedAcademyIds; newly selected academies queue pending connection requests below

      const prevIdStatus = existing.identityVerification?.status || 'NOT_SUBMITTED';
      const prevIdFileId = beforeProfileSnapshot?.identityVerification?.identityDocFileId
        ? String(beforeProfileSnapshot.identityVerification.identityDocFileId)
        : '';
      const nextIdFileId = idVer.identityDocFileId ? String(idVer.identityDocFileId) : '';
      const prevIdMethod = beforeProfileSnapshot?.identityVerification?.verificationMethod || 'NONE';
      const prevAltType = beforeProfileSnapshot?.identityVerification?.alternativeIdType || '';
      const prevAltMasked = beforeProfileSnapshot?.identityVerification?.alternativeIdMasked || '';
      const identityDocChanged = Boolean(
        prevIdFileId !== nextIdFileId ||
          Boolean(idVer.aadhaarPayload) ||
          (idVer.hasSubmittedIdentity &&
            (idVer.verificationMethod !== prevIdMethod ||
              (idVer.verificationMethod === 'ALTERNATIVE_GOV_ID' &&
                (idVer.alternativeIdType !== prevAltType ||
                  idVer.alternativeIdMasked !== prevAltMasked))))
      );

      existing.identityVerification = {
        ...existing.identityVerification,
        verificationMethod: idVer.verificationMethod,
        aadhaarMasked: idVer.hasSubmittedIdentity
          ? idVer.aadhaarPayload
            ? idVer.aadhaarPayload.masked
            : existing.identityVerification?.aadhaarMasked || ''
          : '',
        aadhaarEncrypted: idVer.hasSubmittedIdentity
          ? idVer.aadhaarPayload
            ? idVer.aadhaarPayload.encrypted
            : existing.identityVerification?.aadhaarEncrypted || ''
          : '',
        aadhaarHash: idVer.hasSubmittedIdentity
          ? idVer.aadhaarPayload
            ? idVer.aadhaarPayload.hash
            : existing.identityVerification?.aadhaarHash || ''
          : '',
        alternativeIdType: idVer.hasSubmittedIdentity ? idVer.alternativeIdType : '',
        alternativeIdMasked: idVer.hasSubmittedIdentity ? idVer.alternativeIdMasked : '',
        identityDocFileId: idVer.hasSubmittedIdentity ? idVer.identityDocFileId : null,
        identityDocName: idVer.hasSubmittedIdentity ? idVer.identityDocName : '',
        identityDocMimeType: idVer.hasSubmittedIdentity ? idVer.identityDocMimeType : '',
        consentAccepted: idVer.consentAccepted,
        consentAcceptedAt: idVer.consentAcceptedAt,
        status: idVer.hasSubmittedIdentity
          ? identityDocChanged
            ? 'PENDING'
            : prevIdStatus === 'NOT_SUBMITTED'
              ? 'PENDING'
              : prevIdStatus
          : 'NOT_SUBMITTED',
        verifiedBy: identityDocChanged ? null : existing.identityVerification?.verifiedBy || null,
        verifiedAt: identityDocChanged ? null : existing.identityVerification?.verifiedAt || null,
        remarks: identityDocChanged ? '' : existing.identityVerification?.remarks || '',
      };

      // Never pull an already-issued Player ID out of the directory on detail updates.
      if (wasRejectedOrNeedsInfo && !existing.uniquePlayerId) {
        existing.approvalStatus = 'PENDING_APPROVAL';
        existing.rejectionReason = '';
        existing.infoRequestReason = '';
        existing.submittedAt = new Date();
      } else if (!existing.uniquePlayerId) {
        const allocated = await allocateNextUniquePlayerId();
        existing.uniquePlayerId = allocated.uniquePlayerId;
        existing.uniquePlayerSeq = allocated.uniquePlayerSeq;
        existing.approvalStatus = 'APPROVED';
        existing.approvedAt = existing.approvedAt || new Date();
      }

      // Sync sport profiles
      await PlayerSportProfile.deleteMany({ playerProfileId: existing._id });
      const savedSports = await PlayerSportProfile.insertMany(
        d.sports.map((s) => ({
          playerProfileId: existing._id,
          userId: req.user!._id,
          ...s,
        }))
      );

      // Sync achievements safely: preserve VERIFIED status ONLY if title/level/sport/year/proof are unchanged!
      const existingAchMap = new Map<string, any>();
      for (const ea of beforeAchievements) existingAchMap.set(ea._id.toString(), ea);

      const keepIds = new Set<string>();
      const savedAchievements: any[] = [];
      let achievementDocChanged = false;

      for (const a of d.achievements) {
        const prev = a.id ? existingAchMap.get(a.id) : null;
        if (prev) {
          keepIds.add(prev._id.toString());
          const unchanged =
            prev.title === a.title &&
            prev.level === a.level &&
            prev.sportName === a.sportName &&
            Number(prev.year) === Number(a.year) &&
            String(prev.proofFileId) === String(a.proofFileId);
          if (!unchanged) {
            achievementDocChanged = true;
          }

          const updated = await PlayerAchievement.findByIdAndUpdate(
            prev._id,
            {
              $set: {
                level: a.level,
                title: a.title,
                sportName: a.sportName,
                organizationOrTournament: a.organizationOrTournament,
                year: a.year,
                description: a.description,
                proofFileId: new mongoose.Types.ObjectId(a.proofFileId),
                proofFileName: a.proofFileName,
                proofMimeType: a.proofMimeType,
                verificationStatus: unchanged ? prev.verificationStatus : 'PENDING',
                verificationRemarks: unchanged ? prev.verificationRemarks : '',
                verifiedAt: unchanged ? prev.verifiedAt : null,
                verifiedBy: unchanged ? prev.verifiedBy : null,
                verifiedByName: unchanged ? prev.verifiedByName : '',
              },
            },
            { new: true }
          ).lean();
          if (updated) savedAchievements.push(updated);
        } else {
          achievementDocChanged = true;
          const createdAch = await PlayerAchievement.create({
            playerProfileId: existing._id,
            userId: req.user!._id,
            level: a.level,
            title: a.title,
            sportName: a.sportName,
            organizationOrTournament: a.organizationOrTournament,
            year: a.year,
            description: a.description,
            proofFileId: new mongoose.Types.ObjectId(a.proofFileId),
            proofFileName: a.proofFileName,
            proofMimeType: a.proofMimeType,
            verificationStatus: 'PENDING',
          });
          keepIds.add(createdAch._id.toString());
          savedAchievements.push(createdAch.toObject());
        }
      }

      for (const ea of beforeAchievements) {
        if (!keepIds.has(ea._id.toString())) {
          achievementDocChanged = true;
          await PlayerAchievement.deleteOne({ _id: ea._id });
        }
      }

      const hasDocumentChanges = Boolean(identityDocChanged || achievementDocChanged);

      const changedFields = computePlayerUpdateDiffs({
        beforeProfile: beforeProfileSnapshot,
        afterProfile: existing.toObject ? existing.toObject() : { ...existing },
        beforeSports,
        afterSports: savedSports.map((s: any) => (s.toObject ? s.toObject() : s)),
        beforeAchievements,
        afterAchievements: savedAchievements,
      });

      if (changedFields.length > 0) {
        existing.lastUpdatedAt = new Date();
        // ONLY document changes require admin approval!
        // Non-document detail edits keep Player ID & badge untouched and are logged in audit history.
        if (hasDocumentChanges) {
          existing.lastUpdatedFields = changedFields;
          existing.hasUnverifiedUpdates = true;
        }
      }

      if (hasDocumentChanges || (wasRejectedOrNeedsInfo && !existing.uniquePlayerId)) {
        existing.reviewHistory.push({
          action: hasDocumentChanges ? 'DOCUMENTS_UPDATED' : 'RESUBMITTED',
          status: existing.approvalStatus,
          remarks:
            changedFields.length > 0
              ? `Updated ${changedFields.length} field(s) incl. verification docs: ${changedFields.map((f) => f.label).join(', ')}`.slice(0, 480)
              : 'Player updated verification documents for admin approval.',
          actorId: req.user!._id,
          actorName: req.user!.name,
          createdAt: new Date(),
        });
      }

      await existing.save();

      const prevPhotoUrl = String(beforeProfileSnapshot?.profilePhotoUrl || '').trim();
      const nextPhotoUrl = String(existing.profilePhotoUrl || '').trim();
      const prevPhotoFileId = beforeProfileSnapshot?.profilePhotoFileId
        ? String(beforeProfileSnapshot.profilePhotoFileId)
        : '';
      const nextPhotoFileId = existing.profilePhotoFileId
        ? String(existing.profilePhotoFileId)
        : '';
      if (prevPhotoUrl && prevPhotoUrl !== nextPhotoUrl) {
        void cleanupReplacedMediaUrl({
          prevUrl: prevPhotoUrl,
          nextUrl: nextPhotoUrl,
          resourceType: 'image',
        });
      }
      if (prevPhotoFileId && prevPhotoFileId !== nextPhotoFileId && mongoose.Types.ObjectId.isValid(prevPhotoFileId)) {
        void StoredFile.findById(prevPhotoFileId)
          .select('cloudinaryPublicId cloudinaryUrl')
          .lean()
          .then(async (oldStored: any) => {
            if (!oldStored) return;
            if (oldStored.cloudinaryPublicId || oldStored.cloudinaryUrl) {
              await deleteStoredCommunityMedia({
                url: oldStored.cloudinaryUrl || '',
                publicId: oldStored.cloudinaryPublicId || '',
                resourceType: 'image',
              }).catch(() => false);
            }
            await StoredFile.deleteOne({ _id: prevPhotoFileId }).catch(() => {});
          })
          .catch(() => {});
      }

      if (changedFields.length > 0) {
        const labelSummary = changedFields.map((f) => f.label).join(', ');
        await recordVerificationAudit({
          entityType: 'PLAYER_PROFILE',
          entityId: existing._id.toString(),
          action: hasDocumentChanges
            ? 'PLAYER_DOCUMENTS_UPDATED'
            : 'PLAYER_DETAILS_UPDATED',
          actor: req.user!,
          previousStatus: beforeProfileSnapshot.approvalStatus,
          newStatus: existing.approvalStatus,
          remarks: (
            hasDocumentChanges
              ? `Documents changed (${changedFields.length} field(s)) — sent for admin approval: ${labelSummary}`
              : `Details updated (${changedFields.length} field(s)) — no approval required: ${labelSummary}`
          ).slice(0, 480),
          metadata: {
            changedFields,
            changeType: hasDocumentChanges ? 'DOCUMENT_UPDATE' : 'DETAIL_EDIT',
            identityDocChanged,
            achievementDocChanged,
            requiresApproval: hasDocumentChanges,
          },
        });
      }

      if (hasDocumentChanges || (wasRejectedOrNeedsInfo && !existing.uniquePlayerId)) {
        await notifyTournamentAdminsAndOrganizers({
          type: 'PLAYER_PROFILE_SUBMITTED',
          title: `Verification Docs Updated · ${existing.fullName}`,
          message: `${existing.fullName} updated verification document(s) requiring admin approval.`,
          entityType: 'PlayerProfile',
          entityId: existing._id.toString(),
          link: `/admin/player-registrations/${existing._id.toString()}`,
          dedupeKeyPrefix: `player-reg-upd-${existing._id.toString()}-${Date.now()}`,
        });
      }

      const pendingRequests: any[] = [];

      const updatedLinkedAcademies = await resolvePlayerLinkedAcademies(existing, false);

      const verifiedProofCount = savedAchievements.filter(
        (a: any) => a.verificationStatus === 'VERIFIED' && Boolean(a.proofFileId)
      ).length;
      const hasVerificationBadge = computeHasVerificationBadge(existing, verifiedProofCount);

      const outObj: any = existing.toObject();
      delete outObj.identityVerification?.aadhaarEncrypted;
      delete outObj.identityVerification?.aadhaarHash;
      delete outObj.identityVerification?.identityDocFileId;

      res.json({
        profile: { ...outObj, id: existing._id.toString(), hasVerificationBadge },
        sports: savedSports.map((s: any) => ({ ...s.toObject(), id: s._id.toString() })),
        achievements: savedAchievements.map((a: any) => ({ ...a, id: a._id.toString() })),
        linkedAcademies: updatedLinkedAcademies,
        pendingConnectionRequests: pendingRequests.map((r: any) => ({
          id: r._id.toString(),
          academyId: String(r.academyId),
          status: r.status,
        })),
      });
    } catch (err) {
      console.error('[UpdatePlayerProfile] Error:', err);
      res.status(500).json({ message: 'Failed to update player profile.' });
    }
  }
);

router.patch(
  '/player-profiles/me/privacy',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const profile = await PlayerProfile.findOne({ userId: req.user!._id });
      if (!profile) {
        res.status(404).json({ message: 'Player profile not found.' });
        return;
      }

      const nextPrivacy = {
        showCity:
          req.body?.showCity !== undefined
            ? Boolean(req.body.showCity)
            : profile.privacySettings?.showCity ?? true,
        showEmail: profile.isMinor
          ? false
          : req.body?.showEmail !== undefined
            ? Boolean(req.body.showEmail)
            : Boolean(profile.privacySettings?.showEmail),
        showPhone: profile.isMinor
          ? false
          : req.body?.showPhone !== undefined
            ? Boolean(req.body.showPhone)
            : Boolean(profile.privacySettings?.showPhone),
        showAcademyAffiliations:
          req.body?.showAcademyAffiliations !== undefined
            ? Boolean(req.body.showAcademyAffiliations)
            : profile.privacySettings?.showAcademyAffiliations ?? true,
        allowPublicSearch:
          req.body?.allowPublicSearch !== undefined
            ? Boolean(req.body.allowPublicSearch)
            : profile.privacySettings?.allowPublicSearch ?? true,
      };

      const prevPrivacy = { ...(profile.privacySettings || {}) };
      profile.privacySettings = nextPrivacy;
      await profile.save();

      const privacyDiffs: Array<{ field: string; label: string; category: string; before: string; after: string; updatedAt: string }> = [];
      const privacyTs = new Date().toISOString();
      const privacyLabels: Array<[keyof typeof nextPrivacy, string]> = [
        ['showCity', 'Show City'],
        ['showEmail', 'Show Email'],
        ['showPhone', 'Show Phone'],
        ['showAcademyAffiliations', 'Show Academy Affiliations'],
        ['allowPublicSearch', 'Allow Public Search'],
      ];
      for (const [k, label] of privacyLabels) {
        if (Boolean(prevPrivacy[k]) !== Boolean(nextPrivacy[k])) {
          privacyDiffs.push({
            field: `privacySettings.${k}`,
            label,
            category: 'Privacy',
            before: prevPrivacy[k] ? 'Yes' : 'No',
            after: nextPrivacy[k] ? 'Yes' : 'No',
            updatedAt: privacyTs,
          });
        }
      }
      if (privacyDiffs.length > 0) {
        await recordVerificationAudit({
          entityType: 'PLAYER_PROFILE',
          entityId: profile._id.toString(),
          action: 'PLAYER_DETAILS_UPDATED',
          actor: req.user!,
          previousStatus: profile.approvalStatus,
          newStatus: profile.approvalStatus,
          remarks: `Privacy updated (${privacyDiffs.map((d) => d.label).join(', ')}) — no approval required.`,
          metadata: { changedFields: privacyDiffs, changeType: 'DETAIL_EDIT', requiresApproval: false },
        });
      }

      res.json({ privacySettings: profile.privacySettings, isMinor: profile.isMinor });
    } catch (err) {
      console.error('[PlayerPrivacy] Error:', err);
      res.status(500).json({ message: 'Failed to update privacy settings.' });
    }
  }
);

router.patch(
  '/player-profiles/me/availability',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const profile = await PlayerProfile.findOne({ userId: req.user!._id });
      if (!profile) {
        res.status(404).json({ message: 'Player profile not found.' });
        return;
      }

      const rawStatus = String(req.body?.availabilityStatus || '').trim().toUpperCase();
      const allowedStatuses = ['NONE', 'OPEN_TO_JOIN', 'LOOKING_FOR_TRIALS'];
      if (!allowedStatuses.includes(rawStatus)) {
        res.status(400).json({
          message: 'Availability status must be NONE, OPEN_TO_JOIN, or LOOKING_FOR_TRIALS.',
        });
        return;
      }

      const prevStatus = profile.availabilityStatus || 'NONE';
      const prevNote = profile.availabilityNote || '';
      const nextStatus = rawStatus as 'NONE' | 'OPEN_TO_JOIN' | 'LOOKING_FOR_TRIALS';
      const nextNote =
        nextStatus === 'NONE'
          ? ''
          : sanitizeText(
              req.body?.availabilityNote !== undefined
                ? req.body.availabilityNote
                : profile.availabilityNote,
              160
            );

      profile.availabilityStatus = nextStatus;
      profile.availabilityNote = nextNote;
      await profile.save();

      const availDiffs: Array<{ field: string; label: string; category: string; before: string; after: string; updatedAt: string }> = [];
      const availTs = new Date().toISOString();
      if (prevStatus !== nextStatus) {
        availDiffs.push({
          field: 'availabilityStatus',
          label: 'Availability Status',
          category: 'Availability',
          before: prevStatus,
          after: nextStatus,
          updatedAt: availTs,
        });
      }
      if (prevNote !== nextNote) {
        availDiffs.push({
          field: 'availabilityNote',
          label: 'Availability Note',
          category: 'Availability',
          before: prevNote || '—',
          after: nextNote || '—',
          updatedAt: availTs,
        });
      }
      if (availDiffs.length > 0) {
        await recordVerificationAudit({
          entityType: 'PLAYER_PROFILE',
          entityId: profile._id.toString(),
          action: 'PLAYER_DETAILS_UPDATED',
          actor: req.user!,
          previousStatus: profile.approvalStatus,
          newStatus: profile.approvalStatus,
          remarks: `Availability updated (${availDiffs.map((d) => d.label).join(', ')}) — no approval required.`,
          metadata: { changedFields: availDiffs, changeType: 'DETAIL_EDIT', requiresApproval: false },
        });
      }

      res.json({
        availabilityStatus: profile.availabilityStatus,
        availabilityNote: profile.availabilityNote,
      });
    } catch (err) {
      console.error('[PlayerAvailability] Error:', err);
      res.status(500).json({ message: 'Failed to update player availability.' });
    }
  }
);

router.patch(
  '/player-profiles/me/photo',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const existing: any = await PlayerProfile.findOne({ userId: req.user!._id });
      if (!existing) {
        res.status(404).json({ message: 'Player profile not found.' });
        return;
      }

      const prevPhotoUrl = String(existing.profilePhotoUrl || '').trim();
      const prevPhotoFileId = existing.profilePhotoFileId ? String(existing.profilePhotoFileId) : '';

      const nextPhotoUrl = sanitizeImageUrl(req.body?.profilePhotoUrl || '');
      const rawFileId = String(req.body?.profilePhotoFileId || '').trim();
      const nextPhotoFileId =
        rawFileId && mongoose.Types.ObjectId.isValid(rawFileId)
          ? new mongoose.Types.ObjectId(rawFileId)
          : null;

      existing.profilePhotoUrl = nextPhotoUrl;
      existing.profilePhotoFileId = nextPhotoFileId;
      existing.lastUpdatedAt = new Date();
      await existing.save();

      if (prevPhotoUrl !== nextPhotoUrl) {
        await recordVerificationAudit({
          entityType: 'PLAYER_PROFILE',
          entityId: existing._id.toString(),
          action: 'PLAYER_DETAILS_UPDATED',
          actor: req.user!,
          previousStatus: existing.approvalStatus,
          newStatus: existing.approvalStatus,
          remarks: nextPhotoUrl
            ? 'Profile photo updated — no approval required.'
            : 'Profile photo removed — no approval required.',
          metadata: {
            changedFields: [
              {
                field: 'profilePhotoUrl',
                label: 'Profile Photo',
                category: 'Media',
                before: prevPhotoUrl ? 'Previous photo' : '—',
                after: nextPhotoUrl ? 'New photo uploaded' : 'Removed',
                updatedAt: new Date().toISOString(),
              },
            ],
            changeType: 'DETAIL_EDIT',
            requiresApproval: false,
          },
        });
      }

      if (prevPhotoUrl && prevPhotoUrl !== nextPhotoUrl) {
        void cleanupReplacedMediaUrl({
          prevUrl: prevPhotoUrl,
          nextUrl: nextPhotoUrl,
          resourceType: 'image',
        });
      }
      const nextFileIdStr = nextPhotoFileId ? nextPhotoFileId.toString() : '';
      if (prevPhotoFileId && prevPhotoFileId !== nextFileIdStr && mongoose.Types.ObjectId.isValid(prevPhotoFileId)) {
        void StoredFile.findById(prevPhotoFileId)
          .select('cloudinaryPublicId cloudinaryUrl')
          .lean()
          .then(async (oldStored: any) => {
            if (!oldStored) return;
            if (oldStored.cloudinaryPublicId || oldStored.cloudinaryUrl) {
              await deleteStoredCommunityMedia({
                url: oldStored.cloudinaryUrl || '',
                publicId: oldStored.cloudinaryPublicId || '',
                resourceType: 'image',
              }).catch(() => false);
            }
            await StoredFile.deleteOne({ _id: prevPhotoFileId }).catch(() => {});
          })
          .catch(() => {});
      }

      const outObj: any = existing.toObject ? existing.toObject() : { ...existing };
      delete outObj.identityVerification?.aadhaarEncrypted;
      delete outObj.identityVerification?.aadhaarHash;
      delete outObj.identityVerification?.identityDocFileId;

      res.json({
        profile: { ...outObj, id: existing._id.toString() },
      });
    } catch (err) {
      console.error('[UpdatePlayerPhoto] Error:', err);
      res.status(500).json({ message: 'Failed to save player photo.' });
    }
  }
);

router.post(
  '/player-profiles/me/identity-retention',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const profile: any = await PlayerProfile.findOne({ userId: req.user!._id }).select(
        '+identityVerification.aadhaarEncrypted +identityVerification.aadhaarHash +identityVerification.identityDocFileId'
      );
      if (!profile) {
        res.status(404).json({ message: 'Player profile not found.' });
        return;
      }

      const oldDocId = profile.identityVerification?.identityDocFileId;
      const oldDocName = profile.identityVerification?.identityDocName || '';
      profile.identityVerification.aadhaarEncrypted = '';
      profile.identityVerification.aadhaarHash = '';
      profile.identityVerification.identityDocFileId = null;
      profile.identityVerification.identityDocName = '';
      profile.identityVerification.status = 'NOT_SUBMITTED';
      profile.identityVerification.verifiedBy = null;
      profile.identityVerification.verifiedAt = null;
      profile.identityVerification.remarks = '';
      profile.identityVerification.retentionStatus = 'PURGED';
      profile.identityVerification.deletionRequestedAt = new Date();
      await profile.save();

      if (oldDocId) {
        await StoredFile.deleteOne({ _id: oldDocId }).catch(() => {});
      }

      await recordVerificationAudit({
        entityType: 'PLAYER_PROFILE',
        entityId: profile._id.toString(),
        action: 'IDENTITY_DATA_PURGED_BY_USER',
        actor: req.user!,
        previousStatus: 'ACTIVE',
        newStatus: 'PURGED',
        remarks: 'User removed identity document — verification badge deactivated until new ID document is uploaded and approved.',
        metadata: {
          changedFields: [
            {
              field: 'identityVerification.identityDocName',
              label: 'Identity Document File',
              category: 'Identity Verification',
              before: oldDocName || 'Uploaded ID',
              after: 'Removed',
              updatedAt: new Date().toISOString(),
            },
          ],
          changeType: 'DOCUMENT_UPDATE',
          requiresApproval: true,
        },
      });

      res.json({ ok: true, retentionStatus: 'PURGED' });
    } catch (err) {
      console.error('[PlayerIdentityRetention] Error:', err);
      res.status(500).json({ message: 'Failed to process identity data deletion.' });
    }
  }
);

router.delete(
  '/player-profiles/me',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const profile: any = await PlayerProfile.findOne({ userId: req.user!._id }).select(
        '+identityVerification.identityDocFileId'
      );
      if (!profile) {
        res.status(404).json({ message: 'Player profile not found.' });
        return;
      }

      // Check active captain obligations in ongoing/upcoming tournaments
      const captainMemberships = await TeamMembership.find({
        userId: req.user!._id,
        roleInTeam: 'CAPTAIN',
        status: 'APPROVED',
      })
        .select('teamId')
        .lean();
      const captainTeamIds = captainMemberships.map((m: any) => m.teamId).filter(Boolean);
      if (captainTeamIds.length > 0) {
        const activeRegs = await TournamentRegistration.find({
          teamId: { $in: captainTeamIds },
          status: { $in: ['PENDING', 'PENDING_REAPPROVAL', 'APPROVED'] },
        })
          .select('tournamentId')
          .lean();
        const activeTourIds = activeRegs.map((r: any) => r.tournamentId).filter(Boolean);
        if (activeTourIds.length > 0) {
          const activeTournament = await Tournament.findOne({
            _id: { $in: activeTourIds },
            status: { $in: ['UPCOMING', 'ONGOING'] },
          })
            .select('name status')
            .lean();
          if (activeTournament) {
            res.status(409).json({
              message: `You are currently Captain in active tournament "${activeTournament.name}". Please transfer captaincy before deleting your Player ID.`,
            });
            return;
          }
        }
      }

      // Permanently retire uniquePlayerId so it can never be reused
      const retiredUniquePlayerId = profile.uniquePlayerId || null;
      if (retiredUniquePlayerId) {
        await retireUniquePlayerId(retiredUniquePlayerId, profile.uniquePlayerSeq);
      }

      // Collect private stored files & photo assets to delete (historical PlayerMatchStat preserved!)
      const achievements = await PlayerAchievement.find({ playerProfileId: profile._id })
        .select('proofFileId')
        .lean();
      const docIdsToDelete: string[] = [];
      if (profile.identityVerification?.identityDocFileId) {
        docIdsToDelete.push(String(profile.identityVerification.identityDocFileId));
      }
      if (profile.profilePhotoFileId) {
        docIdsToDelete.push(String(profile.profilePhotoFileId));
      }
      for (const a of achievements as any[]) {
        if (a.proofFileId) docIdsToDelete.push(String(a.proofFileId));
      }

      if (profile.profilePhotoUrl) {
        void deleteStoredCommunityMedia({
          url: profile.profilePhotoUrl,
          resourceType: 'image',
        }).catch(() => false);
      }
      for (const fId of docIdsToDelete) {
        if (!mongoose.Types.ObjectId.isValid(fId)) continue;
        const sf: any = await StoredFile.findById(fId).select('cloudinaryPublicId cloudinaryUrl').lean();
        if (sf?.cloudinaryPublicId || sf?.cloudinaryUrl) {
          await deleteStoredCommunityMedia({
            url: sf.cloudinaryUrl || '',
            publicId: sf.cloudinaryPublicId || '',
            resourceType: 'image',
          }).catch(() => false);
        }
        await StoredFile.deleteOne({ _id: fId }).catch(() => {});
      }

      await Promise.all([
        PlayerSportProfile.deleteMany({ playerProfileId: profile._id }),
        PlayerAchievement.deleteMany({ playerProfileId: profile._id }),
        TeamMembership.updateMany(
          { playerProfileId: profile._id },
          { $set: { playerProfileId: null } }
        ),
      ]);

      await recordVerificationAudit({
        entityType: 'PLAYER_PROFILE',
        entityId: profile._id.toString(),
        action: 'PLAYER_PROFILE_DELETED_BY_USER',
        actor: req.user!,
        previousStatus: profile.approvalStatus,
        newStatus: 'DELETED',
        remarks: `Player deleted profile cleanly; historical match stats preserved; ID ${
          retiredUniquePlayerId || 'N/A'
        } retired.`,
      });

      await PlayerProfile.deleteOne({ _id: profile._id });

      res.json({
        ok: true,
        retiredUniquePlayerId,
        message: 'Your Player ID and profile have been safely deleted. Historical match scorecards are preserved.',
      });
    } catch (err) {
      console.error('[DeletePlayerProfile] Error:', err);
      res.status(500).json({ message: 'Failed to delete player profile.' });
    }
  }
);

router.get(
  '/player-profiles/achievements/:achievementId/proof',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { achievementId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(achievementId)) {
        res.status(400).json({ message: 'Invalid achievement ID.' });
        return;
      }

      const ach: any = await PlayerAchievement.findById(achievementId).lean();
      if (!ach) {
        res.status(404).json({ message: 'Achievement not found.' });
        return;
      }

      // Support either bearer auth or short-lived HMAC token for inline browser preview
      let viewerUser = req.user;
      const docToken = String(req.query.docToken || '').trim();
      if (!viewerUser && docToken) {
        const parsed = verifyIdentityDocAccessToken(docToken);
        if (
          parsed &&
          parsed.entityType === 'PLAYER_ACHIEVEMENT' &&
          parsed.entityId === achievementId &&
          parsed.fileId === String(ach.proofFileId)
        ) {
          const file: any = await StoredFile.findById(ach.proofFileId).select('+dataBase64').lean();
          if (!file || !file.dataBase64) {
            res.status(404).json({ message: 'Proof file not found.' });
            return;
          }
          sendStoredBinary(res, file, req.query.download === '1');
          return;
        }
      }

      if (!viewerUser) {
        res.status(401).json({ message: 'Authentication required to view achievement proof.' });
        return;
      }

      const isOwner = ach.userId?.toString() === viewerUser._id.toString();
      const isAdmin = req.authPortal === 'admin' && (await canVerifyPlayers(viewerUser));
      if (!isOwner && !isAdmin) {
        res.status(403).json({ message: 'Forbidden: Only the player or verifying admin can access proof files.' });
        return;
      }

      const file: any = await StoredFile.findById(ach.proofFileId).select('+dataBase64').lean();
      if (!file || !file.dataBase64) {
        res.status(404).json({ message: 'Proof file not found.' });
        return;
      }

      if (isAdmin && !isOwner) {
        await recordVerificationAudit({
          entityType: 'RESTRICTED_DOC',
          entityId: ach._id.toString(),
          action: 'VIEW_ACHIEVEMENT_PROOF',
          actor: viewerUser,
          remarks: `Viewed achievement proof for "${ach.title}"`,
        });
      }

      sendStoredBinary(res, file, req.query.download === '1');
    } catch (err) {
      console.error('[AchievementProof] Fetch error:', err);
      res.status(500).json({ message: 'Failed to retrieve achievement proof.' });
    }
  }
);

// ==================== PUBLIC PLAYER DIRECTORY & PROFILE ====================

router.get(
  '/player-profiles/public',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const search = String(req.query.search || '').trim().toLowerCase();
      const sport = String(req.query.sport || '').trim().toLowerCase();
      const city = String(req.query.city || '').trim().toLowerCase();
      const state = String(req.query.state || '').trim().toLowerCase();
      const availability = String(req.query.availability || '').trim().toUpperCase();
      const verifiedOnly =
        String(req.query.verifiedOnly || '').trim().toLowerCase() === 'true' ||
        String(req.query.verifiedOnly || '').trim() === '1';
      const page = Math.max(1, Number(req.query.page || 1));
      const limit = Math.min(48, Math.max(1, Number(req.query.limit || 20)));

      const viewerUid = req.user?._id ? String(req.user._id) : '';
      // Every created Player ID is immediately visible in the directory without waiting for admin approval.
      const activeProfiles: any[] = await PlayerProfile.find({
        uniquePlayerId: { $nin: [null, ''] },
        approvalStatus: { $nin: ['REJECTED', 'UNDER_REVIEW'] },
      })
        .select('+identityVerification.identityDocFileId')
        .sort({ approvedAt: -1, createdAt: -1 })
        .lean();

      const allSearchableProfiles = activeProfiles.filter(
        (p) =>
          p.privacySettings?.allowPublicSearch !== false &&
          Boolean(p.uniquePlayerId)
      );

      if (allSearchableProfiles.length === 0) {
        res.json({
          players: [],
          total: 0,
          allProfilesTotal: 0,
          verifiedTotal: 0,
          selfInAllProfilesTotal: false,
          selfInVerifiedTotal: false,
          page,
          totalPages: 1,
        });
        return;
      }

      const profileIds = allSearchableProfiles.map((p) => p._id);
      const [allSports, allVerifiedAchievements] = await Promise.all([
        PlayerSportProfile.find({ playerProfileId: { $in: profileIds } }).lean(),
        PlayerAchievement.find({
          playerProfileId: { $in: profileIds },
          verificationStatus: 'VERIFIED',
          proofFileId: { $ne: null },
        }).lean(),
      ]);

      const sportsByProfile = new Map<string, any[]>();
      for (const s of allSports) {
        const k = String(s.playerProfileId);
        const arr = sportsByProfile.get(k) || [];
        arr.push(s);
        sportsByProfile.set(k, arr);
      }

      const achByProfile = new Map<string, any[]>();
      for (const a of allVerifiedAchievements) {
        const k = String(a.playerProfileId);
        const arr = achByProfile.get(k) || [];
        arr.push(a);
        achByProfile.set(k, arr);
      }

      const badgeMap = new Map<string, boolean>();
      let verifiedTotal = 0;
      let selfInAllProfilesTotal = false;
      let selfInVerifiedTotal = false;
      for (const p of allSearchableProfiles) {
        const k = String(p._id);
        const verifiedProofCount = (achByProfile.get(k) || []).length;
        const hasBadge = computeHasVerificationBadge(p, verifiedProofCount);
        badgeMap.set(k, hasBadge);
        if (hasBadge) verifiedTotal += 1;
        if (viewerUid && String(p.userId || '') === viewerUid) {
          selfInAllProfilesTotal = true;
          if (hasBadge) selfInVerifiedTotal = true;
        }
      }

      const allProfilesTotal = allSearchableProfiles.length;

      const othersSearchable = allSearchableProfiles.filter(
        (p) => !viewerUid || String(p.userId || '') !== viewerUid
      );

      const filtered = othersSearchable.filter((p) => {
        const k = String(p._id);
        if (verifiedOnly && !badgeMap.get(k)) {
          return false;
        }
        const pSports = sportsByProfile.get(k) || [];
        if (sport && !pSports.some((s) => String(s.sportName || '').toLowerCase() === sport)) {
          return false;
        }
        if (city && !String(p.city || '').toLowerCase().includes(city)) {
          return false;
        }
        if (state && !String(p.state || '').toLowerCase().includes(state)) {
          return false;
        }
        if (availability && availability !== 'ALL') {
          if (availability === 'AVAILABLE') {
            if (!p.availabilityStatus || p.availabilityStatus === 'NONE') return false;
          } else if (String(p.availabilityStatus || 'NONE').toUpperCase() !== availability) {
            return false;
          }
        }
        if (search) {
          const hay = [
            p.fullName,
            p.uniquePlayerId,
            p.city,
            p.state,
            ...pSports.map((s) => `${s.sportName} ${s.playingRole} ${s.playingPosition}`),
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const slice = filtered.slice((page - 1) * limit, page * limit);

      const players = slice.map((p) => {
        const verifiedList = achByProfile.get(String(p._id)) || [];
        return sanitizePublicPlayerProfile(
          p,
          sportsByProfile.get(String(p._id)) || [],
          verifiedList,
          [],
          { verifiedAchievementProofCount: verifiedList.length }
        );
      });

      res.json({
        players,
        total,
        allProfilesTotal,
        verifiedTotal,
        selfInAllProfilesTotal,
        selfInVerifiedTotal,
        page,
        totalPages,
      });
    } catch (err) {
      console.error('[PublicPlayerDirectory] Error:', err);
      res.status(500).json({ message: 'Failed to load player directory.' });
    }
  }
);

router.get(
  '/player-profiles/public/:identifier',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const rawId = decodeURIComponent(String(req.params.identifier || '').trim());
      if (!rawId) {
        res.status(400).json({ message: 'Player identifier required.' });
        return;
      }

      let profile: any = null;
      if (/^(?:MLP|ML-PLY)-\d+$/i.test(rawId)) {
        profile = await PlayerProfile.findOne({ uniquePlayerId: rawId.toUpperCase() })
          .select('+identityVerification.identityDocFileId')
          .lean();
      } else if (mongoose.Types.ObjectId.isValid(rawId)) {
        profile = await PlayerProfile.findById(rawId)
          .select('+identityVerification.identityDocFileId')
          .lean();
      } else {
        profile = await PlayerProfile.findOne({ uniquePlayerId: rawId })
          .select('+identityVerification.identityDocFileId')
          .lean();
      }

      if (
        !profile ||
        profile.approvalStatus === 'REJECTED' ||
        profile.approvalStatus === 'UNDER_REVIEW' ||
        !profile.uniquePlayerId
      ) {
        res.status(404).json({ message: 'Player profile not found.' });
        return;
      }

      const [sports, verifiedAchievements, linkedAcademies, cardStats] = await Promise.all([
        PlayerSportProfile.find({ playerProfileId: profile._id }).sort({ createdAt: 1 }).lean(),
        PlayerAchievement.find({
          playerProfileId: profile._id,
          verificationStatus: 'VERIFIED',
        })
          .sort({ year: -1 })
          .lean(),
        resolvePlayerLinkedAcademies(profile, true),
        computePlayerCardStats(profile),
      ]);

      const verifiedAchievementProofCount = (verifiedAchievements as any[]).filter((a) =>
        Boolean(a?.proofFileId)
      ).length;

      let followersCount = 0;
      let followStatus: 'NONE' | 'PENDING' | 'ACCEPTED' = 'NONE';
      let linkedUsername = '';
      if (profile.userId) {
        const [fCount, myFollow, linkedUser] = await Promise.all([
          UserFollow.countDocuments({ followingUserId: profile.userId, status: 'ACCEPTED' }),
          req.user?._id
            ? UserFollow.findOne({
                followerUserId: req.user._id,
                followingUserId: profile.userId,
              })
                .select('status')
                .lean()
            : Promise.resolve(null),
          User.findById(profile.userId)
            .select('username')
            .lean()
            .catch(() => null),
        ]);
        followersCount = Number(fCount || 0);
        if (myFollow?.status === 'ACCEPTED' || myFollow?.status === 'PENDING') {
          followStatus = myFollow.status;
        }
        linkedUsername = String((linkedUser as any)?.username || '');
      }

      res.json({
        player: sanitizePublicPlayerProfile(
          profile,
          sports,
          verifiedAchievements,
          linkedAcademies,
          {
            cardStats,
            followersCount,
            followStatus,
            verifiedAchievementProofCount,
            username: linkedUsername || undefined,
          }
        ),
      });
    } catch (err) {
      console.error('[PublicPlayerDetail] Error:', err);
      res.status(500).json({ message: 'Failed to load verified player profile.' });
    }
  }
);

router.get('/player-profiles/public/:identifier/card-stats', async (req: Request, res: Response) => {
  try {
    const rawId = decodeURIComponent(String(req.params.identifier || '').trim());
    let profile: any = null;
    if (/^(?:MLP|ML-PLY)-\d+$/i.test(rawId)) {
      profile = await PlayerProfile.findOne({ uniquePlayerId: rawId.toUpperCase() }).lean();
    } else if (mongoose.Types.ObjectId.isValid(rawId)) {
      profile = await PlayerProfile.findById(rawId).lean();
    } else {
      profile = await PlayerProfile.findOne({ uniquePlayerId: rawId }).lean();
    }
    if (
      !profile ||
      profile.approvalStatus === 'REJECTED' ||
      profile.approvalStatus === 'UNDER_REVIEW' ||
      !profile.uniquePlayerId
    ) {
      res.status(404).json({ message: 'Player profile not found.' });
      return;
    }
    const cardStats = await computePlayerCardStats(profile);
    res.json({ cardStats });
  } catch (err) {
    console.error('[PublicPlayerCardStats] Error:', err);
    res.status(500).json({ message: 'Failed to compute player card stats.' });
  }
});

// ==================== ADMIN PLAYER & ACHIEVEMENT VERIFICATION ====================

router.get(
  '/admin/player-profiles',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!(await canVerifyPlayers(req.user))) {
        res.status(403).json({ message: 'Forbidden: Player verification permission required.' });
        return;
      }

      const statusFilter = String(req.query.status || 'ALL').toUpperCase();
      const search = String(req.query.search || '').trim().toLowerCase();

      const profiles: any[] = await PlayerProfile.find({})
        .select('+identityVerification.identityDocFileId')
        .sort({ submittedAt: -1, createdAt: -1 })
        .lean();

      const profileIds = profiles.map((p) => p._id);
      const [allSports, allAchievements] = await Promise.all([
        profileIds.length ? PlayerSportProfile.find({ playerProfileId: { $in: profileIds } }).lean() : Promise.resolve([]),
        profileIds.length ? PlayerAchievement.find({ playerProfileId: { $in: profileIds } }).lean() : Promise.resolve([]),
      ]);

      const sportsMap = new Map<string, any[]>();
      for (const s of allSports) {
        const k = String(s.playerProfileId);
        const arr = sportsMap.get(k) || [];
        arr.push(s);
        sportsMap.set(k, arr);
      }

      const achMap = new Map<string, any[]>();
      for (const a of allAchievements) {
        const k = String(a.playerProfileId);
        const arr = achMap.get(k) || [];
        arr.push(a);
        achMap.set(k, arr);
      }

      const counts = {
        all: profiles.length,
        pending: 0,
        approved: 0,
        verifiedBadge: 0,
        rejected: 0,
        infoRequired: 0,
      };
      const isPendingDocQueue = (p: any, achs: any[]) => {
        const hasIdentityDoc = hasUploadedIdentityDocument(p);
        const hasAchievementCertificate = achs.some((a) => Boolean(a.proofFileId));
        if (!hasIdentityDoc || !hasAchievementCertificate) {
          return false;
        }
        return (
          ['PENDING_APPROVAL', 'VERIFICATION_PENDING', 'UNDER_REVIEW'].includes(p.approvalStatus) ||
          p.identityVerification?.status === 'PENDING' ||
          achs.some((a) => Boolean(a.proofFileId) && a.verificationStatus === 'PENDING') ||
          Boolean(p.hasUnverifiedUpdates)
        );
      };

      for (const p of profiles) {
        const achs = achMap.get(String(p._id)) || [];
        const verifiedProofCount = achs.filter(
          (a) => a.verificationStatus === 'VERIFIED' && Boolean(a.proofFileId)
        ).length;
        if (isPendingDocQueue(p, achs)) {
          counts.pending += 1;
        }
        if (computeHasVerificationBadge(p, verifiedProofCount)) {
          counts.verifiedBadge += 1;
        }
        if (p.approvalStatus === 'APPROVED') {
          counts.approved += 1;
        } else if (p.approvalStatus === 'REJECTED') {
          counts.rejected += 1;
        } else if (p.approvalStatus === 'ADDITIONAL_INFO_REQUIRED') {
          counts.infoRequired += 1;
        }
      }

      const filtered = profiles.filter((p) => {
        const achs = achMap.get(String(p._id)) || [];
        if (statusFilter === 'PENDING' && !isPendingDocQueue(p, achs)) {
          return false;
        }
        if (statusFilter === 'VERIFIED_BADGE') {
          const verifiedProofCount = achs.filter(
            (a) => a.verificationStatus === 'VERIFIED' && Boolean(a.proofFileId)
          ).length;
          if (!computeHasVerificationBadge(p, verifiedProofCount)) return false;
        }
        if (statusFilter === 'APPROVED' && p.approvalStatus !== 'APPROVED') return false;
        if (statusFilter === 'REJECTED' && p.approvalStatus !== 'REJECTED') return false;
        if (statusFilter === 'INFO_REQUIRED' && p.approvalStatus !== 'ADDITIONAL_INFO_REQUIRED') {
          return false;
        }
        if (search) {
          const sports = sportsMap.get(String(p._id)) || [];
          const hay = [
            p.fullName,
            p.uniquePlayerId,
            p.city,
            p.state,
            p.mobileNumber,
            p.email,
            ...sports.map((s) => s.sportName),
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      const items = filtered.map((p) => {
        const sports = sportsMap.get(String(p._id)) || [];
        const achs = achMap.get(String(p._id)) || [];
        const hasIdentityDoc = hasUploadedIdentityDocument(p);
        const verifiedProofCount = achs.filter(
          (a) => a.verificationStatus === 'VERIFIED' && Boolean(a.proofFileId)
        ).length;
        const hasVerificationBadge = computeHasVerificationBadge(p, verifiedProofCount);
        return {
          id: p._id.toString(),
          userId: p.userId?.toString() || '',
          uniquePlayerId: p.uniquePlayerId || null,
          fullName: p.fullName,
          profilePhotoUrl: p.profilePhotoUrl || '',
          gender: p.gender,
          isMinor: Boolean(p.isMinor),
          mobileNumber: p.mobileNumber,
          email: p.email,
          city: p.city,
          state: p.state,
          country: p.country,
          approvalStatus: p.approvalStatus,
          identityVerificationStatus: p.identityVerification?.status || 'NOT_SUBMITTED',
          hasIdentityDoc,
          hasAchievementCertificate: achs.some((a) => Boolean(a.proofFileId)),
          hasVerifiedAchievementCert: verifiedProofCount > 0,
          hasVerificationBadge,
          hasUnverifiedUpdates: Boolean(p.hasUnverifiedUpdates),
          lastUpdatedFieldsCount: Array.isArray(p.lastUpdatedFields) ? p.lastUpdatedFields.length : 0,
          lastUpdatedAt: p.lastUpdatedAt || null,
          submittedAt: p.submittedAt || p.createdAt,
          approvedAt: p.approvedAt || null,
          aadhaarMasked: p.identityVerification?.aadhaarMasked || '',
          verificationMethod: p.identityVerification?.verificationMethod || 'NONE',
          sports: sports.map((s) => s.sportName),
          achievementsSummary: {
            total: achs.length,
            pending: achs.filter((a) => a.verificationStatus === 'PENDING').length,
            verified: verifiedProofCount,
          },
        };
      });

      res.json({ profiles: items, counts });
    } catch (err) {
      console.error('[AdminPlayerProfiles] Error:', err);
      res.status(500).json({ message: 'Failed to load player registrations.' });
    }
  }
);

router.get(
  '/admin/player-profiles/:id',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!(await canVerifyPlayers(req.user))) {
        res.status(403).json({ message: 'Forbidden: Player verification permission required.' });
        return;
      }
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid player profile ID.' });
        return;
      }

      const profile: any = await PlayerProfile.findById(id)
        .select('+identityVerification.identityDocFileId')
        .lean();
      if (!profile) {
        res.status(404).json({ message: 'Player registration not found.' });
        return;
      }

      const [sports, achievements] = await Promise.all([
        PlayerSportProfile.find({ playerProfileId: profile._id }).sort({ createdAt: 1 }).lean(),
        PlayerAchievement.find({ playerProfileId: profile._id }).sort({ year: -1 }).lean(),
      ]);

      const achIdStrings = (achievements as any[]).map((a) => String(a._id));
      const auditLogs = await VerificationAuditLog.find({
        $or: [
          {
            entityId: profile._id.toString(),
            entityType: { $in: ['PLAYER_PROFILE', 'RESTRICTED_DOC'] },
          },
          ...(achIdStrings.length
            ? [{ entityType: 'PLAYER_ACHIEVEMENT', entityId: { $in: achIdStrings } }]
            : []),
        ],
      } as any)
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

      const verifiedProofCount = (achievements as any[]).filter(
        (a) => a.verificationStatus === 'VERIFIED' && Boolean(a.proofFileId)
      ).length;
      const hasVerificationBadge = computeHasVerificationBadge(profile, verifiedProofCount);

      const safeProfile = {
        ...profile,
        id: profile._id.toString(),
        hasVerificationBadge,
        hasVerifiedAchievementCertificate: verifiedProofCount > 0,
        identityVerification: {
          verificationMethod: profile.identityVerification?.verificationMethod || 'NONE',
          aadhaarMasked: profile.identityVerification?.aadhaarMasked || '',
          alternativeIdType: profile.identityVerification?.alternativeIdType || '',
          alternativeIdMasked: profile.identityVerification?.alternativeIdMasked || '',
          hasIdentityDoc: Boolean(profile.identityVerification?.identityDocFileId),
          identityDocName: profile.identityVerification?.identityDocName || '',
          identityDocMimeType: profile.identityVerification?.identityDocMimeType || '',
          consentAccepted: Boolean(profile.identityVerification?.consentAccepted),
          consentAcceptedAt: profile.identityVerification?.consentAcceptedAt || null,
          status: profile.identityVerification?.status || 'NOT_SUBMITTED',
          retentionStatus: profile.identityVerification?.retentionStatus || 'ACTIVE',
          remarks: profile.identityVerification?.remarks || '',
        },
      };

      res.json({
        profile: safeProfile,
        sports: sports.map((s: any) => ({ ...s, id: s._id.toString() })),
        achievements: achievements.map((a: any) => ({ ...a, id: a._id.toString() })),
        auditLogs: auditLogs.map((l: any) => ({ ...l, id: l._id.toString() })),
      });
    } catch (err) {
      console.error('[AdminPlayerProfileDetail] Error:', err);
      res.status(500).json({ message: 'Failed to load player registration details.' });
    }
  }
);

router.post(
  '/admin/player-profiles/:id/identity-doc-token',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!(await canVerifyPlayers(req.user))) {
        res.status(403).json({ message: 'Forbidden: Player verification permission required.' });
        return;
      }
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid player profile ID.' });
        return;
      }
      const profile: any = await PlayerProfile.findById(id)
        .select('+identityVerification.identityDocFileId')
        .lean();
      if (!profile || !profile.identityVerification?.identityDocFileId) {
        res.status(404).json({ message: 'Identity document not available.' });
        return;
      }

      const issued = createIdentityDocAccessToken({
        fileId: profile.identityVerification.identityDocFileId.toString(),
        viewerId: req.user!._id.toString(),
        entityType: 'PLAYER_PROFILE',
        entityId: id,
        ttlSeconds: 180,
      });

      res.json({
        url: `/api/admin/player-profiles/${id}/identity-doc?docToken=${encodeURIComponent(issued.token)}`,
        expiresAt: issued.expiresAt,
      });
    } catch (err) {
      console.error('[AdminPlayerDocToken] Error:', err);
      res.status(500).json({ message: 'Failed to generate identity document preview link.' });
    }
  }
);

router.get(
  '/admin/player-profiles/:id/identity-doc',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid player profile ID.' });
        return;
      }
      const profile: any = await PlayerProfile.findById(id)
        .select('+identityVerification.identityDocFileId')
        .lean();
      if (!profile || !profile.identityVerification?.identityDocFileId) {
        res.status(404).json({ message: 'Identity document not found.' });
        return;
      }

      const fileId = profile.identityVerification.identityDocFileId.toString();
      let actor: any = null;

      const docToken = String(req.query.docToken || '').trim();
      if (docToken) {
        const verified = verifyIdentityDocAccessToken(docToken);
        if (
          verified &&
          verified.entityType === 'PLAYER_PROFILE' &&
          verified.entityId === id &&
          verified.fileId === fileId
        ) {
          actor = { _id: new mongoose.Types.ObjectId(verified.viewerId), name: 'Verified Admin', role: 'ADMIN' };
        }
      }

      if (!actor) {
        if (!req.user) {
          res.status(401).json({ message: 'Authentication required.' });
          return;
        }
        const isAdmin = req.authPortal === 'admin' && (await canVerifyPlayers(req.user));
        const isOwner = profile.userId?.toString() === req.user._id.toString();
        if (!isAdmin && !isOwner) {
          res.status(403).json({ message: 'Forbidden: Unauthorized access to identity verification document.' });
          return;
        }
        actor = req.user;
      }

      const file: any = await StoredFile.findById(fileId).select('+dataBase64').lean();
      if (!file || !file.dataBase64) {
        res.status(404).json({ message: 'Stored document data not found.' });
        return;
      }

      await recordVerificationAudit({
        entityType: 'RESTRICTED_DOC',
        entityId: id,
        action: 'VIEW_PLAYER_IDENTITY_DOC',
        actor,
        remarks: `Restricted identity document accessed for player ${profile.fullName}`,
      });

      sendStoredBinary(res, file, req.query.download === '1');
    } catch (err) {
      console.error('[AdminPlayerIdentityDoc] Error:', err);
      res.status(500).json({ message: 'Failed to retrieve identity document.' });
    }
  }
);

router.post(
  '/admin/player-profiles/:id/review',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!(await canVerifyPlayers(req.user))) {
        res.status(403).json({ message: 'Forbidden: Player verification permission required.' });
        return;
      }

      const { id } = req.params;
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid player profile ID.' });
        return;
      }

      const decision = String(req.body?.decision || '').toUpperCase();
      if (!['APPROVE', 'REJECT', 'REQUEST_INFO', 'UNDER_REVIEW'].includes(decision)) {
        res.status(400).json({
          message: 'Decision must be APPROVE, REJECT, REQUEST_INFO, or UNDER_REVIEW.',
        });
        return;
      }

      const remarks = sanitizeText(req.body?.remarks || req.body?.reason, 500);
      if ((decision === 'REJECT' || decision === 'REQUEST_INFO') && !remarks) {
        res.status(400).json({ message: 'Please provide remarks explaining the decision.' });
        return;
      }

      const profile = await PlayerProfile.findById(id).select('+identityVerification.identityDocFileId');
      if (!profile) {
        res.status(404).json({ message: 'Player registration not found.' });
        return;
      }

      const policy = await getPlayerRegistrationPolicy();
      const previousStatus = profile.approvalStatus;
      const previousIdentityStatus = profile.identityVerification?.status || 'NOT_SUBMITTED';
      const keepActiveInstantId =
        previousStatus === 'APPROVED' &&
        !policy.requirePlayerAdminApproval &&
        Boolean(profile.uniquePlayerId);
      const verifiedDiffs = Array.isArray(profile.lastUpdatedFields)
        ? profile.lastUpdatedFields
        : [];
      let identityJustVerified = false;
      const hadBadgeBefore = computeHasVerificationBadge(
        profile,
        await PlayerAchievement.countDocuments({
          playerProfileId: profile._id,
          verificationStatus: 'VERIFIED',
          proofFileId: { $ne: null },
        })
      );

      if (decision === 'APPROVE') {
        if (!profile.uniquePlayerId) {
          const allocated = await allocateNextUniquePlayerId();
          profile.uniquePlayerId = allocated.uniquePlayerId;
          profile.uniquePlayerSeq = allocated.uniquePlayerSeq;
        }
        profile.approvalStatus = 'APPROVED';
        profile.approvedAt = profile.approvedAt || new Date();
        profile.rejectionReason = '';
        profile.infoRequestReason = '';
        profile.adminRemarks = remarks || profile.adminRemarks || '';
        const hasSubmittedIdDoc = hasUploadedIdentityDocument(profile);
        if (hasSubmittedIdDoc) {
          identityJustVerified = previousIdentityStatus !== 'VERIFIED';
          profile.identityVerification.status = 'VERIFIED';
          profile.identityVerification.verifiedBy = req.user!._id as mongoose.Types.ObjectId;
          profile.identityVerification.verifiedAt = new Date();
        }
        const pendingAchCount = await PlayerAchievement.countDocuments({
          playerProfileId: profile._id,
          verificationStatus: 'PENDING',
        });
        if (pendingAchCount === 0) {
          profile.hasUnverifiedUpdates = false;
          profile.lastUpdatedFields = [];
          profile.lastUpdatedAt = null;
        }
        if (previousStatus !== 'APPROVED') {
          profile.approvalCycle = Number(profile.approvalCycle || 0) + 1;
        }
      } else if (decision === 'REJECT') {
        if (!keepActiveInstantId) {
          profile.approvalStatus = 'REJECTED';
        }
        profile.rejectionReason = remarks;
        profile.adminRemarks = remarks;
        profile.identityVerification.status = 'REJECTED';
        profile.identityVerification.verifiedBy = null;
        profile.identityVerification.verifiedAt = null;
        profile.identityVerification.remarks = remarks;
      } else if (decision === 'REQUEST_INFO') {
        if (!keepActiveInstantId) {
          profile.approvalStatus = 'ADDITIONAL_INFO_REQUIRED';
        }
        profile.infoRequestReason = remarks;
        profile.adminRemarks = remarks;
        profile.identityVerification.status = 'INFO_REQUIRED';
        profile.identityVerification.verifiedBy = null;
        profile.identityVerification.verifiedAt = null;
        profile.identityVerification.remarks = remarks;
      } else {
        // Always move to UNDER_REVIEW when admin explicitly clicks Mark Under Review (even after approval / instant ID)
        profile.approvalStatus = 'UNDER_REVIEW';
        if (remarks) profile.adminRemarks = remarks;
      }

      profile.reviewedBy = req.user!._id as mongoose.Types.ObjectId;
      profile.reviewedByName = req.user!.name;
      profile.reviewedAt = new Date();
      profile.reviewHistory.push({
        action: decision,
        status: profile.approvalStatus,
        remarks: remarks || `${decision} by ${req.user!.name}`,
        actorId: req.user!._id as mongoose.Types.ObjectId,
        actorName: req.user!.name,
        createdAt: new Date(),
      });

      await profile.save();

      const verifiedProofCountAfter = await PlayerAchievement.countDocuments({
        playerProfileId: profile._id,
        verificationStatus: 'VERIFIED',
        proofFileId: { $ne: null },
      });
      const hasBadgeAfter = computeHasVerificationBadge(profile, verifiedProofCountAfter);
      const badgeJustActivated = !hadBadgeBefore && hasBadgeAfter;

      await recordVerificationAudit({
        entityType: 'PLAYER_PROFILE',
        entityId: profile._id.toString(),
        action: `PLAYER_${decision}`,
        actor: req.user!,
        previousStatus,
        newStatus: profile.approvalStatus,
        remarks,
        metadata: {
          uniquePlayerId: profile.uniquePlayerId || '',
          identityStatus: profile.identityVerification?.status || 'NOT_SUBMITTED',
          hasVerificationBadge: hasBadgeAfter,
          ...(verifiedDiffs.length > 0 ? { changedFields: verifiedDiffs } : {}),
        },
      });

      const uid = profile.userId.toString();
      if (decision === 'APPROVE' && (badgeJustActivated || previousStatus !== 'APPROVED' || identityJustVerified)) {
        await triggerApprovalCelebration({
          userId: uid,
          entityType: 'player',
          entityId: profile._id.toString(),
          entityName: profile.fullName,
          approvalCycle: profile.approvalCycle,
          targetRoute: '/my-player-id',
          uniquePlayerId: profile.uniquePlayerId || undefined,
        });
      }

      await notifyUser({
        userId: uid,
        type:
          decision === 'APPROVE'
            ? 'PLAYER_PROFILE_APPROVED'
            : decision === 'REJECT'
              ? 'PLAYER_PROFILE_REJECTED'
              : 'PLAYER_PROFILE_INFO_REQUIRED',
        title:
          decision === 'APPROVE'
            ? badgeJustActivated
              ? `Verification Badge Activated · ${profile.uniquePlayerId}`
              : `Identity Document Verified · ${profile.uniquePlayerId}`
            : decision === 'REJECT'
              ? 'Identity Verification Rejected'
              : decision === 'REQUEST_INFO'
                ? 'Additional Info Requested for Player ID'
                : 'Player Documents Under Review',
        message:
          decision === 'APPROVE'
            ? badgeJustActivated
              ? `Both your identity document and achievement certificate are verified! Your MaidanLive Verified Badge is now active.`
              : hasUploadedIdentityDocument(profile) && verifiedProofCountAfter === 0
                ? `Your identity document is verified. Upload and get an achievement certificate approved by Admin to activate your Verified Badge.`
                : `Your MaidanLive Player ID (${profile.uniquePlayerId}) is active!`
            : remarks || 'Your player verification status has been updated.',
        entityType: 'PlayerProfile',
        entityId: profile._id.toString(),
        link: decision === 'APPROVE' ? '/my-player-id' : '/players/register?step=3',
        dedupeKey: `player-review-${profile._id.toString()}-${decision}-${Date.now()}`,
        metadata: {
          uniquePlayerId: profile.uniquePlayerId || '',
          hasVerificationBadge: String(hasBadgeAfter),
        },
      });

      res.json({
        profile: {
          ...profile.toObject(),
          id: profile._id.toString(),
          hasVerificationBadge: hasBadgeAfter,
        },
      });
    } catch (err) {
      console.error('[AdminPlayerReview] Error:', err);
      res.status(500).json({ message: 'Failed to review player registration.' });
    }
  }
);

router.get(
  '/admin/achievements',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!(await canVerifyPlayers(req.user))) {
        res.status(403).json({ message: 'Forbidden: Achievement verification permission required.' });
        return;
      }

      const statusFilter = String(req.query.status || 'PENDING').toUpperCase();
      const query: Record<string, any> = {};
      if (statusFilter !== 'ALL') {
        query.verificationStatus = statusFilter;
      }

      const achievements = await PlayerAchievement.find(query)
        .sort({ createdAt: -1 })
        .lean();

      const profileIds = Array.from(new Set(achievements.map((a) => String(a.playerProfileId))));
      const profiles = profileIds.length
        ? await PlayerProfile.find({ _id: { $in: profileIds } })
            .select('fullName uniquePlayerId city state approvalStatus')
            .lean()
        : [];
      const profileMap = new Map<string, any>();
      for (const p of profiles) profileMap.set(p._id.toString(), p);

      res.json({
        achievements: achievements.map((a: any) => {
          const p = profileMap.get(String(a.playerProfileId));
          return {
            ...a,
            id: a._id.toString(),
            playerName: p?.fullName || 'Unknown Player',
            uniquePlayerId: p?.uniquePlayerId || null,
            playerCity: p?.city || '',
            playerApprovalStatus: p?.approvalStatus || '',
          };
        }),
      });
    } catch (err) {
      console.error('[AdminAchievementsList] Error:', err);
      res.status(500).json({ message: 'Failed to load achievements queue.' });
    }
  }
);

router.post(
  '/admin/achievements/:achievementId/verify',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!(await canVerifyPlayers(req.user))) {
        res.status(403).json({ message: 'Forbidden: Achievement verification permission required.' });
        return;
      }
      const { achievementId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(achievementId)) {
        res.status(400).json({ message: 'Invalid achievement ID.' });
        return;
      }

      const status = String(req.body?.status || '').toUpperCase() as AchievementVerificationStatus;
      if (!['VERIFIED', 'REJECTED', 'ADDITIONAL_INFO_REQUIRED', 'PENDING'].includes(status)) {
        res.status(400).json({
          message: 'Status must be VERIFIED, REJECTED, ADDITIONAL_INFO_REQUIRED, or PENDING.',
        });
        return;
      }

      const remarks = sanitizeText(req.body?.remarks, 500);
      if ((status === 'REJECTED' || status === 'ADDITIONAL_INFO_REQUIRED') && !remarks) {
        res.status(400).json({ message: 'Please provide verification remarks for the player.' });
        return;
      }

      const achievement = await PlayerAchievement.findById(achievementId);
      if (!achievement) {
        res.status(404).json({ message: 'Achievement not found.' });
        return;
      }

      const previousStatus = achievement.verificationStatus;
      achievement.verificationStatus = status;
      achievement.verificationRemarks = remarks;
      achievement.verifiedBy = req.user!._id as mongoose.Types.ObjectId;
      achievement.verifiedByName = req.user!.name;
      achievement.verifiedAt = new Date();
      await achievement.save();

      await recordVerificationAudit({
        entityType: 'PLAYER_ACHIEVEMENT',
        entityId: achievement._id.toString(),
        action: `ACHIEVEMENT_${status}`,
        actor: req.user!,
        previousStatus,
        newStatus: status,
        remarks,
        metadata: {
          playerProfileId: achievement.playerProfileId.toString(),
          title: achievement.title,
        },
      });

      const playerProfileDoc: any = await PlayerProfile.findById(achievement.playerProfileId)
        .select('+identityVerification.identityDocFileId');
      const [pendingAchCount, verifiedProofCountAfter] = await Promise.all([
        PlayerAchievement.countDocuments({
          playerProfileId: achievement.playerProfileId,
          verificationStatus: 'PENDING',
        }),
        PlayerAchievement.countDocuments({
          playerProfileId: achievement.playerProfileId,
          verificationStatus: 'VERIFIED',
          proofFileId: { $ne: null },
        }),
      ]);

      let badgeJustActivated = false;
      if (playerProfileDoc) {
        const hadBadgeBefore = computeHasVerificationBadge(
          playerProfileDoc,
          status === 'VERIFIED' && previousStatus !== 'VERIFIED'
            ? Math.max(0, verifiedProofCountAfter - 1)
            : verifiedProofCountAfter
        );
        const hasBadgeAfter = computeHasVerificationBadge(playerProfileDoc, verifiedProofCountAfter);
        badgeJustActivated = status === 'VERIFIED' && !hadBadgeBefore && hasBadgeAfter;

        if (pendingAchCount === 0 && playerProfileDoc.identityVerification?.status !== 'PENDING') {
          playerProfileDoc.hasUnverifiedUpdates = false;
          playerProfileDoc.lastUpdatedFields = [];
          playerProfileDoc.lastUpdatedAt = null;
          await playerProfileDoc.save();
        }

        if (badgeJustActivated) {
          await triggerApprovalCelebration({
            userId: achievement.userId.toString(),
            entityType: 'player',
            entityId: playerProfileDoc._id.toString(),
            entityName: playerProfileDoc.fullName,
            approvalCycle: Number(playerProfileDoc.approvalCycle || 1),
            targetRoute: '/my-player-id',
            uniquePlayerId: playerProfileDoc.uniquePlayerId || undefined,
          });
        }
      }

      await notifyUser({
        userId: achievement.userId,
        type:
          status === 'VERIFIED'
            ? 'PLAYER_ACHIEVEMENT_VERIFIED'
            : status === 'REJECTED'
              ? 'PLAYER_ACHIEVEMENT_REJECTED'
              : 'PLAYER_ACHIEVEMENT_INFO_REQUIRED',
        title:
          badgeJustActivated
            ? `Verification Badge Activated · ${playerProfileDoc?.uniquePlayerId || ''}`
            : status === 'VERIFIED'
              ? `Achievement Verified · ${achievement.title}`
              : status === 'REJECTED'
                ? `Achievement Declined · ${achievement.title}`
                : `More Info Needed · ${achievement.title}`,
        message:
          badgeJustActivated
            ? `Both your identity document and achievement certificate are now verified! Your MaidanLive Verified Badge is active.`
            : status === 'VERIFIED'
              ? `Your achievement "${achievement.title}" (${achievement.level}) is now verified and visible on your Player Profile.`
              : remarks,
        entityType: 'PlayerProfile',
        entityId: achievement.playerProfileId.toString(),
        link:
          playerProfileDoc?.approvalStatus === 'APPROVED' ? '/my-player-id' : '/players/register?step=3',
        dedupeKey: `ach-verify-${achievement._id.toString()}-${status}-${Date.now()}`,
      });

      res.json({
        achievement: {
          ...achievement.toObject(),
          id: achievement._id.toString(),
        },
        hasVerificationBadge: playerProfileDoc
          ? computeHasVerificationBadge(playerProfileDoc, verifiedProofCountAfter)
          : false,
      });
    } catch (err) {
      console.error('[AdminVerifyAchievement] Error:', err);
      res.status(500).json({ message: 'Failed to update achievement verification.' });
    }
  }
);

router.post(
  '/admin/achievements/:achievementId/proof-token',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!(await canVerifyPlayers(req.user))) {
        res.status(403).json({ message: 'Forbidden.' });
        return;
      }
      const { achievementId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(achievementId)) {
        res.status(400).json({ message: 'Invalid achievement ID.' });
        return;
      }
      const ach: any = await PlayerAchievement.findById(achievementId).lean();
      if (!ach) {
        res.status(404).json({ message: 'Achievement not found.' });
        return;
      }
      const issued = createIdentityDocAccessToken({
        fileId: String(ach.proofFileId),
        viewerId: req.user!._id.toString(),
        entityType: 'PLAYER_ACHIEVEMENT',
        entityId: achievementId,
        ttlSeconds: 180,
      });
      res.json({
        url: `/api/player-profiles/achievements/${achievementId}/proof?docToken=${encodeURIComponent(issued.token)}`,
        expiresAt: issued.expiresAt,
      });
    } catch (err) {
      console.error('[AchievementProofToken] Error:', err);
      res.status(500).json({ message: 'Failed to generate proof link.' });
    }
  }
);

// Helper export for linking player profiles cleanly in future
export { buildIdMatchFilter };
export default router;

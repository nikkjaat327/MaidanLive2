import { LiveStreamData, SportKey } from '../types/models';
import { resolveApiMediaUrl } from '../api/client';

export const SPORT_KEYS: SportKey[] = ['Cricket', 'Kabaddi', 'Volleyball', 'Football'];

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export function formatCompactCount(n: number | null | undefined): string {
  const num = Number(n ?? 0);
  if (!Number.isFinite(num) || num <= 0) return '0';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export function formatCricketOvers(totalBalls: number): string {
  const safeBalls = Math.max(0, Math.floor(totalBalls || 0));
  const overs = Math.floor(safeBalls / 6);
  const rem = safeBalls % 6;
  return `${overs}.${rem}`;
}

export function formatTournamentDateRange(
  startIso?: string | null,
  endIso?: string | null,
  tbaLabel = 'Schedule TBA'
): string {
  if (!startIso && !endIso) return tbaLabel;
  const start = startIso ? new Date(startIso) : null;
  const end = endIso ? new Date(endIso) : null;
  if (start && Number.isNaN(start.getTime())) return tbaLabel;
  if (start && end && !Number.isNaN(end.getTime())) {
    const sameMonth =
      start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
    if (sameMonth) {
      return `${start.getDate()} - ${end.getDate()} ${end.toLocaleDateString(undefined, {
        month: 'short',
        year: 'numeric',
      })}`;
    }
    return `${start.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
    })} - ${end.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })}`;
  }
  return start
    ? start.toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : tbaLabel;
}

export function formatMatchTime(iso?: string | null): string {
  if (!iso) return 'Time TBA';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Time TBA';
  const isToday = d.toDateString() === new Date().toDateString();
  const timeStr = d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  if (isToday) return `Today, ${timeStr}`;
  return `${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}, ${timeStr}`;
}

export interface HeroScoreParts {
  teamAText: string;
  teamASub: string;
  teamBText: string;
  teamBSub: string;
}

export function getHeroScoreParts(stream: LiveStreamData): HeroScoreParts {
  const score = stream.score;
  const isCricket = score?.sportType === 'Cricket' || stream.gameName === 'Cricket';
  const cd = isCricket ? score?.sportSpecificDetails : null;
  if (!score) {
    return {
      teamAText: stream.status === 'UPCOMING' ? '—' : '--',
      teamASub: '',
      teamBText: stream.status === 'UPCOMING' ? '—' : '--',
      teamBSub: '',
    };
  }
  if (isCricket && cd) {
    const aRuns = cd.teamARuns ?? score.teamAScore ?? 0;
    const aWkts = cd.teamAWickets ?? 0;
    const aBalls = cd.teamABalls ?? 0;
    const bRuns = cd.teamBRuns ?? score.teamBScore ?? 0;
    const bWkts = cd.teamBWickets ?? 0;
    const bBalls = cd.teamBBalls ?? 0;
    const bYetToBat =
      stream.status === 'LIVE' &&
      bRuns === 0 &&
      bWkts === 0 &&
      bBalls === 0 &&
      cd.battingTeam === 'A';
    return {
      teamAText: `${aRuns}/${aWkts}`,
      teamASub: aBalls > 0 ? `(${formatCricketOvers(aBalls)} Ov)` : '',
      teamBText: bYetToBat ? 'Yet to bat' : `${bRuns}/${bWkts}`,
      teamBSub: bBalls > 0 ? `(${formatCricketOvers(bBalls)} Ov)` : '',
    };
  }
  return {
    teamAText: String(score.teamAScore ?? 0),
    teamASub: '',
    teamBText: String(score.teamBScore ?? 0),
    teamBSub: '',
  };
}

function parseYouTubeId(raw?: string | null): string {
  const val = typeof raw === 'string' ? raw.trim() : '';
  if (!val) return '';
  if (YOUTUBE_ID_REGEX.test(val)) return val;
  try {
    const normalized = /^https?:\/\//i.test(val) ? val : `https://${val}`;
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('youtu.be')) {
      const seg = parsed.pathname.split('/').filter(Boolean)[0] || '';
      return YOUTUBE_ID_REGEX.test(seg) ? seg : '';
    }
    if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      const segs = parsed.pathname.split('/').filter(Boolean);
      const fromQuery = parsed.searchParams.get('v') || '';
      if (YOUTUBE_ID_REGEX.test(fromQuery)) return fromQuery;
      if (
        (segs[0] === 'live' || segs[0] === 'embed' || segs[0] === 'shorts') &&
        segs[1] &&
        YOUTUBE_ID_REGEX.test(segs[1])
      ) {
        return segs[1];
      }
    }
  } catch {
    return '';
  }
  return '';
}

export function resolveStreamThumbnailUrl(
  stream?: LiveStreamData | null,
  preferReplay = false
): string {
  if (!stream) return '';
  const replayId = parseYouTubeId(stream.replayVideoId) || parseYouTubeId(stream.replayInput);
  const liveId = parseYouTubeId(stream.youtubeVideoId) || parseYouTubeId(stream.youtubeInput);
  const replayThumb =
    (replayId ? `https://i.ytimg.com/vi/${replayId}/hqdefault.jpg` : '') ||
    resolveApiMediaUrl(stream.replayThumbnailUrl);
  const liveThumb =
    (liveId ? `https://i.ytimg.com/vi/${liveId}/hqdefault.jpg` : '') ||
    resolveApiMediaUrl(stream.thumbnailUrl);
  return preferReplay ? replayThumb || liveThumb : liveThumb || replayThumb;
}

export function getTeamInitials(name?: string | null): string {
  const words = (name || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

import { getPublicWebOrigin } from './appOrigin.ts';

export function getPublicAppOrigin(): string {
  return getPublicWebOrigin();
}

export function buildPageUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${getPublicAppOrigin()}${cleanPath}`;
}

export function buildTournamentUrl(id: string): string {
  return buildPageUrl(`/tournaments/${encodeURIComponent(id)}`);
}

export function buildMatchUrl(id: string, isReplay = false): string {
  const base = buildPageUrl(`/live/${encodeURIComponent(id)}`);
  return isReplay ? `${base}?mode=replay` : base;
}

export function buildTeamUrl(id: string): string {
  return buildPageUrl(`/teams/${encodeURIComponent(id)}`);
}

export function buildTeamInviteUrl(invitePath: string, viaQr = false): string {
  const base = buildPageUrl(invitePath);
  if (!viaQr) return base;
  return base.includes('?') ? `${base}&qr=1` : `${base}?qr=1`;
}

export function buildPlayerUrl(id: string): string {
  return buildPageUrl(`/players/${encodeURIComponent(id)}`);
}

export function buildVerifiedPlayerUrl(identifier: string): string {
  return buildPageUrl(`/players/id/${encodeURIComponent(identifier)}`);
}

export function buildAcademyUrl(id: string): string {
  return buildPageUrl(`/academies/${encodeURIComponent(id)}`);
}

export function buildHuddleUrl(huddleId: string): string {
  return buildPageUrl(`/updates?huddle=${encodeURIComponent(huddleId)}`);
}

export function buildPostUrl(postId: string): string {
  return buildPageUrl(`/updates/${encodeURIComponent(postId)}`);
}

export function buildReelUrl(reelId: string): string {
  return buildPageUrl(`/skills/${encodeURIComponent(reelId)}`);
}

export function buildUserProfileUrl(username?: string | null, userId?: string): string {
  if (username && username.trim()) {
    return buildPageUrl(`/u/${encodeURIComponent(username.trim())}`);
  }
  return buildPageUrl(`/users/${encodeURIComponent(userId || '')}`);
}

export function buildGroupInviteUrl(inviteToken: string): string {
  return buildPageUrl(`/messages/group-invite/${encodeURIComponent(inviteToken)}`);
}

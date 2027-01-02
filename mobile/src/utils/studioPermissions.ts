import type { CustomerUser } from '../services/authApi';

export type StudioToolKey = 'scorer' | 'broadcaster' | 'obs' | 'organizer' | 'admin';

export interface StudioAccess {
  hasAnyAccess: boolean;
  canScore: boolean;
  canBroadcast: boolean;
  canManageObs: boolean;
  canOrganizeTournaments: boolean;
  canAccessAdminOps: boolean;
  allowedTools: StudioToolKey[];
}

const EMPTY_ACCESS: StudioAccess = {
  hasAnyAccess: false,
  canScore: false,
  canBroadcast: false,
  canManageObs: false,
  canOrganizeTournaments: false,
  canAccessAdminOps: false,
  allowedTools: [],
};

/**
 * Mirrors server/middleware/auth.ts authorization rules strictly so the
 * mobile UI never exposes Broadcast, Scorer, OBS, Organizer, or Admin tools
 * to unauthorized roles (SPECTATOR, CAPTAIN, or chat-only MODERATOR).
 *
 * Backend routes enforce authorization independently on every request.
 */
export function getStudioAccess(user: CustomerUser | null | undefined): StudioAccess {
  if (!user || !user.role) {
    return EMPTY_ACCESS;
  }

  const role = String(user.role).toUpperCase();

  // Ordinary members and team captains are never granted studio/organizer tools.
  if (role === 'SPECTATOR' || role === 'CAPTAIN') {
    return EMPTY_ACCESS;
  }

  const perms = user.permissions || {};
  const granular = new Set(
    Array.isArray(user.granularPermissions) ? user.granularPermissions : []
  );
  const hasGranular = (p: string) => granular.has('*') || granular.has(p);

  if (role === 'SUPER_ADMIN') {
    return {
      hasAnyAccess: true,
      canScore: true,
      canBroadcast: true,
      canManageObs: true,
      canOrganizeTournaments: true,
      canAccessAdminOps: true,
      allowedTools: ['broadcaster', 'scorer', 'obs', 'organizer', 'admin'],
    };
  }

  const canAccessAdminOps = role === 'ADMIN';

  // Mirror server/middleware/auth.ts canManageStream(..., 'score'):
  //   ADMIN -> requires permissions.manageScores
  //   SCORER -> requires permissions.manageScores
  //   TOURNAMENT_ORGANIZER -> requires permissions.manageScores
  //   BROADCASTER / MODERATOR -> never auto-granted scoring
  const canScore =
    (role === 'ADMIN' || role === 'SCORER' || role === 'TOURNAMENT_ORGANIZER') &&
    (Boolean(perms.manageScores) || hasGranular('matches:score'));

  // Mirror server/middleware/auth.ts hasBroadcastAccess:
  //   ADMIN -> full broadcast & OBS control
  //   TOURNAMENT_ORGANIZER -> scoped broadcast & OBS control
  //   BROADCASTER -> camera/layout control only (never camera config/overlay OBS editing)
  //   SCORER -> never auto-granted broadcast unless explicit granular permission
  //   MODERATOR -> strictly chat moderation only (moderateChat does NOT grant broadcast)
  const canBroadcast =
    role === 'ADMIN' ||
    role === 'TOURNAMENT_ORGANIZER' ||
    role === 'BROADCASTER' ||
    (role === 'SCORER' && hasGranular('broadcast:control'));

  const canManageObs =
    role === 'ADMIN' ||
    role === 'TOURNAMENT_ORGANIZER' ||
    (role === 'SCORER' &&
      (hasGranular('broadcast:manage_cameras') || hasGranular('broadcast:manage_overlays')));

  // Mirror server/middleware/auth.ts canManageTournament:
  //   ADMIN / TOURNAMENT_ORGANIZER with manageTournaments (or tournaments:manage)
  const canOrganizeTournaments =
    (role === 'ADMIN' || role === 'TOURNAMENT_ORGANIZER') &&
    (Boolean(perms.manageTournaments) ||
      hasGranular('tournaments:manage') ||
      hasGranular('tournaments:create') ||
      role === 'TOURNAMENT_ORGANIZER');

  const allowedTools: StudioToolKey[] = [];
  if (canBroadcast) allowedTools.push('broadcaster');
  if (canScore) allowedTools.push('scorer');
  if (canManageObs) allowedTools.push('obs');
  if (canOrganizeTournaments) allowedTools.push('organizer');
  if (canAccessAdminOps) allowedTools.push('admin');

  return {
    hasAnyAccess: allowedTools.length > 0,
    canScore,
    canBroadcast,
    canManageObs,
    canOrganizeTournaments,
    canAccessAdminOps,
    allowedTools,
  };
}

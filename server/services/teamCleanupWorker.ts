import { Team } from '../models/Team.ts';
import { Player } from '../models/Player.ts';
import { Tournament } from '../models/Tournament.ts';
import { TournamentRegistration } from '../models/TournamentRegistration.ts';
import { User } from '../models/User.ts';
import { TeamInvitation, TeamMembership } from '../models/TeamSocial.ts';
import { TeamBlock } from '../models/TeamBlock.ts';
import { TeamActivity } from '../models/TeamActivity.ts';
import { deleteStoredCommunityMedia } from './communityMediaStorage.ts';

const TEAM_CLEANUP_INTERVAL_MS = 60 * 60 * 1000;
export const TEAM_SOFT_DELETE_GRACE_MS = 7 * 24 * 60 * 60 * 1000;

let teamWorkerTimer: NodeJS.Timeout | null = null;
let teamCleanupInFlight = false;

export async function purgeTeamPermanently(team: any): Promise<void> {
  if (!team || !team._id) return;
  const tid = team._id;

  await Promise.all([
    Player.updateMany({ teamId: tid }, { $set: { teamId: null } }).catch(() => {}),
    Tournament.updateMany({ teamIds: tid }, { $pull: { teamIds: tid } }).catch(() => {}),
    TournamentRegistration.updateMany({ teamId: tid }, { $set: { teamId: null } }).catch(() => {}),
    User.updateMany({ followedTeamIds: tid }, { $pull: { followedTeamIds: tid } }).catch(() => {}),
    TeamMembership.deleteMany({ teamId: tid }).catch(() => {}),
    TeamInvitation.deleteMany({ teamId: tid }).catch(() => {}),
    TeamBlock.deleteMany({ teamId: tid }).catch(() => {}),
    TeamActivity.deleteMany({ teamId: tid }).catch(() => {}),
  ]);

  if (team.logoUrl) {
    void deleteStoredCommunityMedia({ url: team.logoUrl, resourceType: 'image' }).catch(
      () => false
    );
  }

  await Team.deleteOne({ _id: tid }).catch(() => {});
}

export async function runDeletedTeamExpirationCleanup(): Promise<{
  processed: number;
  deleted: number;
}> {
  if (teamCleanupInFlight) {
    return { processed: 0, deleted: 0 };
  }
  teamCleanupInFlight = true;
  let processed = 0;
  let deleted = 0;

  try {
    const now = new Date();
    const expiredTeams = await Team.find({
      status: 'DELETED',
      scheduledPermanentDeleteAt: { $lte: now },
    })
      .limit(50)
      .lean();

    for (const team of expiredTeams) {
      processed += 1;
      await purgeTeamPermanently(team);
      deleted += 1;
    }
  } catch (err) {
    console.warn('[TeamCleanup] Worker cycle warning:', err);
  } finally {
    teamCleanupInFlight = false;
  }

  if (deleted > 0) {
    console.log(`[TeamCleanup] Purged ${deleted} expired deleted team(s).`);
  }
  return { processed, deleted };
}

export function initTeamCleanupWorker(): void {
  if (teamWorkerTimer) return;
  runDeletedTeamExpirationCleanup().catch((err) => {
    console.warn('[TeamCleanup] Startup cleanup warning:', err);
  });

  teamWorkerTimer = setInterval(() => {
    runDeletedTeamExpirationCleanup().catch(() => {});
  }, TEAM_CLEANUP_INTERVAL_MS);
  teamWorkerTimer.unref?.();
}

export function stopTeamCleanupWorker(): void {
  if (teamWorkerTimer) {
    clearInterval(teamWorkerTimer);
    teamWorkerTimer = null;
  }
}

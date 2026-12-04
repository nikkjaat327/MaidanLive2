import { TeamMembership } from '../models/TeamSocial.ts';
import { Player } from '../models/Player.ts';
import { getSportSquadLimits, type SportSquadLimitInfo } from '../../src/utils/sportPositions.ts';

export interface ComputedTeamSquadLimits extends SportSquadLimitInfo {
  currentCount: number;
  slotsAvailable: number;
  isFull: boolean;
}

export async function getTeamSquadLimits(team: any): Promise<ComputedTeamSquadLimits> {
  const sport = team?.sportType || 'Cricket';
  const limits = getSportSquadLimits(sport);
  const tid = team?._id ? String(team._id) : team?.id ? String(team.id) : '';
  if (!tid) {
    return {
      ...limits,
      currentCount: 0,
      slotsAvailable: limits.maxSquadSize,
      isFull: false,
    };
  }

  const [approvedMemberships, teamPlayers]: any[] = await Promise.all([
    TeamMembership.find({ teamId: tid, status: 'APPROVED' })
      .select('userId playerId roleInTeam')
      .lean(),
    Player.find({ teamId: tid })
      .select('_id')
      .lean(),
  ]);

  const activeSocialCount = approvedMemberships.filter(
    (m: any) => m.playerId || !['COACH', 'MANAGER'].includes(String(m.roleInTeam || ''))
  ).length;

  const currentCount = Math.max(teamPlayers.length, activeSocialCount);
  const slotsAvailable = Math.max(0, limits.maxSquadSize - currentCount);

  return {
    ...limits,
    currentCount,
    slotsAvailable,
    isFull: slotsAvailable <= 0,
  };
}

import mongoose from 'mongoose';
import { Team } from '../models/Team.ts';
import { TournamentRegistration } from '../models/TournamentRegistration.ts';
import { TeamMembership } from '../models/TeamSocial.ts';

export async function ensureCreatorMembership(
  teamId: mongoose.Types.ObjectId | string,
  userId: mongoose.Types.ObjectId | string,
  joinedVia: 'CREATOR' | 'ROSTER_SYNC' = 'CREATOR'
): Promise<void> {
  if (!teamId || !userId) return;
  const tid = String(teamId);
  const uid = String(userId);
  if (!mongoose.Types.ObjectId.isValid(tid) || !mongoose.Types.ObjectId.isValid(uid)) return;

  const existing = await TeamMembership.findOne({ teamId: tid, userId: uid }).lean();
  if (!existing) {
    await TeamMembership.create({
      teamId: tid,
      userId: uid,
      roleInTeam: 'CAPTAIN',
      status: 'APPROVED',
      joinedVia,
      joinedAt: new Date(),
    });
  }
}

export async function backfillTeamMemberships(): Promise<{ created: number }> {
  let created = 0;
  try {
    const teams: any[] = await Team.find({}).select('_id createdBy createdAt').lean();
    for (const t of teams) {
      if (!t._id || !t.createdBy) continue;
      const existing = await TeamMembership.findOne({
        teamId: String(t._id),
        userId: String(t.createdBy),
      }).lean();
      if (!existing) {
        await TeamMembership.create({
          teamId: t._id,
          userId: t.createdBy,
          roleInTeam: 'CAPTAIN',
          status: 'APPROVED',
          joinedVia: 'CREATOR',
          joinedAt: t.createdAt ? new Date(t.createdAt) : new Date(),
        });
        created += 1;
      }
    }

    const approvedRegs: any[] = await TournamentRegistration.find({
      teamId: { $ne: null },
      status: { $in: ['APPROVED', 'PENDING_REAPPROVAL'] },
    })
      .select('teamId captainUserId createdAt')
      .lean();
    for (const reg of approvedRegs) {
      if (!reg.teamId || !reg.captainUserId) continue;
      const existing = await TeamMembership.findOne({
        teamId: String(reg.teamId),
        userId: String(reg.captainUserId),
      }).lean();
      if (!existing) {
        await TeamMembership.create({
          teamId: reg.teamId,
          userId: reg.captainUserId,
          roleInTeam: 'CAPTAIN',
          status: 'APPROVED',
          joinedVia: 'ROSTER_SYNC',
          joinedAt: reg.createdAt ? new Date(reg.createdAt) : new Date(),
        });
        created += 1;
      }
    }

    if (created > 0) {
      console.log(`[TeamMembership] Backfilled ${created} team membership record(s).`);
    }
  } catch (err) {
    console.warn('[TeamMembership] Backfill warning:', err);
  }
  return { created };
}

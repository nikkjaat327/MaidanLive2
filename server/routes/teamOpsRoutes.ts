import mongoose from 'mongoose';
import { Router } from 'express';
import type { Response } from 'express';
import { Team } from '../models/Team.ts';
import { TeamMembership } from '../models/TeamSocial.ts';
import { TeamFeeCycle, TeamMatchRsvp, type TeamRsvpStatus } from '../models/TeamMatchOps.ts';
import { ADMIN_PORTAL_ROLES, User } from '../models/User.ts';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.ts';
import { notifyUser } from '../utils/notifications.ts';
import { sanitizeText } from '../utils/sanitize.ts';

const router = Router();

const LEADER_ROLES = new Set(['CAPTAIN', 'VICE_CAPTAIN', 'MANAGER', 'COACH']);
const VALID_RSVP_STATUS = new Set<TeamRsvpStatus>(['IN', 'OUT', 'MAYBE']);

async function resolveTeamAccess(teamId: string, userId: string, role?: string) {
  if (!mongoose.Types.ObjectId.isValid(teamId)) return null;
  const team = await Team.findById(teamId).select('_id name createdBy status').lean();
  if (!team || team.status === 'DELETED') return null;
  const isAdmin = Boolean(role && ADMIN_PORTAL_ROLES.includes(role as any));
  const isCreator = String(team.createdBy) === userId;
  const membership = await TeamMembership.findOne({
    teamId: team._id,
    userId: new mongoose.Types.ObjectId(userId),
    status: 'APPROVED',
  })
    .select('roleInTeam')
    .lean();
  const isLeader = isAdmin || isCreator || Boolean(membership && LEADER_ROLES.has(membership.roleInTeam));
  const isMember = isLeader || Boolean(membership);
  return { team, isMember, isLeader };
}

function serializeRsvpDoc(doc: any) {
  return {
    id: String(doc._id),
    teamId: String(doc.teamId),
    fixtureKey: String(doc.fixtureKey || 'next-match'),
    fixtureTitle: String(doc.fixtureTitle || 'Upcoming Match'),
    matchDate: doc.matchDate ? new Date(doc.matchDate).toISOString() : null,
    venue: String(doc.venue || ''),
    userId: String(doc.userId),
    userName: String(doc.userName || 'Player'),
    status: doc.status as TeamRsvpStatus,
    note: String(doc.note || ''),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

function serializeFeeCycle(doc: any) {
  const entries = Array.isArray(doc.entries)
    ? doc.entries.map((e: any) => ({
        userId: String(e.userId),
        userName: String(e.userName || 'Player'),
        amount: Number(e.amount || 0),
        status: e.status === 'PAID' ? 'PAID' : 'PENDING',
        paidAt: e.paidAt ? new Date(e.paidAt).toISOString() : null,
        note: String(e.note || ''),
      }))
    : [];
  const totalExpected = entries.reduce((sum: number, e: any) => sum + e.amount, 0);
  const totalCollected = entries
    .filter((e: any) => e.status === 'PAID')
    .reduce((sum: number, e: any) => sum + e.amount, 0);
  return {
    id: String(doc._id),
    teamId: String(doc.teamId),
    title: String(doc.title || ''),
    amountPerPlayer: Number(doc.amountPerPlayer || 0),
    dueDate: doc.dueDate ? new Date(doc.dueDate).toISOString() : null,
    entries,
    totalExpected,
    totalCollected,
    paidCount: entries.filter((e: any) => e.status === 'PAID').length,
    totalCount: entries.length,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  };
}

/**
 * GET /api/teams/:teamId/rsvp?fixtureKey=...
 * Authenticated team members/leaders fetch RSVP roster + counts.
 */
router.get('/teams/:teamId/rsvp', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = String(req.user!._id);
    const access = await resolveTeamAccess(req.params.teamId, userId, req.user?.role);
    if (!access) {
      res.status(404).json({ error: 'Team not found.' });
      return;
    }
    if (!access.isMember) {
      res.status(403).json({ error: 'Only approved team members can view match RSVPs.' });
      return;
    }
    const rawKey = typeof req.query.fixtureKey === 'string' ? req.query.fixtureKey.trim() : '';
    const fixtureKey = sanitizeText(rawKey || 'next-match', 100) || 'next-match';

    const rows = await TeamMatchRsvp.find({
      teamId: access.team._id,
      fixtureKey,
    })
      .sort({ updatedAt: -1 })
      .lean();

    const serialized = rows.map(serializeRsvpDoc);
    const counts = { IN: 0, OUT: 0, MAYBE: 0 };
    for (const r of serialized) {
      if (r.status === 'IN' || r.status === 'OUT' || r.status === 'MAYBE') {
        counts[r.status] += 1;
      }
    }
    const myRsvp = serialized.find((r) => r.userId === userId) || null;
    res.json({
      fixtureKey,
      counts,
      myStatus: myRsvp?.status || null,
      myNote: myRsvp?.note || '',
      responses: serialized,
      canManage: access.isLeader,
    });
  } catch (err) {
    console.error('[teamOps] GET rsvp failed:', err);
    res.status(500).json({ error: 'Could not load team RSVPs.' });
  }
});

/**
 * PUT /api/teams/:teamId/rsvp
 * Member sets their own availability (IN / OUT / MAYBE) for a fixture.
 */
router.put('/teams/:teamId/rsvp', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = String(req.user!._id);
    const access = await resolveTeamAccess(req.params.teamId, userId, req.user?.role);
    if (!access) {
      res.status(404).json({ error: 'Team not found.' });
      return;
    }
    if (!access.isMember) {
      res.status(403).json({ error: 'Join this team first to mark match availability.' });
      return;
    }

    const rawStatus = typeof req.body?.status === 'string' ? req.body.status.toUpperCase() : '';
    if (!VALID_RSVP_STATUS.has(rawStatus as TeamRsvpStatus)) {
      res.status(400).json({ error: 'Status must be IN, OUT, or MAYBE.' });
      return;
    }
    const fixtureKey = sanitizeText(String(req.body?.fixtureKey || 'next-match'), 100) || 'next-match';
    const fixtureTitle = sanitizeText(String(req.body?.fixtureTitle || 'Upcoming Match'), 140) || 'Upcoming Match';
    const venue = sanitizeText(String(req.body?.venue || ''), 140);
    const note = sanitizeText(String(req.body?.note || ''), 200);

    let matchDate: Date | null = null;
    if (typeof req.body?.matchDate === 'string' && req.body.matchDate.trim()) {
      const parsed = new Date(req.body.matchDate);
      if (!Number.isNaN(parsed.getTime())) matchDate = parsed;
    }

    const userDoc = await User.findById(userId).select('name').lean();
    const userName = sanitizeText(userDoc?.name || 'Player', 100) || 'Player';

    const updated = await TeamMatchRsvp.findOneAndUpdate(
      {
        teamId: access.team._id,
        fixtureKey,
        userId: new mongoose.Types.ObjectId(userId),
      },
      {
        $set: {
          fixtureTitle,
          venue,
          matchDate,
          userName,
          status: rawStatus as TeamRsvpStatus,
          note,
        },
      },
      { upsert: true, new: true, runValidators: true }
    ).lean();

    const rows = await TeamMatchRsvp.find({
      teamId: access.team._id,
      fixtureKey,
    })
      .sort({ updatedAt: -1 })
      .lean();
    const serialized = rows.map(serializeRsvpDoc);
    const counts = { IN: 0, OUT: 0, MAYBE: 0 };
    for (const r of serialized) {
      if (r.status === 'IN' || r.status === 'OUT' || r.status === 'MAYBE') {
        counts[r.status] += 1;
      }
    }

    res.json({
      rsvp: serializeRsvpDoc(updated),
      fixtureKey,
      counts,
      responses: serialized,
    });
  } catch (err) {
    console.error('[teamOps] PUT rsvp failed:', err);
    res.status(500).json({ error: 'Could not save RSVP.' });
  }
});

/**
 * GET /api/teams/:teamId/fees
 * Team members & leaders view fee cycles and collection totals.
 */
router.get('/teams/:teamId/fees', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = String(req.user!._id);
    const access = await resolveTeamAccess(req.params.teamId, userId, req.user?.role);
    if (!access) {
      res.status(404).json({ error: 'Team not found.' });
      return;
    }
    if (!access.isMember) {
      res.status(403).json({ error: 'Only team members can view fee trackers.' });
      return;
    }
    const cycles = await TeamFeeCycle.find({ teamId: access.team._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    res.json({
      cycles: cycles.map(serializeFeeCycle),
      canManage: access.isLeader,
    });
  } catch (err) {
    console.error('[teamOps] GET fees failed:', err);
    res.status(500).json({ error: 'Could not load team fee cycles.' });
  }
});

/**
 * POST /api/teams/:teamId/fees
 * Captain/leader creates a new match/turf/kit fee cycle populated with active roster members.
 */
router.post('/teams/:teamId/fees', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = String(req.user!._id);
    const access = await resolveTeamAccess(req.params.teamId, userId, req.user?.role);
    if (!access) {
      res.status(404).json({ error: 'Team not found.' });
      return;
    }
    if (!access.isLeader) {
      res.status(403).json({ error: 'Only team captains or managers can create fee cycles.' });
      return;
    }

    const title = sanitizeText(String(req.body?.title || ''), 140);
    const amountRaw = Number(req.body?.amountPerPlayer);
    if (!title || title.length < 2) {
      res.status(400).json({ error: 'Please provide a clear fee title.' });
      return;
    }
    if (!Number.isFinite(amountRaw) || amountRaw < 1 || amountRaw > 1000000) {
      res.status(400).json({ error: 'Amount per player must be between 1 and 1,000,000.' });
      return;
    }
    const amountPerPlayer = Math.round(amountRaw);

    let dueDate: Date | null = null;
    if (typeof req.body?.dueDate === 'string' && req.body.dueDate.trim()) {
      const parsed = new Date(req.body.dueDate);
      if (!Number.isNaN(parsed.getTime())) dueDate = parsed;
    }

    const memberships = await TeamMembership.find({
      teamId: access.team._id,
      status: 'APPROVED',
    })
      .select('userId')
      .lean();

    const memberIds = Array.from(
      new Set([
        ...memberships.map((m) => String(m.userId)),
        String(access.team.createdBy),
      ])
    ).filter((id) => mongoose.Types.ObjectId.isValid(id));

    const users = await User.find({ _id: { $in: memberIds.map((id) => new mongoose.Types.ObjectId(id)) } })
      .select('name')
      .lean();
    const userNameMap = new Map(users.map((u) => [String(u._id), sanitizeText(u.name || 'Player', 100) || 'Player']));

    const entries = memberIds.map((id) => ({
      userId: new mongoose.Types.ObjectId(id),
      userName: userNameMap.get(id) || 'Player',
      amount: amountPerPlayer,
      status: 'PENDING' as const,
      paidAt: null,
      note: '',
    }));

    const created = await TeamFeeCycle.create({
      teamId: access.team._id,
      title,
      amountPerPlayer,
      dueDate,
      createdBy: new mongoose.Types.ObjectId(userId),
      entries,
    });

    res.status(201).json({ cycle: serializeFeeCycle(created) });
  } catch (err) {
    console.error('[teamOps] POST fees failed:', err);
    res.status(500).json({ error: 'Could not create fee cycle.' });
  }
});

/**
 * PATCH /api/teams/:teamId/fees/:cycleId/entries/:memberUserId
 * Leader marks a player's fee entry PAID or PENDING.
 */
router.patch(
  '/teams/:teamId/fees/:cycleId/entries/:memberUserId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.user!._id);
      const access = await resolveTeamAccess(req.params.teamId, userId, req.user?.role);
      if (!access) {
        res.status(404).json({ error: 'Team not found.' });
        return;
      }
      if (!access.isLeader) {
        res.status(403).json({ error: 'Only team leaders can update payment status.' });
        return;
      }
      const { cycleId, memberUserId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(cycleId) || !mongoose.Types.ObjectId.isValid(memberUserId)) {
        res.status(400).json({ error: 'Invalid cycle or member ID.' });
        return;
      }
      const nextStatus = req.body?.status === 'PAID' ? 'PAID' : req.body?.status === 'PENDING' ? 'PENDING' : null;
      if (!nextStatus) {
        res.status(400).json({ error: 'Status must be PAID or PENDING.' });
        return;
      }
      const note = typeof req.body?.note === 'string' ? sanitizeText(req.body.note, 160) : undefined;

      const setObj: Record<string, any> = {
        'entries.$.status': nextStatus,
        'entries.$.paidAt': nextStatus === 'PAID' ? new Date() : null,
      };
      if (note !== undefined) setObj['entries.$.note'] = note;

      const updated = await TeamFeeCycle.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(cycleId),
          teamId: access.team._id,
          'entries.userId': new mongoose.Types.ObjectId(memberUserId),
        },
        { $set: setObj },
        { new: true }
      ).lean();

      if (!updated) {
        res.status(404).json({ error: 'Fee entry not found.' });
        return;
      }
      res.json({ cycle: serializeFeeCycle(updated) });
    } catch (err) {
      console.error('[teamOps] PATCH fee entry failed:', err);
      res.status(500).json({ error: 'Could not update payment status.' });
    }
  }
);

/**
 * POST /api/teams/:teamId/fees/:cycleId/remind/:memberUserId
 * Leader sends a polite in-app fee reminder notification (deduped daily).
 */
router.post(
  '/teams/:teamId/fees/:cycleId/remind/:memberUserId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = String(req.user!._id);
      const access = await resolveTeamAccess(req.params.teamId, userId, req.user?.role);
      if (!access) {
        res.status(404).json({ error: 'Team not found.' });
        return;
      }
      if (!access.isLeader) {
        res.status(403).json({ error: 'Only team leaders can send fee reminders.' });
        return;
      }
      const { cycleId, memberUserId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(cycleId) || !mongoose.Types.ObjectId.isValid(memberUserId)) {
        res.status(400).json({ error: 'Invalid cycle or member ID.' });
        return;
      }
      const cycle = await TeamFeeCycle.findOne({
        _id: new mongoose.Types.ObjectId(cycleId),
        teamId: access.team._id,
      }).lean();
      if (!cycle) {
        res.status(404).json({ error: 'Fee cycle not found.' });
        return;
      }
      const entry = (cycle.entries || []).find((e: any) => String(e.userId) === memberUserId);
      if (!entry) {
        res.status(404).json({ error: 'Player not found in this fee cycle.' });
        return;
      }
      if (entry.status === 'PAID') {
        res.status(400).json({ error: 'This player has already paid.' });
        return;
      }
      const dayKey = new Date().toISOString().slice(0, 10);
      await notifyUser({
        userId: memberUserId,
        type: 'SYSTEM',
        title: `Fee Reminder · ${access.team.name}`,
        message: `Pending ₹${entry.amount} for "${cycle.title}". Mark settled with your captain after paying.`,
        entityType: 'team',
        entityId: String(access.team._id),
        link: `/teams/${access.team._id}`,
        dedupeKey: `team-fee-remind:${cycleId}:${memberUserId}:${dayKey}`,
        respectPreference: false,
      });
      res.json({ ok: true });
    } catch (err) {
      console.error('[teamOps] POST fee remind failed:', err);
      res.status(500).json({ error: 'Could not send reminder.' });
    }
  }
);

export default router;

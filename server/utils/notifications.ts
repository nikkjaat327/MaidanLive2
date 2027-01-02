import mongoose from 'mongoose';
import { Notification } from '../models/Notification.ts';
import type { INotification } from '../models/Notification.ts';
import { User } from '../models/User.ts';
import { Tournament } from '../models/Tournament.ts';
import { emitUserNotification, emitUserNotificationUpdated } from '../socket/index.ts';
import { sendWebPushToUser } from './webPush.ts';

type NotificationType = INotification['type'];

function preferenceKeyForType(type: NotificationType): string {
  switch (type) {
    case 'MATCH_STARTING':
      return 'matchStart';
    case 'MATCH_LIVE':
    case 'INNINGS_BREAK':
    case 'SECOND_INNINGS_STARTED':
      return 'matchLive';
    case 'FOLLOWED_TEAM':
      return 'followedTeams';
    case 'SCORE_UPDATE':
    case 'WICKET':
      return 'scoreUpdates';
    case 'MATCH_RESULT':
    case 'MATCH_COMPLETED':
      return 'matchResults';
    case 'NEW_FOLLOWER':
    case 'FOLLOW_BACK':
    case 'FOLLOW_REQUEST':
    case 'FOLLOW_REQUEST_ACCEPTED':
      return 'socialFollows';
    case 'POST_LIKE':
      return 'socialLikes';
    case 'POST_COMMENT':
    case 'COMMENT_REPLY':
      return 'socialComments';
    case 'USER_MENTION':
    case 'STORY_MENTION':
    case 'POST_MENTION':
    case 'MATCH_HIGHLIGHT_MENTION':
    case 'TEAM_UPDATE_MENTION':
    case 'TOURNAMENT_UPDATE_MENTION':
      return 'socialMentions';
    case 'FOLLOWED_USER_POST':
      return 'followedUserPosts';
    case 'DIRECT_MESSAGE':
    case 'NOTE_REMINDER_INVITE':
    case 'NOTE_REMINDER_APPROVED':
    case 'NOTE_REMINDER_DECLINED':
      return 'directMessages';
    case 'TEAM_INVITE':
    case 'TEAM_JOIN_REQUEST':
    case 'TEAM_JOIN_APPROVED':
    case 'TEAM_JOIN_REJECTED':
    case 'TEAM_MEMBER_REMOVED':
    case 'TEAM_MEMBER_LEFT':
    case 'TEAM_CAPTAIN_TRANSFERRED':
    case 'TEAM_USER_BLOCKED':
    case 'TEAM_USER_UNBLOCKED':
      return 'teamInvites';
    case 'TOURNAMENT_PUBLISHED':
    case 'TOURNAMENT_APPLICATION_SUBMITTED':
    case 'TOURNAMENT_APPLICATION_UNDER_REVIEW':
    case 'TOURNAMENT_APPLICATION_APPROVED':
    case 'TOURNAMENT_APPLICATION_REJECTED':
    case 'TOURNAMENT_FEE_REFUNDED':
    case 'FIXTURE_PUBLISHED':
    case 'FIXTURE_UPDATED':
    case 'ROSTER_LOCKED':
    case 'ROSTER_UNLOCKED':
    case 'ROSTER_PLAYER_REPLACED':
    case 'PLAYER_PROFILE_SUBMITTED':
    case 'PLAYER_PROFILE_APPROVED':
    case 'PLAYER_PROFILE_REJECTED':
    case 'PLAYER_PROFILE_INFO_REQUIRED':
    case 'PLAYER_ACHIEVEMENT_VERIFIED':
    case 'PLAYER_ACHIEVEMENT_REJECTED':
    case 'PLAYER_ACHIEVEMENT_INFO_REQUIRED':
    case 'ACADEMY_SUBMITTED':
    case 'ACADEMY_APPROVED':
    case 'ACADEMY_REJECTED':
    case 'ACADEMY_INFO_REQUIRED':
    case 'ACADEMY_SUSPENDED':
    case 'ACADEMY_ENQUIRY_NEW':
    case 'ACADEMY_CONNECTION_REQUEST':
    case 'ACADEMY_CONNECTION_APPROVED':
    case 'ACADEMY_CONNECTION_REJECTED':
    case 'ACADEMY_MEMBER_REMOVED':
    case 'ACADEMY_MEMBER_LEFT':
    case 'APPROVAL_CELEBRATION':
      return 'tournamentUpdates';
    default:
      return 'matchLive';
  }
}

export async function notifyUser(params: {
  userId: mongoose.Types.ObjectId | string;
  type: NotificationType;
  title: string;
  message: string;
  entityType: string;
  entityId: string;
  link: string;
  dedupeKey: string;
  metadata?: Record<string, string>;
  respectPreference?: boolean;
}): Promise<void> {
  try {
    const uid = params.userId.toString();
    if (!mongoose.Types.ObjectId.isValid(uid)) return;

    if (params.respectPreference) {
      const targetUser: any = await User.findById(uid).select('isActive notificationPreferences').lean();
      if (!targetUser || !targetUser.isActive) return;
      const prefKey = preferenceKeyForType(params.type);
      if (targetUser.notificationPreferences?.[prefKey] === false) {
        return;
      }
    }

    const doc = await Notification.findOneAndUpdate(
      { userId: new mongoose.Types.ObjectId(uid), dedupeKey: params.dedupeKey },
      {
        $setOnInsert: {
          userId: new mongoose.Types.ObjectId(uid),
          type: params.type,
          title: params.title.slice(0, 160),
          message: params.message.slice(0, 400),
          entityType: params.entityType,
          entityId: params.entityId,
          link: params.link,
          metadata: params.metadata || {},
          dedupeKey: params.dedupeKey,
          isRead: false,
        },
      },
      { upsert: true, new: true }
    ).lean();
    if (doc) {
      emitUserNotification(uid, { ...doc, id: doc._id.toString() });
      void sendWebPushToUser(uid, {
        title: params.title,
        body: params.message,
        url: params.link || '/notifications',
        tag: params.dedupeKey,
        data: { entityType: params.entityType, entityId: params.entityId, type: params.type },
      });
    }
  } catch (err) {
    console.error('[Notifications] notifyUser error:', err);
  }
}

export async function updateFollowRequestNotificationState(params: {
  recipientUserId: string;
  requesterUserId: string;
  requestStatus: 'ACCEPTED' | 'REJECTED' | 'CANCELLED';
  markRead?: boolean;
}): Promise<number> {
  try {
    const recipientId = String(params.recipientUserId || '').trim();
    const requesterId = String(params.requesterUserId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(recipientId) || !mongoose.Types.ObjectId.isValid(requesterId)) {
      return 0;
    }

    const candidates: any[] = await Notification.find({
      userId: recipientId,
      entityType: 'user',
      entityId: requesterId,
      type: { $in: ['FOLLOW_REQUEST', 'NEW_FOLLOWER'] },
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    let updatedCount = 0;
    for (const doc of candidates) {
      const isLegacyReq =
        doc.type === 'NEW_FOLLOWER' &&
        String(doc.title || '').toLowerCase().includes('requested to follow');
      if (doc.type !== 'FOLLOW_REQUEST' && !isLegacyReq) continue;
      if (doc.metadata?.requestStatus && doc.metadata.requestStatus !== 'PENDING') continue;

      const nextMeta = {
        ...(doc.metadata || {}),
        requestStatus: params.requestStatus,
        requesterId,
        respondedAt: new Date().toISOString(),
      };
      const nextMessage =
        params.requestStatus === 'ACCEPTED'
          ? 'Follow request accepted.'
          : params.requestStatus === 'REJECTED'
            ? 'Follow request rejected.'
            : 'Follow request cancelled.';

      const updated: any = await Notification.findByIdAndUpdate(
        doc._id,
        {
          $set: {
            metadata: nextMeta,
            message: nextMessage,
            ...(params.markRead !== false ? { isRead: true } : {}),
          },
        },
        { new: true }
      ).lean();
      if (updated) {
        updatedCount += 1;
        emitUserNotificationUpdated(recipientId, {
          ...updated,
          id: String(updated._id),
        });
      }
    }
    return updatedCount;
  } catch (err) {
    console.error('[Notifications] updateFollowRequestNotificationState error:', err);
    return 0;
  }
}

export async function updateNoteReminderInviteNotificationState(params: {
  recipientUserId: string;
  noteId: string;
  requestStatus: 'APPROVED' | 'DECLINED' | 'CANCELLED' | 'EXPIRED';
  noteTitle?: string;
  reminderAtIso?: string;
  markRead?: boolean;
}): Promise<number> {
  try {
    const recipientId = String(params.recipientUserId || '').trim();
    const noteId = String(params.noteId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(recipientId) || !noteId) {
      return 0;
    }

    const candidates: any[] = await Notification.find({
      userId: recipientId,
      entityType: 'note_reminder',
      entityId: noteId,
      type: 'NOTE_REMINDER_INVITE',
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    let updatedCount = 0;
    for (const doc of candidates) {
      const nextMeta = {
        ...(doc.metadata || {}),
        noteId,
        requestStatus: params.requestStatus,
        ...(params.reminderAtIso ? { reminderAt: params.reminderAtIso } : {}),
        respondedAt: new Date().toISOString(),
      };
      const titleLabel = params.noteTitle ? `"${params.noteTitle}"` : 'Shared alarm';
      const nextMessage =
        params.requestStatus === 'APPROVED'
          ? `${titleLabel} — Reminder set! It will ring on your phone.`
          : params.requestStatus === 'DECLINED'
            ? `${titleLabel} — Rejected.`
            : params.requestStatus === 'EXPIRED'
              ? `${titleLabel} — Reminder time has expired.`
              : `${titleLabel} — Cancelled by sender.`;

      const updated: any = await Notification.findByIdAndUpdate(
        doc._id,
        {
          $set: {
            metadata: nextMeta,
            message: nextMessage,
            ...(params.markRead !== false ? { isRead: true } : {}),
          },
        },
        { new: true }
      ).lean();

      if (updated) {
        updatedCount += 1;
        emitUserNotificationUpdated(recipientId, {
          ...updated,
          id: String(updated._id),
          notificationId: String(updated._id),
        });
      }
    }
    return updatedCount;
  } catch (err) {
    console.error('[Notifications] updateNoteReminderInviteNotificationState error:', err);
    return 0;
  }
}

export async function notifyTournamentAdminsAndOrganizers(params: {
  tournamentId?: mongoose.Types.ObjectId | string | null;
  type: NotificationType;
  title: string;
  message: string;
  entityType: string;
  entityId: string;
  link: string;
  dedupeKeyPrefix: string;
  metadata?: Record<string, string>;
}): Promise<number> {
  try {
    const adminUsers = await User.find({
      isActive: true,
      role: { $in: ['SUPER_ADMIN', 'ADMIN', 'TOURNAMENT_ORGANIZER'] },
    })
      .select('_id role assignedTournamentIds permissions')
      .lean();

    let tournamentCreatorId = '';
    const tidStr = params.tournamentId ? params.tournamentId.toString() : '';
    if (tidStr && mongoose.Types.ObjectId.isValid(tidStr)) {
      const tr = await Tournament.findById(tidStr).select('createdBy').lean();
      if (tr?.createdBy) tournamentCreatorId = tr.createdBy.toString();
    }

    const targets = adminUsers.filter((u: any) => {
      if (u.role === 'SUPER_ADMIN' || u.role === 'ADMIN') return true;
      if (!tidStr) return true;
      if (tournamentCreatorId && u._id.toString() === tournamentCreatorId) return true;
      return (u.assignedTournamentIds || []).some((id: any) => id.toString() === tidStr);
    });

    let count = 0;
    for (const target of targets) {
      await notifyUser({
        userId: target._id,
        type: params.type,
        title: params.title,
        message: params.message,
        entityType: params.entityType,
        entityId: params.entityId,
        link: params.link,
        dedupeKey: `${params.dedupeKeyPrefix}-${target._id.toString()}`,
        metadata: params.metadata,
      });
      count += 1;
    }
    return count;
  } catch (err) {
    console.error('[Notifications] notifyTournamentAdminsAndOrganizers error:', err);
    return 0;
  }
}

export async function dispatchMatchNotifications(params: {
  type: NotificationType;
  title: string;
  message: string;
  entityType: string;
  entityId: string;
  link: string;
  dedupeKey: string;
  teamIds?: Array<mongoose.Types.ObjectId | string | null | undefined>;
  tournamentId?: mongoose.Types.ObjectId | string | null;
  playerIds?: Array<mongoose.Types.ObjectId | string | null | undefined>;
  includeAllSpectatorsIfNoFollowers?: boolean;
  metadata?: Record<string, string>;
}): Promise<number> {
  try {
    const validTeamIds = (params.teamIds || [])
      .map((id) => (id ? id.toString() : ''))
      .filter((id) => mongoose.Types.ObjectId.isValid(id));

    const validTournamentId =
      params.tournamentId && mongoose.Types.ObjectId.isValid(params.tournamentId.toString())
        ? params.tournamentId.toString()
        : '';

    const validPlayerIds = (params.playerIds || [])
      .map((id) => (id ? id.toString() : ''))
      .filter((id) => mongoose.Types.ObjectId.isValid(id));

    const prefField = preferenceKeyForType(params.type);
    const query: Record<string, unknown> = {
      isActive: true,
      [`notificationPreferences.${prefField}`]: { $ne: false },
    };

    const orConditions: Record<string, unknown>[] = [];
    if (validTeamIds.length > 0) {
      orConditions.push({ followedTeamIds: { $in: validTeamIds } });
    }
    if (validTournamentId) {
      orConditions.push({ followedTournamentIds: validTournamentId });
    }
    if (validPlayerIds.length > 0) {
      orConditions.push({ followedPlayerIds: { $in: validPlayerIds } });
    }

    if (orConditions.length > 0) {
      if (params.includeAllSpectatorsIfNoFollowers) {
        orConditions.push({ role: 'SPECTATOR' });
      }
      query.$or = orConditions;
    }

    const recipients = await User.find(query).select('_id').limit(500).lean();
    if (recipients.length === 0) return 0;

    let createdCount = 0;
    const CHUNK_SIZE = 25;
    const safeTitle = params.title.slice(0, 160);
    const safeMessage = params.message.slice(0, 400);

    for (let i = 0; i < recipients.length; i += CHUNK_SIZE) {
      const chunk = recipients.slice(i, i + CHUNK_SIZE);
      await Promise.all(
        chunk.map(async (r) => {
          const uid = r._id.toString();
          try {
            const doc = await Notification.findOneAndUpdate(
              { userId: r._id, dedupeKey: params.dedupeKey },
              {
                $setOnInsert: {
                  userId: r._id,
                  type: params.type,
                  title: safeTitle,
                  message: safeMessage,
                  entityType: params.entityType,
                  entityId: params.entityId,
                  link: params.link,
                  metadata: params.metadata || {},
                  dedupeKey: params.dedupeKey,
                  isRead: false,
                },
              },
              { upsert: true, new: true }
            ).lean();
            if (doc) {
              createdCount += 1;
              emitUserNotification(uid, {
                ...doc,
                id: doc._id.toString(),
              });
              void sendWebPushToUser(uid, {
                title: safeTitle,
                body: safeMessage,
                url: params.link || '/notifications',
                tag: params.dedupeKey,
                data: { entityType: params.entityType, entityId: params.entityId, type: params.type },
              });
            }
          } catch {
            // Ignore duplicate dedupeKey race
          }
        })
      );
    }
    return createdCount;
  } catch (err) {
    console.error('[Notifications] Dispatch error:', err);
    return 0;
  }
}

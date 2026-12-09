import type mongoose from 'mongoose';
import { PlayerProfile } from '../models/PlayerProfile.ts';

export interface CompletedPlayerProfileSummary {
  _id: mongoose.Types.ObjectId;
  uniquePlayerId: string;
  approvalStatus: 'APPROVED';
  fullName?: string;
}

/**
 * Returns the user's completed, approved PlayerProfile with an issued uniquePlayerId,
 * or null if the user has not completed their Player ID yet.
 */
export async function findCompletedPlayerProfile(
  userId: mongoose.Types.ObjectId | string | undefined | null
): Promise<CompletedPlayerProfileSummary | null> {
  if (!userId) return null;
  const prof: any = await PlayerProfile.findOne({ userId })
    .select('_id uniquePlayerId approvalStatus fullName')
    .lean();
  if (!prof || prof.approvalStatus !== 'APPROVED' || !prof.uniquePlayerId) {
    return null;
  }
  return prof as CompletedPlayerProfileSummary;
}

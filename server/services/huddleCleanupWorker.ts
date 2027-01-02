import { Huddle, HuddleView } from '../models/Huddle.ts';
import { deleteStoredCommunityMedia } from './communityMediaStorage.ts';

const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;

let workerTimer: NodeJS.Timeout | null = null;
let cleanupInFlight = false;

export async function deleteHuddleWithMedia(huddleId: string): Promise<{
  ok: boolean;
  mediaDeleted: boolean;
  error?: string;
}> {
  const doc: any = await Huddle.findById(huddleId);
  if (!doc) return { ok: true, mediaDeleted: true };

  doc.isDeleted = true;
  doc.cleanupStatus = 'cleanup_pending';
  await doc.save();

  const hasCloudOrLocalMedia = Boolean(doc.mediaPublicId || doc.mediaUrl);
  let mediaDeleted = true;
  if (hasCloudOrLocalMedia && doc.mediaType !== 'text') {
    const cleanUrl = String(doc.mediaUrl || '').trim();
    const stillReferenced = cleanUrl
      ? await Huddle.exists({
          _id: { $ne: doc._id },
          mediaUrl: cleanUrl,
          isDeleted: { $ne: true },
          cleanupStatus: 'active',
          expiresAt: { $gt: new Date() },
        }).catch(() => false)
      : false;
    if (!stillReferenced) {
      mediaDeleted = await deleteStoredCommunityMedia({
        url: doc.mediaUrl,
        publicId: doc.mediaPublicId,
        resourceType: doc.mediaResourceType || (doc.mediaType === 'video' ? 'video' : 'image'),
      });
    }
  }

  if (!mediaDeleted) {
    doc.cleanupAttempts = Number(doc.cleanupAttempts || 0) + 1;
    doc.lastCleanupError = 'Media asset deletion returned false; queued for retry.';
    await doc.save();
    return {
      ok: false,
      mediaDeleted: false,
      error: doc.lastCleanupError,
    };
  }

  await HuddleView.deleteMany({ huddleId: doc._id });
  await Huddle.deleteOne({ _id: doc._id });
  try {
    const { StoryHighlight } = await import('../models/HuddleEcosystem.ts');
    await StoryHighlight.updateMany(
      { huddleIds: doc._id },
      { $pull: { huddleIds: doc._id } }
    );
  } catch {
    // Non-fatal highlight cleanup
  }
  return { ok: true, mediaDeleted: true };
}

export async function runHuddleExpirationCleanup(): Promise<{
  processed: number;
  deleted: number;
  retried: number;
}> {
  if (cleanupInFlight) {
    return { processed: 0, deleted: 0, retried: 0 };
  }
  cleanupInFlight = true;
  let processed = 0;
  let deleted = 0;
  let retried = 0;

  try {
    const now = new Date();
    const candidates = await Huddle.find({
      $or: [
        { expiresAt: { $lte: now }, isArchived: { $ne: true } },
        { cleanupStatus: 'cleanup_pending' },
        { isDeleted: true },
      ],
    })
      .limit(100)
      .lean();

    for (const item of candidates) {
      processed += 1;
      const attempts = Number((item as any).cleanupAttempts || 0);
      if (attempts >= 12) {
        // Avoid infinite retry loops on permanently broken external references; clean DB after 12 attempts
        await HuddleView.deleteMany({ huddleId: item._id });
        await Huddle.deleteOne({ _id: item._id });
        deleted += 1;
        continue;
      }

      const result = await deleteHuddleWithMedia(String(item._id));
      if (result.ok) {
        deleted += 1;
      } else {
        retried += 1;
      }
    }
  } catch (err) {
    console.warn('[HuddleCleanup] Worker cycle warning:', err);
  } finally {
    cleanupInFlight = false;
  }

  if (deleted > 0 || retried > 0) {
    console.log(
      `[HuddleCleanup] Processed=${processed}, deleted=${deleted}, queuedForRetry=${retried}`
    );
  }

  return { processed, deleted, retried };
}

export function initHuddleCleanupWorker(): void {
  if (workerTimer) return;
  // Run startup catch-up cleanup for any Huddles that expired while offline
  runHuddleExpirationCleanup().catch((err) => {
    console.warn('[HuddleCleanup] Startup catch-up warning:', err);
  });

  workerTimer = setInterval(() => {
    runHuddleExpirationCleanup().catch(() => {});
  }, CLEANUP_INTERVAL_MS);
  workerTimer.unref?.();
}

export function stopHuddleCleanupWorker(): void {
  if (workerTimer) {
    clearInterval(workerTimer);
    workerTimer = null;
  }
}

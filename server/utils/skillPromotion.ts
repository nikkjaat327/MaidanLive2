import mongoose from 'mongoose';
import { Reel } from '../models/Reel.ts';
import {
  buildCloudinaryReelPlaybackUrl,
  buildCloudinaryReelThumbnailUrl,
  isTrustedCloudinaryVideoUrl,
} from '../services/cloudinaryService.ts';
import { deriveServerVideoThumbnailUrl } from '../services/communityMediaStorage.ts';
import { MAX_SHORT_VIDEO_TOLERANCE_SECONDS } from './videoDuration.ts';

export function computeSkillAspectRatioLabel(width: number | null, height: number | null): string {
  if (!width || !height || width <= 0 || height <= 0) return '9:16';
  if (height >= width * 1.45) return '9:16';
  if (height > width) return '4:5';
  if (width >= height * 1.45) return '16:9';
  return '1:1';
}

function inferVideoMimeFromUrl(url: string): string {
  const clean = String(url || '').split('?')[0].toLowerCase();
  if (clean.endsWith('.webm')) return 'video/webm';
  if (clean.endsWith('.mov')) return 'video/quicktime';
  if (clean.endsWith('.3gp')) return 'video/3gpp';
  if (clean.endsWith('.3g2')) return 'video/3gpp2';
  if (clean.endsWith('.mkv')) return 'video/x-matroska';
  return 'video/mp4';
}

export interface PromotablePostMediaItem {
  type: 'image' | 'video';
  url: string;
  publicId?: string;
  resourceType?: string;
  thumbnailUrl?: string;
  durationSeconds?: number | null;
  width?: number | null;
  height?: number | null;
  skillId?: string;
}

export async function promotePostVideosToSkills<T extends PromotablePostMediaItem>(params: {
  authorUserId: string;
  caption?: string;
  sportType?: string;
  mediaItems: T[];
}): Promise<{ mediaItems: T[]; createdReelIds: string[]; changed: boolean }> {
  const { authorUserId, caption = '', sportType = '', mediaItems } = params;
  if (!Array.isArray(mediaItems) || mediaItems.length === 0) {
    return { mediaItems, createdReelIds: [], changed: false };
  }

  const createdReelIds: string[] = [];
  let changed = false;

  for (const item of mediaItems) {
    if (!item || item.type !== 'video' || !item.url) continue;
    if (
      typeof item.durationSeconds === 'number' &&
      Number.isFinite(item.durationSeconds) &&
      item.durationSeconds > MAX_SHORT_VIDEO_TOLERANCE_SECONDS
    ) {
      continue;
    }

    const existingId = String(item.skillId || '').trim();
    if (existingId && mongoose.Types.ObjectId.isValid(existingId)) {
      const existingById: any = await Reel.findById(existingId).select('_id isDeleted').lean();
      if (existingById && !existingById.isDeleted) {
        continue;
      }
    }

    const existingByUrl: any = await Reel.findOne({
      authorUserId,
      isDeleted: { $ne: true },
      $or: [{ rawUrl: item.url }, { playbackUrl: item.url }],
    })
      .select('_id')
      .lean();

    if (existingByUrl) {
      item.skillId = String(existingByUrl._id);
      changed = true;
      continue;
    }

    const isCloud = isTrustedCloudinaryVideoUrl(item.url);
    const storageProvider: 'cloudinary' | 'local' = isCloud ? 'cloudinary' : 'local';
    const playbackUrl = isCloud
      ? buildCloudinaryReelPlaybackUrl(item.url, 'standard')
      : item.url;
    const dataSaverUrl = isCloud
      ? buildCloudinaryReelPlaybackUrl(item.url, 'data_saver')
      : item.url;
    const thumbnailUrl =
      deriveServerVideoThumbnailUrl(item.url, item.thumbnailUrl) ||
      (isCloud ? buildCloudinaryReelThumbnailUrl(item.url) : '');
    const width = typeof item.width === 'number' && item.width > 0 ? Math.round(item.width) : null;
    const height =
      typeof item.height === 'number' && item.height > 0 ? Math.round(item.height) : null;
    const dur =
      typeof item.durationSeconds === 'number' &&
      Number.isFinite(item.durationSeconds) &&
      item.durationSeconds > 0
        ? Number(item.durationSeconds.toFixed(2))
        : 0;

    const created: any = await Reel.create({
      authorUserId,
      caption: String(caption || '').slice(0, 1000),
      sportType: String(sportType || '').slice(0, 60),
      playbackUrl,
      dataSaverUrl,
      thumbnailUrl,
      rawUrl: item.url,
      cloudinaryPublicId: String(item.publicId || '').slice(0, 240),
      storageProvider,
      mimeType: inferVideoMimeFromUrl(item.url),
      bytes: 0,
      durationSeconds: dur,
      width,
      height,
      aspectRatio: computeSkillAspectRatioLabel(width, height),
      uploadStatus: 'UPLOADED',
      processingStatus: 'READY',
      processingError: '',
    });

    const newId = String(created._id);
    item.skillId = newId;
    createdReelIds.push(newId);
    changed = true;
  }

  return { mediaItems, createdReelIds, changed };
}

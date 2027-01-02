import fs from 'fs';
import mongoose from 'mongoose';
import { Router } from 'express';
import type { Response } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import {
  authenticate,
  optionalAuthenticate,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import {
  Reel,
  ReelBookmark,
  ReelComment,
  ReelCommentLike,
  ReelFeedback,
  ReelLike,
} from '../models/Reel.ts';
import { Notification } from '../models/Notification.ts';
import { PlayerProfile, PlayerSportProfile } from '../models/PlayerProfile.ts';
import { User } from '../models/User.ts';
import { UserFollow } from '../models/UserFollow.ts';
import {
  buildCloudinaryReelPlaybackUrl,
  buildCloudinaryReelThumbnailUrl,
  createSignedReelUploadParams,
  deleteFromCloudinary,
  getCloudinaryUsageStatus,
  getReelsUploadConfig,
  isTrustedCloudinaryVideoUrl,
  uploadBufferToCloudinary,
} from '../services/cloudinaryService.ts';
import {
  deleteStoredCommunityMedia,
  deriveServerVideoThumbnailUrl,
  loadCommunityMediaFallbackFromDb,
  resolveSafeCommunityMediaPath,
  storeCommunityMediaBuffer,
} from '../services/communityMediaStorage.ts';
import { isMediaUrlStillReferenced } from '../services/mediaReferenceService.ts';
import {
  ALLOWED_VIDEO_MIMES,
  needsMobileVideoTranscode,
  normalizeMobileVideoMime,
  validateVideoDurationLimit,
} from '../utils/videoDuration.ts';
import {
  createWatermarkedVideoFile,
  extractVideoThumbnailBuffer,
  probeVideoWithFfmpeg,
  transcodeOrTrimVideoWithFfmpeg,
} from '../utils/videoThumbnail.ts';
import { sanitizeImageUrl, sanitizeText } from '../utils/sanitize.ts';
import { notifyUser } from '../utils/notifications.ts';
import { emitCommunityEvent } from '../socket/index.ts';

const router = Router();

const ALLOWED_REEL_VIDEO_MIMES = ALLOWED_VIDEO_MIMES;
const ALLOWED_THUMB_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const signatureLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many Skill upload requests. Please wait a few minutes.' },
});

const localUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

const recentViewCache = new Map<string, number>();

function recordViewAllowed(key: string): boolean {
  const now = Date.now();
  const prev = recentViewCache.get(key) || 0;
  if (now - prev < 30_000) return false;
  recentViewCache.set(key, now);
  if (recentViewCache.size > 5000) {
    const cutoff = now - 60_000;
    for (const [k, ts] of recentViewCache.entries()) {
      if (ts < cutoff) recentViewCache.delete(k);
    }
  }
  return true;
}

function normalizeVideoMime(rawMime: string, fileName = '', buffer?: Buffer | null): string {
  return normalizeMobileVideoMime(rawMime, fileName, buffer);
}

function computeAspectRatioLabel(width: number | null, height: number | null): string {
  if (!width || !height || width <= 0 || height <= 0) return '9:16';
  if (height >= width * 1.45) return '9:16';
  if (height > width) return '4:5';
  if (width >= height * 1.45) return '16:9';
  return '1:1';
}

function isValidLocalMediaUrl(rawUrl: string): boolean {
  const trimmed = String(rawUrl || '').trim();
  return /^\/api\/community\/media\/(?:files|thumbnail)\/[a-zA-Z0-9._-]+$/.test(trimmed);
}

function isAdminViewer(user: any): boolean {
  return (
    user?.role === 'ADMIN' ||
    user?.role === 'SUPER_ADMIN' ||
    user?.role === 'MODERATOR'
  );
}

async function getViewerAccessContext(viewerUserId: string) {
  const blockedIds = new Set<string>();
  const followingIds = new Set<string>();
  if (!viewerUserId || !mongoose.Types.ObjectId.isValid(viewerUserId)) {
    return { blockedIds, followingIds };
  }
  const [me, followingRows] = await Promise.all([
    User.findById(viewerUserId).select('blockedUserIds').lean(),
    UserFollow.find({ followerUserId: viewerUserId, status: 'ACCEPTED' })
      .select('followingUserId')
      .lean(),
  ]);
  for (const id of ((me as any)?.blockedUserIds || []) as any[]) {
    blockedIds.add(String(id));
  }
  for (const row of followingRows as any[]) {
    followingIds.add(String(row.followingUserId));
  }
  return { blockedIds, followingIds };
}

export async function hydrateReels(reels: any[], viewerUserId: string) {
  if (reels.length === 0) return [];
  const reelIds = reels.map((r) => String(r._id));
  const authorIds = Array.from(
    new Set(
      reels
        .map((r) => String(r.authorUserId))
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
    )
  );

  const [authors, myLikes, myBookmarks, myFollowingRows, playerProfiles, playerSports] =
    await Promise.all([
      authorIds.length
        ? User.find({ _id: { $in: authorIds } })
            .select('name username avatarUrl city favoriteSport isPrivateProfile role isActive')
            .lean()
        : [],
      viewerUserId
        ? ReelLike.find({ reelId: { $in: reelIds }, userId: viewerUserId }).select('reelId').lean()
        : [],
      viewerUserId
        ? ReelBookmark.find({ reelId: { $in: reelIds }, userId: viewerUserId })
            .select('reelId')
            .lean()
        : [],
      viewerUserId && authorIds.length
        ? UserFollow.find({
            followerUserId: viewerUserId,
            followingUserId: { $in: authorIds },
            status: 'ACCEPTED',
          })
            .select('followingUserId')
            .lean()
        : [],
      authorIds.length
        ? PlayerProfile.find({ userId: { $in: authorIds }, approvalStatus: 'APPROVED' })
            .select('userId uniquePlayerId availabilityStatus availabilityNote')
            .lean()
        : [],
      authorIds.length
        ? PlayerSportProfile.find({ userId: { $in: authorIds } })
            .select('userId sportName playingRole playingPosition')
            .lean()
        : [],
    ]);

  const authorMap = new Map<string, any>(authors.map((u: any) => [String(u._id), u]));
  const likedSet = new Set(myLikes.map((l: any) => String(l.reelId)));
  const bookmarkedSet = new Set(myBookmarks.map((b: any) => String(b.reelId)));
  const followingSet = new Set(myFollowingRows.map((f: any) => String(f.followingUserId)));
  const playerProfileMap = new Map<string, any>(
    playerProfiles.map((p: any) => [String(p.userId), p])
  );
  const playerSportMap = new Map<string, any[]>();
  for (const sp of playerSports as any[]) {
    const uid = String(sp.userId);
    const list = playerSportMap.get(uid) || [];
    list.push(sp);
    playerSportMap.set(uid, list);
  }

  return reels.map((r: any) => {
    const id = String(r._id);
    const authorId = String(r.authorUserId);
    const author = authorMap.get(authorId) || null;
    const pProfile = playerProfileMap.get(authorId) || null;
    const pSports = playerSportMap.get(authorId) || [];
    const matchedSport =
      pSports.find(
        (s) => r.sportType && String(s.sportName || '').toLowerCase() === String(r.sportType).toLowerCase()
      ) || pSports[0];
    return {
      id,
      authorUserId: authorId,
      author: author
        ? {
            id: String(author._id),
            name: author.name || 'Athlete',
            username: author.username || '',
            avatarUrl: author.avatarUrl || '',
            favoriteSport: author.favoriteSport || '',
            city: author.city || '',
            isPrivateProfile: Boolean(author.isPrivateProfile),
            isFollowedByMe: followingSet.has(authorId),
            isVerifiedPlayer: Boolean(pProfile?.uniquePlayerId),
            uniquePlayerId: pProfile?.uniquePlayerId || '',
            availabilityStatus: pProfile?.availabilityStatus || 'NONE',
            availabilityNote: pProfile?.availabilityNote || '',
            primaryRole: matchedSport?.playingRole || matchedSport?.playingPosition || '',
          }
        : null,
      caption: r.caption || '',
      sportType: r.sportType || '',
      skillTag: r.skillTag || '',
      language: r.language || '',
      allowDownload: r.allowDownload !== false,
      coverTimestampSeconds:
        typeof r.coverTimestampSeconds === 'number' ? r.coverTimestampSeconds : null,
      playbackUrl: r.playbackUrl || '',
      dataSaverUrl: r.dataSaverUrl || r.playbackUrl || '',
      thumbnailUrl:
        r.thumbnailUrl || deriveServerVideoThumbnailUrl(r.playbackUrl || r.rawUrl),
      cloudinaryPublicId: r.cloudinaryPublicId || '',
      storageProvider: r.storageProvider || 'cloudinary',
      mimeType: r.mimeType || 'video/mp4',
      bytes: Number(r.bytes || 0),
      durationSeconds: Number(r.durationSeconds || 0),
      width: typeof r.width === 'number' ? r.width : null,
      height: typeof r.height === 'number' ? r.height : null,
      aspectRatio: r.aspectRatio || '9:16',
      uploadStatus: r.uploadStatus || 'UPLOADED',
      processingStatus: r.processingStatus || 'READY',
      processingError: r.processingError || '',
      likesCount: Number(r.likesCount || 0),
      bookmarksCount: Number(r.bookmarksCount || 0),
      commentsCount: Number(r.commentsCount || 0),
      sharesCount: Number(r.sharesCount || 0),
      viewsCount: Number(r.viewsCount || 0),
      likedByMe: viewerUserId ? likedSet.has(id) : false,
      bookmarkedByMe: viewerUserId ? bookmarkedSet.has(id) : false,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  });
}

router.get('/reels/config', async (_req, res: Response) => {
  try {
    const cfg = getReelsUploadConfig();
    const usage = await getCloudinaryUsageStatus();
    res.json({
      maxSizeMb: cfg.maxSizeMb,
      maxSizeBytes: cfg.maxSizeBytes,
      minDurationSeconds: cfg.minDurationSeconds,
      maxDurationSeconds: cfg.maxDurationSeconds,
      allowedMimeTypes: Array.from(ALLOWED_REEL_VIDEO_MIMES),
      cloudinaryConfigured: cfg.cloudinaryConfigured,
      allowLocalFallback: cfg.allowLocalFallback,
      usage: {
        available: usage.available,
        plan: usage.plan,
        limitReached: usage.limitReached,
        thresholdPercent: usage.thresholdPercent,
        maxUsedPercent: usage.maxUsedPercent,
        checkedAt: usage.checkedAt,
      },
    });
  } catch (err) {
    console.error('[Reels] Config fetch error:', err);
    res.status(500).json({ message: 'Failed to load Reels upload configuration.' });
  }
});

router.post(
  '/reels/upload-signature',
  authenticate,
  signatureLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const cfg = getReelsUploadConfig();
      const rawMime = String(req.body?.mimeType || '');
      const fileName = sanitizeText(req.body?.fileName || 'reel.mp4', 120);
      const mime = normalizeVideoMime(rawMime, fileName);
      const bytes = Number(req.body?.bytes || 0);
      const durationSeconds =
        req.body?.durationSeconds !== undefined && req.body?.durationSeconds !== null
          ? Number(req.body.durationSeconds)
          : undefined;

      if (!ALLOWED_REEL_VIDEO_MIMES.has(mime)) {
        res.status(400).json({
          message: 'Unsupported video format. Please upload MP4, WEBM, or MOV.',
        });
        return;
      }

      if (!Number.isFinite(bytes) || bytes <= 0) {
        res.status(400).json({ message: 'Valid video file size is required.' });
        return;
      }

      if (bytes > cfg.maxSizeBytes) {
        res.status(400).json({
          message: `Reel video must be ${cfg.maxSizeMb} MB or smaller.`,
        });
        return;
      }

      const durationCheck = validateVideoDurationLimit({
        clientDurationSeconds: durationSeconds,
        minSeconds: cfg.minDurationSeconds,
        maxSeconds: cfg.maxDurationSeconds,
      });
      if (!durationCheck.ok) {
        res.status(400).json({ message: durationCheck.reason || 'Invalid Reel duration.' });
        return;
      }

      if (cfg.cloudinaryConfigured) {
        const usage = await getCloudinaryUsageStatus();
        if (usage.limitReached) {
          res.status(429).json({
            code: 'CLOUDINARY_QUOTA_EXCEEDED',
            message: `Cloudinary free-tier limit reached (${usage.maxUsedPercent}% used of ${usage.thresholdPercent}% cap). New uploads are paused to avoid extra charges.`,
            usage,
          });
          return;
        }

        if (req.body?.nativeUpload === true) {
          const safeUserSuffix = String(req.user!._id).slice(-8);
          res.json({
            mode: 'cloudinary_server',
            uploadUrl: '/api/reels/upload-local',
            publicId: `native_reel_${safeUserSuffix}_${Date.now()}`,
            config: {
              maxSizeMb: cfg.maxSizeMb,
              maxSizeBytes: cfg.maxSizeBytes,
              minDurationSeconds: cfg.minDurationSeconds,
              maxDurationSeconds: cfg.maxDurationSeconds,
            },
            usage: {
              plan: usage.plan,
              maxUsedPercent: usage.maxUsedPercent,
              thresholdPercent: usage.thresholdPercent,
            },
          });
          return;
        }

        const signed = createSignedReelUploadParams({
          userId: String(req.user!._id),
          fileName,
        });

        res.json({
          ...signed,
          config: {
            maxSizeMb: cfg.maxSizeMb,
            maxSizeBytes: cfg.maxSizeBytes,
            minDurationSeconds: cfg.minDurationSeconds,
            maxDurationSeconds: cfg.maxDurationSeconds,
          },
          usage: {
            plan: usage.plan,
            maxUsedPercent: usage.maxUsedPercent,
            thresholdPercent: usage.thresholdPercent,
          },
        });
        return;
      }

      if (!cfg.allowLocalFallback) {
        res.status(503).json({
          code: 'CLOUDINARY_NOT_CONFIGURED',
          message: 'Cloudinary video storage is not configured on this server.',
        });
        return;
      }

      const safeUserSuffix = String(req.user!._id).slice(-8);
      res.json({
        mode: 'local_fallback',
        uploadUrl: '/api/reels/upload-local',
        folder: 'maidanlive/reels',
        publicId: `local_reel_${safeUserSuffix}_${Date.now()}`,
        config: {
          maxSizeMb: cfg.maxSizeMb,
          maxSizeBytes: cfg.maxSizeBytes,
          minDurationSeconds: cfg.minDurationSeconds,
          maxDurationSeconds: cfg.maxDurationSeconds,
        },
      });
    } catch (err) {
      console.error('[Reels] Signature generation error:', err);
      res.status(500).json({ message: 'Failed to initialize Reel upload.' });
    }
  }
);

router.post(
  '/reels/upload-local',
  authenticate,
  signatureLimiter,
  localUpload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
  ]),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const cfg = getReelsUploadConfig();
      if (!cfg.cloudinaryConfigured && !cfg.allowLocalFallback) {
        res.status(503).json({ message: 'Local fallback Reel uploads are disabled.' });
        return;
      }

      if (cfg.cloudinaryConfigured) {
        const usage = await getCloudinaryUsageStatus();
        if (usage.limitReached) {
          res.status(429).json({
            code: 'CLOUDINARY_QUOTA_EXCEEDED',
            message: `Cloudinary free-tier limit reached (${usage.maxUsedPercent}% used of ${usage.thresholdPercent}% cap). New uploads are paused to avoid extra charges.`,
            usage,
          });
          return;
        }
      }

      const files = (req.files || {}) as Record<string, Express.Multer.File[]>;
      const videoFile = files.file?.[0];
      const thumbFile = files.thumbnail?.[0];
      if (!videoFile || !videoFile.buffer || videoFile.buffer.length === 0) {
        res.status(400).json({ message: 'Video file is required.' });
        return;
      }

      const mime = normalizeVideoMime(videoFile.mimetype, videoFile.originalname, videoFile.buffer);
      if (!ALLOWED_REEL_VIDEO_MIMES.has(mime)) {
        res.status(400).json({
          message: 'Unsupported video format. Please upload MP4, WEBM, MOV, 3GP, or MKV.',
        });
        return;
      }

      if (videoFile.buffer.length > cfg.maxSizeBytes) {
        res.status(400).json({
          message: `Reel video must be ${cfg.maxSizeMb} MB or smaller.`,
        });
        return;
      }

      const clientDurRaw = req.body?.durationSeconds;
      const clientDuration =
        clientDurRaw !== undefined && clientDurRaw !== '' ? Number(clientDurRaw) : undefined;
      const durCheck = validateVideoDurationLimit({
        buffer: videoFile.buffer,
        mimeType: mime,
        fileName: videoFile.originalname,
        clientDurationSeconds: clientDuration,
        minSeconds: cfg.minDurationSeconds,
        maxSeconds: cfg.maxDurationSeconds,
      });
      if (!durCheck.ok) {
        res.status(400).json({ message: durCheck.reason || 'Invalid Reel duration.' });
        return;
      }

      let finalBuffer = videoFile.buffer;
      let finalMime = mime;
      let finalName = videoFile.originalname || 'reel.mp4';
      let detectedDuration = durCheck.durationSeconds;
      let probedWidth: number | null = null;
      let probedHeight: number | null = null;

      if (detectedDuration === null) {
        const probed = await probeVideoWithFfmpeg({
          buffer: finalBuffer,
          fileNameOrMime: finalName || finalMime,
        }).catch(() => null);
        if (probed) {
          probedWidth = probed.width;
          probedHeight = probed.height;
          if (typeof probed.durationSeconds === 'number') {
            if (probed.durationSeconds < cfg.minDurationSeconds - 0.25) {
              res.status(400).json({
                message: `Skill video must be at least ${cfg.minDurationSeconds} second${cfg.minDurationSeconds === 1 ? '' : 's'} long.`,
              });
              return;
            }
            if (probed.durationSeconds > cfg.maxDurationSeconds + 0.5) {
              res.status(400).json({
                message: `Skill video cannot exceed ${cfg.maxDurationSeconds} seconds (detected ${probed.durationSeconds.toFixed(1)}s).`,
              });
              return;
            }
            detectedDuration = probed.durationSeconds;
          }
        }
      }

      if (needsMobileVideoTranscode(finalMime, finalName) || finalBuffer.length > 12 * 1024 * 1024) {
        const transcoded = await transcodeOrTrimVideoWithFfmpeg({
          inputBuffer: finalBuffer,
          fileNameOrMime: finalName || finalMime,
          maxDimension: 1280,
        }).catch(() => null);
        if (transcoded && transcoded.buffer.length > 0) {
          finalBuffer = transcoded.buffer;
          finalMime = 'video/mp4';
          finalName = `${finalName.replace(/\.[^/.]+$/, '') || 'reel'}.mp4`;
          if (typeof transcoded.durationSeconds === 'number') {
            detectedDuration = transcoded.durationSeconds;
          }
          if (transcoded.width) probedWidth = transcoded.width;
          if (transcoded.height) probedHeight = transcoded.height;
        }
      }

      let storageProviderUsed: 'cloudinary' | 'local' = cfg.cloudinaryConfigured
        ? 'cloudinary'
        : 'local';
      let storedVideo: {
        url: string;
        publicId?: string;
        thumbnailUrl?: string;
        width?: number;
        height?: number;
      };

      if (cfg.cloudinaryConfigured) {
        try {
          storedVideo = await uploadBufferToCloudinary({
            buffer: finalBuffer,
            fileName: finalName,
            mimeType: finalMime,
            folder: 'maidanlive/reels',
          });
        } catch (cloudErr) {
          if (!cfg.allowLocalFallback) {
            throw cloudErr;
          }
          console.warn('[Reels] Cloudinary upload failed, falling back to local store:', cloudErr);
          storageProviderUsed = 'local';
          storedVideo = await storeCommunityMediaBuffer({
            buffer: finalBuffer,
            fileName: finalName,
            mimeType: finalMime,
            folder: 'maidanlive/reels',
            ownerUserId: String(req.user!._id),
          });
        }
      } else {
        storedVideo = await storeCommunityMediaBuffer({
          buffer: finalBuffer,
          fileName: finalName,
          mimeType: finalMime,
          folder: 'maidanlive/reels',
          ownerUserId: String(req.user!._id),
        });
      }

      let thumbnailUrl = storedVideo.thumbnailUrl || '';
      if (
        thumbFile &&
        thumbFile.buffer &&
        thumbFile.buffer.length > 0 &&
        thumbFile.buffer.length <= 2 * 1024 * 1024
      ) {
        const thumbMime = String(thumbFile.mimetype || '').split(';')[0].trim().toLowerCase();
        if (ALLOWED_THUMB_IMAGE_MIMES.has(thumbMime)) {
          const storedThumb = await storeCommunityMediaBuffer({
            buffer: thumbFile.buffer,
            fileName: thumbFile.originalname || 'reel-thumb.jpg',
            mimeType: thumbMime,
            folder: 'maidanlive/reels/thumbs',
            ownerUserId: String(req.user!._id),
          }).catch(() => null);
          if (storedThumb?.url) {
            thumbnailUrl = storedThumb.url;
          }
        }
      }

      const rawCoverTs =
        req.body?.coverTimestampSeconds !== undefined && req.body?.coverTimestampSeconds !== ''
          ? Number(req.body.coverTimestampSeconds)
          : 0.5;
      const coverSeek = Number.isFinite(rawCoverTs) && rawCoverTs >= 0 ? rawCoverTs : 0.5;

      if (!thumbnailUrl) {
        const extractedThumb = await extractVideoThumbnailBuffer(
          finalBuffer,
          finalName || finalMime,
          coverSeek
        );
        if (extractedThumb && extractedThumb.length > 0) {
          const storedThumb = await storeCommunityMediaBuffer({
            buffer: extractedThumb,
            fileName: 'reel-thumb.jpg',
            mimeType: 'image/jpeg',
            folder: 'maidanlive/reels/thumbs',
            ownerUserId: String(req.user!._id),
          }).catch(() => null);
          if (storedThumb?.url) {
            thumbnailUrl = storedThumb.url;
          }
        }
      }

      if (!thumbnailUrl) {
        thumbnailUrl = deriveServerVideoThumbnailUrl(storedVideo.url);
      }

      const width = Number(req.body?.width) || storedVideo.width || probedWidth || null;
      const height = Number(req.body?.height) || storedVideo.height || probedHeight || null;

      res.status(201).json({
        storageProvider: storageProviderUsed,
        rawUrl: storedVideo.url,
        playbackUrl: storedVideo.url,
        dataSaverUrl: storedVideo.url,
        thumbnailUrl,
        publicId: storedVideo.publicId || '',
        bytes: finalBuffer.length,
        mimeType: finalMime,
        durationSeconds: detectedDuration ?? 0,
        width: Number.isFinite(width) && width! > 0 ? width : null,
        height: Number.isFinite(height) && height! > 0 ? height : null,
      });
    } catch (err) {
      console.error('[Reels] Video upload error:', err);
      res.status(500).json({ message: 'Failed to store Reel video.' });
    }
  }
);

router.post('/reels', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const cfg = getReelsUploadConfig();
    const caption = sanitizeText(req.body?.caption || '', 1000);
    const sportType = sanitizeText(req.body?.sportType || '', 60);
    const skillTag = sanitizeText(req.body?.skillTag || '', 60);
    const language = sanitizeText(req.body?.language || '', 40);
    const allowDownload = req.body?.allowDownload !== false;
    const rawCoverTs =
      req.body?.coverTimestampSeconds !== undefined && req.body?.coverTimestampSeconds !== null
        ? Number(req.body.coverTimestampSeconds)
        : null;
    const coverTimestampSeconds =
      rawCoverTs !== null && Number.isFinite(rawCoverTs) && rawCoverTs >= 0 && rawCoverTs <= 180
        ? Number(rawCoverTs.toFixed(2))
        : null;
    const rawUrl = String(req.body?.rawUrl || req.body?.secureUrl || '').trim();
    const publicId = sanitizeText(req.body?.publicId || req.body?.cloudinaryPublicId || '', 240);
    const mimeType = normalizeVideoMime(String(req.body?.mimeType || 'video/mp4'), rawUrl);
    const bytes = Number(req.body?.bytes || 0);
    const durationSeconds = Number(req.body?.durationSeconds || 0);
    const width = Number(req.body?.width) || null;
    const height = Number(req.body?.height) || null;
    const requestedProvider = String(req.body?.storageProvider || '').trim();

    if (!rawUrl) {
      res.status(400).json({ message: 'Uploaded video URL is required.' });
      return;
    }

    if (bytes > cfg.maxSizeBytes) {
      res.status(400).json({ message: `Reel exceeds max allowed size (${cfg.maxSizeMb} MB).` });
      return;
    }

    const durationCheck = validateVideoDurationLimit({
      clientDurationSeconds: Number.isFinite(durationSeconds) ? durationSeconds : undefined,
      minSeconds: cfg.minDurationSeconds,
      maxSeconds: cfg.maxDurationSeconds,
    });
    if (!durationCheck.ok) {
      res.status(400).json({ message: durationCheck.reason || 'Invalid Reel duration.' });
      return;
    }

    let storageProvider: 'cloudinary' | 'local' = 'cloudinary';
    let playbackUrl = '';
    let dataSaverUrl = '';
    let thumbnailUrl = '';

    if (isTrustedCloudinaryVideoUrl(rawUrl)) {
      storageProvider = 'cloudinary';
      playbackUrl = buildCloudinaryReelPlaybackUrl(rawUrl, 'standard');
      dataSaverUrl = buildCloudinaryReelPlaybackUrl(rawUrl, 'data_saver');
      thumbnailUrl = buildCloudinaryReelThumbnailUrl(rawUrl, coverTimestampSeconds);
    } else if (
      (requestedProvider === 'local' || isValidLocalMediaUrl(rawUrl)) &&
      cfg.allowLocalFallback &&
      isValidLocalMediaUrl(rawUrl)
    ) {
      storageProvider = 'local';
      playbackUrl = rawUrl;
      dataSaverUrl = rawUrl;
      const rawThumb = String(req.body?.thumbnailUrl || '').trim();
      const cleanThumb = isValidLocalMediaUrl(rawThumb) ? rawThumb : sanitizeImageUrl(rawThumb) || '';
      thumbnailUrl = deriveServerVideoThumbnailUrl(rawUrl, cleanThumb);
    } else {
      res.status(400).json({
        message: 'Untrusted or invalid Reel video URL. Upload directly via MaidanLive.',
      });
      return;
    }

    const aspectRatio = computeAspectRatioLabel(
      width && Number.isFinite(width) ? width : null,
      height && Number.isFinite(height) ? height : null
    );

    const created: any = await Reel.create({
      authorUserId: req.user!._id,
      caption,
      sportType,
      skillTag,
      language,
      allowDownload,
      coverTimestampSeconds,
      playbackUrl,
      dataSaverUrl,
      thumbnailUrl,
      rawUrl,
      cloudinaryPublicId: publicId,
      storageProvider,
      mimeType: ALLOWED_REEL_VIDEO_MIMES.has(mimeType) ? mimeType : 'video/mp4',
      bytes: Number.isFinite(bytes) && bytes > 0 ? Math.round(bytes) : 0,
      durationSeconds:
        Number.isFinite(durationSeconds) && durationSeconds > 0
          ? Number(durationSeconds.toFixed(2))
          : 0,
      width: width && Number.isFinite(width) && width > 0 ? Math.round(width) : null,
      height: height && Number.isFinite(height) && height > 0 ? Math.round(height) : null,
      aspectRatio,
      uploadStatus: 'UPLOADED',
      processingStatus: 'READY',
      processingError: '',
    });

    const [hydrated] = await hydrateReels(
      [created.toObject ? created.toObject() : created],
      String(req.user!._id)
    );
    const isPrivateAuthor = Boolean((req.user as any)?.isPrivateProfile);
    emitCommunityEvent(
      'community:reel:created',
      isPrivateAuthor
        ? { reelId: hydrated.id, authorUserId: hydrated.authorUserId, isPrivateAuthor: true }
        : { reel: hydrated, isPrivateAuthor: false }
    );

    res.status(201).json({ reel: hydrated });
  } catch (err) {
    console.error('[Reels] Create error:', err);
    res.status(500).json({ message: 'Failed to publish Reel.' });
  }
});

router.get('/reels', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const viewerUserId = req.user?._id ? String(req.user._id) : '';
    const sportType = sanitizeText(req.query.sportType || '', 60);
    const skillTag = sanitizeText(req.query.skillTag || '', 60);
    const cityFilter = sanitizeText(req.query.city || '', 80).toLowerCase();
    const languageFilter = sanitizeText(req.query.language || '', 40);
    const verifiedOnly =
      String(req.query.verifiedOnly || '').trim().toLowerCase() === 'true' ||
      String(req.query.verifiedOnly || '').trim() === '1';
    const rawDurationRange = String(req.query.durationRange || '').trim().toLowerCase();
    const rawFeedMode = String(req.query.feedMode || 'for-you').trim().toLowerCase();
    const feedMode =
      rawFeedMode === 'following' || rawFeedMode === 'verified' ? rawFeedMode : 'for-you';
    const authorId = String(req.query.authorId || '').trim();
    const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 8));
    const page = Math.max(1, Number(req.query.page) || 1);
    const cursor = String(req.query.cursor || '').trim();

    const filter: Record<string, any> = {
      isDeleted: { $ne: true },
      isHidden: { $ne: true },
    };
    if (sportType) filter.sportType = sportType;
    if (skillTag) filter.skillTag = skillTag;
    if (languageFilter && languageFilter.toUpperCase() !== 'ALL') {
      const escapedLang = languageFilter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.language = new RegExp(`^${escapedLang}$`, 'i');
    }
    if (rawDurationRange === 'short') {
      filter.durationSeconds = { $gt: 0, $lte: 15 };
    } else if (rawDurationRange === 'medium') {
      filter.durationSeconds = { $gt: 15, $lte: 45 };
    } else if (rawDurationRange === 'long') {
      filter.durationSeconds = { $gt: 45 };
    }

    const { blockedIds, followingIds } = await getViewerAccessContext(viewerUserId);

    const applyVerified = feedMode === 'verified' || verifiedOnly;
    let allowedAuthorIds: Set<string> | null = null;

    if (feedMode === 'following') {
      if (!viewerUserId || followingIds.size === 0) {
        res.json({ reels: [], page, limit, hasMore: false, nextCursor: null });
        return;
      }
      allowedAuthorIds = new Set(followingIds);
    }

    if (applyVerified) {
      const approvedProfiles: any[] = await PlayerProfile.find({
        approvalStatus: 'APPROVED',
        uniquePlayerId: { $ne: null },
      })
        .select('userId')
        .lean();
      const verifiedSet = new Set(
        approvedProfiles.map((p) => String(p.userId)).filter((id) => mongoose.Types.ObjectId.isValid(id))
      );
      if (allowedAuthorIds) {
        allowedAuthorIds = new Set(Array.from(allowedAuthorIds).filter((id) => verifiedSet.has(id)));
      } else {
        allowedAuthorIds = verifiedSet;
      }
    }

    if (authorId && mongoose.Types.ObjectId.isValid(authorId)) {
      if (allowedAuthorIds && !allowedAuthorIds.has(authorId) && authorId !== viewerUserId) {
        res.json({ reels: [], page, limit, hasMore: false, nextCursor: null });
        return;
      }
      if (feedMode === 'following' && !followingIds.has(authorId) && authorId !== viewerUserId) {
        res.json({ reels: [], page, limit, hasMore: false, nextCursor: null });
        return;
      }
      filter.authorUserId = authorId;
    } else if (allowedAuthorIds) {
      if (allowedAuthorIds.size === 0) {
        res.json({ reels: [], page, limit, hasMore: false, nextCursor: null });
        return;
      }
      filter.authorUserId = { $in: Array.from(allowedAuthorIds) };
    }

    const skip = cursor ? 0 : (page - 1) * limit;
    if (cursor) {
      const parsedDate = new Date(cursor);
      if (!Number.isNaN(parsedDate.getTime())) {
        filter.createdAt = { $lt: parsedDate };
      }
    }

    const batchSize = Math.min(120, cityFilter ? limit * 8 : limit * 3);
    const candidates: any[] = await Reel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(batchSize)
      .lean();

    const candidateAuthorIds = Array.from(
      new Set(
        candidates
          .map((c) => String(c.authorUserId))
          .filter((id) => mongoose.Types.ObjectId.isValid(id))
      )
    );
    const authors = candidateAuthorIds.length
      ? await User.find({ _id: { $in: candidateAuthorIds } })
          .select('isActive isPrivateProfile blockedUserIds city')
          .lean()
      : [];
    const authorAccessMap = new Map<string, any>(authors.map((a: any) => [String(a._id), a]));

    const visible: any[] = [];
    for (const r of candidates) {
      const aId = String(r.authorUserId);
      const author = authorAccessMap.get(aId);
      if (!author || author.isActive === false) continue;
      if (cityFilter && !String(author.city || '').toLowerCase().includes(cityFilter)) {
        continue;
      }
      if (viewerUserId && aId !== viewerUserId) {
        if (blockedIds.has(aId)) continue;
        if ((author.blockedUserIds || []).some((bid: any) => String(bid) === viewerUserId)) {
          continue;
        }
        if (author.isPrivateProfile && !followingIds.has(aId)) {
          continue;
        }
      } else if (!viewerUserId && author.isPrivateProfile) {
        continue;
      }
      visible.push(r);
      if (visible.length >= limit + 1) break;
    }

    const hasMore = visible.length > limit;
    const sliced = visible.slice(0, limit);
    const hydrated = await hydrateReels(sliced, viewerUserId);
    const nextCursor =
      hasMore && sliced.length > 0
        ? new Date(sliced[sliced.length - 1].createdAt).toISOString()
        : null;

    res.json({
      reels: hydrated,
      page,
      limit,
      hasMore,
      nextCursor,
    });
  } catch (err) {
    console.error('[Reels] Feed error:', err);
    res.status(500).json({ message: 'Failed to load Reels.' });
  }
});

router.get('/reels/saved', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const viewerUserId = String(req.user!._id);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 30));
    const bookmarks: any[] = await ReelBookmark.find({ userId: viewerUserId })
      .sort({ createdAt: -1 })
      .limit(limit * 2)
      .lean();

    if (bookmarks.length === 0) {
      res.json({ reels: [] });
      return;
    }

    const orderedIds = bookmarks.map((b) => String(b.reelId));
    const docs: any[] = await Reel.find({
      _id: { $in: orderedIds },
      isDeleted: { $ne: true },
      isHidden: { $ne: true },
    }).lean();
    const docMap = new Map<string, any>(docs.map((d) => [String(d._id), d]));

    const authorIds = Array.from(
      new Set(
        docs
          .map((d) => String(d.authorUserId))
          .filter((id) => mongoose.Types.ObjectId.isValid(id))
      )
    );
    const [{ blockedIds, followingIds }, authors] = await Promise.all([
      getViewerAccessContext(viewerUserId),
      authorIds.length
        ? User.find({ _id: { $in: authorIds } })
            .select('isActive isPrivateProfile blockedUserIds')
            .lean()
        : [],
    ]);
    const authorMap = new Map<string, any>(authors.map((a: any) => [String(a._id), a]));

    const orderedVisible: any[] = [];
    for (const rid of orderedIds) {
      const r = docMap.get(rid);
      if (!r) continue;
      const aId = String(r.authorUserId);
      const author = authorMap.get(aId);
      if (!author || author.isActive === false) continue;
      if (aId !== viewerUserId && !isAdminViewer(req.user)) {
        if (blockedIds.has(aId)) continue;
        if ((author.blockedUserIds || []).some((bid: any) => String(bid) === viewerUserId)) {
          continue;
        }
        if (author.isPrivateProfile && !followingIds.has(aId)) continue;
      }
      orderedVisible.push(r);
      if (orderedVisible.length >= limit) break;
    }

    const hydrated = await hydrateReels(orderedVisible, viewerUserId);
    res.json({ reels: hydrated });
  } catch (err) {
    console.error('[Reels] Saved list error:', err);
    res.status(500).json({ message: 'Failed to load saved Reels.' });
  }
});

router.get('/reels/:id', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid Reel ID.' });
      return;
    }
    const reel: any = await Reel.findById(id).lean();
    if (!reel || reel.isDeleted || reel.isHidden) {
      res.status(404).json({ message: 'Reel not found.' });
      return;
    }

    const viewerUserId = req.user?._id ? String(req.user._id) : '';
    const authorId = String(reel.authorUserId);
    const author: any = await User.findById(authorId)
      .select('isActive isPrivateProfile blockedUserIds')
      .lean();
    if (!author || author.isActive === false) {
      res.status(404).json({ message: 'Reel unavailable.' });
      return;
    }

    if (viewerUserId !== authorId && !isAdminViewer(req.user)) {
      if (viewerUserId) {
        const { blockedIds, followingIds } = await getViewerAccessContext(viewerUserId);
        if (
          blockedIds.has(authorId) ||
          (author.blockedUserIds || []).some((bid: any) => String(bid) === viewerUserId)
        ) {
          res.status(403).json({ message: 'Reel unavailable.' });
          return;
        }
        if (author.isPrivateProfile && !followingIds.has(authorId)) {
          res.status(403).json({ message: 'Follow this private account to watch this Reel.' });
          return;
        }
      } else if (author.isPrivateProfile) {
        res.status(403).json({ message: 'Sign in and follow to watch this Reel.' });
        return;
      }
    }

    const [hydrated] = await hydrateReels([reel], viewerUserId);
    res.json({ reel: hydrated });
  } catch (err) {
    console.error('[Reels] Detail error:', err);
    res.status(500).json({ message: 'Failed to load Reel.' });
  }
});

router.get(
  '/reels/:id/download',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid Reel ID.' });
        return;
      }

      const reel: any = await Reel.findById(id).lean();
      if (!reel || reel.isDeleted || reel.isHidden) {
        res.status(404).json({ message: 'Skill video not found.' });
        return;
      }

      const viewerUserId = req.user?._id ? String(req.user._id) : '';
      const authorId = String(reel.authorUserId);
      const author: any = await User.findById(authorId)
        .select('name username isActive isPrivateProfile blockedUserIds')
        .lean();
      if (!author || author.isActive === false) {
        res.status(404).json({ message: 'Skill video unavailable.' });
        return;
      }

      if (viewerUserId !== authorId && !isAdminViewer(req.user)) {
        if (reel.allowDownload === false) {
          res.status(403).json({
            message: 'The creator has turned off downloads for this Skill video.',
          });
          return;
        }
        if (viewerUserId) {
          const { blockedIds, followingIds } = await getViewerAccessContext(viewerUserId);
          if (
            blockedIds.has(authorId) ||
            (author.blockedUserIds || []).some((bid: any) => String(bid) === viewerUserId)
          ) {
            res.status(403).json({ message: 'Skill video unavailable.' });
            return;
          }
          if (author.isPrivateProfile && !followingIds.has(authorId)) {
            res.status(403).json({ message: 'Follow this private account to download this Skill.' });
            return;
          }
        } else if (author.isPrivateProfile) {
          res.status(403).json({ message: 'Sign in and follow to download this Skill.' });
          return;
        }
      }

      const sourceUrl = String(reel.playbackUrl || reel.rawUrl || '').trim();
      if (!sourceUrl) {
        res.status(404).json({ message: 'Skill video file unavailable.' });
        return;
      }

      let videoBuffer: Buffer | null = null;
      if (isValidLocalMediaUrl(sourceUrl)) {
        const cleanFileName = sourceUrl.split('/').pop()?.split('?')[0] || '';
        const fullPath = resolveSafeCommunityMediaPath(cleanFileName);
        if (fullPath && fs.existsSync(fullPath)) {
          videoBuffer = fs.readFileSync(fullPath);
        } else {
          const dbFallback = await loadCommunityMediaFallbackFromDb(cleanFileName);
          if (dbFallback?.buffer) {
            videoBuffer = dbFallback.buffer;
          }
        }
      } else if (isTrustedCloudinaryVideoUrl(sourceUrl)) {
        const parsed = new URL(sourceUrl);
        if (parsed.protocol === 'https:' && parsed.hostname.toLowerCase() === 'res.cloudinary.com') {
          const upstream = await fetch(parsed.toString(), {
            redirect: 'manual',
            signal: AbortSignal.timeout(25_000),
          });
          if (upstream.ok) {
            const arr = await upstream.arrayBuffer();
            if (arr.byteLength > 0 && arr.byteLength <= 110 * 1024 * 1024) {
              videoBuffer = Buffer.from(arr);
            }
          }
        }
      } else {
        res.status(400).json({ message: 'Unsupported video storage source.' });
        return;
      }

      if (!videoBuffer || videoBuffer.length === 0) {
        res.status(404).json({ message: 'Video bytes could not be retrieved.' });
        return;
      }

      const rawHandle = author.username
        ? `@${String(author.username).trim()}`
        : String(author.name || 'athlete').trim();
      const safeFileStem = rawHandle
        .replace(/^@/, '')
        .replace(/[^a-zA-Z0-9._-]+/g, '_')
        .slice(0, 32) || 'athlete';
      const downloadName = `maidanlive-${safeFileStem}-${id.slice(-6)}.mp4`;

      const watermarked = await createWatermarkedVideoFile({
        inputBuffer: videoBuffer,
        fileNameOrMime: reel.mimeType || sourceUrl,
        usernameLabel: rawHandle,
      });

      if (watermarked) {
        let cleaned = false;
        const doCleanup = () => {
          if (cleaned) return;
          cleaned = true;
          watermarked.cleanup();
        };

        let fileSize: number;
        try {
          fileSize = fs.statSync(watermarked.outPath).size;
        } catch (statErr) {
          doCleanup();
          console.error('[Reels] Watermarked file stat error:', statErr);
          res.status(500).json({ message: 'Failed to prepare Skill video download.' });
          return;
        }

        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Length', fileSize);
        res.on('close', doCleanup);
        res.on('finish', doCleanup);
        const stream = fs.createReadStream(watermarked.outPath);
        stream.on('error', () => {
          doCleanup();
          if (!res.headersSent) {
            res.status(500).json({ message: 'Failed to stream Skill video download.' });
          } else {
            res.end();
          }
        });
        stream.pipe(res);
        return;
      }

      const canBypassWatermarkFailure =
        Boolean(viewerUserId) && (viewerUserId === authorId || isAdminViewer(req.user));
      if (!canBypassWatermarkFailure) {
        res.status(503).json({
          message: 'Watermarked download is temporarily unavailable. Please try again later.',
        });
        return;
      }

      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Length', videoBuffer.length);
      res.end(videoBuffer);
    } catch (err) {
      console.error('[Reels] Download error:', err);
      if (!res.headersSent) {
        res.status(500).json({ message: 'Failed to prepare Skill video download.' });
      }
    }
  }
);

router.delete('/reels/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid Reel ID.' });
      return;
    }
    const reel: any = await Reel.findById(id);
    if (!reel || reel.isDeleted) {
      res.status(404).json({ message: 'Reel not found.' });
      return;
    }

    const viewerId = String(req.user!._id);
    if (String(reel.authorUserId) !== viewerId && !isAdminViewer(req.user)) {
      res.status(403).json({ message: 'You can only delete your own Reels.' });
      return;
    }

    reel.isDeleted = true;
    await reel.save();

    if (reel.storageProvider === 'cloudinary' && reel.cloudinaryPublicId) {
      const stillReferenced = await isMediaUrlStillReferenced({
        url: reel.rawUrl || reel.playbackUrl,
        publicId: reel.cloudinaryPublicId,
      }).catch(() => true);
      if (!stillReferenced) {
        await deleteFromCloudinary(reel.cloudinaryPublicId, 'video').catch(() => {});
      }
    } else if (reel.storageProvider === 'local') {
      await deleteStoredCommunityMedia({
        url: reel.rawUrl || reel.playbackUrl,
        publicId: reel.cloudinaryPublicId,
        resourceType: 'video',
      }).catch(() => {});
      if (reel.thumbnailUrl && isValidLocalMediaUrl(reel.thumbnailUrl)) {
        await deleteStoredCommunityMedia({
          url: reel.thumbnailUrl,
          resourceType: 'image',
        }).catch(() => {});
      }
    }

    emitCommunityEvent('community:reel:deleted', { reelId: id });
    res.json({ ok: true, reelId: id });
  } catch (err) {
    console.error('[Reels] Delete error:', err);
    res.status(500).json({ message: 'Failed to delete Skill.' });
  }
});

export async function checkReelAuthorAccess(
  authorUserId: string,
  viewerId: string
): Promise<'ok' | 'not_found' | 'forbidden'> {
  if (!mongoose.Types.ObjectId.isValid(authorUserId)) return 'not_found';
  const author: any = await User.findById(authorUserId)
    .select('isPrivateProfile isActive suspendedUntil blockedUserIds')
    .lean();
  if (!author || !author.isActive) return 'not_found';
  if (
    author.suspendedUntil &&
    new Date(author.suspendedUntil).getTime() > Date.now() &&
    viewerId !== authorUserId
  ) {
    return 'not_found';
  }
  if (viewerId && viewerId !== authorUserId) {
    const viewerDoc: any = await User.findById(viewerId).select('blockedUserIds').lean();
    const blocked =
      (author.blockedUserIds || []).some((id: any) => String(id) === viewerId) ||
      (viewerDoc?.blockedUserIds || []).some((id: any) => String(id) === authorUserId);
    if (blocked) return 'forbidden';
  }
  if (author.isPrivateProfile && viewerId !== authorUserId) {
    const follows = viewerId
      ? await UserFollow.findOne({
          followerUserId: viewerId,
          followingUserId: authorUserId,
          status: 'ACCEPTED',
        })
          .select('_id')
          .lean()
      : null;
    if (!follows) return 'forbidden';
  }
  return 'ok';
}

router.post('/reels/:id/like', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid Reel ID.' });
      return;
    }
    const reel: any = await Reel.findById(id);
    if (!reel || reel.isDeleted || reel.isHidden) {
      res.status(404).json({ message: 'Reel not found.' });
      return;
    }
    const access = await checkReelAuthorAccess(String(reel.authorUserId), String(req.user!._id));
    if (access === 'not_found') {
      res.status(404).json({ message: 'Reel not found.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This account is private.' });
      return;
    }

    const userId = String(req.user!._id);
    const existing = await ReelLike.findOne({ reelId: id, userId });
    let liked = false;
    if (existing) {
      await ReelLike.deleteOne({ _id: existing._id });
      liked = false;
    } else {
      await ReelLike.create({ reelId: id, userId });
      liked = true;
    }

    const likesCount = await ReelLike.countDocuments({ reelId: id });
    reel.likesCount = likesCount;
    await reel.save();

    emitCommunityEvent('community:reel:liked', { reelId: id, likesCount });

    if (liked && String(reel.authorUserId) !== userId) {
      void notifyUser({
        userId: String(reel.authorUserId),
        type: 'POST_LIKE',
        title: `${req.user!.name || 'Someone'} liked your Skill`,
        message: reel.caption ? reel.caption.slice(0, 80) : 'Tap to watch your Skill.',
        entityType: 'Reel',
        entityId: id,
        link: `/skills/${id}`,
        dedupeKey: `reel-like-${id}-${userId}`,
        respectPreference: true,
      }).catch(() => {});
    }

      res.json({ liked, likesCount });
    } catch (err) {
      console.error('[Reels] Like toggle error:', err);
      res.status(500).json({ message: 'Failed to toggle like.' });
    }
  });

// Idempotent desired-state like endpoint to prevent rapid-tap race flickers
router.put('/reels/:id/like', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid Reel ID.' });
      return;
    }
    if (typeof req.body?.liked !== 'boolean') {
      res.status(400).json({ message: 'liked boolean is required.' });
      return;
    }
    const desiredLiked = req.body.liked;
    const reel: any = await Reel.findById(id);
    if (!reel || reel.isDeleted || reel.isHidden) {
      res.status(404).json({ message: 'Reel not found.' });
      return;
    }
    const userId = String(req.user!._id);
    const access = await checkReelAuthorAccess(String(reel.authorUserId), userId);
    if (access === 'not_found') {
      res.status(404).json({ message: 'Reel not found.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This account is private.' });
      return;
    }

    let inserted = false;
    if (desiredLiked) {
      try {
        const upserted: any = await ReelLike.updateOne(
          { reelId: id, userId },
          { $setOnInsert: { reelId: id, userId } },
          { upsert: true }
        );
        inserted = Boolean(upserted?.upsertedCount || upserted?.upsertedId);
      } catch (e: any) {
        if (e?.code !== 11000) throw e;
      }
    } else {
      await ReelLike.deleteOne({ reelId: id, userId });
    }

    const likesCount = await ReelLike.countDocuments({ reelId: id });
    await Reel.updateOne({ _id: id }, { $set: { likesCount } });
    emitCommunityEvent('community:reel:liked', { reelId: id, likesCount, version: Date.now() });

    if (inserted && String(reel.authorUserId) !== userId) {
      void notifyUser({
        userId: String(reel.authorUserId),
        type: 'POST_LIKE',
        title: `${req.user!.name || 'Someone'} liked your Skill`,
        message: reel.caption ? reel.caption.slice(0, 80) : 'Tap to watch your Skill.',
        entityType: 'Reel',
        entityId: id,
        link: `/skills/${id}`,
        dedupeKey: `reel-like-${id}-${userId}`,
        respectPreference: true,
      }).catch(() => {});
    }

    res.json({ liked: desiredLiked, likesCount });
  } catch (err) {
    console.error('[Reels] Like desired-state error:', err);
    res.status(500).json({ message: 'Failed to update like state.' });
  }
});

router.post(
  '/reels/:id/bookmark',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid Reel ID.' });
        return;
      }
      const reel: any = await Reel.findById(id);
      if (!reel || reel.isDeleted || reel.isHidden) {
        res.status(404).json({ message: 'Reel not found.' });
        return;
      }
      const viewerId = String(req.user!._id);
      const access = await checkReelAuthorAccess(String(reel.authorUserId), viewerId);
      if (access === 'not_found') {
        res.status(404).json({ message: 'Reel not found.' });
        return;
      }
      if (access === 'forbidden') {
        res.status(403).json({ message: 'This account is private.' });
        return;
      }

      const existing = await ReelBookmark.findOne({ reelId: id, userId: viewerId });
      let bookmarked = false;
      if (existing) {
        await ReelBookmark.deleteOne({ _id: existing._id });
        bookmarked = false;
      } else {
        await ReelBookmark.create({ reelId: id, userId: viewerId });
        bookmarked = true;
      }

      const bookmarksCount = await ReelBookmark.countDocuments({ reelId: id });
      reel.bookmarksCount = bookmarksCount;
      await reel.save();
      emitCommunityEvent('community:reel:bookmarked', {
        reelId: id,
        bookmarksCount,
        version: Date.now(),
      });

      res.json({ bookmarked, bookmarksCount });
    } catch (err) {
      console.error('[Reels] Bookmark toggle error:', err);
      res.status(500).json({ message: 'Failed to update saved state.' });
    }
  }
);

router.put(
  '/reels/:id/bookmark',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid Reel ID.' });
        return;
      }
      if (typeof req.body?.bookmarked !== 'boolean') {
        res.status(400).json({ message: 'bookmarked boolean is required.' });
        return;
      }
      const desiredBookmarked = req.body.bookmarked;
      const reel: any = await Reel.findById(id).select('_id authorUserId isDeleted isHidden').lean();
      if (!reel || reel.isDeleted || reel.isHidden) {
        res.status(404).json({ message: 'Reel not found.' });
        return;
      }
      const viewerId = String(req.user!._id);
      const access = await checkReelAuthorAccess(String(reel.authorUserId), viewerId);
      if (access === 'not_found') {
        res.status(404).json({ message: 'Reel not found.' });
        return;
      }
      if (access === 'forbidden') {
        res.status(403).json({ message: 'This account is private.' });
        return;
      }

      if (desiredBookmarked) {
        try {
          await ReelBookmark.updateOne(
            { reelId: id, userId: viewerId },
            { $setOnInsert: { reelId: id, userId: viewerId } },
            { upsert: true }
          );
        } catch (e: any) {
          if (e?.code !== 11000) throw e;
        }
      } else {
        await ReelBookmark.deleteOne({ reelId: id, userId: viewerId });
      }

      const bookmarksCount = await ReelBookmark.countDocuments({ reelId: id });
      await Reel.updateOne({ _id: id }, { $set: { bookmarksCount } });
      emitCommunityEvent('community:reel:bookmarked', {
        reelId: id,
        bookmarksCount,
        version: Date.now(),
      });

      res.json({ bookmarked: desiredBookmarked, bookmarksCount });
    } catch (err) {
      console.error('[Reels] Bookmark desired-state error:', err);
      res.status(500).json({ message: 'Failed to update saved state.' });
    }
  }
);

router.put(
  '/reels/:id/feedback',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid Reel ID.' });
        return;
      }
      const value = String(req.body?.value || '').trim().toUpperCase();
      if (!['INTERESTED', 'NOT_INTERESTED', 'NONE'].includes(value)) {
        res.status(400).json({ message: 'value must be INTERESTED, NOT_INTERESTED, or NONE.' });
        return;
      }
      const reel: any = await Reel.findById(id).select('_id authorUserId isDeleted isHidden').lean();
      if (!reel || reel.isDeleted || reel.isHidden) {
        res.status(404).json({ message: 'Reel not found.' });
        return;
      }
      const viewerId = String(req.user!._id);
      const access = await checkReelAuthorAccess(String(reel.authorUserId), viewerId);
      if (access === 'not_found') {
        res.status(404).json({ message: 'Reel not found.' });
        return;
      }
      if (access === 'forbidden') {
        res.status(403).json({ message: 'This account is private.' });
        return;
      }
      if (value === 'NONE') {
        await ReelFeedback.deleteOne({ reelId: id, userId: viewerId });
        res.json({ feedback: null });
        return;
      }
      await ReelFeedback.updateOne(
        { reelId: id, userId: viewerId },
        { $set: { value } },
        { upsert: true }
      );
      res.json({ feedback: value });
    } catch (err) {
      console.error('[Reels] Feedback update error:', err);
      res.status(500).json({ message: 'Failed to save feedback.' });
    }
  }
);

router.get(
  '/reels/:id/comments',
  optionalAuthenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid Reel ID.' });
        return;
      }
      const reel: any = await Reel.findById(id).select('_id authorUserId isDeleted isHidden').lean();
      if (!reel || reel.isDeleted || reel.isHidden) {
        res.status(404).json({ message: 'Reel not found.' });
        return;
      }
      const viewerId = req.user?._id ? String(req.user._id) : '';
      const access = await checkReelAuthorAccess(String(reel.authorUserId), viewerId);
      if (access === 'not_found') {
        res.status(404).json({ message: 'Reel not found.' });
        return;
      }
      if (access === 'forbidden') {
        res.status(403).json({ message: 'This account is private.' });
        return;
      }

      const rows: any[] = await ReelComment.find({
        reelId: id,
        isDeleted: { $ne: true },
        isHidden: { $ne: true },
      })
        .sort({ createdAt: 1 })
        .limit(200)
        .lean();

      const userIds = Array.from(
        new Set(rows.map((r) => String(r.userId)).filter((uid) => mongoose.Types.ObjectId.isValid(uid)))
      );
      const commentIds = rows.map((r) => String(r._id));
      const [users, myCommentLikes] = await Promise.all([
        userIds.length
          ? User.find({ _id: { $in: userIds } })
              .select('name username avatarUrl')
              .lean()
          : [],
        viewerId && commentIds.length
          ? ReelCommentLike.find({ commentId: { $in: commentIds }, userId: viewerId })
              .select('commentId')
              .lean()
          : [],
      ]);
      const userMap = new Map<string, any>(users.map((u: any) => [String(u._id), u]));
      const likedCommentSet = new Set(myCommentLikes.map((l: any) => String(l.commentId)));

      const comments = rows.map((c: any) => {
        const cid = String(c._id);
        const u = userMap.get(String(c.userId)) || null;
        return {
          id: cid,
          reelId: String(c.reelId),
          userId: String(c.userId),
          parentCommentId: c.parentCommentId ? String(c.parentCommentId) : null,
          text: c.text || '',
          commentKind: c.commentKind === 'COACH_FEEDBACK' ? 'COACH_FEEDBACK' : 'COMMENT',
          feedbackFocus: c.feedbackFocus || '',
          likesCount: Number(c.likesCount || 0),
          likedByMe: viewerId ? likedCommentSet.has(cid) : false,
          createdAt: c.createdAt,
          user: u
            ? {
                id: String(u._id),
                name: u.name || 'Athlete',
                username: u.username || '',
                avatarUrl: u.avatarUrl || '',
              }
            : null,
        };
      });

      res.json({ comments });
    } catch (err) {
      console.error('[Reels] Comments list error:', err);
      res.status(500).json({ message: 'Failed to load comments.' });
    }
  }
);

router.post(
  '/reels/:id/comments',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ message: 'Invalid Reel ID.' });
        return;
      }
      const reel: any = await Reel.findById(id);
      if (!reel || reel.isDeleted || reel.isHidden) {
        res.status(404).json({ message: 'Reel not found.' });
        return;
      }
      const access = await checkReelAuthorAccess(String(reel.authorUserId), String(req.user!._id));
      if (access === 'not_found') {
        res.status(404).json({ message: 'Reel not found.' });
        return;
      }
      if (access === 'forbidden') {
        res.status(403).json({ message: 'This account is private.' });
        return;
      }

      const text = sanitizeText(req.body?.text || '', 600);
      if (!text) {
        res.status(400).json({ message: 'Comment text cannot be empty.' });
        return;
      }

      const commentKind =
        req.body?.commentKind === 'COACH_FEEDBACK' ? 'COACH_FEEDBACK' : 'COMMENT';
      const feedbackFocus =
        commentKind === 'COACH_FEEDBACK' ? sanitizeText(req.body?.feedbackFocus || '', 60) : '';

      let parentCommentId: string | null = null;
      const rawParent = String(req.body?.parentCommentId || '').trim();
      if (rawParent) {
        if (!mongoose.Types.ObjectId.isValid(rawParent)) {
          res.status(400).json({ message: 'Invalid parent comment ID.' });
          return;
        }
        const parent: any = await ReelComment.findById(rawParent).lean();
        if (!parent || String(parent.reelId) !== id || parent.isDeleted) {
          res.status(404).json({ message: 'Parent comment not found.' });
          return;
        }
        parentCommentId = parent.parentCommentId ? String(parent.parentCommentId) : rawParent;
      }

      const created: any = await ReelComment.create({
        reelId: id,
        userId: req.user!._id,
        parentCommentId,
        text,
        commentKind,
        feedbackFocus,
      });

      const commentsCount = await ReelComment.countDocuments({
        reelId: id,
        isDeleted: { $ne: true },
        isHidden: { $ne: true },
      });
      await Reel.updateOne({ _id: id }, { $set: { commentsCount } });

      const userId = String(req.user!._id);
      const commentPayload = {
        id: String(created._id),
        reelId: id,
        userId,
        parentCommentId,
        text,
        commentKind,
        feedbackFocus,
        likesCount: 0,
        likedByMe: false,
        createdAt: created.createdAt,
        user: {
          id: userId,
          name: req.user!.name || 'Athlete',
          username: req.user!.username || '',
          avatarUrl: req.user!.avatarUrl || '',
        },
      };

      emitCommunityEvent('community:reel:commented', {
        reelId: id,
        commentsCount,
        comment: commentPayload,
        version: Date.now(),
      });

      if (String(reel.authorUserId) !== userId) {
        void notifyUser({
          userId: String(reel.authorUserId),
          type: 'POST_COMMENT',
          title:
            commentKind === 'COACH_FEEDBACK'
              ? `${req.user!.name || 'A Coach'} shared technique feedback on your Skill`
              : `${req.user!.name || 'Someone'} commented on your Skill`,
          message: text.slice(0, 90),
          entityType: 'Reel',
          entityId: id,
          link: `/skills/${id}`,
          dedupeKey: `reel-comment-${String(created._id)}`,
          respectPreference: true,
        }).catch(() => {});
      }

      res.status(201).json({
        comment: commentPayload,
        commentsCount,
      });
    } catch (err) {
      console.error('[Reels] Comment create error:', err);
      res.status(500).json({ message: 'Failed to post comment.' });
    }
  }
);

router.post(
  '/reels/:id/comments/:commentId/like',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      const commentId = String(req.params.commentId || '').trim();
      if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(commentId)) {
        res.status(400).json({ message: 'Invalid ID.' });
        return;
      }
      const [reel, comment]: [any, any] = await Promise.all([
        Reel.findById(id).select('_id authorUserId isDeleted isHidden').lean(),
        ReelComment.findById(commentId),
      ]);
      if (
        !reel ||
        reel.isDeleted ||
        reel.isHidden ||
        !comment ||
        String(comment.reelId) !== id ||
        comment.isDeleted
      ) {
        res.status(404).json({ message: 'Comment not found.' });
        return;
      }
      const viewerId = String(req.user!._id);
      const access = await checkReelAuthorAccess(String(reel.authorUserId), viewerId);
      if (access === 'not_found') {
        res.status(404).json({ message: 'Comment not found.' });
        return;
      }
      if (access === 'forbidden') {
        res.status(403).json({ message: 'This account is private.' });
        return;
      }

      const existing = await ReelCommentLike.findOne({ commentId, userId: viewerId });
      let liked = false;
      if (existing) {
        await ReelCommentLike.deleteOne({ _id: existing._id });
        liked = false;
      } else {
        try {
          await ReelCommentLike.create({ commentId, reelId: id, userId: viewerId });
          liked = true;
        } catch (e: any) {
          if (e?.code !== 11000) throw e;
          liked = true;
        }
      }
      const likesCount = await ReelCommentLike.countDocuments({ commentId });
      await ReelComment.updateOne({ _id: commentId }, { $set: { likesCount } });

      res.json({ liked, likesCount });
    } catch (err) {
      console.error('[Reels] Comment like toggle error:', err);
      res.status(500).json({ message: 'Failed to toggle comment like.' });
    }
  }
);

router.put(
  '/reels/:id/comments/:commentId/like',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      const commentId = String(req.params.commentId || '').trim();
      if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(commentId)) {
        res.status(400).json({ message: 'Invalid ID.' });
        return;
      }
      if (typeof req.body?.liked !== 'boolean') {
        res.status(400).json({ message: 'liked boolean is required.' });
        return;
      }
      const desiredLiked = req.body.liked;
      const [reel, comment]: [any, any] = await Promise.all([
        Reel.findById(id).select('_id authorUserId isDeleted isHidden').lean(),
        ReelComment.findById(commentId),
      ]);
      if (
        !reel ||
        reel.isDeleted ||
        reel.isHidden ||
        !comment ||
        String(comment.reelId) !== id ||
        comment.isDeleted
      ) {
        res.status(404).json({ message: 'Comment not found.' });
        return;
      }
      const viewerId = String(req.user!._id);
      const access = await checkReelAuthorAccess(String(reel.authorUserId), viewerId);
      if (access === 'not_found') {
        res.status(404).json({ message: 'Comment not found.' });
        return;
      }
      if (access === 'forbidden') {
        res.status(403).json({ message: 'This account is private.' });
        return;
      }

      if (desiredLiked) {
        try {
          await ReelCommentLike.updateOne(
            { commentId, userId: viewerId },
            { $setOnInsert: { commentId, reelId: id, userId: viewerId } },
            { upsert: true }
          );
        } catch (e: any) {
          if (e?.code !== 11000) throw e;
        }
      } else {
        await ReelCommentLike.deleteOne({ commentId, userId: viewerId });
      }
      const likesCount = await ReelCommentLike.countDocuments({ commentId });
      await ReelComment.updateOne({ _id: commentId }, { $set: { likesCount } });
      res.json({ liked: desiredLiked, likesCount });
    } catch (err) {
      console.error('[Reels] Comment like desired-state error:', err);
      res.status(500).json({ message: 'Failed to update comment like.' });
    }
  }
);

router.delete(
  '/reels/:id/comments/:commentId',
  authenticate,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      const commentId = String(req.params.commentId || '').trim();
      if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(commentId)) {
        res.status(400).json({ message: 'Invalid ID.' });
        return;
      }
      const [reel, comment]: [any, any] = await Promise.all([
        Reel.findById(id),
        ReelComment.findById(commentId),
      ]);
      if (!reel || reel.isDeleted || !comment || String(comment.reelId) !== id || comment.isDeleted) {
        res.status(404).json({ message: 'Comment not found.' });
        return;
      }

      const viewerId = String(req.user!._id);
      const isCommentOwner = String(comment.userId) === viewerId;
      const isReelOwner = String(reel.authorUserId) === viewerId;
      if (!isCommentOwner && !isReelOwner && !isAdminViewer(req.user)) {
        res.status(403).json({ message: 'Not authorized to delete this comment.' });
        return;
      }

      // Soft-delete target comment and any nested replies so counts stay exact
      const childReplies: any[] = await ReelComment.find({
        reelId: id,
        parentCommentId: commentId,
        isDeleted: { $ne: true },
      })
        .select('_id')
        .lean();
      const deletedCommentIds = [commentId, ...childReplies.map((r) => String(r._id))];

      await ReelComment.updateMany(
        { _id: { $in: deletedCommentIds } },
        { $set: { isDeleted: true } }
      );

      // Remove stale notifications for the deleted comment(s)
      const dedupeKeys = deletedCommentIds.map((cid) => `reel-comment-${cid}`);
      await Notification.deleteMany({
        entityType: 'Reel',
        entityId: id,
        dedupeKey: { $in: dedupeKeys },
      }).catch(() => {});

      const commentsCount = await ReelComment.countDocuments({
        reelId: id,
        isDeleted: { $ne: true },
        isHidden: { $ne: true },
      });
      await Reel.updateOne({ _id: id }, { $set: { commentsCount } });

      emitCommunityEvent('community:reel:commented', {
        reelId: id,
        commentsCount,
        deletedCommentIds,
        version: Date.now(),
      });
      res.json({ ok: true, commentId, deletedCommentIds, commentsCount });
    } catch (err) {
      console.error('[Reels] Comment delete error:', err);
      res.status(500).json({ message: 'Failed to delete comment.' });
    }
  }
);

router.post('/reels/:id/share', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid Reel ID.' });
      return;
    }
    const reel: any = await Reel.findById(id);
    if (!reel || reel.isDeleted || reel.isHidden) {
      res.status(404).json({ message: 'Reel not found.' });
      return;
    }
    const viewerId = req.user?._id ? String(req.user._id) : '';
    const access = await checkReelAuthorAccess(String(reel.authorUserId), viewerId);
    if (access === 'not_found') {
      res.status(404).json({ message: 'Reel not found.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This account is private.' });
      return;
    }
    reel.sharesCount = Number(reel.sharesCount || 0) + 1;
    await reel.save();
    emitCommunityEvent('community:reel:shared', { reelId: id, sharesCount: reel.sharesCount });
    res.json({ sharesCount: reel.sharesCount });
  } catch (err) {
    console.error('[Reels] Share increment error:', err);
    res.status(500).json({ message: 'Failed to record Reel share.' });
  }
});

router.post('/reels/:id/view', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid Reel ID.' });
      return;
    }
    const reel: any = await Reel.findById(id);
    if (!reel || reel.isDeleted || reel.isHidden) {
      res.status(404).json({ message: 'Reel not found.' });
      return;
    }
    const viewerId = req.user?._id ? String(req.user._id) : '';
    const access = await checkReelAuthorAccess(String(reel.authorUserId), viewerId);
    if (access === 'not_found') {
      res.status(404).json({ message: 'Reel not found.' });
      return;
    }
    if (access === 'forbidden') {
      res.status(403).json({ message: 'This account is private.' });
      return;
    }
    const viewerKey = req.user?._id ? `u:${req.user._id}:${id}` : `ip:${req.ip || 'anon'}:${id}`;
    if (recordViewAllowed(viewerKey)) {
      reel.viewsCount = Number(reel.viewsCount || 0) + 1;
      await reel.save();
    }
    res.json({ viewsCount: Number(reel.viewsCount || 0) });
  } catch (err) {
    console.error('[Reels] View ping error:', err);
    res.status(500).json({ message: 'Failed to record view.' });
  }
});

export default router;

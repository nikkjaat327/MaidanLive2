import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import type { Request, Response } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  deleteStoredCommunityMedia,
  resolveSafeCommunityMediaPath,
  storeCommunityMediaBuffer,
} from '../services/communityMediaStorage.ts';
import {
  MAX_SHORT_VIDEO_SECONDS,
  MAX_SHORT_VIDEO_TOLERANCE_SECONDS,
  validateShortVideoDuration,
} from '../utils/videoDuration.ts';

const router = Router();

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'image/avif',
]);
const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 35 * 1024 * 1024;

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Upload rate limit reached. Please wait a few minutes.' },
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_BYTES },
});

function resolveCommunityMime(file: Express.Multer.File): string {
  const raw = String(file.mimetype || '').split(';')[0].trim().toLowerCase();
  if (raw === 'image/pjpeg' || raw === 'image/jpg') return 'image/jpeg';
  if (raw === 'image/x-png') return 'image/png';
  if (ALLOWED_IMAGE_MIMES.has(raw) || ALLOWED_VIDEO_MIMES.has(raw)) return raw;

  const lowerName = String(file.originalname || '').toLowerCase();
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.webp')) return 'image/webp';
  if (lowerName.endsWith('.heic')) return 'image/heic';
  if (lowerName.endsWith('.heif')) return 'image/heif';
  if (lowerName.endsWith('.avif')) return 'image/avif';
  if (lowerName.endsWith('.mp4') || lowerName.endsWith('.m4v')) return 'video/mp4';
  if (lowerName.endsWith('.webm')) return 'video/webm';
  if (lowerName.endsWith('.mov')) return 'video/quicktime';
  return raw;
}

function getContentTypeForFile(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.webp':
      return 'image/webp';
    case '.heic':
      return 'image/heic';
    case '.heif':
      return 'image/heif';
    case '.avif':
      return 'image/avif';
    case '.mp4':
    case '.m4v':
      return 'video/mp4';
    case '.webm':
      return 'video/webm';
    case '.mov':
      return 'video/quicktime';
    default:
      return 'application/octet-stream';
  }
}

router.post(
  '/community/media/upload',
  authenticate,
  uploadLimiter,
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const file = req.file;
      if (!file || !file.buffer || file.buffer.length === 0) {
        res.status(400).json({ message: 'Media file is required.' });
        return;
      }

      const mime = resolveCommunityMime(file);
      const isImage = ALLOWED_IMAGE_MIMES.has(mime);
      const isVideo = ALLOWED_VIDEO_MIMES.has(mime);

      if (!isImage && !isVideo) {
        res.status(400).json({
          message: 'Unsupported format. Allowed: JPG, PNG, WEBP images or MP4, WEBM, MOV videos.',
        });
        return;
      }

      if (isImage && file.buffer.length > MAX_IMAGE_BYTES) {
        res.status(400).json({ message: 'Image size must be 10 MB or smaller.' });
        return;
      }

      if (isVideo && file.buffer.length > MAX_VIDEO_BYTES) {
        res.status(400).json({ message: 'Video size must be 35 MB or smaller.' });
        return;
      }

      const rawContext = String(req.body.context || 'post').trim().toLowerCase();
      const folder =
        rawContext === 'huddle'
          ? isVideo
            ? 'maidanlive/community/huddles/videos'
            : 'maidanlive/community/huddles/images'
          : rawContext === 'chat'
            ? 'maidanlive/community/chat'
            : rawContext === 'avatar'
              ? 'maidanlive/community/avatars'
              : isVideo
                ? 'maidanlive/community/posts/videos'
                : 'maidanlive/community/posts/images';

      let verifiedDurationSeconds: number | null = null;
      if (isVideo) {
        const clientDurRaw = req.body.durationSeconds;
        const clientDurationSeconds =
          clientDurRaw !== undefined && clientDurRaw !== '' ? Number(clientDurRaw) : undefined;
        const durationCheck = validateShortVideoDuration({
          buffer: file.buffer,
          mimeType: mime,
          fileName: file.originalname,
          clientDurationSeconds,
        });
        if (!durationCheck.ok) {
          res.status(400).json({
            message:
              durationCheck.reason ||
              `Short videos must be ${MAX_SHORT_VIDEO_SECONDS} seconds or less.`,
          });
          return;
        }
        verifiedDurationSeconds = durationCheck.durationSeconds;
      }

      const stored = await storeCommunityMediaBuffer({
        buffer: file.buffer,
        fileName: file.originalname || (isVideo ? 'clip.mp4' : 'photo.jpg'),
        mimeType: mime,
        folder,
      });

      if (
        isVideo &&
        typeof stored.duration === 'number' &&
        stored.duration > MAX_SHORT_VIDEO_TOLERANCE_SECONDS
      ) {
        await deleteStoredCommunityMedia({
          url: stored.url,
          publicId: stored.publicId,
          resourceType: 'video',
          skipReferenceCheck: true,
        }).catch(() => {});
        res.status(400).json({
          message: `Short videos cannot exceed ${MAX_SHORT_VIDEO_SECONDS} seconds (detected ${stored.duration.toFixed(1)}s).`,
        });
        return;
      }

      const finalDuration =
        typeof stored.duration === 'number'
          ? Number(stored.duration.toFixed(2))
          : verifiedDurationSeconds;

      res.status(201).json({
        media: {
          type: isVideo ? 'video' : 'image',
          url: stored.url,
          publicId: stored.publicId,
          resourceType: stored.resourceType,
          thumbnailUrl: stored.thumbnailUrl || '',
          durationSeconds: isVideo ? finalDuration : null,
          width: stored.width ?? null,
          height: stored.height ?? null,
          version: Date.now(),
        },
      });
    } catch (err: any) {
      if (err?.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ message: 'Uploaded file exceeds the 35 MB maximum size.' });
        return;
      }
      console.error('[CommunityMedia] Upload error:', err);
      res.status(500).json({ message: 'Failed to upload media file.' });
    }
  }
);

// Range-supporting local media stream endpoint with immutable cache headers (used when Cloudinary is not configured)
router.get('/community/media/files/:fileName', (req: Request, res: Response) => {
  try {
    const fileName = String(req.params.fileName || '').trim();
    const fullPath = resolveSafeCommunityMediaPath(fileName);
    if (!fullPath) {
      res.status(400).json({ message: 'Invalid media filename.' });
      return;
    }

    if (!fs.existsSync(fullPath)) {
      res.status(404).json({ message: 'Media file not found or expired.' });
      return;
    }

    const stat = fs.statSync(fullPath);
    const total = stat.size;
    const etag = `"ml-${stat.size}-${Math.floor(stat.mtimeMs)}"`;
    const contentType = getContentTypeForFile(fileName);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('ETag', etag);
    res.setHeader('Last-Modified', stat.mtime.toUTCString());

    const range = req.headers.range;
    if (!range && req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? Math.min(total - 1, parseInt(parts[1], 10)) : total - 1;
      if (Number.isNaN(start) || start < 0 || start >= total || end < start) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      const chunkSize = end - start + 1;
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', chunkSize);
      fs.createReadStream(fullPath, { start, end }).pipe(res);
      return;
    }

    res.setHeader('Content-Length', total);
    fs.createReadStream(fullPath).pipe(res);
  } catch (err) {
    console.error('[CommunityMedia] Stream error:', err);
    res.status(500).json({ message: 'Failed to serve media file.' });
  }
});

export default router;

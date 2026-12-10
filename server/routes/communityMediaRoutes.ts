import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import type { Request, Response } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  deleteStoredCommunityMedia,
  loadCommunityMediaFallbackFromDb,
  resolveSafeCommunityMediaPath,
  storeCommunityMediaBuffer,
} from '../services/communityMediaStorage.ts';
import {
  MAX_SHORT_VIDEO_SECONDS,
  MAX_SHORT_VIDEO_TOLERANCE_SECONDS,
  validateShortVideoDuration,
} from '../utils/videoDuration.ts';
import { extractVideoThumbnailBuffer } from '../utils/videoThumbnail.ts';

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
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/mpeg',
  'audio/mp3',
  'audio/aac',
  'audio/wav',
  'audio/x-wav',
  'audio/weba',
]);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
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

function resolveCommunityMime(file: Express.Multer.File, rawContext = 'post'): string {
  const raw = String(file.mimetype || '').split(';')[0].trim().toLowerCase();
  if (rawContext === 'chat_audio') {
    if (raw === 'video/webm' || raw === 'audio/webm') return 'audio/webm';
    if (raw === 'video/mp4' || raw === 'audio/mp4' || raw === 'audio/x-m4a') return 'audio/mp4';
  }
  if (raw === 'image/pjpeg' || raw === 'image/jpg') return 'image/jpeg';
  if (raw === 'image/x-png') return 'image/png';
  if (ALLOWED_IMAGE_MIMES.has(raw) || ALLOWED_VIDEO_MIMES.has(raw) || ALLOWED_AUDIO_MIMES.has(raw)) {
    return raw;
  }

  const lowerName = String(file.originalname || '').toLowerCase();
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.webp')) return 'image/webp';
  if (lowerName.endsWith('.heic')) return 'image/heic';
  if (lowerName.endsWith('.heif')) return 'image/heif';
  if (lowerName.endsWith('.avif')) return 'image/avif';
  if (lowerName.endsWith('.mp3')) return 'audio/mpeg';
  if (lowerName.endsWith('.m4a')) return 'audio/mp4';
  if (lowerName.endsWith('.aac')) return 'audio/aac';
  if (lowerName.endsWith('.ogg')) return 'audio/ogg';
  if (lowerName.endsWith('.wav')) return 'audio/wav';
  if (lowerName.endsWith('.weba')) return 'audio/webm';
  if (lowerName.endsWith('.mp4') || lowerName.endsWith('.m4v')) {
    return rawContext === 'chat_audio' ? 'audio/mp4' : 'video/mp4';
  }
  if (lowerName.endsWith('.webm')) {
    return rawContext === 'chat_audio' ? 'audio/webm' : 'video/webm';
  }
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
    case '.weba':
      return 'audio/webm';
    case '.mp3':
      return 'audio/mpeg';
    case '.m4a':
      return 'audio/mp4';
    case '.aac':
      return 'audio/aac';
    case '.ogg':
      return 'audio/ogg';
    case '.wav':
      return 'audio/wav';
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

      const rawContext = String(req.body.context || 'post').trim().toLowerCase();
      const mime = resolveCommunityMime(file, rawContext);
      const isImage = ALLOWED_IMAGE_MIMES.has(mime);
      const isVideo = ALLOWED_VIDEO_MIMES.has(mime);
      const isAudio = ALLOWED_AUDIO_MIMES.has(mime);

      if (!isImage && !isVideo && !isAudio) {
        res.status(400).json({
          message:
            'Unsupported format. Allowed: JPG, PNG, WEBP images, MP4, WEBM, MOV videos, or WEBM/M4A/MP3/OGG voice audio.',
        });
        return;
      }

      if (isImage && file.buffer.length > MAX_IMAGE_BYTES) {
        res.status(400).json({ message: 'Image size must be 10 MB or smaller.' });
        return;
      }

      if (isAudio && file.buffer.length > MAX_AUDIO_BYTES) {
        res.status(400).json({ message: 'Voice note size must be 10 MB or smaller.' });
        return;
      }

      if (isVideo && file.buffer.length > MAX_VIDEO_BYTES) {
        res.status(400).json({ message: 'Video size must be 35 MB or smaller.' });
        return;
      }

      const folder =
        rawContext === 'huddle'
          ? isVideo
            ? 'maidanlive/community/huddles/videos'
            : 'maidanlive/community/huddles/images'
          : rawContext === 'chat_audio' || isAudio
            ? 'maidanlive/community/chat/audio'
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
      } else if (isAudio) {
        const clientDurRaw = req.body.durationSeconds;
        const parsedDur =
          clientDurRaw !== undefined && clientDurRaw !== '' ? Number(clientDurRaw) : NaN;
        if (rawContext === 'chat_audio' && Number.isFinite(parsedDur) && parsedDur > 63) {
          res.status(400).json({ message: 'Voice notes cannot exceed 60 seconds.' });
          return;
        }
        if (Number.isFinite(parsedDur) && parsedDur >= 0 && parsedDur <= 300) {
          verifiedDurationSeconds = Number(Math.min(60, parsedDur).toFixed(2));
        }
      }

      const stored = await storeCommunityMediaBuffer({
        buffer: file.buffer,
        fileName:
          file.originalname || (isAudio ? 'voice-note.webm' : isVideo ? 'clip.mp4' : 'photo.jpg'),
        mimeType: mime,
        folder,
        ownerUserId: req.user?._id ? String(req.user._id) : null,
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

      let generatedThumbnailUrl = isAudio ? '' : stored.thumbnailUrl || '';
      if (isVideo && !generatedThumbnailUrl) {
        const thumbBuf = await extractVideoThumbnailBuffer(
          file.buffer,
          file.originalname || mime
        );
        if (thumbBuf && thumbBuf.length > 0) {
          const storedThumb = await storeCommunityMediaBuffer({
            buffer: thumbBuf,
            fileName: 'video-thumb.jpg',
            mimeType: 'image/jpeg',
            folder: `${folder}/thumbs`,
            ownerUserId: req.user?._id ? String(req.user._id) : null,
          }).catch(() => null);
          if (storedThumb?.url) {
            generatedThumbnailUrl = storedThumb.url;
          }
        }
      }

      const finalDuration =
        typeof stored.duration === 'number'
          ? Number(stored.duration.toFixed(2))
          : verifiedDurationSeconds;

      res.status(201).json({
        media: {
          type: isAudio ? 'audio' : isVideo ? 'video' : 'image',
          url: stored.url,
          publicId: stored.publicId,
          resourceType: isAudio ? 'audio' : stored.resourceType,
          thumbnailUrl: generatedThumbnailUrl,
          durationSeconds: isVideo || isAudio ? finalDuration : null,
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

// Range-supporting media stream endpoint with DB fallback & immutable cache headers
router.get('/community/media/files/:fileName', async (req: Request, res: Response) => {
  try {
    const fileName = String(req.params.fileName || '').trim();
    const fullPath = resolveSafeCommunityMediaPath(fileName);
    if (!fullPath) {
      res.status(400).json({ message: 'Invalid media filename.' });
      return;
    }

    if (fs.existsSync(fullPath)) {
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
      return;
    }

    const dbFallback = await loadCommunityMediaFallbackFromDb(fileName);
    if (!dbFallback) {
      res.status(404).json({ message: 'Media file not found or expired.' });
      return;
    }

    const { buffer, mimeType, updatedAt } = dbFallback;
    const total = buffer.length;
    const etag = `"ml-${total}-${Math.floor(updatedAt.getTime())}"`;
    const contentType = mimeType && mimeType !== 'application/octet-stream'
      ? mimeType
      : getContentTypeForFile(fileName);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('ETag', etag);
    res.setHeader('Last-Modified', updatedAt.toUTCString());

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
      res.end(buffer.subarray(start, end + 1));
      return;
    }

    res.setHeader('Content-Length', total);
    res.end(buffer);
  } catch (err) {
    console.error('[CommunityMedia] Stream error:', err);
    res.status(500).json({ message: 'Failed to serve media file.' });
  }
});

export default router;

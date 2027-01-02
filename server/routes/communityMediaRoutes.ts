import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { Router } from 'express';
import type { Request, Response } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  deleteStoredCommunityMedia,
  deriveServerVideoThumbnailUrl,
  loadCommunityMediaFallbackFromDb,
  loadOrExtractCommunityVideoThumbnail,
  resolveSafeCommunityMediaPath,
  storeCommunityMediaBuffer,
} from '../services/communityMediaStorage.ts';
import {
  ALLOWED_VIDEO_MIMES,
  MAX_SHORT_VIDEO_SECONDS,
  MAX_SHORT_VIDEO_TOLERANCE_SECONDS,
  needsMobileVideoTranscode,
  normalizeMobileVideoMime,
  validateShortVideoDuration,
} from '../utils/videoDuration.ts';
import {
  extractVideoThumbnailBuffer,
  probeVideoWithFfmpeg,
  transcodeOrTrimVideoWithFfmpeg,
} from '../utils/videoThumbnail.ts';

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
const ALLOWED_THUMB_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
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
const MAX_VIDEO_BYTES = 60 * 1024 * 1024;
const MAX_TRIM_INPUT_BYTES = 150 * 1024 * 1024;
const AUTO_TRANSCODE_VIDEO_THRESHOLD_BYTES = 12 * 1024 * 1024;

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

const trimUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, os.tmpdir()),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.mp4';
      const safeExt = /^[a-z0-9.]+$/i.test(ext) ? ext : '.mp4';
      cb(null, `ml-trim-raw-${crypto.randomBytes(8).toString('hex')}${safeExt}`);
    },
  }),
  limits: { fileSize: MAX_TRIM_INPUT_BYTES },
});

function resolveCommunityMime(file: Express.Multer.File, rawContext = 'post'): string {
  const raw = String(file.mimetype || '').split(';')[0].trim().toLowerCase();
  if (rawContext === 'chat_audio') {
    if (raw === 'video/webm' || raw === 'audio/webm') return 'audio/webm';
    if (raw === 'video/mp4' || raw === 'audio/mp4' || raw === 'audio/x-m4a') return 'audio/mp4';
  }
  if (raw === 'image/pjpeg' || raw === 'image/jpg') return 'image/jpeg';
  if (raw === 'image/x-png') return 'image/png';
  if (ALLOWED_IMAGE_MIMES.has(raw) || ALLOWED_AUDIO_MIMES.has(raw)) {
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
  if (rawContext === 'chat_audio' && (lowerName.endsWith('.mp4') || lowerName.endsWith('.m4v'))) {
    return 'audio/mp4';
  }
  if (rawContext === 'chat_audio' && lowerName.endsWith('.webm')) {
    return 'audio/webm';
  }

  const normalizedVideo = normalizeMobileVideoMime(raw, file.originalname || '', file.buffer);
  if (ALLOWED_VIDEO_MIMES.has(normalizedVideo)) {
    return normalizedVideo;
  }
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
    case '.3gp':
      return 'video/3gpp';
    case '.3g2':
      return 'video/3gpp2';
    case '.mkv':
      return 'video/x-matroska';
    case '.avi':
      return 'video/x-msvideo';
    case '.ts':
    case '.mts':
    case '.m2ts':
      return 'video/mp2t';
    case '.flv':
      return 'video/x-flv';
    default:
      return 'application/octet-stream';
  }
}

router.post(
  '/community/media/upload',
  authenticate,
  uploadLimiter,
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
  ]),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const files = (req.files || {}) as Record<string, Express.Multer.File[]>;
      const file = req.file || files.file?.[0];
      const thumbFile = files.thumbnail?.[0];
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
            'Unsupported format. Allowed: JPG, PNG, WEBP images, MP4, WEBM, MOV, 3GP, MKV videos, or WEBM/M4A/MP3/OGG voice audio.',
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
        res.status(400).json({ message: 'Video size must be 60 MB or smaller.' });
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
      let uploadBuffer = file.buffer;
      let uploadMime = mime;
      let uploadName =
        file.originalname || (isAudio ? 'voice-note.webm' : isVideo ? 'clip.mp4' : 'photo.jpg');
      let probedWidth: number | null = null;
      let probedHeight: number | null = null;

      if (isVideo) {
        const clientDurRaw = req.body.durationSeconds;
        const clientDurationSeconds =
          clientDurRaw !== undefined && clientDurRaw !== '' ? Number(clientDurRaw) : undefined;
        const durationCheck = validateShortVideoDuration({
          buffer: uploadBuffer,
          mimeType: uploadMime,
          fileName: uploadName,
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

        if (verifiedDurationSeconds === null) {
          const probed = await probeVideoWithFfmpeg({
            buffer: uploadBuffer,
            fileNameOrMime: uploadName || uploadMime,
          }).catch(() => null);
          if (probed) {
            probedWidth = probed.width;
            probedHeight = probed.height;
            if (typeof probed.durationSeconds === 'number') {
              if (probed.durationSeconds > MAX_SHORT_VIDEO_TOLERANCE_SECONDS) {
                res.status(400).json({
                  message: `Short videos cannot exceed ${MAX_SHORT_VIDEO_SECONDS} seconds (detected ${probed.durationSeconds.toFixed(1)}s).`,
                });
                return;
              }
              verifiedDurationSeconds = probed.durationSeconds;
            }
          }
        }

        const shouldTranscode =
          needsMobileVideoTranscode(uploadMime, uploadName) ||
          uploadBuffer.length > AUTO_TRANSCODE_VIDEO_THRESHOLD_BYTES;
        if (shouldTranscode) {
          const transcoded = await transcodeOrTrimVideoWithFfmpeg({
            inputBuffer: uploadBuffer,
            fileNameOrMime: uploadName || uploadMime,
            maxDimension: 1280,
          }).catch(() => null);
          if (transcoded && transcoded.buffer.length > 0) {
            uploadBuffer = transcoded.buffer;
            uploadMime = 'video/mp4';
            uploadName = `${path.basename(uploadName, path.extname(uploadName)) || 'clip'}.mp4`;
            if (typeof transcoded.durationSeconds === 'number') {
              verifiedDurationSeconds = transcoded.durationSeconds;
            }
            if (transcoded.width) probedWidth = transcoded.width;
            if (transcoded.height) probedHeight = transcoded.height;
          }
        }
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
        buffer: uploadBuffer,
        fileName: uploadName,
        mimeType: uploadMime,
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
      if (
        isVideo &&
        !generatedThumbnailUrl &&
        thumbFile &&
        thumbFile.buffer &&
        thumbFile.buffer.length > 0 &&
        thumbFile.buffer.length <= 2 * 1024 * 1024
      ) {
        const thumbMime = String(thumbFile.mimetype || '').split(';')[0].trim().toLowerCase();
        if (ALLOWED_THUMB_IMAGE_MIMES.has(thumbMime)) {
          const storedThumb = await storeCommunityMediaBuffer({
            buffer: thumbFile.buffer,
            fileName: thumbFile.originalname || 'video-thumb.jpg',
            mimeType: thumbMime,
            folder: `${folder}/thumbs`,
            ownerUserId: req.user?._id ? String(req.user._id) : null,
          }).catch(() => null);
          if (storedThumb?.url) {
            generatedThumbnailUrl = storedThumb.url;
          }
        }
      }

      if (isVideo && !generatedThumbnailUrl) {
        const thumbBuf = await extractVideoThumbnailBuffer(
          uploadBuffer,
          uploadName || uploadMime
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

      if (isVideo && !generatedThumbnailUrl) {
        generatedThumbnailUrl = deriveServerVideoThumbnailUrl(stored.url);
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
          width: stored.width ?? probedWidth ?? null,
          height: stored.height ?? probedHeight ?? null,
          version: Date.now(),
        },
      });
    } catch (err: any) {
      if (err?.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ message: 'Uploaded file exceeds the 60 MB maximum size.' });
        return;
      }
      console.error('[CommunityMedia] Upload error:', err);
      res.status(500).json({ message: 'Failed to upload media file.' });
    }
  }
);

router.post(
  '/community/media/trim',
  authenticate,
  uploadLimiter,
  trimUpload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    const tempPath = req.file?.path || '';
    try {
      const file = req.file;
      if (!file || !file.path) {
        res.status(400).json({ message: 'Video file is required for trimming.' });
        return;
      }

      const rawStart = Number(req.body.startSec ?? 0);
      const startSec = Number.isFinite(rawStart) && rawStart >= 0 ? rawStart : 0;
      const rawDuration = Number(req.body.durationSec ?? MAX_SHORT_VIDEO_SECONDS);
      const maxRequested = Number(req.body.maxDurationSeconds ?? MAX_SHORT_VIDEO_SECONDS);
      const capDuration = Number.isFinite(maxRequested) && maxRequested > 0 ? Math.min(60, maxRequested) : MAX_SHORT_VIDEO_SECONDS;
      const durationSec =
        Number.isFinite(rawDuration) && rawDuration >= 0.5
          ? Math.min(capDuration, rawDuration)
          : capDuration;

      const mime = normalizeMobileVideoMime(file.mimetype || '', file.originalname || '');
      if (!ALLOWED_VIDEO_MIMES.has(mime) && !file.mimetype?.startsWith('video/')) {
        res.status(400).json({ message: 'Unsupported video file for trimming.' });
        return;
      }

      const result = await transcodeOrTrimVideoWithFfmpeg({
        inputPath: file.path,
        fileNameOrMime: file.originalname || mime,
        startSec,
        durationSec,
        maxDimension: 1280,
      });

      if (!result || !result.buffer || result.buffer.length === 0) {
        res.status(422).json({ message: 'Unable to process or trim this video file.' });
        return;
      }

      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Length', result.buffer.length);
      if (result.durationSeconds !== null) {
        res.setHeader('X-Trimmed-Duration', String(result.durationSeconds));
      }
      res.setHeader('Access-Control-Expose-Headers', 'X-Trimmed-Duration');
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).end(result.buffer);
    } catch (err: any) {
      if (err?.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ message: 'Video file exceeds the 150 MB trimming limit.' });
        return;
      }
      console.error('[CommunityMedia] Trim error:', err);
      res.status(500).json({ message: 'Failed to trim video.' });
    } finally {
      if (tempPath) {
        try {
          if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
        } catch {
          // ignore
        }
      }
    }
  }
);

router.get('/community/media/thumbnail/:fileName', async (req: Request, res: Response) => {
  try {
    const fileName = String(req.params.fileName || '').trim();
    const resolved = await loadOrExtractCommunityVideoThumbnail(fileName);
    if (!resolved) {
      res.status(404).json({ message: 'Video thumbnail not found.' });
      return;
    }

    const total = resolved.buffer.length;
    const etag = `"ml-thumb-${total}-${Math.floor(resolved.updatedAt.getTime())}"`;

    res.setHeader('Content-Type', resolved.mimeType || 'image/jpeg');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('ETag', etag);
    res.setHeader('Last-Modified', resolved.updatedAt.toUTCString());

    if (req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }

    res.setHeader('Content-Length', total);
    res.end(resolved.buffer);
  } catch (err) {
    console.error('[CommunityMedia] Thumbnail extract error:', err);
    res.status(500).json({ message: 'Failed to load video thumbnail.' });
  }
});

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
        const rawRange = String(range).trim().replace(/^bytes=/i, '');
        if (!/^\d*-\d*$/.test(rawRange) || rawRange === '-') {
          res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
          return;
        }
        const [startStr, endStr] = rawRange.split('-');
        let start = 0;
        let end = total - 1;
        if (!startStr && endStr) {
          const suffixLen = parseInt(endStr, 10);
          if (Number.isNaN(suffixLen) || suffixLen <= 0) {
            res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
            return;
          }
          start = Math.max(0, total - suffixLen);
          end = total - 1;
        } else {
          start = parseInt(startStr, 10);
          end = endStr ? Math.min(total - 1, parseInt(endStr, 10)) : total - 1;
        }
        if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= total || end < start) {
          res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
          return;
        }
        const chunkSize = end - start + 1;
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
        res.setHeader('Content-Length', chunkSize);
        const stream = fs.createReadStream(fullPath, { start, end });
        stream.on('error', () => {
          if (!res.headersSent) {
            res.status(404).json({ message: 'Media file unavailable.' });
          } else {
            res.end();
          }
        });
        res.on('close', () => {
          if (!stream.destroyed) stream.destroy();
        });
        stream.pipe(res);
        return;
      }

      res.setHeader('Content-Length', total);
      const stream = fs.createReadStream(fullPath);
      stream.on('error', () => {
        if (!res.headersSent) {
          res.status(404).json({ message: 'Media file unavailable.' });
        } else {
          res.end();
        }
      });
      res.on('close', () => {
        if (!stream.destroyed) stream.destroy();
      });
      stream.pipe(res);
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
      const rawRange = String(range).trim().replace(/^bytes=/i, '');
      if (!/^\d*-\d*$/.test(rawRange) || rawRange === '-') {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      const [startStr, endStr] = rawRange.split('-');
      let start = 0;
      let end = total - 1;
      if (!startStr && endStr) {
        const suffixLen = parseInt(endStr, 10);
        if (Number.isNaN(suffixLen) || suffixLen <= 0) {
          res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
          return;
        }
        start = Math.max(0, total - suffixLen);
        end = total - 1;
      } else {
        start = parseInt(startStr, 10);
        end = endStr ? Math.min(total - 1, parseInt(endStr, 10)) : total - 1;
      }
      if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= total || end < start) {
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


import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  buildCloudinaryVideoThumbnail,
  deleteFromCloudinary,
  isCloudinaryConfigured,
  normalizeCloudinaryHttps,
  uploadBufferToCloudinary,
} from '../services/cloudinaryService.ts';
import { isMediaUrlStillReferenced } from './mediaReferenceService.ts';
import { StoredFile } from '../models/StoredFile.ts';
import { extractVideoThumbnailBuffer } from '../utils/videoThumbnail.ts';

const MAX_DB_MEDIA_FALLBACK_BYTES = 14 * 1024 * 1024;
const LOCAL_VIDEO_FILE_RE =
  /\/api\/community\/media\/files\/([a-zA-Z0-9._-]+\.(?:mp4|webm|mov|m4v|3gp|3g2|mkv|avi|ts|mts|m2ts|flv))(?:\?.*)?$/i;

let resolvedMediaDir: string | null = null;

export function resolveCommunityMediaDir(): string {
  if (resolvedMediaDir) return resolvedMediaDir;
  const configured = process.env.COMMUNITY_MEDIA_DIR?.trim();
  const candidates = configured
    ? [configured]
    : [
        '/data/community-media',
        path.resolve(process.cwd(), '.data', 'community-media'),
      ];

  for (const dir of candidates) {
    try {
      const resolved = path.resolve(dir);
      fs.mkdirSync(resolved, { recursive: true });
      fs.accessSync(resolved, fs.constants.W_OK);
      resolvedMediaDir = resolved;
      return resolved;
    } catch {
      // Try next fallback directory
    }
  }
  const fallback = path.resolve(process.cwd(), '.data', 'community-media');
  fs.mkdirSync(fallback, { recursive: true });
  resolvedMediaDir = fallback;
  return fallback;
}

export function resolveSafeCommunityMediaPath(fileName: string): string | null {
  const cleanName = String(fileName || '').trim();
  if (!cleanName || !/^[a-zA-Z0-9._-]+$/.test(cleanName) || cleanName.includes('..')) {
    return null;
  }
  const dir = path.resolve(resolveCommunityMediaDir());
  const fullPath = path.resolve(dir, cleanName);
  if (!fullPath.startsWith(dir + path.sep)) {
    return null;
  }
  return fullPath;
}

function extForMime(mime: string, fallbackName = ''): string {
  const lower = mime.toLowerCase();
  if (lower.includes('jpeg') || lower.includes('jpg')) return '.jpg';
  if (lower.includes('png')) return '.png';
  if (lower.includes('webp')) return '.webp';
  if (lower.includes('mp4') && lower.startsWith('audio/')) return '.m4a';
  if (lower.includes('mp4')) return '.mp4';
  if (lower.includes('webm') && lower.startsWith('audio/')) return '.weba';
  if (lower.includes('webm')) return '.webm';
  if (lower.includes('quicktime')) return '.mov';
  if (lower.includes('3g2') || lower.includes('3gpp2')) return '.3g2';
  if (lower.includes('3gp')) return '.3gp';
  if (lower.includes('matroska')) return '.mkv';
  if (lower.includes('avi')) return '.avi';
  if (lower.includes('mp2t')) return '.ts';
  if (lower.includes('flv')) return '.flv';
  if (lower.includes('mpeg') || lower.includes('mp3')) return '.mp3';
  if (lower.includes('m4a')) return '.m4a';
  if (lower.includes('aac')) return '.aac';
  if (lower.includes('ogg')) return '.ogg';
  if (lower.includes('wav')) return '.wav';
  const ext = path.extname(fallbackName || '').toLowerCase();
  if (
    [
      '.jpg',
      '.jpeg',
      '.png',
      '.webp',
      '.mp4',
      '.m4v',
      '.webm',
      '.mov',
      '.3gp',
      '.3g2',
      '.mkv',
      '.avi',
      '.ts',
      '.flv',
      '.mp3',
      '.m4a',
      '.aac',
      '.ogg',
      '.wav',
      '.weba',
    ].includes(ext)
  ) {
    return ext;
  }
  return '.bin';
}

export function deriveServerVideoThumbnailUrl(videoUrl = '', explicitThumb = ''): string {
  const cleanThumb = String(explicitThumb || '').trim();
  if (cleanThumb) return cleanThumb;
  const cleanVideo = String(videoUrl || '').trim();
  if (!cleanVideo) return '';
  const localMatch = cleanVideo.match(LOCAL_VIDEO_FILE_RE);
  if (localMatch && localMatch[1]) {
    return `/api/community/media/thumbnail/${localMatch[1]}`;
  }
  if (cleanVideo.includes('res.cloudinary.com') && cleanVideo.includes('/upload/')) {
    return buildCloudinaryVideoThumbnail(cleanVideo);
  }
  return '';
}

export async function storeCommunityMediaBuffer(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  folder: string;
  ownerUserId?: string | null;
}): Promise<{
  url: string;
  publicId: string;
  resourceType: 'image' | 'video' | 'audio';
  thumbnailUrl: string;
  duration?: number;
  width?: number;
  height?: number;
}> {
  const lowerMime = params.mimeType.toLowerCase();
  const isAudio = lowerMime.startsWith('audio/');
  const isVideo = lowerMime.startsWith('video/');

  if (isCloudinaryConfigured()) {
    try {
      const uploaded = await uploadBufferToCloudinary({
        buffer: params.buffer,
        fileName: params.fileName,
        mimeType: params.mimeType,
        folder: params.folder,
      });
      return {
        url: normalizeCloudinaryHttps(uploaded.optimizedUrl || uploaded.url),
        publicId: uploaded.publicId,
        resourceType: isAudio ? 'audio' : uploaded.resourceType === 'video' ? 'video' : 'image',
        thumbnailUrl: isAudio ? '' : normalizeCloudinaryHttps(uploaded.thumbnailUrl || ''),
        duration: uploaded.duration,
        width: uploaded.width,
        height: uploaded.height,
      };
    } catch (cloudErr) {
      console.warn('[CommunityMedia] Cloudinary upload failed, falling back to DB/disk store:', cloudErr);
    }
  }

  // Persistent database + local disk fallback so uploaded images/DPs work across devices and instances
  const ext = extForMime(params.mimeType, params.fileName);
  const safeName = `ml_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = resolveSafeCommunityMediaPath(safeName);
  let diskOk = false;
  if (fullPath) {
    try {
      fs.writeFileSync(fullPath, params.buffer);
      diskOk = true;
    } catch (fsErr) {
      console.warn('[CommunityMedia] Disk write warning:', fsErr);
    }
  }

  let dbOk = false;
  if (params.buffer.length <= MAX_DB_MEDIA_FALLBACK_BYTES) {
    try {
      await StoredFile.create({
        ownerUserId: params.ownerUserId || null,
        purpose: 'COMMUNITY_MEDIA',
        source: 'DEVICE',
        isRestricted: false,
        fileName: safeName,
        mimeType: params.mimeType || 'application/octet-stream',
        sizeBytes: params.buffer.length,
        dataBase64: params.buffer.toString('base64'),
      });
      dbOk = true;
    } catch (dbErr) {
      console.error('[CommunityMedia] DB persistent fallback write failed:', dbErr);
    }
  }

  if (!diskOk && !dbOk) {
    throw new Error('Unable to persist uploaded media file.');
  }

  return {
    url: `/api/community/media/files/${safeName}`,
    publicId: `local:${safeName}`,
    resourceType: isAudio ? 'audio' : isVideo ? 'video' : 'image',
    thumbnailUrl: '',
  };
}

export async function loadCommunityMediaFallbackFromDb(fileName: string): Promise<{
  buffer: Buffer;
  mimeType: string;
  updatedAt: Date;
} | null> {
  const cleanName = String(fileName || '').trim();
  if (!cleanName || !/^[a-zA-Z0-9._-]+$/.test(cleanName) || cleanName.includes('..')) {
    return null;
  }
  const doc: any = await StoredFile.findOne({
    fileName: cleanName,
    purpose: 'COMMUNITY_MEDIA',
  })
    .select('+dataBase64')
    .lean();

  if (!doc || !doc.dataBase64) {
    return null;
  }

  const buffer = Buffer.from(String(doc.dataBase64), 'base64');
  if (!buffer.length) return null;

  // Warm local disk cache best-effort
  const fullPath = resolveSafeCommunityMediaPath(cleanName);
  if (fullPath) {
    try {
      if (!fs.existsSync(fullPath)) {
        fs.writeFileSync(fullPath, buffer);
      }
    } catch {
      // ignore disk warm failure
    }
  }

  return {
    buffer,
    mimeType: String(doc.mimeType || 'application/octet-stream'),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt) : new Date(),
  };
}

export async function loadOrExtractCommunityVideoThumbnail(fileName: string): Promise<{
  buffer: Buffer;
  mimeType: string;
  updatedAt: Date;
} | null> {
  const cleanName = String(fileName || '').trim();
  if (!cleanName || !/^[a-zA-Z0-9._-]+$/.test(cleanName) || cleanName.includes('..')) {
    return null;
  }

  const thumbFileName = `${cleanName}.thumb.jpg`;
  const cachedThumbPath = resolveSafeCommunityMediaPath(thumbFileName);
  if (cachedThumbPath && fs.existsSync(cachedThumbPath)) {
    try {
      const stat = fs.statSync(cachedThumbPath);
      const buf = fs.readFileSync(cachedThumbPath);
      if (buf.length > 0) {
        return { buffer: buf, mimeType: 'image/jpeg', updatedAt: stat.mtime };
      }
    } catch {
      // fallback to DB / extraction
    }
  }

  const dbThumb = await loadCommunityMediaFallbackFromDb(thumbFileName).catch(() => null);
  if (dbThumb?.buffer?.length) {
    return {
      buffer: dbThumb.buffer,
      mimeType: 'image/jpeg',
      updatedAt: dbThumb.updatedAt,
    };
  }

  let videoBuffer: Buffer | null = null;
  const videoPath = resolveSafeCommunityMediaPath(cleanName);
  if (videoPath && fs.existsSync(videoPath)) {
    try {
      const buf = fs.readFileSync(videoPath);
      if (buf.length > 0) videoBuffer = buf;
    } catch {
      // try DB fallback
    }
  }
  if (!videoBuffer) {
    const dbVideo = await loadCommunityMediaFallbackFromDb(cleanName).catch(() => null);
    if (dbVideo?.buffer?.length) {
      videoBuffer = dbVideo.buffer;
    }
  }
  if (!videoBuffer || videoBuffer.length === 0) {
    return null;
  }

  const extracted = await extractVideoThumbnailBuffer(videoBuffer, cleanName);
  if (!extracted || extracted.length === 0) {
    return null;
  }

  if (cachedThumbPath) {
    try {
      fs.writeFileSync(cachedThumbPath, extracted);
    } catch {
      // non-fatal disk cache write
    }
  }
  if (extracted.length <= MAX_DB_MEDIA_FALLBACK_BYTES) {
    await StoredFile.create({
      ownerUserId: null,
      purpose: 'COMMUNITY_MEDIA',
      source: 'DEVICE',
      isRestricted: false,
      fileName: thumbFileName,
      mimeType: 'image/jpeg',
      sizeBytes: extracted.length,
      dataBase64: extracted.toString('base64'),
    }).catch(() => {});
  }

  return {
    buffer: extracted,
    mimeType: 'image/jpeg',
    updatedAt: new Date(),
  };
}

export function extractCloudinaryMetaFromUrl(rawUrl: string): {
  publicId: string;
  resourceType: 'image' | 'video';
} | null {
  try {
    const parsed = new URL(normalizeCloudinaryHttps(rawUrl));
    if (!parsed.hostname.includes('res.cloudinary.com')) return null;
    const parts = parsed.pathname.split('/').filter(Boolean);
    const uploadIdx = parts.indexOf('upload');
    if (uploadIdx < 0 || uploadIdx + 1 >= parts.length) return null;

    const rTypePart = uploadIdx > 0 ? parts[uploadIdx - 1].toLowerCase() : '';
    const resourceType: 'image' | 'video' = rTypePart === 'video' ? 'video' : 'image';

    const rest = parts.slice(uploadIdx + 1);
    const versionIdx = rest.findIndex((seg) => /^v\d+$/.test(seg));
    let idParts: string[] = [];
    if (versionIdx >= 0 && versionIdx + 1 < rest.length) {
      idParts = rest.slice(versionIdx + 1);
    } else {
      let startIdx = 0;
      while (
        startIdx < rest.length - 1 &&
        (rest[startIdx].includes(',') ||
          /^(f_|q_|w_|h_|c_|so_|e_|dpr_|ar_|g_)/.test(rest[startIdx]))
      ) {
        startIdx += 1;
      }
      idParts = rest.slice(startIdx);
    }
    if (idParts.length === 0) return null;
    const joined = decodeURIComponent(idParts.join('/'));
    const publicId = joined.replace(/\.[a-zA-Z0-9]+$/, '');
    if (!publicId) return null;
    return { publicId, resourceType };
  } catch {
    return null;
  }
}

export async function deleteStoredCommunityMedia(params: {
  url?: string;
  publicId?: string;
  resourceType?: string;
  skipReferenceCheck?: boolean;
}): Promise<boolean> {
  const publicId = String(params.publicId || '').trim();
  const url = String(params.url || '').trim();

  if (!params.skipReferenceCheck && (url || publicId)) {
    try {
      const stillInUse = await isMediaUrlStillReferenced({ url, publicId });
      if (stillInUse) {
        return true;
      }
    } catch {
      // Fail-safe: skip destructive delete if reference lookup throws unexpectedly
      return false;
    }
  }

  const cleanPathOnly = url.split('?')[0].trim();
  const localUrlMatch = cleanPathOnly.match(/\/api\/community\/media\/(?:files|thumbnail)\/([a-zA-Z0-9._-]+)$/);
  if (publicId.startsWith('local:') || localUrlMatch) {
    const fileName = publicId.startsWith('local:')
      ? publicId.slice(6)
      : localUrlMatch![1];
    const targetPath = resolveSafeCommunityMediaPath(fileName);
    const thumbPath = resolveSafeCommunityMediaPath(`${fileName}.thumb.jpg`);
    if (!targetPath) return true;
    try {
      if (fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
      if (thumbPath && fs.existsSync(thumbPath)) {
        fs.unlinkSync(thumbPath);
      }
      await StoredFile.deleteMany({
        fileName: { $in: [fileName, `${fileName}.thumb.jpg`] },
        purpose: 'COMMUNITY_MEDIA',
      }).catch(() => {});
      return true;
    } catch (err) {
      console.warn('[CommunityMedia] Local file delete error:', err);
      return false;
    }
  }

  const parsedFromUrl = url ? extractCloudinaryMetaFromUrl(url) : null;
  const effectivePublicId = publicId || parsedFromUrl?.publicId || '';
  if (effectivePublicId && isCloudinaryConfigured()) {
    const isVideoOrAudio =
      params.resourceType === 'video' ||
      params.resourceType === 'audio' ||
      parsedFromUrl?.resourceType === 'video' ||
      url.includes('/video/upload/');
    const rType: 'image' | 'video' | 'raw' = isVideoOrAudio ? 'video' : 'image';
    return deleteFromCloudinary(effectivePublicId, rType);
  }

  return true;
}

export async function cleanupReplacedMediaUrl(params: {
  prevUrl?: string | null;
  nextUrl?: string | null;
  prevPublicId?: string | null;
  resourceType?: 'image' | 'video';
}): Promise<boolean> {
  const prevUrl = String(params.prevUrl || '').trim();
  const prevPublicId = String(params.prevPublicId || '').trim();
  const nextUrl = String(params.nextUrl || '').trim();

  if (!prevUrl && !prevPublicId) return true;
  if (prevUrl && nextUrl && normalizeCloudinaryHttps(prevUrl) === normalizeCloudinaryHttps(nextUrl)) {
    return true;
  }

  const prevMeta = prevUrl ? extractCloudinaryMetaFromUrl(prevUrl) : null;
  const nextMeta = nextUrl ? extractCloudinaryMetaFromUrl(nextUrl) : null;
  if (prevMeta?.publicId && nextMeta?.publicId && prevMeta.publicId === nextMeta.publicId) {
    return true;
  }

  return deleteStoredCommunityMedia({
    url: prevUrl,
    publicId: prevPublicId,
    resourceType: params.resourceType,
  }).catch(() => false);
}

export async function cleanupRemovedOrReplacedMediaItems(
  prevItems: Array<{ url?: string; publicId?: string; resourceType?: string; type?: string }> = [],
  nextItems: Array<{ url?: string; publicId?: string }> = []
): Promise<void> {
  if (!Array.isArray(prevItems) || prevItems.length === 0) return;

  const keepUrls = new Set(
    nextItems.map((it) => normalizeCloudinaryHttps(String(it?.url || '').trim())).filter(Boolean)
  );
  const keepPublicIds = new Set(
    nextItems
      .flatMap((it) => {
        const ids: string[] = [];
        const pid = String(it?.publicId || '').trim();
        if (pid) ids.push(pid);
        const url = String(it?.url || '').trim();
        const meta = url ? extractCloudinaryMetaFromUrl(url) : null;
        if (meta?.publicId) ids.push(meta.publicId);
        return ids;
      })
      .filter(Boolean)
  );

  const tasks: Promise<boolean>[] = [];
  for (const prev of prevItems) {
    const prevUrl = String(prev?.url || '').trim();
    const prevPid = String(prev?.publicId || '').trim();
    const parsedPid = prevUrl ? extractCloudinaryMetaFromUrl(prevUrl)?.publicId || '' : '';
    if (!prevUrl && !prevPid) continue;
    if (prevUrl && keepUrls.has(normalizeCloudinaryHttps(prevUrl))) continue;
    if (prevPid && keepPublicIds.has(prevPid)) continue;
    if (parsedPid && keepPublicIds.has(parsedPid)) continue;

    tasks.push(
      deleteStoredCommunityMedia({
        url: prevUrl,
        publicId: prevPid,
        resourceType:
          prev?.resourceType || (prev?.type === 'video' ? 'video' : 'image'),
      }).catch(() => false)
    );
  }
  await Promise.all(tasks);
}


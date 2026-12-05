import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  deleteFromCloudinary,
  isCloudinaryConfigured,
  normalizeCloudinaryHttps,
  uploadBufferToCloudinary,
} from '../services/cloudinaryService.ts';
import { isMediaUrlStillReferenced } from './mediaReferenceService.ts';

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
  if (lower.includes('mpeg') || lower.includes('mp3')) return '.mp3';
  if (lower.includes('m4a')) return '.m4a';
  if (lower.includes('aac')) return '.aac';
  if (lower.includes('ogg')) return '.ogg';
  if (lower.includes('wav')) return '.wav';
  const ext = path.extname(fallbackName || '').toLowerCase();
  if (
    ['.jpg', '.jpeg', '.png', '.webp', '.mp4', '.webm', '.mov', '.mp3', '.m4a', '.aac', '.ogg', '.wav', '.weba'].includes(
      ext
    )
  ) {
    return ext;
  }
  return '.bin';
}

export async function storeCommunityMediaBuffer(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  folder: string;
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
  }

  // Local persistent directory fallback (never store large binary/blob strings in entity documents)
  const dir = resolveCommunityMediaDir();
  const ext = extForMime(params.mimeType, params.fileName);
  const safeName = `ml_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.resolve(dir, safeName);
  fs.writeFileSync(fullPath, params.buffer);

  return {
    url: `/api/community/media/files/${safeName}`,
    publicId: `local:${safeName}`,
    resourceType: isAudio ? 'audio' : isVideo ? 'video' : 'image',
    thumbnailUrl: '',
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

  if (publicId.startsWith('local:') || url.startsWith('/api/community/media/files/')) {
    const fileName = publicId.startsWith('local:')
      ? publicId.slice(6)
      : path.basename(url.split('?')[0]);
    const targetPath = resolveSafeCommunityMediaPath(fileName);
    if (!targetPath) return true;
    try {
      if (fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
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


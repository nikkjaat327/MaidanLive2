import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  deleteFromCloudinary,
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} from '../services/cloudinaryService.ts';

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
      fs.mkdirSync(dir, { recursive: true });
      fs.accessSync(dir, fs.constants.W_OK);
      resolvedMediaDir = dir;
      return dir;
    } catch {
      // Try next fallback directory
    }
  }
  const fallback = path.resolve(process.cwd(), '.data', 'community-media');
  fs.mkdirSync(fallback, { recursive: true });
  resolvedMediaDir = fallback;
  return fallback;
}

function extForMime(mime: string, fallbackName = ''): string {
  const lower = mime.toLowerCase();
  if (lower.includes('jpeg') || lower.includes('jpg')) return '.jpg';
  if (lower.includes('png')) return '.png';
  if (lower.includes('webp')) return '.webp';
  if (lower.includes('mp4')) return '.mp4';
  if (lower.includes('webm')) return '.webm';
  if (lower.includes('quicktime')) return '.mov';
  const ext = path.extname(fallbackName || '').toLowerCase();
  if (['.jpg', '.jpeg', '.png', '.webp', '.mp4', '.webm', '.mov'].includes(ext)) {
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
  resourceType: 'image' | 'video';
  thumbnailUrl: string;
  duration?: number;
  width?: number;
  height?: number;
}> {
  const isVideo = params.mimeType.toLowerCase().startsWith('video/');

  if (isCloudinaryConfigured()) {
    const uploaded = await uploadBufferToCloudinary({
      buffer: params.buffer,
      fileName: params.fileName,
      mimeType: params.mimeType,
      folder: params.folder,
    });
    return {
      url: uploaded.optimizedUrl || uploaded.url,
      publicId: uploaded.publicId,
      resourceType: uploaded.resourceType === 'video' ? 'video' : 'image',
      thumbnailUrl: uploaded.thumbnailUrl || '',
      duration: uploaded.duration,
      width: uploaded.width,
      height: uploaded.height,
    };
  }

  // Local filesystem fallback (never store video binaries in MongoDB documents)
  const dir = resolveCommunityMediaDir();
  const ext = extForMime(params.mimeType, params.fileName);
  const safeName = `ml_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(dir, safeName);
  fs.writeFileSync(fullPath, params.buffer);

  return {
    url: `/api/community/media/files/${safeName}`,
    publicId: `local:${safeName}`,
    resourceType: isVideo ? 'video' : 'image',
    thumbnailUrl: '',
  };
}

export async function deleteStoredCommunityMedia(params: {
  url?: string;
  publicId?: string;
  resourceType?: string;
}): Promise<boolean> {
  const publicId = String(params.publicId || '').trim();
  const url = String(params.url || '').trim();

  if (publicId.startsWith('local:') || url.startsWith('/api/community/media/files/')) {
    const fileName = publicId.startsWith('local:')
      ? publicId.slice(6)
      : path.basename(url.split('?')[0]);
    if (!fileName || !/^[a-zA-Z0-9._-]+$/.test(fileName)) return true;
    const dir = resolveCommunityMediaDir();
    const targetPath = path.join(dir, fileName);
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

  if (publicId && isCloudinaryConfigured()) {
    const rType: 'image' | 'video' | 'raw' =
      params.resourceType === 'video' ? 'video' : 'image';
    return deleteFromCloudinary(publicId, rType);
  }

  // Legacy URL with no deletable publicId -> treat as cleaned
  return true;
}

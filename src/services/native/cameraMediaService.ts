import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { requestPermission } from './permissionService.ts';

function base64ToFile(base64: string, mimeType: string, fileName: string): File {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i += 1) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  return new File([byteArray], fileName, { type: mimeType });
}

function isUserCancelledError(err: unknown): boolean {
  const msg = String((err as any)?.message || err || '').toLowerCase();
  return (
    msg.includes('cancel') ||
    msg.includes('no image picked') ||
    msg.includes('user did not')
  );
}

function normalizeFormatToMime(format?: string): { ext: string; mime: string } {
  const f = String(format || 'jpeg').toLowerCase();
  if (f === 'png') return { ext: 'png', mime: 'image/png' };
  if (f === 'webp') return { ext: 'webp', mime: 'image/webp' };
  return { ext: 'jpg', mime: 'image/jpeg' };
}

export async function pickNativeImageAsFile(options?: {
  source?: 'CAMERA' | 'PHOTOS' | 'PROMPT';
  quality?: number;
  fileNamePrefix?: string;
}): Promise<File | null> {
  if (!Capacitor.isNativePlatform()) {
    return null;
  }

  const source = options?.source ?? 'PROMPT';
  if (source === 'CAMERA') {
    const camPerm = await requestPermission('camera');
    if (camPerm.status === 'denied') {
      throw new Error('Camera permission is denied. Enable Camera in App Settings.');
    }
  } else if (source === 'PHOTOS') {
    await requestPermission('photos').catch(() => null);
  } else {
    await Promise.all([
      requestPermission('camera').catch(() => null),
      requestPermission('photos').catch(() => null),
    ]);
  }

  const capSource =
    source === 'CAMERA'
      ? CameraSource.Camera
      : source === 'PHOTOS'
        ? CameraSource.Photos
        : CameraSource.Prompt;

  try {
    const photo = await Camera.getPhoto({
      quality: options?.quality ?? 88,
      allowEditing: false,
      resultType: CameraResultType.Base64,
      source: capSource,
      correctOrientation: true,
    });

    if (!photo.base64String) return null;
    const { ext, mime } = normalizeFormatToMime(photo.format);
    const prefix = (options?.fileNamePrefix || 'maidanlive').replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = `${prefix}-${Date.now()}.${ext}`;
    return base64ToFile(photo.base64String, mime, fileName);
  } catch (err) {
    if (isUserCancelledError(err)) {
      return null;
    }
    throw err;
  }
}

export async function pickNativeGalleryImagesAsFiles(options?: {
  limit?: number;
  quality?: number;
  fileNamePrefix?: string;
}): Promise<File[]> {
  if (!Capacitor.isNativePlatform()) {
    return [];
  }

  await requestPermission('photos').catch(() => null);

  try {
    const picked = await Camera.pickImages({
      quality: options?.quality ?? 85,
      limit: options?.limit ?? 10,
      correctOrientation: true,
    });
    const out: File[] = [];
    const prefix = (options?.fileNamePrefix || 'gallery').replace(/[^a-zA-Z0-9_-]/g, '');

    for (let i = 0; i < (picked.photos || []).length; i += 1) {
      const item = picked.photos[i];
      if (!item?.webPath) continue;
      const resp = await fetch(item.webPath);
      const blob = await resp.blob();
      const { ext, mime } = normalizeFormatToMime(item.format || blob.type.split('/')[1]);
      out.push(
        new File([blob], `${prefix}-${Date.now()}-${i + 1}.${ext}`, {
          type: blob.type || mime,
        })
      );
    }
    return out;
  } catch (err) {
    if (isUserCancelledError(err)) {
      return [];
    }
    throw err;
  }
}

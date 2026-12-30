import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { API_BASE_URL, getStoredToken, refreshCustomerToken } from '../api/client';

export const MAX_SHORT_VIDEO_SECONDS = 15;

export interface PickedMediaAsset {
  uri: string;
  name: string;
  mimeType: string;
  type: 'image' | 'video';
  durationSeconds?: number | null;
}

function extensionForMime(mimeType: string, fallbackType: 'image' | 'video' | 'audio'): string {
  const lower = (mimeType || '').split(';')[0].trim().toLowerCase();
  if (lower === 'image/png' || lower === 'image/x-png') return 'png';
  if (lower === 'image/webp') return 'webp';
  if (lower === 'image/heic') return 'heic';
  if (lower === 'image/heif') return 'heif';
  if (lower === 'image/avif') return 'avif';
  if (lower === 'image/jpeg' || lower === 'image/jpg' || lower === 'image/pjpeg') return 'jpg';
  if (lower === 'video/quicktime') return 'mov';
  if (lower === 'video/webm') return 'webm';
  if (lower === 'video/3gpp') return '3gp';
  if (lower === 'video/x-matroska') return 'mkv';
  if (lower === 'video/mp4' || lower === 'video/m4v') return 'mp4';
  if (lower === 'audio/mpeg' || lower === 'audio/mp3') return 'mp3';
  if (lower === 'audio/ogg') return 'ogg';
  if (lower === 'audio/wav' || lower === 'audio/x-wav') return 'wav';
  if (lower === 'audio/webm' || lower === 'audio/weba') return 'weba';
  if (lower === 'audio/aac') return 'aac';
  if (lower === 'audio/mp4' || lower === 'audio/x-m4a' || lower === 'audio/m4a') return 'm4a';
  if (fallbackType === 'video') return 'mp4';
  if (fallbackType === 'audio') return 'm4a';
  return 'jpg';
}

function ensureMatchingExtension(fileName: string, mimeType: string, fallbackType: 'image' | 'video' | 'audio'): string {
  const ext = extensionForMime(mimeType, fallbackType);
  const clean = (fileName || '').trim();
  if (!clean || clean.startsWith('blob:') || clean.startsWith('content:') || clean.startsWith('file:')) {
    return `maidan-${Date.now()}.${ext}`;
  }
  const safeBase = clean.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!safeBase.includes('.')) {
    return `${safeBase}.${ext}`;
  }
  const currentExt = safeBase.split('.').pop()?.toLowerCase() || '';
  const validExts = new Set([
    'jpg', 'jpeg', 'png', 'webp', 'heic', 'heif', 'avif',
    'mp4', 'm4v', 'mov', 'webm', '3gp', '3g2', 'mkv', 'avi',
    'mp3', 'm4a', 'aac', 'ogg', 'wav', 'weba',
  ]);
  if (!validExts.has(currentExt)) {
    return `${safeBase.replace(/\.[^.]+$/, '')}.${ext}`;
  }
  return safeBase;
}

function guessMimeAndName(
  asset: ImagePicker.ImagePickerAsset,
  fallbackType: 'image' | 'video'
): { mimeType: string; name: string } {
  const isVideo = asset.type === 'video' || fallbackType === 'video';
  const rawUri = asset.uri || '';
  const uriName = rawUri.split('/').pop()?.split('?')[0] || '';
  const rawName = asset.fileName || uriName;
  const lower = (rawName || '').toLowerCase();
  const mimeType =
    asset.mimeType ||
    (isVideo
      ? lower.endsWith('.mov')
        ? 'video/quicktime'
        : lower.endsWith('.webm')
          ? 'video/webm'
          : 'video/mp4'
      : lower.endsWith('.png')
        ? 'image/png'
        : lower.endsWith('.webp')
          ? 'image/webp'
          : lower.endsWith('.heic')
            ? 'image/heic'
            : lower.endsWith('.heif')
              ? 'image/heif'
              : 'image/jpeg');
  const name = ensureMatchingExtension(rawName, mimeType, isVideo ? 'video' : 'image');
  return { mimeType, name };
}

export async function pickMediaFromLibrary(options?: {
  allowVideos?: boolean;
  allowsMultiple?: boolean;
  maxSelection?: number;
  allowsEditing?: boolean;
  aspect?: [number, number];
  videoMaxDuration?: number;
}): Promise<{ assets: PickedMediaAsset[]; error?: string; cancelled?: boolean }> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    return {
      assets: [],
      error: 'Please allow photo library access in your device settings to upload media.',
    };
  }

  const allowVideos = options?.allowVideos !== false;
  const allowsMultiple = Boolean(options?.allowsMultiple);
  // Enable native crop editor by default for single-image picks so users can always crop before upload.
  const shouldCrop =
    !allowsMultiple && (options?.allowsEditing !== undefined ? options.allowsEditing : !allowVideos);

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: allowVideos ? ['images', 'videos'] : ['images'],
    allowsMultipleSelection: allowsMultiple,
    selectionLimit: options?.maxSelection ?? (allowsMultiple ? 4 : 1),
    allowsEditing: shouldCrop,
    ...(shouldCrop && options?.aspect ? { aspect: options.aspect } : {}),
    quality: 0.85,
    videoMaxDuration: options?.videoMaxDuration ?? MAX_SHORT_VIDEO_SECONDS,
  });

  if (result.canceled || !result.assets?.length) {
    return { assets: [], cancelled: true };
  }

  const assets: PickedMediaAsset[] = result.assets.map((asset) => {
    const type: 'image' | 'video' = asset.type === 'video' ? 'video' : 'image';
    const { mimeType, name } = guessMimeAndName(asset, type);
    const durationSeconds =
      typeof asset.duration === 'number' && asset.duration > 0
        ? asset.duration > 1000
          ? Number((asset.duration / 1000).toFixed(1))
          : Number(asset.duration.toFixed(1))
        : null;
    return {
      uri: asset.uri,
      name,
      mimeType,
      type,
      durationSeconds,
    };
  });

  return { assets };
}

export async function captureMediaWithCamera(options?: {
  allowVideos?: boolean;
  allowsEditing?: boolean;
  aspect?: [number, number];
  videoMaxDuration?: number;
}): Promise<{ asset: PickedMediaAsset | null; error?: string; cancelled?: boolean }> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    return {
      asset: null,
      error: 'Please allow camera access in your device settings to take photos or videos.',
    };
  }

  const allowVideos = options?.allowVideos !== false;
  const shouldCrop = options?.allowsEditing !== undefined ? options.allowsEditing : !allowVideos;

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: allowVideos ? ['images', 'videos'] : ['images'],
    allowsEditing: shouldCrop,
    ...(shouldCrop && options?.aspect ? { aspect: options.aspect } : {}),
    quality: 0.85,
    videoMaxDuration: options?.videoMaxDuration ?? MAX_SHORT_VIDEO_SECONDS,
  });

  if (result.canceled || !result.assets?.[0]) {
    return { asset: null, cancelled: true };
  }

  const raw = result.assets[0];
  const type: 'image' | 'video' = raw.type === 'video' ? 'video' : 'image';
  const { mimeType, name } = guessMimeAndName(raw, type);
  const durationSeconds =
    typeof raw.duration === 'number' && raw.duration > 0
      ? raw.duration > 1000
        ? Number((raw.duration / 1000).toFixed(1))
        : Number(raw.duration.toFixed(1))
      : null;

  return {
    asset: {
      uri: raw.uri,
      name,
      mimeType,
      type,
      durationSeconds,
    },
  };
}

/**
 * Cross-platform FormData file appender.
 * - On Expo Web: fetches the blob:/data: URI and wraps it in a real File so multer receives it
 *   (plain `{ uri, name, type }` objects serialize to "[object Object]" in browsers, causing
 *   "Media file is required.").
 * - On iOS/Android: appends the React Native `{ uri, name, type }` descriptor.
 */
export async function appendFileToFormData(
  formData: FormData,
  fieldName: string,
  file: { uri: string; name?: string; mimeType?: string }
): Promise<void> {
  const fallbackKind: 'image' | 'video' | 'audio' = file.mimeType?.startsWith('video/')
    ? 'video'
    : file.mimeType?.startsWith('audio/')
      ? 'audio'
      : 'image';
  const mimeType =
    file.mimeType ||
    (fallbackKind === 'video'
      ? 'video/mp4'
      : fallbackKind === 'audio'
        ? 'audio/mp4'
        : 'image/jpeg');
  const fileName = ensureMatchingExtension(file.name || '', mimeType, fallbackKind);

  if (Platform.OS === 'web') {
    const resp = await fetch(file.uri);
    const blob = await resp.blob();
    const resolvedType = mimeType || blob.type || 'image/jpeg';
    const webFile =
      typeof File !== 'undefined'
        ? new File([blob], fileName, { type: resolvedType })
        : blob;
    formData.append(fieldName, webFile, fileName);
    return;
  }

  formData.append(fieldName, {
    uri: file.uri,
    name: fileName,
    type: mimeType,
  } as unknown as Blob);
}

/**
 * Sends a multipart FormData POST using native fetch (never sets a manual Content-Type header,
 * so the runtime always generates the exact `multipart/form-data; boundary=...` header).
 * Automatically refreshes expired customer JWT tokens on HTTP 401 and retries once.
 */
export async function postMultipartFormData<T>(
  path: string,
  formDataOrFactory: FormData | (() => Promise<FormData>),
  timeoutMs = 120_000
): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const runAttempt = async (authToken: string | null) => {
    const body =
      typeof formDataOrFactory === 'function' ? await formDataOrFactory() : formDataOrFactory;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          Accept: 'application/json',
        },
        body,
        signal: controller.signal,
      });
      const text = await response.text();
      let json: Record<string, unknown> = {};
      if (text) {
        try {
          json = JSON.parse(text) as Record<string, unknown>;
        } catch {
          json = {};
        }
      }
      return { response, json };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Upload timed out. Please try again.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  };

  let token = await getStoredToken();
  let { response, json } = await runAttempt(token);

  if (response.status === 401) {
    const freshToken = await refreshCustomerToken();
    if (freshToken) {
      token = freshToken;
      ({ response, json } = await runAttempt(token));
    }
  }

  if (!response.ok) {
    const msg =
      typeof json.message === 'string' && json.message.trim()
        ? json.message
        : response.status === 401
          ? 'Your session expired. Please sign in again to upload.'
          : `Upload failed (${response.status}).`;
    throw new Error(msg);
  }

  return json as T;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < len ? bytes[i + 1] : 0;
    const b3 = i + 2 < len ? bytes[i + 2] : 0;
    const triple = (b1 << 16) | (b2 << 8) | b3;
    result += chars[(triple >> 18) & 63];
    result += chars[(triple >> 12) & 63];
    result += i + 1 < len ? chars[(triple >> 6) & 63] : '=';
    result += i + 2 < len ? chars[triple & 63] : '=';
  }
  return result;
}

/**
 * Calls `/community/media/trim` to trim/transcode a video server-side to at most `maxDurationSeconds`.
 * Returns a local temp file URI (native) or object URL (web) ready for `/community/media/upload`.
 */
export async function trimVideoViaServer(payload: {
  uri: string;
  name?: string;
  mimeType?: string;
  startSec?: number;
  durationSec?: number;
  maxDurationSeconds?: number;
}): Promise<{
  uri: string;
  name: string;
  mimeType: string;
  durationSeconds: number;
  cleanup?: () => void;
}> {
  const maxDur = Math.min(60, Math.max(1, payload.maxDurationSeconds ?? MAX_SHORT_VIDEO_SECONDS));
  const startSec = Math.max(0, Number(payload.startSec ?? 0) || 0);
  const durationSec = Math.min(maxDur, Math.max(0.5, Number(payload.durationSec ?? maxDur) || maxDur));
  const url = `${API_BASE_URL}/community/media/trim`;

  const buildBody = async () => {
    const formData = new FormData();
    formData.append('startSec', String(startSec));
    formData.append('durationSec', String(durationSec));
    formData.append('maxDurationSeconds', String(maxDur));
    await appendFileToFormData(formData, 'file', {
      uri: payload.uri,
      name: payload.name || `clip-${Date.now()}.mp4`,
      mimeType: payload.mimeType || 'video/mp4',
    });
    return formData;
  };

  const runTrim = async (authToken: string | null) => {
    const body = await buildBody();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 180_000);
    try {
      return await fetch(url, {
        method: 'POST',
        headers: {
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body,
        signal: controller.signal,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Video trimming timed out. Please choose a shorter clip.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  };

  let token = await getStoredToken();
  let response = await runTrim(token);
  if (response.status === 401) {
    const freshToken = await refreshCustomerToken();
    if (freshToken) {
      token = freshToken;
      response = await runTrim(token);
    }
  }

  if (!response.ok) {
    let msg = `Could not trim video (${response.status}).`;
    try {
      const txt = await response.text();
      if (txt) {
        const parsed = JSON.parse(txt) as { message?: string };
        if (parsed?.message) msg = parsed.message;
      }
    } catch {
      // keep default message
    }
    throw new Error(msg);
  }

  const headerDur = Number(response.headers.get('X-Trimmed-Duration'));
  const resolvedDuration =
    Number.isFinite(headerDur) && headerDur > 0 ? Number(headerDur.toFixed(2)) : Number(durationSec.toFixed(2));
  const outName = `trimmed-${Date.now()}.mp4`;

  if (Platform.OS === 'web') {
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    return {
      uri: objectUrl,
      name: outName,
      mimeType: 'video/mp4',
      durationSeconds: resolvedDuration,
      cleanup: () => {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // ignore
        }
      },
    };
  }

  const arrayBuffer = await response.arrayBuffer();
  const base64 = arrayBufferToBase64(arrayBuffer);
  const cacheBase = FileSystem.cacheDirectory || FileSystem.documentDirectory;
  if (!cacheBase) {
    throw new Error('Unable to save trimmed video on this device.');
  }
  const tempPath = `${cacheBase}${outName}`;
  await FileSystem.writeAsStringAsync(tempPath, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return {
    uri: tempPath,
    name: outName,
    mimeType: 'video/mp4',
    durationSeconds: resolvedDuration,
    cleanup: () => {
      void FileSystem.deleteAsync(tempPath, { idempotent: true }).catch(() => {});
    },
  };
}

/**
 * Uploads an image to `/api/media/public-image` (used for Player ID photos, Academy photos,
 * Tournament photos, and Team/Player avatars matching the web app).
 */
export async function uploadPublicImageAsset(payload: {
  uri: string;
  name?: string;
  mimeType?: string;
  purpose: 'PLAYER_AVATAR' | 'ACADEMY_IMAGE' | 'TOURNAMENT_IMAGE';
}): Promise<{ id: string; url: string; fileId?: string }> {
  const buildForm = async () => {
    const formData = new FormData();
    formData.append('purpose', payload.purpose);
    await appendFileToFormData(formData, 'file', {
      uri: payload.uri,
      name: payload.name,
      mimeType: payload.mimeType,
    });
    return formData;
  };
  const data = await postMultipartFormData<{
    file?: { id?: string; _id?: string; url?: string };
    url?: string;
    id?: string;
  }>('/media/public-image', buildForm, 90_000);
  const id = String(data?.file?.id || data?.file?._id || data?.id || '');
  const url = String(data?.file?.url || data?.url || '');
  if (!url) {
    throw new Error('Upload succeeded but no image URL was returned.');
  }
  return { id, url, fileId: id };
}

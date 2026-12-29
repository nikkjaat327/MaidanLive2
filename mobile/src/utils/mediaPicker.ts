import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { API_BASE_URL, getStoredToken } from '../api/client';

export interface PickedMediaAsset {
  uri: string;
  name: string;
  mimeType: string;
  type: 'image' | 'video';
  durationSeconds?: number | null;
}

function guessMimeAndName(
  asset: ImagePicker.ImagePickerAsset,
  fallbackType: 'image' | 'video'
): { mimeType: string; name: string } {
  const isVideo = asset.type === 'video' || fallbackType === 'video';
  const rawUri = asset.uri || '';
  const uriName = rawUri.split('/').pop()?.split('?')[0] || '';
  const rawName = asset.fileName || uriName;
  const ext = isVideo ? 'mp4' : 'jpg';
  const safeBase =
    rawName && rawName.includes('.') && !rawName.startsWith('blob:')
      ? rawName
      : `maidan-${Date.now()}.${ext}`;
  const lower = safeBase.toLowerCase();
  const mimeType =
    asset.mimeType ||
    (isVideo
      ? 'video/mp4'
      : lower.endsWith('.png')
        ? 'image/png'
        : lower.endsWith('.webp')
          ? 'image/webp'
          : 'image/jpeg');
  return { mimeType, name: safeBase };
}

export async function pickMediaFromLibrary(options?: {
  allowVideos?: boolean;
  allowsMultiple?: boolean;
  maxSelection?: number;
  allowsEditing?: boolean;
  aspect?: [number, number];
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
    videoMaxDuration: 60,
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
    videoMaxDuration: 60,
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
  const fallbackExt = file.mimeType?.startsWith('video/')
    ? 'mp4'
    : file.mimeType?.startsWith('audio/')
      ? 'm4a'
      : 'jpg';
  const fileName =
    file.name && file.name.includes('.') && !file.name.startsWith('blob:')
      ? file.name
      : `upload-${Date.now()}.${fallbackExt}`;
  const mimeType =
    file.mimeType ||
    (fallbackExt === 'mp4'
      ? 'video/mp4'
      : fallbackExt === 'm4a'
        ? 'audio/mp4'
        : 'image/jpeg');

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
 */
export async function postMultipartFormData<T>(
  path: string,
  formData: FormData,
  timeoutMs = 120_000
): Promise<T> {
  const token = await getStoredToken();
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        Accept: 'application/json',
      },
      body: formData,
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
    if (!response.ok) {
      const msg =
        typeof json.message === 'string' && json.message.trim()
          ? json.message
          : `Upload failed (${response.status}).`;
      throw new Error(msg);
    }
    return json as T;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Upload timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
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
  const formData = new FormData();
  formData.append('purpose', payload.purpose);
  await appendFileToFormData(formData, 'file', {
    uri: payload.uri,
    name: payload.name,
    mimeType: payload.mimeType,
  });
  const data = await postMultipartFormData<{
    file?: { id?: string; _id?: string; url?: string };
    url?: string;
    id?: string;
  }>('/media/public-image', formData, 90_000);
  const id = String(data?.file?.id || data?.file?._id || data?.id || '');
  const url = String(data?.file?.url || data?.url || '');
  if (!url) {
    throw new Error('Upload succeeded but no image URL was returned.');
  }
  return { id, url, fileId: id };
}

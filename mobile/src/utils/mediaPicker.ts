import * as ImagePicker from 'expo-image-picker';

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
  const name = rawName && rawName.includes('.') ? rawName : `maidan-${Date.now()}.${ext}`;
  const mimeType =
    asset.mimeType ||
    (isVideo ? 'video/mp4' : name.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');
  return { mimeType, name };
}

export async function pickMediaFromLibrary(options?: {
  allowVideos?: boolean;
  allowsMultiple?: boolean;
  maxSelection?: number;
}): Promise<{ assets: PickedMediaAsset[]; error?: string; cancelled?: boolean }> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    return {
      assets: [],
      error: 'Please allow photo library access in your device settings to upload media.',
    };
  }

  const allowVideos = options?.allowVideos !== false;
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: allowVideos ? ['images', 'videos'] : ['images'],
    allowsMultipleSelection: Boolean(options?.allowsMultiple),
    selectionLimit: options?.maxSelection ?? (options?.allowsMultiple ? 4 : 1),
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
}): Promise<{ asset: PickedMediaAsset | null; error?: string; cancelled?: boolean }> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    return {
      asset: null,
      error: 'Please allow camera access in your device settings to take photos or videos.',
    };
  }

  const allowVideos = options?.allowVideos !== false;
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: allowVideos ? ['images', 'videos'] : ['images'],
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

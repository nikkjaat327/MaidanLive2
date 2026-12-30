import { Linking } from 'react-native';

export interface MapLocationTarget {
  name?: string | null;
  googleMapsUrl?: string | null;
  fullAddress?: string | null;
  location?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
}

export function buildMapUrl(target: string | MapLocationTarget): string {
  if (typeof target === 'string') {
    const cleaned = target.trim();
    if (!cleaned) return '';
    if (cleaned.startsWith('https://') || cleaned.startsWith('http://')) {
      return cleaned;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleaned)}`;
  }

  const direct = String(target.googleMapsUrl || '').trim();
  if (direct && (direct.startsWith('https://') || direct.startsWith('http://'))) {
    return direct;
  }

  const query = [
    target.name,
    target.fullAddress,
    target.location,
    target.city,
    target.state,
    target.country,
  ]
    .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
    .map((part) => part.trim())
    .join(', ');

  if (!query) return '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export async function openLocationInMaps(
  target: string | MapLocationTarget
): Promise<boolean> {
  const url = buildMapUrl(target);
  if (!url) return false;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

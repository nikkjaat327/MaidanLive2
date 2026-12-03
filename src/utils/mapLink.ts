export interface AcademyMapTarget {
  name?: string;
  googleMapsUrl?: string;
  fullAddress?: string;
  city?: string;
  state?: string;
  country?: string;
}

export function buildAcademyMapUrl(academy: AcademyMapTarget): string {
  const direct = String(academy.googleMapsUrl || '').trim();
  if (direct && (direct.startsWith('https://') || direct.startsWith('http://'))) {
    return direct;
  }
  const query = [
    academy.name,
    academy.fullAddress,
    academy.city,
    academy.state,
    academy.country,
  ]
    .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
    .map((part) => part.trim())
    .join(', ');

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || 'India')}`;
}

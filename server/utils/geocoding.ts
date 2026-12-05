export interface ServerCoords {
  latitude: number;
  longitude: number;
}

const INDIA_CITY_COORDS: Record<string, ServerCoords> = {
  delhi: { latitude: 28.6139, longitude: 77.209 },
  'new delhi': { latitude: 28.6139, longitude: 77.209 },
  noida: { latitude: 28.5355, longitude: 77.391 },
  'greater noida': { latitude: 28.4744, longitude: 77.504 },
  ghaziabad: { latitude: 28.6692, longitude: 77.4538 },
  gurgaon: { latitude: 28.4595, longitude: 77.0266 },
  gurugram: { latitude: 28.4595, longitude: 77.0266 },
  faridabad: { latitude: 28.4089, longitude: 77.3178 },
  meerut: { latitude: 28.9845, longitude: 77.7064 },
  muzaffarnagar: { latitude: 29.4727, longitude: 77.7085 },
  saharanpur: { latitude: 29.968, longitude: 77.5552 },
  shamli: { latitude: 29.4502, longitude: 77.3119 },
  baghpat: { latitude: 28.9437, longitude: 77.2187 },
  bijnor: { latitude: 29.3732, longitude: 78.1362 },
  hapur: { latitude: 28.7306, longitude: 77.7759 },
  roorkee: { latitude: 29.8543, longitude: 77.888 },
  haridwar: { latitude: 29.9457, longitude: 78.1642 },
  dehradun: { latitude: 30.3165, longitude: 78.0322 },
  sonipat: { latitude: 28.9931, longitude: 77.0151 },
  panipat: { latitude: 29.3909, longitude: 76.9635 },
  karnal: { latitude: 29.6857, longitude: 76.9905 },
  kurukshetra: { latitude: 29.9695, longitude: 76.8783 },
  ambala: { latitude: 30.3782, longitude: 76.7767 },
  rohtak: { latitude: 28.8955, longitude: 76.6066 },
  hisar: { latitude: 29.1492, longitude: 75.7217 },
  bhiwani: { latitude: 28.7975, longitude: 76.1322 },
  jhajjar: { latitude: 28.6063, longitude: 76.6565 },
  rewari: { latitude: 28.192, longitude: 76.6191 },
  chandigarh: { latitude: 30.7333, longitude: 76.7794 },
  mohali: { latitude: 30.7046, longitude: 76.7179 },
  panchkula: { latitude: 30.6942, longitude: 76.8606 },
  ludhiana: { latitude: 30.901, longitude: 75.8573 },
  amritsar: { latitude: 31.634, longitude: 74.8723 },
  jalandhar: { latitude: 31.326, longitude: 75.5762 },
  patiala: { latitude: 30.3398, longitude: 76.3869 },
  bathinda: { latitude: 30.211, longitude: 74.9455 },
  shimla: { latitude: 31.1048, longitude: 77.1734 },
  dharamshala: { latitude: 32.219, longitude: 76.3234 },
  jammu: { latitude: 32.7266, longitude: 74.857 },
  agra: { latitude: 27.1767, longitude: 78.0081 },
  mathura: { latitude: 27.4924, longitude: 77.6737 },
  aligarh: { latitude: 27.8974, longitude: 78.088 },
  moradabad: { latitude: 28.8386, longitude: 78.7733 },
  bareilly: { latitude: 28.367, longitude: 79.4304 },
  lucknow: { latitude: 26.8467, longitude: 80.9462 },
  kanpur: { latitude: 26.4499, longitude: 80.3319 },
  varanasi: { latitude: 25.3176, longitude: 82.9739 },
  prayagraj: { latitude: 25.4358, longitude: 81.8463 },
  gorakhpur: { latitude: 26.7606, longitude: 83.3732 },
  jaipur: { latitude: 26.9124, longitude: 75.7873 },
  jodhpur: { latitude: 26.2389, longitude: 73.0243 },
  udaipur: { latitude: 24.5854, longitude: 73.7125 },
  kota: { latitude: 25.2138, longitude: 75.8648 },
  ajmer: { latitude: 26.4499, longitude: 74.6399 },
  bikaner: { latitude: 28.0229, longitude: 73.3119 },
  alwar: { latitude: 27.553, longitude: 76.6346 },
  bhopal: { latitude: 23.2599, longitude: 77.4126 },
  indore: { latitude: 22.7196, longitude: 75.8577 },
  gwalior: { latitude: 26.2183, longitude: 78.1828 },
  jabalpur: { latitude: 23.1815, longitude: 79.9864 },
  mumbai: { latitude: 19.076, longitude: 72.8777 },
  'navi mumbai': { latitude: 19.033, longitude: 73.0297 },
  thane: { latitude: 19.2183, longitude: 72.9781 },
  pune: { latitude: 18.5204, longitude: 73.8567 },
  nagpur: { latitude: 21.1458, longitude: 79.0882 },
  nashik: { latitude: 19.9975, longitude: 73.7898 },
  ahmedabad: { latitude: 23.0225, longitude: 72.5714 },
  surat: { latitude: 21.1702, longitude: 72.8311 },
  vadodara: { latitude: 22.3072, longitude: 73.1812 },
  rajkot: { latitude: 22.3039, longitude: 70.8022 },
  bengaluru: { latitude: 12.9716, longitude: 77.5946 },
  bangalore: { latitude: 12.9716, longitude: 77.5946 },
  mysuru: { latitude: 12.2958, longitude: 76.6394 },
  chennai: { latitude: 13.0827, longitude: 80.2707 },
  coimbatore: { latitude: 11.0168, longitude: 76.9558 },
  hyderabad: { latitude: 17.385, longitude: 78.4867 },
  visakhapatnam: { latitude: 17.6868, longitude: 83.2185 },
  vijayawada: { latitude: 16.5062, longitude: 80.648 },
  kochi: { latitude: 9.9312, longitude: 76.2673 },
  kolkata: { latitude: 22.5726, longitude: 88.3639 },
  patna: { latitude: 25.5941, longitude: 85.1376 },
  ranchi: { latitude: 23.3441, longitude: 85.3096 },
  bhubaneswar: { latitude: 20.2961, longitude: 85.8245 },
  raipur: { latitude: 21.2514, longitude: 81.6296 },
  guwahati: { latitude: 26.1445, longitude: 91.7362 },
};

const geocodeCache = new Map<string, ServerCoords | null>();

export function isValidServerCoords(lat: unknown, lng: unknown): boolean {
  if (lat === null || lat === undefined || lat === '' || lng === null || lng === undefined || lng === '') {
    return false;
  }
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return false;
  if (nLat === 0 && nLng === 0) return false;
  return nLat >= -90 && nLat <= 90 && nLng >= -180 && nLng <= 180;
}

export function extractCoordsFromMapsUrlServer(url?: string | null): ServerCoords | null {
  const clean = String(url || '').trim();
  if (!clean) return null;
  const patterns = [
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll|center)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /\/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:[,/]|$)/,
  ];
  for (const re of patterns) {
    const m = clean.match(re);
    if (m) {
      const latitude = Number(m[1]);
      const longitude = Number(m[2]);
      if (isValidServerCoords(latitude, longitude)) {
        return { latitude, longitude };
      }
    }
  }
  return null;
}

function normalizeGeoPlaceKey(raw?: string | null): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^\w\s,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function lookupServerCoords(location?: string | null, googleMapsUrl?: string | null): ServerCoords | null {
  const fromUrl = extractCoordsFromMapsUrlServer(googleMapsUrl);
  if (fromUrl) return fromUrl;

  const normalized = normalizeGeoPlaceKey(location);
  if (!normalized) return null;

  if (INDIA_CITY_COORDS[normalized]) {
    return INDIA_CITY_COORDS[normalized];
  }

  const segments = normalized
    .split(/[,-]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (let i = segments.length - 1; i >= 0; i--) {
    if (INDIA_CITY_COORDS[segments[i]]) {
      return INDIA_CITY_COORDS[segments[i]];
    }
  }

  const padded = ` ${normalized.replace(/,/g, ' ')} `;
  for (const [city, coords] of Object.entries(INDIA_CITY_COORDS)) {
    if (padded.includes(` ${city} `)) {
      return coords;
    }
  }

  return null;
}

export async function geocodePlaceServer(placeName: string): Promise<ServerCoords | null> {
  const local = lookupServerCoords(placeName, null);
  if (local) return local;

  const key = normalizeGeoPlaceKey(placeName);
  if (!key || key.length < 2) return null;

  if (geocodeCache.has(key)) {
    return geocodeCache.get(key) || null;
  }

  if (process.env.NODE_ENV === 'test' || typeof fetch !== 'function') {
    return null;
  }

  try {
    const queryOnce = async (q: string, inCountry: boolean): Promise<ServerCoords | null> => {
      const params = new URLSearchParams({
        format: 'json',
        limit: '1',
        q,
        ...(inCountry ? { countrycodes: 'in' } : {}),
      });
      const resp = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'MaidanLive/1.0 (https://maidanlive.onrender.com)',
        },
        signal: AbortSignal.timeout(3500),
      });
      if (!resp.ok) return null;
      const rows = (await resp.json()) as Array<{ lat?: string; lon?: string }>;
      if (!Array.isArray(rows) || rows.length === 0) return null;
      const latitude = Number(rows[0].lat);
      const longitude = Number(rows[0].lon);
      if (!isValidServerCoords(latitude, longitude)) return null;
      return { latitude, longitude };
    };

    let coords = await queryOnce(placeName.trim(), true);
    if (!coords) {
      coords = await queryOnce(placeName.trim(), false);
    }
    if (geocodeCache.size > 500) {
      const firstKey = geocodeCache.keys().next().value;
      if (firstKey) geocodeCache.delete(firstKey);
    }
    geocodeCache.set(key, coords || null);
    return coords;
  } catch {
    return null;
  }
}

export async function resolveLocationCoordinates(params: {
  location?: string | null;
  googleMapsUrl?: string | null;
  latitude?: unknown;
  longitude?: unknown;
}): Promise<{ latitude: number | null; longitude: number | null }> {
  if (isValidServerCoords(params.latitude, params.longitude)) {
    return {
      latitude: Number(Number(params.latitude).toFixed(6)),
      longitude: Number(Number(params.longitude).toFixed(6)),
    };
  }

  const fromUrl = extractCoordsFromMapsUrlServer(params.googleMapsUrl);
  if (fromUrl) return fromUrl;

  if (params.location && params.location.trim()) {
    const geo = await geocodePlaceServer(params.location.trim());
    if (geo) return geo;
  }

  return { latitude: null, longitude: null };
}

export interface LatLng {
  lat: number;
  lng: number;
}

interface GeoCacheEntry {
  lat?: number;
  lng?: number;
  displayName?: string;
  notFound?: boolean;
  ts: number;
}

const GEOCODE_CACHE_KEY = 'maidanlive_geocode_cache_v1';
const FOUND_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const NOT_FOUND_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Curated coordinate dictionary covering major Indian cities, districts, and sports towns
 * so Near Me distance calculation & sorting work instantaneously before network geocoding.
 */
const INDIA_LOCATION_COORDS: Record<string, LatLng> = {
  delhi: { lat: 28.6139, lng: 77.209 },
  'new delhi': { lat: 28.6139, lng: 77.209 },
  noida: { lat: 28.5355, lng: 77.391 },
  'greater noida': { lat: 28.4744, lng: 77.504 },
  ghaziabad: { lat: 28.6692, lng: 77.4538 },
  gurgaon: { lat: 28.4595, lng: 77.0266 },
  gurugram: { lat: 28.4595, lng: 77.0266 },
  faridabad: { lat: 28.4089, lng: 77.3178 },
  meerut: { lat: 28.9845, lng: 77.7064 },
  muzaffarnagar: { lat: 29.4727, lng: 77.7085 },
  saharanpur: { lat: 29.968, lng: 77.5552 },
  deoband: { lat: 29.6952, lng: 77.6788 },
  shamli: { lat: 29.4502, lng: 77.3119 },
  baghpat: { lat: 28.9437, lng: 77.2187 },
  bijnor: { lat: 29.3732, lng: 78.1362 },
  hapur: { lat: 28.7306, lng: 77.7759 },
  bulandshahr: { lat: 28.407, lng: 77.8498 },
  roorkee: { lat: 29.8543, lng: 77.888 },
  haridwar: { lat: 29.9457, lng: 78.1642 },
  dehradun: { lat: 30.3165, lng: 78.0322 },
  rishikesh: { lat: 30.0869, lng: 78.2676 },
  haldwani: { lat: 29.2183, lng: 79.513 },
  nainital: { lat: 29.3919, lng: 79.4542 },
  sonipat: { lat: 28.9931, lng: 77.0151 },
  panipat: { lat: 29.3909, lng: 76.9635 },
  karnal: { lat: 29.6857, lng: 76.9905 },
  kurukshetra: { lat: 29.9695, lng: 76.8783 },
  ambala: { lat: 30.3782, lng: 76.7767 },
  yamunanagar: { lat: 30.129, lng: 77.2674 },
  rohtak: { lat: 28.8955, lng: 76.6066 },
  hisar: { lat: 29.1492, lng: 75.7217 },
  bhiwani: { lat: 28.7975, lng: 76.1322 },
  jhajjar: { lat: 28.6063, lng: 76.6565 },
  rewari: { lat: 28.192, lng: 76.6191 },
  palwal: { lat: 28.1487, lng: 77.332 },
  sirsa: { lat: 29.5321, lng: 75.0318 },
  jind: { lat: 29.3161, lng: 76.3149 },
  kaithal: { lat: 29.8043, lng: 76.3996 },
  chandigarh: { lat: 30.7333, lng: 76.7794 },
  mohali: { lat: 30.7046, lng: 76.7179 },
  panchkula: { lat: 30.6942, lng: 76.8606 },
  ludhiana: { lat: 30.901, lng: 75.8573 },
  amritsar: { lat: 31.634, lng: 74.8723 },
  jalandhar: { lat: 31.326, lng: 75.5762 },
  patiala: { lat: 30.3398, lng: 76.3869 },
  bathinda: { lat: 30.211, lng: 74.9455 },
  shimla: { lat: 31.1048, lng: 77.1734 },
  dharamshala: { lat: 32.219, lng: 76.3234 },
  jammu: { lat: 32.7266, lng: 74.857 },
  srinagar: { lat: 34.0837, lng: 74.7973 },
  agra: { lat: 27.1767, lng: 78.0081 },
  mathura: { lat: 27.4924, lng: 77.6737 },
  vrindavan: { lat: 27.565, lng: 77.6593 },
  aligarh: { lat: 27.8974, lng: 78.088 },
  moradabad: { lat: 28.8386, lng: 78.7733 },
  rampur: { lat: 28.8007, lng: 79.0265 },
  bareilly: { lat: 28.367, lng: 79.4304 },
  firozabad: { lat: 27.1591, lng: 78.3957 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
  kanpur: { lat: 26.4499, lng: 80.3319 },
  varanasi: { lat: 25.3176, lng: 82.9739 },
  prayagraj: { lat: 25.4358, lng: 81.8463 },
  allahabad: { lat: 25.4358, lng: 81.8463 },
  gorakhpur: { lat: 26.7606, lng: 83.3732 },
  ayodhya: { lat: 26.7922, lng: 82.1998 },
  jhansi: { lat: 25.4484, lng: 78.5685 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  jodhpur: { lat: 26.2389, lng: 73.0243 },
  udaipur: { lat: 24.5854, lng: 73.7125 },
  kota: { lat: 25.2138, lng: 75.8648 },
  ajmer: { lat: 26.4499, lng: 74.6399 },
  bikaner: { lat: 28.0229, lng: 73.3119 },
  alwar: { lat: 27.553, lng: 76.6346 },
  bharatpur: { lat: 27.2152, lng: 77.503 },
  sikar: { lat: 27.6094, lng: 75.1398 },
  bhopal: { lat: 23.2599, lng: 77.4126 },
  indore: { lat: 22.7196, lng: 75.8577 },
  gwalior: { lat: 26.2183, lng: 78.1828 },
  jabalpur: { lat: 23.1815, lng: 79.9864 },
  ujjain: { lat: 23.1765, lng: 75.7885 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  'navi mumbai': { lat: 19.033, lng: 73.0297 },
  thane: { lat: 19.2183, lng: 72.9781 },
  pune: { lat: 18.5204, lng: 73.8567 },
  nagpur: { lat: 21.1458, lng: 79.0882 },
  nashik: { lat: 19.9975, lng: 73.7898 },
  aurangabad: { lat: 19.8762, lng: 75.3433 },
  solapur: { lat: 17.6599, lng: 75.9064 },
  kolhapur: { lat: 16.705, lng: 74.2433 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },
  surat: { lat: 21.1702, lng: 72.8311 },
  vadodara: { lat: 22.3072, lng: 73.1812 },
  rajkot: { lat: 22.3039, lng: 70.8022 },
  gandhinagar: { lat: 23.2156, lng: 72.6369 },
  bhavnagar: { lat: 21.7645, lng: 72.1519 },
  jamnagar: { lat: 22.4707, lng: 70.0577 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  mysuru: { lat: 12.2958, lng: 76.6394 },
  mysore: { lat: 12.2958, lng: 76.6394 },
  mangaluru: { lat: 12.9141, lng: 74.856 },
  hubballi: { lat: 15.3647, lng: 75.124 },
  belagavi: { lat: 15.8497, lng: 74.4977 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  coimbatore: { lat: 11.0168, lng: 76.9558 },
  madurai: { lat: 9.9252, lng: 78.1198 },
  tiruchirappalli: { lat: 10.7905, lng: 78.7047 },
  salem: { lat: 11.6643, lng: 78.146 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  warangal: { lat: 17.9689, lng: 79.5941 },
  visakhapatnam: { lat: 17.6868, lng: 83.2185 },
  vijayawada: { lat: 16.5062, lng: 80.648 },
  guntur: { lat: 16.3067, lng: 80.4365 },
  tirupati: { lat: 13.6288, lng: 79.4192 },
  kochi: { lat: 9.9312, lng: 76.2673 },
  thiruvananthapuram: { lat: 8.5241, lng: 76.9366 },
  kozhikode: { lat: 11.2588, lng: 75.7804 },
  thrissur: { lat: 10.5276, lng: 76.2144 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  howrah: { lat: 22.5958, lng: 88.2636 },
  siliguri: { lat: 26.7271, lng: 88.3953 },
  durgapur: { lat: 23.5204, lng: 87.3119 },
  patna: { lat: 25.5941, lng: 85.1376 },
  gaya: { lat: 24.7914, lng: 85.0002 },
  muzaffarpur: { lat: 26.1209, lng: 85.3647 },
  ranchi: { lat: 23.3441, lng: 85.3096 },
  jamshedpur: { lat: 22.8046, lng: 86.2029 },
  dhanbad: { lat: 23.7957, lng: 86.4304 },
  bhubaneswar: { lat: 20.2961, lng: 85.8245 },
  cuttack: { lat: 20.4625, lng: 85.883 },
  rourkela: { lat: 22.2604, lng: 84.8536 },
  raipur: { lat: 21.2514, lng: 81.6296 },
  bilaspur: { lat: 22.0797, lng: 82.1409 },
  guwahati: { lat: 26.1445, lng: 91.7362 },
  shillong: { lat: 25.5788, lng: 91.8933 },
  imphal: { lat: 24.817, lng: 93.9368 },
  agartala: { lat: 23.8315, lng: 91.2868 },
  panaji: { lat: 15.4909, lng: 73.8278 },
  goa: { lat: 15.2993, lng: 74.124 },
  puducherry: { lat: 11.9416, lng: 79.8083 },
  pondicherry: { lat: 11.9416, lng: 79.8083 },
};

let memoryCache: Record<string, GeoCacheEntry> | null = null;
const inFlightRequests = new Map<string, Promise<LatLng | null>>();
const listeners = new Set<() => void>();

function readCache(): Record<string, GeoCacheEntry> {
  if (memoryCache) return memoryCache;
  memoryCache = {};
  if (typeof window === 'undefined') return memoryCache;
  try {
    const raw = window.localStorage.getItem(GEOCODE_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, GeoCacheEntry>;
      if (parsed && typeof parsed === 'object') {
        memoryCache = parsed;
      }
    }
  } catch {
    memoryCache = {};
  }
  return memoryCache;
}

function writeCacheEntry(key: string, entry: GeoCacheEntry) {
  const cache = readCache();
  cache[key] = entry;
  if (typeof window === 'undefined') return;
  try {
    const keys = Object.keys(cache);
    if (keys.length > 400) {
      const oldest = keys.sort((a, b) => (cache[a]?.ts || 0) - (cache[b]?.ts || 0)).slice(0, 100);
      oldest.forEach((k) => delete cache[k]);
    }
    window.localStorage.setItem(GEOCODE_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore storage quota
  }
}

function notifyGeocodeListeners() {
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore subscriber failure
    }
  });
}

export function subscribeGeocodeUpdates(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function normalizeGeoKey(raw?: string | null): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^\w\s,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isValidLatLng(lat?: number | null, lng?: number | null): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat === 0 && lng === 0) return false;
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

export function calculateDistanceKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;
  const km = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return Math.round(km * 10) / 10;
}

export function formatDistanceKm(km: number | null | undefined): string {
  if (km == null || !Number.isFinite(km) || km < 0) return '';
  if (km < 1) return '< 1 km';
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

export function extractCoordsFromMapsUrl(url?: string | null): LatLng | null {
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
      const lat = Number(m[1]);
      const lng = Number(m[2]);
      if (isValidLatLng(lat, lng)) {
        return { lat, lng };
      }
    }
  }
  return null;
}

export function lookupLocalCoords(text?: string | null): LatLng | null {
  const raw = String(text || '').trim();
  if (!raw) return null;

  const urlCoords = extractCoordsFromMapsUrl(raw);
  if (urlCoords) return urlCoords;

  const normalized = normalizeGeoKey(raw);
  if (!normalized) return null;

  const cache = readCache();
  const cachedExact = cache[normalized];
  if (cachedExact && !cachedExact.notFound && isValidLatLng(cachedExact.lat, cachedExact.lng)) {
    if (Date.now() - cachedExact.ts < FOUND_TTL_MS) {
      return { lat: cachedExact.lat!, lng: cachedExact.lng! };
    }
  }

  if (INDIA_LOCATION_COORDS[normalized]) {
    return INDIA_LOCATION_COORDS[normalized];
  }

  // Try comma/dash segments (prefer later segments like "Stadium, Meerut, UP" -> "meerut")
  const segments = normalized
    .split(/[,-]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i];
    if (INDIA_LOCATION_COORDS[seg]) return INDIA_LOCATION_COORDS[seg];
    const segCache = cache[seg];
    if (segCache && !segCache.notFound && isValidLatLng(segCache.lat, segCache.lng)) {
      if (Date.now() - segCache.ts < FOUND_TTL_MS) {
        return { lat: segCache.lat!, lng: segCache.lng! };
      }
    }
  }

  // Word-boundary scan against known Indian cities/towns
  const padded = ` ${normalized.replace(/,/g, ' ')} `;
  for (const [cityKey, coords] of Object.entries(INDIA_LOCATION_COORDS)) {
    if (padded.includes(` ${cityKey} `)) {
      return coords;
    }
  }

  return null;
}

export async function geocodePlaceAsync(placeName: string): Promise<LatLng | null> {
  const local = lookupLocalCoords(placeName);
  if (local) return local;

  const key = normalizeGeoKey(placeName);
  if (!key || key.length < 2) return null;

  const cache = readCache();
  const existing = cache[key];
  if (existing) {
    if (!existing.notFound && isValidLatLng(existing.lat, existing.lng) && Date.now() - existing.ts < FOUND_TTL_MS) {
      return { lat: existing.lat!, lng: existing.lng! };
    }
    if (existing.notFound && Date.now() - existing.ts < NOT_FOUND_TTL_MS) {
      return null;
    }
  }

  const pending = inFlightRequests.get(key);
  if (pending) return pending;

  const promise = (async (): Promise<LatLng | null> => {
    try {
      const fetchOnce = async (q: string, countryBias: boolean) => {
        const params = new URLSearchParams({
          format: 'json',
          limit: '1',
          q,
          ...(countryBias ? { countrycodes: 'in' } : {}),
        });
        const resp = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(6000),
        });
        if (!resp.ok) return null;
        const rows = (await resp.json()) as Array<{ lat?: string; lon?: string; display_name?: string }>;
        if (!Array.isArray(rows) || rows.length === 0) return null;
        const lat = Number(rows[0].lat);
        const lng = Number(rows[0].lon);
        if (!isValidLatLng(lat, lng)) return null;
        return { lat, lng, displayName: rows[0].display_name };
      };

      let hit = await fetchOnce(placeName.trim(), true);
      if (!hit) {
        hit = await fetchOnce(placeName.trim(), false);
      }
      if (hit) {
        writeCacheEntry(key, {
          lat: hit.lat,
          lng: hit.lng,
          displayName: hit.displayName,
          ts: Date.now(),
        });
        notifyGeocodeListeners();
        return { lat: hit.lat, lng: hit.lng };
      }

      writeCacheEntry(key, { notFound: true, ts: Date.now() });
      return null;
    } catch {
      return null;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, promise);
  return promise;
}

export function findNearestKnownCity(coords: LatLng): string {
  let bestCity = '';
  let bestDist = Number.POSITIVE_INFINITY;
  for (const [name, c] of Object.entries(INDIA_LOCATION_COORDS)) {
    const d = calculateDistanceKm(coords, c);
    if (d < bestDist) {
      bestDist = d;
      bestCity = name;
    }
  }
  if (!bestCity || bestDist > 120) return '';
  return bestCity
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export async function reverseGeocodeLabel(coords: LatLng): Promise<string> {
  try {
    const params = new URLSearchParams({
      format: 'json',
      lat: String(coords.lat),
      lon: String(coords.lng),
      zoom: '12',
    });
    const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (resp.ok) {
      const data = (await resp.json()) as {
        address?: {
          city?: string;
          town?: string;
          village?: string;
          suburb?: string;
          county?: string;
          state_district?: string;
          state?: string;
        };
      };
      const addr = data?.address;
      const primary =
        addr?.city ||
        addr?.town ||
        addr?.village ||
        addr?.suburb ||
        addr?.state_district ||
        addr?.county ||
        '';
      if (primary) {
        return addr?.state && primary.toLowerCase() !== addr.state.toLowerCase()
          ? `${primary}, ${addr.state}`
          : primary;
      }
    }
  } catch {
    // Fallback to nearest city below
  }

  const nearest = findNearestKnownCity(coords);
  if (nearest) return nearest;
  return `${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)}`;
}

export async function requestCurrentBrowserLocation(): Promise<{
  coords: LatLng;
  cityLabel: string;
}> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Geolocation is not supported in this browser.');
  }

  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000,
    });
  }).catch((err: GeolocationPositionError | Error) => {
    if ('code' in err) {
      if (err.code === 1) {
        throw new Error('Location permission denied. Enable location access or enter a city name.');
      }
      if (err.code === 2) {
        throw new Error('Current location could not be determined. Enter a city name instead.');
      }
      if (err.code === 3) {
        throw new Error('Location request timed out. Please try again or enter a city name.');
      }
    }
    throw new Error('Unable to fetch your current GPS location.');
  });

  const coords: LatLng = {
    lat: pos.coords.latitude,
    lng: pos.coords.longitude,
  };
  const cityLabel = await reverseGeocodeLabel(coords);
  return { coords, cityLabel };
}

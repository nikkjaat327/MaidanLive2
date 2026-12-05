import net from 'net';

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
  deoband: { latitude: 29.6952, longitude: 77.6788 },
  shamli: { latitude: 29.4502, longitude: 77.3119 },
  baghpat: { latitude: 28.9437, longitude: 77.2187 },
  bijnor: { latitude: 29.3732, longitude: 78.1362 },
  hapur: { latitude: 28.7306, longitude: 77.7759 },
  bulandshahr: { latitude: 28.407, longitude: 77.8498 },
  roorkee: { latitude: 29.8543, longitude: 77.888 },
  haridwar: { latitude: 29.9457, longitude: 78.1642 },
  dehradun: { latitude: 30.3165, longitude: 78.0322 },
  rishikesh: { latitude: 30.0869, longitude: 78.2676 },
  sonipat: { latitude: 28.9931, longitude: 77.0151 },
  panipat: { latitude: 29.3909, longitude: 76.9635 },
  karnal: { latitude: 29.6857, longitude: 76.9905 },
  kurukshetra: { latitude: 29.9695, longitude: 76.8783 },
  ambala: { latitude: 30.3782, longitude: 76.7767 },
  yamunanagar: { latitude: 30.129, longitude: 77.2674 },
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

const CITY_TYPO_ALIASES: Record<string, string> = {
  saharanput: 'saharanpur',
  sharanpur: 'saharanpur',
  muzafarnagar: 'muzaffarnagar',
  muzzafarnagar: 'muzaffarnagar',
  dehradoon: 'dehradun',
  bagpat: 'baghpat',
  rurkee: 'roorkee',
  hardwar: 'haridwar',
  guargon: 'gurgaon',
  gurguram: 'gurugram',
};

const geocodeCache = new Map<string, ServerCoords | null>();
const mapsUrlCache = new Map<string, ServerCoords | null>();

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
  const raw = String(url || '').trim();
  if (!raw) return null;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  const candidates = decoded === raw ? [raw] : [raw, decoded];
  const patterns = [
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll|sll|cp|center)=(?:loc:)?(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /!2d(-?\d+(?:\.\d+)?)!3d(-?\d+(?:\.\d+)?)/,
    /\/(?:search|place)\/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:[,/?]|$)/,
    /\/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:[,/?]|$)/,
  ];
  for (const target of candidates) {
    for (let i = 0; i < patterns.length; i += 1) {
      const m = target.match(patterns[i]);
      if (m) {
        // !2d<lng>!3d<lat> swaps order
        const isLonLatOrder = i === 3;
        const latitude = Number(isLonLatOrder ? m[2] : m[1]);
        const longitude = Number(isLonLatOrder ? m[1] : m[2]);
        if (isValidServerCoords(latitude, longitude)) {
          return {
            latitude: Number(latitude.toFixed(6)),
            longitude: Number(longitude.toFixed(6)),
          };
        }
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

function editDistanceBounded(a: string, b: string, maxDist = 2): number {
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp: number[] = Array.from({ length: cols }, (_, j) => j);
  for (let i = 1; i < rows; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    let rowMin = dp[0];
    for (let j = 1; j < cols; j += 1) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
      if (dp[j] < rowMin) rowMin = dp[j];
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return dp[cols - 1];
}

function resolveKnownCityToken(token: string): string | null {
  const clean = token.trim().toLowerCase();
  if (!clean) return null;
  if (INDIA_CITY_COORDS[clean]) return clean;
  if (CITY_TYPO_ALIASES[clean]) return CITY_TYPO_ALIASES[clean];
  if (clean.length >= 6 && !clean.includes(',')) {
    let bestKey: string | null = null;
    let bestDist = 2;
    for (const cityKey of Object.keys(INDIA_CITY_COORDS)) {
      if (cityKey.length < 5) continue;
      const dist = editDistanceBounded(clean, cityKey, 1);
      if (dist <= 1 && dist < bestDist) {
        bestDist = dist;
        bestKey = cityKey;
      }
    }
    if (bestKey) return bestKey;
  }
  return null;
}

function rewriteKnownCityTypos(text: string): string {
  return text
    .split(/(\s*,\s*|\s+)/)
    .map((part) => {
      const lower = part.trim().toLowerCase();
      if (!lower || /^[\s,]+$/.test(part)) return part;
      const canonical = resolveKnownCityToken(lower);
      return canonical || part;
    })
    .join('');
}

function isAllowedGoogleMapsUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    if (!host || net.isIP(host) !== 0) return null;
    if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return null;

    if (host === 'maps.app.goo.gl') {
      parsed.protocol = 'https:';
      return parsed;
    }
    if (host === 'goo.gl' || host === 'g.co') {
      if (!parsed.pathname.startsWith('/maps')) return null;
      parsed.protocol = 'https:';
      return parsed;
    }
    const isGoogleDomain = /^(www\.|maps\.)?google\.(com|co\.[a-z]{2}|com?\.[a-z]{2}|[a-z]{2,3})$/.test(host);
    if (!isGoogleDomain) return null;
    if (!host.startsWith('maps.') && !parsed.pathname.startsWith('/maps')) return null;
    parsed.protocol = 'https:';
    return parsed;
  } catch {
    return null;
  }
}

function extractPlaceQueryFromGoogleMapsUrl(urlStr: string): string | null {
  try {
    const parsed = new URL(urlStr);
    const qParam = parsed.searchParams.get('q') || parsed.searchParams.get('query');
    if (qParam && !/^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/.test(qParam.trim())) {
      return qParam.trim();
    }
    const placeMatch = parsed.pathname.match(/\/maps\/place\/([^/]+)/i);
    if (placeMatch && placeMatch[1]) {
      return decodeURIComponent(placeMatch[1]).replace(/\+/g, ' ').trim();
    }
    const searchMatch = parsed.pathname.match(/\/maps\/search\/([^/]+)/i);
    if (searchMatch && searchMatch[1]) {
      return decodeURIComponent(searchMatch[1]).replace(/\+/g, ' ').trim();
    }
  } catch {
    // ignore malformed URL
  }
  return null;
}

export async function resolveCoordsFromMapsUrlAsync(url?: string | null): Promise<ServerCoords | null> {
  const clean = String(url || '').trim();
  if (!clean) return null;

  const direct = extractCoordsFromMapsUrlServer(clean);
  if (direct) return direct;

  if (mapsUrlCache.has(clean)) {
    return mapsUrlCache.get(clean) || null;
  }

  const safeInitial = isAllowedGoogleMapsUrl(clean);
  if (!safeInitial) {
    mapsUrlCache.set(clean, null);
    return null;
  }

  let resolved: ServerCoords | null = null;
  let lastAllowedUrl = safeInitial.toString();

  if (process.env.NODE_ENV !== 'test' && typeof fetch === 'function') {
    try {
      let currentUrl: URL | null = safeInitial;
      for (let hop = 0; hop < 6 && currentUrl; hop += 1) {
        const currentStr = currentUrl.toString();
        lastAllowedUrl = currentStr;
        const hopDirect = extractCoordsFromMapsUrlServer(currentStr);
        if (hopDirect) {
          resolved = hopDirect;
          break;
        }
        const resp = await fetch(currentStr, {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent': 'MaidanLive/1.0 (+https://maidanlive.onrender.com)',
            Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
          },
          signal: AbortSignal.timeout(4500),
        });

        const locationHeader = resp.headers.get('location');
        if (locationHeader && resp.status >= 300 && resp.status < 400) {
          let nextAbs: string;
          try {
            nextAbs = new URL(locationHeader, currentStr).toString();
          } catch {
            break;
          }
          const hopCoords = extractCoordsFromMapsUrlServer(nextAbs);
          if (hopCoords) {
            resolved = hopCoords;
            break;
          }
          currentUrl = isAllowedGoogleMapsUrl(nextAbs);
          continue;
        }

        if (resp.ok) {
          const bodySnippet = (await resp.text()).slice(0, 65000);
          const metaMatches = [
            bodySnippet.match(/staticmap\?center=(-?\d+(?:\.\d+)?)(?:,|%2C)(-?\d+(?:\.\d+)?)/i),
            bodySnippet.match(/content="[^"]*center=(-?\d+(?:\.\d+)?)(?:,|%2C)(-?\d+(?:\.\d+)?)/i),
            bodySnippet.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/),
          ];
          for (const mm of metaMatches) {
            if (mm) {
              const lat = Number(mm[1]);
              const lng = Number(mm[2]);
              if (isValidServerCoords(lat, lng)) {
                resolved = { latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)) };
                break;
              }
            }
          }
        }
        break;
      }
    } catch {
      // Ignore network/timeout failure and fall back to place query if present
    }
  }

  if (!resolved) {
    const placeHint = extractPlaceQueryFromGoogleMapsUrl(lastAllowedUrl);
    if (placeHint) {
      resolved = await geocodePlaceServer(placeHint);
    }
  }

  if (mapsUrlCache.size > 500) {
    const firstKey = mapsUrlCache.keys().next().value;
    if (firstKey) mapsUrlCache.delete(firstKey);
  }
  mapsUrlCache.set(clean, resolved);
  return resolved;
}

export function lookupServerCoords(location?: string | null, googleMapsUrl?: string | null): ServerCoords | null {
  const fromUrl = extractCoordsFromMapsUrlServer(googleMapsUrl);
  if (fromUrl) return fromUrl;

  const normalized = normalizeGeoPlaceKey(location);
  if (!normalized) return null;

  const directCity = resolveKnownCityToken(normalized);
  if (directCity && INDIA_CITY_COORDS[directCity]) {
    return INDIA_CITY_COORDS[directCity];
  }

  const segments = normalized
    .split(/[,-]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (let i = segments.length - 1; i >= 0; i--) {
    const segCity = resolveKnownCityToken(segments[i]);
    if (segCity && INDIA_CITY_COORDS[segCity]) {
      return INDIA_CITY_COORDS[segCity];
    }
  }

  const words = normalized.split(/[\s,]+/).filter(Boolean);
  for (let i = words.length - 1; i >= 0; i--) {
    const wordCity = resolveKnownCityToken(words[i]);
    if (wordCity && INDIA_CITY_COORDS[wordCity]) {
      return INDIA_CITY_COORDS[wordCity];
    }
  }

  return null;
}

export async function geocodePlaceServer(placeName: string): Promise<ServerCoords | null> {
  const key = normalizeGeoPlaceKey(placeName);
  if (!key || key.length < 2) return null;

  if (geocodeCache.has(key)) {
    return geocodeCache.get(key) || null;
  }

  const rawTrimmed = rewriteKnownCityTypos(placeName.trim());
  const segments = rawTrimmed
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  // Fast exact single-city lookup (avoid skipping Nominatim for compound addresses like "SGV collage, Chandena, saharanpur")
  if (segments.length <= 1) {
    const exactKnown = resolveKnownCityToken(key);
    if (exactKnown && INDIA_CITY_COORDS[exactKnown]) {
      return INDIA_CITY_COORDS[exactKnown];
    }
  }

  if (process.env.NODE_ENV === 'test' || typeof fetch !== 'function') {
    return lookupServerCoords(rawTrimmed, null);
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
      return {
        latitude: Number(latitude.toFixed(6)),
        longitude: Number(longitude.toFixed(6)),
      };
    };

    // Progressive query candidates: full address -> narrower suffix/village+district -> middle segments
    const candidateQueries: string[] = [rawTrimmed];
    if (segments.length >= 3) {
      candidateQueries.push(segments.slice(1).join(', '));
      candidateQueries.push(`${segments[segments.length - 2]}, ${segments[segments.length - 1]}`);
      candidateQueries.push(segments[segments.length - 2]);
    } else if (segments.length === 2) {
      candidateQueries.push(segments[0]);
      candidateQueries.push(segments[1]);
    }
    const dedupedQueries = Array.from(new Set(candidateQueries.filter((q) => q.length >= 2)));

    let coords: ServerCoords | null = null;
    for (const q of dedupedQueries) {
      coords = (await queryOnce(q, true)) || (await queryOnce(q, false));
      if (coords) break;
    }

    if (!coords) {
      coords = lookupServerCoords(rawTrimmed, null);
    }

    if (geocodeCache.size > 500) {
      const firstKey = geocodeCache.keys().next().value;
      if (firstKey) geocodeCache.delete(firstKey);
    }
    geocodeCache.set(key, coords || null);
    return coords;
  } catch {
    return lookupServerCoords(rawTrimmed, null);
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

  const fromUrl = await resolveCoordsFromMapsUrlAsync(params.googleMapsUrl);
  if (fromUrl) return fromUrl;

  if (params.location && params.location.trim()) {
    const geo = await geocodePlaceServer(params.location.trim());
    if (geo) return geo;
  }

  return { latitude: null, longitude: null };
}

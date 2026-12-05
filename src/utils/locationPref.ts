import { useEffect, useMemo, useState } from 'react';
import {
  calculateDistanceKm,
  editDistanceBounded,
  extractCoordsFromMapsUrl,
  geocodePlaceAsync,
  isValidLatLng,
  lookupCachedExactCoords,
  lookupLocalCoords,
  normalizeGeoKey,
  resolveNearMeTargetsBatchAsync,
  subscribeGeocodeUpdates,
  type LatLng,
} from './geoDistance.ts';

const PREFERRED_CITY_KEY = 'maidanlive_preferred_city';
const NEAR_ME_PREF_KEY = 'maidanlive_near_me_pref_v1';
const CITY_CHANGE_EVENT = 'maidanlive:preferred-city-changed';
const NEAR_ME_CHANGE_EVENT = 'maidanlive:near-me-changed';

export interface NearMePreference {
  city: string;
  lat: number | null;
  lng: number | null;
  radiusKm: number | null;
  useCurrentLocation: boolean;
}

export interface NearMeTarget {
  lat?: number | null;
  lng?: number | null;
  googleMapsUrl?: string | null;
  locationText?: string | null;
}

export interface RankedNearMeItem<T> {
  item: T;
  distanceKm: number | null;
}

function sanitizeRadius(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 10) / 10;
}

function readStoredPref(): NearMePreference {
  if (typeof window === 'undefined') {
    return { city: '', lat: null, lng: null, radiusKm: null, useCurrentLocation: false };
  }
  try {
    const raw = window.localStorage.getItem(NEAR_ME_PREF_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NearMePreference>;
      const lat = typeof parsed.lat === 'number' && Number.isFinite(parsed.lat) ? parsed.lat : null;
      const lng = typeof parsed.lng === 'number' && Number.isFinite(parsed.lng) ? parsed.lng : null;
      return {
        city: String(parsed.city || '').trim(),
        lat: isValidLatLng(lat, lng) ? lat : null,
        lng: isValidLatLng(lat, lng) ? lng : null,
        radiusKm: sanitizeRadius(parsed.radiusKm),
        useCurrentLocation: Boolean(parsed.useCurrentLocation && isValidLatLng(lat, lng)),
      };
    }
    const legacyCity = (window.localStorage.getItem(PREFERRED_CITY_KEY) || '').trim();
    const localCoords = legacyCity ? lookupLocalCoords(legacyCity) : null;
    return {
      city: legacyCity,
      lat: localCoords?.lat ?? null,
      lng: localCoords?.lng ?? null,
      radiusKm: null,
      useCurrentLocation: false,
    };
  } catch {
    return { city: '', lat: null, lng: null, radiusKm: null, useCurrentLocation: false };
  }
}

export function getNearMePreference(): NearMePreference {
  return readStoredPref();
}

export function isNearMeActivePref(pref: NearMePreference): boolean {
  return Boolean(
    pref.city.trim() ||
      isValidLatLng(pref.lat, pref.lng) ||
      (pref.radiusKm !== null && pref.radiusKm > 0)
  );
}

export function setNearMePreference(nextPartial: Partial<NearMePreference>): NearMePreference {
  const current = readStoredPref();
  const mergedCity =
    nextPartial.city !== undefined ? String(nextPartial.city || '').trim() : current.city;
  let lat = nextPartial.lat !== undefined ? nextPartial.lat : current.lat;
  let lng = nextPartial.lng !== undefined ? nextPartial.lng : current.lng;
  const useCurrentLocation =
    nextPartial.useCurrentLocation !== undefined
      ? nextPartial.useCurrentLocation
      : current.useCurrentLocation;
  const radiusKm =
    nextPartial.radiusKm !== undefined ? sanitizeRadius(nextPartial.radiusKm) : current.radiusKm;

  if (!isValidLatLng(lat, lng)) {
    const local = mergedCity ? lookupLocalCoords(mergedCity) : null;
    lat = local?.lat ?? null;
    lng = local?.lng ?? null;
  }

  const next: NearMePreference = {
    city: mergedCity,
    lat: isValidLatLng(lat, lng) ? lat : null,
    lng: isValidLatLng(lat, lng) ? lng : null,
    radiusKm,
    useCurrentLocation: Boolean(useCurrentLocation && isValidLatLng(lat, lng)),
  };

  if (typeof window !== 'undefined') {
    try {
      if (isNearMeActivePref(next)) {
        window.localStorage.setItem(NEAR_ME_PREF_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(NEAR_ME_PREF_KEY);
      }
      if (next.city) {
        window.localStorage.setItem(PREFERRED_CITY_KEY, next.city);
      } else {
        window.localStorage.removeItem(PREFERRED_CITY_KEY);
      }
      window.dispatchEvent(new CustomEvent(NEAR_ME_CHANGE_EVENT, { detail: next }));
      window.dispatchEvent(new CustomEvent(CITY_CHANGE_EVENT, { detail: { city: next.city } }));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function clearNearMePreference(): NearMePreference {
  const empty: NearMePreference = {
    city: '',
    lat: null,
    lng: null,
    radiusKm: null,
    useCurrentLocation: false,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(NEAR_ME_PREF_KEY);
      window.localStorage.removeItem(PREFERRED_CITY_KEY);
      window.dispatchEvent(new CustomEvent(NEAR_ME_CHANGE_EVENT, { detail: empty }));
      window.dispatchEvent(new CustomEvent(CITY_CHANGE_EVENT, { detail: { city: '' } }));
    } catch {
      // ignore
    }
  }
  return empty;
}

export function onNearMePreferenceChange(listener: (pref: NearMePreference) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const custom = ev as CustomEvent<NearMePreference>;
    listener(custom.detail || readStoredPref());
  };
  const storageHandler = (ev: StorageEvent) => {
    if (ev.key === NEAR_ME_PREF_KEY || ev.key === PREFERRED_CITY_KEY) {
      listener(readStoredPref());
    }
  };
  window.addEventListener(NEAR_ME_CHANGE_EVENT, handler);
  window.addEventListener('storage', storageHandler);
  return () => {
    window.removeEventListener(NEAR_ME_CHANGE_EVENT, handler);
    window.removeEventListener('storage', storageHandler);
  };
}

export function useNearMePreference(): NearMePreference {
  const [pref, setPref] = useState<NearMePreference>(() => getNearMePreference());
  useEffect(() => {
    return onNearMePreferenceChange((next) => setPref(next));
  }, []);
  return pref;
}

// Legacy helpers preserved for compatibility
export function getPreferredCity(): string {
  return readStoredPref().city;
}

export function setPreferredCity(city: string): string {
  const clean = String(city || '').trim();
  const local = clean ? lookupLocalCoords(clean) : null;
  const res = setNearMePreference({
    city: clean,
    lat: local?.lat ?? null,
    lng: local?.lng ?? null,
    useCurrentLocation: false,
  });
  return res.city;
}

export function onPreferredCityChange(listener: (city: string) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const custom = ev as CustomEvent<{ city?: string }>;
    listener((custom.detail?.city ?? getPreferredCity()).trim());
  };
  const storageHandler = (ev: StorageEvent) => {
    if (ev.key === PREFERRED_CITY_KEY || ev.key === NEAR_ME_PREF_KEY) {
      listener(getPreferredCity());
    }
  };
  window.addEventListener(CITY_CHANGE_EVENT, handler);
  window.addEventListener('storage', storageHandler);
  return () => {
    window.removeEventListener(CITY_CHANGE_EVENT, handler);
    window.removeEventListener('storage', storageHandler);
  };
}

export function matchesPreferredCity(
  locationOrCity: string | null | undefined,
  preferredCity: string | null | undefined
): boolean {
  const rawQuery = normalizeGeoKey(preferredCity).replace(/,/g, ' ');
  if (!rawQuery) return false;
  const rawHay = normalizeGeoKey(locationOrCity).replace(/,/g, ' ');
  if (!rawHay) return false;
  if (rawHay === rawQuery || rawHay.includes(rawQuery)) return true;

  const queryTokens = rawQuery.split(/\s+/).filter((t) => t.length >= 2);
  const hayTokens = rawHay.split(/\s+/).filter(Boolean);
  if (queryTokens.length === 0 || hayTokens.length === 0) return false;

  return queryTokens.every((qt) =>
    hayTokens.some((ht) => {
      if (ht === qt || ht.includes(qt) || qt.includes(ht)) return true;
      if (qt.length >= 6 && ht.length >= 6) {
        return editDistanceBounded(qt, ht, 1) <= 1;
      }
      return false;
    })
  );
}

export function sortNearMeFirst<T>(
  items: T[],
  getLocation: (item: T) => string | null | undefined,
  preferredCity: string | null | undefined
): T[] {
  const city = String(preferredCity || '').trim();
  if (!city || !Array.isArray(items) || items.length <= 1) return items;
  return [...items].sort((a, b) => {
    const aMatch = matchesPreferredCity(getLocation(a), city) ? 1 : 0;
    const bMatch = matchesPreferredCity(getLocation(b), city) ? 1 : 0;
    return bMatch - aMatch;
  });
}

function resolveTargetCoords(target: NearMeTarget): {
  coords: LatLng | null;
  needsExactResolution: boolean;
} {
  if (isValidLatLng(target.lat, target.lng)) {
    return { coords: { lat: target.lat!, lng: target.lng! }, needsExactResolution: false };
  }
  const fromMap = extractCoordsFromMapsUrl(target.googleMapsUrl);
  if (fromMap) return { coords: fromMap, needsExactResolution: false };

  const cachedMap = target.googleMapsUrl ? lookupCachedExactCoords(target.googleMapsUrl) : null;
  if (cachedMap) return { coords: cachedMap, needsExactResolution: false };

  const cachedLoc = target.locationText ? lookupCachedExactCoords(target.locationText) : null;
  if (cachedLoc) return { coords: cachedLoc, needsExactResolution: false };

  // Fallback synchronously to built-in city dictionary while marking compound addresses or maps links for async pin resolution
  const local = target.locationText ? lookupLocalCoords(target.locationText) : null;
  const hasShortMapLink = Boolean(target.googleMapsUrl?.trim());
  const isCompoundLocation = Boolean(target.locationText && target.locationText.includes(','));
  return {
    coords: local,
    needsExactResolution: hasShortMapLink || isCompoundLocation || !local,
  };
}

export function rankAndFilterNearMe<T>(
  items: T[],
  pref: NearMePreference,
  getTarget: (item: T) => NearMeTarget
): {
  ranked: RankedNearMeItem<T>[];
  originCoords: LatLng | null;
  isNearMeActive: boolean;
  missingLocations: string[];
  unresolvedTargets: Array<{ googleMapsUrl?: string | null; locationText?: string | null }>;
} {
  const originCoords: LatLng | null = isValidLatLng(pref.lat, pref.lng)
    ? { lat: pref.lat!, lng: pref.lng! }
    : pref.city
      ? lookupLocalCoords(pref.city)
      : null;

  const isNearMeActive = Boolean(originCoords || pref.city.trim());
  const missingSet = new Set<string>();
  const unresolvedTargets: Array<{ googleMapsUrl?: string | null; locationText?: string | null }> = [];
  const seenTargetKeys = new Set<string>();

  if (!isNearMeActive) {
    return {
      ranked: items.map((item) => ({ item, distanceKm: null })),
      originCoords: null,
      isNearMeActive: false,
      missingLocations: [],
      unresolvedTargets: [],
    };
  }

  const cityQuery = pref.city.trim();
  const radiusLimit = pref.radiusKm !== null && pref.radiusKm > 0 ? pref.radiusKm : null;

  const evaluated = items.map((item, idx) => {
    const target = getTarget(item);
    const { coords, needsExactResolution } = resolveTargetCoords(target);
    if (needsExactResolution && (target.googleMapsUrl?.trim() || target.locationText?.trim())) {
      const targetKey = `${target.googleMapsUrl || ''}::${target.locationText || ''}`;
      if (!seenTargetKeys.has(targetKey)) {
        seenTargetKeys.add(targetKey);
        unresolvedTargets.push({
          googleMapsUrl: target.googleMapsUrl,
          locationText: target.locationText,
        });
      }
      if (!coords && target.locationText?.trim()) {
        missingSet.add(target.locationText.trim());
      }
    }

    let distanceKm: number | null = null;
    if (originCoords && coords) {
      distanceKm = calculateDistanceKm(originCoords, coords);
    }
    const textMatch = Boolean(
      !pref.useCurrentLocation &&
        cityQuery &&
        matchesPreferredCity(target.locationText, cityQuery)
    );
    return { item, distanceKm, textMatch, idx };
  });

  const filtered =
    radiusLimit !== null
      ? evaluated.filter((entry) => {
          if (entry.textMatch) {
            // Exact text/village/city match is always retained unless measured coordinates are clearly outside radius
            if (entry.distanceKm === null) return true;
            return entry.distanceKm <= radiusLimit;
          }
          if (entry.distanceKm !== null) {
            return entry.distanceKm <= radiusLimit;
          }
          return false;
        })
      : evaluated;

  filtered.sort((a, b) => {
    if (a.textMatch !== b.textMatch && a.distanceKm === null && b.distanceKm === null) {
      return a.textMatch ? -1 : 1;
    }
    if (a.distanceKm !== null && b.distanceKm !== null) {
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      if (a.textMatch !== b.textMatch) return a.textMatch ? -1 : 1;
      return a.idx - b.idx;
    }
    if (a.distanceKm !== null) return -1;
    if (b.distanceKm !== null) return 1;
    if (a.textMatch !== b.textMatch) return a.textMatch ? -1 : 1;
    return a.idx - b.idx;
  });

  return {
    ranked: filtered.map((e) => ({ item: e.item, distanceKm: e.distanceKm })),
    originCoords,
    isNearMeActive,
    missingLocations: Array.from(missingSet),
    unresolvedTargets,
  };
}

export function useNearMeRanked<T>(
  items: T[],
  pref: NearMePreference,
  getTarget: (item: T) => NearMeTarget
) {
  const [geoRev, setGeoRev] = useState(0);

  useEffect(() => {
    return subscribeGeocodeUpdates(() => {
      setGeoRev((r) => r + 1);
    });
  }, []);

  // Resolve origin city asynchronously if user entered a town/village not in built-in dict
  useEffect(() => {
    if (!pref.city || isValidLatLng(pref.lat, pref.lng)) return;
    let active = true;
    void geocodePlaceAsync(pref.city).then((coords) => {
      if (!active || !coords) return;
      const latest = getNearMePreference();
      if (latest.city.toLowerCase() === pref.city.toLowerCase() && !isValidLatLng(latest.lat, latest.lng)) {
        setNearMePreference({ lat: coords.lat, lng: coords.lng });
      }
    });
    return () => {
      active = false;
    };
  }, [pref.city, pref.lat, pref.lng]);

  const result = useMemo(
    () => rankAndFilterNearMe(items, pref, getTarget),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, pref, geoRev]
  );

  // Best-effort background resolution of shortened Google Maps links + compound venue/village addresses
  useEffect(() => {
    if (!result.isNearMeActive) return;
    const hasBatch = result.unresolvedTargets.length > 0;
    const hasMissing = result.missingLocations.length > 0;
    if (!hasBatch && !hasMissing) return;

    let cancelled = false;
    void (async () => {
      if (hasBatch) {
        await resolveNearMeTargetsBatchAsync(result.unresolvedTargets);
      }
      if (cancelled || !hasMissing) return;
      const queue = result.missingLocations.slice(0, 8);
      for (const loc of queue) {
        if (cancelled) break;
        await geocodePlaceAsync(loc);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [result.isNearMeActive, result.missingLocations, result.unresolvedTargets]);

  return result;
}

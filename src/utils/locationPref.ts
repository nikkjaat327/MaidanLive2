const PREFERRED_CITY_KEY = 'maidanlive_preferred_city';
const CITY_CHANGE_EVENT = 'maidanlive:preferred-city-changed';

export function getPreferredCity(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(PREFERRED_CITY_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function setPreferredCity(city: string): string {
  const normalized = String(city || '').trim();
  if (typeof window !== 'undefined') {
    try {
      if (normalized) {
        window.localStorage.setItem(PREFERRED_CITY_KEY, normalized);
      } else {
        window.localStorage.removeItem(PREFERRED_CITY_KEY);
      }
      window.dispatchEvent(new CustomEvent(CITY_CHANGE_EVENT, { detail: { city: normalized } }));
    } catch {
      // Ignore storage failures
    }
  }
  return normalized;
}

export function onPreferredCityChange(listener: (city: string) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const custom = ev as CustomEvent<{ city?: string }>;
    listener((custom.detail?.city ?? getPreferredCity()).trim());
  };
  const storageHandler = (ev: StorageEvent) => {
    if (ev.key === PREFERRED_CITY_KEY) {
      listener((ev.newValue || '').trim());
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
  const city = String(preferredCity || '').trim().toLowerCase();
  if (!city) return false;
  const hay = String(locationOrCity || '').trim().toLowerCase();
  if (!hay) return false;
  return hay === city || hay.includes(city);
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

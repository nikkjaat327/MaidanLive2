import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export interface NearMePreference {
  city: string;
  lat: number | null;
  lng: number | null;
  radiusKm: number | null;
  useCurrentLocation: boolean;
}

const DEFAULT_PREF: NearMePreference = {
  city: '',
  lat: null,
  lng: null,
  radiusKm: null,
  useCurrentLocation: false,
};

const STORAGE_KEY = 'maidanlive_near_me_v1';

async function loadStoredPref(): Promise<NearMePreference | null> {
  try {
    const raw =
      Platform.OS === 'web'
        ? typeof localStorage !== 'undefined'
          ? localStorage.getItem(STORAGE_KEY)
          : null
        : await SecureStore.getItemAsync(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NearMePreference>;
    const lat = typeof parsed.lat === 'number' && Number.isFinite(parsed.lat) ? parsed.lat : null;
    const lng = typeof parsed.lng === 'number' && Number.isFinite(parsed.lng) ? parsed.lng : null;
    const radiusKm =
      typeof parsed.radiusKm === 'number' && Number.isFinite(parsed.radiusKm) && parsed.radiusKm > 0
        ? parsed.radiusKm
        : null;
    return {
      city: typeof parsed.city === 'string' ? parsed.city : '',
      lat,
      lng,
      radiusKm,
      useCurrentLocation: Boolean(parsed.useCurrentLocation && lat !== null && lng !== null),
    };
  } catch {
    return null;
  }
}

async function saveStoredPref(pref: NearMePreference): Promise<void> {
  try {
    const raw = JSON.stringify(pref);
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, raw);
      return;
    }
    await SecureStore.setItemAsync(STORAGE_KEY, raw);
  } catch {
    // Non-fatal
  }
}

interface LocationContextValue {
  pref: NearMePreference;
  isActive: boolean;
  pickerOpen: boolean;
  openPicker: () => void;
  closePicker: () => void;
  setPreference: (partial: Partial<NearMePreference>) => void;
  clearPreference: () => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

export function LocationProvider({ children }: { children: ReactNode }) {
  const [pref, setPref] = useState<NearMePreference>(DEFAULT_PREF);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    void loadStoredPref().then((loaded) => {
      if (loaded) setPref(loaded);
    });
  }, []);

  const setPreference = useCallback((partial: Partial<NearMePreference>) => {
    setPref((current) => {
      const nextLat = partial.lat !== undefined ? partial.lat : current.lat;
      const nextLng = partial.lng !== undefined ? partial.lng : current.lng;
      const nextUseGps =
        partial.useCurrentLocation !== undefined
          ? partial.useCurrentLocation
          : current.useCurrentLocation;
      const updated: NearMePreference = {
        city: partial.city !== undefined ? partial.city : current.city,
        lat: nextLat,
        lng: nextLng,
        radiusKm: partial.radiusKm !== undefined ? partial.radiusKm : current.radiusKm,
        useCurrentLocation: Boolean(nextUseGps && nextLat !== null && nextLng !== null),
      };
      void saveStoredPref(updated);
      return updated;
    });
  }, []);

  const clearPreference = useCallback(() => {
    setPref(DEFAULT_PREF);
    void saveStoredPref(DEFAULT_PREF);
  }, []);

  const isActive = Boolean(
    pref.city.trim() || (pref.useCurrentLocation && pref.lat !== null && pref.lng !== null)
  );

  const openPicker = useCallback(() => setPickerOpen(true), []);
  const closePicker = useCallback(() => setPickerOpen(false), []);

  const value = useMemo<LocationContextValue>(
    () => ({
      pref,
      isActive,
      pickerOpen,
      openPicker,
      closePicker,
      setPreference,
      clearPreference,
    }),
    [pref, isActive, pickerOpen, openPicker, closePicker, setPreference, clearPreference]
  );

  return (
    <LocationContext.Provider value={value}>{children}</LocationContext.Provider>
  );
}

export function useNearMe(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useNearMe must be used inside LocationProvider');
  }
  return ctx;
}

import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Loader2, MapPin, Search, X } from 'lucide-react';
import {
  fetchPlaceAutocomplete,
  requestCurrentBrowserLocation,
  reverseGeocodeLabel,
  type PlaceSuggestion,
} from '../../utils/geoDistance.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

export interface MapPinResult {
  latitude: number;
  longitude: number;
  addressLabel?: string;
  city?: string;
  state?: string;
  googleMapsUrl?: string;
}

interface NominatimSuggestion {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state_district?: string;
    state?: string;
  };
}

interface MapPinPickerProps {
  latitude?: number | null;
  longitude?: number | null;
  locationLabel?: string;
  onChange: (pin: MapPinResult) => void;
  onClear?: () => void;
  heightClassName?: string;
  title?: string;
}

const DEFAULT_INDIA_CENTER: [number, number] = [20.5937, 78.9629];

function createCustomPinIcon() {
  return L.divIcon({
    className: 'maidan-osm-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 0;background:#EA580C;border:3px solid #ffffff;box-shadow:0 6px 14px rgba(15,23,42,0.38);transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;"><span style="width:8px;height:8px;border-radius:9999px;background:#ffffff;transform:rotate(45deg);"></span></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
  });
}

export function MapPinPicker({
  latitude,
  longitude,
  locationLabel = '',
  onChange,
  onClear,
  heightClassName = 'h-56',
  title,
}: MapPinPickerProps) {
  const { language } = useLanguage();
  const isHi = language === 'hi';

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [query, setQuery] = useState(locationLabel || '');
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const skipNextAutocompleteRef = useRef(false);

  const hasValidCoords =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  const customIcon = useMemo(() => createCustomPinIcon(), []);

  useEffect(() => {
    if (skipNextAutocompleteRef.current) {
      skipNextAutocompleteRef.current = false;
      return;
    }
    const q = query.trim();
    if (q.length < 2 || (locationLabel && q.toLowerCase() === locationLabel.trim().toLowerCase())) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const bias = hasValidCoords ? { lat: latitude as number, lng: longitude as number } : null;
      void fetchPlaceAutocomplete(q, bias)
        .then((list) => {
          if (!cancelled) setSuggestions(list);
        })
        .catch(() => {});
    }, 280);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, locationLabel, hasValidCoords, latitude, longitude]);

  async function reverseLookupLabel(lat: number, lng: number) {
    try {
      const exactLabel = await reverseGeocodeLabel({ lat, lng });
      const parts = exactLabel
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const city = parts.length >= 2 ? parts[parts.length - 2] : parts[0] || '';
      const state = parts.length >= 3 ? parts[parts.length - 1] : '';
      return { addressLabel: exactLabel, city, state };
    } catch {
      return null;
    }
  }

  async function commitPin(lat: number, lng: number, labelInfo?: { addressLabel?: string; city?: string; state?: string }) {
    const roundedLat = Math.round(lat * 1_000_000) / 1_000_000;
    const roundedLng = Math.round(lng * 1_000_000) / 1_000_000;
    const mapsUrl = `https://www.openstreetmap.org/?mlat=${roundedLat}&mlon=${roundedLng}#map=16/${roundedLat}/${roundedLng}`;
    let info = labelInfo;
    if (!info) {
      info = (await reverseLookupLabel(roundedLat, roundedLng)) || undefined;
    }
    if (info?.addressLabel) {
      setQuery(info.addressLabel);
    }
    onChangeRef.current({
      latitude: roundedLat,
      longitude: roundedLng,
      addressLabel: info?.addressLabel,
      city: info?.city,
      state: info?.state,
      googleMapsUrl: mapsUrl,
    });
  }

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const initialCenter: [number, number] = hasValidCoords
      ? [latitude as number, longitude as number]
      : DEFAULT_INDIA_CENTER;
    const initialZoom = hasValidCoords ? 15 : 5;

    const map = L.map(container, {
      center: initialCenter,
      zoom: initialZoom,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    if (hasValidCoords) {
      const marker = L.marker([latitude as number, longitude as number], {
        draggable: true,
        icon: customIcon,
      }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        void commitPin(pos.lat, pos.lng);
      });
      markerRef.current = marker;
    }

    map.on('click', (ev: L.LeafletMouseEvent) => {
      const { lat, lng } = ev.latlng;
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        const marker = L.marker([lat, lng], {
          draggable: true,
          icon: customIcon,
        }).addTo(map);
        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          void commitPin(pos.lat, pos.lng);
        });
        markerRef.current = marker;
      }
      void commitPin(lat, lng);
    });

    mapRef.current = map;

    const raf = window.requestAnimationFrame(() => {
      map.invalidateSize();
    });
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 220);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (hasValidCoords) {
      const lat = latitude as number;
      const lng = longitude as number;
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        const marker = L.marker([lat, lng], {
          draggable: true,
          icon: customIcon,
        }).addTo(map);
        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          void commitPin(pos.lat, pos.lng);
        });
        markerRef.current = marker;
      }
      map.setView([lat, lng], Math.max(map.getZoom(), 14), { animate: true });
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
  }, [hasValidCoords, latitude, longitude, customIcon]);

  async function handleSearchPlace() {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    setErrorMsg(null);
    setSearching(true);
    try {
      const bias = hasValidCoords ? { lat: latitude as number, lng: longitude as number } : null;
      const list = await fetchPlaceAutocomplete(trimmed, bias);
      setSuggestions(list);
      if (list.length === 0) {
        setErrorMsg(
          isHi
            ? 'कोई स्थान नहीं मिला। मानचित्र पर सीधे टैप करके पिन लगाएं।'
            : 'No matching place found. Tap directly on the map to drop your ground pin.'
        );
      }
    } catch {
      setErrorMsg(isHi ? 'स्थान खोज विफल रही।' : 'Unable to search place right now.');
    } finally {
      setSearching(false);
    }
  }

  function handleSelectSuggestion(item: PlaceSuggestion) {
    const lat = item.latitude;
    const lng = item.longitude;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    skipNextAutocompleteRef.current = true;
    setSuggestions([]);
    const exactLabel = item.shortLabel || item.label;
    setQuery(exactLabel);
    void commitPin(lat, lng, {
      addressLabel: exactLabel,
      city: item.city,
      state: item.state,
    });
  }

  async function handleUseGps() {
    setErrorMsg(null);
    setLocating(true);
    try {
      const { coords, cityLabel } = await requestCurrentBrowserLocation();
      skipNextAutocompleteRef.current = true;
      setSuggestions([]);
      void commitPin(coords.lat, coords.lng, { addressLabel: cityLabel });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isHi
            ? 'GPS स्थान उपलब्ध नहीं है।'
            : 'Unable to fetch current GPS location.'
      );
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
          <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
          <span>{title || (isHi ? 'मैदान पिन चुनें (OpenStreetMap)' : 'Ground Location Pin (OpenStreetMap)')}</span>
        </div>
        <button
          type="button"
          disabled={locating}
          onClick={() => void handleUseGps()}
          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
        >
          {locating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Crosshair className="w-3 h-3" />}
          <span>{isHi ? 'मेरा GPS उपयोग करें' : 'Use Current GPS'}</span>
        </button>
      </div>

      <div className="relative flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleSearchPlace();
              }
            }}
            placeholder={isHi ? 'गाँव, शहर या मैदान खोजें...' : 'Search village, town, or ground...'}
            className="w-full min-h-[36px] pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/40"
          />
        </div>
        <button
          type="button"
          disabled={searching || query.trim().length < 2}
          onClick={() => void handleSearchPlace()}
          className="min-h-[36px] px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>{isHi ? 'खोजें' : 'Find'}</span>}
        </button>
      </div>

      {suggestions.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-100 shadow-sm max-h-40 overflow-y-auto">
          {suggestions.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectSuggestion(item)}
              className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-orange-50 hover:text-slate-900 transition flex items-start gap-2 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 truncate">{item.shortLabel}</p>
                {item.subtitle && (
                  <p className="text-[10px] text-slate-500 truncate">{item.subtitle}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      <div
        ref={mapContainerRef}
        className={`w-full ${heightClassName} rounded-xl overflow-hidden border border-slate-200 bg-slate-200 z-0`}
      />

      {errorMsg && (
        <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
          {errorMsg}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        {hasValidCoords ? (
          <span className="font-mono tabular-nums text-emerald-700 font-semibold">
            {isHi ? 'पिन सेव:' : 'Pin set:'} {(latitude as number).toFixed(5)}, {(longitude as number).toFixed(5)}
          </span>
        ) : (
          <span>
            {isHi
              ? 'नक्शे पर टैप करें या पिन खींचकर सटीक स्थान चुनें।'
              : 'Tap on the map or drag the pin to mark your exact ground location.'}
          </span>
        )}
        {hasValidCoords && onClear && (
          <button
            type="button"
            onClick={() => {
              setSuggestions([]);
              onClear();
            }}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-red-600 font-semibold cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>{isHi ? 'पिन हटाएं' : 'Clear pin'}</span>
          </button>
        )}
      </div>
    </div>
  );
}

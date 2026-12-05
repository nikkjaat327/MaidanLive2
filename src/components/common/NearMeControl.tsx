import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Loader2, MapPin, Navigation, X } from 'lucide-react';
import { geocodePlaceAsync, requestCurrentBrowserLocation } from '../../utils/geoDistance.ts';
import {
  clearNearMePreference,
  isNearMeActivePref,
  setNearMePreference,
  useNearMePreference,
} from '../../utils/locationPref.ts';

interface NearMeControlProps {
  defaultCityHint?: string;
  compact?: boolean;
  className?: string;
  onChange?: () => void;
}

const RADIUS_PRESETS: Array<{ label: string; value: number | null }> = [
  { label: 'Any km', value: null },
  { label: '10 km', value: 10 },
  { label: '25 km', value: 25 },
  { label: '50 km', value: 50 },
  { label: '100 km', value: 100 },
];

export function NearMeControl({
  defaultCityHint = '',
  compact = false,
  className = '',
  onChange,
}: NearMeControlProps) {
  const pref = useNearMePreference();
  const [open, setOpen] = useState(false);
  const [cityInput, setCityInput] = useState(pref.city || defaultCityHint);
  const [radiusInput, setRadiusInput] = useState(pref.radiusKm ? String(pref.radiusKm) : '');
  const [locating, setLocating] = useState(false);
  const [geocodingCity, setGeocodingCity] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCityInput(pref.city || '');
    setRadiusInput(pref.radiusKm ? String(pref.radiusKm) : '');
  }, [pref.city, pref.radiusKm]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const isActive = isNearMeActivePref(pref);
  const buttonLabel = (() => {
    if (!isActive) return 'Near Me';
    const placePart = pref.useCurrentLocation
      ? pref.city
        ? `Current (${pref.city.split(',')[0]})`
        : 'Current Location'
      : pref.city || 'Custom Area';
    return pref.radiusKm ? `Near Me: ${placePart} · ${pref.radiusKm} km` : `Near Me: ${placePart}`;
  })();

  function parseRadiusValue(raw: string): number | null {
    const clean = raw.trim();
    if (!clean) return null;
    const num = Number(clean);
    if (!Number.isFinite(num) || num <= 0) return null;
    return Math.round(num * 10) / 10;
  }

  async function handleUseCurrentLocation() {
    setFeedbackError(null);
    setLocating(true);
    try {
      const { coords, cityLabel } = await requestCurrentBrowserLocation();
      const parsedRadius = parseRadiusValue(radiusInput);
      setNearMePreference({
        city: cityLabel,
        lat: coords.lat,
        lng: coords.lng,
        radiusKm: parsedRadius,
        useCurrentLocation: true,
      });
      setCityInput(cityLabel);
      onChange?.();
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'Unable to detect your location.');
    } finally {
      setLocating(false);
    }
  }

  async function handleApplyLocationAndRadius(e?: React.FormEvent) {
    e?.preventDefault();
    setFeedbackError(null);

    const trimmedCity = cityInput.trim();
    const parsedRadius = parseRadiusValue(radiusInput);
    if (radiusInput.trim() && parsedRadius === null) {
      setFeedbackError('Enter a valid radius greater than 0 km.');
      return;
    }

    // If user didn't change the GPS location label and only updated radius, keep GPS coords!
    const keepingGps =
      pref.useCurrentLocation &&
      pref.lat != null &&
      pref.lng != null &&
      trimmedCity.toLowerCase() === pref.city.toLowerCase();

    if (keepingGps) {
      setNearMePreference({ radiusKm: parsedRadius });
      onChange?.();
      setOpen(false);
      return;
    }

    if (!trimmedCity && !pref.useCurrentLocation) {
      if (parsedRadius !== null) {
        setFeedbackError('Enter a location name or tap Use Current Location first.');
        return;
      }
      clearNearMePreference();
      onChange?.();
      setOpen(false);
      return;
    }

    setGeocodingCity(true);
    try {
      const coords = await geocodePlaceAsync(trimmedCity);
      setNearMePreference({
        city: trimmedCity,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        radiusKm: parsedRadius,
        useCurrentLocation: false,
      });
      onChange?.();
      setOpen(false);
    } finally {
      setGeocodingCity(false);
    }
  }

  function handlePresetRadius(presetVal: number | null) {
    setRadiusInput(presetVal ? String(presetVal) : '');
    setFeedbackError(null);
    if (isActive || cityInput.trim()) {
      const trimmedCity = cityInput.trim();
      const keepingGps =
        pref.useCurrentLocation &&
        pref.lat != null &&
        pref.lng != null &&
        trimmedCity.toLowerCase() === pref.city.toLowerCase();
      if (keepingGps || trimmedCity) {
        setNearMePreference({
          city: keepingGps ? pref.city : trimmedCity,
          radiusKm: presetVal,
          ...(keepingGps ? {} : { useCurrentLocation: false }),
        });
        onChange?.();
      }
    }
  }

  function handleClear() {
    setFeedbackError(null);
    setCityInput('');
    setRadiusInput('');
    clearNearMePreference();
    onChange?.();
    setOpen(false);
  }

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`${
          compact ? 'min-h-[36px] px-3 py-1.5 text-xs' : 'min-h-[42px] px-3.5 py-2 text-xs sm:text-sm'
        } inline-flex items-center gap-1.5 rounded-lg border font-semibold transition-colors whitespace-nowrap ${
          isActive
            ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
        }`}
      >
        {pref.useCurrentLocation ? (
          <Navigation className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <MapPin className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-[#EA580C]'}`} />
        )}
        <span className="max-w-[210px] truncate">{buttonLabel}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Near Me location and km radius filter"
          className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-[310px] sm:w-[340px] max-w-[92vw] z-40 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 space-y-3.5 text-left"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-900">Find Sports Near You</p>
              <p className="text-[11px] text-slate-500">
                Sort nearest to farthest by GPS or location &amp; km area
              </p>
            </div>
            <button
              type="button"
              aria-label="Close Near Me options"
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={locating}
            onClick={() => void handleUseCurrentLocation()}
            className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold transition-colors disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Crosshair className="w-3.5 h-3.5" />
            )}
            <span>{locating ? 'Detecting GPS location...' : 'Use Current Location (GPS)'}</span>
          </button>

          <form onSubmit={(e) => void handleApplyLocationAndRadius(e)} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Location / City / Area Name
              </label>
              <input
                type="text"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder="e.g. Meerut, Pune, Muzaffarnagar..."
                className="w-full min-h-[38px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]/40"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Radius Area (km) — Enter Any Distance
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={radiusInput}
                  onChange={(e) => setRadiusInput(e.target.value)}
                  placeholder="Any km (e.g. 15, 45, 120)"
                  className="flex-1 min-h-[38px] px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]/40"
                />
                <span className="text-xs font-semibold text-slate-500">km</span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {RADIUS_PRESETS.map((preset) => {
                  const selected =
                    preset.value === null
                      ? !radiusInput.trim()
                      : Number(radiusInput) === preset.value;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handlePresetRadius(preset.value)}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                        selected
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {feedbackError && (
              <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                {feedbackError}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              {isActive ? (
                <button
                  type="button"
                  onClick={handleClear}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Clear
                </button>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={geocodingCity}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold disabled:opacity-60"
              >
                {geocodingCity && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Apply Near Me</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

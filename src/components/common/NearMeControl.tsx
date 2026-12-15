import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Crosshair, Loader2, MapPin, Navigation, X } from 'lucide-react';
import {
  cacheResolvedPlaceCoords,
  fetchPlaceAutocomplete,
  geocodePlaceAsync,
  requestCurrentBrowserLocation,
  type LatLng,
  type PlaceSuggestion,
} from '../../utils/geoDistance.ts';
import {
  clearNearMePreference,
  isNearMeActivePref,
  setNearMePreference,
  useNearMePreference,
} from '../../utils/locationPref.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { LocationAccessError } from '../../services/native/locationService.ts';
import {
  isNativeAndroid,
  openAppSettings,
  openLocationSettings,
} from '../../services/native/permissionService.ts';

interface NearMeControlProps {
  defaultCityHint?: string;
  compact?: boolean;
  iconOnly?: boolean;
  buttonClassName?: string;
  iconClassName?: string;
  className?: string;
  onChange?: () => void;
}

const RADIUS_PRESETS: Array<{ label: string; labelHi: string; value: number | null }> = [
  { label: 'Any km', labelHi: 'सभी किमी', value: null },
  { label: '10 km', labelHi: '10 किमी', value: 10 },
  { label: '25 km', labelHi: '25 किमी', value: 25 },
  { label: '50 km', labelHi: '50 किमी', value: 50 },
  { label: '100 km', labelHi: '100 किमी', value: 100 },
];

export function NearMeControl({
  defaultCityHint = '',
  compact = false,
  iconOnly = false,
  buttonClassName = '',
  iconClassName = '',
  className = '',
  onChange,
}: NearMeControlProps) {
  const { language } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const isHi = language === 'hi';
  const pref = useNearMePreference();
  const [open, setOpen] = useState(false);
  const [cityInput, setCityInput] = useState(pref.city || defaultCityHint);
  const [radiusInput, setRadiusInput] = useState(pref.radiusKm ? String(pref.radiusKm) : '');
  const [locating, setLocating] = useState(false);
  const [geocodingCity, setGeocodingCity] = useState(false);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackAction, setFeedbackAction] = useState<'app_settings' | 'location_settings' | null>(null);
  const selectedSuggestionCoordsRef = useRef<{ label: string; coords: LatLng } | null>(null);

  useEffect(() => {
    setCityInput(pref.city || '');
    setRadiusInput(pref.radiusKm ? String(pref.radiusKm) : '');
  }, [pref.city, pref.radiusKm]);

  useEffect(() => {
    if (!open) {
      setSuggestions([]);
      return;
    }
    const q = cityInput.trim();
    if (
      q.length < 2 ||
      (pref.city && q.toLowerCase() === pref.city.toLowerCase()) ||
      (selectedSuggestionCoordsRef.current &&
        selectedSuggestionCoordsRef.current.label.toLowerCase() === q.toLowerCase())
    ) {
      setSuggestions([]);
      setLoadingSuggestions(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoadingSuggestions(true);
      const bias =
        pref.lat != null && pref.lng != null ? { lat: pref.lat, lng: pref.lng } : null;
      void fetchPlaceAutocomplete(q, bias)
        .then((list) => {
          if (!cancelled) setSuggestions(list);
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        })
        .finally(() => {
          if (!cancelled) setLoadingSuggestions(false);
        });
    }, 260);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, cityInput, pref.city, pref.lat, pref.lng]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const isActive = isNearMeActivePref(pref);
  const exactPlaceLabel = pref.city
    ? pref.city
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 2)
        .join(', ')
    : '';
  const buttonLabel = (() => {
    const baseLabel = isHi ? 'मेरे पास' : 'Near Me';
    if (!isActive) return baseLabel;
    const placePart = pref.useCurrentLocation
      ? exactPlaceLabel || (isHi ? 'वर्तमान स्थान' : 'Current Location')
      : exactPlaceLabel || pref.city || (isHi ? 'कस्टम क्षेत्र' : 'Custom Area');
    return pref.radiusKm
      ? `${baseLabel}: ${placePart} · ${pref.radiusKm} km`
      : `${baseLabel}: ${placePart}`;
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
    setFeedbackAction(null);
    setSuggestions([]);
    setLocating(true);
    try {
      const { coords, cityLabel } = await requestCurrentBrowserLocation();
      const parsedRadius = parseRadiusValue(radiusInput);
      selectedSuggestionCoordsRef.current = { label: cityLabel, coords };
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
      if (err instanceof LocationAccessError && isNativeAndroid()) {
        if (err.code === 'PERMISSION_DENIED') {
          setFeedbackAction('app_settings');
        } else if (err.code === 'GPS_DISABLED') {
          setFeedbackAction('location_settings');
        }
      }
      setFeedbackError(
        err instanceof Error
          ? err.message
          : isHi
            ? 'आपका स्थान पता नहीं चल सका।'
            : 'Unable to detect your location.'
      );
    } finally {
      setLocating(false);
    }
  }

  function handleSelectAutocomplete(item: PlaceSuggestion) {
    const label = item.shortLabel || item.label;
    const coords: LatLng = { lat: item.latitude, lng: item.longitude };
    selectedSuggestionCoordsRef.current = { label, coords };
    cacheResolvedPlaceCoords(label, coords, item.label);
    setCityInput(label);
    setSuggestions([]);
    setFeedbackError(null);
    const parsedRadius = parseRadiusValue(radiusInput);
    setNearMePreference({
      city: label,
      lat: coords.lat,
      lng: coords.lng,
      radiusKm: parsedRadius,
      useCurrentLocation: false,
    });
    onChange?.();
  }

  async function handleApplyLocationAndRadius(e?: React.FormEvent) {
    e?.preventDefault();
    setFeedbackError(null);

    const trimmedCity = cityInput.trim();
    const parsedRadius = parseRadiusValue(radiusInput);
    if (radiusInput.trim() && parsedRadius === null) {
      setFeedbackError(
        isHi ? '0 किमी से अधिक की मान्य दूरी दर्ज करें।' : 'Enter a valid radius greater than 0 km.'
      );
      return;
    }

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
        setFeedbackError(
          isHi
            ? 'पहले स्थान का नाम दर्ज करें या वर्तमान GPS चुनें।'
            : 'Enter a location name or tap Use Current Location first.'
        );
        return;
      }
      clearNearMePreference();
      onChange?.();
      setOpen(false);
      return;
    }

    setGeocodingCity(true);
    try {
      const picked =
        selectedSuggestionCoordsRef.current &&
        selectedSuggestionCoordsRef.current.label.toLowerCase() === trimmedCity.toLowerCase()
          ? selectedSuggestionCoordsRef.current.coords
          : await geocodePlaceAsync(trimmedCity);
      setNearMePreference({
        city: trimmedCity,
        lat: picked?.lat ?? null,
        lng: picked?.lng ?? null,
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
        const picked =
          selectedSuggestionCoordsRef.current &&
          selectedSuggestionCoordsRef.current.label.toLowerCase() === trimmedCity.toLowerCase()
            ? selectedSuggestionCoordsRef.current.coords
            : null;
        setNearMePreference({
          city: keepingGps ? pref.city : trimmedCity,
          radiusKm: presetVal,
          ...(picked && !keepingGps ? { lat: picked.lat, lng: picked.lng } : {}),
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
    setSuggestions([]);
    selectedSuggestionCoordsRef.current = null;
    clearNearMePreference();
    onChange?.();
    setOpen(false);
  }

  const portalOverlay =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[95] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={isHi ? 'मेरे पास स्थान और किमी सीमा फ़िल्टर' : 'Near Me location and km radius filter'}
              onClick={(e) => e.stopPropagation()}
              className={`w-full sm:max-w-[390px] border rounded-t-2xl sm:rounded-2xl shadow-2xl p-4 sm:p-5 space-y-3.5 text-left max-h-[88dvh] overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom,0px))] ${
                isDarkArena
                  ? 'bg-[#121927] border-white/10 text-slate-100'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className={`text-sm font-bold ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                    {isHi ? 'अपने आस-पास के खेल खोजें' : 'Find Sports Near You'}
                  </p>
                  <p className={`text-xs mt-0.5 ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                    {isHi
                      ? 'सटीक GPS स्थान या क्षेत्र और किमी दूरी के आधार पर खोजें'
                      : 'Filter by exact GPS location or area & km radius'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={isHi ? 'बंद करें' : 'Close Near Me options'}
                  onClick={() => setOpen(false)}
                  className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg ${
                    isDarkArena
                      ? 'text-slate-400 hover:text-white hover:bg-white/10'
                      : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={locating}
                onClick={() => void handleUseCurrentLocation()}
                className={`w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-colors disabled:opacity-60 ${
                  isDarkArena
                    ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300'
                    : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800'
                }`}
              >
                {locating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Crosshair className="w-3.5 h-3.5" />
                )}
                <span>
                  {locating
                    ? isHi
                      ? 'सटीक GPS स्थान खोजा जा रहा है...'
                      : 'Detecting exact GPS location...'
                    : isHi
                      ? 'वर्तमान स्थान उपयोग करें (सटीक GPS)'
                      : 'Use Current Location (Exact GPS)'}
                </span>
              </button>

              {pref.useCurrentLocation && pref.city && (
                <div
                  className={`px-2.5 py-2 rounded-lg border text-[11px] flex items-start gap-1.5 ${
                    isDarkArena
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
                      : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                  }`}
                >
                  <Navigation
                    className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                      isDarkArena ? 'text-emerald-400' : 'text-emerald-700'
                    }`}
                  />
                  <span className="font-medium leading-snug">{pref.city}</span>
                </div>
              )}

              <form onSubmit={(e) => void handleApplyLocationAndRadius(e)} className="space-y-3">
                <div className="relative">
                  <label
                    className={`block text-xs font-semibold mb-1 ${
                      isDarkArena ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    {isHi ? 'स्थान / क्षेत्र / शहर खोजें' : 'Search Location / Area / City'}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={cityInput}
                      onChange={(e) => {
                        selectedSuggestionCoordsRef.current = null;
                        setCityInput(e.target.value);
                      }}
                      placeholder={
                        isHi
                          ? 'जैसे सेक्टर 62 नोएडा, मेरठ, पुणे...'
                          : 'e.g. Sector 62 Noida, Meerut, Pune...'
                      }
                      className={`w-full min-h-[40px] px-3 pr-8 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40 ${
                        isDarkArena
                          ? 'bg-[#080C16] border-white/15 text-slate-100 placeholder:text-slate-500'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                    {loadingSuggestions && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    )}
                  </div>

                  {suggestions.length > 0 && (
                    <div
                      className={`mt-1.5 rounded-xl border divide-y shadow-lg max-h-44 overflow-y-auto ${
                        isDarkArena
                          ? 'border-white/10 bg-[#0B101B] divide-white/10'
                          : 'border-slate-200 bg-white divide-slate-100'
                      }`}
                    >
                      {suggestions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectAutocomplete(item)}
                          className={`w-full px-3 py-2 text-left transition flex items-start gap-2 cursor-pointer ${
                            isDarkArena ? 'hover:bg-white/[0.06]' : 'hover:bg-orange-50'
                          }`}
                        >
                          <MapPin className="w-3.5 h-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p
                              className={`text-xs font-semibold truncate ${
                                isDarkArena ? 'text-slate-100' : 'text-slate-900'
                              }`}
                            >
                              {item.shortLabel}
                            </p>
                            {item.subtitle && (
                              <p
                                className={`text-[10px] truncate ${
                                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                                }`}
                              >
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label
                    className={`block text-xs font-semibold mb-1 ${
                      isDarkArena ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    {isHi
                      ? 'दूरी सीमा (किमी) — कोई भी दूरी दर्ज करें'
                      : 'Radius Area (km) — Enter Any Distance'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      step="any"
                      value={radiusInput}
                      onChange={(e) => setRadiusInput(e.target.value)}
                      placeholder={
                        isHi ? 'कोई भी किमी (जैसे 15, 45, 120)' : 'Any km (e.g. 15, 45, 120)'
                      }
                      className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs font-mono border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40 ${
                        isDarkArena
                          ? 'bg-[#080C16] border-white/15 text-slate-100 placeholder:text-slate-500'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                    <span className={`text-xs font-semibold ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                      km
                    </span>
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
                          className={`min-h-[34px] px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                            selected
                              ? isDarkArena
                                ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                                : 'bg-slate-900 text-white border-slate-900'
                              : isDarkArena
                                ? 'bg-white/[0.05] text-slate-300 border-white/10 hover:bg-white/10'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {isHi ? preset.labelHi : preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {feedbackError && (
                  <div
                    className={`text-[11px] border rounded-lg px-2.5 py-2 space-y-1.5 ${
                      isDarkArena
                        ? 'text-red-300 bg-red-500/15 border-red-500/30'
                        : 'text-red-700 bg-red-50 border-red-200'
                    }`}
                  >
                    <p>{feedbackError}</p>
                    {feedbackAction === 'app_settings' && (
                      <button
                        type="button"
                        onClick={() => void openAppSettings()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600 text-white font-semibold hover:bg-red-700"
                      >
                        {isHi ? 'ऐप सेटिंग्स खोलें' : 'Open App Settings'}
                      </button>
                    )}
                    {feedbackAction === 'location_settings' && (
                      <button
                        type="button"
                        onClick={() => void openLocationSettings()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600 text-white font-semibold hover:bg-red-700"
                      >
                        {isHi ? 'GPS सेटिंग्स खोलें' : 'Turn On GPS Location'}
                      </button>
                    )}
                  </div>
                )}

                <div
                  className={`flex items-center justify-between gap-2 pt-2 border-t ${
                    isDarkArena ? 'border-white/10' : 'border-slate-100'
                  }`}
                >
                  {isActive ? (
                    <button
                      type="button"
                      onClick={handleClear}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                        isDarkArena
                          ? 'bg-white/10 hover:bg-white/15 text-slate-200'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {isHi ? 'हटाएं' : 'Clear'}
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    disabled={geocodingCity}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold disabled:opacity-60"
                  >
                    {geocodingCity && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{isHi ? 'मेरे पास लागू करें' : 'Apply Near Me'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className={`relative inline-block ${className}`}>
      {iconOnly ? (
        <button
          type="button"
          aria-expanded={open}
          aria-label={buttonLabel}
          title={buttonLabel}
          onClick={() => setOpen((v) => !v)}
          className={`relative inline-flex items-center justify-center rounded-lg border transition-colors ${
            buttonClassName ||
            (isDarkArena
              ? 'min-h-[32px] min-w-[32px] border-transparent sm:border-white/10 bg-transparent sm:bg-white/[0.06] text-slate-100 hover:bg-white/10'
              : 'min-h-[32px] min-w-[32px] border-slate-200 bg-white text-slate-700 hover:bg-slate-50')
          }`}
        >
          {pref.useCurrentLocation && isActive ? (
            <Navigation className={`${iconClassName || 'w-4 h-4'} text-emerald-500`} />
          ) : (
            <MapPin
              className={`${iconClassName || 'w-4 h-4'} ${
                isActive ? 'text-emerald-500' : ''
              }`}
            />
          )}
          {isActive && (
            <span
              aria-hidden="true"
              className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ${
                isDarkArena ? 'ring-[#0B101B]' : 'ring-white'
              }`}
            />
          )}
        </button>
      ) : (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`${
            compact ? 'min-h-[38px] px-3 py-1.5 text-xs' : 'min-h-[42px] px-3.5 py-2 text-xs sm:text-sm'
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
      )}

      {portalOverlay}
    </div>
  );
}


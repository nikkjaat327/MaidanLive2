import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Crosshair, Loader2, MapPin, Navigation, X } from 'lucide-react';
import { geocodePlaceAsync, requestCurrentBrowserLocation } from '../../utils/geoDistance.ts';
import {
  clearNearMePreference,
  isNearMeActivePref,
  setNearMePreference,
  useNearMePreference,
} from '../../utils/locationPref.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { LocationAccessError } from '../../services/native/locationService.ts';
import {
  isNativeAndroid,
  openAppSettings,
  openLocationSettings,
} from '../../services/native/permissionService.ts';

interface NearMeControlProps {
  defaultCityHint?: string;
  compact?: boolean;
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
  className = '',
  onChange,
}: NearMeControlProps) {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const pref = useNearMePreference();
  const [open, setOpen] = useState(false);
  const [cityInput, setCityInput] = useState(pref.city || defaultCityHint);
  const [radiusInput, setRadiusInput] = useState(pref.radiusKm ? String(pref.radiusKm) : '');
  const [locating, setLocating] = useState(false);
  const [geocodingCity, setGeocodingCity] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackAction, setFeedbackAction] = useState<'app_settings' | 'location_settings' | null>(null);

  useEffect(() => {
    setCityInput(pref.city || '');
    setRadiusInput(pref.radiusKm ? String(pref.radiusKm) : '');
  }, [pref.city, pref.radiusKm]);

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
  const buttonLabel = (() => {
    const baseLabel = isHi ? 'मेरे पास' : 'Near Me';
    if (!isActive) return baseLabel;
    const placePart = pref.useCurrentLocation
      ? pref.city
        ? `${isHi ? 'वर्तमान' : 'Current'} (${pref.city.split(',')[0]})`
        : isHi
          ? 'वर्तमान स्थान'
          : 'Current Location'
      : pref.city || (isHi ? 'कस्टम क्षेत्र' : 'Custom Area');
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

  const portalOverlay =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[95] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={isHi ? 'मेरे पास स्थान और किमी सीमा फ़िल्टर' : 'Near Me location and km radius filter'}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-[380px] bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl shadow-2xl p-4 sm:p-5 space-y-3.5 text-left max-h-[88dvh] overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom,0px))]"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {isHi ? 'अपने आस-पास के खेल खोजें' : 'Find Sports Near You'}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isHi
                      ? 'GPS या शहर और किमी दूरी के आधार पर पास से दूर क्रम में देखें'
                      : 'Sort nearest to farthest by GPS or location & km area'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={isHi ? 'बंद करें' : 'Close Near Me options'}
                  onClick={() => setOpen(false)}
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={locating}
                onClick={() => void handleUseCurrentLocation()}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold transition-colors disabled:opacity-60"
              >
                {locating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Crosshair className="w-3.5 h-3.5" />
                )}
                <span>
                  {locating
                    ? isHi
                      ? 'GPS स्थान खोजा जा रहा है...'
                      : 'Detecting GPS location...'
                    : isHi
                      ? 'वर्तमान स्थान उपयोग करें (GPS)'
                      : 'Use Current Location (GPS)'}
                </span>
              </button>

              <form onSubmit={(e) => void handleApplyLocationAndRadius(e)} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isHi ? 'स्थान / शहर / क्षेत्र का नाम' : 'Location / City / Area Name'}
                  </label>
                  <input
                    type="text"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    placeholder={
                      isHi
                        ? 'जैसे मेरठ, पुणे, मुजफ्फरनगर...'
                        : 'e.g. Meerut, Pune, Muzaffarnagar...'
                    }
                    className="w-full min-h-[40px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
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
                      className="flex-1 min-h-[40px] px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]/40"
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
                          className={`min-h-[34px] px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                            selected
                              ? 'bg-slate-900 text-white border-slate-900'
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
                  <div className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-2 space-y-1.5">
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

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  {isActive ? (
                    <button
                      type="button"
                      onClick={handleClear}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                    >
                      {isHi ? 'हटाएं' : 'Clear'}
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    disabled={geocodingCity}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold disabled:opacity-60"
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

      {portalOverlay}
    </div>
  );
}


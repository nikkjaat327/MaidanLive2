import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Crosshair,
  Loader2,
  MapPin,
  Radio,
  Sparkles,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import {
  cacheResolvedPlaceCoords,
  fetchPlaceAutocomplete,
  geocodePlaceAsync,
  requestCurrentBrowserLocation,
  type LatLng,
  type PlaceSuggestion,
} from '../../utils/geoDistance.ts';
import {
  isNearMeActivePref,
  setNearMePreference,
  useNearMePreference,
} from '../../utils/locationPref.ts';

function getFirstVisitKey(userId: string) {
  return `maidanlive_first_visit_done_${userId}`;
}

const RADIUS_OPTIONS = [10, 25, 50, 100] as const;

export function FirstVisitSetupModal() {
  const { customerUser, customerLoading } = useAuth();
  const { language } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const isHi = language === 'hi';
  const navigate = useNavigate();
  const pref = useNearMePreference();

  const [open, setOpen] = useState(false);
  const [cityInput, setCityInput] = useState(pref.city || '');
  const [radiusKm, setRadiusKm] = useState<number>(pref.radiusKm ?? 25);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const pickedSuggestionRef = useRef<{ label: string; coords: LatLng } | null>(null);

  useEffect(() => {
    if (!customerLoading && !customerUser?.id) return;
    try {
      const done = window.localStorage.getItem(getFirstVisitKey(customerUser?.id || '')) === '1';
      if (customerUser?.id && !done && !isNearMeActivePref(pref)) {
        setOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [customerUser?.id, customerLoading]);

  useEffect(() => {
    if (!open) {
      setSuggestions([]);
      return;
    }
    const q = cityInput.trim();
    if (
      q.length < 2 ||
      (pickedSuggestionRef.current &&
        pickedSuggestionRef.current.label.toLowerCase() === q.toLowerCase())
    ) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void fetchPlaceAutocomplete(q)
        .then((list) => {
          if (!cancelled) setSuggestions(list);
        })
        .catch(() => {});
    }, 260);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, cityInput]);

  function markCompleted() {
    if (customerUser?.id) {
      try {
        window.localStorage.setItem(getFirstVisitKey(customerUser.id), '1');
      } catch {
        // ignore
      }
    }
    setOpen(false);
  }

  async function handleDetectGps() {
    setGpsError(null);
    setSuggestions([]);
    setLocating(true);
    try {
      const { coords, cityLabel } = await requestCurrentBrowserLocation();
      pickedSuggestionRef.current = { label: cityLabel, coords };
      setNearMePreference({
        city: cityLabel,
        lat: coords.lat,
        lng: coords.lng,
        radiusKm,
        useCurrentLocation: true,
      });
      setCityInput(cityLabel);
    } catch (err) {
      setGpsError(
        err instanceof Error
          ? err.message
          : isHi
            ? 'आपका GPS स्थान नहीं मिल सका।'
            : 'Unable to detect your GPS location.'
      );
    } finally {
      setLocating(false);
    }
  }

  async function persistLocationIfTyped() {
    const trimmed = cityInput.trim();
    if (!trimmed) return;
    const sameGps =
      pref.useCurrentLocation &&
      pref.lat != null &&
      pref.lng != null &&
      trimmed.toLowerCase() === (pref.city || '').toLowerCase();
    if (sameGps) {
      setNearMePreference({ radiusKm });
      return;
    }
    setSaving(true);
    try {
      const coords =
        pickedSuggestionRef.current &&
        pickedSuggestionRef.current.label.toLowerCase() === trimmed.toLowerCase()
          ? pickedSuggestionRef.current.coords
          : await geocodePlaceAsync(trimmed);
      setNearMePreference({
        city: trimmed,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        radiusKm,
        useCurrentLocation: false,
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleChooseGoal(targetRoute: string) {
    await persistLocationIfTyped();
    markCompleted();
    navigate(targetRoute);
  }

  async function handleSaveAndContinue(e: React.FormEvent) {
    e.preventDefault();
    await persistLocationIfTyped();
    markCompleted();
  }

  if (!open || !customerUser) return null;

  const firstName = customerUser.name?.trim().split(/\s+/)[0] || (isHi ? 'खिलाड़ी' : 'Player');

  const goals = [
    {
      label: isHi ? 'लाइव मैच देखें' : 'Watch Live',
      sub: isHi ? 'लाइव स्कोर और स्ट्रीम' : 'Live scores & streams',
      to: '/',
      icon: Radio,
      iconBg: isDarkArena
        ? 'bg-rose-500/20 text-rose-300'
        : 'bg-rose-100 text-rose-600',
    },
    {
      label: isHi ? 'खिलाड़ी आईडी' : 'Player ID',
      sub: isHi ? 'वेरिफाइड प्रोफ़ाइल बनाएं' : 'Get verified ID badge',
      to: '/players/register',
      icon: UserCheck,
      iconBg: isDarkArena
        ? 'bg-emerald-500/20 text-emerald-300'
        : 'bg-emerald-100 text-emerald-700',
    },
    {
      label: isHi ? 'अकादमी जोड़ें' : 'List Academy',
      sub: isHi ? 'कोचिंग सेंटर जोड़ें' : 'Showcase coaching hub',
      to: '/academies/register',
      icon: Building2,
      iconBg: isDarkArena
        ? 'bg-sky-500/20 text-sky-300'
        : 'bg-sky-100 text-sky-700',
    },
    {
      label: isHi ? 'टूर्नामेंट कराएं' : 'Host Event',
      sub: isHi ? 'टीमें और शेड्यूल जोड़ें' : 'Run team registrations',
      to: '/tournaments?create=1',
      icon: Trophy,
      iconBg: isDarkArena
        ? 'bg-[#FF6B00]/20 text-[#FF9B54]'
        : 'bg-orange-100 text-[#EA580C]',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isHi ? 'नज़दीकी स्थान और प्राथमिकता सेट करें' : 'Set your Near Me location'}
      className="fixed inset-0 z-[95] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        className={`w-full max-w-[440px] rounded-t-[28px] sm:rounded-[28px] overflow-hidden border shadow-2xl animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200 ${
          isDarkArena
            ? 'bg-[#111726] border-white/12 text-white shadow-black/60'
            : 'bg-white border-slate-200/80 text-[#0B162B] shadow-slate-900/20'
        }`}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-2.5">
          <span
            className={`w-10 h-1 rounded-full ${
              isDarkArena ? 'bg-white/20' : 'bg-slate-300'
            }`}
          />
        </div>

        {/* Clean Warm Stadium Header */}
        <div className="relative px-5 pt-4 pb-3 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FF8A00] to-[#EA580C] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(234,88,12,0.35)] shrink-0">
              <MapPin className="w-5 h-5 stroke-[2.3]" />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-[#FF6B00]">
                <Sparkles className="w-3 h-3" />
                <span>{isHi ? 'त्वरित सेटअप' : 'Quick Setup'}</span>
              </div>
              <h2
                className={`font-display text-[19px] font-extrabold leading-tight tracking-tight mt-0.5 ${
                  isDarkArena ? 'text-white' : 'text-[#0B162B]'
                }`}
              >
                {isHi ? `स्वागत है, ${firstName}!` : `Welcome, ${firstName}!`}
              </h2>
              <p
                className={`text-[12.5px] leading-snug mt-0.5 ${
                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isHi
                  ? 'अपने आस-पास के मैच, टूर्नामेंट और अकादमी के लिए स्थान चुनें।'
                  : 'Pick your area so nearby matches and tournaments show up first.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={markCompleted}
            aria-label={isHi ? 'छोड़ें' : 'Skip setup'}
            className={`w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 transition cursor-pointer ${
              isDarkArena
                ? 'bg-white/8 text-slate-300 hover:bg-white/15 hover:text-white'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSaveAndContinue} className="px-5 pb-6 pt-2 space-y-4">
          {/* Location Card */}
          <div
            className={`rounded-2xl p-3.5 border space-y-3 ${
              isDarkArena
                ? 'bg-white/[0.04] border-white/10'
                : 'bg-slate-50/80 border-slate-200/80'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <label
                className={`text-[12px] font-bold ${
                  isDarkArena ? 'text-slate-200' : 'text-slate-700'
                }`}
              >
                {isHi ? 'शहर, कस्बा या मैदान' : 'City, Town, or Ground'}
              </label>
              <button
                type="button"
                disabled={locating}
                onClick={handleDetectGps}
                className={`h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60 ${
                  isDarkArena
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                {locating ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Crosshair className="w-3 h-3" />
                )}
                <span>{isHi ? 'GPS से चुनें' : 'Use GPS'}</span>
              </button>
            </div>

            <div className="relative">
              <MapPin
                className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                  isDarkArena ? 'text-slate-500' : 'text-slate-400'
                }`}
              />
              <input
                type="text"
                value={cityInput}
                onChange={(e) => {
                  pickedSuggestionRef.current = null;
                  setCityInput(e.target.value);
                }}
                placeholder={
                  isHi
                    ? 'जैसे मेरठ, चंडीगढ़, पुणे...'
                    : 'e.g. Meerut, Chandigarh, Pune...'
                }
                className={`w-full h-11 pl-9 pr-3.5 text-[13.5px] font-medium rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40 transition ${
                  isDarkArena
                    ? 'bg-[#0B101B] border-white/12 text-white placeholder:text-slate-500'
                    : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </div>

            {suggestions.length > 0 && (
              <div
                className={`rounded-xl border divide-y shadow-lg max-h-36 overflow-y-auto ${
                  isDarkArena
                    ? 'bg-[#0E1422] border-white/12 divide-white/8'
                    : 'bg-white border-slate-200 divide-slate-100'
                }`}
              >
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      const label = item.shortLabel || item.label;
                      const coords = { lat: item.latitude, lng: item.longitude };
                      pickedSuggestionRef.current = { label, coords };
                      cacheResolvedPlaceCoords(label, coords, item.label);
                      setCityInput(label);
                      setSuggestions([]);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-start gap-2 cursor-pointer transition ${
                      isDarkArena ? 'hover:bg-white/8' : 'hover:bg-orange-50'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold truncate ${
                          isDarkArena ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {item.shortLabel}
                      </p>
                      {item.subtitle && (
                        <p
                          className={`text-[10.5px] truncate ${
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

            {/* Pill Radius Selector */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span
                className={`text-[11px] font-semibold ${
                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isHi ? 'दूरी सीमा' : 'Distance'}
              </span>
              <div className="flex items-center gap-1.5">
                {RADIUS_OPTIONS.map((km) => {
                  const active = radiusKm === km;
                  return (
                    <button
                      key={km}
                      type="button"
                      onClick={() => setRadiusKm(km)}
                      className={`h-7 px-2.5 rounded-full text-[11px] font-bold transition cursor-pointer ${
                        active
                          ? 'bg-[#FF6B00] text-white shadow-sm'
                          : isDarkArena
                            ? 'bg-white/6 text-slate-300 hover:bg-white/12'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {km} km
                    </button>
                  );
                })}
              </div>
            </div>

            {gpsError && (
              <p
                className={`text-[11px] rounded-xl px-3 py-2 border ${
                  isDarkArena
                    ? 'text-red-300 bg-red-500/15 border-red-500/30'
                    : 'text-red-700 bg-red-50 border-red-200'
                }`}
              >
                {gpsError}
              </p>
            )}
          </div>

          {/* Quick Goals Grid */}
          <div className="space-y-2">
            <p
              className={`text-[12px] font-bold ${
                isDarkArena ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {isHi ? 'आज आप क्या करना चाहते हैं?' : 'Jump right into'}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {goals.map((g) => {
                const Icon = g.icon;
                return (
                  <button
                    key={g.to}
                    type="button"
                    disabled={saving}
                    onClick={() => void handleChooseGoal(g.to)}
                    className={`p-3 rounded-2xl border text-left transition flex items-start gap-2.5 active:scale-[0.98] cursor-pointer disabled:opacity-60 ${
                      isDarkArena
                        ? 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08] hover:border-white/20'
                        : 'bg-white border-slate-200/90 hover:border-[#FF6B00]/40 hover:bg-orange-50/40 shadow-[0_2px_8px_rgba(15,23,42,0.03)]'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${g.iconBg}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-[12.5px] font-bold leading-tight truncate ${
                          isDarkArena ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {g.label}
                      </p>
                      <p
                        className={`text-[10.5px] mt-0.5 leading-snug line-clamp-1 ${
                          isDarkArena ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {g.sub}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={markCompleted}
              className={`h-11 px-4 rounded-xl text-[13px] font-semibold transition cursor-pointer shrink-0 ${
                isDarkArena
                  ? 'text-slate-400 hover:text-white hover:bg-white/8'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
              }`}
            >
              {isHi ? 'अभी छोड़ें' : 'Skip'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 h-11 px-5 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#EA580C] hover:brightness-105 text-white text-[13.5px] font-bold shadow-[0_8px_20px_rgba(234,88,12,0.3)] inline-flex items-center justify-center gap-2 transition active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isHi ? 'सेव करें और आगे बढ़ें' : 'Save & Continue'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

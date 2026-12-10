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

export function FirstVisitSetupModal() {
  const { customerUser, customerLoading } = useAuth();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const navigate = useNavigate();
  const pref = useNearMePreference();

  const [open, setOpen] = useState(false);
  const [cityInput, setCityInput] = useState(pref.city || '');
  const [radiusKm, setRadiusKm] = useState<number | null>(pref.radiusKm ?? 25);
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
        radiusKm: radiusKm ?? 25,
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
      setNearMePreference({ radiusKm: radiusKm ?? 25 });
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
        radiusKm: radiusKm ?? 25,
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

  const goals = [
    {
      label: isHi ? 'लाइव मैच देखें' : 'Watch Live',
      sub: isHi ? 'आस-पास के लाइव स्कोर और स्ट्रीम' : 'Live scores & local streams',
      to: '/',
      icon: Radio,
      accent: 'text-red-600 bg-red-50 border-red-200 hover:bg-red-100/70',
    },
    {
      label: isHi ? 'खिलाड़ी पंजीकरण' : 'Register as Player',
      sub: isHi ? 'वेरिफाइड प्लेयर आईडी बनाएं' : 'Get your Verified Player ID',
      to: '/players/register',
      icon: UserCheck,
      accent: 'text-sky-700 bg-sky-50 border-sky-200 hover:bg-sky-100/70',
    },
    {
      label: isHi ? 'अकादमी जोड़ें' : 'List Academy',
      sub: isHi ? 'कोचिंग व खेल केंद्र सूचीबद्ध करें' : 'Showcase sports coaching',
      to: '/academies/register',
      icon: Building2,
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100/70',
    },
    {
      label: isHi ? 'टूर्नामेंट कराएं' : 'Host Tournament',
      sub: isHi ? 'टीमें और मैच शेड्यूल जोड़ें' : 'Open team registrations',
      to: '/tournaments?create=1',
      icon: Trophy,
      accent: 'text-[#EA580C] bg-orange-50 border-orange-200 hover:bg-orange-100/70',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isHi ? 'नज़दीकी स्थान और प्राथमिकता सेट करें' : 'Set your Near Me location'}
      className="fixed inset-0 z-[95] bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-5 py-4 bg-slate-950 text-white flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#EA580C]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isHi ? 'त्वरित शुरुआत' : '10-Second Setup'}</span>
            </p>
            <h2 className="font-display text-lg font-extrabold tracking-tight mt-0.5">
              {isHi
                ? `स्वागत है, ${customerUser.name.split(' ')[0]}! अपना क्षेत्र चुनें`
                : `Welcome, ${customerUser.name.split(' ')[0]}! Set your Near Me area`}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {isHi
                ? 'ताकि आपके शहर/गाँव के मैच, टूर्नामेंट और अकादमी की दूरी सही दिखे।'
                : 'Personalize local distances for matches, tournaments, and academies near you.'}
            </p>
          </div>
          <button
            type="button"
            onClick={markCompleted}
            aria-label={isHi ? 'छोड़ें' : 'Skip setup'}
            className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-white hover:bg-white/10 inline-flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSaveAndContinue} className="p-5 space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800 inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>{isHi ? 'आपका शहर, कस्बा या गाँव' : 'Your City, Town, or Ground'}</span>
              </label>
              <button
                type="button"
                disabled={locating}
                onClick={handleDetectGps}
                className="min-h-[32px] px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {locating ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Crosshair className="w-3 h-3" />
                )}
                <span>{isHi ? 'GPS से चुनें' : 'Use GPS'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={cityInput}
                onChange={(e) => {
                  pickedSuggestionRef.current = null;
                  setCityInput(e.target.value);
                }}
                placeholder={
                  isHi
                    ? 'जैसे मेरठ, चंडीगढ़, पुणे, ग्राम...'
                    : 'e.g. Meerut, Chandigarh, Pune...'
                }
                className="flex-1 min-h-[42px] px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/40"
              />
              <select
                value={radiusKm ?? 25}
                onChange={(e) => setRadiusKm(Number(e.target.value) || 25)}
                aria-label={isHi ? 'दूरी सीमा' : 'Radius distance'}
                className="min-h-[42px] px-3 py-2 text-xs font-bold border border-slate-300 rounded-xl bg-white"
              >
                <option value={10}>10 km</option>
                <option value={25}>25 km</option>
                <option value={50}>50 km</option>
                <option value={100}>100 km</option>
              </select>
            </div>
            {suggestions.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 shadow-sm max-h-36 overflow-y-auto">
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
                    className="w-full px-3 py-2 text-left hover:bg-orange-50 flex items-start gap-2 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{item.shortLabel}</p>
                      {item.subtitle && (
                        <p className="text-[10px] text-slate-500 truncate">{item.subtitle}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
            {gpsError && (
              <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                {gpsError}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-800">
              {isHi ? 'आप आज क्या करना चाहते हैं?' : 'What would you like to do first?'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {goals.map((g) => {
                const Icon = g.icon;
                return (
                  <button
                    key={g.to}
                    type="button"
                    disabled={saving}
                    onClick={() => void handleChooseGoal(g.to)}
                    className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 cursor-pointer disabled:opacity-60 ${g.accent}`}
                  >
                    <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold leading-tight">{g.label}</p>
                      <p className="text-[10px] opacity-85 mt-0.5 line-clamp-2">{g.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={markCompleted}
              className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              {isHi ? 'अभी छोड़ें' : 'Skip for now'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isHi ? 'सेव करें और जारी रखें' : 'Save & Continue'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

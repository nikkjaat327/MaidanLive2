import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  BedDouble,
  Bookmark,
  Building2,
  Calendar,
  Check,
  Copy,
  Filter,
  GitCompare,
  IndianRupee,
  MapPin,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { BookTrialModal } from '../../components/academies/BookTrialModal.tsx';
import { useQueryClient } from '@tanstack/react-query';
import { AcademyData } from '../../types/index.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { buildAcademyUrl } from '../../utils/shareUrl.ts';
import { buildAcademyMapUrl } from '../../utils/mapLink.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import {
  useAcademiesListQuery,
  useAcademyBookmarksQuery,
  useMyAcademySummaryQuery,
} from '../../hooks/queries/useEngagementQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { CardGridSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { ImagePlaceholder } from '../../components/common/ImagePlaceholder.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { Modal } from '../../components/common/Modal.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { formatDistanceKm } from '../../utils/geoDistance.ts';
import {
  isNearMeActivePref,
  matchesPreferredCity,
  setPreferredCity,
  useNearMePreference,
  useNearMeRanked,
} from '../../utils/locationPref.ts';
import { useUndoToast } from '../../context/UndoToastContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';

const FACILITY_FILTERS = [
  { key: 'gymFitnessArea', label: 'Gym', labelHi: 'जिम' },
  { key: 'indoorTrainingArea', label: 'Indoor', labelHi: 'इंडोर हॉल' },
  { key: 'outdoorGround', label: 'Outdoor Ground', labelHi: 'आउटडोर ग्राउंड' },
  { key: 'swimmingPool', label: 'Pool', labelHi: 'स्विमिंग पूल' },
  { key: 'medicalFirstAid', label: 'Medical Aid', labelHi: 'प्राथमिक चिकित्सा' },
  { key: 'transportAvailable', label: 'Transport', labelHi: 'परिवहन' },
  { key: 'foodAvailable', label: 'Mess / Food', labelHi: 'मेस / भोजन' },
  { key: 'equipmentProvided', label: 'Equipment', labelHi: 'उपकरण' },
];

function formatAcademyFeeSummary(ac: AcademyData, isHi = false): string {
  const customSports = (ac.sports || []).filter(
    (sp) =>
      sp &&
      (sp.feeMode === 'exact' || sp.feeMode === 'starting') &&
      (sp.monthlyFee !== null && sp.monthlyFee !== undefined
        ? true
        : sp.annualFee !== null && sp.annualFee !== undefined)
  );
  const f = ac.feeDetails;
  const fromPrefix = isHi ? 'शुरुआत ' : 'From ';
  const moUnit = isHi ? '/माह' : '/mo';
  const yrUnit = isHi ? '/वर्ष' : '/yr';
  const contactText = isHi ? 'फीस के लिए संपर्क करें' : 'Contact for Fees';
  if ((!f || f.feeDisplayMode === 'contact') && customSports.length > 0) {
    const minMonthly = customSports
      .map((s) => s.monthlyFee)
      .filter((v): v is number => typeof v === 'number' && v >= 0);
    if (minMonthly.length > 0) {
      return `${fromPrefix}₹${Math.min(...minMonthly).toLocaleString('en-IN')}${moUnit}`;
    }
    const minAnnual = customSports
      .map((s) => s.annualFee)
      .filter((v): v is number => typeof v === 'number' && v >= 0);
    if (minAnnual.length > 0) {
      return `${fromPrefix}₹${Math.min(...minAnnual).toLocaleString('en-IN')}${yrUnit}`;
    }
  }
  if (!f || f.feeDisplayMode === 'contact') return contactText;
  const suffix = customSports.length > 0 ? (isHi ? ' (खेल अनुसार)' : ' (Game-wise)') : '';
  if (f.monthlyFee !== null && f.monthlyFee !== undefined) {
    return `${f.feeDisplayMode === 'starting' ? fromPrefix : ''}₹${f.monthlyFee.toLocaleString('en-IN')}${moUnit}${suffix}`;
  }
  if (f.annualFee !== null && f.annualFee !== undefined) {
    return `${f.feeDisplayMode === 'starting' ? fromPrefix : ''}₹${f.annualFee.toLocaleString('en-IN')}${yrUnit}${suffix}`;
  }
  return contactText;
}

export function AcademyDirectoryPage() {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const isOnline = useOnlineStatus();
  const { customerUser } = useAuth();
  const { customerScope } = useViewerScope();
  const qc = useQueryClient();
  const { showUndoToast } = useUndoToast();
  const [page, setPage] = useState(1);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [savedOnly, setSavedOnly] = useState(false);
  const [trialAcademy, setTrialAcademy] = useState<AcademyData | null>(null);
  const [trialNotice, setTrialNotice] = useState<string | null>(null);

  // Filters
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState('');
  const [sport, setSport] = useState('');
  const [city, setCity] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [hostelOnly, setHostelOnly] = useState(false);
  const [admissionOpenOnly, setAdmissionOpenOnly] = useState(false);
  const [genderBatch, setGenderBatch] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [level, setLevel] = useState('');
  const [maxFee, setMaxFee] = useState('');
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [sort, setSort] = useState<'recent' | 'alpha' | 'location'>('recent');
  const nearMePref = useNearMePreference();
  const isNearMeActive = isNearMeActivePref(nearMePref);

  // Compare & Share Modals
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [shareAcademy, setShareAcademy] = useState<AcademyData | null>(null);
  const [shareQrUrl, setShareQrUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const summaryQuery = useMyAcademySummaryQuery(Boolean(customerUser));
  const bookmarksQuery = useAcademyBookmarksQuery(Boolean(customerUser));
  const academiesQuery = useAcademiesListQuery({
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(sport ? { sport } : {}),
    ...(city.trim() ? { city: city.trim() } : {}),
    ...(stateFilter.trim() ? { state: stateFilter.trim() } : {}),
    ...(hostelOnly ? { hostel: true } : {}),
    ...(admissionOpenOnly ? { admissionOpen: true } : {}),
    ...(genderBatch ? { genderBatch } : {}),
    ...(ageGroup.trim() ? { ageGroup: ageGroup.trim() } : {}),
    ...(level ? { level } : {}),
    ...(maxFee.trim() && Number(maxFee) > 0 ? { maxFee: Number(maxFee) } : {}),
    ...(selectedFacilities.length ? { facilities: selectedFacilities } : {}),
    sort,
    page: isNearMeActive ? 1 : page,
    limit: isNearMeActive ? 48 : 18,
  });

  const academies = academiesQuery.data?.academies || [];
  const total = academiesQuery.data?.total || 0;
  const totalPages = academiesQuery.data?.totalPages || 1;
  const loading = academiesQuery.isPending && !academiesQuery.data;
  const error =
    mutationError ||
    (academiesQuery.isError
      ? extractApiError(
          academiesQuery.error,
          isHi ? 'स्पोर्ट्स अकादमियां लोड नहीं हो सकीं।' : 'Unable to load sports academies.'
        )
      : null);
  const setError = setMutationError;

  const ownedSummary = {
    ownedCount: customerUser ? summaryQuery.data?.ownedCount || 0 : 0,
    unreadEnquiries: customerUser ? summaryQuery.data?.unreadEnquiries || 0 : 0,
  };
  const bookmarkedIds = customerUser ? bookmarksQuery.data || [] : [];

  useScrollRestoration(`academies:${sort}:${sport}:${page}`, { ready: !loading });

  useEffect(() => {
    if (!shareAcademy) {
      setShareQrUrl('');
      return;
    }
    const url = buildAcademyUrl(shareAcademy.id);
    QRCode.toDataURL(url, { width: 240, margin: 1 })
      .then((img) => setShareQrUrl(img))
      .catch(() => setShareQrUrl(''));
  }, [shareAcademy]);

  const baseAcademies = useMemo(
    () => (!savedOnly ? academies : academies.filter((ac) => bookmarkedIds.includes(ac.id))),
    [academies, savedOnly, bookmarkedIds]
  );

  const displayedEntries = useNearMeRanked(baseAcademies, nearMePref, (ac) => ({
    lat: ac.latitude ?? null,
    lng: ac.longitude ?? null,
    googleMapsUrl: ac.googleMapsUrl ?? null,
    locationText: [ac.city, ac.state].filter(Boolean).join(', '),
  })).ranked;

  const compareAcademies = useMemo(
    () => academies.filter((a) => compareIds.includes(a.id)),
    [academies, compareIds]
  );

  const handleToggleBookmark = async (academyId: string) => {
    if (!customerUser) {
      setMutationError(
        isHi ? 'अकादमियों को बुकमार्क करने के लिए साइन इन करें।' : 'Please sign in to bookmark academies.'
      );
      return;
    }
    try {
      setMutationError(null);
      const res = await academyService.toggleBookmark(academyId);
      qc.setQueryData<string[]>(queryKeys.academyBookmarks(customerScope), (prev = []) =>
        res.bookmarked
          ? Array.from(new Set([...prev, academyId]))
          : prev.filter((id) => id !== academyId)
      );
      if (!res.bookmarked) {
        showUndoToast({
          message: isHi ? 'अकादमी बुकमार्क हटाया गया।' : 'Removed academy bookmark.',
          onUndo: async () => {
            await handleToggleBookmark(academyId);
          },
        });
      }
    } catch (err) {
      setMutationError(
        extractApiError(err, isHi ? 'बुकमार्क अपडेट नहीं हो सका।' : 'Unable to update bookmark.')
      );
    }
  };

  const toggleCompare = (academyId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(academyId)) return prev.filter((id) => id !== academyId);
      if (prev.length >= 3) {
        setError(
          isHi
            ? 'आप एक साथ अधिकतम 3 अकादमियों की तुलना कर सकते हैं।'
            : 'You can compare up to 3 academies at a time.'
        );
        return prev;
      }
      return [...prev, academyId];
    });
  };

  const clearFilters = () => {
    setSearch('');
    setSport('');
    setCity('');
    setStateFilter('');
    setHostelOnly(false);
    setAdmissionOpenOnly(false);
    setGenderBatch('');
    setAgeGroup('');
    setLevel('');
    setMaxFee('');
    setSelectedFacilities([]);
    setSavedOnly(false);
    setPage(1);
  };

  return (
    <div className="relative w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-7 space-y-4 sm:space-y-5 pb-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 bg-gradient-to-b from-emerald-500/10 via-transparent to-transparent"
      />

      {/* Header + CTAs */}
      <header className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-600">
              <Building2 className="w-3.5 h-3.5" />
              {isHi ? 'प्रशिक्षण केंद्र' : 'Training Centers'}
            </span>
            <h1 className="font-display text-[1.45rem] sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
              {isHi ? 'स्पोर्ट्स अकादमी निर्देशिका' : 'Sports Academy Directory'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl leading-relaxed">
              {isHi
                ? 'भारत भर की सत्यापित खेल अकादमियां — खेल, हॉस्टल, बैच और सुविधाओं के आधार पर खोजें व सीधे पूछताछ करें।'
                : 'Verified sports academies across India — filter by sport, hostel, batches, facilities, and enquire directly.'}
            </p>
          </div>

          {ownedSummary.ownedCount > 0 && (
            <div className="flex items-center shrink-0">
              <Link
                to="/my-academy"
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-600/20 whitespace-nowrap active:scale-[.97] transition-all"
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span>{isHi ? 'मेरी अकादमी' : 'My Academy'}</span>
                {ownedSummary.unreadEnquiries > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-white text-emerald-800 text-[10px] font-bold tabular-nums leading-none">
                    {ownedSummary.unreadEnquiries}
                  </span>
                )}
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Primary Search + Sort + Icon-only Filter & Saved */}
      <section
        aria-label="Search and filter academies"
        className="bg-white border border-slate-200 rounded-2xl p-2.5 sm:p-3.5 shadow-sm space-y-2.5"
      >
        {/* Row 1: Search full width */}
        <div className="relative w-full">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={
              isHi ? 'अकादमी का नाम, शहर या खेल खोजें...' : 'Search academy name, city, or sport...'
            }
            className="w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
          />
        </div>

        {/* Row 2: Sport + Sort + icon-only More Filters + icon-only Saved */}
        <div className="flex items-center gap-1.5">
          <select
            value={sport}
            onChange={(e) => {
              setSport(e.target.value);
              setPage(1);
            }}
            aria-label={isHi ? 'खेल चुनें' : 'Select sport'}
            className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
          >
            <option value="">{isHi ? 'सभी खेल' : 'All Sports'}</option>
            {SPORT_OPTIONS.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as any)}
            aria-label={isHi ? 'क्रम चुनें' : 'Sort academies'}
            className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
          >
            <option value="recent">{isHi ? 'हाल ही में' : 'Recently Added'}</option>
            <option value="alpha">{isHi ? 'A–Z' : 'A–Z'}</option>
            <option value="location">{isHi ? 'स्थान' : 'Location'}</option>
          </select>

          {/* Icon-only More Filters button */}
          <button
            type="button"
            aria-label={isHi ? 'और फ़िल्टर' : 'More Filters'}
            aria-pressed={showFilters}
            title={isHi ? 'और फ़िल्टर' : 'More Filters'}
            onClick={() => setShowFilters((v) => !v)}
            className={`relative min-h-[38px] min-w-[38px] px-2 rounded-xl border inline-flex items-center justify-center shrink-0 transition-all active:scale-[.97] ${
              showFilters
                ? 'bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white border-transparent shadow-md shadow-orange-600/20'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          {/* Icon-only Saved button */}
          {customerUser && (
            <button
              type="button"
              aria-label={
                isHi ? `सहेजी गई अकादमियां (${bookmarkedIds.length})` : `Saved academies (${bookmarkedIds.length})`
              }
              aria-pressed={savedOnly}
              title={isHi ? 'सहेजी गई' : 'Saved'}
              onClick={() => setSavedOnly((v) => !v)}
              className={`relative min-h-[38px] min-w-[38px] px-2 rounded-xl border inline-flex items-center justify-center shrink-0 transition-all active:scale-[.97] ${
                savedOnly
                  ? 'bg-amber-50 text-amber-700 border-amber-300 shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${savedOnly ? 'fill-current' : ''}`} />
              {bookmarkedIds.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[#FF6B00] text-white text-[9px] font-bold leading-[15px] text-center tabular-nums">
                  {bookmarkedIds.length}
                </span>
              )}
            </button>
          )}
        </div>

        {/* Expanded Filter Matrix */}
        {showFilters && (
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-2">
              <input
                type="text"
                value={city}
                onChange={(e) => {
                  const val = e.target.value;
                  setCity(val);
                  if (val.trim()) setPreferredCity(val.trim());
                  setPage(1);
                }}
                placeholder={isHi ? 'शहर (जैसे पुणे)' : 'City (e.g., Pune)'}
                className="min-h-[38px] px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
              />
              <input
                type="text"
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value);
                  setPage(1);
                }}
                placeholder={isHi ? 'राज्य (जैसे हरियाणा)' : 'State (e.g., Haryana)'}
                className="min-h-[38px] px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
              />
              <select
                value={genderBatch}
                onChange={(e) => setGenderBatch(e.target.value)}
                className="min-h-[38px] px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
              >
                <option value="">{isHi ? 'सभी जेंडर बैच' : 'All Gender Batches'}</option>
                <option value="Boys">{isHi ? 'लड़के (Boys)' : 'Boys'}</option>
                <option value="Girls">{isHi ? 'लड़कियां (Girls)' : 'Girls'}</option>
              </select>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="min-h-[38px] px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
              >
                <option value="">{isHi ? 'सभी कौशल स्तर' : 'All Skill Levels'}</option>
                <option value="Beginner">{isHi ? 'शुरुआती (Beginner)' : 'Beginner'}</option>
                <option value="Intermediate">{isHi ? 'मध्यम (Intermediate)' : 'Intermediate'}</option>
                <option value="Advanced">{isHi ? 'उन्नत (Advanced)' : 'Advanced'}</option>
              </select>
              <input
                type="text"
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
                placeholder={isHi ? 'आयु वर्ग (जैसे U-16)' : 'Age Group (e.g., U-16)'}
                className="min-h-[38px] px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
              />
              <input
                type="number"
                value={maxFee}
                onChange={(e) => setMaxFee(e.target.value)}
                placeholder={isHi ? 'अधिकतम मासिक शुल्क (₹)' : 'Max Monthly Fee (₹)'}
                className="min-h-[38px] px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
              />
              <label className="flex items-center gap-2 text-xs text-slate-700 font-semibold px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl">
                <input
                  type="checkbox"
                  checked={hostelOnly}
                  onChange={(e) => setHostelOnly(e.target.checked)}
                  className="accent-[#FF6B00]"
                />
                <span>{isHi ? 'हॉस्टल उपलब्ध' : 'Hostel Available'}</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 font-semibold px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl">
                <input
                  type="checkbox"
                  checked={admissionOpenOnly}
                  onChange={(e) => setAdmissionOpenOnly(e.target.checked)}
                  className="accent-[#FF6B00]"
                />
                <span>{isHi ? 'केवल प्रवेश खुले' : 'Admissions Open Only'}</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                {isHi ? 'सुविधाएं:' : 'Facilities:'}
              </span>
              {FACILITY_FILTERS.map((fac) => {
                const active = selectedFacilities.includes(fac.key);
                return (
                  <button
                    key={fac.key}
                    type="button"
                    onClick={() =>
                      setSelectedFacilities((prev) =>
                        active ? prev.filter((k) => k !== fac.key) : [...prev, fac.key]
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all active:scale-[.97] ${
                      active
                        ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white border-transparent shadow-sm shadow-emerald-600/20'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {isHi ? fac.labelHi : fac.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto text-[11px] font-bold text-red-600 hover:text-red-700 inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                {isHi ? 'रीसेट करें' : 'Reset'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Compare Bar */}
      {compareIds.length > 0 && (
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl px-3.5 py-3 flex flex-wrap items-center justify-between gap-2.5 shadow-lg shadow-slate-950/20 border border-white/10">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <GitCompare className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              {isHi ? (
                <>
                  तुलना के लिए <strong>{compareIds.length}</strong> / 3 अकादमियां चुनी गईं
                </>
              ) : (
                <>
                  <strong>{compareIds.length}</strong> of 3 academies selected to compare side-by-side
                </>
              )}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold transition-all active:scale-[.97]"
            >
              {isHi ? 'हटाएं' : 'Clear'}
            </button>
            <button
              type="button"
              disabled={compareIds.length < 2}
              onClick={() => setCompareOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-emerald-500 hover:opacity-95 text-slate-950 text-xs font-bold disabled:opacity-50 transition-all active:scale-[.97]"
            >
              {isHi ? `तुलना करें (${compareIds.length})` : `Compare (${compareIds.length})`}
            </button>
          </div>
        </div>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={trialNotice} onDismiss={() => setTrialNotice(null)} />

      {/* Directory Grid */}
      {loading ? (
        <CardGridSkeleton count={6} />
      ) : !isOnline && displayedEntries.length === 0 ? (
        <OfflineState onRetry={() => setPage((p) => p)} />
      ) : error && displayedEntries.length === 0 ? (
        <ErrorState message={error} onRetry={() => setPage((p) => p)} />
      ) : displayedEntries.length === 0 ? (
        <EmptyState
          variant="teams"
          icon={<Building2 className="w-6 h-6" />}
          title={isHi ? 'कोई सत्यापित अकादमी नहीं मिली' : 'No verified academies found'}
          description={
            isHi
              ? 'स्थान या खेल फ़िल्टर बदलकर देखें।'
              : 'Try broadening your location or sport filters.'
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-500 font-medium">
            <span>
              {isHi ? (
                <>
                  कुल <span className="tabular-nums">{total}</span> में से{' '}
                  <span className="font-bold text-slate-800 tabular-nums">
                    {displayedEntries.length}
                  </span>{' '}
                  सत्यापित अकादमियां
                </>
              ) : (
                <>
                  Showing{' '}
                  <span className="font-bold text-slate-800 tabular-nums">
                    {displayedEntries.length}
                  </span>{' '}
                  of <span className="tabular-nums">{total}</span> verified academies
                </>
              )}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {displayedEntries.map(({ item: ac, distanceKm }) => {
              const coverSrc = resolveApiMediaUrl(
                ac.coverImageUrl || ac.images?.[0]?.url || ac.logoUrl || ''
              );
              const isBookmarked = bookmarkedIds.includes(ac.id);
              const isCompared = compareIds.includes(ac.id);
              const distanceBadge =
                distanceKm !== null
                  ? isHi
                    ? `${formatDistanceKm(distanceKm)} दूर`
                    : `${formatDistanceKm(distanceKm)} away`
                  : nearMePref.city &&
                      matchesPreferredCity(`${ac.city || ''} ${ac.state || ''}`, nearMePref.city)
                    ? isHi
                      ? 'आपके पास'
                      : 'Near You'
                    : '';

              return (
                <article
                  key={ac.id}
                  className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col shadow-sm hover:border-emerald-400 hover:shadow-md transition-all duration-200"
                >
                  <Link
                    to={`/academies/${ac.id}`}
                    className="relative block h-40 sm:h-44 bg-[#111827] overflow-hidden"
                  >
                    <ImagePlaceholder
                      src={coverSrc}
                      alt={ac.name}
                      variant="tournament"
                      className="w-full h-full"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                    <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                      {ac.approvalStatus === 'APPROVED' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/95 text-emerald-800 text-[10px] font-bold shadow-sm">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          {isHi ? 'सत्यापित' : 'Verified'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold shadow-sm">
                          {isHi ? 'असत्यापित' : 'Unverified'}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shadow-sm ${
                          ac.admissionOpen
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-900/85 text-slate-200'
                        }`}
                      >
                        {ac.admissionOpen
                          ? isHi
                            ? 'प्रवेश खुले'
                            : 'Admission Open'
                          : isHi
                            ? 'प्रवेश बंद'
                            : 'Admission Closed'}
                      </span>
                      {ac.facilities?.hostelAvailable && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-bold shadow-sm">
                          <BedDouble className="w-3 h-3" />
                          {isHi ? 'हॉस्टल' : 'Hostel'}
                        </span>
                      )}
                    </div>
                  </Link>

                  <div className="p-3.5 sm:p-4 flex-1 flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <Link to={`/academies/${ac.id}`} className="block min-w-0">
                          <h2 className="font-display text-[15px] sm:text-base font-bold text-slate-900 truncate hover:text-emerald-700 transition-colors">
                            {ac.name}
                          </h2>
                        </Link>
                        <a
                          href={buildAcademyMapUrl(ac)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open location in Google Maps"
                          className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-[#EA580C] hover:underline mt-0.5 max-w-full truncate"
                        >
                          <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                          <span className="truncate">
                            {[ac.city, ac.state].filter(Boolean).join(', ')}
                          </span>
                          {distanceBadge && (
                            <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold font-mono tabular-nums shrink-0">
                              {distanceBadge}
                            </span>
                          )}
                        </a>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleBookmark(ac.id)}
                          aria-label="Bookmark academy"
                          className={`p-1.5 rounded-lg border transition-all active:scale-[.95] ${
                            isBookmarked
                              ? 'bg-amber-50 border-amber-300 text-amber-600'
                              : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCopiedLink(false);
                            setShareAcademy(ac);
                          }}
                          aria-label="Share academy"
                          className="p-1.5 rounded-lg border bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900 transition-all active:scale-[.95]"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Sports line */}
                    <p className="text-[11px] font-semibold text-slate-600 truncate bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1.5">
                      {(ac.sports || []).length > 0
                        ? (ac.sports || [])
                            .slice(0, 4)
                            .map((sp) => sp.sportName)
                            .join(' · ') +
                          ((ac.sports || []).length > 4 ? ` +${(ac.sports || []).length - 4}` : '')
                        : isHi
                          ? 'मल्टी-स्पोर्ट प्रशिक्षण'
                          : 'Multi-Sport Training'}
                    </p>

                    <div className="mt-auto pt-2.5 border-t border-slate-100 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-bold text-slate-800 text-xs tabular-nums">
                          <IndianRupee className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{formatAcademyFeeSummary(ac, isHi)}</span>
                        </span>

                        <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={isCompared}
                            onChange={() => toggleCompare(ac.id)}
                            className="accent-[#FF6B00]"
                          />
                          <span>{isHi ? 'तुलना' : 'Compare'}</span>
                        </label>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {ac.approvalStatus === 'APPROVED' && ac.admissionOpen && (
                          <button
                            type="button"
                            onClick={() => setTrialAcademy(ac)}
                            className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1 px-2.5 rounded-lg bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-[11px] font-bold shadow-sm shadow-orange-600/20 active:scale-[.97] transition-all"
                          >
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{isHi ? 'ट्रायल बुक करें' : 'Book Trial'}</span>
                          </button>
                        )}
                        <Link
                          to={`/academies/${ac.id}`}
                          className={`min-h-[34px] inline-flex items-center justify-center px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold active:scale-[.97] transition-all ${
                            ac.approvalStatus === 'APPROVED' && ac.admissionOpen
                              ? 'shrink-0'
                              : 'flex-1'
                          }`}
                        >
                          {isHi ? 'विवरण' : 'Details'}
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold disabled:opacity-40 active:scale-[.97] transition-all"
              >
                {isHi ? 'पिछला' : 'Previous'}
              </button>
              <span className="text-xs font-semibold text-slate-600 tabular-nums">
                {isHi ? `पृष्ठ ${page} / ${totalPages}` : `Page ${page} of ${totalPages}`}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold disabled:opacity-40 active:scale-[.97] transition-all"
              >
                {isHi ? 'अगला' : 'Next'}
              </button>
            </div>
          )}
        </>
      )}

      {/* Compare Modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title={isHi ? 'स्पोर्ट्स अकादमियों की तुलना करें' : 'Compare Sports Academies'}
        subtitle={
          isHi
            ? 'प्रोग्राम, फीस, हॉस्टल और सुविधाओं की साथ-साथ तुलना'
            : 'Side-by-side overview of programs, fees, hostel & facilities'
        }
        maxWidthClass="max-w-4xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 pr-4 text-xs font-bold uppercase text-slate-500">
                  {isHi ? 'विवरण' : 'Attribute'}
                </th>
                {compareAcademies.map((ac) => (
                  <th
                    key={ac.id}
                    className="text-left py-2 px-3 font-bold text-slate-900 min-w-[180px]"
                  >
                    {ac.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">
                  {isHi ? 'स्थान' : 'Location'}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3">
                    {ac.city}, {ac.state}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">
                  {isHi ? 'प्रवेश' : 'Admissions'}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3 font-semibold">
                    {ac.admissionOpen ? (isHi ? 'खुले' : 'Open') : isHi ? 'बंद' : 'Closed'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">
                  {isHi ? 'खेल' : 'Sports'}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3">
                    {ac.sports?.map((s) => s.sportName).join(', ') || (isHi ? 'सामान्य' : 'General')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">
                  {isHi ? 'फीस सारांश' : 'Fee Summary'}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3 font-bold">
                    {formatAcademyFeeSummary(ac, isHi)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">
                  {isHi ? 'हॉस्टल' : 'Hostel'}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3">
                    {ac.facilities?.hostelAvailable
                      ? `${isHi ? 'हाँ' : 'Yes'}${
                          ac.hostelDetails?.hostelFee ? ` (₹${ac.hostelDetails.hostelFee})` : ''
                        }`
                      : isHi
                        ? 'नहीं'
                        : 'No'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">
                  {isHi ? 'कोच सूचीबद्ध' : 'Coaches Listed'}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3 tabular-nums">
                    {ac.coaches?.length || 0}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">
                  {isHi ? 'सुविधाएं' : 'Facilities'}
                </td>
                {compareAcademies.map((ac) => {
                  const facs = FACILITY_FILTERS.filter(
                    (f) => (ac.facilities as any)?.[f.key]
                  ).map((f) => (isHi ? f.labelHi : f.label));
                  return (
                    <td key={ac.id} className="py-2.5 px-3">
                      {facs.join(', ') || (isHi ? 'मानक ग्राउंड' : 'Standard Ground')}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600">
                  {isHi ? 'अगला कदम' : 'Trial'}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-3 px-3">
                    {ac.approvalStatus === 'APPROVED' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCompareOpen(false);
                          setTrialAcademy(ac);
                        }}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold active:scale-[.97] transition-all"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{isHi ? 'ट्रायल बुक करें' : 'Book Trial'}</span>
                      </button>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>

      {/* Share + QR Modal */}
      <Modal
        open={Boolean(shareAcademy)}
        onClose={() => setShareAcademy(null)}
        title={
          shareAcademy
            ? isHi
              ? `${shareAcademy.name} शेयर करें`
              : `Share ${shareAcademy.name}`
            : isHi
              ? 'अकादमी शेयर करें'
              : 'Share Academy'
        }
        subtitle={
          isHi
            ? 'QR स्कैन करें या सत्यापित अकादमी लिंक शेयर करें'
            : 'Scan QR or share direct verified academy listing'
        }
        maxWidthClass="max-w-md"
      >
        {shareAcademy && (
          <div className="space-y-4 text-center">
            {shareQrUrl && (
              <img
                src={shareQrUrl}
                alt="Academy QR Code"
                className="w-48 h-48 mx-auto rounded-xl border border-slate-200"
              />
            )}
            <p className="text-xs text-slate-500 break-all">{buildAcademyUrl(shareAcademy.id)}</p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(buildAcademyUrl(shareAcademy.id));
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-2 active:scale-[.97] transition-all"
              >
                {copiedLink ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>
                  {copiedLink
                    ? isHi
                      ? 'लिंक कॉपी हुआ!'
                      : 'Link Copied!'
                    : isHi
                      ? 'अकादमी लिंक कॉपी करें'
                      : 'Copy Academy Link'}
                </span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Check out ${shareAcademy.name} (${shareAcademy.city}, ${shareAcademy.state}) on MaidanLive: ${buildAcademyUrl(
                    shareAcademy.id
                  )}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center active:scale-[.97] transition-all"
              >
                {isHi ? 'WhatsApp पर शेयर करें' : 'Share on WhatsApp'}
              </a>
            </div>
          </div>
        )}
      </Modal>

      <BookTrialModal
        open={Boolean(trialAcademy)}
        academy={trialAcademy}
        onClose={() => setTrialAcademy(null)}
        onBooked={(thread) => {
          setTrialNotice(
            isHi
              ? `${thread.academyName} को ट्रायल अनुरोध भेजा गया। उत्तर के लिए मेरा अकादमी इनबॉक्स देखें।`
              : `Trial request sent to ${thread.academyName}. Track confirmation inside My Academy > Enquiries.`
          );
          void qc.invalidateQueries({ queryKey: queryKeys.myEnquiries(customerScope) });
        }}
      />
    </div>
  );
}
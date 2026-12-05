import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  BedDouble,
  Bookmark,
  Building2,
  Check,
  Copy,
  Filter,
  GitCompare,
  IndianRupee,
  MapPin,
  Plus,
  Search,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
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
import {
  getPreferredCity,
  matchesPreferredCity,
  onPreferredCityChange,
  setPreferredCity,
  sortNearMeFirst,
} from '../../utils/locationPref.ts';

const FACILITY_FILTERS = [
  { key: 'gymFitnessArea', label: 'Gym' },
  { key: 'indoorTrainingArea', label: 'Indoor' },
  { key: 'outdoorGround', label: 'Outdoor Ground' },
  { key: 'swimmingPool', label: 'Pool' },
  { key: 'medicalFirstAid', label: 'Medical Aid' },
  { key: 'transportAvailable', label: 'Transport' },
  { key: 'foodAvailable', label: 'Mess / Food' },
  { key: 'equipmentProvided', label: 'Equipment' },
];

function formatAcademyFeeSummary(ac: AcademyData): string {
  const customSports = (ac.sports || []).filter(
    (sp) =>
      sp &&
      (sp.feeMode === 'exact' || sp.feeMode === 'starting') &&
      (sp.monthlyFee !== null && sp.monthlyFee !== undefined
        ? true
        : sp.annualFee !== null && sp.annualFee !== undefined)
  );
  const f = ac.feeDetails;
  if ((!f || f.feeDisplayMode === 'contact') && customSports.length > 0) {
    const minMonthly = customSports
      .map((s) => s.monthlyFee)
      .filter((v): v is number => typeof v === 'number' && v >= 0);
    if (minMonthly.length > 0) {
      return `From ₹${Math.min(...minMonthly).toLocaleString('en-IN')}/mo`;
    }
    const minAnnual = customSports
      .map((s) => s.annualFee)
      .filter((v): v is number => typeof v === 'number' && v >= 0);
    if (minAnnual.length > 0) {
      return `From ₹${Math.min(...minAnnual).toLocaleString('en-IN')}/yr`;
    }
  }
  if (!f || f.feeDisplayMode === 'contact') return 'Contact for Fees';
  const suffix = customSports.length > 0 ? ' (Game-wise)' : '';
  if (f.monthlyFee !== null && f.monthlyFee !== undefined) {
    return `${f.feeDisplayMode === 'starting' ? 'From ' : ''}₹${f.monthlyFee.toLocaleString('en-IN')}/mo${suffix}`;
  }
  if (f.annualFee !== null && f.annualFee !== undefined) {
    return `${f.feeDisplayMode === 'starting' ? 'From ' : ''}₹${f.annualFee.toLocaleString('en-IN')}/yr${suffix}`;
  }
  return 'Contact for Fees';
}

export function AcademyDirectoryPage() {
  const isOnline = useOnlineStatus();
  const { customerUser } = useAuth();
  const { customerScope } = useViewerScope();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [savedOnly, setSavedOnly] = useState(false);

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
  const [preferredCity, setPreferredCityState] = useState<string>(() => getPreferredCity());

  useEffect(() => {
    return onPreferredCityChange((next) => setPreferredCityState(next));
  }, []);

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
    page,
    limit: 18,
  });

  const academies = academiesQuery.data?.academies || [];
  const total = academiesQuery.data?.total || 0;
  const totalPages = academiesQuery.data?.totalPages || 1;
  const loading = academiesQuery.isPending && !academiesQuery.data;
  const error =
    mutationError ||
    (academiesQuery.isError
      ? extractApiError(academiesQuery.error, 'Unable to load sports academies.')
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

  const displayedAcademies = useMemo(() => {
    const base = !savedOnly ? academies : academies.filter((ac) => bookmarkedIds.includes(ac.id));
    return sortNearMeFirst(base, (ac) => `${ac.city || ''} ${ac.state || ''}`, preferredCity);
  }, [academies, savedOnly, bookmarkedIds, preferredCity]);

  const compareAcademies = useMemo(
    () => academies.filter((a) => compareIds.includes(a.id)),
    [academies, compareIds]
  );

  const handleToggleBookmark = async (academyId: string) => {
    if (!customerUser) {
      setMutationError('Please sign in to bookmark academies.');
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
    } catch (err) {
      setMutationError(extractApiError(err, 'Unable to update bookmark.'));
    }
  };

  const toggleCompare = (academyId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(academyId)) return prev.filter((id) => id !== academyId);
      if (prev.length >= 3) {
        setError('You can compare up to 3 academies at a time.');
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
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      {/* Header + CTAs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Sports Academy Directory
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Verified sports academies across India — filter by sport, hostel, batches, facilities, and enquire directly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {ownedSummary.ownedCount > 0 && (
            <Link
              to="/my-academy"
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold whitespace-nowrap shadow-sm"
            >
              <Building2 className="w-4 h-4" />
              <span>My Academy</span>
              {ownedSummary.unreadEnquiries > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-white text-emerald-800 text-[11px] font-bold tabular-nums">
                  {ownedSummary.unreadEnquiries}
                </span>
              )}
            </Link>
          )}
          <Link
            to="/academies/register"
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold whitespace-nowrap shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Register Sports Academy</span>
          </Link>
        </div>
      </div>

      {/* Primary Search + Sort + Filter Trigger */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search academy name, city, or sport..."
              className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <select
            value={sport}
            onChange={(e) => {
              setSport(e.target.value);
              setPage(1);
            }}
            className="min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
          >
            <option value="">All Sports</option>
            {SPORT_OPTIONS.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as any)}
            className="min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
          >
            <option value="recent">Sort: Recently Added</option>
            <option value="alpha">Sort: Alphabetical (A–Z)</option>
            <option value="location">Sort: Location (City)</option>
          </select>

          <button
            type="button"
            aria-pressed={showFilters}
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-lg border text-sm font-semibold whitespace-nowrap transition-colors ${
              showFilters
                ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-xs'
                : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>More Filters</span>
          </button>

          {customerUser && (
            <button
              type="button"
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-lg border text-sm font-semibold whitespace-nowrap transition-colors ${
                savedOnly
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>Saved ({bookmarkedIds.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const targetCity = preferredCity || customerUser?.city?.trim() || '';
              if (!targetCity) {
                setShowFilters(true);
                return;
              }
              if (city.trim().toLowerCase() === targetCity.toLowerCase()) {
                setCity('');
              } else {
                setCity(targetCity);
              }
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-lg border text-sm font-semibold whitespace-nowrap transition-colors ${
              preferredCity && city.trim().toLowerCase() === preferredCity.toLowerCase()
                ? 'bg-emerald-600 text-white border-emerald-600'
                : preferredCity
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>{preferredCity ? `Near Me: ${preferredCity}` : 'Near Me'}</span>
          </button>
        </div>

        {/* Expanded Filter Matrix */}
        {showFilters && (
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <input
                type="text"
                value={city}
                onChange={(e) => {
                  const val = e.target.value;
                  setCity(val);
                  if (val.trim()) setPreferredCity(val.trim());
                  setPage(1);
                }}
                placeholder="City (e.g., Pune)"
                className="min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="State (e.g., Haryana)"
                className="min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={genderBatch}
                onChange={(e) => setGenderBatch(e.target.value)}
                className="min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="">All Gender Batches</option>
                <option value="Boys">Boys</option>
                <option value="Girls">Girls</option>
              </select>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="">All Skill Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <input
                type="text"
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
                placeholder="Age Group (e.g., U-16)"
                className="min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                value={maxFee}
                onChange={(e) => setMaxFee(e.target.value)}
                placeholder="Max Monthly Fee (₹)"
                className="min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
              />
              <label className="flex items-center gap-2 text-sm text-slate-700 font-medium px-2">
                <input
                  type="checkbox"
                  checked={hostelOnly}
                  onChange={(e) => setHostelOnly(e.target.checked)}
                />
                <span>Hostel Available</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 font-medium px-2">
                <input
                  type="checkbox"
                  checked={admissionOpenOnly}
                  onChange={(e) => setAdmissionOpenOnly(e.target.checked)}
                />
                <span>Admissions Open Only</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 mr-1 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                Facilities:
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
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {fac.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto text-xs font-semibold text-red-600 hover:text-red-700"
              >
                Reset All Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Compare Bar */}
      {compareIds.length > 0 && (
        <div className="bg-slate-900 text-white rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2 text-sm">
            <GitCompare className="w-4 h-4 text-emerald-400" />
            <span>
              <strong>{compareIds.length}</strong> of 3 academies selected to compare side-by-side
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={compareIds.length < 2}
              onClick={() => setCompareOpen(true)}
              className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold disabled:opacity-50"
            >
              Compare Now ({compareIds.length})
            </button>
          </div>
        </div>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

      {/* Directory Grid */}
      {loading ? (
        <CardGridSkeleton count={6} />
      ) : !isOnline && displayedAcademies.length === 0 ? (
        <OfflineState onRetry={() => setPage((p) => p)} />
      ) : error && displayedAcademies.length === 0 ? (
        <ErrorState message={error} onRetry={() => setPage((p) => p)} />
      ) : displayedAcademies.length === 0 ? (
        <EmptyState
          variant="teams"
          icon={<Building2 className="w-6 h-6" />}
          title="No verified academies found"
          description="Try broadening your location/sport filters or register your sports academy."
          action={
            <Link
              to="/academies/register"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#DC4C04]"
            >
              <Plus className="w-4 h-4" />
              Register Sports Academy
            </Link>
          }
        />
      ) : (
        <>
          <div className="text-xs text-slate-500 font-medium">
            Showing <span className="font-bold text-slate-800 tabular-nums">{displayedAcademies.length}</span> of{' '}
            <span className="tabular-nums">{total}</span> verified sports academies
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedAcademies.map((ac) => {
              const coverSrc = resolveApiMediaUrl(
                ac.coverImageUrl || ac.images?.[0]?.url || ac.logoUrl || ''
              );
              const isBookmarked = bookmarkedIds.includes(ac.id);
              const isCompared = compareIds.includes(ac.id);

              return (
                <article
                  key={ac.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-emerald-500 hover:shadow-md transition-all"
                >
                  <Link to={`/academies/${ac.id}`} className="relative block h-44 bg-[#111827] overflow-hidden">
                    <ImagePlaceholder
                      src={coverSrc}
                      alt={ac.name}
                      variant="tournament"
                      className="w-full h-full"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-sm ${
                          ac.admissionOpen
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-900/85 text-slate-200'
                        }`}
                      >
                        {ac.admissionOpen ? 'Admission Open' : 'Admission Closed'}
                      </span>
                      {ac.facilities?.hostelAvailable && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-600 text-white text-[11px] font-bold shadow-sm">
                          <BedDouble className="w-3 h-3" />
                          Hostel
                        </span>
                      )}
                    </div>
                  </Link>

                  <div className="p-4 flex-1 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <Link to={`/academies/${ac.id}`} className="block min-w-0">
                          <h2 className="font-display text-lg font-bold text-slate-900 truncate hover:text-emerald-700">
                            {ac.name}
                          </h2>
                        </Link>
                        <a
                          href={buildAcademyMapUrl(ac)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open location in Google Maps"
                          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#EA580C] hover:underline mt-0.5 max-w-full truncate"
                        >
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">
                            {[ac.city, ac.state].filter(Boolean).join(', ')}
                          </span>
                          {preferredCity &&
                            matchesPreferredCity(`${ac.city || ''} ${ac.state || ''}`, preferredCity) && (
                              <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold shrink-0">
                                Near You
                              </span>
                            )}
                        </a>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleBookmark(ac.id)}
                          aria-label="Bookmark academy"
                          className={`p-2 rounded-lg border transition-colors ${
                            isBookmarked
                              ? 'bg-amber-50 border-amber-300 text-amber-600'
                              : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCopiedLink(false);
                            setShareAcademy(ac);
                          }}
                          aria-label="Share academy"
                          className="p-2 rounded-lg border bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Sports Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      {(ac.sports || []).slice(0, 4).map((sp, i) => (
                        <span
                          key={`${ac.id}-sp-${i}`}
                          className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium"
                        >
                          {sp.sportName}
                        </span>
                      ))}
                      {(ac.sports || []).length === 0 && (
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-xs">
                          Multi-Sport Training
                        </span>
                      )}
                    </div>

                    <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-800 tabular-nums">
                        <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                        {formatAcademyFeeSummary(ac)}
                      </span>

                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1 text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isCompared}
                            onChange={() => toggleCompare(ac.id)}
                          />
                          <span>Compare</span>
                        </label>
                        <Link
                          to={`/academies/${ac.id}`}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold"
                        >
                          Details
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
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm font-medium text-slate-600 tabular-nums">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* Side-by-Side Comparison Modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Compare Sports Academies"
        subtitle="Side-by-side overview of programs, fees, hostel & facilities"
        maxWidthClass="max-w-4xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 pr-4 text-xs font-bold uppercase text-slate-500">Attribute</th>
                {compareAcademies.map((ac) => (
                  <th key={ac.id} className="text-left py-2 px-3 font-bold text-slate-900 min-w-[180px]">
                    {ac.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">Location</td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3">{ac.city}, {ac.state}</td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">Admissions</td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3 font-semibold">
                    {ac.admissionOpen ? 'Open' : 'Closed'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">Sports</td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3">
                    {ac.sports?.map((s) => s.sportName).join(', ') || 'General'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">Fee Summary</td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3 font-bold">{formatAcademyFeeSummary(ac)}</td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">Hostel</td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3">
                    {ac.facilities?.hostelAvailable
                      ? `Yes${ac.hostelDetails?.hostelFee ? ` (₹${ac.hostelDetails.hostelFee})` : ''}`
                      : 'No'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">Coaches Listed</td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3 tabular-nums">{ac.coaches?.length || 0}</td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">Facilities</td>
                {compareAcademies.map((ac) => {
                  const facs = FACILITY_FILTERS.filter(
                    (f) => (ac.facilities as any)?.[f.key]
                  ).map((f) => f.label);
                  return (
                    <td key={ac.id} className="py-2.5 px-3">
                      {facs.join(', ') || 'Standard Ground'}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>

      {/* Quick Share + QR Modal */}
      <Modal
        open={Boolean(shareAcademy)}
        onClose={() => setShareAcademy(null)}
        title={shareAcademy ? `Share ${shareAcademy.name}` : 'Share Academy'}
        subtitle="Scan QR or share direct verified academy listing"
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
                className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedLink ? 'Link Copied!' : 'Copy Academy Link'}</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Check out ${shareAcademy.name} (${shareAcademy.city}, ${shareAcademy.state}) on MaidanLive: ${buildAcademyUrl(shareAcademy.id)}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center justify-center"
              >
                Share on WhatsApp
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

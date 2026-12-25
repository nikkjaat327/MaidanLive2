import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import QRCode from "qrcode";
import {
  ArrowRight,
  BadgeCheck,
  BedDouble,
  Bookmark,
  Building2,
  Bus,
  Calendar,
  Check,
  ClipboardList,
  Copy,
  Dumbbell,
  Filter,
  GitCompare,
  GraduationCap,
  HeartPulse,
  Home,
  IndianRupee,
  MapPin,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Trees,
  Users,
  Utensils,
  Waves,
  X,
} from "lucide-react";
import academiesBuildingHero from "../../assets/images/academies_building_hero_1797838148771.jpg";
import { BookTrialModal } from "../../components/academies/BookTrialModal.tsx";
import { useQueryClient } from "@tanstack/react-query";
import { AcademyData } from "../../types/index.ts";
import { academyService } from "../../services/academies/academyService.ts";
import {
  extractApiError,
  resolveApiMediaUrl,
} from "../../services/api/httpClient.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import { SPORT_OPTIONS } from "../../constants/sports.ts";
import { buildAcademyUrl } from "../../utils/shareUrl.ts";
import { buildAcademyMapUrl } from "../../utils/mapLink.ts";
import { queryKeys } from "../../cache/queryKeys.ts";
import { useViewerScope } from "../../hooks/queries/useAuthScope.ts";
import {
  useAcademiesListQuery,
  useAcademyBookmarksQuery,
  useMyAcademiesQuery,
  useMyAcademySummaryQuery,
} from "../../hooks/queries/useEngagementQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import { CardGridSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { EmptyState } from "../../components/common/EmptyState.tsx";
import { ErrorState } from "../../components/common/ErrorState.tsx";
import { OfflineState } from "../../components/common/OfflineState.tsx";
import { ImagePlaceholder } from "../../components/common/ImagePlaceholder.tsx";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { Modal } from "../../components/common/Modal.tsx";
import { renderCardSportGlyph } from "../../components/home/homeHelpers.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import { formatDistanceKm } from "../../utils/geoDistance.ts";
import {
  isNearMeActivePref,
  matchesPreferredCity,
  setPreferredCity,
  useNearMePreference,
  useNearMeRanked,
} from "../../utils/locationPref.ts";
import { useUndoToast } from "../../context/UndoToastContext.tsx";
import { useLanguage } from "../../context/LanguageContext.tsx";
import { useCustomerTheme } from "../../context/CustomerThemeContext.tsx";

const FACILITY_FILTERS = [
  { key: "gymFitnessArea", label: "Gym", labelHi: "जिम", icon: Dumbbell },
  {
    key: "indoorTrainingArea",
    label: "Indoor",
    labelHi: "इंडोर हॉल",
    icon: Home,
  },
  {
    key: "outdoorGround",
    label: "Outdoor Ground",
    shortLabel: "Ground",
    labelHi: "ग्राउंड",
    icon: Trees,
  },
  { key: "swimmingPool", label: "Pool", labelHi: "पूल", icon: Waves },
  {
    key: "medicalFirstAid",
    label: "Medical Aid",
    shortLabel: "Medical",
    labelHi: "मेडिकल",
    icon: HeartPulse,
  },
  {
    key: "transportAvailable",
    label: "Transport",
    labelHi: "परिवहन",
    icon: Bus,
  },
  {
    key: "foodAvailable",
    label: "Mess / Food",
    shortLabel: "Mess",
    labelHi: "मेस",
    icon: Utensils,
  },
  {
    key: "equipmentProvided",
    label: "Equipment",
    labelHi: "उपकरण",
    icon: Shield,
  },
];

function formatAcademyFeeSummary(ac: AcademyData, isHi = false): string {
  const customSports = (ac.sports || []).filter(
    (sp) =>
      sp &&
      (sp.feeMode === "exact" || sp.feeMode === "starting") &&
      (sp.monthlyFee !== null && sp.monthlyFee !== undefined
        ? true
        : sp.annualFee !== null && sp.annualFee !== undefined),
  );
  const f = ac.feeDetails;
  const fromPrefix = isHi ? "शुरुआत " : "From ";
  const moUnit = isHi ? "/माह" : "/mo";
  const yrUnit = isHi ? "/वर्ष" : "/yr";
  const contactText = isHi ? "फीस के लिए संपर्क करें" : "Contact for Fees";
  if ((!f || f.feeDisplayMode === "contact") && customSports.length > 0) {
    const minMonthly = customSports
      .map((s) => s.monthlyFee)
      .filter((v): v is number => typeof v === "number" && v >= 0);
    if (minMonthly.length > 0) {
      return `${fromPrefix}₹${Math.min(...minMonthly).toLocaleString("en-IN")}${moUnit}`;
    }
    const minAnnual = customSports
      .map((s) => s.annualFee)
      .filter((v): v is number => typeof v === "number" && v >= 0);
    if (minAnnual.length > 0) {
      return `${fromPrefix}₹${Math.min(...minAnnual).toLocaleString("en-IN")}${yrUnit}`;
    }
  }
  if (!f || f.feeDisplayMode === "contact") return contactText;
  const suffix =
    customSports.length > 0 ? (isHi ? " (खेल अनुसार)" : " (Game-wise)") : "";
  if (f.monthlyFee !== null && f.monthlyFee !== undefined) {
    return `${f.feeDisplayMode === "starting" ? fromPrefix : ""}₹${f.monthlyFee.toLocaleString("en-IN")}${moUnit}${suffix}`;
  }
  if (f.annualFee !== null && f.annualFee !== undefined) {
    return `${f.feeDisplayMode === "starting" ? fromPrefix : ""}₹${f.annualFee.toLocaleString("en-IN")}${yrUnit}${suffix}`;
  }
  return contactText;
}

export function AcademyDirectoryPage() {
  const { language } = useLanguage();
  const isHi = language === "hi";
  const { isDarkArena } = useCustomerTheme();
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
  const [search, setSearch] = useState("");
  const [sport, setSport] = useState("");
  const [city, setCity] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [hostelOnly, setHostelOnly] = useState(false);
  const [admissionOpenOnly, setAdmissionOpenOnly] = useState(false);
  const [genderBatch, setGenderBatch] = useState("");
  const [ageGroup, setAgeGroup] = useState("");
  const [level, setLevel] = useState("");
  const [maxFee, setMaxFee] = useState("");
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [sort, setSort] = useState<"recent" | "alpha" | "location">("recent");
  const nearMePref = useNearMePreference();
  const isNearMeActive = isNearMeActivePref(nearMePref);

  // Compare & Share Modals
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [shareAcademy, setShareAcademy] = useState<AcademyData | null>(null);
  const [shareQrUrl, setShareQrUrl] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  const summaryQuery = useMyAcademySummaryQuery(Boolean(customerUser));
  const myAcademiesQuery = useMyAcademiesQuery(Boolean(customerUser));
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
          isHi
            ? "स्पोर्ट्स अकादमियां लोड नहीं हो सकीं।"
            : "Unable to load sports academies.",
        )
      : null);
  const setError = setMutationError;

  const ownedSummary = {
    ownedCount: customerUser ? summaryQuery.data?.ownedCount || 0 : 0,
    unreadEnquiries: customerUser
      ? summaryQuery.data?.unreadEnquiries || 0
      : 0,
  };
  const myAcademies = customerUser ? myAcademiesQuery.data || [] : [];
  const bookmarkedIds = customerUser ? bookmarksQuery.data || [] : [];

  useScrollRestoration(`academies:${sort}:${sport}:${page}`, {
    ready: !loading,
  });

  useEffect(() => {
    if (!shareAcademy) {
      setShareQrUrl("");
      return;
    }
    const url = buildAcademyUrl(shareAcademy.id);
    QRCode.toDataURL(url, { width: 240, margin: 1 })
      .then((img) => setShareQrUrl(img))
      .catch(() => setShareQrUrl(""));
  }, [shareAcademy]);

  const baseAcademies = useMemo(
    () =>
      !savedOnly
        ? academies
        : academies.filter((ac) => bookmarkedIds.includes(ac.id)),
    [academies, savedOnly, bookmarkedIds],
  );

  const displayedEntries = useNearMeRanked(
    baseAcademies,
    nearMePref,
    (ac) => ({
      lat: ac.latitude ?? null,
      lng: ac.longitude ?? null,
      googleMapsUrl: ac.googleMapsUrl ?? null,
      locationText: [ac.city, ac.state].filter(Boolean).join(", "),
    }),
  ).ranked;

  const compareAcademies = useMemo(
    () => academies.filter((a) => compareIds.includes(a.id)),
    [academies, compareIds],
  );

  const activeFilterCount =
    [
      sport,
      city.trim(),
      stateFilter.trim(),
      genderBatch,
      ageGroup.trim(),
      level,
      maxFee.trim(),
      hostelOnly ? "1" : "",
      admissionOpenOnly ? "1" : "",
      savedOnly ? "1" : "",
    ].filter(Boolean).length + selectedFacilities.length;

  const handleToggleBookmark = async (academyId: string) => {
    if (!customerUser) {
      setMutationError(
        isHi
          ? "अकादमियों को बुकमार्क करने के लिए साइन इन करें।"
          : "Please sign in to bookmark academies.",
      );
      return;
    }
    try {
      setMutationError(null);
      const res = await academyService.toggleBookmark(academyId);
      qc.setQueryData<string[]>(
        queryKeys.academyBookmarks(customerScope),
        (prev = []) =>
          res.bookmarked
            ? Array.from(new Set([...prev, academyId]))
            : prev.filter((id) => id !== academyId),
      );
      void qc.invalidateQueries({ queryKey: ['savedHub'] });
      if (!res.bookmarked) {
        showUndoToast({
          message: isHi
            ? "अकादमी बुकमार्क हटाया गया।"
            : "Removed academy bookmark.",
          onUndo: async () => {
            await handleToggleBookmark(academyId);
          },
        });
      }
    } catch (err) {
      setMutationError(
        extractApiError(
          err,
          isHi
            ? "बुकमार्क अपडेट नहीं हो सका।"
            : "Unable to update bookmark.",
        ),
      );
    }
  };

  const toggleCompare = (academyId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(academyId))
        return prev.filter((id) => id !== academyId);
      if (prev.length >= 3) {
        setError(
          isHi
            ? "आप एक साथ अधिकतम 3 अकादमियों की तुलना कर सकते हैं।"
            : "You can compare up to 3 academies at a time.",
        );
        return prev;
      }
      return [...prev, academyId];
    });
  };

  const clearFilters = () => {
    setSearch("");
    setSport("");
    setCity("");
    setStateFilter("");
    setHostelOnly(false);
    setAdmissionOpenOnly(false);
    setGenderBatch("");
    setAgeGroup("");
    setLevel("");
    setMaxFee("");
    setSelectedFacilities([]);
    setSavedOnly(false);
    setPage(1);
  };

  const inputSurface = isDarkArena
    ? "bg-[#0F172A] border-white/15 text-slate-100 placeholder:text-slate-400"
    : "bg-white border-slate-200 text-slate-800 placeholder:text-slate-400";

  return (
    <div className="relative w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2 sm:pt-3 pb-24 space-y-4 sm:space-y-5">
      {/* HERO BANNER */}
      <section className="relative -mx-3 sm:mx-0 sm:rounded-2xl overflow-hidden bg-[#0B1020] min-h-[215px] sm:min-h-[245px] flex items-center shadow-lg">
        <img
          src={academiesBuildingHero}
          alt={
            isHi
              ? "MaidanLive Academy भवन"
              : "MaidanLive Academy training campus building"
          }
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right sm:object-[78%_42%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(90deg, rgba(11,16,32,0.97) 0%, rgba(11,16,32,0.90) 38%, rgba(11,16,32,0.48) 62%, rgba(11,16,32,0.08) 100%)",
          }}
        />

        <div className="relative z-10 w-full p-4 sm:p-7 space-y-2.5 sm:space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="max-w-lg space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                <Building2 className="w-3.5 h-3.5" />
                <span>{isHi ? "प्रशिक्षण केंद्र" : "Training Centers"}</span>
              </div>

              <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.1] text-balance">
                {isHi ? (
                  <>
                    स्पोर्ट्स अकादमी{" "}
                    <span className="text-[#FF6B00]">निर्देशिका</span>
                  </>
                ) : (
                  <>
                    Sports Academy{" "}
                    <span className="text-[#FF6B00]">Directory</span>
                  </>
                )}
              </h1>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xs sm:max-w-md">
                {isHi
                  ? "भारत भर की सत्यापित खेल अकादमियां — खेल, हॉस्टल, बैच और सुविधाओं के आधार पर खोजें व सीधे पूछताछ करें।"
                  : "Verified sports academies across India — filter by sport, hostel, batches, facilities, and enquire directly."}
              </p>
            </div>

            {ownedSummary.ownedCount > 0 && myAcademies.length === 0 && (
              <Link
                to="/my-academy"
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-600/25 whitespace-nowrap shrink-0 active:scale-95 transition-all"
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span>{isHi ? "मेरी अकादमी" : "My Academy"}</span>
                {ownedSummary.unreadEnquiries > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-white text-emerald-800 text-[10px] font-bold tabular-nums leading-none">
                    {ownedSummary.unreadEnquiries}
                  </span>
                )}
              </Link>
            )}
          </div>

          {/* 4 Glassmorphic Highlight Badges */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-1 max-w-xl">
            <div className="rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-white/15 px-2.5 py-2 inline-flex items-center gap-2 text-[11px] font-bold text-white min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#FF8A33] shrink-0" />
              <span className="truncate">{isHi ? "सत्यापित" : "Verified"}</span>
            </div>
            <div className="rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-white/15 px-2.5 py-2 inline-flex items-center gap-2 text-[11px] font-bold text-white min-w-0">
              <GraduationCap className="w-4 h-4 text-[#FF8A33] shrink-0" />
              <span className="truncate leading-tight">
                {isHi ? "प्रो प्रशिक्षण" : "Professional Training"}
              </span>
            </div>
            <div className="rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-white/15 px-2.5 py-2 inline-flex items-center gap-2 text-[11px] font-bold text-white min-w-0">
              <BedDouble className="w-4 h-4 text-[#FF8A33] shrink-0" />
              <span className="truncate leading-tight">
                {isHi ? "हॉस्टल सुविधा" : "Hostel Facility"}
              </span>
            </div>
            <div className="rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-white/15 px-2.5 py-2 inline-flex items-center gap-2 text-[11px] font-bold text-white min-w-0">
              <Users className="w-4 h-4 text-[#FF8A33] shrink-0" />
              <span className="truncate leading-tight">
                {isHi ? "प्रमाणित कोच" : "Certified Coaches"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* MY ACADEMY / MY ACADEMIES TOP SECTION */}
      {myAcademies.length > 0 && (
        <section
          aria-label={isHi ? "मेरी अकादमी" : "My Academy"}
          className={`rounded-3xl border overflow-hidden shadow-sm ${
            isDarkArena
              ? "bg-[#111827] border-[#FF6B00]/35"
              : "bg-white border-slate-200/90"
          }`}
        >
          {/* Dark Navy Command Header matching Team Command Center */}
          <div className="bg-gradient-to-r from-[#0B1020] via-[#0F172A] to-[#172036] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/20 border border-[#FF6B00]/35 text-[#FF8A33] flex items-center justify-center shrink-0">
                <Building2 className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base sm:text-lg font-extrabold text-white leading-tight truncate">
                  {myAcademies.length === 1
                    ? isHi
                      ? "मेरी अकादमी"
                      : "My Academy"
                    : isHi
                    ? `मेरी अकादमियां (${myAcademies.length})`
                    : `My Academies (${myAcademies.length})`}
                </h2>
                <p className="text-[11px] text-slate-300 truncate">
                  {isHi
                    ? "अपनी अकादमी, बैच और पूछताछ प्रबंधित करें"
                    : "Manage your academy profile, batches & enquiries"}
                </p>
              </div>
            </div>

            <Link
              to="/my-academy"
              className="min-h-[34px] px-3.5 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition active:scale-95"
            >
              <span>{isHi ? "डैशबोर्ड" : "Dashboard"}</span>
              {ownedSummary.unreadEnquiries > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#FF6B00] text-white text-[10px] font-extrabold tabular-nums leading-none">
                  {ownedSummary.unreadEnquiries}
                </span>
              )}
              <ArrowRight className="w-3.5 h-3.5 text-[#FF8A33]" />
            </Link>
          </div>

          <div
            className={`p-3.5 sm:p-4 grid gap-3 ${
              myAcademies.length > 1 ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
            }`}
          >
            {myAcademies.map((ac) => {
              const coverSrc = resolveApiMediaUrl(
                ac.coverImageUrl || ac.images?.[0]?.url || ac.logoUrl || "",
              );
              const isApproved = ac.approvalStatus === "APPROVED";
              const isRejected =
                ac.approvalStatus === "REJECTED" ||
                ac.approvalStatus === "SUSPENDED";
              const statusLabel = isHi
                ? isApproved
                  ? "सत्यापित"
                  : isRejected
                  ? ac.approvalStatus.replace(/_/g, " ")
                  : "समीक्षाधीन"
                : ac.approvalStatus.replace(/_/g, " ");

              return (
                <article
                  key={ac.id}
                  className={`rounded-2xl border p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center gap-3 transition ${
                    isDarkArena
                      ? "bg-white/[0.03] border-white/10 hover:border-[#FF6B00]/50"
                      : "bg-slate-50/80 border-slate-200/80 hover:border-[#FF6B00]/45"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <Link
                      to={isApproved ? `/academies/${ac.id}` : "/my-academy"}
                      className={`w-[72px] h-[72px] sm:w-[80px] sm:h-[80px] rounded-xl overflow-hidden border bg-[#0B1020] shrink-0 ${
                        isDarkArena ? "border-white/10" : "border-slate-200/70"
                      }`}
                    >
                      <ImagePlaceholder
                        src={coverSrc}
                        alt={ac.name}
                        variant="tournament"
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h3
                          className={`font-display text-[15px] sm:text-base font-extrabold truncate ${
                            isDarkArena ? "text-white" : "text-[#0B172F]"
                          }`}
                        >
                          {ac.name}
                        </h3>
                        {isApproved && (
                          <BadgeCheck className="w-4 h-4 text-[#FF6B00] shrink-0 fill-[#FF6B00]/15" />
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                        <span
                          className={`px-2 py-0.5 rounded-md border uppercase tracking-wide ${
                            isApproved
                              ? isDarkArena
                                ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                                : "bg-emerald-50 border-emerald-200 text-emerald-700"
                              : isRejected
                              ? isDarkArena
                                ? "bg-red-500/15 border-red-400/30 text-red-300"
                                : "bg-red-50 border-red-200 text-red-700"
                              : isDarkArena
                              ? "bg-amber-500/15 border-amber-400/30 text-amber-300"
                              : "bg-amber-50 border-amber-200 text-amber-700"
                          }`}
                        >
                          {statusLabel}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md border ${
                            ac.admissionOpen
                              ? isDarkArena
                                ? "bg-sky-500/15 border-sky-400/30 text-sky-300"
                                : "bg-sky-50 border-sky-200 text-sky-700"
                              : isDarkArena
                              ? "bg-white/5 border-white/10 text-slate-400"
                              : "bg-slate-100 border-slate-200 text-slate-500"
                          }`}
                        >
                          {ac.admissionOpen
                            ? isHi
                              ? "प्रवेश खुले"
                              : "Admissions Open"
                            : isHi
                            ? "प्रवेश बंद"
                            : "Admissions Closed"}
                        </span>
                      </div>

                      <p
                        className={`inline-flex items-center gap-1 text-xs truncate max-w-full ${
                          isDarkArena ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {[ac.city, ac.state].filter(Boolean).join(", ")}
                        </span>
                        {(ac.sports || []).length > 0 && (
                          <span className="shrink-0">
                            · {(ac.sports || []).slice(0, 2).map((s) => s.sportName).join(", ")}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 sm:pl-2">
                    <Link
                      to="/my-academy"
                      className="flex-1 sm:flex-none min-h-[38px] px-4 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm shadow-orange-500/20 transition active:scale-95 whitespace-nowrap"
                    >
                      <span>{isHi ? "प्रबंधित करें" : "Manage"}</span>
                      {myAcademies.length === 1 &&
                        ownedSummary.unreadEnquiries > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-white text-[#EA580C] text-[10px] font-black tabular-nums leading-none">
                            {ownedSummary.unreadEnquiries}
                          </span>
                        )}
                    </Link>
                    {isApproved && (
                      <Link
                        to={`/academies/${ac.id}`}
                        className={`flex-1 sm:flex-none min-h-[38px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 transition active:scale-95 whitespace-nowrap ${
                          isDarkArena
                            ? "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                            : "border-slate-200 bg-white text-slate-700 hover:border-[#FF6B00]/50 hover:text-[#EA580C]"
                        }`}
                      >
                        <span>{isHi ? "देखें" : "View"}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* SEARCH BAR + SOLID ORANGE FILTER BUTTON */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={
              isHi
                ? "अकादमी का नाम, शहर या खेल खोजें..."
                : "Search academy name, city, or sport..."
            }
            aria-label={
              isHi
                ? "अकादमी का नाम, शहर या खेल खोजें"
                : "Search academy name, city, or sport"
            }
            className={`w-full min-h-[44px] pl-10 pr-9 rounded-full border text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${
              isDarkArena
                ? "bg-[#111827] border-white/10 text-white placeholder:text-slate-400"
                : "bg-[#F3F5F8] border-slate-200/80 text-slate-900 placeholder:text-slate-400"
            }`}
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
              aria-label={isHi ? "खोज साफ़ करें" : "Clear search"}
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                isDarkArena
                  ? "text-slate-400 hover:text-white"
                  : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          aria-expanded={showFilters}
          onClick={() => setShowFilters((v) => !v)}
          className="min-h-[44px] px-4 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 shadow-md shadow-orange-600/25 transition-all active:scale-95"
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" />
          <span>{isHi ? "फ़िल्टर" : "Filter"}</span>
          {activeFilterCount > 0 && (
            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[#EA580C] text-[10px] font-extrabold font-mono inline-flex items-center justify-center leading-none">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* INLINE EXPANDABLE FILTER ACADEMIES PANEL */}
      {showFilters && (
        <section
          aria-label={isHi ? "अकादमी फ़िल्टर" : "Filter Academies"}
          className={`rounded-2xl border p-4 sm:p-5 space-y-4 shadow-sm ${
            isDarkArena
              ? "bg-[#111827] border-[#FF6B00]/55 text-slate-100"
              : "bg-white border-[#FF6B00]/50 text-slate-900"
          }`}
        >
          {/* Panel Header */}
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-1.5 font-display text-sm sm:text-base font-extrabold">
              <Filter className="w-4 h-4 text-[#FF6B00]" />
              <span>{isHi ? "अकादमी फ़िल्टर करें" : "Filter Academies"}</span>
            </h2>

            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-bold text-red-500 hover:text-red-600 inline-flex items-center gap-1 transition-colors"
            >
              <span>{isHi ? "सभी हटाएं" : "Clear All"}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 2-Column Filter Matrix */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={sport}
              onChange={(e) => {
                setSport(e.target.value);
                setPage(1);
              }}
              aria-label={isHi ? "खेल चुनें" : "Select sport"}
              className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm font-semibold border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`}
            >
              <option value="">{isHi ? "सभी खेल" : "All Sports"}</option>
              {SPORT_OPTIONS.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as "recent" | "alpha" | "location")
              }
              aria-label={isHi ? "क्रम चुनें" : "Sort academies"}
              className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm font-semibold border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`}
            >
              <option value="recent">
                {isHi ? "हाल ही में जोड़ी गईं" : "Recently Added"}
              </option>
              <option value="alpha">{isHi ? "A–Z क्रम" : "Name (A–Z)"}</option>
              <option value="location">{isHi ? "स्थान" : "Location"}</option>
            </select>

            <input
              type="text"
              value={city}
              onChange={(e) => {
                const val = e.target.value;
                setCity(val);
                if (val.trim()) setPreferredCity(val.trim());
                setPage(1);
              }}
              placeholder={isHi ? "शहर (जैसे पुणे)" : "City (e.g., Pune)"}
              className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`}
            />

            <input
              type="text"
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setPage(1);
              }}
              placeholder={
                isHi ? "राज्य (जैसे हरियाणा)" : "State (e.g., Haryana)"
              }
              className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`}
            />

            <select
              value={genderBatch}
              onChange={(e) => setGenderBatch(e.target.value)}
              className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm font-semibold border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`}
            >
              <option value="">
                {isHi ? "सभी जेंडर बैच" : "All Gender Batches"}
              </option>
              <option value="Boys">{isHi ? "लड़के (Boys)" : "Boys"}</option>
              <option value="Girls">{isHi ? "लड़कियां (Girls)" : "Girls"}</option>
            </select>

            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm font-semibold border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`}
            >
              <option value="">
                {isHi ? "सभी कौशल स्तर" : "All Skill Levels"}
              </option>
              <option value="Beginner">
                {isHi ? "शुरुआती (Beginner)" : "Beginner"}
              </option>
              <option value="Intermediate">
                {isHi ? "मध्यम (Intermediate)" : "Intermediate"}
              </option>
              <option value="Advanced">
                {isHi ? "उन्नत (Advanced)" : "Advanced"}
              </option>
            </select>

            <input
              type="text"
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value)}
              placeholder={
                isHi ? "आयु वर्ग (जैसे U-16)" : "Age Group (e.g., U-16)"
              }
              className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`}
            />

            <input
              type="number"
              value={maxFee}
              onChange={(e) => setMaxFee(e.target.value)}
              placeholder={
                isHi ? "अधिकतम मासिक शुल्क (₹)" : "Max Monthly Fee (₹)"
              }
              className={`min-h-[42px] px-3 py-2 text-xs sm:text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`}
            />

            <label
              className={`min-h-[42px] px-3 py-2 rounded-xl border flex items-center gap-2 text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                hostelOnly
                  ? isDarkArena
                    ? "bg-[#FF6B00]/15 border-[#FF6B00] text-[#FF8A33]"
                    : "bg-orange-50 border-[#FF6B00]/60 text-[#EA580C]"
                  : isDarkArena
                  ? "bg-[#0F172A] border-white/15 text-slate-200 hover:border-white/25"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <input
                type="checkbox"
                checked={hostelOnly}
                onChange={(e) => setHostelOnly(e.target.checked)}
                className="accent-[#FF6B00] w-4 h-4 shrink-0"
              />
              <BedDouble className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{isHi ? "हॉस्टल उपलब्ध" : "Hostel Available"}</span>
            </label>

            <label
              className={`min-h-[42px] px-3 py-2 rounded-xl border flex items-center gap-2 text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                admissionOpenOnly
                  ? isDarkArena
                    ? "bg-[#FF6B00]/15 border-[#FF6B00] text-[#FF8A33]"
                    : "bg-orange-50 border-[#FF6B00]/60 text-[#EA580C]"
                  : isDarkArena
                  ? "bg-[#0F172A] border-white/15 text-slate-200 hover:border-white/25"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <input
                type="checkbox"
                checked={admissionOpenOnly}
                onChange={(e) => setAdmissionOpenOnly(e.target.checked)}
                className="accent-[#FF6B00] w-4 h-4 shrink-0"
              />
              <ClipboardList className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                {isHi ? "केवल प्रवेश खुले" : "Admissions Open Only"}
              </span>
            </label>
          </div>

          {/* Facilities Pill Row */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span
              className={`text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 mr-1 ${
                isDarkArena ? "text-slate-400" : "text-slate-500"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{isHi ? "सुविधाएं:" : "Facilities:"}</span>
            </span>

            {FACILITY_FILTERS.map((fac) => {
              const active = selectedFacilities.includes(fac.key);
              const Icon = fac.icon;
              return (
                <button
                  key={fac.key}
                  type="button"
                  onClick={() =>
                    setSelectedFacilities((prev) =>
                      active
                        ? prev.filter((k) => k !== fac.key)
                        : [...prev, fac.key],
                    )
                  }
                  className={`min-h-[34px] px-3 py-1 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-all active:scale-95 ${
                    active
                      ? isDarkArena
                        ? "bg-[#FF6B00]/20 border-[#FF6B00] text-[#FF8A33]"
                        : "bg-orange-50 border-[#FF6B00] text-[#EA580C]"
                      : isDarkArena
                      ? "bg-[#0F172A] border-white/15 text-slate-300 hover:border-white/30"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{isHi ? fac.labelHi : fac.label}</span>
                </button>
              );
            })}

            {customerUser && (
              <button
                type="button"
                aria-pressed={savedOnly}
                onClick={() => setSavedOnly((v) => !v)}
                className={`min-h-[34px] px-3 py-1 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-all active:scale-95 ${
                  savedOnly
                    ? isDarkArena
                      ? "bg-amber-500/20 border-amber-400 text-amber-300"
                      : "bg-amber-50 border-amber-400 text-amber-700"
                    : isDarkArena
                    ? "bg-[#0F172A] border-white/15 text-slate-300 hover:border-white/30"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Bookmark
                  className={`w-3.5 h-3.5 ${savedOnly ? "fill-current" : ""}`}
                />
                <span>
                  {isHi
                    ? `सहेजी गईं (${bookmarkedIds.length})`
                    : `Saved (${bookmarkedIds.length})`}
                </span>
              </button>
            )}
          </div>

          {/* Full-Width Solid Orange Show Results CTA */}
          <button
            type="button"
            onClick={() => setShowFilters(false)}
            className="w-full min-h-[44px] rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-orange-600/25 transition-all active:scale-[0.99]"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">
              {isHi
                ? `परिणाम देखें (${displayedEntries.length})`
                : `Show Results (${displayedEntries.length})`}
            </span>
          </button>
        </section>
      )}

      {/* Compare Bar */}
      {compareIds.length > 0 && (
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl px-3.5 py-3 flex flex-wrap items-center justify-between gap-2.5 shadow-lg shadow-slate-950/20 border border-white/10">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <GitCompare className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              {isHi ? (
                <>
                  तुलना के लिए <strong>{compareIds.length}</strong> / 3 अकादमियां
                  चुनी गईं
                </>
              ) : (
                <>
                  <strong>{compareIds.length}</strong> of 3 academies selected
                  to compare side-by-side
                </>
              )}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold transition-all active:scale-[.97]"
            >
              {isHi ? "हटाएं" : "Clear"}
            </button>
            <button
              type="button"
              disabled={compareIds.length < 2}
              onClick={() => setCompareOpen(true)}
              className="px-3.5 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold disabled:opacity-50 transition-all active:scale-[.97]"
            >
              {isHi
                ? `तुलना करें (${compareIds.length})`
                : `Compare (${compareIds.length})`}
            </button>
          </div>
        </div>
      )}

      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setError(null)}
      />
      <FeedbackBanner
        type="success"
        message={trialNotice}
        onDismiss={() => setTrialNotice(null)}
      />

      {/* Directory Content */}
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
          title={
            isHi
              ? "कोई सत्यापित अकादमी नहीं मिली"
              : "No verified academies found"
          }
          description={
            isHi
              ? "स्थान या खेल फ़िल्टर बदलकर देखें।"
              : "Try broadening your location or sport filters."
          }
        />
      ) : (
        <section className="space-y-3.5">
          {/* Verified Academies Heading + Inline Sort Dropdown */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              className={`font-display text-base sm:text-lg font-extrabold inline-flex items-center gap-2 ${
                isDarkArena ? "text-white" : "text-slate-900"
              }`}
            >
              <BadgeCheck className="w-5 h-5 text-emerald-500 fill-emerald-500/15 shrink-0" />
              <span className="tabular-nums">
                {isHi ? "सत्यापित अकादमियां" : "Verified Academies"} (
                {savedOnly ? displayedEntries.length : total})
              </span>
            </h2>

            <div className="inline-flex items-center gap-1.5 text-xs">
              <span
                className={isDarkArena ? "text-slate-400" : "text-slate-500"}
              >
                {isHi ? "क्रम:" : "Sort:"}
              </span>
              <select
                value={sort}
                onChange={(e) =>
                  setSort(e.target.value as "recent" | "alpha" | "location")
                }
                aria-label={isHi ? "क्रम चुनें" : "Sort academies"}
                className={`bg-transparent font-bold focus:outline-none cursor-pointer pr-1 ${
                  isDarkArena ? "text-white" : "text-slate-900"
                }`}
              >
                <option value="recent" className="text-slate-900 bg-white">
                  {isHi ? "हाल ही में" : "Recently Added"}
                </option>
                <option value="alpha" className="text-slate-900 bg-white">
                  {isHi ? "A–Z" : "A–Z"}
                </option>
                <option value="location" className="text-slate-900 bg-white">
                  {isHi ? "स्थान" : "Location"}
                </option>
              </select>
            </div>
          </div>

          {/* Horizontal Academy Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {displayedEntries.map(({ item: ac, distanceKm }) => {
              const coverSrc = resolveApiMediaUrl(
                ac.coverImageUrl || ac.images?.[0]?.url || ac.logoUrl || "",
              );
              const isBookmarked = bookmarkedIds.includes(ac.id);
              const isCompared = compareIds.includes(ac.id);
              const distanceBadge =
                distanceKm !== null
                  ? isHi
                    ? `${formatDistanceKm(distanceKm)} दूर`
                    : `${formatDistanceKm(distanceKm)} away`
                  : nearMePref.city &&
                    matchesPreferredCity(
                      `${ac.city || ""} ${ac.state || ""}`,
                      nearMePref.city,
                    )
                  ? isHi
                    ? "आपके पास"
                    : "Near You"
                  : "";

              const activeFacilities = [
                ...(ac.facilities?.hostelAvailable
                  ? [
                      {
                        key: "hostel",
                        label: isHi ? "हॉस्टल" : "Hostel",
                        icon: BedDouble,
                      },
                    ]
                  : []),
                ...FACILITY_FILTERS.filter((f) =>
                  Boolean(
                    (
                      ac.facilities as unknown as
                        | Record<string, unknown>
                        | undefined
                    )?.[f.key],
                  ),
                ).map((f) => ({
                  key: f.key,
                  label: isHi ? f.labelHi : f.shortLabel || f.label,
                  icon: f.icon,
                })),
              ];
              const visibleFacilities = activeFacilities.slice(0, 3);
              const extraFacilitiesCount = Math.max(
                0,
                activeFacilities.length - visibleFacilities.length,
              );

              return (
                <article
                  key={ac.id}
                  className={`group rounded-2xl border overflow-hidden transition-all duration-200 hover:-translate-y-0.5 ${
                    isDarkArena
                      ? "bg-[#111827] border-white/10 hover:border-[#FF6B00]/50 shadow-lg shadow-black/25"
                      : "bg-white border-slate-200/90 hover:border-[#FF6B00]/45 shadow-sm hover:shadow-md"
                  }`}
                >
                  <div className="p-3 sm:p-3.5 flex items-start gap-3 sm:gap-3.5">
                    {/* Thumbnail */}
                    <Link
                      to={`/academies/${ac.id}`}
                      className={`w-[88px] h-[88px] sm:w-[104px] sm:h-[104px] rounded-xl overflow-hidden border bg-[#0B1020] shrink-0 ${
                        isDarkArena ? "border-white/10" : "border-slate-200/70"
                      }`}
                    >
                      <ImagePlaceholder
                        src={coverSrc}
                        alt={ac.name}
                        variant="tournament"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </Link>

                    {/* Body */}
                    <div className="min-w-0 flex-1 space-y-2">
                      {/* Title + Verified + Bookmark */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <Link
                            to={`/academies/${ac.id}`}
                            className="inline-flex items-center gap-1.5 min-w-0 max-w-full"
                          >
                            <h3
                              className={`font-display text-[15px] sm:text-base font-extrabold truncate group-hover:text-[#FF6B00] transition-colors ${
                                isDarkArena ? "text-white" : "text-slate-900"
                              }`}
                            >
                              {ac.name}
                            </h3>
                            {ac.approvalStatus === "APPROVED" && (
                              <BadgeCheck
                                aria-label={
                                  isHi ? "सत्यापित अकादमी" : "Verified academy"
                                }
                                className="w-4 h-4 text-[#FF6B00] shrink-0 fill-[#FF6B00]/15"
                              />
                            )}
                          </Link>

                          <a
                            href={buildAcademyMapUrl(ac)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1 text-xs hover:text-[#FF6B00] hover:underline max-w-full truncate ${
                              isDarkArena ? "text-slate-400" : "text-slate-500"
                            }`}
                          >
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">
                              {[ac.city, ac.state].filter(Boolean).join(", ")}
                            </span>
                            {distanceBadge && (
                              <span className="text-emerald-600 font-bold tabular-nums shrink-0">
                                · {distanceBadge}
                              </span>
                            )}
                          </a>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleToggleBookmark(ac.id)}
                          aria-pressed={isBookmarked}
                          aria-label={
                            isBookmarked
                              ? isHi
                                ? "बुकमार्क हटाएं"
                                : "Remove bookmark"
                              : isHi
                              ? "अकादमी बुकमार्क करें"
                              : "Bookmark academy"
                          }
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-all active:scale-95 ${
                            isBookmarked
                              ? isDarkArena
                                ? "bg-[#FF6B00]/20 text-[#FF8A33]"
                                : "bg-orange-50 text-[#FF6B00]"
                              : isDarkArena
                              ? "text-slate-400 hover:text-white hover:bg-white/10"
                              : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          }`}
                        >
                          <Bookmark
                            className={`w-[18px] h-[18px] ${
                              isBookmarked ? "fill-current" : ""
                            }`}
                          />
                        </button>
                      </div>

                      {/* Sports Pills */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(ac.sports || []).length > 0 ? (
                          <>
                            {(ac.sports || []).slice(0, 3).map((sp, i) => (
                              <span
                                key={`${sp.sportName}-${i}`}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-bold ${
                                  isDarkArena
                                    ? "bg-white/5 border-white/10 text-slate-200"
                                    : "bg-slate-50 border-slate-200 text-slate-700"
                                }`}
                              >
                                {renderCardSportGlyph(sp.sportName)}
                                <span>{sp.sportName}</span>
                              </span>
                            ))}
                            {(ac.sports || []).length > 3 && (
                              <span
                                className={`text-[10.5px] font-bold px-1.5 ${
                                  isDarkArena
                                    ? "text-slate-400"
                                    : "text-slate-500"
                                }`}
                              >
                                +{(ac.sports || []).length - 3}
                              </span>
                            )}
                          </>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-semibold ${
                              isDarkArena
                                ? "bg-white/5 border-white/10 text-slate-300"
                                : "bg-slate-50 border-slate-200 text-slate-600"
                            }`}
                          >
                            {isHi ? "मल्टी-स्पोर्ट प्रशिक्षण" : "Multi-Sport"}
                          </span>
                        )}
                      </div>

                      {/* Facilities + View Details Button */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div
                          className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium min-w-0 ${
                            isDarkArena ? "text-slate-300" : "text-slate-600"
                          }`}
                        >
                          {visibleFacilities.length > 0 ? (
                            <>
                              {visibleFacilities.map((fac) => {
                                const FacIcon = fac.icon;
                                return (
                                  <span
                                    key={fac.key}
                                    className="inline-flex items-center gap-1"
                                  >
                                    <FacIcon className="w-3 h-3 text-slate-400 shrink-0" />
                                    <span>{fac.label}</span>
                                  </span>
                                );
                              })}
                              {extraFacilitiesCount > 0 && (
                                <span
                                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                                    isDarkArena
                                      ? "bg-white/10 text-slate-200"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  +{extraFacilitiesCount}{" "}
                                  {isHi ? "अन्य" : "more"}
                                </span>
                              )}
                            </>
                          ) : (
                            <span
                              className={`text-[11px] font-semibold ${
                                ac.admissionOpen
                                  ? "text-emerald-600"
                                  : "text-slate-400"
                              }`}
                            >
                              {ac.admissionOpen
                                ? isHi
                                  ? "प्रवेश खुले"
                                  : "Admissions Open"
                                : isHi
                                ? "प्रवेश बंद"
                                : "Admissions Closed"}
                            </span>
                          )}
                        </div>

                        <Link
                          to={`/academies/${ac.id}`}
                          className={`min-h-[34px] px-3 py-1 rounded-full border text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                            isDarkArena
                              ? "bg-[#FF6B00]/12 border-[#FF6B00]/50 text-[#FF8A33] hover:bg-[#FF6B00] hover:text-white"
                              : "bg-orange-50/70 border-[#FF6B00]/55 text-[#EA580C] hover:bg-[#FF6B00] hover:text-white hover:border-[#FF6B00]"
                          }`}
                        >
                          <span>{isHi ? "विवरण देखें" : "View Details"}</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>

                  {/* Quiet Utility Bar preserving Fee, Book Trial, Compare & Share */}
                  <div
                    className={`px-3 sm:px-3.5 py-2 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                      isDarkArena
                        ? "border-white/10 bg-white/[0.02] text-slate-300"
                        : "border-slate-100 bg-slate-50/70 text-slate-600"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 font-bold tabular-nums min-w-0 truncate">
                      <IndianRupee className="w-3 h-3 text-emerald-500 shrink-0" />
                      <span className="truncate">
                        {formatAcademyFeeSummary(ac, isHi)}
                      </span>
                    </span>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {ac.approvalStatus === "APPROVED" && ac.admissionOpen && (
                        <button
                          type="button"
                          onClick={() => setTrialAcademy(ac)}
                          className="inline-flex items-center gap-1 font-bold text-[#FF6B00] hover:text-[#EA580C] transition-colors"
                        >
                          <Calendar className="w-3 h-3 shrink-0" />
                          <span>{isHi ? "ट्रायल बुक" : "Book Trial"}</span>
                        </button>
                      )}

                      <label className="inline-flex items-center gap-1 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isCompared}
                          onChange={() => toggleCompare(ac.id)}
                          className="accent-[#FF6B00] w-3.5 h-3.5"
                        />
                        <span>{isHi ? "तुलना" : "Compare"}</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setCopiedLink(false);
                          setShareAcademy(ac);
                        }}
                        aria-label={isHi ? "अकादमी शेयर करें" : "Share academy"}
                        className={`inline-flex items-center gap-1 font-semibold transition-colors ${
                          isDarkArena
                            ? "hover:text-white"
                            : "hover:text-slate-900"
                        }`}
                      >
                        <Share2 className="w-3 h-3 shrink-0" />
                        <span>{isHi ? "शेयर" : "Share"}</span>
                      </button>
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
                className={`min-h-[38px] px-4 py-1.5 rounded-full border text-xs font-bold disabled:opacity-40 active:scale-[.97] transition-all ${
                  isDarkArena
                    ? "bg-[#111827] border-white/15 text-white"
                    : "bg-white border-slate-200 text-slate-800"
                }`}
              >
                {isHi ? "पिछला" : "Previous"}
              </button>
              <span
                className={`text-xs font-semibold tabular-nums ${
                  isDarkArena ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {isHi
                  ? `पृष्ठ ${page} / ${totalPages}`
                  : `Page ${page} of ${totalPages}`}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className={`min-h-[38px] px-4 py-1.5 rounded-full border text-xs font-bold disabled:opacity-40 active:scale-[.97] transition-all ${
                  isDarkArena
                    ? "bg-[#111827] border-white/15 text-white"
                    : "bg-white border-slate-200 text-slate-800"
                }`}
              >
                {isHi ? "अगला" : "Next"}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Compare Modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title={
          isHi ? "स्पोर्ट्स अकादमियों की तुलना करें" : "Compare Sports Academies"
        }
        subtitle={
          isHi
            ? "प्रोग्राम, फीस, हॉस्टल और सुविधाओं की साथ-साथ तुलना"
            : "Side-by-side overview of programs, fees, hostel & facilities"
        }
        maxWidthClass="max-w-4xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 pr-4 text-xs font-bold uppercase text-slate-500">
                  {isHi ? "विवरण" : "Attribute"}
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
                  {isHi ? "स्थान" : "Location"}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3">
                    {ac.city}, {ac.state}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">
                  {isHi ? "प्रवेश" : "Admissions"}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3 font-semibold">
                    {ac.admissionOpen
                      ? isHi
                        ? "खुले"
                        : "Open"
                      : isHi
                      ? "बंद"
                      : "Closed"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">
                  {isHi ? "खेल" : "Sports"}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3">
                    {ac.sports?.map((s) => s.sportName).join(", ") ||
                      (isHi ? "सामान्य" : "General")}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">
                  {isHi ? "फीस सारांश" : "Fee Summary"}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3 font-bold">
                    {formatAcademyFeeSummary(ac, isHi)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">
                  {isHi ? "हॉस्टल" : "Hostel"}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3">
                    {ac.facilities?.hostelAvailable
                      ? `${isHi ? "हाँ" : "Yes"}${
                          ac.hostelDetails?.hostelFee
                            ? ` (₹${ac.hostelDetails.hostelFee})`
                            : ""
                        }`
                      : isHi
                      ? "नहीं"
                      : "No"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">
                  {isHi ? "कोच सूचीबद्ध" : "Coaches Listed"}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-2.5 px-3 tabular-nums">
                    {ac.coaches?.length || 0}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-600">
                  {isHi ? "सुविधाएं" : "Facilities"}
                </td>
                {compareAcademies.map((ac) => {
                  const facs = FACILITY_FILTERS.filter(
                    (f) =>
                      (
                        ac.facilities as unknown as
                          | Record<string, unknown>
                          | undefined
                      )?.[f.key],
                  ).map((f) => (isHi ? f.labelHi : f.label));
                  return (
                    <td key={ac.id} className="py-2.5 px-3">
                      {facs.join(", ") ||
                        (isHi ? "मानक ग्राउंड" : "Standard Ground")}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600">
                  {isHi ? "अगला कदम" : "Trial"}
                </td>
                {compareAcademies.map((ac) => (
                  <td key={ac.id} className="py-3 px-3">
                    {ac.approvalStatus === "APPROVED" ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCompareOpen(false);
                          setTrialAcademy(ac);
                        }}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold active:scale-[.97] transition-all"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{isHi ? "ट्रायल बुक करें" : "Book Trial"}</span>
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
            ? "अकादमी शेयर करें"
            : "Share Academy"
        }
        subtitle={
          isHi
            ? "QR स्कैन करें या सत्यापित अकादमी लिंक शेयर करें"
            : "Scan QR or share direct verified academy listing"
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
            <p className="text-xs text-slate-500 break-all">
              {buildAcademyUrl(shareAcademy.id)}
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(
                    buildAcademyUrl(shareAcademy.id),
                  );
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
                      ? "लिंक कॉपी हुआ!"
                      : "Link Copied!"
                    : isHi
                    ? "अकादमी लिंक कॉपी करें"
                    : "Copy Academy Link"}
                </span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Check out ${shareAcademy.name} (${shareAcademy.city}, ${shareAcademy.state}) on MaidanLive: ${buildAcademyUrl(
                    shareAcademy.id,
                  )}`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center active:scale-[.97] transition-all"
              >
                {isHi ? "WhatsApp पर शेयर करें" : "Share on WhatsApp"}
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
              : `Trial request sent to ${thread.academyName}. Track confirmation inside My Academy > Enquiries.`,
          );
          void qc.invalidateQueries({
            queryKey: queryKeys.myEnquiries(customerScope),
          });
        }}
      />
    </div>
  );
}
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  ChevronDown,
  Clock,
  Globe,
  MapPin,
  Search,
  ShieldCheck,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import playersDirectoryHero from "../../assets/images/players_directory_hero_kits_1798035061729.jpg";
import {
  extractApiError,
  resolveApiMediaUrl,
} from "../../services/api/httpClient.ts";
import { useAuth } from "../../hooks/useAuth.ts";
import { SPORT_OPTIONS } from "../../constants/sports.ts";
import { CardGridSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { EmptyState } from "../../components/common/EmptyState.tsx";
import { ErrorState } from "../../components/common/ErrorState.tsx";
import { OfflineState } from "../../components/common/OfflineState.tsx";
import { FeedbackBanner } from "../../components/common/FeedbackBanner.tsx";
import { AppImage } from "../../components/common/AppImage.tsx";
import { renderCardSportGlyph } from "../../components/home/homeHelpers.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import {
  useMyPlayerProfileQuery,
  useMyPlayerSummaryQuery,
  usePlayersListQuery,
  useVerifiedPlayersListQuery,
} from "../../hooks/queries/usePlayersQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import { formatDistanceKm } from "../../utils/geoDistance.ts";
import {
  isNearMeActivePref,
  useNearMePreference,
  useNearMeRanked,
} from "../../utils/locationPref.ts";
import { useLanguage } from "../../context/LanguageContext.tsx";
import { useCustomerTheme } from "../../context/CustomerThemeContext.tsx";

function formatStatCount(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K+`;
  return n.toLocaleString();
}

export function PlayersPage() {
  const isOnline = useOnlineStatus();
  const { customerUser } = useAuth();
  const { t } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const [activeTab, setActiveTab] = useState<"all" | "verified" | "rosters">("all");

  const [verifiedSearch, setVerifiedSearch] = useState("");
  const [verifiedSport, setVerifiedSport] = useState("");
  const [verifiedCity, setVerifiedCity] = useState("");
  const [verifiedAvailability, setVerifiedAvailability] = useState("");
  const [knownCities, setKnownCities] = useState<string[]>([]);

  const [search, setSearch] = useState("");
  const [sportFilter, setSportFilter] = useState("");
  const [dismissedError, setDismissedError] = useState(false);

  const nearMePref = useNearMePreference();
  const isNearMeActive = isNearMeActivePref(nearMePref);

  const summaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const mySummary =
    customerUser && summaryQuery.data
      ? {
          hasProfile: summaryQuery.data.hasProfile,
          isApproved: summaryQuery.data.isApproved,
          approvalStatus: summaryQuery.data.approvalStatus,
          uniquePlayerId: summaryQuery.data.uniquePlayerId,
          fullName: summaryQuery.data.fullName,
          profilePhotoUrl: summaryQuery.data.profilePhotoUrl,
          hasVerificationBadge: summaryQuery.data.hasVerificationBadge,
        }
      : null;

  const myProfileQuery = useMyPlayerProfileQuery(
    Boolean(customerUser && mySummary?.hasProfile),
  );
  const myProfile = customerUser ? myProfileQuery.data?.profile || null : null;
  const mySports = customerUser ? myProfileQuery.data?.sports || [] : [];

  const myDisplayName =
    myProfile?.fullName || mySummary?.fullName || customerUser?.name || "My Player ID";
  const myDisplayPhoto = resolveApiMediaUrl(
    myProfile?.profilePhotoUrl || mySummary?.profilePhotoUrl || "",
  );
  const myDisplayId =
    myProfile?.uniquePlayerId || mySummary?.uniquePlayerId || null;
  const myPrimarySport = mySports[0]?.sportName || "";
  const myLocationLabel = [myProfile?.city, myProfile?.state]
    .filter(Boolean)
    .join(", ");
  const myStatus = myProfile?.approvalStatus || mySummary?.approvalStatus || null;
  const myIsApproved = myStatus === "APPROVED" || Boolean(mySummary?.isApproved);
  const myHasVerificationBadge = Boolean(
    myProfile?.hasVerificationBadge ?? mySummary?.hasVerificationBadge
  );
  const myIsIdActive = Boolean(myDisplayId && myStatus !== "REJECTED");

  const directoryQuery = useVerifiedPlayersListQuery({
    ...(verifiedSearch.trim() ? { search: verifiedSearch.trim() } : {}),
    ...(verifiedSport ? { sport: verifiedSport } : {}),
    ...(verifiedCity.trim() ? { city: verifiedCity.trim() } : {}),
    ...(verifiedAvailability ? { availability: verifiedAvailability } : {}),
    ...(activeTab === "verified" ? { verifiedOnly: true } : {}),
    limit: isNearMeActive ? 48 : 36,
  });

  const rosterQuery = usePlayersListQuery({
    ...(sportFilter ? { sportType: sportFilter } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
  });

  const rawDirectoryPlayers = directoryQuery.data?.players || [];

  // Preserve discovered cities so selecting one doesn't collapse the dropdown options
  useEffect(() => {
    if (!rawDirectoryPlayers.length) return;
    setKnownCities((prev) => {
      const next = new Set(prev);
      let changed = false;
      for (const vp of rawDirectoryPlayers) {
        const city = (vp.city || "").trim();
        if (city && !next.has(city)) {
          next.add(city);
          changed = true;
        }
      }
      return changed ? Array.from(next).sort((a, b) => a.localeCompare(b)) : prev;
    });
  }, [rawDirectoryPlayers]);

  const directoryPlayers = rawDirectoryPlayers.filter((vp) => {
    if (customerUser?.id && vp.userId && vp.userId === customerUser.id) {
      return false;
    }
    if (
      mySummary?.uniquePlayerId &&
      vp.uniquePlayerId &&
      vp.uniquePlayerId.toUpperCase() === mySummary.uniquePlayerId.toUpperCase()
    ) {
      return false;
    }
    if (activeTab === "verified" && !vp.hasVerificationBadge) {
      return false;
    }
    return true;
  });
  const isSelfInRawList = rawDirectoryPlayers.length > directoryPlayers.length &&
    rawDirectoryPlayers.some(
      (vp) =>
        (customerUser?.id && vp.userId && vp.userId === customerUser.id) ||
        (mySummary?.uniquePlayerId &&
          vp.uniquePlayerId &&
          vp.uniquePlayerId.toUpperCase() === mySummary.uniquePlayerId.toUpperCase())
    );

  const rankedDirectoryEntries = useNearMeRanked(
    directoryPlayers,
    nearMePref,
    (vp) => ({
      locationText: [vp.city, vp.state].filter(Boolean).join(", "),
    }),
  ).ranked;

  const hasMyProfile = Boolean(customerUser && mySummary?.hasProfile);
  const myCardMatchesFilters = useMemo(() => {
    if (!hasMyProfile) return false;
    const q = verifiedSearch.trim().toLowerCase();
    if (q) {
      const haystack = [
        myDisplayName,
        myDisplayId || "",
        myLocationLabel,
        ...mySports.map((s) => s.sportName || ""),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (verifiedSport) {
      const sportLower = verifiedSport.toLowerCase();
      const matchesSport = mySports.some(
        (s) => (s.sportName || "").toLowerCase() === sportLower,
      );
      if (!matchesSport) return false;
    }
    if (verifiedCity.trim()) {
      const cityLower = verifiedCity.trim().toLowerCase();
      if ((myProfile?.city || "").trim().toLowerCase() !== cityLower) {
        return false;
      }
    }
    if (verifiedAvailability) {
      const avail = myProfile?.availabilityStatus || "NONE";
      if (verifiedAvailability === "AVAILABLE") {
        if (avail === "NONE") return false;
      } else if (avail !== verifiedAvailability) {
        return false;
      }
    }
    return true;
  }, [
    hasMyProfile,
    verifiedSearch,
    verifiedSport,
    verifiedCity,
    verifiedAvailability,
    myDisplayName,
    myDisplayId,
    myLocationLabel,
    mySports,
    myProfile?.city,
    myProfile?.availabilityStatus,
  ]);

  const showMyCardInActiveTab =
    activeTab === "all"
      ? myCardMatchesFilters
      : activeTab === "verified"
      ? myCardMatchesFilters && myHasVerificationBadge
      : false;

  const serverAllProfilesTotal =
    directoryQuery.data?.allProfilesTotal ?? directoryQuery.data?.total ?? 0;
  const serverVerifiedTotal = directoryQuery.data?.verifiedTotal ?? 0;
  const selfAccountedInAll =
    Boolean(directoryQuery.data?.selfInAllProfilesTotal) || isSelfInRawList;
  const selfAccountedInVerified =
    Boolean(directoryQuery.data?.selfInVerifiedTotal) ||
    (isSelfInRawList && myHasVerificationBadge);

  const allProfilesCount =
    serverAllProfilesTotal +
    (hasMyProfile && !selfAccountedInAll ? 1 : 0);
  const verifiedBadgeCount =
    serverVerifiedTotal +
    (hasMyProfile && myHasVerificationBadge && !selfAccountedInVerified ? 1 : 0);

  const verifiedLoading = directoryQuery.isPending && !directoryQuery.data;
  const players = rosterQuery.data || [];
  const loading = rosterQuery.isPending && !rosterQuery.data;

  const totalAthletesCount = allProfilesCount + players.length;

  const sportsCount = useMemo(() => {
    const unique = new Set<string>(SPORT_OPTIONS);
    for (const vp of rawDirectoryPlayers) {
      for (const sp of vp.sports || []) {
        if (sp.sportName) unique.add(sp.sportName);
      }
    }
    for (const pl of players) {
      if (pl.sportType) unique.add(pl.sportType);
    }
    return unique.size;
  }, [rawDirectoryPlayers, players]);

  const error = dismissedError
    ? null
    : directoryQuery.isError
    ? extractApiError(directoryQuery.error, "Unable to load players.")
    : rosterQuery.isError
    ? extractApiError(rosterQuery.error, "Unable to load players.")
    : null;
  const setError = (val: string | null) => setDismissedError(val === null);

  useScrollRestoration(`players:${activeTab}:${verifiedSport}:${sportFilter}`, {
    ready: activeTab !== "rosters" ? !verifiedLoading : !loading,
  });

  const activeSearchValue = activeTab !== "rosters" ? verifiedSearch : search;
  const handleSearchChange = (value: string) => {
    if (activeTab !== "rosters") {
      setVerifiedSearch(value);
    } else {
      setSearch(value);
    }
  };

  const selectSurface = isDarkArena
    ? "bg-[#121927] border-white/15 text-slate-100 hover:border-white/25"
    : "bg-white border-slate-200/90 text-slate-800 hover:border-slate-300";

  return (
    <div className="relative w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2 sm:pt-3 pb-24 space-y-3.5 sm:space-y-4">
      {/* Dark Dramatic Athlete Directory Hero Banner */}
      <section className="relative -mx-3 sm:mx-0 sm:rounded-2xl overflow-hidden bg-[#0B1020] text-white shadow-lg shadow-slate-950/15 min-h-[188px] sm:min-h-[214px] flex items-center">
        <img
          src={playersDirectoryHero}
          alt="Indian athletes wearing MaidanLive kits under stadium floodlights"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right sm:object-[78%_28%]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #0B1020 0%, rgba(11,16,32,0.92) 34%, rgba(11,16,32,0.55) 54%, rgba(11,16,32,0.04) 100%)",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1020]/70 via-transparent to-[#0B1020]/20" />

        <div className="relative w-full px-4 py-4 sm:px-6 sm:py-5 flex flex-col justify-between gap-3.5">
          <div className="max-w-[70%] sm:max-w-lg space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#FF6B00]">
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span>{t("players.badge", "Athlete Directory")}</span>
              </span>
              {mySummary?.isApproved && mySummary.uniquePlayerId ? (
                <Link
                  to="/my-player-id"
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 hover:text-emerald-200 underline-offset-2 hover:underline"
                >
                  <ShieldCheck className="w-3 h-3" />
                  <span>{mySummary.uniquePlayerId}</span>
                </Link>
              ) : (
                <Link
                  to="/players/register"
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-orange-200 hover:text-white underline-offset-2 hover:underline"
                >
                  <UserPlus className="w-3 h-3" />
                  <span>
                    {mySummary?.hasProfile
                      ? t("players.manageCta", "Manage Profile")
                      : t("players.registerCta", "Register")}
                  </span>
                </Link>
              )}
            </div>

            <h1 className="font-display text-[1.6rem] sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-[1.08] text-white">
              {t("players.title", "Players Directory")}
            </h1>
            <p className="text-[11px] sm:text-sm text-slate-200/90 leading-snug max-w-[260px] sm:max-w-md">
              {t(
                "players.subtitle",
                "Discover verified MaidanLive Player IDs and participating match roster athletes.",
              )}
            </p>
          </div>

          {/* 3 Compact Glassmorphic Stat Cards */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A]/65 border border-white/15 backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2">
              <Users className="w-4 h-4 text-[#FF6B00] shrink-0" />
              <div className="leading-tight">
                <p className="font-display text-xs sm:text-sm font-extrabold text-white tabular-nums">
                  {formatStatCount(totalAthletesCount)}
                </p>
                <p className="text-[9.5px] sm:text-[10px] text-slate-300 font-medium">
                  Players
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A]/65 border border-white/15 backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2">
              <ShieldCheck className="w-4 h-4 text-[#FF6B00] shrink-0" />
              <div className="leading-tight">
                <p className="font-display text-xs sm:text-sm font-extrabold text-white tabular-nums">
                  {formatStatCount(verifiedBadgeCount)}
                </p>
                <p className="text-[9.5px] sm:text-[10px] text-slate-300 font-medium">
                  Verified
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A]/65 border border-white/15 backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2">
              <Trophy className="w-4 h-4 text-[#FF6B00] shrink-0" />
              <div className="leading-tight">
                <p className="font-display text-xs sm:text-sm font-extrabold text-white tabular-nums">
                  {sportsCount}+
                </p>
                <p className="text-[9.5px] sm:text-[10px] text-slate-300 font-medium">
                  Sports
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Segmented Pill Tab Switcher */}
      <div
        role="tablist"
        aria-label="Players Directory views"
        className={`grid grid-cols-3 p-1 rounded-full border shadow-sm w-full ${
          isDarkArena
            ? "bg-[#121927] border-white/10"
            : "bg-white border-slate-200/90"
        }`}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "all"}
          onClick={() => setActiveTab("all")}
          className={`min-h-[40px] w-full px-2 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[.98] cursor-pointer min-w-0 ${
            activeTab === "all"
              ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm shadow-orange-600/20"
              : isDarkArena
              ? "text-slate-200 hover:text-white"
              : "text-slate-800 hover:text-slate-950"
          }`}
        >
          <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">All Players</span>
          <span
            className={`px-1.5 sm:px-2 py-0.5 rounded-full font-mono text-[10px] sm:text-[11px] font-bold leading-none tabular-nums shrink-0 ${
              activeTab === "all"
                ? "bg-white text-[#EA580C]"
                : isDarkArena
                ? "bg-white/10 text-slate-200"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {allProfilesCount.toLocaleString()}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "verified"}
          onClick={() => setActiveTab("verified")}
          className={`min-h-[40px] w-full px-2 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[.98] cursor-pointer min-w-0 ${
            activeTab === "verified"
              ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm shadow-orange-600/20"
              : isDarkArena
              ? "text-slate-200 hover:text-white"
              : "text-slate-800 hover:text-slate-950"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">Verified</span>
          <span
            className={`px-1.5 sm:px-2 py-0.5 rounded-full font-mono text-[10px] sm:text-[11px] font-bold leading-none tabular-nums shrink-0 ${
              activeTab === "verified"
                ? "bg-white text-[#EA580C]"
                : isDarkArena
                ? "bg-white/10 text-slate-200"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {verifiedBadgeCount.toLocaleString()}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "rosters"}
          onClick={() => setActiveTab("rosters")}
          className={`min-h-[40px] w-full px-2 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[.98] cursor-pointer min-w-0 ${
            activeTab === "rosters"
              ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm shadow-orange-600/20"
              : isDarkArena
              ? "text-slate-200 hover:text-white"
              : "text-slate-800 hover:text-slate-950"
          }`}
        >
          <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">Rosters</span>
          <span
            className={`px-1.5 sm:px-2 py-0.5 rounded-full font-mono text-[10px] sm:text-[11px] font-bold leading-none tabular-nums shrink-0 ${
              activeTab === "rosters"
                ? "bg-white text-[#EA580C]"
                : isDarkArena
                ? "bg-white/10 text-slate-200"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {players.length.toLocaleString()}
          </span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative w-full">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={activeSearchValue}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search by name, MLP ID or team..."
          className={`w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm border rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${
            isDarkArena
              ? "bg-[#121927] border-white/15 text-white placeholder:text-slate-400"
              : "bg-white border-slate-200/90 text-slate-900 placeholder:text-slate-400"
          }`}
        />
      </div>

      {/* 3-Column Filter Dropdowns Row */}
      {activeTab !== "rosters" ? (
        <div className="grid grid-cols-3 gap-2">
          <div className="relative min-w-0">
            <Globe className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={verifiedSport}
              onChange={(e) => setVerifiedSport(e.target.value)}
              aria-label="Filter by sport"
              className={`w-full min-w-0 min-h-[40px] appearance-none pl-7 pr-6 py-1.5 text-[11px] sm:text-xs font-semibold border rounded-xl shadow-xs truncate focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 cursor-pointer transition ${selectSurface}`}
            >
              <option value="">All Sports</option>
              {SPORT_OPTIONS.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="relative min-w-0">
            <MapPin className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={verifiedCity}
              onChange={(e) => setVerifiedCity(e.target.value)}
              aria-label="Filter by city"
              className={`w-full min-w-0 min-h-[40px] appearance-none pl-7 pr-6 py-1.5 text-[11px] sm:text-xs font-semibold border rounded-xl shadow-xs truncate focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 cursor-pointer transition ${selectSurface}`}
            >
              <option value="">All Cities</option>
              {knownCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="relative min-w-0">
            <Calendar className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={verifiedAvailability}
              onChange={(e) => setVerifiedAvailability(e.target.value)}
              aria-label="Filter by player availability"
              className={`w-full min-w-0 min-h-[40px] appearance-none pl-7 pr-6 py-1.5 text-[11px] sm:text-xs font-semibold border rounded-xl shadow-xs truncate focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 cursor-pointer transition ${selectSurface}`}
            >
              <option value="">All Availability</option>
              <option value="AVAILABLE">Available</option>
              <option value="OPEN_TO_JOIN">Open to Join</option>
              <option value="LOOKING_FOR_TRIALS">Trials</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="relative min-w-0">
            <Globe className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              aria-label="Filter by sport"
              className={`w-full min-w-0 min-h-[40px] appearance-none pl-7 pr-6 py-1.5 text-xs font-semibold border rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 cursor-pointer transition ${selectSurface}`}
            >
              <option value="">All Sports</option>
              {SPORT_OPTIONS.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      )}

      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setError(null)}
      />

      {/* Athlete Cards List */}
      {activeTab !== "rosters" ? (
        verifiedLoading ? (
          <CardGridSkeleton count={6} />
        ) : !isOnline && rankedDirectoryEntries.length === 0 && !showMyCardInActiveTab ? (
          <OfflineState onRetry={() => setVerifiedSearch((s) => s)} />
        ) : error && rankedDirectoryEntries.length === 0 && !showMyCardInActiveTab ? (
          <ErrorState
            message={error}
            onRetry={() => setVerifiedSearch((s) => s)}
          />
        ) : rankedDirectoryEntries.length === 0 && !showMyCardInActiveTab ? (
          <EmptyState
            variant="teams"
            icon={<ShieldCheck className="w-6 h-6" />}
            title={
              activeTab === "verified"
                ? "No verified badge players yet"
                : "No players matched"
            }
            description={
              activeTab === "verified"
                ? "Players receive the verification badge after both their ID document and achievement certificate are approved by Admin."
                : "Adjust your search or city filters — or register to get your instant MaidanLive Player ID."
            }
            action={
              <Link
                to="/players/register"
                className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold shadow-lg shadow-orange-600/20"
              >
                <UserPlus className="w-4 h-4" />
                Register as a Player
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {showMyCardInActiveTab && (
              <Link
                to="/my-player-id"
                className={`group w-full min-w-0 overflow-hidden rounded-2xl border p-3 flex items-center gap-3 transition-all duration-200 shadow-[0_2px_10px_rgba(15,23,42,0.06)] ${
                  isDarkArena
                    ? "bg-gradient-to-r from-[#132033] via-[#121927] to-[#1A1A26] border-[#FF6B00]/50 hover:border-[#FF6B00]/80"
                    : "bg-gradient-to-r from-orange-50/90 via-white to-emerald-50/40 border-[#FF6B00]/45 hover:border-[#FF6B00]/80 hover:shadow-md"
                }`}
              >
                <div
                  className={`w-[64px] h-[64px] sm:w-[74px] sm:h-[74px] rounded-xl overflow-hidden shrink-0 ring-2 ${
                    myHasVerificationBadge
                      ? "ring-emerald-500/60"
                      : "ring-[#FF6B00]/40"
                  } ${isDarkArena ? "bg-slate-800" : "bg-slate-100"}`}
                >
                  <AppImage
                    src={myDisplayPhoto}
                    name={myDisplayName}
                    alt={myDisplayName}
                    variant="avatar"
                    maxWidth={180}
                    showSkeleton={false}
                    className="w-full h-full rounded-xl object-cover font-bold text-lg"
                    fallbackClassName="bg-gradient-to-br from-[#FF6B00] to-[#EA580C] text-white"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#FF6B00]">
                      {t("players.myPlayerId", "You")}
                    </span>
                    {myHasVerificationBadge ? (
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold ${
                          isDarkArena
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        <ShieldCheck className="w-2.5 h-2.5" />
                        <span>{t("players.statusApproved", "Verified")}</span>
                      </span>
                    ) : myIsIdActive ? (
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold ${
                          isDarkArena
                            ? "bg-white/10 text-slate-300"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <span>Active ID</span>
                      </span>
                    ) : myStatus ? (
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold ${
                          myStatus === "REJECTED"
                            ? isDarkArena
                              ? "bg-red-500/20 text-red-300"
                              : "bg-red-100 text-red-700"
                            : isDarkArena
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        <Clock className="w-2.5 h-2.5" />
                        <span>{myStatus.replace(/_/g, " ")}</span>
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1 min-w-0">
                    <h2
                      className={`font-display text-[15px] sm:text-base font-extrabold truncate leading-tight ${
                        isDarkArena ? "text-white" : "text-slate-900"
                      }`}
                    >
                      {myDisplayName}
                    </h2>
                    {myHasVerificationBadge && (
                      <BadgeCheck
                        className="w-4 h-4 text-white fill-[#FF6B00] shrink-0"
                        aria-label="Verified Player"
                      />
                    )}
                  </div>

                  {myDisplayId ? (
                    <p
                      className={`font-mono text-[11.5px] font-bold tabular-nums truncate ${
                        isDarkArena ? "text-emerald-300" : "text-emerald-700"
                      }`}
                    >
                      {myDisplayId}
                    </p>
                  ) : (
                    <p
                      className={`text-[11px] font-medium truncate ${
                        isDarkArena ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      {myStatus === "REJECTED"
                        ? "Tap to review & resubmit"
                        : "ID active"}
                    </p>
                  )}

                  {(myPrimarySport || myLocationLabel) && (
                    <div
                      className={`flex items-center gap-2 text-[11.5px] min-w-0 pt-0.5 ${
                        isDarkArena ? "text-slate-300" : "text-slate-600"
                      }`}
                    >
                      {myPrimarySport && (
                        <span className="inline-flex items-center gap-1 font-semibold shrink-0">
                          {renderCardSportGlyph(myPrimarySport)}
                          <span className={isDarkArena ? "text-slate-100" : "text-slate-800"}>
                            {myPrimarySport}
                          </span>
                        </span>
                      )}
                      {myPrimarySport && myLocationLabel && (
                        <span
                          className={isDarkArena ? "text-white/20" : "text-slate-300"}
                          aria-hidden="true"
                        >
                          |
                        </span>
                      )}
                      {myLocationLabel && (
                        <span className="inline-flex items-center gap-1 min-w-0 truncate">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{myLocationLabel}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <span className="min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 shadow-sm shadow-orange-600/20 group-hover:brightness-110 transition">
                  <span>{myIsApproved || myIsIdActive ? "View ID" : "Open"}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </span>
              </Link>
            )}
            {rankedDirectoryEntries.map(({ item: vp, distanceKm }) => {
              const playerTargetId = vp.uniquePlayerId || vp.id;
              const locLabel = [vp.city, vp.state].filter(Boolean).join(", ");
              const primarySport = vp.sports[0]?.sportName || "";
              const profileUrl = `/players/id/${encodeURIComponent(playerTargetId)}`;

              return (
                <Link
                  key={vp.id}
                  to={profileUrl}
                  className={`group w-full min-w-0 overflow-hidden rounded-2xl border p-3 flex items-center gap-3 transition-all duration-200 shadow-[0_2px_10px_rgba(15,23,42,0.04)] ${
                    isDarkArena
                      ? "bg-[#121927] border-white/10 hover:border-[#FF6B00]/50"
                      : "bg-white border-orange-100/90 hover:border-orange-300 hover:shadow-md"
                  }`}
                >
                  {/* Square Athlete Portrait */}
                  <div className="w-[64px] h-[64px] sm:w-[74px] sm:h-[74px] rounded-xl overflow-hidden shrink-0 bg-slate-100 ring-1 ring-black/5">
                    <AppImage
                      src={resolveApiMediaUrl(vp.profilePhotoUrl)}
                      name={vp.fullName}
                      alt={vp.fullName}
                      variant="avatar"
                      maxWidth={180}
                      showSkeleton={false}
                      className="w-full h-full rounded-xl object-cover font-bold text-lg"
                      fallbackClassName="bg-slate-800 text-white"
                    />
                  </div>

                  {/* Center Metadata */}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1 min-w-0">
                      <h2
                        className={`font-display text-[15px] sm:text-base font-extrabold truncate leading-tight ${
                          isDarkArena ? "text-white" : "text-slate-900"
                        }`}
                      >
                        {vp.fullName}
                      </h2>
                      {vp.hasVerificationBadge && (
                        <BadgeCheck
                          className="w-4 h-4 text-white fill-[#FF6B00] shrink-0"
                          aria-label="Verified Player"
                        />
                      )}
                    </div>

                    {vp.uniquePlayerId && (
                      <p
                        className={`font-mono text-[11.5px] font-medium tabular-nums truncate ${
                          isDarkArena ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        {vp.uniquePlayerId}
                      </p>
                    )}

                    <div
                      className={`flex items-center gap-2 text-[11.5px] min-w-0 pt-0.5 ${
                        isDarkArena ? "text-slate-300" : "text-slate-600"
                      }`}
                    >
                      {primarySport && (
                        <span className="inline-flex items-center gap-1 font-semibold shrink-0">
                          {renderCardSportGlyph(primarySport)}
                          <span className={isDarkArena ? "text-slate-100" : "text-slate-800"}>
                            {primarySport}
                          </span>
                        </span>
                      )}

                      {primarySport && locLabel && (
                        <span
                          className={isDarkArena ? "text-white/20" : "text-slate-300"}
                          aria-hidden="true"
                        >
                          |
                        </span>
                      )}

                      {locLabel && (
                        <span className="inline-flex items-center gap-1 min-w-0 truncate">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{locLabel}</span>
                          {distanceKm !== null && (
                            <span className="font-mono font-bold text-[#FF6B00] shrink-0 tabular-nums">
                              · {formatDistanceKm(distanceKm)}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right Action Pill */}
                  <span
                    className={`min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                      isDarkArena
                        ? "bg-[#FF6B00]/15 text-[#FF8A33] group-hover:bg-[#FF6B00] group-hover:text-white"
                        : "bg-orange-50 text-[#EA580C] group-hover:bg-[#FF6B00] group-hover:text-white"
                    }`}
                  >
                    <span>View Profile</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </span>
                </Link>
              );
            })}
          </div>
        )
      ) : loading ? (
        <CardGridSkeleton count={6} />
      ) : !isOnline && players.length === 0 ? (
        <OfflineState onRetry={() => setSearch((s) => s)} />
      ) : error && players.length === 0 ? (
        <ErrorState message={error} onRetry={() => setSearch((s) => s)} />
      ) : players.length === 0 ? (
        <EmptyState
          variant="teams"
          icon={<UserCheck className="w-6 h-6" />}
          title="No roster players found"
          description="Try clearing your filter or check back once rosters are published."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {players.map((player) => {
            const teamName =
              typeof player.teamId === "object" && player.teamId
                ? player.teamId.name
                : "";
            return (
              <Link
                key={player.id}
                to={`/players/${player.id}`}
                className={`group w-full min-w-0 overflow-hidden rounded-2xl border p-3 flex items-center gap-3 transition-all duration-200 shadow-[0_2px_10px_rgba(15,23,42,0.04)] ${
                  isDarkArena
                    ? "bg-[#121927] border-white/10 hover:border-[#FF6B00]/50"
                    : "bg-white border-orange-100/90 hover:border-orange-300 hover:shadow-md"
                }`}
              >
                <div className="w-[64px] h-[64px] sm:w-[74px] sm:h-[74px] rounded-xl overflow-hidden shrink-0 bg-slate-100 ring-1 ring-black/5">
                  <AppImage
                    src={player.avatarUrl}
                    name={player.name}
                    alt={player.name}
                    variant="avatar"
                    maxWidth={180}
                    showSkeleton={false}
                    className="w-full h-full rounded-xl object-cover font-bold text-lg"
                    fallbackClassName="bg-slate-800 text-white"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <h2
                    className={`font-display text-[15px] sm:text-base font-extrabold truncate leading-tight ${
                      isDarkArena ? "text-white" : "text-slate-900"
                    }`}
                  >
                    {player.name}
                  </h2>

                  {player.jerseyNumber !== null && player.jerseyNumber !== undefined ? (
                    <p
                      className={`font-mono text-[11.5px] font-medium tabular-nums truncate ${
                        isDarkArena ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      #{player.jerseyNumber}
                      {player.role ? ` · ${player.role}` : ""}
                    </p>
                  ) : player.role ? (
                    <p
                      className={`text-[11.5px] font-medium truncate ${
                        isDarkArena ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      {player.role}
                    </p>
                  ) : null}

                  <div
                    className={`flex items-center gap-2 text-[11.5px] min-w-0 pt-0.5 ${
                      isDarkArena ? "text-slate-300" : "text-slate-600"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 font-semibold shrink-0">
                      {renderCardSportGlyph(player.sportType)}
                      <span className={isDarkArena ? "text-slate-100" : "text-slate-800"}>
                        {player.sportType}
                      </span>
                    </span>
                    {teamName && (
                      <>
                        <span
                          className={isDarkArena ? "text-white/20" : "text-slate-300"}
                          aria-hidden="true"
                        >
                          |
                        </span>
                        <span className="truncate">{teamName}</span>
                      </>
                    )}
                  </div>
                </div>

                <span
                  className={`min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                    isDarkArena
                      ? "bg-[#FF6B00]/15 text-[#FF8A33] group-hover:bg-[#FF6B00] group-hover:text-white"
                      : "bg-orange-50 text-[#EA580C] group-hover:bg-[#FF6B00] group-hover:text-white"
                  }`}
                >
                  <span>View Profile</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  MapPin,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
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
import { TeamAvatar } from "../../components/common/TeamAvatar.tsx";
import {
  InvitePlayerToTeamModal,
  type InvitePlayerTarget,
} from "../../components/players/InvitePlayerToTeamModal.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import {
  useMyPlayerSummaryQuery,
  usePlayersListQuery,
  useVerifiedPlayersListQuery,
} from "../../hooks/queries/usePlayersQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import { formatDistanceKm } from "../../utils/geoDistance.ts";
import {
  isNearMeActivePref,
  matchesPreferredCity,
  useNearMePreference,
  useNearMeRanked,
} from "../../utils/locationPref.ts";
import { useLanguage } from "../../context/LanguageContext.tsx";

export function PlayersPage() {
  const isOnline = useOnlineStatus();
  const { customerUser } = useAuth();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<"verified" | "rosters">(
    "verified",
  );

  const [verifiedSearch, setVerifiedSearch] = useState("");
  const [verifiedSport, setVerifiedSport] = useState("");
  const [verifiedCity, setVerifiedCity] = useState("");
  const [verifiedAvailability, setVerifiedAvailability] = useState("");

  const [search, setSearch] = useState("");
  const [sportFilter, setSportFilter] = useState("");
  const [dismissedError, setDismissedError] = useState(false);
  const [inviteTarget, setInviteTarget] = useState<InvitePlayerTarget | null>(
    null,
  );
  const [inviteNotice, setInviteNotice] = useState<string | null>(null);
  const nearMePref = useNearMePreference();
  const isNearMeActive = isNearMeActivePref(nearMePref);

  const summaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const mySummary =
    customerUser && summaryQuery.data
      ? {
          hasProfile: summaryQuery.data.hasProfile,
          isApproved: summaryQuery.data.isApproved,
          uniquePlayerId: summaryQuery.data.uniquePlayerId,
        }
      : null;

  const verifiedQuery = useVerifiedPlayersListQuery({
    ...(verifiedSearch.trim() ? { search: verifiedSearch.trim() } : {}),
    ...(verifiedSport ? { sport: verifiedSport } : {}),
    ...(verifiedCity.trim() ? { city: verifiedCity.trim() } : {}),
    ...(verifiedAvailability ? { availability: verifiedAvailability } : {}),
    limit: isNearMeActive ? 48 : 36,
  });

  const rosterQuery = usePlayersListQuery({
    ...(sportFilter ? { sportType: sportFilter } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
  });

  const rawVerifiedPlayers = verifiedQuery.data?.players || [];
  const verifiedPlayers = rawVerifiedPlayers.filter((vp) => {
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
    return true;
  });
  const removedSelfCount = rawVerifiedPlayers.length - verifiedPlayers.length;
  const rankedVerifiedEntries = useNearMeRanked(
    verifiedPlayers,
    nearMePref,
    (vp) => ({
      locationText: [vp.city, vp.state].filter(Boolean).join(", "),
    }),
  ).ranked;
  const verifiedTotal = Math.max(
    0,
    (verifiedQuery.data?.total || 0) - removedSelfCount,
  );
  const verifiedLoading = verifiedQuery.isPending && !verifiedQuery.data;
  const players = rosterQuery.data || [];
  const loading = rosterQuery.isPending && !rosterQuery.data;

  const error = dismissedError
    ? null
    : verifiedQuery.isError
    ? extractApiError(verifiedQuery.error, "Unable to load verified players.")
    : rosterQuery.isError
    ? extractApiError(rosterQuery.error, "Unable to load players.")
    : null;
  const setError = (val: string | null) => setDismissedError(val === null);

  useScrollRestoration(`players:${activeTab}:${verifiedSport}:${sportFilter}`, {
    ready: activeTab === "verified" ? !verifiedLoading : !loading,
  });

  return (
    <div className="relative w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-7 space-y-4 sm:space-y-5 pb-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 bg-gradient-to-b from-emerald-500/10 via-transparent to-transparent"
      />

      {/* Header */}
      <header className="space-y-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-600">
            <UserCheck className="w-3.5 h-3.5" />
            {t('players.badge', 'Athlete Directory')}
          </span>
          <h1 className="font-display text-[1.45rem] sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            {t('players.title', 'Players Directory')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl leading-relaxed">
            {t('players.subtitle', 'Discover verified MaidanLive Player IDs and participating match roster athletes.')}
          </p>
        </div>

        <div className="flex items-center">
          {mySummary?.isApproved && mySummary.uniquePlayerId ? (
            <Link
              to="/my-player-id"
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all active:scale-[.97] max-w-full"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {t('playerId.title', 'My Player ID')} ({mySummary.uniquePlayerId})
              </span>
            </Link>
          ) : (
            <Link
              to="/players/register"
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold shadow-md shadow-orange-600/20 transition-all active:scale-[.97]"
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span>
                {mySummary?.hasProfile
                  ? t('players.manageCta', 'Manage Player Registration')
                  : t('players.registerCta', 'Register as a Player')}
              </span>
            </Link>
          )}
        </div>
      </header>

      {/* Mode Tabs — 2 equal-width buttons in one row, equal padding & no cutoff on any screen */}
      <div className="grid grid-cols-2 gap-2 w-full">
        <button
          type="button"
          onClick={() => setActiveTab("verified")}
          className={`min-h-[40px] w-full px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[.97] ${
            activeTab === "verified"
              ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/20"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Verified Players</span>
          <span
            className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] font-bold leading-none shrink-0 ${
              activeTab === "verified"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {verifiedTotal}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("rosters")}
          className={`min-h-[40px] w-full px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[.97] ${
            activeTab === "rosters"
              ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/20"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Users className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Team Rosters</span>
          <span
            className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] font-bold leading-none shrink-0 ${
              activeTab === "rosters"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {players.length}
          </span>
        </button>
      </div>

      {/* Filters panel */}
      <section
        aria-label="Player filters"
        className="bg-white border border-slate-200 rounded-2xl p-2.5 sm:p-3.5 shadow-sm space-y-2.5"
      >
        {activeTab === "verified" ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative min-w-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={verifiedSearch}
                  onChange={(e) => setVerifiedSearch(e.target.value)}
                  placeholder="Name or MLP-ID..."
                  className="w-full min-h-[38px] pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
                />
              </div>
              <input
                type="text"
                value={verifiedCity}
                onChange={(e) => setVerifiedCity(e.target.value)}
                placeholder="Filter by city..."
                className="w-full min-w-0 min-h-[38px] px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={verifiedSport}
                onChange={(e) => setVerifiedSport(e.target.value)}
                aria-label="Filter by sport"
                className="w-full min-w-0 min-h-[38px] px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
              >
                <option value="">All Sports</option>
                {SPORT_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>

              <select
                value={verifiedAvailability}
                onChange={(e) => setVerifiedAvailability(e.target.value)}
                aria-label="Filter by player availability"
                className="w-full min-w-0 min-h-[38px] px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
              >
                <option value="">All Availability</option>
                <option value="AVAILABLE">Available (Teams / Trials)</option>
                <option value="OPEN_TO_JOIN">Open to Join Team</option>
                <option value="LOOKING_FOR_TRIALS">Looking for Trials</option>
              </select>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div className="relative min-w-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search roster players..."
                className="w-full min-h-[38px] pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
              />
            </div>
            <select
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              aria-label="Filter by sport"
              className="w-full min-w-0 min-h-[38px] px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
            >
              <option value="">All Sports</option>
              {SPORT_OPTIONS.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => setError(null)}
      />
      <FeedbackBanner
        type="success"
        message={inviteNotice}
        onDismiss={() => setInviteNotice(null)}
      />

      {activeTab === "verified" ? (
        verifiedLoading ? (
          <CardGridSkeleton count={6} />
        ) : !isOnline && rankedVerifiedEntries.length === 0 ? (
          <OfflineState onRetry={() => setVerifiedSearch((s) => s)} />
        ) : error && rankedVerifiedEntries.length === 0 ? (
          <ErrorState
            message={error}
            onRetry={() => setVerifiedSearch((s) => s)}
          />
        ) : rankedVerifiedEntries.length === 0 ? (
          <EmptyState
            variant="teams"
            icon={<ShieldCheck className="w-6 h-6" />}
            title="No verified players matched"
            description="Adjust your search or city filters — or register to earn an official MaidanLive Player ID."
            action={
              <Link
                to="/players/register"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold shadow-lg shadow-orange-600/20"
              >
                <UserPlus className="w-4 h-4" />
                Register as a Player
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {rankedVerifiedEntries.map(({ item: vp, distanceKm }) => {
              const playerTargetId = vp.uniquePlayerId || vp.id;
              const locLabel = [vp.city, vp.state].filter(Boolean).join(", ");
              const distanceBadge =
                distanceKm !== null
                  ? `${formatDistanceKm(distanceKm)} away`
                  : nearMePref.city &&
                    matchesPreferredCity(locLabel, nearMePref.city)
                  ? "Near You"
                  : "";
              const primarySportHint = vp.sports[0]?.sportName || "";
              return (
                <div
                  key={vp.id}
                  className="bg-white border border-slate-200/90 rounded-2xl p-3.5 sm:p-4 flex flex-col gap-3 shadow-sm hover:shadow-md hover:border-emerald-400 transition-all duration-200"
                >
                  <Link
                    to={`/players/id/${encodeURIComponent(playerTargetId)}`}
                    className="flex items-start gap-3 min-w-0"
                  >
                    <TeamAvatar
                      name={vp.fullName}
                      logoUrl={resolveApiMediaUrl(vp.profilePhotoUrl)}
                      size="lg"
                      variant="player"
                      fallbackMode="initials"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-slate-600">
                        {vp.uniquePlayerId && (
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700 tabular-nums">
                            {vp.isIdentityVerified && (
                              <ShieldCheck className="w-3 h-3 shrink-0" />
                            )}
                            <span>{vp.uniquePlayerId}</span>
                          </span>
                        )}
                        {vp.isMinor && (
                          <span className="text-sky-700 font-semibold">
                            · {vp.ageGroupLabel}
                          </span>
                        )}
                      </div>
                      <h2 className="font-display text-[15px] sm:text-base font-bold text-slate-900 truncate leading-snug">
                        {vp.fullName}
                      </h2>
                      {vp.availabilityStatus &&
                        vp.availabilityStatus !== "NONE" && (
                          <span
                            className={`inline-flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded-md w-fit ${
                              vp.availabilityStatus === "OPEN_TO_JOIN"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {vp.availabilityStatus === "OPEN_TO_JOIN"
                              ? "Open to Join Team"
                              : "Looking for Trials"}
                          </span>
                        )}
                      {(vp.city || vp.state) && (
                        <p className="inline-flex items-center gap-1 text-[11px] text-slate-500 truncate max-w-full pt-0.5">
                          <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                          <span className="truncate">{locLabel}</span>
                          {distanceBadge && (
                            <span className="ml-1 font-mono font-bold text-emerald-700 tabular-nums shrink-0">
                              · {distanceBadge}
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                  </Link>

                  <div className="space-y-0.5 text-[11px] text-slate-600 bg-slate-50/80 border border-slate-100 rounded-xl px-2.5 py-2">
                    {vp.sports.length > 0 ? (
                      <p className="truncate font-semibold text-slate-700">
                        {vp.sports
                          .slice(0, 3)
                          .map((sp) => {
                            const role = sp.playingRole || sp.playingPosition;
                            return role
                              ? `${sp.sportName} (${role})`
                              : sp.sportName;
                          })
                          .join(" · ")}
                      </p>
                    ) : (
                      <p className="text-slate-400">No sport roles listed</p>
                    )}
                    {vp.availabilityNote && (
                      <p className="text-[11px] text-slate-500 line-clamp-1">
                        {vp.availabilityNote}
                      </p>
                    )}
                  </div>

                  <div className="mt-auto pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700 shrink-0">
                      <Award className="w-3.5 h-3.5" />
                      <span className="tabular-nums">
                        {vp.verifiedAchievements.length}
                      </span>
                      <span>Achievements</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {(vp.userId || vp.uniquePlayerId) && (
                        <button
                          type="button"
                          onClick={() =>
                            setInviteTarget({
                              userId: vp.userId,
                              uniquePlayerId: vp.uniquePlayerId,
                              name: vp.fullName,
                              avatarUrl: resolveApiMediaUrl(vp.profilePhotoUrl),
                              sportHint: primarySportHint,
                              city: locLabel,
                            })
                          }
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-[#EA580C] text-[11px] font-bold transition-all active:scale-[.97]"
                        >
                          <UserPlus className="w-3 h-3" />
                          <span>Invite</span>
                        </button>
                      )}
                      <Link
                        to={`/players/id/${encodeURIComponent(playerTargetId)}`}
                        className="min-h-[34px] inline-flex items-center px-2.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 transition-all active:scale-[.97] whitespace-nowrap"
                      >
                        View ID →
                      </Link>
                    </div>
                  </div>
                </div>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {players.map((player) => {
            const teamName =
              typeof player.teamId === "object" && player.teamId
                ? player.teamId.name
                : "";
            return (
              <Link
                key={player.id}
                to={`/players/${player.id}`}
                className="bg-white border border-slate-200/90 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3.5 shadow-sm hover:shadow-md hover:border-emerald-400 transition-all duration-200"
              >
                <TeamAvatar
                  name={player.name}
                  logoUrl={player.avatarUrl}
                  size="lg"
                  variant="player"
                  fallbackMode="initials"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="font-semibold text-[#FF6B00]">
                      {player.sportType}
                    </span>
                    {player.role && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{player.role}</span>
                      </>
                    )}
                    {player.jerseyNumber !== null &&
                      player.jerseyNumber !== undefined && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            #{player.jerseyNumber}
                          </span>
                        </>
                      )}
                  </div>
                  <h2 className="font-display text-base font-bold text-slate-900 truncate">
                    {player.name}
                  </h2>
                  {teamName && (
                    <p className="text-[11px] font-semibold text-emerald-700 truncate">
                      {teamName}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <InvitePlayerToTeamModal
        open={Boolean(inviteTarget)}
        player={inviteTarget}
        onClose={() => setInviteTarget(null)}
        onInvited={(teamName) => {
          setInviteNotice(
            `Squad invitation sent for ${
              inviteTarget?.name || "player"
            } to join ${teamName}.`,
          );
        }}
      />
    </div>
  );
}

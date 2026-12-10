import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, MapPin, Search, ShieldCheck, UserCheck, UserPlus, Users } from 'lucide-react';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { CardGridSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import { NearMeControl } from '../../components/common/NearMeControl.tsx';
import {
  InvitePlayerToTeamModal,
  type InvitePlayerTarget,
} from '../../components/players/InvitePlayerToTeamModal.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import {
  useMyPlayerSummaryQuery,
  usePlayersListQuery,
  useVerifiedPlayersListQuery,
} from '../../hooks/queries/usePlayersQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { formatDistanceKm } from '../../utils/geoDistance.ts';
import {
  isNearMeActivePref,
  matchesPreferredCity,
  useNearMePreference,
  useNearMeRanked,
} from '../../utils/locationPref.ts';

export function PlayersPage() {
  const isOnline = useOnlineStatus();
  const { customerUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'verified' | 'rosters'>('verified');

  const [verifiedSearch, setVerifiedSearch] = useState('');
  const [verifiedSport, setVerifiedSport] = useState('');
  const [verifiedCity, setVerifiedCity] = useState('');
  const [verifiedAvailability, setVerifiedAvailability] = useState('');

  const [search, setSearch] = useState('');
  const [sportFilter, setSportFilter] = useState('');
  const [dismissedError, setDismissedError] = useState(false);
  const [inviteTarget, setInviteTarget] = useState<InvitePlayerTarget | null>(null);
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
  const rankedVerifiedEntries = useNearMeRanked(verifiedPlayers, nearMePref, (vp) => ({
    locationText: [vp.city, vp.state].filter(Boolean).join(', '),
  })).ranked;
  const verifiedTotal = Math.max(0, (verifiedQuery.data?.total || 0) - removedSelfCount);
  const verifiedLoading = verifiedQuery.isPending && !verifiedQuery.data;
  const players = rosterQuery.data || [];
  const loading = rosterQuery.isPending && !rosterQuery.data;

  const error = dismissedError
    ? null
    : verifiedQuery.isError
      ? extractApiError(verifiedQuery.error, 'Unable to load verified players.')
      : rosterQuery.isError
        ? extractApiError(rosterQuery.error, 'Unable to load players.')
        : null;
  const setError = (val: string | null) => setDismissedError(val === null);

  useScrollRestoration(`players:${activeTab}:${verifiedSport}:${sportFilter}`, {
    ready: activeTab === 'verified' ? !verifiedLoading : !loading,
  });

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      {/* Header + CTA */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Players Directory
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Discover verified MaidanLive Player IDs and participating match roster athletes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mySummary?.isApproved && mySummary.uniquePlayerId ? (
            <Link
              to="/my-player-id"
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold whitespace-nowrap shadow-sm transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>My Player ID ({mySummary.uniquePlayerId})</span>
            </Link>
          ) : (
            <Link
              to="/players/register"
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold whitespace-nowrap shadow-sm transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>{mySummary?.hasProfile ? 'Manage Player Registration' : 'Register as a Player'}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('verified')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'verified'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Verified Players</span>
            <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 tabular-nums">
              {verifiedTotal}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rosters')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'rosters'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4 text-slate-500" />
            <span>Match &amp; Team Rosters</span>
            <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700 tabular-nums">
              {players.length}
            </span>
          </button>
        </div>

        {activeTab === 'verified' ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={verifiedSearch}
                onChange={(e) => setVerifiedSearch(e.target.value)}
                placeholder="Name or MLP-ID..."
                className="min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-48 sm:w-56"
              />
            </div>
            <input
              type="text"
              value={verifiedCity}
              onChange={(e) => setVerifiedCity(e.target.value)}
              placeholder="Filter by city..."
              className="min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-36"
            />
            <select
              value={verifiedSport}
              onChange={(e) => setVerifiedSport(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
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
              className="min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
            >
              <option value="">All Availability</option>
              <option value="AVAILABLE">Available (Teams / Trials)</option>
              <option value="OPEN_TO_JOIN">Open to Join Team</option>
              <option value="LOOKING_FOR_TRIALS">Looking for Trials</option>
            </select>
            <NearMeControl defaultCityHint={customerUser?.city || ''} />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search roster players..."
                className="min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-48 sm:w-56"
              />
            </div>
            <select
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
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
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={inviteNotice} onDismiss={() => setInviteNotice(null)} />

      {activeTab === 'verified' ? (
        verifiedLoading ? (
          <CardGridSkeleton count={6} />
        ) : !isOnline && rankedVerifiedEntries.length === 0 ? (
          <OfflineState onRetry={() => setVerifiedSearch((s) => s)} />
        ) : error && rankedVerifiedEntries.length === 0 ? (
          <ErrorState message={error} onRetry={() => setVerifiedSearch((s) => s)} />
        ) : rankedVerifiedEntries.length === 0 ? (
          <EmptyState
            variant="teams"
            icon={<ShieldCheck className="w-6 h-6" />}
            title="No verified players matched"
            description="Adjust your search, city, or Near Me radius filters — or register to earn an official MaidanLive Player ID."
            action={
              <Link
                to="/players/register"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EA580C] text-white text-sm font-semibold hover:bg-[#DC4C04]"
              >
                <UserPlus className="w-4 h-4" />
                Register as a Player
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {rankedVerifiedEntries.map(({ item: vp, distanceKm }) => {
              const playerTargetId = vp.uniquePlayerId || vp.id;
              const locLabel = [vp.city, vp.state].filter(Boolean).join(', ');
              const distanceBadge =
                distanceKm !== null
                  ? `${formatDistanceKm(distanceKm)} away`
                  : nearMePref.city && matchesPreferredCity(locLabel, nearMePref.city)
                    ? 'Near You'
                    : '';
              const primarySportHint = vp.sports[0]?.sportName || '';
              return (
                <div
                  key={vp.id}
                  className="group bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-3.5 hover:border-emerald-500 hover:shadow-sm transition-all"
                >
                  <Link
                    to={`/players/id/${encodeURIComponent(playerTargetId)}`}
                    className="flex items-start gap-4 min-w-0"
                  >
                    <TeamAvatar
                      name={vp.fullName}
                      logoUrl={resolveApiMediaUrl(vp.profilePhotoUrl)}
                      size="lg"
                      variant="player"
                      fallbackMode="initials"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-600">
                        {vp.uniquePlayerId && (
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700 tabular-nums">
                            {vp.isIdentityVerified && <ShieldCheck className="w-3.5 h-3.5" />}
                            <span>{vp.uniquePlayerId}</span>
                          </span>
                        )}
                        {vp.isMinor && (
                          <span className="text-sky-700 font-semibold">
                            · {vp.ageGroupLabel}
                          </span>
                        )}
                        {vp.availabilityStatus && vp.availabilityStatus !== 'NONE' && (
                          <span
                            className={`font-bold ${
                              vp.availabilityStatus === 'OPEN_TO_JOIN'
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            ·{' '}
                            {vp.availabilityStatus === 'OPEN_TO_JOIN'
                              ? 'Open to Join Team'
                              : 'Looking for Trials'}
                          </span>
                        )}
                      </div>
                      <h2 className="font-display text-lg font-bold text-slate-900 truncate group-hover:text-emerald-700 transition-colors">
                        {vp.fullName}
                      </h2>
                      {(vp.city || vp.state) && (
                        <p className="inline-flex items-center gap-1 text-xs text-slate-500 truncate max-w-full">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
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

                  {/* Clean sport roles line + optional availability note */}
                  <div className="space-y-1 text-xs text-slate-600">
                    {vp.sports.length > 0 && (
                      <p className="truncate font-medium text-slate-700">
                        {vp.sports
                          .slice(0, 3)
                          .map((sp) => {
                            const role = sp.playingRole || sp.playingPosition;
                            return role ? `${sp.sportName} (${role})` : sp.sportName;
                          })
                          .join(' · ')}
                      </p>
                    )}
                    {vp.availabilityNote && (
                      <p className="text-xs text-slate-500 line-clamp-1">{vp.availabilityNote}</p>
                    )}
                  </div>

                  <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-amber-700 shrink-0">
                      <Award className="w-3.5 h-3.5" />
                      <span className="tabular-nums">{vp.verifiedAchievements.length}</span>{' '}
                      <span>Achievements</span>
                    </span>
                    <div className="flex items-center gap-2">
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
                          className="min-h-[44px] inline-flex items-center gap-1 px-3 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-[#EA580C] font-semibold transition-colors"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Invite</span>
                        </button>
                      )}
                      <Link
                        to={`/players/id/${encodeURIComponent(playerTargetId)}`}
                        className="min-h-[44px] inline-flex items-center px-2 font-semibold text-emerald-700 hover:underline whitespace-nowrap"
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {players.map((player) => {
            const teamName =
              typeof player.teamId === 'object' && player.teamId ? player.teamId.name : '';
            return (
              <Link
                key={player.id}
                to={`/players/${player.id}`}
                className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-4 hover:border-emerald-400 transition-colors"
              >
                <TeamAvatar
                  name={player.name}
                  logoUrl={player.avatarUrl}
                  size="lg"
                  variant="player"
                  fallbackMode="initials"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{player.sportType}</span>
                    {player.role && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{player.role}</span>
                      </>
                    )}
                    {player.jerseyNumber !== null && player.jerseyNumber !== undefined && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">#{player.jerseyNumber}</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-900 truncate">
                    {player.name}
                  </h2>
                  {teamName && (
                    <p className="text-xs font-medium text-emerald-700 truncate">{teamName}</p>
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
          setInviteNotice(`Squad invitation sent for ${inviteTarget?.name || 'player'} to join ${teamName}.`);
        }}
      />
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BellPlus, Check, Clock, MailCheck, Search, Shield, Users } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { TeamData } from '../../types/index.ts';
import { engagementService } from '../../services/engagement/engagementService.ts';
import { communityService } from '../../services/community/communityService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useMyTeamsQuery, useTeamsListQuery } from '../../hooks/queries/useTeamsQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { CardGridSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import { ShareButton } from '../../components/common/ShareButton.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { buildTeamUrl } from '../../utils/shareUrl.ts';
import { getSportSquadLimits } from '../../utils/sportPositions.ts';

export function TeamsPage() {
  const isOnline = useOnlineStatus();
  const { customerUser, updateCustomerUser } = useAuth();
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab =
    searchParams.get('tab') === 'my-teams' && customerUser ? 'my-teams' : 'all';

  const [activeTab, setActiveTab] = useState<'all' | 'my-teams'>(initialTab);
  const [search, setSearch] = useState('');
  const [sportFilter, setSportFilter] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [inviteBusyToken, setInviteBusyToken] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('tab') === 'my-teams' && customerUser) {
      setActiveTab('my-teams');
    } else if (searchParams.get('tab') !== 'my-teams') {
      setActiveTab('all');
    }
  }, [searchParams, customerUser]);

  const teamParams = {
    ...(sportFilter ? { sportType: sportFilter } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
  };

  const teamsQuery = useTeamsListQuery(teamParams);
  const myTeamsQuery = useMyTeamsQuery(Boolean(customerUser));

  const teams = teamsQuery.data || [];
  const loading = teamsQuery.isPending && !teamsQuery.data;
  const myTeams = customerUser ? myTeamsQuery.data?.teams || [] : [];
  const pendingInvites = customerUser ? myTeamsQuery.data?.pendingInvites || [] : [];
  const pendingRequests = customerUser ? myTeamsQuery.data?.pendingRequests || [] : [];
  const myTeamsLoading = Boolean(customerUser) && myTeamsQuery.isPending && !myTeamsQuery.data;

  const error =
    mutationError ||
    (teamsQuery.isError
      ? extractApiError(teamsQuery.error, 'Unable to load teams.')
      : myTeamsQuery.isError
        ? extractApiError(myTeamsQuery.error, 'Unable to load your teams.')
        : null);

  const loadTeams = useCallback(() => {
    setMutationError(null);
    void teamsQuery.refetch();
  }, [teamsQuery]);

  const loadMyTeams = useCallback(async () => {
    await myTeamsQuery.refetch();
  }, [myTeamsQuery]);

  useScrollRestoration(`teams:${activeTab}:${sportFilter}`, { ready: !loading });

  function switchTab(next: 'all' | 'my-teams') {
    setActiveTab(next);
    if (next === 'my-teams') {
      setSearchParams({ tab: 'my-teams' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  }

  async function handleQuickInviteAction(token: string, action: 'JOIN' | 'DECLINE') {
    try {
      setInviteBusyToken(token);
      setMutationError(null);
      const res = await communityService.respondToTeamInvite(token, action);
      setSuccessMsg(
        action === 'JOIN'
          ? res.status === 'REQUESTED'
            ? 'Join request submitted for captain approval.'
            : 'Joined team! It now appears in My Teams.'
          : 'Team invitation declined.'
      );
      await qc.invalidateQueries({ queryKey: queryKeys.teamsRoot });
    } catch (err) {
      setMutationError(extractApiError(err, 'Unable to respond to team invitation.'));
    } finally {
      setInviteBusyToken(null);
    }
  }

  async function handleFollowToggle(e: React.MouseEvent, team: TeamData) {
    e.preventDefault();
    e.stopPropagation();
    if (!customerUser) {
      setMutationError('Sign in to follow teams and get live match alerts.');
      return;
    }
    const followed = new Set(customerUser.followedTeamIds || []);
    const isFollowing = followed.has(team.id);
    try {
      setBusyId(team.id);
      setMutationError(null);
      const res = isFollowing
        ? await engagementService.unfollowTeam(team.id)
        : await engagementService.followTeam(team.id);
      updateCustomerUser({ ...customerUser, followedTeamIds: res.followedTeamIds });
      qc.setQueriesData<TeamData[]>({ queryKey: ['teams', 'list'] }, (old) =>
        Array.isArray(old)
          ? old.map((t) => (t.id === team.id ? { ...t, followersCount: res.followersCount } : t))
          : old
      );
      void qc.invalidateQueries({ queryKey: ['following'] });
    } catch (err) {
      setMutationError(extractApiError(err, 'Unable to update follow status.'));
    } finally {
      setBusyId(null);
    }
  }

  const followedIds = new Set(customerUser?.followedTeamIds || []);
  const setError = setMutationError;

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Teams</h1>
          <p className="text-sm text-slate-500 mt-1">
            Registered squads and clubs competing across MaidanLive broadcasts.
          </p>
        </div>

        {activeTab === 'all' && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search teams..."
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

      {/* Directory vs My Teams Switcher */}
      {customerUser && (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => switchTab('all')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'all'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Teams
          </button>
          <button
            type="button"
            onClick={() => switchTab('my-teams')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
              activeTab === 'my-teams'
                ? 'bg-[#EA580C] text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>My Teams</span>
            {myTeams.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                  activeTab === 'my-teams'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200 text-slate-800'
                }`}
              >
                {myTeams.length}
              </span>
            )}
            {pendingInvites.length > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[11px] font-bold">
                {pendingInvites.length} invite{pendingInvites.length > 1 ? 's' : ''}
              </span>
            )}
          </button>
        </div>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={successMsg} onDismiss={() => setSuccessMsg(null)} />

      {/* Pending Invites Callout even on All Teams */}
      {customerUser && activeTab === 'all' && pendingInvites.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <MailCheck className="w-5 h-5 text-[#EA580C] shrink-0" />
            <p className="text-sm text-amber-950 font-medium">
              You have <strong>{pendingInvites.length}</strong> pending team squad invitation
              {pendingInvites.length > 1 ? 's' : ''}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => switchTab('my-teams')}
            className="min-h-[40px] px-4 rounded-lg bg-[#EA580C] text-white text-xs font-semibold shrink-0"
          >
            Review Invites in My Teams
          </button>
        </div>
      )}

      {activeTab === 'my-teams' ? (
        <div className="space-y-8">
          {myTeamsLoading ? (
            <CardGridSkeleton count={3} />
          ) : (
            <>
              {/* Pending Invites Section */}
              {pendingInvites.length > 0 && (
                <section className="space-y-3">
                  <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                    <MailCheck className="w-5 h-5 text-[#EA580C]" />
                    <span>Pending Team Invitations ({pendingInvites.length})</span>
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {pendingInvites.map((inv) => (
                      <div
                        key={inv.inviteId}
                        className="bg-white border border-amber-200 rounded-xl p-4 space-y-3 shadow-sm"
                      >
                        <div className="flex items-start gap-3">
                          <TeamAvatar name={inv.teamName} logoUrl={inv.teamLogoUrl} size="md" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#EA580C]">
                              {inv.sportType} {inv.city ? `· ${inv.city}` : ''}
                            </p>
                            <h3 className="font-display text-base font-bold text-slate-900 truncate">
                              {inv.teamName}
                            </h3>
                            <p className="text-xs text-slate-600 mt-0.5">
                              Role: <span className="font-semibold">{inv.roleInTeam}</span>
                              {inv.invitedBy ? ` · Invited by ${inv.invitedBy.name}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={inviteBusyToken === inv.token}
                            onClick={() => handleQuickInviteAction(inv.token, 'JOIN')}
                            className="min-h-[40px] px-4 rounded-lg bg-[#EA580C] text-white text-xs font-semibold hover:bg-[#c2410c] disabled:opacity-60"
                          >
                            Accept &amp; Join
                          </button>
                          <Link
                            to={`/teams/invite/${inv.token}`}
                            className="min-h-[40px] inline-flex items-center px-3.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                          >
                            Preview Squad
                          </Link>
                          <button
                            type="button"
                            disabled={inviteBusyToken === inv.token}
                            onClick={() => handleQuickInviteAction(inv.token, 'DECLINE')}
                            className="min-h-[40px] px-3.5 rounded-lg text-slate-600 hover:bg-slate-100 text-xs font-semibold"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Pending Join Requests Sent */}
              {pendingRequests.length > 0 && (
                <section className="space-y-3">
                  <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-amber-600" />
                    <span>Awaiting Captain Approval ({pendingRequests.length})</span>
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pendingRequests.map((req) => (
                      <Link
                        key={req.membershipId}
                        to={`/teams/${req.teamId}`}
                        className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 hover:border-amber-400 transition-colors"
                      >
                        <TeamAvatar
                          name={req.teamName}
                          logoUrl={req.teamLogoUrl}
                          variant="team"
                          fallbackMode="placeholder"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-900 truncate">{req.teamName}</p>
                          <p className="text-xs text-amber-700 font-medium">
                            {req.sportType} · Approval Pending
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {/* Approved Squads (Unified visibility for Captains & Players) */}
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-600" />
                  <span>My Active Teams ({myTeams.length})</span>
                </h2>
                {myTeams.length === 0 ? (
                  <EmptyState
                    variant="teams"
                    icon={<Users className="w-6 h-6" />}
                    title="You haven't joined any teams yet"
                    description="Teams you create or join via player invite, share link, or QR code appear here."
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {myTeams.map((team) => (
                      <Link
                        key={team.id}
                        to={`/teams/${team.id}`}
                        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-emerald-400 transition-colors"
                      >
                        <div className="flex items-start gap-4">
                          <TeamAvatar
                            name={team.name}
                            logoUrl={team.logoUrl}
                            size="lg"
                            variant="team"
                            fallbackMode="placeholder"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs text-slate-500 font-medium truncate">
                                {team.sportType}
                                {team.shortName ? ` · ${team.shortName}` : ''}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wide ${
                                  team.myRoleInTeam === 'CAPTAIN'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {team.myRoleInTeam}
                              </span>
                            </div>
                            <h3 className="font-display text-lg font-bold text-slate-900 truncate">
                              {team.name}
                            </h3>
                            {team.city && <p className="text-xs text-slate-500">{team.city}</p>}
                            {team.tournamentName && (
                              <p className="text-xs text-emerald-700 font-medium truncate">
                                {team.tournamentName}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                          <div className="flex -space-x-2 overflow-hidden">
                            {team.membersPreview.slice(0, 4).map((m) => (
                              <div
                                key={m.userId}
                                title={m.name}
                                className="relative w-7 h-7 rounded-full ring-2 ring-white bg-[#111827] overflow-hidden flex items-center justify-center text-[10px] font-bold text-white"
                              >
                                <span aria-hidden="true">
                                  {(m.name || 'P').slice(0, 1).toUpperCase()}
                                </span>
                                {m.avatarUrl && (
                                  <img
                                    src={m.avatarUrl}
                                    alt={m.name}
                                    referrerPolicy="no-referrer"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                    className="absolute inset-0 w-full h-full object-cover"
                                  />
                                )}
                              </div>
                            ))}
                          </div>
                          <span className="text-xs font-semibold text-[#EA580C]">
                            {team.memberCount}/
                            {team.maxSquadSize ??
                              getSportSquadLimits(team.sportType).maxSquadSize}{' '}
                            · Open Squad
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      ) : loading ? (
        <CardGridSkeleton count={6} />
      ) : !isOnline && teams.length === 0 ? (
        <OfflineState onRetry={loadTeams} />
      ) : error && teams.length === 0 ? (
        <ErrorState message={error} onRetry={loadTeams} />
      ) : teams.length === 0 ? (
        <EmptyState
          variant="teams"
          icon={<Users className="w-6 h-6" />}
          title="No teams found"
          description="Try clearing your search or filter to view registered squads."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {teams.map((team) => {
            const tourName =
              typeof team.tournamentId === 'object' && team.tournamentId
                ? team.tournamentId.name
                : '';
            const isFollowed = followedIds.has(team.id);
            const followedCount = team.playerCount ?? 0;
            const maxSquad =
              team.maxSquadSize ?? getSportSquadLimits(team.sportType).maxSquadSize;
            const slotsLeft =
              team.slotsAvailable ?? Math.max(0, maxSquad - followedCount);
            const shareUrl = buildTeamUrl(team.id);
            return (
              <div
                key={team.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-4 hover:border-emerald-400 transition-colors"
              >
                <Link to={`/teams/${team.id}`} className="shrink-0">
                  <TeamAvatar
                    name={team.name}
                    logoUrl={team.logoUrl}
                    size="lg"
                    variant="team"
                    fallbackMode="placeholder"
                  />
                </Link>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0 truncate">
                      <span>{team.sportType}</span>
                      {team.shortName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{team.shortName}</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === team.id}
                        onClick={(e) => handleFollowToggle(e, team)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 ${
                          isFollowed
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {isFollowed ? <Check className="w-3 h-3" /> : <BellPlus className="w-3 h-3" />}
                        <span>{isFollowed ? 'Following' : 'Follow'}</span>
                      </button>
                      <ShareButton
                        variant="card-icon"
                        title={team.name}
                        text={`${team.sportType} squad on MaidanLive`}
                        url={shareUrl}
                        shareCard={{
                          type: 'TEAM',
                          teamId: team.id,
                          teamName: team.name,
                          shortName: team.shortName,
                          sport: team.sportType,
                          city: team.city,
                          captainName: team.captainName,
                          tournamentName: tourName || undefined,
                          teamLogoUrl: team.logoUrl,
                          shareUrl,
                        }}
                      />
                    </div>
                  </div>
                  <Link to={`/teams/${team.id}`} className="block space-y-1">
                    <h2 className="font-display text-lg font-bold text-slate-900 truncate hover:text-[#EA580C] transition-colors">
                      {team.name}
                    </h2>
                    {team.city && <p className="text-xs text-slate-500">{team.city}</p>}
                    {team.captainName && (
                      <p className="text-xs text-slate-600">Captain: {team.captainName}</p>
                    )}
                    {tourName && <p className="text-xs text-emerald-700 font-medium">{tourName}</p>}
                    <p className="text-xs font-semibold text-[#EA580C] pt-1 inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      <span>
                        {followedCount}/{maxSquad} Squad ·{' '}
                        {slotsLeft > 0
                          ? `${slotsLeft} slot${slotsLeft === 1 ? '' : 's'} open`
                          : 'Squad Full'}
                      </span>
                    </p>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

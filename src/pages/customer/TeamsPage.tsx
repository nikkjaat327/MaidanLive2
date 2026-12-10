import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BellPlus, Check, Plus, Search, Shield, Users } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { TeamData } from '../../types/index.ts';
import { engagementService } from '../../services/engagement/engagementService.ts';
import { communityService } from '../../services/community/communityService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useMyPlayerSummaryQuery } from '../../hooks/queries/usePlayersQueries.ts';
import { useMyTeamsQuery, useTeamsListQuery } from '../../hooks/queries/useTeamsQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { CardGridSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { Modal } from '../../components/common/Modal.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import { AppImage } from '../../components/common/AppImage.tsx';
import { ShareButton } from '../../components/common/ShareButton.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { buildTeamUrl } from '../../utils/shareUrl.ts';
import { getSportSquadLimits } from '../../utils/sportPositions.ts';
import {
  buildPlayerRegistrationRedirectPath,
  hasCompletedPlayerId,
  isPlayerIdRequiredApiError,
} from '../../utils/playerIdGate.ts';

export function TeamsPage() {
  const isOnline = useOnlineStatus();
  const { customerUser, updateCustomerUser } = useAuth();
  const { customerScope } = useViewerScope();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab =
    searchParams.get('tab') === 'my-teams' && customerUser ? 'my-teams' : 'all';

  const [activeTab, setActiveTab] = useState<'all' | 'my-teams'>(initialTab);
  const [search, setSearch] = useState('');
  const [sportFilter, setSportFilter] = useState('');
  const [recruitingOnly, setRecruitingOnly] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [createDraft, setCreateDraft] = useState({
    name: '',
    shortName: '',
    sportType: 'Cricket',
    city: '',
    captainName: '',
    bio: '',
  });

  const teamParams = {
    ...(sportFilter ? { sportType: sportFilter } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(recruitingOnly ? { recruiting: true } : {}),
  };

  const teamsQuery = useTeamsListQuery(teamParams);
  const myTeamsQuery = useMyTeamsQuery(Boolean(customerUser));
  const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const playerSummary = playerSummaryQuery.data ?? null;

  const teams = teamsQuery.data || [];
  const loading = teamsQuery.isPending && !teamsQuery.data;
  const myTeams = customerUser ? myTeamsQuery.data?.teams || [] : [];
  const hasAnyMyTeams = Boolean(customerUser && myTeams.length > 0);
  const canOpenMyTeamsTab = Boolean(customerUser);
  const myTeamsLoading = Boolean(customerUser) && myTeamsQuery.isPending && !myTeamsQuery.data;

  const handleOpenCreateTeam = useCallback(() => {
    if (!customerUser) {
      navigate('/login');
      return;
    }
    if (!playerSummaryQuery.isPending && !hasCompletedPlayerId(playerSummary)) {
      navigate(buildPlayerRegistrationRedirectPath('/teams?create=1', 'team-create'));
      return;
    }
    setCreateDraft((prev) => ({
      ...prev,
      captainName: prev.captainName || customerUser.name || '',
    }));
    setCreateModalOpen(true);
  }, [customerUser, navigate, playerSummaryQuery.isPending, playerSummary]);

  useEffect(() => {
    if (searchParams.get('tab') === 'my-teams' && canOpenMyTeamsTab) {
      setActiveTab('my-teams');
    } else if (searchParams.get('tab') !== 'my-teams' || !customerUser) {
      setActiveTab('all');
      if (searchParams.get('tab') === 'my-teams' && !customerUser) {
        setSearchParams({}, { replace: true });
      }
    }

    if (searchParams.get('create') === '1') {
      if (!customerUser) {
        navigate('/login');
        return;
      }
      if (playerSummaryQuery.isPending) return;
      if (!hasCompletedPlayerId(playerSummary)) {
        navigate(buildPlayerRegistrationRedirectPath('/teams?create=1', 'team-create'), {
          replace: true,
        });
        return;
      }
      setCreateDraft((prev) => ({
        ...prev,
        captainName: prev.captainName || customerUser.name || '',
      }));
      setCreateModalOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      setSearchParams(next, { replace: true });
    }
  }, [
    searchParams,
    canOpenMyTeamsTab,
    customerUser,
    playerSummaryQuery.isPending,
    playerSummary,
    navigate,
    setSearchParams,
  ]);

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

  useScrollRestoration(`teams:${activeTab}:${sportFilter}`, { ready: !loading });

  function switchTab(next: 'all' | 'my-teams') {
    if (next === 'my-teams' && !canOpenMyTeamsTab) return;
    setActiveTab(next);
    if (next === 'my-teams') {
      setSearchParams({ tab: 'my-teams' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  }

  async function handleCreateTeamSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!createDraft.name.trim()) return;
    try {
      setCreatingTeam(true);
      setMutationError(null);
      const res = await communityService.createMyTeam({
        name: createDraft.name.trim(),
        shortName: createDraft.shortName.trim().toUpperCase() || undefined,
        sportType: createDraft.sportType,
        city: createDraft.city.trim() || undefined,
        captainName: createDraft.captainName.trim() || undefined,
        bio: createDraft.bio.trim() || undefined,
      });
      setCreateModalOpen(false);
      setCreateDraft({
        name: '',
        shortName: '',
        sportType: 'Cricket',
        city: '',
        captainName: customerUser?.name || '',
        bio: '',
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) }),
        qc.invalidateQueries({ queryKey: ['teams', 'list'] }),
      ]);
      if (res?.team?.id) {
        navigate(`/teams/${res.team.id}`);
      }
    } catch (err) {
      if (isPlayerIdRequiredApiError(err)) {
        setCreateModalOpen(false);
        navigate(buildPlayerRegistrationRedirectPath('/teams?create=1', 'team-create'));
        return;
      }
      setMutationError(extractApiError(err, 'Unable to create team right now.'));
    } finally {
      setCreatingTeam(false);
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

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleOpenCreateTeam}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold whitespace-nowrap shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create Team</span>
          </button>

          {activeTab === 'all' && (
            <>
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
                className="min-h-[44px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="">All Sports</option>
                {SPORT_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-pressed={recruitingOnly}
                onClick={() => setRecruitingOnly((prev) => !prev)}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                  recruitingOnly
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Open Trials Only
              </button>
            </>
          )}
        </div>
      </div>

      {/* Directory vs My Teams Switcher */}
      {canOpenMyTeamsTab && (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => switchTab('all')}
            className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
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
            className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
              activeTab === 'my-teams'
                ? 'bg-[#EA580C] text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>My Teams</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums ${
                activeTab === 'my-teams'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 text-slate-800'
              }`}
            >
              {myTeams.length}
            </span>
          </button>
        </div>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

      {activeTab === 'my-teams' && canOpenMyTeamsTab ? (
        <div className="space-y-8">
          {myTeamsLoading ? (
            <CardGridSkeleton count={3} />
          ) : !hasAnyMyTeams ? (
            <EmptyState
              variant="teams"
              icon={<Users className="w-6 h-6" />}
              title="No teams yet"
              description="Create your own squad or request to join a team once your Player ID is complete."
              action={
                <button
                  type="button"
                  onClick={handleOpenCreateTeam}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Team</span>
                </button>
              }
            />
          ) : (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" />
                <span>My Teams ({myTeams.length})</span>
              </h2>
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
                                className="relative w-7 h-7 rounded-full ring-2 ring-white overflow-hidden shrink-0"
                              >
                                <AppImage
                                  src={m.avatarUrl}
                                  name={m.name || 'P'}
                                  alt={m.name}
                                  variant="avatar"
                                  maxWidth={64}
                                  showSkeleton={false}
                                  className="w-full h-full rounded-full text-[10px] font-bold"
                                  fallbackClassName="bg-[#111827] text-white"
                                />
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
            </section>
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
                    {team.recruitingOpen && (
                      <p className="text-xs font-semibold text-emerald-700 truncate">
                        Open for Trials
                        {team.recruitingRoles?.length
                          ? ` · Needs ${team.recruitingRoles.slice(0, 2).join(', ')}`
                          : team.recruitingNote
                            ? ` · ${team.recruitingNote}`
                            : ''}
                      </p>
                    )}
                    <p className="text-xs font-semibold text-[#EA580C] pt-1 flex flex-wrap items-center gap-1.5 tabular-nums">
                      <Users className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {followedCount}/{maxSquad} Squad ·{' '}
                        {slotsLeft > 0
                          ? `${slotsLeft} slot${slotsLeft === 1 ? '' : 's'} open`
                          : 'Squad Full'}
                      </span>
                      {team.hasStartingLineup && (
                        <span className="text-slate-500 font-medium">· Lineup Published</span>
                      )}
                    </p>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Create New Team"
        subtitle="Build your squad, invite verified players, and register for tournaments."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateTeamSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Team Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={createDraft.name}
                onChange={(e) => setCreateDraft((d) => ({ ...d, name: e.target.value }))}
                placeholder="e.g. Rampur Strikers"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sport *
              </label>
              <select
                value={createDraft.sportType}
                onChange={(e) => setCreateDraft((d) => ({ ...d, sportType: e.target.value }))}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {SPORT_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Short Code (Optional)
              </label>
              <input
                type="text"
                maxLength={8}
                value={createDraft.shortName}
                onChange={(e) =>
                  setCreateDraft((d) => ({ ...d, shortName: e.target.value.toUpperCase() }))
                }
                placeholder="e.g. RPS"
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                City / Village
              </label>
              <input
                type="text"
                maxLength={100}
                value={createDraft.city}
                onChange={(e) => setCreateDraft((d) => ({ ...d, city: e.target.value }))}
                placeholder="e.g. Meerut"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Captain Name
              </label>
              <input
                type="text"
                maxLength={120}
                value={createDraft.captainName}
                onChange={(e) => setCreateDraft((d) => ({ ...d, captainName: e.target.value }))}
                placeholder="Captain full name"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Team Bio (Optional)
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={createDraft.bio}
                onChange={(e) => setCreateDraft((d) => ({ ...d, bio: e.target.value }))}
                placeholder="Tell players about your squad, home ground, or playing style..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingTeam || createDraft.name.trim().length < 2}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60"
            >
              {creatingTeam ? 'Creating...' : 'Create Team'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

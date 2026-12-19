import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BellPlus, Check, Search, Shield, Users } from 'lucide-react';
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
import { useLanguage } from '../../context/LanguageContext.tsx';

export function TeamsPage() {
  const isOnline = useOnlineStatus();
  const { customerUser, updateCustomerUser } = useAuth();
  const { t } = useLanguage();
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
    <div className="relative w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6 pb-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-gradient-to-b from-emerald-500/10 via-transparent to-transparent"
      />

      {/* Header */}
      <header className="space-y-4">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-600">
            <Users className="w-3.5 h-3.5" />
            {t('teams.badge', 'Squads & Clubs')}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.1rem] font-extrabold tracking-tight text-slate-900 mt-1">
            {t('teams.title', 'Teams')}
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-xl">
            {t('teams.subtitle', 'Registered squads and clubs competing across MaidanLive broadcasts.')}
          </p>
        </div>

        {/* Single-row compact switcher: [All Teams] [My Teams] [+ filters on All] */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => switchTab('all')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all active:scale-[.97] ${
              activeTab === 'all'
                ? 'bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/20'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span>{t('teams.allTeams', 'All Teams')}</span>
            <span className="font-mono text-[10px] opacity-80">({teams.length})</span>
          </button>

          {canOpenMyTeamsTab && (
            <button
              type="button"
              onClick={() => switchTab('my-teams')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all active:scale-[.97] ${
                activeTab === 'my-teams'
                  ? 'bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>My Teams</span>
              <span
                className={`px-1 py-0.5 rounded font-mono text-[10px] font-bold leading-none ${
                  activeTab === 'my-teams'
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-slate-700'
                }`}
              >
                {myTeams.length}
              </span>
            </button>
          )}
        </div>
      </header>

      {/* Filters row (only on All Teams tab) */}
      {activeTab === 'all' && (
        <section
          aria-label="Team filters"
          className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-2xl p-2.5 sm:p-3 shadow-sm"
        >
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teams..."
              className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
            />
          </div>

          <select
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value)}
            className="min-h-[40px] px-3 py-2 text-xs sm:text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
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
            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-all active:scale-[.97] ${
              recruitingOnly
                ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 border-transparent text-white shadow-md shadow-emerald-600/20'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
            <span>Open Trials Only</span>
          </button>
        </section>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

      {activeTab === 'my-teams' && canOpenMyTeamsTab ? (
        <div className="space-y-6">
          {myTeamsLoading ? (
            <CardGridSkeleton count={3} />
          ) : !hasAnyMyTeams ? (
            <EmptyState
              variant="teams"
              icon={<Users className="w-6 h-6" />}
              title="No teams yet"
              description="Tap + in the navigation bar to create your own squad, or accept a team invite once your Player ID is complete."
            />
          ) : (
            <section className="space-y-3.5">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </span>
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                  My Teams{' '}
                  <span className="text-xs font-semibold text-emerald-600">
                    ({myTeams.length})
                  </span>
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {myTeams.map((team) => (
                  <Link
                    key={team.id}
                    to={`/teams/${team.id}`}
                    className="group bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 shadow-sm hover:shadow-xl hover:border-emerald-400 hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <div className="flex items-start gap-3.5">
                      <TeamAvatar
                        name={team.name}
                        logoUrl={team.logoUrl}
                        size="lg"
                        variant="team"
                        fallbackMode="placeholder"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-500 font-semibold truncate">
                            {team.sportType}
                            {team.shortName ? ` · ${team.shortName}` : ''}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide shrink-0 ${
                              team.myRoleInTeam === 'CAPTAIN'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {team.myRoleInTeam}
                          </span>
                        </div>
                        <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate group-hover:text-emerald-700 transition-colors">
                          {team.name}
                        </h3>
                        {team.city && (
                          <p className="text-xs text-slate-500 truncate">{team.city}</p>
                        )}
                        {team.tournamentName && (
                          <p className="text-xs text-emerald-700 font-semibold truncate">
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
                      <span className="text-[11px] font-bold text-[#FF6B00] tabular-nums">
                        {team.memberCount}/
                        {team.maxSquadSize ?? getSportSquadLimits(team.sportType).maxSquadSize}{' '}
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                className="group bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 hover:border-emerald-400 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200"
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
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 min-w-0 truncate font-semibold">
                      <span className="truncate">{team.sportType}</span>
                      {team.shortName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono shrink-0">{team.shortName}</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === team.id}
                        onClick={(e) => handleFollowToggle(e, team)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 transition-all active:scale-[.97] disabled:opacity-60 ${
                          isFollowed
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {isFollowed ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <BellPlus className="w-3 h-3" />
                        )}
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
                    <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate group-hover:text-emerald-700 transition-colors">
                      {team.name}
                    </h2>
                    {team.city && (
                      <p className="text-xs text-slate-500 truncate">{team.city}</p>
                    )}
                    {team.captainName && (
                      <p className="text-xs text-slate-600 truncate">
                        Captain: {team.captainName}
                      </p>
                    )}
                    {tourName && (
                      <p className="text-xs text-emerald-700 font-semibold truncate">{tourName}</p>
                    )}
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
                    <p className="text-xs font-bold text-[#FF6B00] pt-1 flex flex-wrap items-center gap-1.5 tabular-nums">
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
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
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Sport *
              </label>
              <select
                value={createDraft.sportType}
                onChange={(e) => setCreateDraft((d) => ({ ...d, sportType: e.target.value }))}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30"
              >
                {SPORT_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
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
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono uppercase bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                City / Village
              </label>
              <input
                type="text"
                maxLength={100}
                value={createDraft.city}
                onChange={(e) => setCreateDraft((d) => ({ ...d, city: e.target.value }))}
                placeholder="e.g. Meerut"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Captain Name
              </label>
              <input
                type="text"
                maxLength={120}
                value={createDraft.captainName}
                onChange={(e) => setCreateDraft((d) => ({ ...d, captainName: e.target.value }))}
                placeholder="Captain full name"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Team Bio (Optional)
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={createDraft.bio}
                onChange={(e) => setCreateDraft((d) => ({ ...d, bio: e.target.value }))}
                placeholder="Tell players about your squad, home ground, or playing style..."
                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition-all active:scale-[.97]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingTeam || createDraft.name.trim().length < 2}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-lg shadow-orange-600/20 disabled:opacity-60 transition-all active:scale-[.97]"
            >
              {creatingTeam ? 'Creating...' : 'Create Team'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
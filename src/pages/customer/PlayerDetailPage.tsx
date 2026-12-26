import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Award, BarChart3, BellPlus, Check, MessageCircle, User } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { engagementService } from '../../services/engagement/engagementService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { queryKeys } from '../../cache/queryKeys.ts';
import { usePlayerDetailQuery } from '../../hooks/queries/usePlayersQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { DetailPageSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import { ShareButton } from '../../components/common/ShareButton.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { buildPlayerUrl } from '../../utils/shareUrl.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

export function PlayerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { customerUser, updateCustomerUser } = useAuth();
  const { t } = useLanguage();
  const qc = useQueryClient();
  const playerQuery = usePlayerDetailQuery(id);

  const player = playerQuery.data?.player || null;
  const totals = playerQuery.data?.totals || {};
  const matchStats = playerQuery.data?.matchStats || [];
  const loading = playerQuery.isPending && !playerQuery.data;

  const [followBusy, setFollowBusy] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [errorDismissed, setErrorDismissed] = useState(false);
  const error =
    mutationError ||
    (!errorDismissed && playerQuery.isError
      ? extractApiError(playerQuery.error, 'Unable to load player profile.')
      : null);

  const loadPlayerProfile = useCallback(async () => {
    setErrorDismissed(false);
    await playerQuery.refetch();
  }, [playerQuery]);

  usePullToRefresh(loadPlayerProfile);
  useScrollRestoration(id ? `player_detail:${id}` : undefined, { ready: !loading });

  async function handleToggleFollow() {
    if (!player) return;
    if (!customerUser) {
      setMutationError('Sign in to follow this player and receive match alerts.');
      return;
    }
    const isFollowing = (customerUser.followedPlayerIds || []).includes(player.id);
    try {
      setFollowBusy(true);
      setMutationError(null);
      const res = isFollowing
        ? await engagementService.unfollowPlayer(player.id)
        : await engagementService.followPlayer(player.id);
      updateCustomerUser({ ...customerUser, followedPlayerIds: res.followedPlayerIds });
      if (id) {
        qc.setQueryData(queryKeys.playerDetail(id), (old: any) =>
          old?.player
            ? { ...old, player: { ...old.player, followersCount: res.followersCount } }
            : old
        );
      }
      void qc.invalidateQueries({ queryKey: queryKeys.playersRoot });
      void qc.invalidateQueries({ queryKey: ['following'] });
    } catch (err) {
      setMutationError(extractApiError(err, 'Failed to update player follow status.'));
    } finally {
      setFollowBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8">
        <DetailPageSkeleton />
      </div>
    );
  }

  if (!player) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-4">
        {!isOnline ? (
          <OfflineState onRetry={() => void loadPlayerProfile()} />
        ) : (
          <ErrorState
            title={t('players.unavailable', 'Player unavailable')}
            message={error || 'Player not found.'}
            onRetry={() => void loadPlayerProfile()}
          />
        )}
      </div>
    );
  }

  const teamObj = typeof player.teamId === 'object' && player.teamId ? player.teamId : null;
  const isFollowing = Boolean(customerUser?.followedPlayerIds?.includes(player.id));

  const statSummaryCards =
    player.sportType === 'Cricket'
      ? [
          { label: 'Matches', val: totals.matches || 0 },
          { label: 'Runs', val: totals.runs || 0 },
          { label: 'Wickets', val: totals.wickets || 0 },
          { label: 'MVP Awards', val: totals.mvpAwards || 0 },
        ]
      : player.sportType === 'Kabaddi'
        ? [
            { label: 'Matches', val: totals.matches || 0 },
            { label: 'Raid Points', val: totals.raidPoints || 0 },
            { label: 'Tackle Points', val: totals.tacklePoints || 0 },
            { label: 'MVP Awards', val: totals.mvpAwards || 0 },
          ]
        : player.sportType === 'Football'
          ? [
              { label: 'Matches', val: totals.matches || 0 },
              { label: 'Goals', val: totals.goals || 0 },
              { label: 'Assists', val: totals.assists || 0 },
              { label: 'MVP Awards', val: totals.mvpAwards || 0 },
            ]
          : [
              { label: 'Matches', val: totals.matches || 0 },
              { label: 'Attack Pts', val: totals.attackPoints || 0 },
              { label: 'Blocks & Aces', val: (totals.blockPoints || 0) + (totals.serveAces || 0) },
              { label: 'MVP Awards', val: totals.mvpAwards || 0 },
            ];

  const mvpMatches = matchStats.filter((st) => st.isMvp);

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      <FeedbackBanner
        type="error"
        message={error}
        onDismiss={() => {
          setMutationError(null);
          setErrorDismissed(true);
        }}
      />

      {/* Player Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <TeamAvatar
            name={player.name}
            logoUrl={player.avatarUrl}
            size="lg"
            variant="player"
            fallbackMode="initials"
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-900">{player.sportType}</span>
              {player.role && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{player.role}</span>
                </>
              )}
              {player.jerseyNumber !== null && player.jerseyNumber !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-bold text-slate-800">#{player.jerseyNumber}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {player.followersCount || 0} follower{(player.followersCount || 0) === 1 ? '' : 's'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {player.name}
            </h1>
            {teamObj && (
              <Link
                to={`/teams/${teamObj._id}`}
                className="inline-block text-sm font-semibold text-emerald-700 hover:underline"
              >
                {teamObj.name}
              </Link>
            )}
            {(player.battingStyle || player.bowlingStyle) && (
              <p className="text-xs text-slate-500">
                {[player.battingStyle, player.bowlingStyle].filter(Boolean).join(' · ')}
              </p>
            )}
            {player.bio && <p className="text-sm text-slate-600 pt-1 max-w-xl">{player.bio}</p>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={followBusy}
            onClick={handleToggleFollow}
            className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              isFollowing
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {isFollowing ? <Check className="w-4 h-4" /> : <BellPlus className="w-4 h-4" />}
            <span>{isFollowing ? 'Following Player' : 'Follow Player'}</span>
          </button>
          {(player.username || player.userId) && (
            <Link
              to={
                player.username
                  ? `/u/${encodeURIComponent(player.username)}`
                  : `/users/${encodeURIComponent(player.userId || '')}`
              }
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 text-xs font-bold transition-colors"
            >
              <User className="w-4 h-4 text-[#FF6B00]" />
              <span>View Profile</span>
            </Link>
          )}
          {player.userId && player.userId !== customerUser?.id && (
            <button
              type="button"
              onClick={() =>
                navigate(
                  customerUser
                    ? `/messages?userId=${encodeURIComponent(player.userId || '')}`
                    : '/login'
                )
              }
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-xs font-bold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat</span>
            </button>
          )}
          <ShareButton
            title={player.name}
            text={`View ${player.name}'s stats on MaidanLive`}
            url={buildPlayerUrl(player.id)}
            shareCard={{
              type: 'PLAYER_AWARD',
              playerName: player.name,
              sport: player.sportType,
              teamName: teamObj?.name,
              role: player.role,
              jerseyNumber: player.jerseyNumber,
              avatarUrl: player.avatarUrl,
              mvpAwards: totals.mvpAwards || 0,
              stats: statSummaryCards.map((c) => ({ label: c.label, value: c.val })),
              shareUrl: buildPlayerUrl(player.id),
            }}
          />
        </div>
      </div>

      {/* Verified Stats */}
      {matchStats.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-2">
          <BarChart3 className="w-6 h-6 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">
            No verified match statistics recorded yet
          </p>
          <p className="text-xs text-slate-500">
            Statistics appear here automatically once scorers record verified match events or match stat sheets.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {statSummaryCards.map((c) => (
              <div
                key={c.label}
                className="bg-white border border-slate-200 rounded-xl p-4 text-center"
              >
                <p className="text-xs text-slate-500">{c.label}</p>
                <p className="font-mono text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {c.val}
                </p>
              </div>
            ))}
          </div>

          {mvpMatches.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
              <p className="text-xs font-bold text-amber-900 inline-flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-600" />
                <span>Player of the Match Honours ({mvpMatches.length})</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {mvpMatches.map((st) => {
                  const streamObj =
                    typeof st.liveStreamId === 'object' && st.liveStreamId
                      ? (st.liveStreamId as any)
                      : null;
                  const streamId = streamObj?._id || st.liveStreamId;
                  const title =
                    streamObj?.matchTitle ||
                    [streamObj?.teamAName, streamObj?.teamBName].filter(Boolean).join(' vs ') ||
                    'Match';
                  return (
                    <Link
                      key={st._id || st.id}
                      to={`/live/${streamId}`}
                      className="px-3 py-1.5 rounded-lg bg-white border border-amber-200 text-xs font-semibold text-amber-950 hover:border-amber-400"
                    >
                      {title}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">Match-by-Match History</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Match</th>
                    {player.sportType === 'Cricket' && (
                      <>
                        <th className="px-3 py-2.5 text-right">Runs</th>
                        <th className="px-3 py-2.5 text-right">Wkts</th>
                      </>
                    )}
                    {player.sportType === 'Kabaddi' && (
                      <>
                        <th className="px-3 py-2.5 text-right">Raid Pts</th>
                        <th className="px-3 py-2.5 text-right">Tackle Pts</th>
                      </>
                    )}
                    {player.sportType === 'Football' && (
                      <>
                        <th className="px-3 py-2.5 text-right">Goals</th>
                        <th className="px-3 py-2.5 text-right">Assists</th>
                      </>
                    )}
                    {player.sportType === 'Volleyball' && (
                      <>
                        <th className="px-3 py-2.5 text-right">Attacks</th>
                        <th className="px-3 py-2.5 text-right">Blocks / Aces</th>
                      </>
                    )}
                    <th className="px-4 py-2.5 text-right">MVP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {matchStats.map((st) => {
                    const streamObj =
                      typeof st.liveStreamId === 'object' && st.liveStreamId
                        ? (st.liveStreamId as any)
                        : null;
                    const streamId = streamObj?._id || st.liveStreamId;
                    const title =
                      streamObj?.matchTitle ||
                      [streamObj?.teamAName, streamObj?.teamBName].filter(Boolean).join(' vs ') ||
                      'Match';
                    return (
                      <tr key={st._id || st.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-semibold">
                          <Link to={`/live/${streamId}`} className="text-slate-900 hover:text-emerald-700">
                            {title}
                          </Link>
                        </td>
                        {player.sportType === 'Cricket' && (
                          <>
                            <td className="px-3 py-2.5 text-right font-mono">{st.runs}</td>
                            <td className="px-3 py-2.5 text-right font-mono">{st.wickets}</td>
                          </>
                        )}
                        {player.sportType === 'Kabaddi' && (
                          <>
                            <td className="px-3 py-2.5 text-right font-mono">{st.raidPoints}</td>
                            <td className="px-3 py-2.5 text-right font-mono">{st.tacklePoints}</td>
                          </>
                        )}
                        {player.sportType === 'Football' && (
                          <>
                            <td className="px-3 py-2.5 text-right font-mono">{st.goals}</td>
                            <td className="px-3 py-2.5 text-right font-mono">{st.assists}</td>
                          </>
                        )}
                        {player.sportType === 'Volleyball' && (
                          <>
                            <td className="px-3 py-2.5 text-right font-mono">{st.attackPoints}</td>
                            <td className="px-3 py-2.5 text-right font-mono">
                              {st.blockPoints} / {st.serveAces}
                            </td>
                          </>
                        )}
                        <td className="px-4 py-2.5 text-right font-mono">
                          {st.isMvp ? <span className="text-amber-600 font-bold">YES</span> : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

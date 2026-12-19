import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Clock,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  communityService,
  type TeamInvitePreviewPayload,
} from '../../services/community/communityService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useMyPlayerSummaryQuery } from '../../hooks/queries/usePlayersQueries.ts';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import {
  buildPlayerRegistrationRedirectPath,
  hasCompletedPlayerId,
  isPlayerIdRequiredApiError,
} from '../../utils/playerIdGate.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

export function TeamInvitePreviewPage() {
  const { token = '' } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const viaQr = searchParams.get('qr') === '1';
  const { customerUser } = useAuth();
  const { t } = useLanguage();
  const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const playerIdComplete = hasCompletedPlayerId(playerSummaryQuery.data);
  const currentInvitePath = `/teams/invite/${token}${viaQr ? '?qr=1' : ''}`;

  const [preview, setPreview] = useState<TeamInvitePreviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionResult, setActionResult] = useState<{
    status: string;
    teamId: string;
  } | null>(null);

  const loadPreview = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await communityService.previewTeamInvite(token, Boolean(customerUser));
      setPreview(data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load this team invitation.'));
    } finally {
      setLoading(false);
    }
  }, [token, customerUser]);

  useEffect(() => {
    void loadPreview();
  }, [loadPreview]);

  async function handleRespond(action: 'JOIN' | 'DECLINE') {
    if (!token || !customerUser) return;
    if (action === 'JOIN' && !playerSummaryQuery.isPending && !playerIdComplete) {
      navigate(buildPlayerRegistrationRedirectPath(currentInvitePath, 'team-join'));
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      const res = await communityService.respondToTeamInvite(token, action, viaQr);
      setActionResult({ status: res.status, teamId: res.teamId });
      await loadPreview();
    } catch (err) {
      if (isPlayerIdRequiredApiError(err)) {
        navigate(buildPlayerRegistrationRedirectPath(currentInvitePath, 'team-join'));
        return;
      }
      setError(extractApiError(err, 'Unable to process your response.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      <Link
        to="/teams"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t('teams.allTeams', 'All Teams')}</span>
      </Link>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 animate-pulse">
          <div className="h-14 bg-slate-200 rounded-xl w-3/4" />
          <div className="h-24 bg-slate-200 rounded-xl" />
          <div className="h-11 bg-slate-200 rounded-xl" />
        </div>
      ) : !preview ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="font-display text-xl font-bold text-slate-900">
            {t('invite.teamUnavailable', 'Team Invite Unavailable')}
          </h1>
          <p className="text-sm text-slate-600">
            {error || 'This team invite link is invalid, revoked, or has expired.'}
          </p>
          <Link
            to="/teams"
            className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
          >
            {t('invite.browseTeams', 'Browse Teams')}
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          {/* Header Banner */}
          <div className="bg-slate-900 text-white px-6 py-6 space-y-4">
            <div className="flex items-start gap-4">
              <TeamAvatar
                name={preview.team.name}
                logoUrl={preview.team.logoUrl}
                size="lg"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  <span className="font-semibold text-amber-400">{preview.team.sportType}</span>
                  {preview.team.shortName && (
                    <span className="font-mono">· {preview.team.shortName}</span>
                  )}
                  {preview.team.city && <span>· {preview.team.city}</span>}
                </div>
                <h1 className="font-display text-2xl font-bold text-white leading-tight">
                  {preview.team.name}
                </h1>
                {preview.team.tournamentName && (
                  <p className="text-xs text-emerald-300 font-medium">
                    {preview.team.tournamentName}
                  </p>
                )}
              </div>
            </div>

            {preview.invitedBy && (
              <div className="flex items-center gap-2 text-xs text-slate-300 pt-2 border-t border-white/10">
                <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Invited by{' '}
                  <strong className="text-white">{preview.invitedBy.name}</strong>
                  {preview.invitedBy.username ? ` (@${preview.invitedBy.username})` : ''}
                </span>
              </div>
            )}
          </div>

          {/* Team Details & Squad Preview */}
          <div className="p-6 space-y-6">
            {preview.team.bio && (
              <p className="text-sm text-slate-600 leading-relaxed">{preview.team.bio}</p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <p className="text-slate-500">Squad Members</p>
                <p className="font-mono text-lg font-bold text-slate-900 mt-0.5">
                  {preview.members.length}
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <p className="text-slate-500">Captain</p>
                <p className="font-semibold text-slate-900 mt-0.5 truncate">
                  {preview.team.captainName || preview.invitedBy?.name || 'Assigned'}
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 col-span-2 sm:col-span-1">
                <p className="text-slate-500">Join Mode</p>
                <p className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {preview.invite.inviteType === 'DIRECT_USER' ||
                    !preview.invite.requiresCaptainApproval
                      ? 'Direct Join'
                      : 'Captain Approval'}
                  </span>
                </p>
              </div>
            </div>

            {/* Current Approved Squad Roster */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#EA580C]" />
                  <span>Current Squad ({preview.members.length})</span>
                </h2>
                <Link
                  to={`/teams/${preview.team.id}`}
                  className="text-xs font-semibold text-[#EA580C] hover:underline"
                >
                  Open Full Team Page
                </Link>
              </div>
              {preview.members.length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3">
                  No squad players added yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {preview.members.slice(0, 8).map((m) => (
                    <div
                      key={m.userId}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50/70"
                    >
                      <TeamAvatar name={m.name} logoUrl={m.avatarUrl} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-semibold text-slate-900 truncate">
                            {m.name}
                          </span>
                          {m.isVerifiedPlayer && (
                            <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {m.roleInTeam}
                          {m.username ? ` · @${m.username}` : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Action / Confirmation Block — NEVER auto-joins */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              {actionResult ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-900 font-semibold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>
                      {actionResult.status === 'JOINED' || actionResult.status === 'ALREADY_MEMBER'
                        ? `You are now part of ${preview.team.name}!`
                        : actionResult.status === 'REQUESTED'
                          ? `Join request sent to ${preview.team.name}'s captain.`
                          : `You declined the invitation to ${preview.team.name}.`}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link
                      to={`/teams/${preview.team.id}`}
                      className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                    >
                      View Team Squad
                    </Link>
                    <Link
                      to="/teams?tab=my-teams"
                      className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold"
                    >
                      Go to My Teams
                    </Link>
                  </div>
                </div>
              ) : preview.viewerMembership?.status === 'APPROVED' ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>
                      You are already an approved {preview.viewerMembership.roleInTeam} in this team.
                    </span>
                  </div>
                  <Link
                    to={`/teams/${preview.team.id}`}
                    className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl bg-emerald-700 text-white text-xs font-semibold shrink-0"
                  >
                    Open Team
                  </Link>
                </div>
              ) : preview.viewerMembership?.status === 'PENDING_REQUEST' ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2.5 text-sm text-amber-900">
                  <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                  <span>
                    Your request to join <strong>{preview.team.name}</strong> is awaiting captain approval.
                  </span>
                </div>
              ) : !preview.isValid ? (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2.5 text-sm text-red-800">
                  <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                  <span>{preview.invalidReason || 'This team invitation is no longer active.'}</span>
                </div>
              ) : preview.isWrongUser ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                  This direct team invitation was sent to another player account. Sign in with the invited account to accept or decline it.
                </div>
              ) : !customerUser ? (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700">
                    Sign in to accept this invitation and join <strong>{preview.team.name}</strong>.
                  </div>
                  <Link
                    to={`/login?redirect=${encodeURIComponent(currentInvitePath)}`}
                    className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold"
                  >
                    Sign In to Join Team
                  </Link>
                </div>
              ) : !playerSummaryQuery.isPending && !playerIdComplete ? (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 text-xs sm:text-sm text-orange-950">
                    Complete your Verified Player ID before joining <strong>{preview.team.name}</strong>.
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to={buildPlayerRegistrationRedirectPath(currentInvitePath, 'team-join')}
                      className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold"
                    >
                      Complete Player ID to Join
                    </Link>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleRespond('DECLINE')}
                      className="min-h-[44px] px-5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"
                    >
                      {submitting ? 'Processing...' : 'Decline Invite'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleRespond('JOIN')}
                    className="min-h-[44px] px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold disabled:opacity-60"
                  >
                    {submitting
                      ? 'Joining...'
                      : preview.invite.inviteType === 'LINK_OR_QR' &&
                          preview.invite.requiresCaptainApproval
                        ? 'Request to Join Team'
                        : 'Accept & Join Team'}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleRespond('DECLINE')}
                    className="min-h-[44px] px-5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"
                  >
                    {submitting ? 'Processing...' : 'Decline Invite'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

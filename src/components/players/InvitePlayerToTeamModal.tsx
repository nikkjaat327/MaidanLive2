import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2, Shield, UserPlus, Users } from 'lucide-react';
import { Modal } from '../common/Modal.tsx';
import { TeamAvatar } from '../common/TeamAvatar.tsx';
import { FeedbackBanner } from '../common/FeedbackBanner.tsx';
import { useAuth } from '../../hooks/useAuth.ts';
import { useMyTeamsQuery } from '../../hooks/queries/useTeamsQueries.ts';
import { communityService, type TeamRoleInTeam } from '../../services/community/communityService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';

export interface InvitePlayerTarget {
  userId?: string;
  uniquePlayerId?: string | null;
  name: string;
  avatarUrl?: string;
  sportHint?: string;
  city?: string;
}

interface InvitePlayerToTeamModalProps {
  open: boolean;
  player: InvitePlayerTarget | null;
  onClose: () => void;
  onInvited?: (teamName: string) => void;
}

const ROLE_OPTIONS: Array<{ value: TeamRoleInTeam; label: string }> = [
  { value: 'PLAYER', label: 'Squad Player' },
  { value: 'VICE_CAPTAIN', label: 'Vice Captain' },
  { value: 'MANAGER', label: 'Team Manager' },
  { value: 'COACH', label: 'Team Coach' },
];

export function InvitePlayerToTeamModal({
  open,
  player,
  onClose,
  onInvited,
}: InvitePlayerToTeamModalProps) {
  const { customerUser } = useAuth();
  const myTeamsQuery = useMyTeamsQuery(Boolean(open && customerUser));

  const eligibleTeams = useMemo(() => {
    const rows = myTeamsQuery.data?.teams || [];
    return rows.filter(
      (t) =>
        (!t.status || t.status === 'ACTIVE') &&
        (t.isCreator ||
          t.myRoleInTeam === 'CAPTAIN' ||
          t.myPermissions?.invitePlayers)
    );
  }, [myTeamsQuery.data?.teams]);

  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [roleInTeam, setRoleInTeam] = useState<TeamRoleInTeam>('PLAYER');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTeamName, setSentTeamName] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setError(null);
      setSentTeamName(null);
      setSubmitting(false);
      return;
    }
    setRoleInTeam('PLAYER');
    setError(null);
    setSentTeamName(null);
  }, [open, player?.userId, player?.uniquePlayerId]);

  useEffect(() => {
    if (!open || eligibleTeams.length === 0) return;
    if (selectedTeamId && eligibleTeams.some((t) => t.id === selectedTeamId)) return;
    const sportMatch = player?.sportHint
      ? eligibleTeams.find(
          (t) => t.sportType.toLowerCase() === player.sportHint!.toLowerCase()
        )
      : undefined;
    setSelectedTeamId((sportMatch || eligibleTeams[0]).id);
  }, [open, eligibleTeams, player?.sportHint, selectedTeamId]);

  if (!player) return null;

  const selectedTeam = eligibleTeams.find((t) => t.id === selectedTeamId) || null;

  async function handleSendInvite() {
    if (!player || !selectedTeamId) return;
    if (!player.userId && !player.uniquePlayerId) {
      setError('Player identifier unavailable for direct invitation.');
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      await communityService.inviteUserToTeam(selectedTeamId, {
        ...(player.userId ? { targetUserId: player.userId } : {}),
        ...(player.uniquePlayerId ? { uniquePlayerId: player.uniquePlayerId } : {}),
        roleInTeam,
      });
      const teamName = selectedTeam?.name || 'your team';
      setSentTeamName(teamName);
      onInvited?.(teamName);
    } catch (err) {
      setError(extractApiError(err, 'Unable to send team invitation.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Invite Player to Team"
      subtitle="Send a direct squad invitation from your captain or manager rosters."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <TeamAvatar name={player.name} logoUrl={player.avatarUrl} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900 truncate">{player.name}</p>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {[player.uniquePlayerId, player.sportHint, player.city].filter(Boolean).join(' · ') ||
                'MaidanLive Athlete'}
            </p>
          </div>
        </div>

        <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

        {!customerUser ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
            <p className="text-sm text-slate-700 font-medium">
              Sign in as a team captain or manager to invite {player.name}.
            </p>
            <Link
              to="/login"
              onClick={onClose}
              className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold"
            >
              Sign In to Continue
            </Link>
          </div>
        ) : sentTeamName ? (
          <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <div>
              <p className="text-sm font-bold text-slate-900">Invitation Sent</p>
              <p className="text-xs text-slate-600 mt-1">
                {player.name} has been invited to join <span className="font-semibold">{sentTeamName}</span>. They can accept directly from their notifications.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
            >
              Done
            </button>
          </div>
        ) : myTeamsQuery.isLoading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
            <span>Loading your teams…</span>
          </div>
        ) : eligibleTeams.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
            <Users className="w-7 h-7 text-slate-400 mx-auto" />
            <div>
              <p className="text-sm font-bold text-slate-900">No Captain Teams Found</p>
              <p className="text-xs text-slate-500 mt-1">
                Create a team or ask your captain for player invite permission to recruit athletes.
              </p>
            </div>
            <Link
              to="/teams?create=1"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold"
            >
              <Shield className="w-4 h-4" />
              <span>Create a Team</span>
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Select Your Team
              </label>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-0.5">
                {eligibleTeams.map((team) => {
                  const active = team.id === selectedTeamId;
                  return (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => setSelectedTeamId(team.id)}
                      className={`w-full min-h-[54px] flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors ${
                        active
                          ? 'border-[#EA580C] bg-orange-50/70'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <TeamAvatar name={team.name} logoUrl={team.logoUrl} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900 truncate">{team.name}</p>
                        <p className="text-xs text-slate-500 truncate tabular-nums">
                          {team.sportType} · {team.playerCount}/{team.maxSquadSize || 18} players
                          {team.city ? ` · ${team.city}` : ''}
                        </p>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                          active ? 'border-[#EA580C] bg-[#EA580C]' : 'border-slate-300'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="invite-role-select"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                Squad Role
              </label>
              <select
                id="invite-role-select"
                value={roleInTeam}
                onChange={(e) => setRoleInTeam(e.target.value as TeamRoleInTeam)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting || !selectedTeamId}
                onClick={handleSendInvite}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 rounded-lg bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white text-sm font-bold"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>{submitting ? 'Sending…' : 'Send Squad Invite'}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

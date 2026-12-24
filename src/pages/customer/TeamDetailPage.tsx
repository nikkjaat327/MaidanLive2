import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  BadgeCheck,
  Ban,
  BellPlus,
  Calendar,
  Camera,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  Download,
  Edit3,
  FileText,
  History,
  Link2,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Play,
  Plus,
  QrCode,
  Radio,
  RefreshCw,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sliders,
  Trash2,
  Trophy,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { FixtureData, LiveStreamData, PlayerData, TeamData } from '../../types/index.ts';
import { entityService } from '../../services/entities/entityService.ts';
import { engagementService } from '../../services/engagement/engagementService.ts';
import {
  communityService,
  type TeamActiveInviteItem,
  type TeamActivityItem,
  type TeamBlockedUserItem,
  type TeamInviteCandidateItem,
  type TeamMemberPermissions,
  type TeamMembershipRow,
  type TeamRoleInTeam,
  type TeamRosterManagementPayload,
} from '../../services/community/communityService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { getSocketClient, retainFeedRoom } from '../../services/socket/socketClient.ts';
import { usePullToRefresh } from '../../context/PullToRefreshContext.tsx';
import { recentlyWatchedStore } from '../../utils/recentlyWatched.ts';
import { getSportSquadLimits } from '../../utils/sportPositions.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { DetailPageSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { Modal } from '../../components/common/Modal.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import { TeamLineupBoard, type LineupRosterOption } from '../../components/teams/TeamLineupBoard.tsx';
import {
  TeamShareCardModal,
  type ShareCardMode,
  type ShareCardPlayer,
} from '../../components/teams/TeamShareCardModal.tsx';
import { StreamCard } from '../../components/streaming/StreamCard.tsx';
import {
  saveBase64OrDataUrl,
  shareNativeOrWeb,
} from '../../services/native/fileAndShareService.ts';
import { ShareButton } from '../../components/common/ShareButton.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { buildTeamInviteUrl, buildTeamUrl } from '../../utils/shareUrl.ts';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useMyTeamsQuery, useTeamDetailQuery } from '../../hooks/queries/useTeamsQueries.ts';
import { useMyPlayerSummaryQuery } from '../../hooks/queries/usePlayersQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { pickFresherScore } from '../../utils/viewerCache.ts';
import {
  buildPlayerRegistrationRedirectPath,
  hasCompletedPlayerId,
  isPlayerIdRequiredApiError,
} from '../../utils/playerIdGate.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import teamSquadBanner from '../../assets/images/team_squad_banner_1798087397764.jpg';

function formatRelativeAgo(iso?: string | Date | null): string {
  if (!iso) return '';
  const ts = typeof iso === 'string' ? new Date(iso).getTime() : iso.getTime();
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString();
}

export function TeamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { customerUser, updateCustomerUser } = useAuth();
  const { isDarkArena } = useCustomerTheme();
  const { t } = useLanguage();
  const { scope, customerScope } = useViewerScope();
  const queryClient = useQueryClient();

  const teamDetailQuery = useTeamDetailQuery(id);
  const myTeamsQuery = useMyTeamsQuery(Boolean(customerUser));
  const playerSummaryQuery = useMyPlayerSummaryQuery(Boolean(customerUser));
  const playerSummary = playerSummaryQuery.data ?? null;
  const playerIdComplete = hasCompletedPlayerId(playerSummary);
  const rosterQuery = useQuery({
    queryKey: queryKeys.teamRoster(id || '', customerScope),
    queryFn: () => communityService.getTeamRosterManagement(id!, Boolean(customerUser)),
    enabled: Boolean(id),
    staleTime: CACHE_POLICIES.teams.staleTime,
    gcTime: CACHE_POLICIES.teams.gcTime,
  });

  const [team, setTeam] = useState<TeamData | null>(() => teamDetailQuery.data?.team ?? null);
  const [players, setPlayers] = useState<PlayerData[]>(
    () => teamDetailQuery.data?.players ?? []
  );
  const [streams, setStreams] = useState<LiveStreamData[]>(
    () => teamDetailQuery.data?.streams ?? []
  );
  const [fixtures, setFixtures] = useState<FixtureData[]>(
    () => teamDetailQuery.data?.fixtures ?? []
  );
  const [record, setRecord] = useState<{ played: number; won: number; lost: number; drawn: number }>(
    () => teamDetailQuery.data?.record ?? { played: 0, won: 0, lost: 0, drawn: 0 }
  );
  const [rosterMgmt, setRosterMgmt] = useState<TeamRosterManagementPayload | null>(
    () => rosterQuery.data ?? null
  );

  // Captain Invite / Search / QR states
  const [candidateQuery, setCandidateQuery] = useState('');
  const [candidates, setCandidates] = useState<TeamInviteCandidateItem[]>([]);
  const [searchingCandidates, setSearchingCandidates] = useState(false);
  const [inviteBusyId, setInviteBusyId] = useState<string | null>(null);
  const [requireApproval, setRequireApproval] = useState(false);
  const [creatingLink, setCreatingLink] = useState(false);
  const [qrInvite, setQrInvite] = useState<{
    invite: TeamActiveInviteItem;
    dataUrl: string;
    fullUrl: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [leaveReason, setLeaveReason] = useState('');
  const [removeModalTarget, setRemoveModalTarget] = useState<TeamMembershipRow | null>(null);
  const [removeReason, setRemoveReason] = useState('');
  const [blockModalTarget, setBlockModalTarget] = useState<TeamMembershipRow | null>(null);
  const [blockReason, setBlockReason] = useState('');
  const [permModalTarget, setPermModalTarget] = useState<TeamMembershipRow | null>(null);
  const [permDraft, setPermDraft] = useState<TeamMemberPermissions>({
    editTeam: false,
    invitePlayers: false,
    removePlayers: false,
    transferCaptain: false,
    lockRoster: false,
  });
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferTargetUid, setTransferTargetUid] = useState('');
  const [transferDemoteRole, setTransferDemoteRole] = useState<'VICE_CAPTAIN' | 'PLAYER' | 'MANAGER'>('VICE_CAPTAIN');
  const [transferReason, setTransferReason] = useState('');
  const [editTeamModalOpen, setEditTeamModalOpen] = useState(false);
  const [editTeamDraft, setEditTeamDraft] = useState({ name: '', shortName: '', city: '', bio: '' });
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [archiveReason, setArchiveReason] = useState('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [mgmtActionBusy, setMgmtActionBusy] = useState(false);

  const [activityItems, setActivityItems] = useState<TeamActivityItem[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<TeamBlockedUserItem[]>([]);

  // Share Card Modal (Full Squad / Starting Lineup PNG)
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [shareCardMode, setShareCardMode] = useState<ShareCardMode>('squad');

  // Manual Squad Player Add / Edit / Remove states
  const [playerModalOpen, setPlayerModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<PlayerData | null>(null);
  const [playerDraft, setPlayerDraft] = useState({
    name: '',
    position: '',
    jerseyNumber: '',
    avatarUrl: '',
    avatarPublicId: '',
  });
  const [uploadingPlayerPhoto, setUploadingPlayerPhoto] = useState(false);
  const [savingPlayer, setSavingPlayer] = useState(false);
  const [playerModalError, setPlayerModalError] = useState<string | null>(null);
  const [deletePlayerTarget, setDeletePlayerTarget] = useState<PlayerData | null>(null);
  const [deletingPlayer, setDeletingPlayer] = useState(false);
  const [showBlocksPanel, setShowBlocksPanel] = useState(false);
  const [invitesExpanded, setInvitesExpanded] = useState(false);
  const [showAllRoster, setShowAllRoster] = useState(false);
  const [showAllPending, setShowAllPending] = useState(false);
  const [showAllMatches, setShowAllMatches] = useState(false);
  const [showManageMembers, setShowManageMembers] = useState(false);
  const [resendBusyId, setResendBusyId] = useState<string | null>(null);

  const [inviteRole, setInviteRole] = useState<TeamRoleInTeam>('PLAYER');
  const [roleBusyId, setRoleBusyId] = useState<string | null>(null);

  const [followBusy, setFollowBusy] = useState(false);
  const [joinBusy, setJoinBusy] = useState(false);
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [joinMessage, setJoinMessage] = useState('');
  const [loading, setLoading] = useState(() => !teamDetailQuery.data?.team);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [recruitmentModalOpen, setRecruitmentModalOpen] = useState(false);
  const [recruitingDraft, setRecruitingDraft] = useState({
    recruitingOpen: false,
    recruitingNote: '',
    recruitingRolesText: '',
  });
  const [savingRecruitment, setSavingRecruitment] = useState(false);

  useScrollRestoration(`team-detail-${id || ''}`, { ready: !loading });

  useEffect(() => {
    const res = teamDetailQuery.data;
    if (!res) return;
    setTeam(res.team);
    setPlayers(res.players || []);
    setStreams((prev) => {
      if (!prev.length) return res.streams || [];
      const prevMap = new Map(prev.map((s) => [s.id || s._id, s]));
      return (res.streams || []).map((nextStream) => {
        const existing = prevMap.get(nextStream.id || nextStream._id);
        if (!existing) return nextStream;
        return {
          ...nextStream,
          score: pickFresherScore(existing.score || null, nextStream.score || null) ?? nextStream.score,
        };
      });
    });
    setFixtures(res.fixtures || []);
    setRecord(res.record || { played: 0, won: 0, lost: 0, drawn: 0 });
    setLoading(false);
    if (res.team) {
      recentlyWatchedStore.recordTeam({
        id: res.team.id,
        name: res.team.name,
        sportType: res.team.sportType,
        logoUrl: res.team.logoUrl,
      });
    }
  }, [teamDetailQuery.data, teamDetailQuery.dataUpdatedAt]);

  useEffect(() => {
    if (rosterQuery.data) {
      setRosterMgmt(rosterQuery.data);
    }
  }, [rosterQuery.data]);

  useEffect(() => {
    if (teamDetailQuery.isError && !teamDetailQuery.data) {
      setError(extractApiError(teamDetailQuery.error, 'Unable to load team profile.'));
      setLoading(false);
    } else if (!teamDetailQuery.isLoading) {
      setLoading(false);
    }
  }, [
    teamDetailQuery.isError,
    teamDetailQuery.isLoading,
    teamDetailQuery.error,
    teamDetailQuery.data,
  ]);

  const loadGovernanceExtras = useCallback(async () => {
    if (!id || !customerUser) return;
    communityService.getTeamActivity(id, 40).then(setActivityItems).catch(() => {});
    if (showBlocksPanel && rosterMgmt?.isCaptainOrManager) {
      communityService.listTeamBlocks(id).then(setBlockedUsers).catch(() => {});
    }
  }, [id, customerUser, showBlocksPanel, rosterMgmt?.isCaptainOrManager]);

  useEffect(() => {
    void loadGovernanceExtras();
  }, [loadGovernanceExtras]);

  const loadRosterMgmt = useCallback(async () => {
    if (!id) return;
    await queryClient.invalidateQueries({ queryKey: queryKeys.teamRoster(id, customerScope) });
  }, [id, queryClient, customerScope]);

  const loadTeamProfile = useCallback(
    async (_quiet = false) => {
      if (!id) return;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.teamDetail(id, scope) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.teamRoster(id, customerScope) }),
      ]);
      void loadGovernanceExtras();
    },
    [id, queryClient, scope, customerScope, loadGovernanceExtras]
  );

  usePullToRefresh(() => loadTeamProfile(true));

  useEffect(() => {
    if (!id || !rosterMgmt?.isCaptainOrManager) return;
    const q = candidateQuery.trim();
    if (!q) {
      setCandidates([]);
      return;
    }
    const timer = window.setTimeout(() => {
      setSearchingCandidates(true);
      communityService
        .searchTeamInviteCandidates(id, q)
        .then((list) => setCandidates(list))
        .catch(() => setCandidates([]))
        .finally(() => setSearchingCandidates(false));
    }, 260);
    return () => window.clearTimeout(timer);
  }, [id, candidateQuery, rosterMgmt?.isCaptainOrManager]);

  useEffect(() => {
    if (!id) return;
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();

    const matchStreamId = (s: LiveStreamData, targetId?: string) =>
      Boolean(targetId && (s.id === targetId || s._id === targetId));

    const handleUpdated = (updated: LiveStreamData & { streamId?: string }) => {
      const targetId = updated?.id || updated?._id || updated?.streamId;
      if (!targetId) return;
      setStreams((prev) =>
        prev.map((s) =>
          matchStreamId(s, targetId) ? { ...s, ...updated, score: updated.score ?? s.score } : s
        )
      );
    };

    const handleEnded = (ended: LiveStreamData & { streamId?: string }) => {
      const targetId = ended?.id || ended?._id || ended?.streamId;
      if (!targetId) return;
      setStreams((prev) =>
        prev.map((s) =>
          matchStreamId(s, targetId)
            ? {
                ...s,
                ...ended,
                status: 'ENDED',
                broadcastPublished: false,
                broadcastPhase: 'BROADCAST_ENDED',
                score:
                  ended.score ??
                  (s.score && s.score.matchStatus === 'Live'
                    ? { ...s.score, matchStatus: 'Completed' }
                    : s.score),
              }
            : s
        )
      );
    };

    const handleDeleted = (deleted: { id?: string; _id?: string; streamId?: string }) => {
      const targetId = deleted?.id || deleted?._id || deleted?.streamId;
      if (!targetId) return;
      setStreams((prev) => prev.filter((s) => !matchStreamId(s, targetId)));
    };

    const handleScoreUpdated = (payload: { streamId?: string; score?: any }) => {
      if (!payload?.streamId || !payload?.score) return;
      setStreams((prev) =>
        prev.map((s) => (matchStreamId(s, payload.streamId) ? { ...s, score: payload.score } : s))
      );
    };

    let hasConnectedOnce = socket.connected;
    const handleConnect = () => {
      if (hasConnectedOnce) void loadTeamProfile(true);
      hasConnectedOnce = true;
    };

    socket.on('connect', handleConnect);
    socket.on('live:started', handleUpdated);
    socket.on('live:updated', handleUpdated);
    socket.on('live:ended', handleEnded);
    socket.on('live:deleted', handleDeleted);
    socket.on('score:updated', handleScoreUpdated);

    return () => {
      releaseFeed();
      socket.off('connect', handleConnect);
      socket.off('live:started', handleUpdated);
      socket.off('live:updated', handleUpdated);
      socket.off('live:ended', handleEnded);
      socket.off('live:deleted', handleDeleted);
      socket.off('score:updated', handleScoreUpdated);
    };
  }, [id, loadTeamProfile]);

  async function handleToggleFollow() {
    if (!team) return;
    if (!customerUser) {
      setError('Sign in to follow this team and receive match alerts.');
      return;
    }
    const isFollowing = (customerUser.followedTeamIds || []).includes(team.id);
    try {
      setFollowBusy(true);
      const res = isFollowing
        ? await engagementService.unfollowTeam(team.id)
        : await engagementService.followTeam(team.id);
      updateCustomerUser({ ...customerUser, followedTeamIds: res.followedTeamIds });
      setTeam((prev) => (prev ? { ...prev, followersCount: res.followersCount } : prev));
      void queryClient.invalidateQueries({ queryKey: queryKeys.followingFeed(customerScope) });
    } catch (err) {
      setError(extractApiError(err, 'Failed to update follow status.'));
    } finally {
      setFollowBusy(false);
    }
  }

  function buildAbsoluteInviteUrl(invitePath: string, viaQr = false): string {
    return buildTeamInviteUrl(invitePath, viaQr);
  }

  async function handleInviteCandidate(candidate: TeamInviteCandidateItem) {
    if (!id) return;
    try {
      setInviteBusyId(candidate.userId);
      setError(null);
      const res = await communityService.inviteUserToTeam(id, {
        targetUserId: candidate.userId,
        roleInTeam: inviteRole,
      });
      setCandidates((prev) =>
        prev.map((c) => (c.userId === candidate.userId ? { ...c, membershipStatus: 'INVITED' } : c))
      );
      setNotice(
        res.warning
          ? `Invitation sent to ${candidate.name} (${res.warning})`
          : `Invitation sent to ${candidate.name} as ${inviteRole.replace('_', ' ')}.`
      );
      await loadRosterMgmt();
    } catch (err) {
      setError(extractApiError(err, 'Failed to send invitation.'));
    } finally {
      setInviteBusyId(null);
    }
  }

  async function handleResendInvite(inviteId: string) {
    if (!id) return;
    try {
      setResendBusyId(inviteId);
      setError(null);
      await communityService.resendTeamInvite(id, inviteId);
      setNotice('Invitation re-sent and extended for 7 days without duplicating records.');
      await loadRosterMgmt();
    } catch (err) {
      setError(extractApiError(err, 'Failed to resend invitation.'));
    } finally {
      setResendBusyId(null);
    }
  }

  async function handleGenerateInviteLink(openQrAfter = false) {
    if (!id) return;
    try {
      setCreatingLink(true);
      setError(null);
      const inv = await communityService.createTeamInviteLink(id, {
        requiresCaptainApproval: requireApproval,
        expiresInDays: 14,
      });
      setNotice('Shareable team invite link created.');
      await loadRosterMgmt();
      if (openQrAfter) {
        await handleShowQr(inv);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to create team invite link.'));
    } finally {
      setCreatingLink(false);
    }
  }

  async function handleShowQr(inv: TeamActiveInviteItem) {
    try {
      const fullUrl = buildAbsoluteInviteUrl(inv.inviteUrl, true);
      const dataUrl = await QRCode.toDataURL(fullUrl, {
        width: 320,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
      });
      setQrInvite({ invite: inv, dataUrl, fullUrl });
    } catch {
      setError('Could not generate QR code for this invite link.');
    }
  }

  async function handleDownloadQr() {
    if (!qrInvite || !team) return;
    const fileName = `${team.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-invite-qr.png`;
    try {
      const saved = await saveBase64OrDataUrl({
        dataUrlOrBase64: qrInvite.dataUrl,
        fileName,
        mimeType: 'image/png',
      });
      if (saved.saved) {
        setNotice(`QR invite saved (${saved.locationLabel}).`);
      }
    } catch {
      setError('Unable to save QR invite image.');
    }
  }

  async function handleShareQr() {
    if (!qrInvite || !team) return;
    let files: File[] | undefined;
    try {
      const res = await fetch(qrInvite.dataUrl);
      const blob = await res.blob();
      files = [new File([blob], 'team-invite-qr.png', { type: 'image/png' })];
    } catch {
      files = undefined;
    }
    const outcome = await shareNativeOrWeb({
      title: `Join ${team.name} on MaidanLive`,
      text: `Scan or open this invite to review and join ${team.name}`,
      url: qrInvite.fullUrl,
      files,
    });
    if (outcome === 'copied') {
      setCopiedId(qrInvite.invite.id);
      setNotice('Invite link copied to clipboard.');
      window.setTimeout(() => setCopiedId(null), 2000);
    }
  }

  async function handleCopyInviteUrl(inviteId: string, fullUrl: string) {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedId(inviteId);
      setNotice('Invite link copied to clipboard.');
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setError('Unable to copy link. Copy it manually from the box.');
    }
  }

  async function handleShareInviteUrl(fullUrl: string) {
    if (!team) return;
    const outcome = await shareNativeOrWeb({
      title: `Join ${team.name} on MaidanLive`,
      text: `Review and join ${team.name} (${team.sportType}) on MaidanLive:`,
      url: fullUrl,
    });
    if (outcome === 'copied') {
      setCopiedId('share-fallback');
      setNotice('Invite link copied to clipboard.');
      window.setTimeout(() => setCopiedId(null), 2000);
    }
  }

  async function handleRevokeInvite(inviteId: string) {
    if (!id) return;
    try {
      await communityService.revokeTeamInvite(id, inviteId);
      if (qrInvite?.invite.id === inviteId) setQrInvite(null);
      setNotice('Invite link revoked.');
      await loadRosterMgmt();
    } catch (err) {
      setError(extractApiError(err, 'Failed to revoke invite.'));
    }
  }

  function handleOpenJoinTeam() {
    if (!id) return;
    if (!customerUser) {
      navigate(`/login?redirect=${encodeURIComponent(`/teams/${id}`)}`);
      return;
    }
    if (!playerSummaryQuery.isPending && !playerIdComplete) {
      navigate(buildPlayerRegistrationRedirectPath(`/teams/${id}`, 'team-join'));
      return;
    }
    setJoinModalOpen(true);
  }

  async function handleSubmitJoinRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    try {
      setJoinBusy(true);
      setError(null);
      const res = await communityService.requestToJoinTeam(id, joinMessage);
      setJoinModalOpen(false);
      setJoinMessage('');
      setNotice(res.message || 'Join request sent to the team captain.');
      await Promise.all([
        loadTeamProfile(true),
        queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) }),
      ]);
    } catch (err) {
      if (isPlayerIdRequiredApiError(err)) {
        setJoinModalOpen(false);
        navigate(buildPlayerRegistrationRedirectPath(`/teams/${id}`, 'team-join'));
        return;
      }
      setError(extractApiError(err, 'Failed to submit join request.'));
    } finally {
      setJoinBusy(false);
    }
  }

  async function handleCancelJoinRequest() {
    if (!id) return;
    try {
      setJoinBusy(true);
      setError(null);
      await communityService.cancelTeamJoinRequest(id);
      setNotice('Join request cancelled.');
      await loadTeamProfile(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to cancel join request.'));
    } finally {
      setJoinBusy(false);
    }
  }

  async function handleMembershipAction(
    membershipId: string,
    action: 'APPROVE' | 'REJECT' | 'REMOVE',
    reason?: string
  ) {
    if (!id) return;
    try {
      setMgmtActionBusy(true);
      setError(null);
      await communityService.updateTeamMembership(id, membershipId, {
        action,
        ...(reason ? { reason } : {}),
      });
      setRemoveModalTarget(null);
      setRemoveReason('');
      setNotice(
        action === 'APPROVE'
          ? 'Player approved into squad!'
          : action === 'REJECT'
            ? 'Join request declined.'
            : 'Member removed from active squad.'
      );
      await loadTeamProfile(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update squad membership.'));
    } finally {
      setMgmtActionBusy(false);
    }
  }

  async function handleRoleChange(membershipId: string, roleInTeam: TeamRoleInTeam) {
    if (!id) return;
    try {
      setRoleBusyId(membershipId);
      setError(null);
      await communityService.updateTeamMembership(id, membershipId, {
        action: 'SET_ROLE',
        roleInTeam,
      });
      setNotice(`Updated member role to ${roleInTeam.replace('_', ' ')}.`);
      await loadTeamProfile(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update member role.'));
    } finally {
      setRoleBusyId(null);
    }
  }

  async function handleSavePermissions(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !permModalTarget) return;
    try {
      setMgmtActionBusy(true);
      setError(null);
      await communityService.updateTeamMemberPermissions(id, permModalTarget.id, permDraft);
      setPermModalTarget(null);
      setNotice(`Updated granular permissions for ${permModalTarget.name}.`);
      await loadTeamProfile(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update member permissions.'));
    } finally {
      setMgmtActionBusy(false);
    }
  }

  async function handleBlockMemberSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !blockModalTarget || blockReason.trim().length < 3) return;
    try {
      setMgmtActionBusy(true);
      setError(null);
      await communityService.blockTeamUser(id, {
        userId: blockModalTarget.userId,
        reason: blockReason.trim(),
      });
      setBlockModalTarget(null);
      setBlockReason('');
      setNotice(`${blockModalTarget.name} has been blocked from ${team?.name || 'this team'}.`);
      setShowBlocksPanel(true);
      await loadTeamProfile(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to block user.'));
    } finally {
      setMgmtActionBusy(false);
    }
  }

  async function handleUnblockUser(userId: string) {
    if (!id) return;
    try {
      setMgmtActionBusy(true);
      setError(null);
      await communityService.unblockTeamUser(id, userId, 'Unblocked by team management');
      setNotice('User unblocked.');
      await loadTeamProfile(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to unblock user.'));
    } finally {
      setMgmtActionBusy(false);
    }
  }

  async function handleTransferCaptain(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !transferTargetUid) return;
    try {
      setMgmtActionBusy(true);
      setError(null);
      await communityService.transferTeamCaptain(id, {
        targetUserId: transferTargetUid,
        demoteToRole: transferDemoteRole,
        reason: transferReason.trim() || undefined,
      });
      setTransferModalOpen(false);
      setTransferTargetUid('');
      setTransferReason('');
      setNotice('Team captaincy transferred successfully.');
      await loadTeamProfile(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to transfer captaincy.'));
    } finally {
      setMgmtActionBusy(false);
    }
  }

  async function handleSaveTeamDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !editTeamDraft.name.trim()) return;
    try {
      setMgmtActionBusy(true);
      setError(null);
      await communityService.updateTeamDetails(id, {
        name: editTeamDraft.name.trim(),
        shortName: editTeamDraft.shortName.trim(),
        city: editTeamDraft.city.trim(),
        bio: editTeamDraft.bio.trim(),
      });
      setEditTeamModalOpen(false);
      setNotice('Team details updated.');
      await loadTeamProfile(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update team details.'));
    } finally {
      setMgmtActionBusy(false);
    }
  }

  async function handleSaveRecruitment(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    try {
      setSavingRecruitment(true);
      setError(null);
      const roles = recruitingDraft.recruitingRolesText
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean)
        .slice(0, 8);
      const res = await communityService.updateTeamRecruitment(id, {
        recruitingOpen: recruitingDraft.recruitingOpen,
        recruitingNote: recruitingDraft.recruitingNote.trim(),
        recruitingRoles: roles,
      });
      setTeam((prev) =>
        prev
          ? {
              ...prev,
              recruitingOpen: res.recruitingOpen,
              recruitingNote: res.recruitingNote,
              recruitingRoles: res.recruitingRoles,
            }
          : prev
      );
      setRecruitmentModalOpen(false);
      setNotice(
        res.recruitingOpen
          ? 'Team marked Open for Trials and listed in recruiting searches.'
          : 'Team trials recruitment closed.'
      );
      void queryClient.invalidateQueries({ queryKey: ['teams', 'list'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.teamDetail(id, scope) });
    } catch (err) {
      setError(extractApiError(err, 'Unable to update team trial recruitment settings.'));
    } finally {
      setSavingRecruitment(false);
    }
  }

  async function handleArchiveToggle() {
    if (!id || !team) return;
    try {
      setMgmtActionBusy(true);
      setError(null);
      if (rosterMgmt?.teamStatus === 'ARCHIVED' || team.status === 'ARCHIVED') {
        await communityService.unarchiveTeam(id);
        setNotice('Team restored to active status.');
      } else {
        await communityService.archiveTeam(id, archiveReason.trim() || undefined);
        setArchiveModalOpen(false);
        setArchiveReason('');
        setNotice('Team archived safely. You can unarchive it anytime from your Profile.');
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
      void queryClient.invalidateQueries({ queryKey: ['teamsList'] });
      await loadTeamProfile(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update team archive state.'));
    } finally {
      setMgmtActionBusy(false);
    }
  }

  async function handleDeleteTeam() {
    if (!id || !team) return;
    try {
      setMgmtActionBusy(true);
      setError(null);
      await communityService.deleteTeam(id, deleteReason.trim() || undefined);
      setDeleteModalOpen(false);
      setDeleteReason('');
      setNotice('Team moved to Deleted Teams. Coach, Manager, or Captain can restore it within 7 days.');
      void queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
      void queryClient.invalidateQueries({ queryKey: ['teamsList'] });
      await loadTeamProfile(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete team.'));
    } finally {
      setMgmtActionBusy(false);
    }
  }

  async function handleRestoreTeam() {
    if (!id || !team) return;
    try {
      setMgmtActionBusy(true);
      setError(null);
      await communityService.restoreTeam(id);
      setNotice('Team restored successfully.');
      void queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
      void queryClient.invalidateQueries({ queryKey: ['teamsList'] });
      await loadTeamProfile(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to restore team.'));
    } finally {
      setMgmtActionBusy(false);
    }
  }

  async function handleLeaveTeam(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    if (leaveReason.trim().length < 3) {
      setError('Please provide a reason (at least 3 characters) before leaving.');
      return;
    }
    try {
      setMgmtActionBusy(true);
      await communityService.leaveTeam(id, leaveReason.trim());
      setConfirmLeaveOpen(false);
      setLeaveReason('');
      setNotice('You left this team. Your historical match records remain preserved.');
      void queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
      await loadTeamProfile(true);
    } catch (err) {
      setError(extractApiError(err, 'Unable to leave team.'));
    } finally {
      setMgmtActionBusy(false);
    }
  }

  function openAddSquadPlayerModal() {
    setEditingPlayer(null);
    setPlayerDraft({ name: '', position: '', jerseyNumber: '', avatarUrl: '', avatarPublicId: '' });
    setPlayerModalError(null);
    setPlayerModalOpen(true);
  }

  function openEditSquadPlayerModal(p: PlayerData) {
    setEditingPlayer(p);
    setPlayerDraft({
      name: p.name || '',
      position: p.position || p.role || '',
      jerseyNumber:
        p.jerseyNumber !== null && p.jerseyNumber !== undefined ? String(p.jerseyNumber) : '',
      avatarUrl: p.avatarUrl || '',
      avatarPublicId: p.avatarPublicId || '',
    });
    setPlayerModalError(null);
    setPlayerModalOpen(true);
  }

  async function handleSquadPlayerPhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPlayerModalError('Please choose an image file (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setPlayerModalError('Image must be smaller than 6 MB.');
      return;
    }
    try {
      setUploadingPlayerPhoto(true);
      setPlayerModalError(null);
      const uploaded = await communityService.uploadMedia(file, 'avatar');
      setPlayerDraft((prev) => ({
        ...prev,
        avatarUrl: uploaded.url,
        avatarPublicId: uploaded.publicId || '',
      }));
    } catch (err) {
      setPlayerModalError(extractApiError(err, 'Failed to upload player photo.'));
    } finally {
      setUploadingPlayerPhoto(false);
    }
  }

  async function handleSaveSquadPlayer(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    const trimmedName = playerDraft.name.trim();
    if (trimmedName.length < 2) {
      setPlayerModalError('Please enter a valid player name (at least 2 characters).');
      return;
    }
    const jrRaw =
      playerDraft.jerseyNumber.trim() !== '' ? Number(playerDraft.jerseyNumber.trim()) : null;
    if (jrRaw !== null && (!Number.isFinite(jrRaw) || jrRaw < 0 || jrRaw > 999)) {
      setPlayerModalError('Jersey number must be between 0 and 999.');
      return;
    }
    const parsedJersey = jrRaw !== null ? Math.floor(jrRaw) : null;

    try {
      setSavingPlayer(true);
      setPlayerModalError(null);
      if (editingPlayer) {
        const res = await communityService.updateTeamSquadPlayer(id, editingPlayer.id, {
          name: trimmedName,
          position: playerDraft.position.trim(),
          jerseyNumber: parsedJersey,
          avatarUrl: playerDraft.avatarUrl,
          avatarPublicId: playerDraft.avatarPublicId,
        });
        setPlayers((prev) => prev.map((pl) => (pl.id === res.player.id ? res.player : pl)));
        if (res.startingLineup) {
          setTeam((prev) => (prev ? { ...prev, startingLineup: res.startingLineup } : prev));
        }
        setRosterMgmt((prev) => (prev ? { ...prev, squadLimits: res.squadLimits } : prev));
        setNotice(`${res.player.name} updated in Squad Roster.`);
      } else {
        const res = await communityService.addTeamSquadPlayer(id, {
          name: trimmedName,
          position: playerDraft.position.trim(),
          jerseyNumber: parsedJersey,
          avatarUrl: playerDraft.avatarUrl,
          avatarPublicId: playerDraft.avatarPublicId,
        });
        setPlayers((prev) => [...prev, res.player]);
        setRosterMgmt((prev) => (prev ? { ...prev, squadLimits: res.squadLimits } : prev));
        setNotice(`${res.player.name} added to Squad Roster.`);
      }
      setPlayerModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: queryKeys.teamDetail(id, scope) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
      void queryClient.invalidateQueries({ queryKey: ['teams', 'list'] });
    } catch (err) {
      setPlayerModalError(extractApiError(err, 'Could not save squad player.'));
    } finally {
      setSavingPlayer(false);
    }
  }

  async function handleConfirmDeleteSquadPlayer() {
    if (!id || !deletePlayerTarget) return;
    try {
      setDeletingPlayer(true);
      const res = await communityService.deleteTeamSquadPlayer(id, deletePlayerTarget.id);
      setPlayers((prev) => prev.filter((pl) => pl.id !== deletePlayerTarget.id));
      if (res.startingLineup) {
        setTeam((prev) => (prev ? { ...prev, startingLineup: res.startingLineup } : prev));
      }
      setRosterMgmt((prev) => (prev ? { ...prev, squadLimits: res.squadLimits } : prev));
      setNotice(`${deletePlayerTarget.name} removed from squad.`);
      setDeletePlayerTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.teamDetail(id, scope) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
      void queryClient.invalidateQueries({ queryKey: ['teams', 'list'] });
    } catch (err) {
      setError(extractApiError(err, 'Unable to remove squad player.'));
    } finally {
      setDeletingPlayer(false);
    }
  }

  if (loading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8">
        <DetailPageSkeleton />
      </div>
    );
  }

  if (!team) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-4">
        {!isOnline ? (
          <OfflineState onRetry={() => void loadTeamProfile(false)} />
        ) : (
          <ErrorState
            title={t('teams.unavailable', 'Team unavailable')}
            message={error || 'Team not found.'}
            onRetry={() => void loadTeamProfile(false)}
          />
        )}
      </div>
    );
  }

  const isFollowing = Boolean(customerUser?.followedTeamIds?.includes(team.id));
  const tourObj = typeof team.tournamentId === 'object' && team.tournamentId ? team.tournamentId : null;
  const connectedMembers = rosterMgmt?.members || [];
  const isApprovedMember = rosterMgmt?.myMembership?.status === 'APPROVED';
  const isCreator = Boolean(rosterMgmt?.myMembership?.isCreator);
  const hasCreatedTeam = Boolean(
    customerUser &&
      (myTeamsQuery.data?.teams || []).some((t) =>
        Boolean(t.isCreator || t.joinedVia === 'CREATOR')
      )
  );

  const fallbackLimits = getSportSquadLimits(team.sportType);
  const currentSquadCount =
    rosterMgmt?.squadLimits?.currentCount ??
    team.squadLimits?.currentCount ??
    Math.max(players.length, connectedMembers.length, team.playerCount ?? 0);
  const maxSquadSize =
    rosterMgmt?.squadLimits?.maxSquadSize ??
    team.maxSquadSize ??
    team.squadLimits?.maxSquadSize ??
    fallbackLimits.maxSquadSize;
  const playingOnField =
    rosterMgmt?.squadLimits?.playingOnField ??
    team.squadLimits?.playingOnField ??
    fallbackLimits.playingOnField;
  const slotsAvailable = Math.max(0, maxSquadSize - currentSquadCount);
  const isSquadFull = slotsAvailable === 0;
  const squadFillPercent =
    maxSquadSize > 0 ? Math.min(100, Math.round((currentSquadCount / maxSquadSize) * 100)) : 0;

  const canManageSquad = Boolean(
    (rosterMgmt?.myPermissions?.editTeam ||
      rosterMgmt?.myPermissions?.transferCaptain ||
      rosterMgmt?.isCaptainOrManager) &&
      rosterMgmt?.teamStatus !== 'DELETED' &&
      team.status !== 'DELETED'
  );
  const canRemoveSquad = Boolean(
    (rosterMgmt?.myPermissions?.removePlayers ||
      rosterMgmt?.myPermissions?.editTeam ||
      rosterMgmt?.isCaptainOrManager) &&
      rosterMgmt?.teamStatus !== 'DELETED' &&
      team.status !== 'DELETED'
  );

  // Badges lookup from starting lineup for C / WK indicators on squad cards
  const lineupBadgeByPlayerId = new Map<string, { isCaptain?: boolean; isKeeper?: boolean }>();
  const lineupBadgeByName = new Map<string, { isCaptain?: boolean; isKeeper?: boolean }>();
  for (const sl of team.startingLineup?.slots || []) {
    if (!sl.playerName?.trim()) continue;
    const info = { isCaptain: Boolean(sl.isCaptain), isKeeper: Boolean(sl.isKeeper) };
    if (sl.playerId) lineupBadgeByPlayerId.set(String(sl.playerId), info);
    lineupBadgeByName.set(sl.playerName.trim().toLowerCase(), info);
  }

  // Build deduplicated Full Squad player list & Lineup-only list for Share Card Modal
  const shareSquadPlayers: ShareCardPlayer[] = (() => {
    const seen = new Set<string>();
    const out: ShareCardPlayer[] = [];
    for (const p of players) {
      const key = p.name.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const badge = lineupBadgeByPlayerId.get(p.id) || lineupBadgeByName.get(key);
      out.push({
        id: p.id,
        name: p.name,
        position: p.position || p.role || '',
        jerseyNumber: p.jerseyNumber ?? null,
        avatarUrl: p.avatarUrl || '',
        isCaptain: badge?.isCaptain,
        isKeeper: badge?.isKeeper,
      });
    }
    for (const m of connectedMembers) {
      const key = m.name.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const badge = lineupBadgeByName.get(key);
      out.push({
        id: `mem_${m.id}`,
        name: m.name,
        position: m.roleInTeam.replace(/_/g, ' '),
        jerseyNumber: null,
        avatarUrl: m.avatarUrl || '',
        isCaptain: badge?.isCaptain || m.roleInTeam === 'CAPTAIN',
        isKeeper: badge?.isKeeper,
      });
    }
    for (const sl of team.startingLineup?.slots || []) {
      const key = (sl.playerName || '').trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push({
        id: `slot_${sl.slotKey}`,
        name: sl.playerName.trim(),
        position: sl.positionLabel || '',
        jerseyNumber: sl.jerseyNumber ?? null,
        avatarUrl: sl.avatarUrl || '',
        isCaptain: Boolean(sl.isCaptain),
        isKeeper: Boolean(sl.isKeeper),
      });
    }
    return out;
  })();

  const shareLineupPlayers: ShareCardPlayer[] = (team.startingLineup?.slots || [])
    .filter((sl) => Boolean(sl.playerName?.trim()))
    .map((sl) => ({
      id: sl.playerId || `slot_${sl.slotKey}`,
      name: sl.playerName.trim(),
      position: sl.positionLabel || '',
      jerseyNumber: sl.jerseyNumber ?? null,
      avatarUrl: sl.avatarUrl || '',
      isCaptain: Boolean(sl.isCaptain),
      isKeeper: Boolean(sl.isKeeper),
    }));

  const surfaceCardClass = isDarkArena
    ? 'bg-[#111726] border-white/10 text-white'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[0_6px_24px_rgba(15,23,42,0.06)]';
  const myRoleLabel = String(rosterMgmt?.myMembership?.roleInTeam || '').replace(/_/g, ' ');
  const captainMember = connectedMembers.find((m) => m.roleInTeam === 'CAPTAIN') || null;
  const captainDisplayName = team.captainName || captainMember?.name || '';

  return (
    <div className="w-full max-w-5xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {(hasCreatedTeam || isCreator) && (
        <div className="flex items-center justify-end gap-3">
          <Link
            to="/teams?tab=my-teams"
            className="inline-flex items-center gap-1 text-xs sm:text-[13px] font-bold text-[#FF6B00] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>My Teams</span>
          </Link>
        </div>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={notice} onDismiss={() => setNotice(null)} />

      {/* Premium Team Hero Banner Card */}
      <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#060E1F] via-[#0B1830] to-[#081226] border border-[#1E3354]/80 p-5 sm:p-7 text-white shadow-[0_14px_38px_rgba(6,14,31,0.28)]">
        {/* Subtle athlete & stadium silhouette overlay */}
        <img
          src={teamSquadBanner}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-right opacity-[0.18] mix-blend-screen"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060E1F] via-[#0B1830]/70 to-transparent"
        />
        {/* Crisp diagonal warm orange speed streaks matching reference */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -left-16 w-48 h-24 rotate-[-32deg] bg-gradient-to-r from-[#FF6B00]/55 via-[#FF8C24]/25 to-transparent blur-[1px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-14 -left-10 w-24 h-1.5 rotate-[-32deg] bg-[#FF6B00]/70 rounded-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -right-10 w-64 h-28 rotate-[-32deg] bg-gradient-to-l from-[#FF6B00]/65 via-[#FF7B00]/28 to-transparent blur-[2px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-12 right-2 w-24 h-1 rotate-[-32deg] bg-[#FF8C24]/65 rounded-full"
        />

        <div className="relative space-y-4">
          <div className="flex items-start gap-4 sm:gap-5 min-w-0">
            {/* Rounded Square Emblem Crest with Orange Ring */}
            <div className="shrink-0 w-[64px] h-[64px] sm:w-[74px] sm:h-[74px] rounded-2xl ring-2 ring-[#FF6B00] bg-[#111E36]/95 overflow-hidden flex items-center justify-center shadow-[0_0_20px_rgba(255,107,0,0.22)]">
              {team.logoUrl ? (
                <TeamAvatar
                  name={team.name}
                  logoUrl={team.logoUrl}
                  size="lg"
                  variant="team"
                  fallbackMode="placeholder"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1B2B4B] to-[#0D182D] border border-white/10 rounded-2xl">
                  <Crown className="w-7 h-7 sm:w-8 sm:h-8 text-[#F59E0B]" />
                </div>
              )}
            </div>

            <div className="space-y-1.5 min-w-0 flex-1">
              {/* Sport / Code / City / Role Pills */}
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                <span className="px-2.5 py-0.5 rounded-full bg-[#FF6B00]/22 border border-[#FF6B00]/55 text-[#FFAD66] font-extrabold uppercase tracking-wider">
                  {team.sportType}
                </span>
                {team.shortName && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/12 border border-white/15 text-slate-100 font-mono font-bold">
                    {team.shortName}
                  </span>
                )}
                {team.city && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/12 text-slate-200 font-semibold">
                    {team.city}
                  </span>
                )}
                {isApprovedMember && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 font-extrabold uppercase tracking-wide">
                    {myRoleLabel || 'MEMBER'}
                  </span>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                {team.name}
              </h1>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-200">
                {captainDisplayName && (
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Crown className="w-3.5 h-3.5 text-[#F59E0B] fill-[#F59E0B]" />
                    <span>{captainDisplayName}</span>
                  </span>
                )}
                {captainDisplayName && <span className="text-white/30">|</span>}
                <span className="inline-flex items-center gap-1 font-medium tabular-nums text-slate-300">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {team.followersCount || 0} Follower{(team.followersCount || 0) === 1 ? '' : 's'}
                  </span>
                </span>
                {tourObj && (
                  <>
                    <span className="text-white/30">|</span>
                    <Link
                      to={`/tournaments/${tourObj._id}`}
                      className="text-emerald-300 font-semibold hover:underline truncate max-w-[180px]"
                    >
                      {tourObj.name}
                    </Link>
                  </>
                )}
              </div>

              {/* Squad Fill Progress Bar */}
              <div className="pt-1.5 max-w-md space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-slate-200">
                    Squad Capacity - {playingOnField} Playing
                  </span>
                  <span
                    className={`tabular-nums font-extrabold ${
                      isSquadFull ? 'text-red-300' : 'text-[#34D399]'
                    }`}
                  >
                    {currentSquadCount}/{maxSquadSize}{' '}
                    {isSquadFull ? '(Full)' : `(${slotsAvailable} open)`}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/12 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isSquadFull
                        ? 'bg-red-400'
                        : 'bg-gradient-to-r from-[#FF6B00] to-[#FF9B3D]'
                    }`}
                    style={{ width: `${squadFillPercent}%` }}
                  />
                </div>
              </div>

              {team.bio && (
                <p className="text-xs text-slate-300/90 pt-1 max-w-2xl leading-relaxed">
                  {team.bio}
                </p>
              )}
            </div>
          </div>

          {/* Action Buttons: Follow | Open Trials | Archive | Edit icon | Share icon (1) | Delete icon */}
          {(() => {
            const isLeader = Boolean(
              rosterMgmt?.myPermissions?.editTeam ||
                rosterMgmt?.myPermissions?.transferCaptain ||
                ['CAPTAIN', 'MANAGER', 'COACH'].includes(
                  String(rosterMgmt?.myMembership?.roleInTeam || '')
                )
            );
            const isDeleted =
              rosterMgmt?.teamStatus === 'DELETED' || team.status === 'DELETED';
            const isArchived =
              rosterMgmt?.teamStatus === 'ARCHIVED' || team.status === 'ARCHIVED';
            return (
              <div className="space-y-2.5 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {/* 1. Follow */}
                  <button
                    type="button"
                    disabled={followBusy}
                    onClick={handleToggleFollow}
                    className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-[13px] font-bold whitespace-nowrap transition active:scale-95 cursor-pointer ${
                      isFollowing
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] text-white shadow-[0_6px_18px_rgba(255,107,0,0.32)]'
                    }`}
                  >
                    {isFollowing ? <Check className="w-4 h-4" /> : <BellPlus className="w-4 h-4" />}
                    <span>{isFollowing ? 'Following' : 'Follow'}</span>
                  </button>

                  {/* 2. Open Trials */}
                  {isLeader && !isDeleted && (
                    <button
                      type="button"
                      onClick={() => {
                        setRecruitingDraft({
                          recruitingOpen: Boolean(team.recruitingOpen),
                          recruitingNote: team.recruitingNote || '',
                          recruitingRolesText: (team.recruitingRoles || []).join(', '),
                        });
                        setRecruitmentModalOpen(true);
                      }}
                      className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition active:scale-95 cursor-pointer ${
                        team.recruitingOpen
                          ? 'bg-emerald-100 border border-emerald-300 text-emerald-900 hover:bg-emerald-200'
                          : 'bg-white text-[#0F172A] hover:bg-slate-100'
                      }`}
                    >
                      <Megaphone className="w-3.5 h-3.5" />
                      <span>{team.recruitingOpen ? 'Trials Open' : 'Open Trials'}</span>
                    </button>
                  )}

                  {/* 3. Archive */}
                  {isLeader && !isDeleted && (
                    <button
                      type="button"
                      onClick={() =>
                        isArchived ? handleArchiveToggle() : setArchiveModalOpen(true)
                      }
                      className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0F172A] hover:bg-slate-100 text-xs font-bold whitespace-nowrap transition active:scale-95 cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>{isArchived ? 'Unarchive' : 'Archive'}</span>
                    </button>
                  )}

                  {/* 4. Edit (icon only) */}
                  {isLeader && !isDeleted && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditTeamDraft({
                          name: team.name,
                          shortName: team.shortName || '',
                          city: team.city || '',
                          bio: team.bio || '',
                        });
                        setEditTeamModalOpen(true);
                      }}
                      aria-label="Edit Team"
                      title="Edit Team"
                      className="h-[40px] w-[40px] inline-flex items-center justify-center rounded-xl bg-white text-[#0F172A] hover:bg-slate-100 shadow-sm transition active:scale-95 shrink-0 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}

                  {/* 5. Share (single icon-only button) */}
                  <button
                    type="button"
                    onClick={() => {
                      setShareCardMode('squad');
                      setShareCardOpen(true);
                    }}
                    aria-label="Share Team"
                    title="Share Team"
                    className="h-[40px] w-[40px] inline-flex items-center justify-center rounded-xl bg-[#162238]/90 hover:bg-[#1E2E4A] border border-white/18 text-white shadow-sm transition active:scale-95 shrink-0 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>

                  {/* 6. Delete (icon only) */}
                  {isLeader && !isDeleted && (
                    <button
                      type="button"
                      onClick={() => setDeleteModalOpen(true)}
                      aria-label="Delete Team"
                      title="Delete Team"
                      className="h-[40px] w-[40px] inline-flex items-center justify-center rounded-xl bg-[#FFE4E6] text-[#DC2626] hover:bg-[#FECDD3] shadow-sm transition active:scale-95 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  {rosterMgmt?.myPermissions?.transferCaptain &&
                    !isDeleted &&
                    connectedMembers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setTransferModalOpen(true)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 text-xs font-bold cursor-pointer"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span>Transfer Captain</span>
                      </button>
                    )}

                  {isLeader && isDeleted && (
                    <button
                      type="button"
                      disabled={mgmtActionBusy}
                      onClick={() => void handleRestoreTeam()}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold whitespace-nowrap disabled:opacity-60"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{mgmtActionBusy ? 'Restoring...' : 'Restore Team'}</span>
                    </button>
                  )}

                  {!isApprovedMember &&
                    rosterMgmt?.teamStatus !== 'ARCHIVED' &&
                    rosterMgmt?.teamStatus !== 'DELETED' &&
                    team.status !== 'ARCHIVED' &&
                    team.status !== 'DELETED' && (
                      rosterMgmt?.myMembership?.status === 'PENDING_REQUEST' ? (
                        <button
                          type="button"
                          disabled={joinBusy}
                          onClick={() => void handleCancelJoinRequest()}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 hover:bg-amber-200 text-xs font-bold whitespace-nowrap disabled:opacity-60"
                        >
                          <span>{joinBusy ? 'Cancelling...' : 'Join Request Pending · Cancel'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isSquadFull || joinBusy}
                          onClick={handleOpenJoinTeam}
                          title={isSquadFull ? 'Squad is currently full' : 'Request to join this squad'}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold whitespace-nowrap disabled:opacity-50"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>{isSquadFull ? 'Squad Full' : 'Join Team'}</span>
                        </button>
                      )
                    )}

                  {isApprovedMember && !isCreator && (
                    <button
                      type="button"
                      disabled={Boolean(rosterMgmt?.isMyRosterLocked)}
                      onClick={() => setConfirmLeaveOpen(true)}
                      title={
                        rosterMgmt?.isMyRosterLocked
                          ? 'Roster is locked in an active tournament'
                          : 'Leave this team'
                      }
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-white/20 bg-white/10 text-slate-100 hover:bg-white/20 text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {rosterMgmt?.isMyRosterLocked ? (
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                      ) : (
                        <LogOut className="w-3.5 h-3.5" />
                      )}
                      <span>{rosterMgmt?.isMyRosterLocked ? 'Roster Locked' : 'Leave Team'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Open Trials Recruiting Banner */}
      {team.recruitingOpen && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-900">
              <Megaphone className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Open for Squad Trials</span>
              {(team.recruitingRoles || []).length > 0 && (
                <span className="font-medium text-emerald-800">
                  · Needed: {(team.recruitingRoles || []).join(', ')}
                </span>
              )}
            </div>
            {team.recruitingNote && (
              <p className="text-xs text-emerald-900/90">{team.recruitingNote}</p>
            )}
          </div>
          {!isApprovedMember &&
            rosterMgmt?.teamStatus !== 'ARCHIVED' &&
            rosterMgmt?.teamStatus !== 'DELETED' &&
            team.status !== 'ARCHIVED' &&
            team.status !== 'DELETED' &&
            rosterMgmt?.myMembership?.status !== 'PENDING_REQUEST' && (
              <button
                type="button"
                disabled={isSquadFull || joinBusy}
                onClick={() => {
                  setJoinMessage(
                    `Applying for ${team.name} squad trial${
                      team.recruitingRoles?.length ? ` (${team.recruitingRoles[0]})` : ''
                    }.`
                  );
                  handleOpenJoinTeam();
                }}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{isSquadFull ? 'Squad Full' : 'Apply for Trial'}</span>
              </button>
            )}
        </div>
      )}

      {/* Locked Tournament Roster Notice, Archived & Deleted Status Banners */}
      {(rosterMgmt?.teamStatus === 'DELETED' || team.status === 'DELETED') && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-red-900">
          <div className="flex items-center gap-3">
            <Trash2 className="w-5 h-5 text-red-600 shrink-0" />
            <span>
              This team is in <strong>Deleted Teams</strong> and will be permanently removed after the 7-day recovery window.
            </span>
          </div>
          {(rosterMgmt?.myPermissions?.editTeam ||
            rosterMgmt?.myPermissions?.transferCaptain ||
            ['CAPTAIN', 'MANAGER', 'COACH'].includes(
              String(rosterMgmt?.myMembership?.roleInTeam || '')
            )) && (
            <button
              type="button"
              disabled={mgmtActionBusy}
              onClick={() => void handleRestoreTeam()}
              className="min-h-[34px] px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-60"
            >
              {mgmtActionBusy ? 'Restoring...' : 'Restore Team'}
            </button>
          )}
        </div>
      )}
      {(rosterMgmt?.teamStatus === 'ARCHIVED' || team.status === 'ARCHIVED') && (
        <div className="bg-slate-100 border border-slate-300 rounded-xl p-4 flex items-center gap-3 text-sm text-slate-800">
          <Archive className="w-5 h-5 text-slate-600 shrink-0" />
          <span>
            This team is currently <strong>Archived</strong>. Match &amp; tournament records remain preserved, and it is hidden from active tournament selection.
          </span>
        </div>
      )}
      {rosterMgmt?.isTeamRosterLocked && (rosterMgmt.lockedTournaments?.length || 0) > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-xs sm:text-sm text-amber-950">
          <Lock className="w-5 h-5 text-amber-600 shrink-0" />
          <span>
            Locked tournament roster active for:{' '}
            <strong>
              {rosterMgmt.lockedTournaments!.map((t) => t.tournamentName).join(', ')}
            </strong>
            . Players on locked rosters cannot leave until the organizer unlocks or approves a replacement.
          </span>
        </div>
      )}

      {/* Leave Confirmation Form (with Mandatory Reason) */}
      {confirmLeaveOpen && (
        <form
          onSubmit={handleLeaveTeam}
          className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3"
        >
          <p className="text-sm text-amber-950">
            Leave <strong>{team.name}</strong>? Your historical match records stay preserved, and captains/managers will be notified with your reason.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              required
              minLength={3}
              maxLength={300}
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder="Reason for leaving (required, min 3 chars)..."
              className="flex-1 min-h-[40px] px-3 py-2 text-xs bg-white border border-amber-300 rounded-lg"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                disabled={mgmtActionBusy || leaveReason.trim().length < 3}
                className="min-h-[40px] px-4 rounded-lg bg-red-600 text-white text-xs font-semibold disabled:opacity-60"
              >
                {mgmtActionBusy ? 'Leaving...' : 'Confirm Leave'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmLeaveOpen(false);
                  setLeaveReason('');
                }}
                className="min-h-[40px] px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Join Team Request Modal */}
      <Modal
        open={joinModalOpen}
        onClose={() => setJoinModalOpen(false)}
        title={`Request to Join ${team.name}`}
        subtitle="Send an optional introduction note for the team captain/manager."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmitJoinRequest} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Message to Captain (Optional)
            </label>
            <textarea
              rows={3}
              maxLength={300}
              value={joinMessage}
              onChange={(e) => setJoinMessage(e.target.value)}
              placeholder="e.g. Right-arm fast bowler, playing club level..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setJoinModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={joinBusy}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60"
            >
              {joinBusy ? 'Sending...' : 'Send Join Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Squad Invites & Member Management (Matches image_f6193644.png collapsed + image_f76afc9f.png expanded) */}
      {rosterMgmt?.isCaptainOrManager && (
        <section className={`rounded-[24px] border overflow-hidden transition-all ${surfaceCardClass}`}>
          {!invitesExpanded ? (
            <button
              type="button"
              onClick={() => setInvitesExpanded(true)}
              className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left transition-colors hover:bg-orange-500/[0.03] cursor-pointer"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/20 text-[#FF6B00] flex items-center justify-center shrink-0 mt-0.5">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2
                      className={`font-display text-base sm:text-lg font-extrabold leading-snug ${
                        isDarkArena ? 'text-white' : 'text-[#0B172F]'
                      }`}
                    >
                      Squad Invites &amp; Member Management
                    </h2>
                    <p
                      className={`text-xs leading-relaxed mt-0.5 ${
                        isDarkArena ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      Captains, Managers, and Coaches can invite players, share invite links/QR, and approve join requests.
                    </p>
                    {rosterMgmt.pendingRequests.length > 0 && (
                      <div className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-0.5 rounded-full bg-[#FF6B00]/12 text-[#EA580C] text-[11px] font-bold tabular-nums">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00] animate-pulse" />
                        <span>
                          {rosterMgmt.pendingRequests.length} Pending Request
                          {rosterMgmt.pendingRequests.length === 1 ? '' : 's'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                  isDarkArena ? 'bg-white/10 text-slate-200' : 'bg-[#F1F5F9] text-[#0B172F]'
                }`}
              >
                <ChevronRight className="w-4.5 h-4.5" />
              </div>
            </button>
          ) : (
            <div className="p-4 sm:p-5 space-y-4">
              {/* Header with Collapse Back Arrow */}
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  onClick={() => setInvitesExpanded(false)}
                  aria-label="Collapse Squad Management"
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition cursor-pointer ${
                    isDarkArena
                      ? 'bg-white/10 text-[#FF9B4A] hover:bg-white/15'
                      : 'bg-orange-50 text-[#FF6B00] hover:bg-orange-100'
                  }`}
                >
                  <ArrowLeft className="w-4.5 h-4.5" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2
                      className={`font-display text-lg font-extrabold leading-tight ${
                        isDarkArena ? 'text-white' : 'text-[#0B172F]'
                      }`}
                    >
                      Squad Invites &amp; Member Management
                    </h2>
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold tabular-nums shrink-0 ${
                        isSquadFull
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : isDarkArena
                            ? 'bg-white/10 text-slate-200'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {currentSquadCount}/{maxSquadSize} ({slotsAvailable} open)
                    </span>
                  </div>
                  <p
                    className={`text-xs mt-0.5 leading-relaxed ${
                      isDarkArena ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    Captains, Managers, and Coaches can invite players, share invite links/QR, and approve join requests.
                  </p>
                </div>
              </div>

              {/* Peach Summary Strip: Total Members | Pending Requests */}
              <div
                className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 ${
                  isDarkArena
                    ? 'bg-[#FF6B00]/10 border-[#FF6B00]/25'
                    : 'bg-[#FFF7F0] border-[#FFE4CC]'
                }`}
              >
                <div className="flex items-center gap-3.5 sm:gap-5 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-[#FF6B00]/12 text-[#FF6B00] flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className={`w-px h-8 ${isDarkArena ? 'bg-white/12' : 'bg-[#FFD6B5]'}`} />
                  <div className="min-w-0">
                    <p
                      className={`font-display text-xl font-black tabular-nums leading-none ${
                        isDarkArena ? 'text-white' : 'text-[#0B172F]'
                      }`}
                    >
                      {connectedMembers.length || currentSquadCount}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 mt-0.5">Total Members</p>
                  </div>
                  <div className={`w-px h-8 ${isDarkArena ? 'bg-white/12' : 'bg-[#FFD6B5]'}`} />
                  <div className="min-w-0">
                    <p
                      className={`font-display text-xl font-black tabular-nums leading-none flex items-center gap-1.5 ${
                        isDarkArena ? 'text-white' : 'text-[#0B172F]'
                      }`}
                    >
                      <span>{rosterMgmt.pendingRequests.length}</span>
                      {rosterMgmt.pendingRequests.length > 0 && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B00]" />
                      )}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 mt-0.5">Pending Requests</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInvitesExpanded(false)}
                  aria-label="Hide details"
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    isDarkArena ? 'bg-white/10 text-slate-200' : 'bg-white text-[#0B172F] shadow-2xs'
                  }`}
                >
                  <ChevronRight className="w-4 h-4 rotate-90" />
                </button>
              </div>

              {/* Squad Members Dark-Navy Header Card */}
              <div
                className={`rounded-2xl border overflow-hidden ${
                  isDarkArena ? 'border-white/10 bg-[#0C1425]' : 'border-slate-200/80 bg-white'
                }`}
              >
                <div className="bg-[#0B172F] px-4 py-3 flex items-center justify-between gap-2 text-white">
                  <div className="flex items-center gap-2 min-w-0">
                    <UserPlus className="w-4 h-4 text-orange-300 shrink-0" />
                    <span className="font-display text-sm sm:text-[15px] font-extrabold truncate">
                      Squad Members ({connectedMembers.length})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('connected-squad-section');
                      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="text-xs font-bold text-slate-200 hover:text-white inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <span>View All</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-3.5 sm:p-4 flex items-start gap-3 overflow-x-auto scrollbar-none">
                  {connectedMembers.slice(0, 6).map((m, idx) => {
                    const isCapt = m.roleInTeam === 'CAPTAIN';
                    return (
                      <Link
                        key={m.id}
                        to={m.username ? `/u/${m.username}` : `/users/${m.userId}`}
                        className="flex flex-col items-center gap-1 w-[62px] shrink-0 text-center group"
                      >
                        <div className="relative">
                          <div
                            className={`w-12 h-12 rounded-full overflow-hidden ring-2 ${
                              isCapt ? 'ring-[#FF6B00]' : isDarkArena ? 'ring-white/15' : 'ring-slate-200'
                            } bg-[#0B172F]`}
                          >
                            <TeamAvatar
                              name={m.name}
                              logoUrl={m.avatarUrl}
                              size="md"
                              fallbackClassName={
                                idx % 2 === 1 ? 'bg-[#0B172F] text-white' : 'bg-[#FF6B00] text-white'
                              }
                            />
                          </div>
                          {isCapt && (
                            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#FF6B00] border-2 border-white text-white flex items-center justify-center shadow-xs">
                              <Crown className="w-2.5 h-2.5 fill-white" />
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[11px] font-bold truncate max-w-full group-hover:text-[#FF6B00] ${
                            isDarkArena ? 'text-slate-100' : 'text-slate-800'
                          }`}
                        >
                          {m.name.split(' ')[0]}
                        </span>
                        {isCapt && (
                          <span className="px-1.5 py-0.2 rounded-full bg-[#FF6B00] text-white text-[9px] font-extrabold leading-tight">
                            Captain
                          </span>
                        )}
                      </Link>
                    );
                  })}
                  {connectedMembers.length > 6 && (
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById('connected-squad-section');
                        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="flex flex-col items-center gap-1 w-[62px] shrink-0 cursor-pointer"
                    >
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center text-xs font-extrabold ${
                          isDarkArena ? 'bg-white/10 text-slate-200' : 'bg-slate-200/80 text-slate-700'
                        }`}
                      >
                        +{connectedMembers.length - 6}
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500">More</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Invite Squad Members Card */}
              <div
                className={`rounded-2xl border p-4 space-y-3.5 ${
                  isDarkArena ? 'border-white/10 bg-[#151D2F]' : 'border-slate-200/80 bg-white'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/10 text-[#0B172F] dark:text-slate-200 flex items-center justify-center shrink-0">
                    <Send className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      className={`font-display text-sm sm:text-base font-extrabold ${
                        isDarkArena ? 'text-white' : 'text-[#0B172F]'
                      }`}
                    >
                      Invite Squad Members
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Share a link or QR code to invite players to join your squad.
                    </p>
                  </div>
                </div>

                {/* Primary side-by-side orange & outlined buttons matching reference */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={creatingLink}
                    onClick={() => handleGenerateInviteLink(false)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] text-white text-xs sm:text-[13px] font-bold shadow-[0_6px_16px_rgba(255,107,0,0.28)] disabled:opacity-60 transition active:scale-95 cursor-pointer"
                  >
                    <Link2 className="w-4 h-4" />
                    <span>{creatingLink ? 'Generating...' : 'Create Invite Link'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={creatingLink}
                    onClick={() => handleGenerateInviteLink(true)}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl border text-xs sm:text-[13px] font-bold disabled:opacity-60 transition active:scale-95 cursor-pointer ${
                      isDarkArena
                        ? 'border-white/15 bg-white/6 hover:bg-white/12 text-white'
                        : 'border-slate-300 bg-white hover:bg-slate-50 text-[#0B172F]'
                    }`}
                  >
                    <QrCode className="w-4 h-4 text-[#0B172F] dark:text-orange-300" />
                    <span>Generate QR Code</span>
                  </button>
                </div>

                <label className={`flex items-center gap-2 text-xs cursor-pointer ${isDarkArena ? 'text-slate-300' : 'text-slate-600'}`}>
                  <input
                    type="checkbox"
                    checked={requireApproval}
                    onChange={(e) => setRequireApproval(e.target.checked)}
                    className="rounded border-slate-300 text-[#FF6B00] focus:ring-[#FF6B00]"
                  />
                  <span>Require captain approval before player joins via link/QR</span>
                </label>

                {/* Active Invite Links */}
                {rosterMgmt.activeInvites.filter((i) => i.inviteType === 'LINK_OR_QR').length > 0 && (
                  <div className="space-y-2 pt-1">
                    {rosterMgmt.activeInvites
                      .filter((i) => i.inviteType === 'LINK_OR_QR')
                      .slice(0, 4)
                      .map((inv) => {
                        const fullUrl = buildAbsoluteInviteUrl(inv.inviteUrl, false);
                        return (
                          <div
                            key={inv.id}
                            className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                              isDarkArena
                                ? 'bg-[#0C1425] border-white/10'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className={`font-mono text-[11px] truncate ${isDarkArena ? 'text-slate-200' : 'text-slate-700'}`}>
                                {fullUrl}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {inv.requiresCaptainApproval ? 'Requires Approval' : 'Instant Join'} ·{' '}
                                {inv.usesCount || 0} use{(inv.usesCount || 0) === 1 ? '' : 's'}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleCopyInviteUrl(inv.id, fullUrl)}
                                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>{copiedId === inv.id ? 'Copied' : 'Copy'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleShareInviteUrl(fullUrl)}
                                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100"
                                title="Share Invite Link"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleShowQr(inv)}
                                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-white border border-slate-300 text-slate-800 font-semibold hover:bg-slate-100"
                                title="Show QR Code"
                              >
                                <QrCode className="w-3.5 h-3.5 text-[#FF6B00]" />
                                <span>QR</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRevokeInvite(inv.id)}
                                className="min-h-[34px] inline-flex items-center px-2 rounded-lg text-red-600 hover:bg-red-50"
                                title="Revoke Invite"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}

                {/* QR Code Preview Box */}
                {qrInvite && (
                  <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-center gap-4 ${isDarkArena ? 'bg-[#0C1425] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                    <img
                      src={qrInvite.dataUrl}
                      alt={`Invite QR code for ${team.name}`}
                      className="w-40 h-40 rounded-xl bg-white p-2 border border-slate-200 shrink-0"
                    />
                    <div className="space-y-2.5 text-center sm:text-left min-w-0 flex-1">
                      <div>
                        <h4 className={`font-display text-sm font-bold ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                          Scan to Join {team.name}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Players who scan this QR open the team preview page where they can choose Join or Decline.
                        </p>
                        <p className="font-mono text-[11px] text-slate-500 truncate mt-1">
                          {qrInvite.fullUrl}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <button
                          type="button"
                          onClick={handleDownloadQr}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                        >
                          <Download className="w-4 h-4" />
                          <span>Download QR</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleShareQr}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#FF6B00] text-white text-xs font-semibold"
                        >
                          <Share2 className="w-4 h-4" />
                          <span>Share QR</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setQrInvite(null)}
                          className="min-h-[38px] px-3 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-200/70"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Direct Search & Invite Registered Player */}
                <div className={`pt-3 border-t space-y-2.5 ${isDarkArena ? 'border-white/10' : 'border-slate-100'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className={`text-xs font-bold ${isDarkArena ? 'text-slate-200' : 'text-slate-800'}`}>
                      Invite by @username, Name, or Player ID
                    </p>
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as TeamRoleInTeam)}
                      aria-label="Role for invite"
                      className={`min-h-[32px] px-2 text-[11px] border rounded-lg font-semibold ${
                        isDarkArena
                          ? 'bg-[#0C1425] border-white/15 text-slate-200'
                          : 'bg-slate-50 border-slate-300 text-slate-700'
                      }`}
                    >
                      <option value="PLAYER">Invite as Player</option>
                      <option value="COACH">Invite as Coach</option>
                      <option value="MANAGER">Invite as Manager</option>
                      <option value="VICE_CAPTAIN">Invite as Vice Captain</option>
                      <option value="OTHER_MANAGEMENT">Invite as Other Management</option>
                      <option value="CAPTAIN">Invite as Captain</option>
                    </select>
                  </div>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={candidateQuery}
                      onChange={(e) => setCandidateQuery(e.target.value)}
                      placeholder="Search @username, player name, or MLP-..."
                      className={`w-full min-h-[42px] pl-9 pr-3 py-2 text-xs sm:text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/35 ${
                        isDarkArena
                          ? 'bg-[#0C1425] border-white/15 text-white placeholder:text-slate-500'
                          : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                  {searchingCandidates ? (
                    <p className="text-xs text-slate-500">Searching registered players...</p>
                  ) : candidates.length > 0 ? (
                    <div className={`border rounded-xl divide-y max-h-60 overflow-y-auto ${isDarkArena ? 'border-white/10 divide-white/10' : 'border-slate-200 divide-slate-100'}`}>
                      {candidates.map((c) => (
                        <div key={c.userId} className="p-3 flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <TeamAvatar name={c.name} logoUrl={c.avatarUrl} size="sm" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1 flex-wrap">
                                <span className={`font-semibold truncate ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                                  {c.name}
                                </span>
                                {c.isVerifiedPlayer && <BadgeCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                                {c.hasPlayerId === false && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">
                                    <AlertTriangle className="w-2.5 h-2.5" />
                                    No Player ID
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate">
                                {c.username ? `@${c.username}` : 'No username'}
                                {c.uniquePlayerId ? ` · ${c.uniquePlayerId}` : ''}
                              </p>
                            </div>
                          </div>
                          {c.isBlocked ? (
                            <span className="px-2.5 py-1 rounded bg-red-100 text-red-800 font-semibold shrink-0">Blocked</span>
                          ) : c.membershipStatus === 'APPROVED' ? (
                            <span className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 font-semibold shrink-0">In Squad</span>
                          ) : c.membershipStatus === 'INVITED' ? (
                            <span className="px-2.5 py-1 rounded bg-amber-100 text-amber-800 font-semibold shrink-0">Invited</span>
                          ) : c.membershipStatus === 'PENDING_REQUEST' ? (
                            <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-semibold shrink-0">Pending</span>
                          ) : (
                            <button
                              type="button"
                              disabled={inviteBusyId === c.userId || isSquadFull}
                              onClick={() => handleInviteCandidate(c)}
                              className="min-h-[34px] px-3 rounded-lg bg-[#FF6B00] text-white font-bold hover:bg-[#EA580C] shrink-0 disabled:opacity-60"
                            >
                              {inviteBusyId === c.userId ? 'Sending...' : isSquadFull ? 'Full' : 'Invite'}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : candidateQuery.trim() ? (
                    <p className="text-xs text-slate-500">No matching players found.</p>
                  ) : null}
                </div>
              </div>

              {/* Pending Join Requests Card matching image_f76afc9f.png */}
              <div
                className={`rounded-2xl border overflow-hidden ${
                  isDarkArena ? 'border-white/10 bg-[#151D2F]' : 'border-slate-200/80 bg-white'
                }`}
              >
                <div className={`px-4 py-3 flex items-center justify-between gap-2 border-b ${isDarkArena ? 'border-white/10' : 'border-slate-100'}`}>
                  <div className="flex items-center gap-2 min-w-0">
                    <Clock className={`w-4 h-4 shrink-0 ${isDarkArena ? 'text-slate-300' : 'text-[#0B172F]'}`} />
                    <h3 className={`font-display text-sm sm:text-[15px] font-extrabold truncate ${isDarkArena ? 'text-white' : 'text-[#0B172F]'}`}>
                      Pending Join Requests ({rosterMgmt.pendingRequests.length})
                    </h3>
                  </div>
                  {rosterMgmt.pendingRequests.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setShowAllPending((v) => !v)}
                      className="text-xs font-bold text-[#FF6B00] inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
                    >
                      <span>{showAllPending ? 'Show Less' : 'View All'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {rosterMgmt.pendingRequests.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500">
                    No pending join requests right now.
                  </p>
                ) : (
                  <div className={`divide-y ${isDarkArena ? 'divide-white/10' : 'divide-slate-100'}`}>
                    {isSquadFull && (
                      <div className="px-4 py-2 bg-red-50 text-[11px] font-semibold text-red-700">
                        Squad full ({currentSquadCount}/{maxSquadSize}) — remove a member to approve more
                      </div>
                    )}
                    {(showAllPending ? rosterMgmt.pendingRequests : rosterMgmt.pendingRequests.slice(0, 3)).map((req, idx) => (
                      <div key={req.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-10 h-10 rounded-full overflow-hidden shrink-0">
                            <TeamAvatar
                              name={req.name}
                              logoUrl={req.avatarUrl}
                              size="sm"
                              fallbackClassName={
                                idx % 2 === 1 ? 'bg-[#0B172F] text-white' : 'bg-[#FF6B00] text-white'
                              }
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={`text-[13px] font-bold truncate ${isDarkArena ? 'text-white' : 'text-[#0B172F]'}`}>
                              {req.name}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {req.username ? `@${req.username}` : 'Requested to join'}
                              {req.joinedAt ? ` · ${formatRelativeAgo(req.joinedAt)}` : ''}
                            </p>
                            {req.requestMessage && (
                              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1 italic">
                                &ldquo;{req.requestMessage}&rdquo;
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 pl-[52px] sm:pl-0">
                          <button
                            type="button"
                            disabled={isSquadFull}
                            onClick={() => handleMembershipAction(req.id, 'APPROVE')}
                            className="min-h-[34px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-3 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 hover:bg-emerald-100 text-[11.5px] font-bold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMembershipAction(req.id, 'REJECT')}
                            className="min-h-[34px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-3 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 hover:bg-rose-100 text-[11.5px] font-bold cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pending Direct Invitations */}
              {rosterMgmt.activeInvites.filter((i) => i.inviteType === 'DIRECT_USER').length > 0 && (
                <div className={`space-y-2 pt-2 border-t ${isDarkArena ? 'border-white/10' : 'border-slate-100'}`}>
                  <h3 className={`text-xs font-bold uppercase tracking-wide ${isDarkArena ? 'text-slate-300' : 'text-slate-600'}`}>
                    Pending Direct Invitations ({rosterMgmt.activeInvites.filter((i) => i.inviteType === 'DIRECT_USER').length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {rosterMgmt.activeInvites
                      .filter((i) => i.inviteType === 'DIRECT_USER')
                      .map((inv) => (
                        <div
                          key={inv.id}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                            isDarkArena ? 'bg-[#0C1425] border-white/10' : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className={`font-semibold truncate ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                              {inv.targetUser?.name || 'Invited Player'}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {inv.targetUser?.username ? `@${inv.targetUser.username} · ` : ''}
                              {inv.expiresAt
                                ? `Expires ${new Date(inv.expiresAt).toLocaleDateString()}`
                                : '7-day expiry'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={resendBusyId === inv.id}
                              onClick={() => handleResendInvite(inv.id)}
                              className="min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 disabled:opacity-60"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>{resendBusyId === inv.id ? 'Sending...' : 'Resend'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRevokeInvite(inv.id)}
                              className="min-h-[32px] px-2 rounded-lg text-red-600 hover:bg-red-50"
                              title="Revoke Invite"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Blocked Users Toggle */}
              <div className={`pt-2 border-t flex items-center gap-2 ${isDarkArena ? 'border-white/10' : 'border-slate-100'}`}>
                <button
                  type="button"
                  onClick={() => setShowBlocksPanel((v) => !v)}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                    showBlocksPanel
                      ? 'bg-red-600 text-white border-red-600'
                      : isDarkArena
                        ? 'bg-white/5 text-slate-300 border-white/15 hover:bg-white/10'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Blocked Users ({rosterMgmt.blockedCount ?? blockedUsers.length})</span>
                </button>
              </div>

              {showBlocksPanel && (
                <div className="p-4 rounded-xl bg-red-50/60 border border-red-200 space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wide text-red-900">Blocked Users</h4>
                  {blockedUsers.length === 0 ? (
                    <p className="text-xs text-slate-600">No users are currently blocked from this team.</p>
                  ) : (
                    <div className="space-y-2">
                      {blockedUsers.map((b) => (
                        <div key={b.id} className="p-2.5 rounded-lg bg-white border border-red-200 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {b.user?.name || 'Blocked User'}
                              {b.user?.username ? ` (@${b.user.username})` : ''}
                            </p>
                            <p className="text-[11px] text-slate-600">
                              Reason: {b.reason} · by {b.blockedByName}
                            </p>
                          </div>
                          {rosterMgmt.myPermissions?.removePlayers && (
                            <button
                              type="button"
                              disabled={mgmtActionBusy}
                              onClick={() => handleUnblockUser(b.blockedUserId)}
                              className="min-h-[32px] px-3 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold hover:bg-slate-50 shrink-0"
                            >
                              Unblock
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Confirmed Match Record */}
      {record.played > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Confirmed Matches', val: record.played },
            { label: 'Won', val: record.won },
            { label: 'Lost', val: record.lost },
            { label: 'Draw / Tie', val: record.drawn },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`rounded-2xl border p-4 text-center ${surfaceCardClass}`}
            >
              <p className="text-xs text-slate-500">{stat.label}</p>
              <p className={`font-mono text-2xl font-black mt-1 tabular-nums ${isDarkArena ? 'text-white' : 'text-[#0B172F]'}`}>
                {stat.val}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Visual Starting Lineup & Formation Board */}
      <TeamLineupBoard
        teamId={team.id}
        teamName={team.name}
        sportType={team.sportType}
        startingLineup={team.startingLineup}
        rosterOptions={(() => {
          const seen = new Set<string>();
          const list: LineupRosterOption[] = [];
          for (const p of players) {
            const key = p.name.trim().toLowerCase();
            if (!key || seen.has(key)) continue;
            seen.add(key);
            list.push({
              id: `player_${p.id}`,
              playerId: p.id,
              name: p.name,
              jerseyNumber: p.jerseyNumber,
              roleLabel: p.position || p.role,
              avatarUrl: p.avatarUrl || '',
            });
          }
          for (const m of connectedMembers) {
            const key = m.name.trim().toLowerCase();
            if (!key || seen.has(key)) continue;
            seen.add(key);
            list.push({
              id: `member_${m.id}`,
              membershipId: m.id,
              name: m.name,
              roleLabel: m.roleInTeam.replace(/_/g, ' '),
              avatarUrl: m.avatarUrl || '',
            });
          }
          return list;
        })()}
        canEdit={Boolean(
          rosterMgmt?.isCaptainOrManager ||
            rosterMgmt?.myPermissions?.editTeam ||
            rosterMgmt?.myPermissions?.transferCaptain
        )}
        onShareLineupCard={() => {
          setShareCardMode('lineup');
          setShareCardOpen(true);
        }}
        onSaved={(res) => {
          setTeam((prev) =>
            prev ? { ...prev, startingLineup: res.startingLineup, hasStartingLineup: true } : prev
          );
          if (Array.isArray(res.players)) {
            setPlayers(res.players);
          }
          if (res.squadLimits) {
            setRosterMgmt((prev) => (prev ? { ...prev, squadLimits: res.squadLimits } : prev));
          }
          const added = res.syncedPlayersCount?.created || 0;
          setNotice(
            added > 0
              ? `Starting lineup saved & ${added} player${added === 1 ? '' : 's'} auto-added to Squad!`
              : 'Starting lineup saved & synced with Squad.'
          );
          void queryClient.invalidateQueries({ queryKey: queryKeys.teamDetail(team.id, scope) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.myTeams(customerScope) });
          void queryClient.invalidateQueries({ queryKey: ['teams', 'list'] });
        }}
      />

      {/* Squad Roster (Horizontal portrait cards matching reference + View All grid with full controls) */}
      <section className={`rounded-3xl border p-4 sm:p-5 space-y-4 ${surfaceCardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Users className="w-5 h-5 text-[#FF6B00] shrink-0" />
            <h2 className={`font-display text-lg sm:text-xl font-extrabold truncate ${isDarkArena ? 'text-white' : 'text-[#0B172F]'}`}>
              Squad Roster ({players.length})
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canManageSquad && (
              <button
                type="button"
                disabled={isSquadFull}
                onClick={openAddSquadPlayerModal}
                className="min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 disabled:opacity-50 text-white text-[11px] font-bold transition active:scale-95 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isSquadFull ? 'Full' : 'Add'}</span>
              </button>
            )}
            {shareSquadPlayers.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShareCardMode('squad');
                  setShareCardOpen(true);
                }}
                className={`min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                  isDarkArena
                    ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Share2 className="w-3 h-3 text-[#FF6B00]" />
                <span className="hidden sm:inline">Share Card</span>
              </button>
            )}
            {players.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAllRoster((prev) => !prev)}
                className={`inline-flex items-center gap-0.5 text-xs font-extrabold cursor-pointer ${
                  isDarkArena ? 'text-slate-200 hover:text-[#FF9124]' : 'text-[#0B172F] hover:text-[#FF6B00]'
                }`}
              >
                <span>{showAllRoster ? 'Show Strip' : 'View All'}</span>
                <ChevronRight className={`w-4 h-4 text-[#FF6B00] transition-transform ${showAllRoster ? 'rotate-90' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {players.length === 0 ? (
          <div
            className={`p-7 rounded-2xl border border-dashed text-center space-y-3 ${
              isDarkArena ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-slate-50/70'
            }`}
          >
            <div
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center mx-auto ${
                isDarkArena ? 'bg-white/10 border-white/15 text-slate-300' : 'bg-white border-slate-200 text-slate-400'
              }`}
            >
              <Users className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className={`text-sm font-bold ${isDarkArena ? 'text-white' : 'text-[#0B172F]'}`}>
                No squad players yet
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Add players manually with name, optional position, jersey number &amp; photo — or save your Starting Lineup above to populate automatically.
              </p>
            </div>
            {canManageSquad && (
              <button
                type="button"
                onClick={openAddSquadPlayerModal}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add First Player</span>
              </button>
            )}
          </div>
        ) : !showAllRoster ? (
          <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 scrollbar-none">
            {players.map((p, idx) => {
              const badge =
                lineupBadgeByPlayerId.get(p.id) ||
                lineupBadgeByName.get(p.name.trim().toLowerCase());
              const isCapt =
                Boolean(badge?.isCaptain) ||
                (Boolean(captainDisplayName) &&
                  p.name.trim().toLowerCase() === captainDisplayName.trim().toLowerCase());
              const jerseyLabel =
                p.jerseyNumber !== null && p.jerseyNumber !== undefined
                  ? `#${p.jerseyNumber}`
                  : `#${idx + 1}`;
              return (
                <div
                  key={p.id}
                  className={`group relative w-[94px] sm:w-[106px] shrink-0 rounded-2xl p-1.5 pb-2.5 flex flex-col items-center text-center transition ${
                    isCapt
                      ? isDarkArena
                        ? 'border-2 border-[#FF6B00] bg-orange-500/10'
                        : 'border-2 border-[#FF6B00] bg-orange-50/40 shadow-[0_4px_14px_rgba(255,107,0,0.12)]'
                      : isDarkArena
                        ? 'border border-white/10 bg-white/5 hover:border-white/25'
                        : 'border border-slate-200/80 bg-white hover:border-[#FF6B00]/40'
                  }`}
                >
                  {canManageSquad && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openEditSquadPlayerModal(p);
                      }}
                      aria-label={`Edit ${p.name}`}
                      title={`Edit ${p.name}`}
                      className={`absolute top-1 left-1 z-20 w-7 h-7 rounded-full inline-flex items-center justify-center border shadow-xs transition active:scale-95 cursor-pointer ${
                        isDarkArena
                          ? 'bg-[#0B1220]/90 border-white/20 text-slate-100 hover:bg-[#FF6B00] hover:border-[#FF6B00] hover:text-white'
                          : 'bg-white/95 border-slate-200 text-slate-700 hover:bg-[#FF6B00] hover:border-[#FF6B00] hover:text-white'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <Link
                    to={`/players/${p.id}`}
                    className="w-full flex flex-col items-center text-center"
                  >
                    <div className="relative w-full aspect-square mb-2.5">
                      <div className="w-full h-full rounded-xl overflow-hidden bg-slate-100">
                        <TeamAvatar
                          name={p.name}
                          logoUrl={p.avatarUrl}
                          size="lg"
                          variant="player"
                          className="w-full h-full rounded-xl border-0"
                          fallbackClassName={
                            idx % 2 === 1 ? 'bg-[#0B172F] text-white font-display text-lg' : 'bg-[#FF6B00] text-white font-display text-lg'
                          }
                        />
                      </div>
                      {isCapt && (
                        <>
                          <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#FF6B00] border-2 border-white text-white flex items-center justify-center shadow-sm">
                            <Crown className="w-3 h-3 fill-white" />
                          </span>
                          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#FF6B00] text-white text-[9.5px] font-extrabold whitespace-nowrap shadow-xs">
                            Captain
                          </span>
                        </>
                      )}
                      {badge?.isKeeper && !isCapt && (
                        <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-sky-600 text-white text-[9.5px] font-extrabold whitespace-nowrap">
                          Keeper
                        </span>
                      )}
                    </div>
                    <p className={`text-[12px] font-extrabold leading-tight truncate w-full px-0.5 group-hover:text-[#FF6B00] transition-colors ${isDarkArena ? 'text-white' : 'text-[#0B172F]'}`}>
                      {p.name.split(' ').slice(0, 2).join(' ')}
                    </p>
                    <p className="text-[10.5px] font-semibold text-slate-500 mt-0.5 tabular-nums">
                      {jerseyLabel}
                    </p>
                  </Link>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-[11px] text-slate-500 tabular-nums">
              {currentSquadCount}/{maxSquadSize} filled · Manage jersey numbers, positions &amp; photos
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {players.map((p, idx) => {
                const badge =
                  lineupBadgeByPlayerId.get(p.id) ||
                  lineupBadgeByName.get(p.name.trim().toLowerCase());
                const isCapt =
                  Boolean(badge?.isCaptain) ||
                  (Boolean(captainDisplayName) &&
                    p.name.trim().toLowerCase() === captainDisplayName.trim().toLowerCase());
                return (
                  <div
                    key={p.id}
                    className={`group relative rounded-2xl p-3.5 flex items-center gap-3 border transition-all ${
                      isCapt
                        ? isDarkArena
                          ? 'bg-orange-500/10 border-[#FF6B00]/60'
                          : 'bg-orange-50/40 border-[#FF6B00]/60'
                        : isDarkArena
                          ? 'bg-white/5 border-white/10 hover:border-white/25'
                          : 'bg-slate-50/70 hover:bg-white border-slate-200 hover:border-[#FF6B00]/40'
                    }`}
                  >
                    <Link
                      to={`/players/${p.id}`}
                      className="flex items-center gap-3 min-w-0 flex-1"
                    >
                      <div className="relative shrink-0">
                        <div className="w-11 h-11 rounded-xl overflow-hidden">
                          <TeamAvatar
                            name={p.name}
                            logoUrl={p.avatarUrl}
                            variant="player"
                            className="w-full h-full rounded-xl border-0"
                            fallbackClassName={
                              idx % 2 === 1 ? 'bg-[#0B172F] text-white font-display' : 'bg-[#FF6B00] text-white font-display'
                            }
                          />
                        </div>
                        {p.jerseyNumber !== null && p.jerseyNumber !== undefined && (
                          <span className="absolute -bottom-1 -right-1.5 px-1.5 py-0.2 rounded-full bg-[#0B172F] text-orange-300 border border-white text-[9px] font-mono font-bold tabular-nums leading-tight">
                            #{p.jerseyNumber}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className={`font-bold text-sm truncate group-hover:text-[#FF6B00] transition-colors ${isDarkArena ? 'text-white' : 'text-[#0B172F]'}`}>
                            {p.name}
                          </p>
                          {p.isVerified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                          {isCapt && (
                            <span className="px-1.5 py-0.2 rounded bg-[#FF6B00] text-white text-[9px] font-black shrink-0">
                              C
                            </span>
                          )}
                          {badge?.isKeeper && !isCapt && (
                            <span className="px-1.5 py-0.2 rounded bg-sky-600 text-white text-[9px] font-black shrink-0">
                              WK
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {[
                            p.position || p.role,
                            p.jerseyNumber !== null && p.jerseyNumber !== undefined
                              ? `Jersey #${p.jerseyNumber}`
                              : '',
                          ]
                            .filter(Boolean)
                            .join(' · ') || p.sportType}
                        </p>
                      </div>
                    </Link>
                    {(canManageSquad || canRemoveSquad) && (
                      <div className="flex items-center gap-1 shrink-0">
                        {canManageSquad && (
                          <button
                            type="button"
                            onClick={() => openEditSquadPlayerModal(p)}
                            aria-label={`Edit ${p.name}`}
                            title="Edit player"
                            className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition cursor-pointer ${
                              isDarkArena
                                ? 'text-slate-300 hover:text-white hover:bg-white/10'
                                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
                            }`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canRemoveSquad && (
                          <button
                            type="button"
                            onClick={() => setDeletePlayerTarget(p)}
                            aria-label={`Remove ${p.name}`}
                            title="Remove from squad"
                            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Connected Squad Members (Live avatar strip + expandable captain management) */}
      {connectedMembers.length > 0 && (
        <section
          id="connected-squad-section"
          className={`rounded-3xl border p-4 sm:p-5 space-y-4 ${surfaceCardClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <Users className="w-5 h-5 text-emerald-600 shrink-0" />
              <h2 className={`font-display text-lg sm:text-xl font-extrabold truncate ${isDarkArena ? 'text-white' : 'text-[#0B172F]'}`}>
                Connected Squad Members ({connectedMembers.length})
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  isDarkArena
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Now
              </span>
              {rosterMgmt?.isCaptainOrManager && (
                <button
                  type="button"
                  onClick={() => setShowManageMembers((prev) => !prev)}
                  className={`min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                    showManageMembers
                      ? 'bg-[#0B172F] text-white border-[#0B172F]'
                      : isDarkArena
                        ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Sliders className="w-3 h-3" />
                  <span>{showManageMembers ? 'Done' : 'Manage'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3.5 overflow-x-auto pb-1 scrollbar-none">
            {connectedMembers.map((m, idx) => {
              const isCapt = m.roleInTeam === 'CAPTAIN';
              return (
                <Link
                  key={m.id}
                  to={m.username ? `/u/${m.username}` : `/users/${m.userId}`}
                  className="group flex flex-col items-center w-[66px] sm:w-[72px] shrink-0 text-center"
                >
                  <div className="relative mb-1.5">
                    <div
                      className={`w-13 h-13 sm:w-14 sm:h-14 rounded-full overflow-hidden ring-2 ${
                        isCapt
                          ? 'ring-[#FF6B00]'
                          : isDarkArena
                            ? 'ring-white/15'
                            : 'ring-slate-200'
                      }`}
                    >
                      <TeamAvatar
                        name={m.name}
                        logoUrl={m.avatarUrl}
                        size="lg"
                        variant="player"
                        className="w-full h-full rounded-full border-0"
                        fallbackClassName={
                          idx % 2 === 1 ? 'bg-[#0B172F] text-white font-display' : 'bg-[#FF6B00] text-white font-display'
                        }
                      />
                    </div>
                    {isCapt ? (
                      <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#FF6B00] border-2 border-white text-white flex items-center justify-center">
                        <Crown className="w-2.5 h-2.5 fill-white" />
                      </span>
                    ) : (
                      <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white" />
                    )}
                  </div>
                  <p className={`text-[11px] font-bold leading-tight truncate w-full group-hover:text-[#FF6B00] transition-colors ${isDarkArena ? 'text-slate-100' : 'text-[#0B172F]'}`}>
                    {m.name.split(' ')[0]}
                  </p>
                  {isCapt && (
                    <span className="mt-1 px-2 py-0.5 rounded-full bg-[#FF6B00] text-white text-[9.5px] font-extrabold leading-none">
                      Captain
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          {showManageMembers && rosterMgmt?.isCaptainOrManager && (
            <div
              className={`rounded-2xl border divide-y overflow-hidden ${
                isDarkArena ? 'border-white/10 divide-white/10 bg-[#0C1425]' : 'border-slate-200 divide-slate-100 bg-white'
              }`}
            >
              {connectedMembers.map((m, idx) => {
                const isCaptRow = m.roleInTeam === 'CAPTAIN';
                return (
                  <div
                    key={m.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                  >
                    <Link
                      to={m.username ? `/u/${m.username}` : `/users/${m.userId}`}
                      className="flex items-center gap-3 min-w-0 flex-1"
                    >
                      <div className="relative shrink-0">
                        <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-transparent">
                          <TeamAvatar
                            name={m.name}
                            logoUrl={m.avatarUrl}
                            size="sm"
                            variant="player"
                            className="w-full h-full rounded-full border-0"
                            fallbackClassName={
                              idx % 2 === 1 ? 'bg-[#0B172F] text-white font-display' : 'bg-[#FF6B00] text-white font-display'
                            }
                          />
                        </div>
                        {isCaptRow && (
                          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#FF6B00] border-2 border-white text-white flex items-center justify-center">
                            <Crown className="w-2.5 h-2.5 fill-white" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className={`text-[13.5px] font-bold truncate ${isDarkArena ? 'text-white' : 'text-[#0B172F]'}`}>
                            {m.name}
                          </p>
                          {m.isVerifiedPlayer && (
                            <BadgeCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11.5px] text-slate-500 truncate">
                          {m.roleInTeam.replace(/_/g, ' ')}
                          {m.username ? ` · @${m.username}` : ''}
                        </p>
                      </div>
                    </Link>

                    {!m.isCreator && (
                      <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pl-[52px] sm:pl-0 shrink-0">
                        <select
                          aria-label={`Role for ${m.name}`}
                          disabled={roleBusyId === m.id}
                          value={m.roleInTeam}
                          onChange={(e) => handleRoleChange(m.id, e.target.value as TeamRoleInTeam)}
                          className={`min-h-[36px] flex-1 sm:flex-none min-w-[122px] px-2.5 text-xs border rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 ${
                            isDarkArena
                              ? 'bg-white/10 border-white/15 text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-800'
                          }`}
                        >
                          <option value="PLAYER">Player</option>
                          <option value="COACH">Coach</option>
                          <option value="MANAGER">Manager</option>
                          <option value="VICE_CAPTAIN">Vice Capt</option>
                          <option value="OTHER_MANAGEMENT">Other Mgmt</option>
                          <option value="CAPTAIN">Captain</option>
                        </select>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {(rosterMgmt.myPermissions?.transferCaptain ||
                            rosterMgmt.myPermissions?.editTeam) && (
                            <button
                              type="button"
                              onClick={() => {
                                setPermModalTarget(m);
                                setPermDraft(
                                  m.permissions || {
                                    editTeam: false,
                                    invitePlayers: false,
                                    removePlayers: false,
                                    transferCaptain: false,
                                    lockRoster: false,
                                  }
                                );
                              }}
                              className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center shrink-0 transition cursor-pointer ${
                                isDarkArena
                                  ? 'border-white/15 bg-white/5 text-slate-300 hover:text-white hover:bg-white/10'
                                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                              }`}
                              title="Member permissions"
                            >
                              <Sliders className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {rosterMgmt.myPermissions?.removePlayers && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setBlockModalTarget(m);
                                  setBlockReason('');
                                }}
                                className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center shrink-0 transition cursor-pointer ${
                                  isDarkArena
                                    ? 'border-white/15 bg-white/5 text-slate-300 hover:text-amber-300 hover:bg-amber-500/15'
                                    : 'border-slate-200 bg-white text-slate-500 hover:text-amber-700 hover:bg-amber-50 hover:border-amber-200'
                                }`}
                                title="Block user from team"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRemoveModalTarget(m);
                                  setRemoveReason('');
                                }}
                                className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center shrink-0 transition cursor-pointer ${
                                  isDarkArena
                                    ? 'border-white/15 bg-white/5 text-slate-300 hover:text-red-300 hover:bg-red-500/15'
                                    : 'border-slate-200 bg-white text-slate-500 hover:text-red-600 hover:bg-red-50 hover:border-red-200'
                                }`}
                                title="Remove from squad"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Matches & Broadcasts (Combined Streams + Fixtures with dark-navy header matching reference) */}
      {(() => {
        type CombinedMatchItem = {
          key: string;
          sport: string;
          teamAName: string;
          teamALogo?: string;
          teamBName: string;
          teamBLogo?: string;
          dateLabel: string;
          locationLabel: string;
          isLive: boolean;
          streamId?: string;
          statusLabel: string;
        };

        const seenStreamIds = new Set<string>();
        const combinedMatches: CombinedMatchItem[] = [];

        for (const s of streams) {
          seenStreamIds.add(String(s.id));
          const dtRaw = s.startedAt || s.matchDate || '';
          const dtLabel = dtRaw
            ? new Date(dtRaw).toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })
            : 'Match Broadcast';
          combinedMatches.push({
            key: `stream_${s.id}`,
            sport: (s.gameName || team.sportType || 'Match').trim(),
            teamAName: s.teamAName || team.name,
            teamALogo: s.teamALogo,
            teamBName: s.teamBName || 'Opponent',
            teamBLogo: s.teamBLogo,
            dateLabel: dtLabel,
            locationLabel: s.location || team.city || 'Venue TBD',
            isLive: s.status === 'LIVE',
            streamId: s.id,
            statusLabel: s.status === 'LIVE' ? 'Live' : 'Watch',
          });
        }

        for (const fx of fixtures) {
          const linkedStreamId =
            typeof fx.liveStreamId === 'object' && fx.liveStreamId
              ? String((fx.liveStreamId as any)._id || (fx.liveStreamId as any).id || '')
              : fx.liveStreamId
                ? String(fx.liveStreamId)
                : '';
          if (linkedStreamId && seenStreamIds.has(linkedStreamId)) continue;
          const dtLabel = fx.scheduledAt
            ? new Date(fx.scheduledAt).toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })
            : fx.roundName || `Round ${fx.roundNumber}`;
          combinedMatches.push({
            key: `fixture_${fx.id}`,
            sport: (team.sportType || 'Match').trim(),
            teamAName: fx.teamAName || 'TBD',
            teamALogo: fx.teamALogo,
            teamBName: fx.teamBName || 'TBD',
            teamBLogo: fx.teamBLogo,
            dateLabel: dtLabel,
            locationLabel: fx.location || team.city || 'Venue TBD',
            isLive: fx.status === 'LIVE',
            streamId: linkedStreamId || undefined,
            statusLabel: fx.status === 'LIVE' ? 'Live' : linkedStreamId ? 'Watch' : fx.status || 'Scheduled',
          });
        }

        const visibleMatches = showAllMatches ? combinedMatches : combinedMatches.slice(0, 3);

        return (
          <section
            className={`rounded-3xl border overflow-hidden ${
              isDarkArena
                ? 'bg-[#111726] border-white/10 text-white'
                : 'bg-white border-slate-200/80 text-slate-900 shadow-[0_6px_24px_rgba(15,23,42,0.06)]'
            }`}
          >
            <div className="bg-[#0B172F] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Trophy className="w-5 h-5 text-[#FFB020] shrink-0" />
                <h2 className="font-display text-base sm:text-lg font-extrabold text-white truncate">
                  Matches &amp; Broadcasts ({combinedMatches.length})
                </h2>
              </div>
              {combinedMatches.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowAllMatches((prev) => !prev)}
                  className="inline-flex items-center gap-0.5 text-xs font-extrabold text-white hover:text-[#FF9124] shrink-0 cursor-pointer"
                >
                  <span>{showAllMatches ? 'Show Less' : 'View All'}</span>
                  <ChevronRight className={`w-4 h-4 text-[#FF9124] transition-transform ${showAllMatches ? 'rotate-90' : ''}`} />
                </button>
              )}
            </div>

            {combinedMatches.length === 0 ? (
              <div className="p-6 text-center text-xs sm:text-sm text-slate-500">
                No live, upcoming, or archived matches linked to this team yet.
              </div>
            ) : (
              <div className={`divide-y ${isDarkArena ? 'divide-white/10' : 'divide-slate-100'}`}>
                {visibleMatches.map((m) => (
                  <div
                    key={m.key}
                    className="px-4 sm:px-5 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-[#0B172F] border border-white/10 text-white flex flex-col items-center justify-center shrink-0 gap-1 px-1 text-center">
                        <Trophy className="w-4.5 h-4.5 text-white/95" />
                        <span className="text-[9.5px] font-extrabold leading-none truncate max-w-full capitalize">
                          {m.sport.toLowerCase().slice(0, 9)}
                        </span>
                      </div>

                      <div className={`hidden sm:block w-px h-10 shrink-0 ${isDarkArena ? 'bg-white/10' : 'bg-slate-200'}`} />

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center flex-wrap gap-1.5 min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <div className="w-6 h-6 rounded-full overflow-hidden shrink-0">
                              <TeamAvatar
                                name={m.teamAName}
                                logoUrl={m.teamALogo}
                                size="xs"
                                className="w-full h-full rounded-full border border-slate-200/70"
                                fallbackClassName="bg-[#0B172F] text-white text-[9px] font-bold"
                              />
                            </div>
                            <span className={`text-xs sm:text-[13px] font-extrabold truncate max-w-[115px] sm:max-w-[150px] ${isDarkArena ? 'text-white' : 'text-[#0B172F]'}`}>
                              {m.teamAName}
                            </span>
                          </div>
                          <span className="px-1.5 py-0.5 rounded-md bg-[#FF6B00] text-white text-[9.5px] font-black leading-none shrink-0">
                            VS
                          </span>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <div className="w-6 h-6 rounded-full overflow-hidden shrink-0">
                              <TeamAvatar
                                name={m.teamBName}
                                logoUrl={m.teamBLogo}
                                size="xs"
                                className="w-full h-full rounded-full border border-slate-200/70"
                                fallbackClassName="bg-[#FF6B00] text-white text-[9px] font-bold"
                              />
                            </div>
                            <span className={`text-xs sm:text-[13px] font-extrabold truncate max-w-[115px] sm:max-w-[150px] ${isDarkArena ? 'text-white' : 'text-[#0B172F]'}`}>
                              {m.teamBName}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>{m.dateLabel}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate max-w-[160px]">{m.locationLabel}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 ml-auto">
                      {m.streamId ? (
                        <Link
                          to={`/live/${m.streamId}`}
                          className={
                            m.isLive
                              ? 'min-h-[36px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-extrabold shadow-xs transition active:scale-95'
                              : `min-h-[36px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border text-xs font-extrabold transition active:scale-95 ${
                                  isDarkArena
                                    ? 'border-white/20 bg-white/5 text-white hover:bg-white/10'
                                    : 'border-slate-300 bg-white text-[#0B172F] hover:border-[#FF6B00]'
                                }`
                          }
                        >
                          {m.isLive ? <Radio className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          <span>{m.isLive ? 'Live' : 'Watch'}</span>
                        </Link>
                      ) : (
                        <span
                          className={`inline-flex items-center px-3 py-1.5 rounded-xl text-[11px] font-bold border ${
                            isDarkArena
                              ? 'border-white/15 bg-white/5 text-slate-300'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          {m.statusLabel}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })()}

      {/* Bottom Promotional Squad Banner */}
      <section className="relative rounded-3xl overflow-hidden h-[132px] sm:h-[164px] bg-[#0B172F] shadow-[0_10px_28px_rgba(11,23,47,0.18)]">
        <img
          src={teamSquadBanner}
          alt=""
          className="w-full h-full object-cover object-right select-none pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070E1F] via-[#0B172F]/90 via-52% to-transparent" />
        <div className="relative z-10 h-full flex flex-col justify-center px-5 sm:px-8 max-w-[75%]">
          <p className="font-display italic font-black uppercase text-xl sm:text-3xl leading-[1.06] tracking-tight text-white">
            STAY CONNECTED
          </p>
          <p className="font-display italic font-black uppercase text-xl sm:text-3xl leading-[1.06] tracking-tight text-[#FF9124]">
            WITH YOUR SQUAD
          </p>
          <p className="mt-1.5 text-xs sm:text-sm italic font-medium text-slate-200/90">
            Play · Share · Support
          </p>
        </div>
      </section>

      {/* Team Activity Log — Pinned at the very bottom with internal container scrolling */}
      {(activityItems.length > 0 || rosterMgmt?.isCaptainOrManager) && (
        <section className={`rounded-[24px] border overflow-hidden ${surfaceCardClass}`}>
          <div className={`px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2 border-b ${isDarkArena ? 'border-white/10' : 'border-slate-100'}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/12 border border-[#FF6B00]/20 text-[#FF6B00] flex items-center justify-center shrink-0">
                <History className="w-4.5 h-4.5" />
              </div>
              <h2 className={`font-display text-base sm:text-lg font-extrabold truncate ${isDarkArena ? 'text-white' : 'text-[#0B172F]'}`}>
                Team Activity Log
              </h2>
            </div>
            {activityItems.length > 0 && (
              <span
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold tabular-nums shrink-0 ${
                  isDarkArena ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {activityItems.length}
              </span>
            )}
          </div>

          {activityItems.length === 0 ? (
            <div className="p-5 text-xs text-slate-500">
              No recorded team activity yet. Invites, approvals, and lineup updates will appear here.
            </div>
          ) : (
            <div
              className={`max-h-[320px] sm:max-h-[360px] overflow-y-auto overscroll-contain divide-y ${
                isDarkArena ? 'divide-white/8' : 'divide-slate-100'
              }`}
            >
              {activityItems.map((act) => {
                const actionLower = act.actionType.toLowerCase();
                const isJoin = actionLower.includes('join') || actionLower.includes('approve') || actionLower.includes('add');
                const isLeave = actionLower.includes('leave') || actionLower.includes('remove') || actionLower.includes('reject') || actionLower.includes('block');
                const isCapacity = actionLower.includes('capacity') || actionLower.includes('squad') || actionLower.includes('update');
                const isLineup = actionLower.includes('lineup') || actionLower.includes('schedule') || actionLower.includes('edit');
                return (
                  <div key={act.id} className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="relative shrink-0">
                        {isCapacity ? (
                          <div className="w-10 h-10 rounded-full bg-orange-50 text-[#FF6B00] border border-orange-100 flex items-center justify-center">
                            <Trophy className="w-4.5 h-4.5" />
                          </div>
                        ) : isLineup ? (
                          <div className="w-10 h-10 rounded-full bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center">
                            <FileText className="w-4.5 h-4.5" />
                          </div>
                        ) : (
                          <>
                            <div className="w-10 h-10 rounded-full overflow-hidden">
                              <TeamAvatar
                                name={act.actorName || 'Team'}
                                size="sm"
                                fallbackClassName={isLeave ? 'bg-[#0B172F] text-white' : 'bg-[#FF6B00] text-white'}
                              />
                            </div>
                            {(isJoin || isLeave) && (
                              <span
                                className={`absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full border-2 border-white flex items-center justify-center text-white ${
                                  isJoin ? 'bg-emerald-500' : 'bg-[#FF6B00]'
                                }`}
                              >
                                {isJoin ? <Plus className="w-2.5 h-2.5" /> : <UserMinus className="w-2.5 h-2.5" />}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className={`text-xs sm:text-[13px] font-bold truncate ${isDarkArena ? 'text-white' : 'text-[#0B172F]'}`}>
                          {act.actorName}
                          {act.targetName ? ` · ${act.targetName}` : ''}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {act.actionType.replace(/_/g, ' ').toLowerCase()}
                          {act.reason ? ` — ${act.reason}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 text-[11px] font-medium text-slate-400 tabular-nums">
                      <span>{formatRelativeAgo(act.createdAt)}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Remove Member (Mandatory Reason) Modal */}
      <Modal
        open={Boolean(removeModalTarget)}
        onClose={() => setRemoveModalTarget(null)}
        title={`Remove ${removeModalTarget?.name || 'Member'}`}
        subtitle="Provide a clear reason. The player will receive a notification and their past match stats stay preserved."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (removeModalTarget && removeReason.trim().length >= 3) {
              void handleMembershipAction(removeModalTarget.id, 'REMOVE', removeReason.trim());
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Removal Reason *
            </label>
            <textarea
              required
              minLength={3}
              maxLength={300}
              rows={3}
              value={removeReason}
              onChange={(e) => setRemoveReason(e.target.value)}
              placeholder="e.g. Unavailable for the upcoming league stage..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRemoveModalTarget(null)}
              className="min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mgmtActionBusy || removeReason.trim().length < 3}
              className="min-h-[40px] px-4 rounded-lg bg-red-600 text-white text-xs font-semibold disabled:opacity-60"
            >
              {mgmtActionBusy ? 'Removing...' : 'Remove Player'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Block Member (Mandatory Reason) Modal */}
      <Modal
        open={Boolean(blockModalTarget)}
        onClose={() => setBlockModalTarget(null)}
        title={`Block ${blockModalTarget?.name || 'User'}`}
        subtitle="Blocked users are removed from the squad and cannot rejoin or request to join until unblocked."
      >
        <form onSubmit={handleBlockMemberSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Block Reason *
            </label>
            <textarea
              required
              minLength={3}
              maxLength={300}
              rows={3}
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Reason for blocking from team..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBlockModalTarget(null)}
              className="min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mgmtActionBusy || blockReason.trim().length < 3}
              className="min-h-[40px] px-4 rounded-lg bg-red-700 text-white text-xs font-semibold disabled:opacity-60"
            >
              {mgmtActionBusy ? 'Blocking...' : 'Confirm Block'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Granular Permissions Modal */}
      <Modal
        open={Boolean(permModalTarget)}
        onClose={() => setPermModalTarget(null)}
        title={`Permissions · ${permModalTarget?.name || ''}`}
        subtitle={`Role: ${permModalTarget?.roleInTeam?.replace('_', ' ') || ''}`}
      >
        <form onSubmit={handleSavePermissions} className="space-y-4">
          <div className="space-y-2.5 text-sm">
            {(
              [
                ['editTeam', 'Edit team details & archive status'],
                ['invitePlayers', 'Invite players & approve/reject join requests'],
                ['removePlayers', 'Remove players & block/unblock users'],
                ['lockRoster', 'Manage tournament roster selections'],
                ['transferCaptain', 'Transfer team captaincy'],
              ] as Array<[keyof TeamMemberPermissions, string]>
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer"
              >
                <span className="text-xs font-medium text-slate-800">{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(permDraft[key])}
                  onChange={(e) =>
                    setPermDraft((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-[#EA580C] focus:ring-[#EA580C]"
                />
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPermModalTarget(null)}
              className="min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mgmtActionBusy}
              className="min-h-[40px] px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-60"
            >
              {mgmtActionBusy ? 'Saving...' : 'Save Permissions'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Transfer Captaincy Modal */}
      <Modal
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        title="Transfer Team Captaincy"
        subtitle="Select an active squad member to become the new Captain."
      >
        <form onSubmit={handleTransferCaptain} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              New Captain *
            </label>
            <select
              required
              value={transferTargetUid}
              onChange={(e) => setTransferTargetUid(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Select approved member...</option>
              {connectedMembers
                .filter((m) => m.userId !== customerUser?.id)
                .map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name} ({m.roleInTeam.replace('_', ' ')})
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Your Role After Transfer
            </label>
            <select
              value={transferDemoteRole}
              onChange={(e) =>
                setTransferDemoteRole(e.target.value as 'VICE_CAPTAIN' | 'PLAYER' | 'MANAGER')
              }
              className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="VICE_CAPTAIN">Vice Captain</option>
              <option value="MANAGER">Manager</option>
              <option value="PLAYER">Player</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Note (Optional)
            </label>
            <input
              type="text"
              maxLength={300}
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              placeholder="Optional note..."
              className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTransferModalOpen(false)}
              className="min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mgmtActionBusy || !transferTargetUid}
              className="min-h-[40px] px-4 rounded-lg bg-[#EA580C] text-white text-xs font-semibold disabled:opacity-60"
            >
              {mgmtActionBusy ? 'Transferring...' : 'Confirm Transfer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Team Details Modal */}
      <Modal
        open={editTeamModalOpen}
        onClose={() => setEditTeamModalOpen(false)}
        title="Edit Team Details"
      >
        <form onSubmit={handleSaveTeamDetails} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Team Name *</label>
              <input
                type="text"
                required
                value={editTeamDraft.name}
                onChange={(e) => setEditTeamDraft((d) => ({ ...d, name: e.target.value }))}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Short Code</label>
              <input
                type="text"
                maxLength={12}
                value={editTeamDraft.shortName}
                onChange={(e) =>
                  setEditTeamDraft((d) => ({ ...d, shortName: e.target.value.toUpperCase() }))
                }
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono uppercase"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
            <input
              type="text"
              maxLength={100}
              value={editTeamDraft.city}
              onChange={(e) => setEditTeamDraft((d) => ({ ...d, city: e.target.value }))}
              className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bio</label>
            <textarea
              rows={3}
              maxLength={600}
              value={editTeamDraft.bio}
              onChange={(e) => setEditTeamDraft((d) => ({ ...d, bio: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditTeamModalOpen(false)}
              className="min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mgmtActionBusy || !editTeamDraft.name.trim()}
              className="min-h-[40px] px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-60"
            >
              {mgmtActionBusy ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Archive Team Modal */}
      <Modal
        open={archiveModalOpen}
        onClose={() => setArchiveModalOpen(false)}
        title={`Archive ${team.name}?`}
        subtitle="Archiving hides the team from active tournament registration while keeping all historical matches, stats, and tournament records intact."
      >
        <div className="space-y-4">
          <input
            type="text"
            maxLength={300}
            value={archiveReason}
            onChange={(e) => setArchiveReason(e.target.value)}
            placeholder="Optional archive reason..."
            className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setArchiveModalOpen(false)}
              className="min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={mgmtActionBusy}
              onClick={() => void handleArchiveToggle()}
              className="min-h-[40px] px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-60"
            >
              {mgmtActionBusy ? 'Archiving...' : 'Archive'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Team (7-Day Soft Delete) Modal */}
      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title={`Delete ${team.name}?`}
        subtitle="Deleted teams are moved to Deleted Teams for 7 days and automatically deleted permanently after 7 days. Coach, Manager, or Captain can restore it anytime within 7 days from Profile."
      >
        <div className="space-y-4">
          <input
            type="text"
            maxLength={300}
            value={deleteReason}
            onChange={(e) => setDeleteReason(e.target.value)}
            placeholder="Optional delete reason..."
            className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteModalOpen(false)}
              className="min-h-[40px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={mgmtActionBusy}
              onClick={() => void handleDeleteTeam()}
              className="min-h-[40px] px-4 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-60"
            >
              {mgmtActionBusy ? 'Deleting...' : 'Delete Team'}
            </button>
          </div>
        </div>
      </Modal>
      {/* Open Trials / Recruiting Settings Modal */}
      <Modal
        open={recruitmentModalOpen}
        onClose={() => setRecruitmentModalOpen(false)}
        title={`Trials & Recruitment · ${team.name}`}
        subtitle="Advertise open squad slots so verified athletes searching for teams can apply."
      >
        <form onSubmit={handleSaveRecruitment} className="space-y-4">
          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={recruitingDraft.recruitingOpen}
              onChange={(e) =>
                setRecruitingDraft((d) => ({ ...d, recruitingOpen: e.target.checked }))
              }
              className="rounded border-slate-300 text-[#EA580C] focus:ring-[#EA580C]"
            />
            <span className="text-sm font-semibold text-slate-900">
              Mark team as Open for Trials / Recruiting
            </span>
          </label>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Roles / Positions Needed (comma-separated)
            </label>
            <input
              type="text"
              maxLength={200}
              value={recruitingDraft.recruitingRolesText}
              onChange={(e) =>
                setRecruitingDraft((d) => ({ ...d, recruitingRolesText: e.target.value }))
              }
              placeholder="e.g. Fast Bowler, Wicketkeeper, All-Rounder"
              className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Trial Ground &amp; Schedule Note (Optional)
            </label>
            <textarea
              rows={3}
              maxLength={280}
              value={recruitingDraft.recruitingNote}
              onChange={(e) =>
                setRecruitingDraft((d) => ({ ...d, recruitingNote: e.target.value }))
              }
              placeholder="e.g. Sunday morning nets at 7 AM, District Stadium ground."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRecruitmentModalOpen(false)}
              className="min-h-[44px] px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingRecruitment}
              className="min-h-[44px] px-5 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60"
            >
              {savingRecruitment ? 'Saving…' : 'Save Trial Settings'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Manual Squad Player Modal */}
      <Modal
        open={playerModalOpen}
        onClose={() => {
          if (!savingPlayer && !uploadingPlayerPhoto) setPlayerModalOpen(false);
        }}
        title={editingPlayer ? 'Edit Squad Player' : 'Add Squad Player'}
        subtitle="Only player name is required. Position, jersey number, and photo are optional."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveSquadPlayer} className="space-y-4">
          {playerModalError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {playerModalError}
            </div>
          )}

          {/* Optional Photo Upload */}
          <div className="flex items-center gap-4 p-3 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="relative w-16 h-16 rounded-2xl overflow-hidden border border-slate-300 bg-slate-900 shrink-0">
              {playerDraft.avatarUrl ? (
                <img
                  src={resolveApiMediaUrl(playerDraft.avatarUrl) || playerDraft.avatarUrl}
                  alt="Player preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-display text-2xl font-black text-white">
                  {(playerDraft.name.trim().charAt(0) || '?').toUpperCase()}
                </div>
              )}
              {uploadingPlayerPhoto && (
                <div className="absolute inset-0 bg-slate-950/65 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 text-white animate-spin" />
                </div>
              )}
            </div>
            <div className="space-y-1.5 min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900">Player Photo (Optional)</p>
              <p className="text-[11px] text-slate-500">
                Without a photo, the player&apos;s first letter shows cleanly on cards &amp; share exports.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                  <Camera className="w-3.5 h-3.5 text-[#EA580C]" />
                  <span>{playerDraft.avatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingPlayerPhoto}
                    onChange={handleSquadPlayerPhotoUpload}
                    className="sr-only"
                  />
                </label>
                {playerDraft.avatarUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setPlayerDraft((prev) => ({ ...prev, avatarUrl: '', avatarPublicId: '' }))
                    }
                    className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Player Name *
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={playerDraft.name}
              onChange={(e) => setPlayerDraft((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Rohit Sharma"
              className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Position / Role (Optional)
              </label>
              <input
                type="text"
                maxLength={80}
                value={playerDraft.position}
                onChange={(e) => setPlayerDraft((prev) => ({ ...prev, position: e.target.value }))}
                placeholder="e.g. All-Rounder, Raider"
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Jersey No. (Optional)
              </label>
              <input
                type="number"
                min={0}
                max={999}
                value={playerDraft.jerseyNumber}
                onChange={(e) =>
                  setPlayerDraft((prev) => ({ ...prev, jerseyNumber: e.target.value }))
                }
                placeholder="e.g. 45"
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={savingPlayer || uploadingPlayerPhoto}
              onClick={() => setPlayerModalOpen(false)}
              className="min-h-[42px] px-4 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPlayer || uploadingPlayerPhoto}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-5 rounded-xl bg-[#EA580C] hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-bold"
            >
              {savingPlayer ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>{savingPlayer ? 'Saving…' : editingPlayer ? 'Save Changes' : 'Add to Squad'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Squad Player Modal */}
      <Modal
        open={Boolean(deletePlayerTarget)}
        onClose={() => {
          if (!deletingPlayer) setDeletePlayerTarget(null);
        }}
        title="Remove Squad Player?"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Remove <span className="font-bold text-slate-900">{deletePlayerTarget?.name}</span> from{' '}
            <span className="font-semibold text-slate-900">{team.name}</span>? If assigned in the starting lineup, that slot will also be cleared.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={deletingPlayer}
              onClick={() => setDeletePlayerTarget(null)}
              className="min-h-[40px] px-4 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deletingPlayer}
              onClick={handleConfirmDeleteSquadPlayer}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold"
            >
              {deletingPlayer && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{deletingPlayer ? 'Removing…' : 'Remove Player'}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Visual Share Card Modal (Full Squad / Lineup Only PNG) */}
      <TeamShareCardModal
        open={shareCardOpen}
        onClose={() => setShareCardOpen(false)}
        initialMode={shareCardMode}
        teamId={team.id}
        teamName={team.name}
        shortName={team.shortName}
        sportType={team.sportType}
        city={team.city}
        captainName={team.captainName}
        teamLogoUrl={team.logoUrl}
        formationLabel={team.startingLineup?.formationLabel || 'Starting Lineup'}
        squadPlayers={shareSquadPlayers}
        lineupPlayers={shareLineupPlayers}
      />
    </div>
  );
}

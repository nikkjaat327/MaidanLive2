import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Archive,
  BadgeCheck,
  Ban,
  BellPlus,
  Calendar,
  Camera,
  Check,
  Copy,
  Crown,
  Download,
  Edit3,
  History,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  Sliders,
  Trash2,
  Trophy,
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

export function TeamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { customerUser, updateCustomerUser } = useAuth();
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
  const [showActivityPanel, setShowActivityPanel] = useState(false);
  const [showBlocksPanel, setShowBlocksPanel] = useState(false);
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
    if (showActivityPanel) {
      communityService.getTeamActivity(id, 40).then(setActivityItems).catch(() => {});
    }
    if (showBlocksPanel && rosterMgmt?.isCaptainOrManager) {
      communityService.listTeamBlocks(id).then(setBlockedUsers).catch(() => {});
    }
  }, [id, customerUser, showActivityPanel, showBlocksPanel, rosterMgmt?.isCaptainOrManager]);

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

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-8">
      {(hasCreatedTeam || isCreator) && (
        <div className="flex items-center justify-end gap-3">
          <Link
            to="/teams?tab=my-teams"
            className="text-xs font-bold text-[#EA580C] hover:underline"
          >
            ← My Teams
          </Link>
        </div>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={notice} onDismiss={() => setNotice(null)} />

      {/* Premium Team Hero Banner Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#0F172A] to-slate-900 border border-slate-800/80 p-5 sm:p-7 text-white shadow-xl">
        <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[#FF6B00]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-12 w-64 h-64 rounded-full bg-emerald-500/15 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4 sm:gap-5 min-w-0">
            <div className="shrink-0 ring-2 ring-[#FF6B00]/60 rounded-2xl p-0.5 bg-slate-900/70">
              <TeamAvatar
                name={team.name}
                logoUrl={team.logoUrl}
                size="lg"
                variant="team"
                fallbackMode="placeholder"
              />
            </div>
            <div className="space-y-2 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="px-2.5 py-0.5 rounded-full bg-[#FF6B00]/20 border border-[#FF6B00]/40 text-orange-300 font-bold uppercase tracking-wider">
                  {team.sportType}
                </span>
                {team.shortName && (
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-slate-200 font-mono font-bold">
                    {team.shortName}
                  </span>
                )}
                {team.city && (
                  <span className="text-slate-300 font-medium">{team.city}</span>
                )}
                {isApprovedMember && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 font-bold uppercase tracking-wide">
                    {rosterMgmt?.myMembership?.roleInTeam || 'MEMBER'}
                  </span>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-white">
                {team.name}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                {team.captainName && (
                  <span className="inline-flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5 text-amber-400" />
                    <span>{team.captainName}</span>
                  </span>
                )}
                {tourObj && (
                  <Link
                    to={`/tournaments/${tourObj._id}`}
                    className="text-emerald-300 font-semibold hover:underline"
                  >
                    {tourObj.name}
                  </Link>
                )}
                <span className="font-mono tabular-nums">
                  {team.followersCount || 0} follower{(team.followersCount || 0) === 1 ? '' : 's'}
                </span>
              </div>

              {/* Squad Fill Progress Bar */}
              <div className="pt-1 max-w-sm space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-slate-300">
                    Squad Capacity · {playingOnField} Playing
                  </span>
                  <span
                    className={`tabular-nums font-bold ${
                      isSquadFull ? 'text-red-300' : 'text-emerald-300'
                    }`}
                  >
                    {currentSquadCount}/{maxSquadSize}{' '}
                    {isSquadFull
                      ? '(Full)'
                      : `(${slotsAvailable} open)`}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isSquadFull
                        ? 'bg-red-400'
                        : squadFillPercent >= 80
                          ? 'bg-amber-400'
                          : 'bg-gradient-to-r from-[#FF6B00] to-emerald-400'
                    }`}
                    style={{ width: `${squadFillPercent}%` }}
                  />
                </div>
              </div>

              {team.bio && (
                <p className="text-xs sm:text-sm text-slate-300/90 pt-1 max-w-2xl leading-relaxed">
                  {team.bio}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:justify-end">
            <button
              type="button"
              onClick={() => {
                setShareCardMode('squad');
                setShareCardOpen(true);
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold shadow-lg shadow-orange-950/30 transition active:scale-95"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Squad Card</span>
            </button>

            <button
              type="button"
              disabled={followBusy}
              onClick={handleToggleFollow}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                isFollowing
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-white/12 hover:bg-white/20 text-white border border-white/15'
              }`}
            >
              {isFollowing ? <Check className="w-3.5 h-3.5" /> : <BellPlus className="w-3.5 h-3.5" />}
              <span>{isFollowing ? 'Following' : 'Follow'}</span>
            </button>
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
              <>
                {isLeader && !isDeleted && (
                  <>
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
                      className="min-h-[34px] w-[34px] inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors shrink-0"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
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
                      className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                        team.recruitingOpen
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Megaphone className="w-3.5 h-3.5" />
                      <span>{team.recruitingOpen ? 'Trials Open' : 'Open Trials'}</span>
                    </button>
                  </>
                )}
                {rosterMgmt?.myPermissions?.transferCaptain &&
                  !isDeleted &&
                  connectedMembers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setTransferModalOpen(true)}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 text-xs font-semibold"
                    >
                      <Crown className="w-3.5 h-3.5" />
                      <span>Transfer Captain</span>
                    </button>
                  )}
                {isLeader && !isDeleted && (
                  <button
                    type="button"
                    onClick={() =>
                      isArchived ? handleArchiveToggle() : setArchiveModalOpen(true)
                    }
                    className="min-h-[34px] inline-flex items-center justify-center px-3 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold whitespace-nowrap"
                  >
                    {isArchived ? 'Unarchive' : 'Archive'}
                  </button>
                )}
                {isLeader && !isDeleted && (
                  <button
                    type="button"
                    onClick={() => setDeleteModalOpen(true)}
                    aria-label="Delete Team"
                    title="Delete Team"
                    className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-xs font-semibold whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
                {isLeader && isDeleted && (
                  <button
                    type="button"
                    disabled={mgmtActionBusy}
                    onClick={() => void handleRestoreTeam()}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold whitespace-nowrap disabled:opacity-60"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{mgmtActionBusy ? 'Restoring...' : 'Restore Team'}</span>
                  </button>
                )}
              </>
            );
          })()}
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
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 hover:bg-amber-100 text-xs font-semibold whitespace-nowrap disabled:opacity-60"
                >
                  <span>{joinBusy ? 'Cancelling...' : 'Join Request Pending · Cancel'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSquadFull || joinBusy}
                  onClick={handleOpenJoinTeam}
                  title={isSquadFull ? 'Squad is currently full' : 'Request to join this squad'}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold whitespace-nowrap disabled:opacity-50"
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
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border border-white/20 bg-white/10 text-slate-100 hover:bg-white/20 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {rosterMgmt?.isMyRosterLocked ? (
                <Lock className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <LogOut className="w-3.5 h-3.5" />
              )}
              <span>{rosterMgmt?.isMyRosterLocked ? 'Roster Locked' : 'Leave Team'}</span>
            </button>
          )}
          <ShareButton
            compact
            shareCardOnlyWithIconCopy
            title={team.name}
            text={`Follow ${team.name} on MaidanLive`}
            url={buildTeamUrl(team.id)}
            shareCard={{
              type: 'TEAM',
              teamId: team.id,
              teamName: team.name,
              shortName: team.shortName,
              sport: team.sportType,
              city: team.city,
              captainName: team.captainName,
              tournamentName: tourObj?.name,
              teamLogoUrl: team.logoUrl,
              record,
              players: shareSquadPlayers.map((p) => ({
                name: p.name,
                role: p.position || '',
                jerseyNumber: p.jerseyNumber,
                avatarUrl: p.avatarUrl,
              })),
              shareUrl: buildTeamUrl(team.id),
            }}
          />
          </div>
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

      {/* Captain / Manager / Coach Invite & Squad Management Panel */}
      {rosterMgmt?.isCaptainOrManager && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-[#EA580C]" />
                <span>Squad Invites &amp; Member Management</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Captains, Managers, and Coaches can invite players, share invite links/QR, and approve join requests.
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 ${
                isSquadFull
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-slate-100 text-slate-800'
              }`}
            >
              Squad Slots: {currentSquadCount} / {maxSquadSize} ({slotsAvailable} open)
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Method 1: Search & Invite Registered Player */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  1. Invite by @username, Name, or Player ID
                </h3>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as TeamRoleInTeam)}
                  aria-label="Role for invite"
                  className="min-h-[34px] px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-lg font-medium"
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
                  className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                />
              </div>
              {searchingCandidates ? (
                <p className="text-xs text-slate-500">Searching registered players...</p>
              ) : candidates.length > 0 ? (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-64 overflow-y-auto">
                  {candidates.map((c) => (
                    <div
                      key={c.userId}
                      className="p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamAvatar name={c.name} logoUrl={c.avatarUrl} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="font-semibold text-slate-900 truncate">{c.name}</span>
                            {c.isVerifiedPlayer && (
                              <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            )}
                            {c.hasPlayerId === false && (
                              <span
                                title="User has not created a Player ID yet"
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold"
                              >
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
                        <span className="px-2.5 py-1 rounded bg-red-100 text-red-800 font-semibold shrink-0">
                          Blocked
                        </span>
                      ) : c.membershipStatus === 'APPROVED' ? (
                        <span className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 font-semibold shrink-0">
                          In Squad
                        </span>
                      ) : c.membershipStatus === 'INVITED' ? (
                        <span className="px-2.5 py-1 rounded bg-amber-100 text-amber-800 font-semibold shrink-0">
                          Invited
                        </span>
                      ) : c.membershipStatus === 'PENDING_REQUEST' ? (
                        <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-semibold shrink-0">
                          Pending
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={inviteBusyId === c.userId || isSquadFull}
                          onClick={() => handleInviteCandidate(c)}
                          className="min-h-[36px] px-3 rounded-lg bg-[#EA580C] text-white font-semibold hover:bg-[#c2410c] shrink-0 disabled:opacity-60"
                        >
                          {inviteBusyId === c.userId
                            ? 'Sending...'
                            : isSquadFull
                              ? 'Full'
                              : 'Invite'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : candidateQuery.trim() ? (
                <p className="text-xs text-slate-500">No matching players found.</p>
              ) : null}
            </div>

            {/* Method 2 & 3: Shareable Invite Link & QR Code */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                2. Shareable Invite Link &amp; Scannable QR Code
              </h3>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireApproval}
                  onChange={(e) => setRequireApproval(e.target.checked)}
                  className="rounded border-slate-300 text-[#EA580C] focus:ring-[#EA580C]"
                />
                <span>Require captain approval before player joins via link/QR</span>
              </label>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={creatingLink}
                  onClick={() => handleGenerateInviteLink(false)}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60"
                >
                  <Link2 className="w-4 h-4" />
                  <span>{creatingLink ? 'Generating...' : 'Create Invite Link'}</span>
                </button>
                <button
                  type="button"
                  disabled={creatingLink}
                  onClick={() => handleGenerateInviteLink(true)}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-60"
                >
                  <QrCode className="w-4 h-4 text-[#EA580C]" />
                  <span>Generate QR Code</span>
                </button>
              </div>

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
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-mono text-[11px] text-slate-700 truncate">{fullUrl}</p>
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
                              <QrCode className="w-3.5 h-3.5 text-[#EA580C]" />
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
            </div>
          </div>

          {/* QR Code Preview Box */}
          {qrInvite && (
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-5">
              <img
                src={qrInvite.dataUrl}
                alt={`Invite QR code for ${team.name}`}
                className="w-44 h-44 rounded-xl bg-white p-2 border border-slate-200 shrink-0"
              />
              <div className="space-y-3 text-center sm:text-left min-w-0 flex-1">
                <div>
                  <h4 className="font-display text-base font-bold text-slate-900">
                    Scan to Join {team.name}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Players who scan this QR open the read-only team preview page where they can choose Join or Decline.
                  </p>
                  <p className="font-mono text-[11px] text-slate-500 truncate mt-1">
                    {qrInvite.fullUrl}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadQr}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShareQr}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#EA580C] text-white text-xs font-semibold"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Share QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrInvite(null)}
                    className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Pending Join Requests (Requires Approval) */}
          {rosterMgmt.pendingRequests.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Pending Join Requests ({rosterMgmt.pendingRequests.length})
                </h3>
                {isSquadFull && (
                  <span className="text-[11px] font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200">
                    Squad full ({currentSquadCount}/{maxSquadSize}) — remove a member to approve more
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {rosterMgmt.pendingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3 rounded-xl border border-amber-200 bg-amber-50/50 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <TeamAvatar name={req.name} logoUrl={req.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{req.name}</p>
                        <p className="text-[11px] text-slate-600 truncate">
                          {req.username ? `@${req.username}` : 'Player'}
                          {req.uniquePlayerId ? ` · ${req.uniquePlayerId}` : ''}
                        </p>
                        {req.requestMessage && (
                          <p className="text-[11px] text-slate-700 mt-1 line-clamp-2 italic">
                            &ldquo;{req.requestMessage}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isSquadFull}
                        onClick={() => handleMembershipAction(req.id, 'APPROVE')}
                        className="min-h-[34px] px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMembershipAction(req.id, 'REJECT')}
                        className="min-h-[34px] px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Direct User Invites (7-day expiry + Resend without duplicates) */}
          {rosterMgmt.activeInvites.filter((i) => i.inviteType === 'DIRECT_USER').length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Pending Direct Invitations ({rosterMgmt.activeInvites.filter((i) => i.inviteType === 'DIRECT_USER').length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {rosterMgmt.activeInvites
                  .filter((i) => i.inviteType === 'DIRECT_USER')
                  .map((inv) => (
                    <div
                      key={inv.id}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">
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
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 disabled:opacity-60"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>{resendBusyId === inv.id ? 'Sending...' : 'Resend'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRevokeInvite(inv.id)}
                          className="min-h-[34px] px-2 rounded-lg text-red-600 hover:bg-red-50"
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

          {/* Governance Quick Toggles (Activity Log & Blocked Users) */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowActivityPanel((v) => !v)}
              className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold border ${
                showActivityPanel
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Team Activity Log</span>
            </button>
            <button
              type="button"
              onClick={() => setShowBlocksPanel((v) => !v)}
              className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold border ${
                showBlocksPanel
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Blocked Users ({rosterMgmt.blockedCount ?? blockedUsers.length})</span>
            </button>
          </div>

          {showActivityPanel && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Recent Team Activity
              </h4>
              {activityItems.length === 0 ? (
                <p className="text-xs text-slate-500">No recorded governance actions yet.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {activityItems.map((act) => (
                    <div
                      key={act.id}
                      className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900">{act.actorName}</span>{' '}
                        <span className="text-slate-600">
                          {act.actionType.replace(/_/g, ' ').toLowerCase()}
                        </span>
                        {act.targetName ? (
                          <span className="font-semibold text-slate-900"> · {act.targetName}</span>
                        ) : null}
                        {act.reason ? (
                          <p className="text-[11px] text-slate-500 italic mt-0.5">
                            Reason: {act.reason}
                          </p>
                        ) : null}
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {new Date(act.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {showBlocksPanel && (
            <div className="p-4 rounded-xl bg-red-50/50 border border-red-200 space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wide text-red-900">
                Blocked Users
              </h4>
              {blockedUsers.length === 0 ? (
                <p className="text-xs text-slate-600">No users are currently blocked from this team.</p>
              ) : (
                <div className="space-y-2">
                  {blockedUsers.map((b) => (
                    <div
                      key={b.id}
                      className="p-2.5 rounded-lg bg-white border border-red-200 flex items-center justify-between gap-2 text-xs"
                    >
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
              className="bg-white border border-slate-200 rounded-xl p-4 text-center"
            >
              <p className="text-xs text-slate-500">{stat.label}</p>
              <p className="font-mono text-2xl font-bold text-slate-900 mt-1 tabular-nums">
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

      {/* Connected Squad Accounts (Common Team Membership) */}
      {connectedMembers.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#EA580C]" />
            <h2 className="font-display text-xl font-bold text-slate-900">
              Connected Squad Members ({connectedMembers.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {connectedMembers.map((m) => (
              <div
                key={m.id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3"
              >
                <Link
                  to={m.username ? `/u/${m.username}` : `/users/${m.userId}`}
                  className="flex items-center gap-3 min-w-0 flex-1"
                >
                  <TeamAvatar name={m.name} logoUrl={m.avatarUrl} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold text-slate-900 truncate hover:text-[#EA580C]">
                        {m.name}
                      </p>
                      {m.isVerifiedPlayer && (
                        <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      {m.roleInTeam}
                      {m.username ? ` · @${m.username}` : ''}
                    </p>
                  </div>
                </Link>
                {rosterMgmt?.isCaptainOrManager && !m.isCreator && (
                  <div className="flex items-center gap-1 shrink-0">
                    <select
                      aria-label={`Role for ${m.name}`}
                      disabled={roleBusyId === m.id}
                      value={m.roleInTeam}
                      onChange={(e) => handleRoleChange(m.id, e.target.value as TeamRoleInTeam)}
                      className="min-h-[30px] px-1.5 text-[11px] bg-slate-50 border border-slate-300 rounded-md font-semibold text-slate-700"
                    >
                      <option value="PLAYER">Player</option>
                      <option value="COACH">Coach</option>
                      <option value="MANAGER">Manager</option>
                      <option value="VICE_CAPTAIN">Vice Capt</option>
                      <option value="OTHER_MANAGEMENT">Other Mgmt</option>
                      <option value="CAPTAIN">Captain</option>
                    </select>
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
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 shrink-0"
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
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-700 hover:bg-amber-50 shrink-0"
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
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                          title="Remove from squad"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Official Squad Roster (Supports Manual Add/Edit/Remove + Auto-sync from Lineup) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <Users className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                Squad Roster ({players.length})
              </h2>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {currentSquadCount}/{maxSquadSize} filled · Add extra members or full squad manually
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {shareSquadPlayers.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShareCardMode('squad');
                  setShareCardOpen(true);
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition"
              >
                <Share2 className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>Share Card</span>
              </button>
            )}
            {canManageSquad && (
              <button
                type="button"
                disabled={isSquadFull}
                onClick={openAddSquadPlayerModal}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isSquadFull ? 'Squad Full' : 'Add Player'}</span>
              </button>
            )}
          </div>
        </div>

        {players.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200 text-slate-400 flex items-center justify-center mx-auto">
              <Users className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-900">No squad players yet</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Add players manually with name, optional position, jersey number &amp; photo — or save your Starting Lineup above to populate automatically.
              </p>
            </div>
            {canManageSquad && (
              <button
                type="button"
                onClick={openAddSquadPlayerModal}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add First Player</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {players.map((p) => {
              const badge =
                lineupBadgeByPlayerId.get(p.id) ||
                lineupBadgeByName.get(p.name.trim().toLowerCase());
              return (
                <div
                  key={p.id}
                  className="group relative bg-slate-50/70 hover:bg-white border border-slate-200 hover:border-[#EA580C]/40 rounded-2xl p-3.5 flex items-center gap-3 transition-all shadow-2xs hover:shadow-sm"
                >
                  <Link
                    to={`/players/${p.id}`}
                    className="flex items-center gap-3 min-w-0 flex-1"
                  >
                    <div className="relative shrink-0">
                      <TeamAvatar name={p.name} logoUrl={p.avatarUrl} />
                      {p.jerseyNumber !== null && p.jerseyNumber !== undefined && (
                        <span className="absolute -bottom-1 -right-1.5 px-1.5 py-0.2 rounded-full bg-slate-900 text-orange-300 border border-white text-[9px] font-mono font-bold tabular-nums leading-tight">
                          #{p.jerseyNumber}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="font-bold text-sm text-slate-900 truncate group-hover:text-[#EA580C] transition-colors">
                          {p.name}
                        </p>
                        {p.isVerified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                        {badge?.isCaptain && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-500 text-white text-[9px] font-black shrink-0">
                            C
                          </span>
                        )}
                        {badge?.isKeeper && !badge?.isCaptain && (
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
                          className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition"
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
                          className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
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
        )}
      </section>

      {/* Upcoming Fixtures */}
      {fixtures.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-600" />
            <h2 className="font-display text-xl font-bold text-slate-900">
              Scheduled Fixtures ({fixtures.length})
            </h2>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {fixtures.map((fx) => {
              const linkedStreamId =
                typeof fx.liveStreamId === 'object' && fx.liveStreamId
                  ? (fx.liveStreamId as any)._id || (fx.liveStreamId as any).id
                  : fx.liveStreamId;
              return (
                <div key={fx.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 text-sm truncate">
                      {fx.teamAName || 'TBD'} vs {fx.teamBName || 'TBD'}
                    </p>
                    <p className="text-slate-500 mt-0.5">
                      {fx.roundName || `Round ${fx.roundNumber}`}
                      {fx.scheduledAt ? ` · ${new Date(fx.scheduledAt).toLocaleString()}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                      {fx.status}
                    </span>
                    {linkedStreamId && (
                      <Link
                        to={`/live/${linkedStreamId}`}
                        className="px-2.5 py-1 rounded bg-slate-900 text-white font-semibold hover:bg-slate-800"
                      >
                        Match Center
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Team Broadcasts */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-emerald-600" />
          <h2 className="font-display text-xl font-bold text-slate-900">
            Matches &amp; Broadcasts ({streams.length})
          </h2>
        </div>
        {streams.length === 0 ? (
          <div className="p-6 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
            No live or archived broadcasts linked to this team yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {streams.map((s) => (
              <StreamCard key={s.id} stream={s} to={`/live/${s.id}`} />
            ))}
          </div>
        )}
      </section>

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

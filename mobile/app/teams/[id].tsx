import { useCallback, useEffect, useMemo, useState } from 'react';
import { TeamMatchOpsSection } from '../../src/components/teams/TeamMatchOpsSection';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import {
  Archive,
  BadgeCheck,
  Bookmark,
  Calendar,
  Copy,
  Crown,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Radio,
  RotateCcw,
  Share2,
  Shield,
  ShieldCheck,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import {
  TeamLineupSlot,
  TeamPlayerItem,
  teamsApi,
} from '../../src/services/teamsApi';
import { extractApiError } from '../../src/api/client';
import { getSocketClient, retainFeedRoom } from '../../src/socket/client';
import { COLORS } from '../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../src/theme/themedPalette';
import {
  formatCompactCount,
  formatMatchTime,
  getHeroScoreParts,
} from '../../src/utils/formatters';
import { openLocationInMaps } from '../../src/utils/mapLink';
import {
  getMatchStatusStyle,
  resolveMatchStatus,
} from '../../src/utils/matchStatus';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';
import { ImageCropUploadButtons } from '../../src/components/common/ImageCropUploadButton';
import { TeamShareCardModal } from '../../src/components/teams/TeamShareCardModal';
import { LineupEditorModal } from '../../src/components/teams/LineupEditorModal';
import { LiveStreamData } from '../../src/types/models';

type DetailTab = 'squad' | 'lineup' | 'matches';

const ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || '').trim().replace(/\/+$/, '');

export default function TeamDetailScreen() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const teamId = String(id || '').trim();
  const { user, setUser } = useAuth();
  const { colors, isDark } = useTheme();
  const qc = useQueryClient();

  const [tab, setTab] = useState<DetailTab>('squad');
  const [refreshing, setRefreshing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [joinMessage, setJoinMessage] = useState('');
  const [joinBusy, setJoinBusy] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [leaveBusy, setLeaveBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [playerModalOpen, setPlayerModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<TeamPlayerItem | null>(null);
  const [playerDraft, setPlayerDraft] = useState({
    name: '',
    position: '',
    jerseyNumber: '',
    avatarUrl: '',
    avatarPublicId: '',
  });
  const [savingPlayer, setSavingPlayer] = useState(false);
  const [logoModalOpen, setLogoModalOpen] = useState(false);
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [lineupEditorOpen, setLineupEditorOpen] = useState(false);
  const [teamActionBusy, setTeamActionBusy] = useState(false);
  const [deleteTeamConfirmOpen, setDeleteTeamConfirmOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: ['teams', 'detail', teamId, user?.id || 'guest'],
    queryFn: () => teamsApi.getTeamProfile(teamId),
    enabled: Boolean(teamId),
    staleTime: 25_000,
  });

  const myTeamsQuery = useQuery({
    queryKey: ['teams', 'my', user?.id || 'guest'],
    queryFn: () => teamsApi.getMyTeams(),
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  const { refetch: refetchDetail } = detailQuery;
  const { refetch: refetchMyTeams } = myTeamsQuery;

  useEffect(() => {
    const socket = getSocketClient();
    const release = retainFeedRoom();
    const onUpdate = () => {
      void refetchDetail();
    };
    socket.on('stream:updated', onUpdate);
    socket.on('stream:status', onUpdate);
    socket.on('score:updated', onUpdate);
    return () => {
      release();
      socket.off('stream:updated', onUpdate);
      socket.off('stream:status', onUpdate);
      socket.off('score:updated', onUpdate);
    };
  }, [refetchDetail]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setBanner(null);
    try {
      await Promise.all([
        refetchDetail(),
        ...(user ? [refetchMyTeams()] : []),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchDetail, refetchMyTeams, user]);

  const team = detailQuery.data?.team ?? null;
  const players = detailQuery.data?.players ?? [];
  const streams = detailQuery.data?.streams ?? [];
  const fixtures = detailQuery.data?.fixtures ?? [];
  const record = detailQuery.data?.record ?? { played: 0, won: 0, lost: 0, drawn: 0 };

  const myMembership = useMemo(
    () => (user ? myTeamsQuery.data?.teams.find((t) => t.id === teamId) ?? null : null),
    [myTeamsQuery.data?.teams, teamId, user]
  );

  const canManageTeam = useMemo(() => {
    const role = String(myMembership?.myRoleInTeam || '').toUpperCase();
    return ['CAPTAIN', 'VICE_CAPTAIN', 'MANAGER', 'OWNER', 'COACH'].includes(role);
  }, [myMembership?.myRoleInTeam]);

  const isFollowed = useMemo(
    () => Boolean(team && user?.followedTeamIds?.includes(team.id)),
    [team, user?.followedTeamIds]
  );

  const lineupRows = useMemo(() => {
    const slots = team?.startingLineup?.slots || [];
    if (!slots.length) return [];
    const byRow = new Map<number, TeamLineupSlot[]>();
    for (const s of slots) {
      const r = Number(s.row ?? 0);
      const list = byRow.get(r) || [];
      list.push(s);
      byRow.set(r, list);
    }
    return Array.from(byRow.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([rowNum, rowSlots]) => ({
        rowNum,
        slots: rowSlots.sort((a, b) => Number(a.col ?? 0) - Number(b.col ?? 0)),
      }));
  }, [team?.startingLineup?.slots]);

  const handleShare = () => {
    if (!team) return;
    setShareCardOpen(true);
  };

  const handleCopyLink = async () => {
    if (!team) return;
    const url = `${ORIGIN_BASE || 'https://maidanlive.app'}/teams/${encodeURIComponent(team.id)}`;
    try {
      await Clipboard.setStringAsync(url);
      setBanner({ type: 'ok', text: 'Team link copied!' });
    } catch {
      setBanner({ type: 'err', text: 'Could not copy team link.' });
    }
  };

  const handleArchiveToggle = async () => {
    if (!team || teamActionBusy) return;
    setTeamActionBusy(true);
    setBanner(null);
    try {
      if (team.status === 'ARCHIVED') {
        await teamsApi.unarchiveTeam(team.id);
        setBanner({ type: 'ok', text: `${team.name} restored to active teams.` });
      } else {
        await teamsApi.archiveTeam(team.id);
        setBanner({ type: 'ok', text: `${team.name} moved to Archived Teams in Profile.` });
      }
      await Promise.all([refetchDetail(), refetchMyTeams()]);
      await qc.invalidateQueries({ queryKey: ['teams'] });
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Unable to update team archive status.') });
    } finally {
      setTeamActionBusy(false);
    }
  };

  const handleDeleteTeam = async () => {
    if (!team || teamActionBusy) return;
    setTeamActionBusy(true);
    setBanner(null);
    try {
      await teamsApi.deleteTeam(team.id);
      setDeleteTeamConfirmOpen(false);
      setBanner({
        type: 'ok',
        text: 'Team moved to Deleted Teams (restorable for 7 days from Profile).',
      });
      await Promise.all([refetchDetail(), refetchMyTeams()]);
      await qc.invalidateQueries({ queryKey: ['teams'] });
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Failed to delete team.') });
    } finally {
      setTeamActionBusy(false);
    }
  };

  const handleRestoreTeam = async () => {
    if (!team || teamActionBusy) return;
    setTeamActionBusy(true);
    setBanner(null);
    try {
      await teamsApi.restoreTeam(team.id);
      setBanner({ type: 'ok', text: `${team.name} restored successfully.` });
      await Promise.all([refetchDetail(), refetchMyTeams()]);
      await qc.invalidateQueries({ queryKey: ['teams'] });
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Failed to restore team.') });
    } finally {
      setTeamActionBusy(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!team) return;
    if (!user) {
      router.push('/login');
      return;
    }
    if (followBusy) return;

    const prevIds = user.followedTeamIds || [];
    const nextIds = isFollowed
      ? prevIds.filter((x) => x !== team.id)
      : Array.from(new Set([...prevIds, team.id]));
    setFollowBusy(true);
    setBanner(null);
    setUser({ ...user, followedTeamIds: nextIds });
    try {
      const res = isFollowed
        ? await teamsApi.unfollowTeam(team.id)
        : await teamsApi.followTeam(team.id);
      setUser({ ...user, followedTeamIds: res.followedTeamIds });
      void refetchDetail();
      void qc.invalidateQueries({ queryKey: ['teams', 'list'] });
    } catch (err) {
      setUser({ ...user, followedTeamIds: prevIds });
      setBanner({ type: 'err', text: extractApiError(err, 'Unable to update follow status.') });
    } finally {
      setFollowBusy(false);
    }
  };

  const handleRequestJoin = async () => {
    if (!team) return;
    if (!user) {
      setJoinModalOpen(false);
      router.push('/login');
      return;
    }
    setJoinBusy(true);
    setBanner(null);
    try {
      const res = await teamsApi.requestToJoinTeam(team.id, joinMessage);
      setJoinModalOpen(false);
      setJoinMessage('');
      setBanner({ type: 'ok', text: res.message || 'Join request sent to the team captain.' });
      void refetchMyTeams();
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Could not send join request.') });
    } finally {
      setJoinBusy(false);
    }
  };

  const handleLeaveTeam = async () => {
    if (!team) return;
    setLeaveBusy(true);
    setBanner(null);
    try {
      await teamsApi.leaveTeam(team.id);
      setLeaveConfirmOpen(false);
      setBanner({ type: 'ok', text: `You left ${team.name}.` });
      await Promise.all([
        refetchMyTeams(),
        refetchDetail(),
        qc.invalidateQueries({ queryKey: ['teams', 'list'] }),
      ]);
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Could not leave team.') });
    } finally {
      setLeaveBusy(false);
    }
  };

  const openAddPlayer = () => {
    setEditingPlayer(null);
    setPlayerDraft({ name: '', position: '', jerseyNumber: '', avatarUrl: '', avatarPublicId: '' });
    setPlayerModalOpen(true);
  };

  const openEditPlayer = (p: TeamPlayerItem) => {
    setEditingPlayer(p);
    setPlayerDraft({
      name: p.name || '',
      position: p.position || p.role || '',
      jerseyNumber: typeof p.jerseyNumber === 'number' ? String(p.jerseyNumber) : '',
      avatarUrl: p.avatarUrl || '',
      avatarPublicId: '',
    });
    setPlayerModalOpen(true);
  };

  const handleSaveSquadPlayer = async () => {
    if (!team) return;
    const trimmed = playerDraft.name.trim();
    if (trimmed.length < 2) {
      setBanner({ type: 'err', text: 'Enter a valid player name (min 2 chars).' });
      return;
    }
    const jrRaw = playerDraft.jerseyNumber.trim();
    const parsedJersey = jrRaw !== '' ? Number(jrRaw) : null;
    if (parsedJersey !== null && (!Number.isFinite(parsedJersey) || parsedJersey < 0 || parsedJersey > 999)) {
      setBanner({ type: 'err', text: 'Jersey number must be between 0 and 999.' });
      return;
    }
    setSavingPlayer(true);
    setBanner(null);
    try {
      const payload = {
        name: trimmed,
        position: playerDraft.position.trim() || undefined,
        jerseyNumber: parsedJersey !== null ? Math.floor(parsedJersey) : null,
        avatarUrl: playerDraft.avatarUrl || undefined,
        avatarPublicId: playerDraft.avatarPublicId || undefined,
      };
      if (editingPlayer?.id) {
        await teamsApi.updateSquadPlayer(team.id, editingPlayer.id, payload);
        setBanner({ type: 'ok', text: `${trimmed} updated in squad.` });
      } else {
        await teamsApi.addSquadPlayer(team.id, payload);
        setBanner({ type: 'ok', text: `${trimmed} added to squad.` });
      }
      setPlayerModalOpen(false);
      await refetchDetail();
      void qc.invalidateQueries({ queryKey: ['teams', 'list'] });
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Could not save squad player.') });
    } finally {
      setSavingPlayer(false);
    }
  };

  const tourName =
    team && typeof team.tournamentId === 'object' && team.tournamentId
      ? team.tournamentId.name || ''
      : '';
  const verified = Boolean(team && (team.tournamentId || team.hasStartingLineup));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: team?.name || 'Team',
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          headerTitleStyle: { color: colors.text, fontWeight: '800' },
          headerRight: () => (
            <Pressable onPress={() => void handleShare()} hitSlop={10}>
              <Share2 size={18} color={colors.text} />
            </Pressable>
          ),
        }}
      />

      {detailQuery.isPending && !team ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={COLORS.brand} />
          <Text style={styles.mutedText}>Loading team profile...</Text>
        </View>
      ) : detailQuery.isError && !team ? (
        <View style={styles.center}>
          <Shield size={28} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>Could not load team</Text>
          <Text style={styles.mutedText}>
            {extractApiError(detailQuery.error, 'Unable to load team profile.')}
          </Text>
          <Pressable onPress={() => void refetchDetail()} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : !team ? (
        <View style={styles.center}>
          <Shield size={28} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>Team not found</Text>
          <Pressable onPress={() => router.back()} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Go Back</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.brand}
              colors={[COLORS.brand]}
              progressBackgroundColor={COLORS.surface}
            />
          }
        >
          {banner ? (
            <View
              style={[
                styles.banner,
                banner.type === 'ok' ? styles.bannerOk : styles.bannerErr,
              ]}
            >
              <Text style={styles.bannerText}>{banner.text}</Text>
              <Pressable onPress={() => setBanner(null)} hitSlop={8}>
                <X size={15} color={COLORS.textPrimary} />
              </Pressable>
            </View>
          ) : null}

          {/* Hero Card */}
          <View style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.heroRow}>
              <Pressable
                disabled={!canManageTeam}
                onPress={() => setLogoModalOpen(true)}
                style={{ position: 'relative' }}
              >
                <TeamAvatar name={team.name} logoUrl={team.logoUrl} size={66} />
                {canManageTeam ? (
                  <View
                    style={[
                      styles.avatarEditBadge,
                      { backgroundColor: colors.brand, borderColor: colors.surface },
                    ]}
                  >
                    <Pencil size={11} color={colors.white} />
                  </View>
                ) : null}
              </Pressable>
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <View style={styles.nameLine}>
                  <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={2}>
                    {team.name}
                  </Text>
                  {verified ? <BadgeCheck size={17} color={colors.brand} /> : null}
                </View>
                <Text style={styles.subLine} numberOfLines={1}>
                  {[team.sportType, team.shortName].filter(Boolean).join(' · ')}
                </Text>
                <View style={styles.metaLine}>
                  {team.city ? (
                    <Pressable
                      onPress={() => void openLocationInMaps(team.city!)}
                      style={styles.inlineMeta}
                      hitSlop={6}
                    >
                      <MapPin size={12} color={COLORS.textMuted} />
                      <Text style={[styles.metaText, { textDecorationLine: 'underline' }]}>
                        {team.city}
                      </Text>
                    </Pressable>
                  ) : null}
                  {team.captainName ? (
                    <View style={styles.inlineMeta}>
                      <Crown size={12} color={COLORS.amber} />
                      <Text style={styles.metaText}>Capt. {team.captainName}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>

            {tourName ? (
              <View style={styles.tourPill}>
                <Trophy size={13} color={COLORS.brand} />
                <Text style={styles.tourPillText} numberOfLines={1}>
                  {tourName}
                </Text>
              </View>
            ) : null}

            {team.bio ? <Text style={styles.bioText}>{team.bio}</Text> : null}

            {team.recruitingOpen ? (
              <View style={styles.recruitBox}>
                <View style={styles.recruitTitleRow}>
                  <ShieldCheck size={14} color={COLORS.emerald} />
                  <Text style={styles.recruitTitle}>Open for Trials</Text>
                </View>
                {team.recruitingNote ? (
                  <Text style={styles.recruitNote}>{team.recruitingNote}</Text>
                ) : null}
                {team.recruitingRoles?.length ? (
                  <View style={styles.rolesWrap}>
                    {team.recruitingRoles.map((r) => (
                      <View key={r} style={styles.roleChip}>
                        <Text style={styles.roleChipText}>{r}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* Record Strip */}
            <View style={styles.recordGrid}>
              <RecordCell label="Played" value={record.played} />
              <RecordCell label="Won" value={record.won} accent={COLORS.emerald} />
              <RecordCell label="Lost" value={record.lost} accent={COLORS.live} />
              <RecordCell label="Drawn" value={record.drawn} />
              <RecordCell
                label="Fans"
                value={formatCompactCount(team.followersCount ?? 0)}
              />
            </View>

            {/* Primary Actions */}
            <View style={styles.actionsRow}>
              <Pressable
                onPress={() => void handleFollowToggle()}
                disabled={followBusy}
                style={[
                  styles.followBtn,
                  isFollowed && styles.followBtnActive,
                ]}
              >
                <Bookmark
                  size={15}
                  color={isFollowed ? COLORS.brand : COLORS.textPrimary}
                  fill={isFollowed ? COLORS.brand : 'none'}
                />
                <Text
                  style={[
                    styles.followBtnText,
                    isFollowed && { color: COLORS.brand },
                  ]}
                >
                  {isFollowed ? 'Following' : 'Follow'}
                </Text>
              </Pressable>

              {myMembership ? (
                <Pressable
                  onPress={() => setLeaveConfirmOpen(true)}
                  style={styles.leaveBtn}
                >
                  <LogOut size={15} color={COLORS.live} />
                  <Text style={styles.leaveBtnText}>
                    {myMembership.myRoleInTeam
                      ? `Member · Leave`
                      : 'Leave Team'}
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => {
                    if (!user) {
                      router.push('/login');
                      return;
                    }
                    setJoinModalOpen(true);
                  }}
                  style={[styles.primaryBtn, { flex: 1, marginTop: 0 }]}
                >
                  <UserPlus size={15} color={COLORS.white} />
                  <Text style={styles.primaryBtnText}>Request to Join</Text>
                </Pressable>
              )}
            </View>

            {/* Quick Team Card, Copy, Archive & 7-day Soft Delete Controls */}
            <View style={[styles.actionsRow, { marginTop: 8, flexWrap: 'wrap' }]}>
              <Pressable
                onPress={handleShare}
                style={[styles.followBtn, { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder }]}
              >
                <Share2 size={14} color={COLORS.brand} />
                <Text style={[styles.followBtnText, { color: COLORS.brand }]}>Share Card</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleCopyLink()}
                style={[styles.followBtn, { flex: 0, paddingHorizontal: 12 }]}
                accessibilityLabel="Copy team link"
              >
                <Copy size={14} color={COLORS.textPrimary} />
              </Pressable>
              {canManageTeam ? (
                <>
                  <Pressable
                    onPress={() => setLogoModalOpen(true)}
                    style={[styles.followBtn, { flex: 0, paddingHorizontal: 12 }]}
                    accessibilityLabel="Edit team"
                  >
                    <Pencil size={14} color={COLORS.textPrimary} />
                  </Pressable>
                  {team.status === 'DELETED' ? (
                    <Pressable
                      onPress={() => void handleRestoreTeam()}
                      disabled={teamActionBusy}
                      style={[styles.followBtn, { borderColor: COLORS.emerald }]}
                    >
                      <RotateCcw size={14} color={COLORS.emerald} />
                      <Text style={[styles.followBtnText, { color: COLORS.emerald }]}>Restore</Text>
                    </Pressable>
                  ) : (
                    <>
                      <Pressable
                        onPress={() => void handleArchiveToggle()}
                        disabled={teamActionBusy}
                        style={[styles.followBtn, { flex: 0, paddingHorizontal: 12 }]}
                      >
                        <Archive size={14} color={COLORS.textPrimary} />
                        <Text style={styles.followBtnText}>
                          {team.status === 'ARCHIVED' ? 'Unarchive' : 'Archive'}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setDeleteTeamConfirmOpen(true)}
                        style={[styles.leaveBtn, { flex: 0, paddingHorizontal: 12 }]}
                        accessibilityLabel="Delete team"
                      >
                        <Trash2 size={14} color={COLORS.live} />
                      </Pressable>
                    </>
                  )}
                </>
              ) : null}
            </View>

            {deleteTeamConfirmOpen ? (
              <View style={styles.confirmBox}>
                <Text style={styles.confirmText}>
                  Delete {team.name}? It will remain restorable in Deleted Teams for 7 days.
                </Text>
                <View style={styles.actionsRow}>
                  <Pressable
                    onPress={() => setDeleteTeamConfirmOpen(false)}
                    style={[styles.followBtn, { flex: 1 }]}
                  >
                    <Text style={styles.followBtnText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handleDeleteTeam()}
                    disabled={teamActionBusy}
                    style={[styles.leaveBtn, { flex: 1 }]}
                  >
                    {teamActionBusy ? (
                      <ActivityIndicator size="small" color={COLORS.live} />
                    ) : (
                      <Text style={styles.leaveBtnText}>Delete (7 Days)</Text>
                    )}
                  </Pressable>
                </View>
              </View>
            ) : null}

            {leaveConfirmOpen ? (
              <View style={styles.confirmBox}>
                <Text style={styles.confirmText}>
                  Are you sure you want to leave {team.name}?
                </Text>
                <View style={styles.actionsRow}>
                  <Pressable
                    onPress={() => setLeaveConfirmOpen(false)}
                    style={[styles.followBtn, { flex: 1 }]}
                  >
                    <Text style={styles.followBtnText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handleLeaveTeam()}
                    disabled={leaveBusy}
                    style={[styles.leaveBtn, { flex: 1 }]}
                  >
                    {leaveBusy ? (
                      <ActivityIndicator size="small" color={COLORS.live} />
                    ) : (
                      <Text style={styles.leaveBtnText}>Confirm Leave</Text>
                    )}
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>

          {/* Underline Tabs */}
          <View style={styles.tabsBar}>
            {(
              [
                { id: 'squad', label: `Squad (${players.length})` },
                {
                  id: 'lineup',
                  label: `Lineup${team.startingLineup?.slots?.length ? ` (${team.startingLineup.slots.length})` : ''}`,
                },
                { id: 'matches', label: `Matches (${streams.length + fixtures.length})` },
              ] as const
            ).map((t) => {
              const active = tab === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setTab(t.id)}
                  style={[styles.tabBtn, active && styles.tabBtnActive]}
                >
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Tab Bodies */}
          {tab === 'squad' ? (
            <View style={{ gap: 9 }}>
              {canManageTeam ? (
                <Pressable
                  onPress={openAddPlayer}
                  style={[
                    styles.addPlayerBar,
                    { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder },
                  ]}
                >
                  <Plus size={16} color={colors.brand} />
                  <Text style={[styles.addPlayerBarText, { color: colors.brand }]}>
                    Add Squad Player (with Photo)
                  </Text>
                </Pressable>
              ) : null}
              {players.length === 0 ? (
                <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Users size={24} color={colors.muted} />
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>No players listed yet</Text>
                  <Text style={[styles.mutedText, { color: colors.muted }]}>
                    Once the captain adds squad members, they will appear here.
                  </Text>
                </View>
              ) : (
                players.map((p, idx) => (
                  <PlayerCard
                    key={p.id || p._id || `${p.name}-${idx}`}
                    player={p}
                    canEdit={canManageTeam}
                    onEdit={() => openEditPlayer(p)}
                  />
                ))
              )}
            </View>
          ) : tab === 'lineup' ? (
            lineupRows.length === 0 ? (
              <View style={styles.emptyBox}>
                <ShieldCheck size={24} color={COLORS.textMuted} />
                <Text style={styles.emptyTitle}>No starting lineup published</Text>
                <Text style={styles.mutedText}>
                  The captain has not published a match lineup yet.
                </Text>
                {canManageTeam ? (
                  <Pressable
                    onPress={() => setLineupEditorOpen(true)}
                    style={[styles.primaryBtn, { marginTop: 12, paddingHorizontal: 18, backgroundColor: colors.brand }]}
                  >
                    <Pencil size={14} color={colors.white} />
                    <Text style={{ color: colors.white, fontWeight: '700', fontSize: 13 }}>Build Lineup</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <View style={styles.lineupCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={styles.lineupHeading}>
                    {team.startingLineup?.formationLabel || 'Starting Lineup'}
                  </Text>
                  {canManageTeam ? (
                    <Pressable
                      onPress={() => setLineupEditorOpen(true)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.brandSoft }}
                    >
                      <Pencil size={12} color={colors.brand} />
                      <Text style={{ color: colors.brand, fontWeight: '700', fontSize: 12 }}>Edit</Text>
                    </Pressable>
                  ) : null}
                </View>
                {team.startingLineup?.updatedByName ? (
                  <Text style={styles.lineupSub}>
                    Updated by {team.startingLineup.updatedByName}
                  </Text>
                ) : null}
                <View style={{ gap: 10, marginTop: 8 }}>
                  {lineupRows.map((row) => (
                    <View key={row.rowNum} style={styles.lineupRow}>
                      {row.slots.map((slot) => (
                        <View key={slot.slotKey} style={styles.lineupSlot}>
                          <TeamAvatar
                            name={slot.playerName || '?'}
                            logoUrl={slot.avatarUrl}
                            size={34}
                          />
                          <Text style={styles.slotName} numberOfLines={1}>
                            {slot.playerName}
                          </Text>
                          <Text style={styles.slotPos} numberOfLines={1}>
                            {slot.positionLabel}
                            {slot.isCaptain ? ' (C)' : slot.isKeeper ? ' (WK)' : ''}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              </View>
            )
          ) : (
            <View style={{ gap: 10 }}>
              {streams.length === 0 && fixtures.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Radio size={24} color={COLORS.textMuted} />
                  <Text style={styles.emptyTitle}>No matches or fixtures yet</Text>
                  <Text style={styles.mutedText}>
                    Scheduled fixtures and live broadcasts for {team.name} will show up here.
                  </Text>
                </View>
              ) : (
                <>
                  {streams.map((s) => (
                    <TeamStreamCard key={s.id} stream={s} />
                  ))}
                  {fixtures.length > 0 ? (
                    <>
                      <Text style={styles.subHeading}>Fixtures</Text>
                      {fixtures.map((f, idx) => (
                        <Pressable
                          key={f.id || f._id || `fx-${idx}`}
                          disabled={!f.liveStreamId}
                          onPress={() => {
                            if (f.liveStreamId) router.push(`/match/${f.liveStreamId}`);
                          }}
                          style={styles.fixtureCard}
                        >
                          <View style={styles.fixtureTop}>
                            <View style={styles.inlineMeta}>
                              <Calendar size={12} color={COLORS.brand} />
                              <Text style={styles.fixtureDate}>
                                {formatMatchTime(f.scheduledAt)}
                              </Text>
                            </View>
                            {f.roundName ? (
                              <Text style={styles.fixtureRound}>{f.roundName}</Text>
                            ) : null}
                          </View>
                          <Text style={styles.fixtureTitle}>
                            {f.teamAName || 'TBA'} vs {f.teamBName || 'TBA'}
                          </Text>
                          {f.resultSummary ? (
                            <Text style={styles.fixtureResult}>{f.resultSummary}</Text>
                          ) : null}
                        </Pressable>
                      ))}
                    </>
                  ) : null}
                </>
              )}
            </View>
          )}
          <TeamMatchOpsSection
            teamId={teamId}
            isMember={Boolean(myMembership)}
            isLeader={canManageTeam}
          />
        </ScrollView>
      )}

      {/* Request to Join Modal */}
      <Modal
        visible={joinModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setJoinModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setJoinModalOpen(false)}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Request to Join</Text>
              <Pressable onPress={() => setJoinModalOpen(false)} hitSlop={10}>
                <X size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            <View style={{ padding: 18, gap: 12 }}>
              <Text style={styles.mutedTextLeft}>
                Send a short note to the captain of {team?.name || 'this team'} (position, experience, or availability).
              </Text>
              <TextInput
                value={joinMessage}
                onChangeText={setJoinMessage}
                placeholder="Hi captain, I play as an all-rounder..."
                placeholderTextColor={COLORS.textMuted}
                multiline
                maxLength={300}
                style={styles.modalInput}
              />
              <View style={styles.actionsRow}>
                <Pressable
                  onPress={() => setJoinModalOpen(false)}
                  style={[styles.followBtn, { flex: 1 }]}
                >
                  <Text style={styles.followBtnText}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleRequestJoin()}
                  disabled={joinBusy}
                  style={[styles.primaryBtn, { flex: 1, marginTop: 0 }]}
                >
                  {joinBusy ? (
                    <ActivityIndicator size="small" color={COLORS.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Send Request</Text>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
      {/* Team Logo Upload Modal */}
      <Modal
        visible={logoModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLogoModalOpen(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setLogoModalOpen(false)}
          />
          <View style={[styles.modalSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Update Team Logo</Text>
              <Pressable onPress={() => setLogoModalOpen(false)} hitSlop={10}>
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>
            <View style={{ padding: 18, alignItems: 'center', gap: 14 }}>
              <TeamAvatar name={team?.name || 'Team'} logoUrl={team?.logoUrl} size={86} />
              <ImageCropUploadButtons
                aspect={[1, 1]}
                target="community_avatar"
                onUploaded={async (res) => {
                  if (!team) return;
                  try {
                    await teamsApi.updateTeamDetails(team.id, { logoUrl: res.url });
                    setLogoModalOpen(false);
                    setBanner({ type: 'ok', text: 'Team logo updated!' });
                    await refetchDetail();
                    void qc.invalidateQueries({ queryKey: ['teams', 'list'] });
                    void qc.invalidateQueries({ queryKey: ['teams', 'my'] });
                  } catch (err) {
                    setBanner({ type: 'err', text: extractApiError(err, 'Failed to save team logo.') });
                  }
                }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Add / Edit Squad Player Modal */}
      <Modal
        visible={playerModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPlayerModalOpen(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setPlayerModalOpen(false)}
          />
          <View style={[styles.modalSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {editingPlayer ? 'Edit Squad Player' : 'Add Squad Player'}
              </Text>
              <Pressable onPress={() => setPlayerModalOpen(false)} hitSlop={10}>
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>
            <View style={{ padding: 18, gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <TeamAvatar
                  name={playerDraft.name || 'Player'}
                  logoUrl={playerDraft.avatarUrl || undefined}
                  size={56}
                />
                <View style={{ flex: 1 }}>
                  <ImageCropUploadButtons
                    label="Player Photo (with Crop)"
                    aspect={[1, 1]}
                    target="community_avatar"
                    compact
                    onUploaded={(res) =>
                      setPlayerDraft((d) => ({
                        ...d,
                        avatarUrl: res.url,
                        avatarPublicId: res.id || '',
                      }))
                    }
                  />
                </View>
              </View>
              <TextInput
                value={playerDraft.name}
                onChangeText={(v) => setPlayerDraft((d) => ({ ...d, name: v }))}
                placeholder="Player full name *"
                placeholderTextColor={colors.muted}
                style={[styles.singleInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  value={playerDraft.position}
                  onChangeText={(v) => setPlayerDraft((d) => ({ ...d, position: v }))}
                  placeholder="Role / Position"
                  placeholderTextColor={colors.muted}
                  style={[styles.singleInput, { flex: 1, backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                />
                <TextInput
                  value={playerDraft.jerseyNumber}
                  onChangeText={(v) => setPlayerDraft((d) => ({ ...d, jerseyNumber: v.replace(/[^\d]/g, '').slice(0, 3) }))}
                  placeholder="Jersey #"
                  placeholderTextColor={colors.muted}
                  keyboardType="number-pad"
                  style={[styles.singleInput, { width: 92, backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                />
              </View>
              <View style={styles.actionsRow}>
                <Pressable
                  onPress={() => setPlayerModalOpen(false)}
                  style={[styles.followBtn, { flex: 1, backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
                >
                  <Text style={[styles.followBtnText, { color: colors.text }]}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleSaveSquadPlayer()}
                  disabled={savingPlayer}
                  style={[styles.primaryBtn, { flex: 1, marginTop: 0, backgroundColor: colors.brand }]}
                >
                  {savingPlayer ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <Text style={[styles.primaryBtnText, { color: colors.white }]}>
                      {editingPlayer ? 'Save Changes' : 'Add Player'}
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
      <LineupEditorModal
        visible={lineupEditorOpen}
        teamId={teamId}
        initialFormation={team?.startingLineup?.formationLabel}
        initialSlots={team?.startingLineup?.slots || []}
        squad={players}
        onClose={() => setLineupEditorOpen(false)}
        onSaved={() => {
          void detailQuery.refetch();
        }}
      />
      <TeamShareCardModal
        visible={shareCardOpen}
        team={team ? {
          id: team.id,
          name: team.name,
          shortName: team.shortName,
          logoUrl: team.logoUrl,
          sportType: team.sportType,
          city: team.city,
          captainName: team.captainName,
          playerCount: players.length,
        } : null}
        record={record}
        onClose={() => setShareCardOpen(false)}
      />
    </SafeAreaView>
  );
}

function RecordCell({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent?: string;
}) {
  const styles = useScreenStyles();
  return (
    <View style={styles.recordCell}>
      <Text style={[styles.recordVal, accent ? { color: accent } : null]}>
        {value}
      </Text>
      <Text style={styles.recordLabel}>{label}</Text>
    </View>
  );
}

function PlayerCard({
  player,
  canEdit,
  onEdit,
}: {
  player: TeamPlayerItem;
  canEdit?: boolean;
  onEdit?: () => void;
}) {
  const styles = useScreenStyles();
  const { colors } = useTheme();
  const details = [
    player.position || player.role,
    player.battingStyle,
    player.bowlingStyle,
  ].filter(Boolean);

  return (
    <Pressable
      disabled={!player.id}
      onPress={() => {
        if (player.id) router.push(`/players/${player.id}`);
      }}
      style={[styles.playerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <TeamAvatar name={player.name} logoUrl={player.avatarUrl} size={44} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View style={styles.nameLine}>
          <Text style={[styles.playerName, { color: colors.text }]} numberOfLines={1}>
            {player.name}
          </Text>
          {player.isVerified ? <BadgeCheck size={14} color={colors.emerald} /> : null}
        </View>
        {details.length > 0 ? (
          <Text style={[styles.metaText, { color: colors.muted }]} numberOfLines={1}>
            {details.join(' · ')}
          </Text>
        ) : null}
      </View>
      {typeof player.jerseyNumber === 'number' ? (
        <View style={[styles.jerseyBox, { backgroundColor: colors.bg, borderColor: colors.border }]}>
          <Text style={[styles.jerseyText, { color: colors.brand }]}>#{player.jerseyNumber}</Text>
        </View>
      ) : null}
      {canEdit && onEdit ? (
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          hitSlop={8}
          style={[styles.editPlayerBtn, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
        >
          <Pencil size={13} color={colors.brand} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

function TeamStreamCard({ stream }: { stream: LiveStreamData }) {
  const styles = useScreenStyles();
  const status = resolveMatchStatus(stream, stream.score || null);
  const stStyle = getMatchStatusStyle(status);
  const score = getHeroScoreParts(stream);

  return (
    <Pressable
      onPress={() => router.push(`/match/${stream.id}`)}
      style={styles.streamCard}
    >
      <View style={styles.fixtureTop}>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: stStyle.bg, borderColor: stStyle.border },
          ]}
        >
          <Text style={[styles.statusBadgeText, { color: stStyle.text }]}>
            {stStyle.shortLabel}
          </Text>
        </View>
        <Text style={styles.fixtureDate}>
          {formatMatchTime(stream.matchDate || stream.startedAt || stream.createdAt)}
        </Text>
      </View>

      <View style={styles.scoreRow}>
        <Text style={styles.scoreTeam} numberOfLines={1}>
          {stream.teamAName}
        </Text>
        <Text style={styles.scoreVal}>
          {score.teamAText} - {score.teamBText}
        </Text>
        <Text style={[styles.scoreTeam, { textAlign: 'right' }]} numberOfLines={1}>
          {stream.teamBName}
        </Text>
      </View>

      {stream.score?.finalSummary ? (
        <Text style={styles.fixtureResult} numberOfLines={1}>
          {stream.score.finalSummary}
        </Text>
      ) : null}
    </Pressable>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  scrollContent: { padding: 16, paddingBottom: 36, gap: 12 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerOk: {
    backgroundColor: 'rgba(16,185,129,0.14)',
    borderColor: 'rgba(16,185,129,0.35)',
  },
  bannerErr: {
    backgroundColor: COLORS.liveSoft,
    borderColor: 'rgba(239,68,68,0.35)',
  },
  bannerText: { flex: 1, color: COLORS.textPrimary, fontSize: 12, fontWeight: '600' },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 15,
    gap: 12,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  teamName: { color: COLORS.textPrimary, fontSize: 19, fontWeight: '800', flexShrink: 1 },
  subLine: { color: COLORS.brand, fontSize: 12, fontWeight: '700' },
  metaLine: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 1 },
  inlineMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: COLORS.textSecondary, fontSize: 12 },
  tourPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.brandSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,107,0,0.35)',
  },
  tourPillText: { color: COLORS.brand, fontSize: 11, fontWeight: '700' },
  bioText: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19 },
  recruitBox: {
    backgroundColor: 'rgba(16,185,129,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.3)',
    borderRadius: 12,
    padding: 10,
    gap: 6,
  },
  recruitTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  recruitTitle: { color: COLORS.emerald, fontSize: 12, fontWeight: '800' },
  recruitNote: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 17 },
  rolesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  roleChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(16,185,129,0.16)',
  },
  roleChipText: { color: '#6EE7B7', fontSize: 10, fontWeight: '700' },
  recordGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  recordCell: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingVertical: 8,
    alignItems: 'center',
  },
  recordVal: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  recordLabel: { color: COLORS.textMuted, fontSize: 10, fontWeight: '600', marginTop: 1 },
  actionsRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  followBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  followBtnActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: COLORS.brand,
  },
  followBtnText: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '700' },
  leaveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
  },
  leaveBtnText: { color: COLORS.live, fontSize: 13, fontWeight: '700' },
  primaryBtn: {
    marginTop: 6,
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
  },
  primaryBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  confirmBox: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)',
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  confirmText: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  tabsBar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: { borderBottomColor: COLORS.brand },
  tabText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  tabTextActive: { color: COLORS.textPrimary },
  emptyBox: {
    paddingVertical: 30,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 7,
  },
  emptyTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '800', textAlign: 'center' },
  mutedText: { color: COLORS.textSecondary, fontSize: 12, textAlign: 'center', lineHeight: 18 },
  mutedTextLeft: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19 },
  playerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 11,
  },
  playerName: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '800', flexShrink: 1 },
  jerseyBox: {
    minWidth: 38,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  jerseyText: {
    color: COLORS.brand,
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  lineupCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    gap: 4,
  },
  lineupHeading: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '800' },
  lineupSub: { color: COLORS.textMuted, fontSize: 11 },
  lineupRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    gap: 8,
    backgroundColor: 'rgba(16,185,129,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.2)',
    borderRadius: 12,
    padding: 10,
  },
  lineupSlot: { width: 82, alignItems: 'center', gap: 3 },
  slotName: { color: COLORS.textPrimary, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  slotPos: { color: COLORS.emerald, fontSize: 9, fontWeight: '700', textAlign: 'center' },
  subHeading: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  streamCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  statusBadge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  statusBadgeText: { fontSize: 9, fontWeight: '800' },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  scoreTeam: { flex: 1, color: COLORS.textPrimary, fontSize: 13, fontWeight: '700' },
  scoreVal: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  fixtureCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    gap: 5,
  },
  fixtureTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  fixtureDate: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' },
  fixtureRound: { color: COLORS.brand, fontSize: 10, fontWeight: '800' },
  fixtureTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '800' },
  fixtureResult: { color: COLORS.emerald, fontSize: 12, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  modalTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '800' },
  modalInput: {
    height: 92,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textPrimary,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  avatarEditBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPlayerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  addPlayerBarText: {
    fontSize: 13,
    fontWeight: '800',
  },
  singleInput: {
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  editPlayerBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

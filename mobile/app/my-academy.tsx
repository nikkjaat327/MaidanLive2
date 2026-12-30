import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  History,
  Image as ImageIcon,
  LogIn,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { ImageCropUploadButtons } from '../src/components/common/ImageCropUploadButton';
import { extractApiError, getStoredToken, resolveApiMediaUrl } from '../src/api/client';
import { openLocationInMaps } from '../src/utils/mapLink';
import {
  academiesApi,
  type AcademyApprovalStatus,
  type AcademyConnectionHistoryItem,
  type AcademyConnectionRequestData,
  type AcademyData,
  type AcademyEnquiryMessage,
  type AcademyEnquiryThread,
  type AcademyMembershipItem,
  type AcademyPlayerLookupItem,
  type AcademyRole,
} from '../src/services/academiesApi';
import { getSocketClient } from '../src/socket/client';
import { TeamAvatar } from '../src/components/home/TeamAvatar';
import { COLORS } from '../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../src/theme/themedPalette';

type DashboardTab = 'academies' | 'connections' | 'enquiries';
type EnquiryFilter = 'ALL' | 'TRIALS' | 'GENERAL';
type AssignableRole = 'PLAYER' | 'COACH' | 'MANAGER';

const STATUS_META: Record<
  string,
  { label: string; bg: string; border: string; text: string }
> = {
  APPROVED: {
    label: 'Approved',
    bg: COLORS.emeraldSoft,
    border: 'rgba(16,185,129,0.45)',
    text: COLORS.emerald,
  },
  UNDER_REVIEW: {
    label: 'Under Review',
    bg: 'rgba(245,158,11,0.16)',
    border: 'rgba(245,158,11,0.45)',
    text: COLORS.amber,
  },
  PENDING_APPROVAL: {
    label: 'Pending Approval',
    bg: 'rgba(245,158,11,0.16)',
    border: 'rgba(245,158,11,0.45)',
    text: COLORS.amber,
  },
  VERIFICATION_PENDING: {
    label: 'Verification Pending',
    bg: 'rgba(245,158,11,0.16)',
    border: 'rgba(245,158,11,0.45)',
    text: COLORS.amber,
  },
  ADDITIONAL_INFO_REQUIRED: {
    label: 'Info Required',
    bg: COLORS.brandSoft,
    border: 'rgba(234,88,12,0.45)',
    text: COLORS.brand,
  },
  REJECTED: {
    label: 'Rejected',
    bg: COLORS.liveSoft,
    border: 'rgba(239,68,68,0.45)',
    text: COLORS.live,
  },
  SUSPENDED: {
    label: 'Suspended',
    bg: COLORS.liveSoft,
    border: 'rgba(239,68,68,0.45)',
    text: COLORS.live,
  },
};

function getStatusBadge(status: AcademyApprovalStatus | string) {
  return (
    STATUS_META[status] || {
      label: status.replace(/_/g, ' '),
      bg: COLORS.surfaceElevated,
      border: COLORS.borderStrong,
      text: COLORS.textSecondary,
    }
  );
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatThreadTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function MyAcademyDashboardScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const { user, loading: authLoading } = useAuth();
  const params = useLocalSearchParams<{
    tab?: string;
    academyId?: string;
    thread?: string;
  }>();

  const initialTab: DashboardTab =
    params.tab === 'enquiries'
      ? 'enquiries'
      : params.tab === 'connections'
        ? 'connections'
        : 'academies';

  const [tab, setTab] = useState<DashboardTab>(initialTab);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Owned academies & enquiries
  const [academies, setAcademies] = useState<AcademyData[]>([]);
  const [sentThreads, setSentThreads] = useState<AcademyEnquiryThread[]>([]);
  const [receivedThreads, setReceivedThreads] = useState<AcademyEnquiryThread[]>([]);
  const [totalUnread, setTotalUnread] = useState(0);
  const [enquiryFilter, setEnquiryFilter] = useState<EnquiryFilter>('ALL');
  const [togglingAdmissionId, setTogglingAdmissionId] = useState<string | null>(null);

  // Connections & Roster state
  const [selectedConnAcademyId, setSelectedConnAcademyId] = useState<string>(
    typeof params.academyId === 'string' ? params.academyId : ''
  );
  const [connLoading, setConnLoading] = useState(false);
  const [connRole, setConnRole] = useState<AcademyRole | null>(null);
  const [connPolicy, setConnPolicy] = useState<'SINGLE' | 'MULTIPLE'>('MULTIPLE');
  const [connMembers, setConnMembers] = useState<AcademyMembershipItem[]>([]);
  const [connIncoming, setConnIncoming] = useState<AcademyConnectionRequestData[]>([]);
  const [connOutgoing, setConnOutgoing] = useState<AcademyConnectionRequestData[]>([]);
  const [connHistory, setConnHistory] = useState<AcademyConnectionHistoryItem[]>([]);
  const [connActionBusy, setConnActionBusy] = useState(false);
  const [roleUpdatingUserId, setRoleUpdatingUserId] = useState<string | null>(null);

  // Invite player lookup state
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupResults, setLookupResults] = useState<AcademyPlayerLookupItem[]>([]);
  const [selectedInvitePlayer, setSelectedInvitePlayer] =
    useState<AcademyPlayerLookupItem | null>(null);
  const [inviteRole, setInviteRole] = useState<AssignableRole>('PLAYER');
  const [inviteMessage, setInviteMessage] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);

  // Reject / Remove modals
  const [rejectTarget, setRejectTarget] = useState<AcademyConnectionRequestData | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [removeTarget, setRemoveTarget] = useState<AcademyMembershipItem | null>(null);
  const [removeReason, setRemoveReason] = useState('');

  // Live enquiry thread modal state
  const [activeThread, setActiveThread] = useState<AcademyEnquiryThread | null>(null);
  const [threadModalOpen, setThreadModalOpen] = useState(false);
  const [threadMessages, setThreadMessages] = useState<AcademyEnquiryMessage[]>([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [replyInput, setReplyInput] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [trialBusy, setTrialBusy] = useState(false);
  const [rescheduleMode, setRescheduleMode] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlot, setRescheduleSlot] = useState('');
  const chatScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);

  const allThreads = useMemo(
    () =>
      [...receivedThreads, ...sentThreads].sort(
        (a, b) =>
          new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
      ),
    [receivedThreads, sentThreads]
  );

  const trialThreadsCount = useMemo(
    () => allThreads.filter((t) => t.enquiryKind === 'TRIAL_BOOKING').length,
    [allThreads]
  );

  const generalThreadsCount = useMemo(
    () => allThreads.filter((t) => t.enquiryKind !== 'TRIAL_BOOKING').length,
    [allThreads]
  );

  const visibleThreads = useMemo(() => {
    return allThreads.filter((t) => {
      if (enquiryFilter === 'TRIALS') return t.enquiryKind === 'TRIAL_BOOKING';
      if (enquiryFilter === 'GENERAL') return t.enquiryKind !== 'TRIAL_BOOKING';
      return true;
    });
  }, [allThreads, enquiryFilter]);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    setError(null);
    try {
      const [myList, enq] = await Promise.all([
        academiesApi.getMyAcademies(),
        academiesApi.listMyEnquiries(),
      ]);
      setAcademies(myList);
      setSentThreads(enq.sentThreads);
      setReceivedThreads(enq.receivedThreads);
      setTotalUnread(enq.totalUnread);
      setSelectedConnAcademyId((prev) => {
        if (prev && myList.some((a) => a.id === prev)) return prev;
        return myList[0]?.id || '';
      });
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your academies right now.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadConnections = useCallback(async (academyId: string) => {
    if (!academyId) {
      setConnMembers([]);
      setConnIncoming([]);
      setConnOutgoing([]);
      setConnHistory([]);
      setConnRole(null);
      return;
    }
    setConnLoading(true);
    try {
      const res = await academiesApi.getAcademyConnections(academyId);
      setConnRole(res.myRole);
      setConnPolicy(res.affiliationMode);
      setConnMembers(res.members);
      setConnIncoming(res.incomingRequests);
      setConnOutgoing(res.outgoingInvitations);
      setConnHistory(res.history);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load academy connections.'));
    } finally {
      setConnLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !user) return;
    void loadAll();
  }, [authLoading, user, loadAll]);

  useEffect(() => {
    if (!user || !selectedConnAcademyId) return;
    void loadConnections(selectedConnAcademyId);
  }, [user, selectedConnAcademyId, loadConnections]);

  const openThread = useCallback(
    async (thread: AcademyEnquiryThread) => {
      setActiveThread(thread);
      setThreadModalOpen(true);
      setThreadMessages([]);
      setRescheduleMode(false);
      setRescheduleDate(thread.trialBooking?.preferredDate || '');
      setRescheduleSlot(thread.trialBooking?.preferredSlot || '');
      setThreadLoading(true);
      setError(null);
      try {
        const res = await academiesApi.getEnquiryMessages(thread.id);
        setActiveThread(res.thread);
        setThreadMessages(res.messages);
        await academiesApi.markEnquiryRead(thread.id).catch(() => {});
        const isOwner = res.thread.academyOwnerUserId === user?.id;
        if (isOwner && res.thread.unreadForOwner > 0) {
          setTotalUnread((prev) => Math.max(0, prev - res.thread.unreadForOwner));
          setReceivedThreads((prev) =>
            prev.map((t) => (t.id === thread.id ? { ...t, unreadForOwner: 0 } : t))
          );
        } else if (!isOwner && res.thread.unreadForEnquirer > 0) {
          setTotalUnread((prev) => Math.max(0, prev - res.thread.unreadForEnquirer));
          setSentThreads((prev) =>
            prev.map((t) => (t.id === thread.id ? { ...t, unreadForEnquirer: 0 } : t))
          );
        }
        setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: false }), 80);
      } catch (err) {
        setError(extractApiError(err, 'Unable to open this enquiry thread.'));
      } finally {
        setThreadLoading(false);
      }
    },
    [user?.id]
  );

  // Auto-open thread if deep-linked with ?thread=<id>
  const autoOpenedThreadRef = useRef(false);
  useEffect(() => {
    if (autoOpenedThreadRef.current || !params.thread || allThreads.length === 0) return;
    const match = allThreads.find((t) => t.id === params.thread);
    if (match) {
      autoOpenedThreadRef.current = true;
      setTab('enquiries');
      void openThread(match);
    }
  }, [params.thread, allThreads, openThread]);

  // Real-time Socket.IO room join for active enquiry thread
  useEffect(() => {
    if (!user || !threadModalOpen || !activeThread?.id) return;
    const threadId = activeThread.id;
    const socket = getSocketClient();
    let disposed = false;

    const joinRoom = () => {
      void getStoredToken().then((token) => {
        if (disposed || !token) return;
        socket.emit('enquiry:join', { token, threadId });
      });
    };

    const onEnquiryMessage = (payload: {
      threadId?: string;
      message?: AcademyEnquiryMessage;
      thread?: AcademyEnquiryThread;
    }) => {
      if (disposed || !payload?.message) return;
      if (payload.threadId !== threadId && payload.thread?.id !== threadId) return;
      if (payload.thread) {
        setActiveThread(payload.thread);
        const updater = (prev: AcademyEnquiryThread[]) =>
          prev.map((t) => (t.id === payload.thread!.id ? payload.thread! : t));
        setReceivedThreads(updater);
        setSentThreads(updater);
      }
      setThreadMessages((prev) =>
        prev.some((m) => m.id === payload.message!.id) ? prev : [...prev, payload.message!]
      );
      if (payload.message.senderUserId !== user.id) {
        void academiesApi.markEnquiryRead(threadId).catch(() => {});
      }
      setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 80);
    };

    joinRoom();
    socket.on('connect', joinRoom);
    socket.on('enquiry:message', onEnquiryMessage);

    return () => {
      disposed = true;
      socket.off('connect', joinRoom);
      socket.off('enquiry:message', onEnquiryMessage);
      socket.emit('enquiry:leave', { threadId });
    };
  }, [user, threadModalOpen, activeThread?.id]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAll(true);
    if (selectedConnAcademyId) {
      await loadConnections(selectedConnAcademyId);
    }
  }, [loadAll, loadConnections, selectedConnAcademyId]);

  const handleToggleAdmission = async (academy: AcademyData) => {
    setTogglingAdmissionId(academy.id);
    setError(null);
    setSuccess(null);
    try {
      const next = !academy.admissionOpen;
      await academiesApi.toggleAdmission(academy.id, next);
      setAcademies((prev) =>
        prev.map((a) => (a.id === academy.id ? { ...a, admissionOpen: next } : a))
      );
      setSuccess(
        `Admissions marked ${next ? 'Open' : 'Closed'} for ${academy.name}.`
      );
    } catch (err) {
      setError(extractApiError(err, 'Unable to update admission status.'));
    } finally {
      setTogglingAdmissionId(null);
    }
  };

  const handleAcceptRequest = async (req: AcademyConnectionRequestData) => {
    setConnActionBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await academiesApi.respondToConnectionRequest(req.id, 'ACCEPT');
      setSuccess(`${req.playerName || 'Player'} joined the academy roster.`);
      await loadConnections(selectedConnAcademyId);
    } catch (err) {
      setError(extractApiError(err, 'Unable to accept connection request.'));
    } finally {
      setConnActionBusy(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    setConnActionBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await academiesApi.respondToConnectionRequest(
        rejectTarget.id,
        'REJECT',
        rejectReason.trim() || undefined
      );
      setSuccess(
        `Connection request from ${rejectTarget.playerName || 'player'} declined.`
      );
      setRejectTarget(null);
      setRejectReason('');
      await loadConnections(selectedConnAcademyId);
    } catch (err) {
      setError(extractApiError(err, 'Unable to reject request.'));
    } finally {
      setConnActionBusy(false);
    }
  };

  const handleCancelInvitation = async (req: AcademyConnectionRequestData) => {
    setConnActionBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await academiesApi.cancelConnectionRequest(req.id);
      setSuccess(`Invitation to ${req.playerName || 'player'} cancelled.`);
      await loadConnections(selectedConnAcademyId);
    } catch (err) {
      setError(extractApiError(err, 'Unable to cancel invitation.'));
    } finally {
      setConnActionBusy(false);
    }
  };

  const handleLookupPlayers = async () => {
    const q = lookupQuery.trim();
    if (q.length < 2) {
      setError('Enter at least 2 characters (name or Player ID) to search.');
      return;
    }
    setLookupBusy(true);
    setError(null);
    try {
      const players = await academiesApi.searchPlayersForAcademy(q);
      setLookupResults(players);
      if (players.length === 0) {
        setSuccess('No verified players matched your search.');
      } else {
        setSuccess(null);
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to search verified players.'));
    } finally {
      setLookupBusy(false);
    }
  };

  const handleSendInvite = async () => {
    if (!selectedConnAcademyId || !selectedInvitePlayer) return;
    setInviteBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await academiesApi.invitePlayerToAcademy(selectedConnAcademyId, {
        playerProfileId: selectedInvitePlayer.playerProfileId,
        userId: selectedInvitePlayer.userId,
        uniquePlayerId: selectedInvitePlayer.uniquePlayerId,
        requestedRole: inviteRole,
        message: inviteMessage.trim() || undefined,
      });
      setSuccess(
        `Invitation sent to ${selectedInvitePlayer.fullName} as ${inviteRole}.`
      );
      setSelectedInvitePlayer(null);
      setInviteMessage('');
      setInviteRole('PLAYER');
      setLookupResults([]);
      setLookupQuery('');
      await loadConnections(selectedConnAcademyId);
    } catch (err) {
      setError(extractApiError(err, 'Unable to send invitation.'));
    } finally {
      setInviteBusy(false);
    }
  };

  const handleRoleChange = async (
    member: AcademyMembershipItem,
    nextRole: AssignableRole
  ) => {
    if (!selectedConnAcademyId || !member.userId || member.roleInAcademy === nextRole) return;
    setRoleUpdatingUserId(member.userId);
    setError(null);
    setSuccess(null);
    try {
      await academiesApi.updateMemberRole(selectedConnAcademyId, member.userId, nextRole);
      setSuccess(`Updated ${member.fullName || 'member'} to ${nextRole}.`);
      await loadConnections(selectedConnAcademyId);
    } catch (err) {
      setError(extractApiError(err, 'Unable to update member role.'));
    } finally {
      setRoleUpdatingUserId(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget || !removeTarget.userId || removeReason.trim().length < 3) return;
    setConnActionBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await academiesApi.removeAcademyMember(
        selectedConnAcademyId,
        removeTarget.userId,
        removeReason.trim()
      );
      setSuccess(
        `${removeTarget.fullName || 'Member'} was removed. Match stats remain preserved.`
      );
      setRemoveTarget(null);
      setRemoveReason('');
      await loadConnections(selectedConnAcademyId);
    } catch (err) {
      setError(extractApiError(err, 'Unable to remove member.'));
    } finally {
      setConnActionBusy(false);
    }
  };

  const handleSendReply = async () => {
    if (!activeThread || !replyInput.trim()) return;
    const text = replyInput.trim();
    setSendingReply(true);
    setError(null);
    try {
      const res = await academiesApi.sendEnquiryMessage(activeThread.id, text);
      setReplyInput('');
      setActiveThread(res.thread);
      setThreadMessages((prev) =>
        prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
      );
      const updater = (prev: AcademyEnquiryThread[]) =>
        prev.map((t) => (t.id === res.thread.id ? res.thread : t));
      setReceivedThreads(updater);
      setSentThreads(updater);
      setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 80);
    } catch (err) {
      setError(extractApiError(err, 'Unable to send reply.'));
    } finally {
      setSendingReply(false);
    }
  };

  const handleUpdateTrialStatus = async (status: 'CONFIRMED' | 'RESCHEDULED') => {
    if (!activeThread) return;
    if (status === 'RESCHEDULED' && (!rescheduleDate.trim() || !rescheduleSlot.trim())) {
      setError('Enter both a suggested date (YYYY-MM-DD) and time slot.');
      return;
    }
    setTrialBusy(true);
    setError(null);
    try {
      const res = await academiesApi.updateTrialBookingStatus(activeThread.id, {
        status,
        preferredDate: status === 'RESCHEDULED' ? rescheduleDate.trim() : undefined,
        preferredSlot: status === 'RESCHEDULED' ? rescheduleSlot.trim() : undefined,
      });
      setActiveThread(res.thread);
      setThreadMessages((prev) =>
        prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
      );
      const updater = (prev: AcademyEnquiryThread[]) =>
        prev.map((t) => (t.id === res.thread.id ? res.thread : t));
      setReceivedThreads(updater);
      setSentThreads(updater);
      setRescheduleMode(false);
      setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 80);
    } catch (err) {
      setError(extractApiError(err, 'Unable to update trial status.'));
    } finally {
      setTrialBusy(false);
    }
  };

  if (authLoading) {
    return (
      <SafeAreaView style={styles.center} edges={['bottom']}>
        <Stack.Screen options={{ title: 'My Academy' }} />
        <ActivityIndicator size="small" color={COLORS.brand} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.center} edges={['bottom']}>
        <Stack.Screen options={{ title: 'My Academy' }} />
        <View style={styles.guestCard}>
          <Building2 size={32} color={COLORS.brand} />
          <Text style={styles.guestTitle}>Manage Your Sports Academy</Text>
          <Text style={styles.guestDesc}>
            Sign in to track verification status, toggle admissions, manage your connected
            roster, and reply to student enquiries &amp; trial requests live.
          </Text>
          <Pressable onPress={() => router.push('/login')} style={styles.primaryBtn}>
            <LogIn size={16} color={COLORS.white} />
            <Text style={styles.primaryBtnText}>Sign In</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/academies')}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>Browse Academies</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const pendingConnCount = connIncoming.length;
  const assignableRolesForMe: AssignableRole[] =
    connRole === 'OWNER' ? ['PLAYER', 'COACH', 'MANAGER'] : ['PLAYER', 'COACH'];

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: tr('My Academy', 'मेरी एकेडमी') }} />

      {/* Top Header Strip */}
      <View style={styles.topHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>{tr('OWNER DASHBOARD', 'ओनर डैशबोर्ड')}</Text>
          <Text style={styles.headerTitle}>{tr('My Academy', 'मेरी एकेडमी')}</Text>
        </View>
        <Pressable
          onPress={() => router.push('/academies/register')}
          style={styles.addBtn}
        >
          <Plus size={15} color={COLORS.white} />
          <Text style={styles.addBtnText}>{tr('Register', 'रजिस्टर')}</Text>
        </Pressable>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <Pressable
          onPress={() => setTab('academies')}
          style={[styles.tabBtn, tab === 'academies' && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, tab === 'academies' && styles.tabTextActive]}>
            {tr('Academies', 'एकेडमी')} ({academies.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('connections')}
          style={[styles.tabBtn, tab === 'connections' && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, tab === 'connections' && styles.tabTextActive]}>
            {tr('Roster', 'रोस्टर')}
          </Text>
          {pendingConnCount > 0 ? (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{pendingConnCount}</Text>
            </View>
          ) : null}
        </Pressable>
        <Pressable
          onPress={() => setTab('enquiries')}
          style={[styles.tabBtn, tab === 'enquiries' && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, tab === 'enquiries' && styles.tabTextActive]}>
            {tr('Enquiries', 'पूछताछ')}
          </Text>
          {totalUnread > 0 ? (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{totalUnread}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={COLORS.brand}
            colors={[COLORS.brand]}
            progressBackgroundColor={COLORS.surface}
          />
        }
      >
        {error ? (
          <Pressable onPress={() => setError(null)} style={styles.errBanner}>
            <AlertTriangle size={15} color={COLORS.live} />
            <Text style={styles.errBannerText}>{error}</Text>
          </Pressable>
        ) : null}

        {success ? (
          <Pressable onPress={() => setSuccess(null)} style={styles.okBanner}>
            <CheckCircle2 size={15} color={COLORS.emerald} />
            <Text style={styles.okBannerText}>{success}</Text>
          </Pressable>
        ) : null}

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={COLORS.brand} />
            <Text style={styles.mutedText}>Loading academy dashboard...</Text>
          </View>
        ) : null}

        {/* TAB 1: MY ACADEMIES */}
        {!loading && tab === 'academies' ? (
          academies.length === 0 ? (
            <View style={styles.emptyCard}>
              <Building2 size={32} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No Academies Registered Yet</Text>
              <Text style={styles.emptyDesc}>
                List your sports academy to appear in the verified directory, accept trial
                bookings, and connect with players.
              </Text>
              <Pressable
                onPress={() => router.push('/academies/register')}
                style={styles.primaryBtn}
              >
                <Plus size={16} color={COLORS.white} />
                <Text style={styles.primaryBtnText}>Register Your Academy</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.listGap}>
              {academies.map((ac) => {
                const badge = getStatusBadge(ac.approvalStatus);
                const reviewerNote =
                  ac.rejectionReason ||
                  ac.infoRequestReason ||
                  ac.suspensionReason ||
                  ac.adminRemarks;
                const toggling = togglingAdmissionId === ac.id;
                return (
                  <View key={ac.id} style={styles.card}>
                    {ac.coverImageUrl ? (
                      <Image
                        source={{ uri: resolveApiMediaUrl(ac.coverImageUrl) }}
                        style={{ width: '100%', height: 112, borderRadius: 12 }}
                        resizeMode="cover"
                      />
                    ) : null}
                    <View style={styles.acHeaderRow}>
                      <TeamAvatar name={ac.name} logoUrl={ac.logoUrl} size={48} />
                      <View style={{ flex: 1, gap: 3 }}>
                        <Text style={styles.acName} numberOfLines={2}>
                          {ac.name}
                        </Text>
                        <Pressable
                          onPress={() =>
                            void openLocationInMaps({
                              name: ac.name,
                              googleMapsUrl: ac.googleMapsUrl,
                              fullAddress: ac.fullAddress,
                              city: ac.city,
                              state: ac.state,
                              country: ac.country,
                            })
                          }
                          style={styles.metaLine}
                          hitSlop={6}
                        >
                          <MapPin size={12} color={COLORS.textMuted} />
                          <Text
                            style={[styles.metaText, { textDecorationLine: 'underline' }]}
                            numberOfLines={1}
                          >
                            {[ac.city, ac.state].filter(Boolean).join(', ')}
                          </Text>
                        </Pressable>
                      </View>
                    </View>

                    <View style={{ gap: 6 }}>
                      <ImageCropUploadButtons
                        label={tr('Cover Photo (16:9)', 'कवर फ़ोटो (16:9)')}
                        aspect={[16, 9]}
                        target="ACADEMY_IMAGE"
                        compact
                        onUploaded={async (uploaded) => {
                          try {
                            setError(null);
                            await academiesApi.updateCover(ac.id, uploaded.url);
                            setAcademies((prev) =>
                              prev.map((item) =>
                                item.id === ac.id ? { ...item, coverImageUrl: uploaded.url } : item
                              )
                            );
                            setSuccess(tr('Academy cover updated!', 'एकेडमी कवर अपडेट हो गया!'));
                          } catch (err) {
                            setError(extractApiError(err, tr('Could not update cover photo.', 'कवर फ़ोटो अपडेट नहीं हो सकी।')));
                          }
                        }}
                      />
                      <ImageCropUploadButtons
                        label={tr('Logo Photo (1:1)', 'लोगो फ़ोटो (1:1)')}
                        aspect={[1, 1]}
                        target="ACADEMY_IMAGE"
                        compact
                        onUploaded={async (uploaded) => {
                          try {
                            setError(null);
                            const res = await academiesApi.updateAcademy(ac.id, { logoUrl: uploaded.url });
                            setAcademies((prev) =>
                              prev.map((item) => (item.id === ac.id ? res.academy : item))
                            );
                            setSuccess(
                              res.pendingReverificationTriggered
                                ? tr('Logo submitted for review.', 'लोगो समीक्षा के लिए भेजा गया।')
                                : tr('Academy logo updated!', 'एकेडमी लोगो अपडेट हो गया!')
                            );
                          } catch (err) {
                            setError(extractApiError(err, tr('Could not update logo.', 'लोगो अपडेट नहीं हो सका।')));
                          }
                        }}
                      />
                    </View>

                    <View style={styles.badgeRow}>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: badge.bg, borderColor: badge.border },
                        ]}
                      >
                        <Text style={[styles.statusBadgeText, { color: badge.text }]}>
                          {badge.label}
                        </Text>
                      </View>
                      {ac.hasPendingReverification ? (
                        <View
                          style={[
                            styles.statusBadge,
                            {
                              backgroundColor: 'rgba(245,158,11,0.14)',
                              borderColor: 'rgba(245,158,11,0.45)',
                            },
                          ]}
                        >
                          <Text style={[styles.statusBadgeText, { color: COLORS.amber }]}>
                            Updates Pending Review
                          </Text>
                        </View>
                      ) : null}
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: ac.admissionOpen
                              ? COLORS.emeraldSoft
                              : COLORS.surfaceElevated,
                            borderColor: ac.admissionOpen
                              ? 'rgba(16,185,129,0.4)'
                              : COLORS.borderStrong,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            {
                              color: ac.admissionOpen
                                ? COLORS.emerald
                                : COLORS.textSecondary,
                            },
                          ]}
                        >
                          {ac.admissionOpen ? 'Admissions Open' : 'Admissions Closed'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.statsRow}>
                      <View style={styles.statChip}>
                        <Eye size={12} color={COLORS.textMuted} />
                        <Text style={styles.statText}>
                          {Number(ac.viewsCount || 0)} views
                        </Text>
                      </View>
                      <View style={styles.statChip}>
                        <ImageIcon size={12} color={COLORS.textMuted} />
                        <Text style={styles.statText}>
                          {ac.images?.length || 0} photos
                        </Text>
                      </View>
                      <View style={styles.statChip}>
                        <MessageCircle size={12} color={COLORS.textMuted} />
                        <Text style={styles.statText}>
                          {ac.enquiryStats?.total || 0} enquiries
                          {ac.enquiryStats?.unread
                            ? ` (${ac.enquiryStats.unread} new)`
                            : ''}
                        </Text>
                      </View>
                    </View>

                    {reviewerNote ? (
                      <View style={styles.noteBox}>
                        <Text style={styles.noteLabel}>REVIEWER NOTE</Text>
                        <Text style={styles.noteText}>{reviewerNote}</Text>
                      </View>
                    ) : null}

                    <View style={styles.actionGrid}>
                      <Pressable
                        disabled={toggling}
                        onPress={() => void handleToggleAdmission(ac)}
                        style={[
                          styles.smallBtn,
                          ac.admissionOpen ? styles.smallBtnNeutral : styles.smallBtnEmerald,
                          toggling && { opacity: 0.6 },
                        ]}
                      >
                        {toggling ? (
                          <ActivityIndicator size="small" color={COLORS.textPrimary} />
                        ) : (
                          <Text
                            style={[
                              styles.smallBtnText,
                              !ac.admissionOpen && { color: COLORS.white },
                            ]}
                          >
                            {ac.admissionOpen ? 'Close Admissions' : 'Open Admissions'}
                          </Text>
                        )}
                      </Pressable>

                      <Pressable
                        onPress={() => {
                          setSelectedConnAcademyId(ac.id);
                          setTab('connections');
                        }}
                        style={styles.smallBtnNeutral}
                      >
                        <Users size={13} color={COLORS.textPrimary} />
                        <Text style={styles.smallBtnText}>Connections</Text>
                      </Pressable>

                      <Pressable
                        onPress={() =>
                          router.push(`/academies/register?editId=${encodeURIComponent(ac.id)}`)
                        }
                        style={styles.smallBtnNeutral}
                      >
                        <Pencil size={13} color={COLORS.textPrimary} />
                        <Text style={styles.smallBtnText}>Edit Details</Text>
                      </Pressable>

                      {ac.approvalStatus === 'APPROVED' ? (
                        <Pressable
                          onPress={() => router.push(`/academies/${ac.id}`)}
                          style={styles.smallBtnBrand}
                        >
                          <ExternalLink size={13} color={COLORS.white} />
                          <Text style={[styles.smallBtnText, { color: COLORS.white }]}>
                            Public Page
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          )
        ) : null}

        {/* TAB 2: CONNECTIONS & ROSTER */}
        {!loading && tab === 'connections' ? (
          academies.length === 0 ? (
            <View style={styles.emptyCard}>
              <Users size={32} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>Register an Academy First</Text>
              <Text style={styles.emptyDesc}>
                Once you register an academy, you can invite verified players, approve join
                requests, and manage your coaching roster here.
              </Text>
              <Pressable
                onPress={() => router.push('/academies/register')}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>Register Academy</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.listGap}>
              {academies.length > 1 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  {academies.map((ac) => {
                    const active = ac.id === selectedConnAcademyId;
                    return (
                      <Pressable
                        key={ac.id}
                        onPress={() => setSelectedConnAcademyId(ac.id)}
                        style={[styles.selectChip, active && styles.selectChipActive]}
                      >
                        <Text
                          style={[
                            styles.selectChipText,
                            active && styles.selectChipTextActive,
                          ]}
                        >
                          {ac.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : null}

              <View style={styles.badgeRow}>
                {connRole ? (
                  <View style={styles.policyPill}>
                    <ShieldCheck size={12} color={COLORS.emerald} />
                    <Text style={styles.policyPillText}>Your Role: {connRole}</Text>
                  </View>
                ) : null}
                <View style={styles.policyPill}>
                  <Text style={styles.policyPillText}>
                    Affiliation: {connPolicy === 'SINGLE' ? 'Single Academy' : 'Multi-Academy'}
                  </Text>
                </View>
              </View>

              {connLoading ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="small" color={COLORS.brand} />
                  <Text style={styles.mutedText}>Loading roster &amp; requests...</Text>
                </View>
              ) : (
                <>
                  {/* Incoming Player Requests */}
                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionTitle}>
                      Incoming Player Requests ({connIncoming.length})
                    </Text>
                    {connIncoming.length === 0 ? (
                      <Text style={styles.mutedText}>
                        No pending join requests right now.
                      </Text>
                    ) : (
                      connIncoming.map((req) => (
                        <View key={req.id} style={styles.innerRowCard}>
                          <View style={styles.personTopRow}>
                            <TeamAvatar
                              name={req.playerName || 'Player'}
                              logoUrl={req.playerPhotoUrl}
                              size={40}
                            />
                            <View style={{ flex: 1, gap: 1 }}>
                              <View style={styles.nameRow}>
                                <Text style={styles.personName} numberOfLines={1}>
                                  {req.playerName || 'Player'}
                                </Text>
                                {req.isVerifiedPlayer ? (
                                  <ShieldCheck size={13} color={COLORS.emerald} />
                                ) : null}
                              </View>
                              <Text style={styles.personSub}>
                                {[
                                  req.uniquePlayerId,
                                  req.requestedRole,
                                  [req.playerCity, req.playerState]
                                    .filter(Boolean)
                                    .join(', '),
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </Text>
                              {req.createdAt ? (
                                <Text style={styles.personDate}>
                                  Requested {formatShortDate(req.createdAt)}
                                </Text>
                              ) : null}
                            </View>
                          </View>
                          {req.message ? (
                            <Text style={styles.quoteText}>&ldquo;{req.message}&rdquo;</Text>
                          ) : null}
                          <View style={styles.btnRowWrap}>
                            <Pressable
                              disabled={connActionBusy}
                              onPress={() => void handleAcceptRequest(req)}
                              style={[styles.smallBtnEmerald, { flex: 1 }]}
                            >
                              <UserCheck size={13} color={COLORS.white} />
                              <Text style={[styles.smallBtnText, { color: COLORS.white }]}>
                                Accept
                              </Text>
                            </Pressable>
                            <Pressable
                              disabled={connActionBusy}
                              onPress={() => {
                                setRejectTarget(req);
                                setRejectReason('');
                              }}
                              style={[styles.smallBtnDanger, { flex: 1 }]}
                            >
                              <XCircle size={13} color={COLORS.live} />
                              <Text style={[styles.smallBtnText, { color: COLORS.live }]}>
                                Reject
                              </Text>
                            </Pressable>
                            {req.uniquePlayerId ? (
                              <Pressable
                                onPress={() =>
                                  router.push(
                                    `/verified-player/${encodeURIComponent(req.uniquePlayerId!)}`
                                  )
                                }
                                style={styles.smallBtnNeutral}
                              >
                                <Text style={styles.smallBtnText}>Card</Text>
                              </Pressable>
                            ) : null}
                          </View>
                        </View>
                      ))
                    )}
                  </View>

                  {/* Invite Verified Player */}
                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionTitle}>Invite Player by ID or Name</Text>
                    <View style={styles.searchRow}>
                      <TextInput
                        value={lookupQuery}
                        onChangeText={setLookupQuery}
                        placeholder="Search name or Player ID..."
                        placeholderTextColor={COLORS.textMuted}
                        style={styles.searchInput}
                        returnKeyType="search"
                        onSubmitEditing={() => void handleLookupPlayers()}
                      />
                      <Pressable
                        disabled={lookupBusy}
                        onPress={() => void handleLookupPlayers()}
                        style={styles.searchBtn}
                      >
                        {lookupBusy ? (
                          <ActivityIndicator size="small" color={COLORS.white} />
                        ) : (
                          <Search size={16} color={COLORS.white} />
                        )}
                      </Pressable>
                    </View>

                    {lookupResults.length > 0 && !selectedInvitePlayer ? (
                      <View style={styles.listGap}>
                        {lookupResults.map((p) => (
                          <View key={p.playerProfileId} style={styles.lookupItem}>
                            <TeamAvatar
                              name={p.fullName}
                              logoUrl={p.profilePhotoUrl}
                              size={36}
                            />
                            <View style={{ flex: 1 }}>
                              <Text style={styles.personName} numberOfLines={1}>
                                {p.fullName}
                              </Text>
                              <Text style={styles.personSub} numberOfLines={1}>
                                {[p.uniquePlayerId, [p.city, p.state].filter(Boolean).join(', ')]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </Text>
                            </View>
                            <Pressable
                              onPress={() => setSelectedInvitePlayer(p)}
                              style={styles.smallBtnBrand}
                            >
                              <Text style={[styles.smallBtnText, { color: COLORS.white }]}>
                                Select
                              </Text>
                            </Pressable>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    {selectedInvitePlayer ? (
                      <View style={styles.innerRowCard}>
                        <View style={styles.personTopRow}>
                          <TeamAvatar
                            name={selectedInvitePlayer.fullName}
                            logoUrl={selectedInvitePlayer.profilePhotoUrl}
                            size={38}
                          />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.personName}>
                              {selectedInvitePlayer.fullName}
                            </Text>
                            <Text style={styles.personSub}>
                              {selectedInvitePlayer.uniquePlayerId}
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => setSelectedInvitePlayer(null)}
                            hitSlop={8}
                          >
                            <X size={16} color={COLORS.textMuted} />
                          </Pressable>
                        </View>

                        <Text style={styles.fieldLabel}>Invite Role</Text>
                        <View style={styles.chipRow}>
                          {assignableRolesForMe.map((r) => (
                            <Pressable
                              key={r}
                              onPress={() => setInviteRole(r)}
                              style={[
                                styles.selectChip,
                                inviteRole === r && styles.selectChipActive,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.selectChipText,
                                  inviteRole === r && styles.selectChipTextActive,
                                ]}
                              >
                                {r}
                              </Text>
                            </Pressable>
                          ))}
                        </View>

                        <TextInput
                          value={inviteMessage}
                          onChangeText={setInviteMessage}
                          placeholder="Optional invitation note..."
                          placeholderTextColor={COLORS.textMuted}
                          style={styles.input}
                          maxLength={250}
                        />

                        <Pressable
                          disabled={inviteBusy}
                          onPress={() => void handleSendInvite()}
                          style={[styles.primaryBtn, inviteBusy && { opacity: 0.6 }]}
                        >
                          {inviteBusy ? (
                            <ActivityIndicator size="small" color={COLORS.white} />
                          ) : (
                            <>
                              <UserPlus size={15} color={COLORS.white} />
                              <Text style={styles.primaryBtnText}>Send Invitation</Text>
                            </>
                          )}
                        </Pressable>
                      </View>
                    ) : null}
                  </View>

                  {/* Pending Outgoing Invitations */}
                  {connOutgoing.length > 0 ? (
                    <View style={styles.sectionCard}>
                      <Text style={styles.sectionTitle}>
                        Pending Outgoing Invitations ({connOutgoing.length})
                      </Text>
                      {connOutgoing.map((inv) => (
                        <View key={inv.id} style={styles.innerRowCard}>
                          <View style={styles.personTopRow}>
                            <TeamAvatar
                              name={inv.playerName || 'Player'}
                              logoUrl={inv.playerPhotoUrl}
                              size={36}
                            />
                            <View style={{ flex: 1 }}>
                              <Text style={styles.personName} numberOfLines={1}>
                                {inv.playerName || 'Player'}
                              </Text>
                              <Text style={styles.personSub}>
                                {[inv.uniquePlayerId, inv.requestedRole]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </Text>
                            </View>
                            <Pressable
                              disabled={connActionBusy}
                              onPress={() => void handleCancelInvitation(inv)}
                              style={styles.smallBtnDanger}
                            >
                              <Text style={[styles.smallBtnText, { color: COLORS.live }]}>
                                Cancel
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {/* Connected Roster */}
                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionTitle}>
                      Connected Academy Roster ({connMembers.length})
                    </Text>
                    {connMembers.length === 0 ? (
                      <Text style={styles.mutedText}>
                        No active members connected yet.
                      </Text>
                    ) : (
                      connMembers.map((m) => {
                        const isOwnerRow = m.isOwner || m.roleInAcademy === 'OWNER';
                        const canManageMember =
                          connRole === 'OWNER' && !isOwnerRow && Boolean(m.userId);
                        const updating = roleUpdatingUserId === m.userId;
                        return (
                          <View key={m.id} style={styles.innerRowCard}>
                            <View style={styles.personTopRow}>
                              <TeamAvatar
                                name={m.fullName || 'Member'}
                                logoUrl={m.profilePhotoUrl}
                                size={40}
                              />
                              <View style={{ flex: 1, gap: 1 }}>
                                <View style={styles.nameRow}>
                                  <Text style={styles.personName} numberOfLines={1}>
                                    {m.fullName || 'Member'}
                                  </Text>
                                  {m.isVerifiedPlayer ? (
                                    <ShieldCheck size={13} color={COLORS.emerald} />
                                  ) : null}
                                </View>
                                <Text style={styles.personSub}>
                                  {[
                                    m.roleInAcademy,
                                    m.uniquePlayerId,
                                    [m.city, m.state].filter(Boolean).join(', '),
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </Text>
                              </View>
                              {m.uniquePlayerId ? (
                                <Pressable
                                  onPress={() =>
                                    router.push(
                                      `/verified-player/${encodeURIComponent(m.uniquePlayerId!)}`
                                    )
                                  }
                                  style={styles.smallBtnNeutral}
                                >
                                  <Text style={styles.smallBtnText}>Card</Text>
                                </Pressable>
                              ) : null}
                            </View>

                            {canManageMember ? (
                              <View style={styles.rosterManageRow}>
                                <View style={styles.chipRow}>
                                  {(['PLAYER', 'COACH', 'MANAGER'] as AssignableRole[]).map(
                                    (r) => {
                                      const active = m.roleInAcademy === r;
                                      return (
                                        <Pressable
                                          key={r}
                                          disabled={updating}
                                          onPress={() => void handleRoleChange(m, r)}
                                          style={[
                                            styles.roleMiniChip,
                                            active && styles.roleMiniChipActive,
                                          ]}
                                        >
                                          <Text
                                            style={[
                                              styles.roleMiniChipText,
                                              active && { color: COLORS.white },
                                            ]}
                                          >
                                            {r}
                                          </Text>
                                        </Pressable>
                                      );
                                    }
                                  )}
                                </View>
                                <Pressable
                                  disabled={updating || connActionBusy}
                                  onPress={() => {
                                    setRemoveTarget(m);
                                    setRemoveReason('');
                                  }}
                                  style={styles.smallBtnDanger}
                                >
                                  <UserMinus size={13} color={COLORS.live} />
                                  <Text style={[styles.smallBtnText, { color: COLORS.live }]}>
                                    Remove
                                  </Text>
                                </Pressable>
                              </View>
                            ) : null}
                          </View>
                        );
                      })
                    )}
                  </View>

                  {/* Connection History */}
                  {connHistory.length > 0 ? (
                    <View style={styles.sectionCard}>
                      <View style={styles.nameRow}>
                        <History size={14} color={COLORS.brand} />
                        <Text style={styles.sectionTitle}>Connection History</Text>
                      </View>
                      {connHistory.slice(0, 12).map((h) => (
                        <View key={`${h.kind}-${h.id}`} style={styles.historyRow}>
                          <Text style={styles.historyTitle}>
                            {h.playerName || h.uniquePlayerId || 'Player'} ·{' '}
                            {h.roleInAcademy}
                          </Text>
                          <Text style={styles.historyMeta}>
                            {h.status}
                            {h.timestamp ? ` · ${formatShortDate(h.timestamp)}` : ''}
                          </Text>
                          {h.reason ? (
                            <Text style={styles.historyReason}>Reason: {h.reason}</Text>
                          ) : null}
                        </View>
                      ))}
                    </View>
                  ) : null}
                </>
              )}
            </View>
          )
        ) : null}

        {/* TAB 3: ENQUIRY INBOX */}
        {!loading && tab === 'enquiries' ? (
          <View style={styles.listGap}>
            <View style={styles.filterPillRow}>
              {(
                [
                  { key: 'ALL', label: `All (${allThreads.length})` },
                  { key: 'TRIALS', label: `Trials (${trialThreadsCount})` },
                  { key: 'GENERAL', label: `General (${generalThreadsCount})` },
                ] as Array<{ key: EnquiryFilter; label: string }>
              ).map((item) => {
                const active = enquiryFilter === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setEnquiryFilter(item.key)}
                    style={[styles.selectChip, active && styles.selectChipActive]}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        active && styles.selectChipTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {visibleThreads.length === 0 ? (
              <View style={styles.emptyCard}>
                <MessageCircle size={32} color={COLORS.textMuted} />
                <Text style={styles.emptyTitle}>No Enquiries Yet</Text>
                <Text style={styles.emptyDesc}>
                  Student messages and trial booking requests will appear here in real time.
                </Text>
              </View>
            ) : (
              visibleThreads.map((th) => {
                const isOwnerThread = th.academyOwnerUserId === user.id;
                const unread = isOwnerThread ? th.unreadForOwner : th.unreadForEnquirer;
                const isTrial = th.enquiryKind === 'TRIAL_BOOKING' && th.trialBooking;
                return (
                  <Pressable
                    key={th.id}
                    onPress={() => void openThread(th)}
                    style={[styles.threadCard, unread > 0 && styles.threadCardUnread]}
                  >
                    <View style={styles.threadTopRow}>
                      <Text style={styles.threadName} numberOfLines={1}>
                        {isOwnerThread ? th.enquirerName : th.academyName}
                      </Text>
                      <View style={styles.threadRightMeta}>
                        {unread > 0 ? (
                          <View style={styles.tabBadge}>
                            <Text style={styles.tabBadgeText}>{unread}</Text>
                          </View>
                        ) : null}
                        <Text style={styles.threadTime}>
                          {formatThreadTime(th.lastMessageAt)}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.threadSub} numberOfLines={1}>
                      {isTrial
                        ? `Trial · ${th.trialBooking!.sportName} · ${th.trialBooking!.preferredDate} (${th.trialBooking!.status})`
                        : `${th.academyName}${th.sportInterest ? ` · ${th.sportInterest}` : ''}`}
                    </Text>
                    <Text style={styles.threadPreview} numberOfLines={2}>
                      {th.lastMessagePreview}
                    </Text>
                  </Pressable>
                );
              })
            )}
          </View>
        ) : null}
      </ScrollView>

      {/* Live Enquiry Thread Modal */}
      <Modal
        visible={threadModalOpen}
        animationType="slide"
        onRequestClose={() => setThreadModalOpen(false)}
      >
        <SafeAreaView style={styles.modalScreen} edges={['top', 'bottom']}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {activeThread
                    ? activeThread.academyOwnerUserId === user.id
                      ? activeThread.enquirerName
                      : activeThread.academyName
                    : 'Enquiry'}
                </Text>
                {activeThread ? (
                  <Text style={styles.modalSub} numberOfLines={1}>
                    {activeThread.academyName}
                    {activeThread.sportInterest
                      ? ` · ${activeThread.sportInterest}`
                      : ''}
                    {activeThread.ageGroup ? ` · ${activeThread.ageGroup}` : ''}
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={() => setThreadModalOpen(false)}
                style={styles.closeIconBtn}
                hitSlop={8}
              >
                <X size={20} color={COLORS.textPrimary} />
              </Pressable>
            </View>

            {/* Trial Booking Summary + Owner Actions */}
            {activeThread?.enquiryKind === 'TRIAL_BOOKING' &&
            activeThread.trialBooking ? (
              <View style={styles.trialBox}>
                <View style={styles.trialTopRow}>
                  <View style={styles.nameRow}>
                    <Calendar size={14} color={COLORS.brand} />
                    <Text style={styles.trialTitle}>
                      Trial · {activeThread.trialBooking.sportName}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.trialStatus,
                      activeThread.trialBooking.status === 'CONFIRMED'
                        ? { color: COLORS.emerald }
                        : activeThread.trialBooking.status === 'RESCHEDULED'
                          ? { color: COLORS.amber }
                          : { color: COLORS.brand },
                    ]}
                  >
                    {activeThread.trialBooking.status}
                  </Text>
                </View>
                <Text style={styles.trialMeta}>
                  {activeThread.trialBooking.preferredDate} ·{' '}
                  {activeThread.trialBooking.preferredSlot} ·{' '}
                  {activeThread.trialBooking.experienceLevel}
                </Text>

                {activeThread.academyOwnerUserId === user.id ? (
                  <View style={{ gap: 8, marginTop: 6 }}>
                    <View style={styles.btnRowWrap}>
                      {activeThread.trialBooking.status !== 'CONFIRMED' ? (
                        <Pressable
                          disabled={trialBusy}
                          onPress={() => void handleUpdateTrialStatus('CONFIRMED')}
                          style={[styles.smallBtnEmerald, { flex: 1 }]}
                        >
                          <CheckCircle2 size={13} color={COLORS.white} />
                          <Text style={[styles.smallBtnText, { color: COLORS.white }]}>
                            Confirm Slot
                          </Text>
                        </Pressable>
                      ) : null}
                      <Pressable
                        disabled={trialBusy}
                        onPress={() => {
                          setRescheduleDate(
                            activeThread.trialBooking?.preferredDate || ''
                          );
                          setRescheduleSlot(
                            activeThread.trialBooking?.preferredSlot || ''
                          );
                          setRescheduleMode((v) => !v);
                        }}
                        style={[styles.smallBtnNeutral, { flex: 1 }]}
                      >
                        <Clock size={13} color={COLORS.textPrimary} />
                        <Text style={styles.smallBtnText}>
                          {rescheduleMode ? 'Cancel' : 'Suggest New Time'}
                        </Text>
                      </Pressable>
                    </View>

                    {rescheduleMode ? (
                      <View style={{ gap: 8 }}>
                        <View style={styles.twoCol}>
                          <TextInput
                            value={rescheduleDate}
                            onChangeText={setRescheduleDate}
                            placeholder="YYYY-MM-DD"
                            placeholderTextColor={COLORS.textMuted}
                            style={[styles.input, { flex: 1 }]}
                          />
                          <TextInput
                            value={rescheduleSlot}
                            onChangeText={setRescheduleSlot}
                            placeholder="e.g. Evening 5:30 PM"
                            placeholderTextColor={COLORS.textMuted}
                            style={[styles.input, { flex: 1 }]}
                          />
                        </View>
                        <Pressable
                          disabled={trialBusy}
                          onPress={() => void handleUpdateTrialStatus('RESCHEDULED')}
                          style={[styles.smallBtnBrand, trialBusy && { opacity: 0.6 }]}
                        >
                          <Text style={[styles.smallBtnText, { color: COLORS.white }]}>
                            {trialBusy ? 'Saving...' : 'Send New Slot'}
                          </Text>
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ) : null}

            <ScrollView
              ref={chatScrollRef}
              contentContainerStyle={styles.chatScroll}
              onContentSizeChange={() =>
                chatScrollRef.current?.scrollToEnd({ animated: false })
              }
            >
              {threadLoading ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="small" color={COLORS.brand} />
                  <Text style={styles.mutedText}>Loading messages...</Text>
                </View>
              ) : threadMessages.length === 0 ? (
                <Text style={[styles.mutedText, { textAlign: 'center', marginTop: 24 }]}>
                  No messages yet.
                </Text>
              ) : (
                threadMessages.map((msg) => {
                  const isMine = msg.senderUserId === user.id;
                  return (
                    <View
                      key={msg.id}
                      style={[
                        styles.msgBubbleWrap,
                        isMine ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' },
                      ]}
                    >
                      <View
                        style={[
                          styles.msgBubble,
                          isMine ? styles.msgMine : styles.msgOther,
                        ]}
                      >
                        <Text style={styles.msgSender}>{msg.senderName}</Text>
                        <Text style={styles.msgText}>{msg.message}</Text>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>

            <View style={styles.composer}>
              <TextInput
                value={replyInput}
                onChangeText={setReplyInput}
                placeholder="Type a real-time reply..."
                placeholderTextColor={COLORS.textMuted}
                style={styles.composerInput}
                multiline
                maxLength={1000}
              />
              <Pressable
                disabled={sendingReply || !replyInput.trim()}
                onPress={() => void handleSendReply()}
                style={[
                  styles.sendBtn,
                  (sendingReply || !replyInput.trim()) && { opacity: 0.5 },
                ]}
              >
                {sendingReply ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Send size={16} color={COLORS.white} />
                )}
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Reject Request Modal */}
      <Modal
        visible={Boolean(rejectTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => { if (!connActionBusy) setRejectTarget(null); }}
      >
        <Pressable
          style={styles.dialogOverlay}
          onPress={() => { if (!connActionBusy) setRejectTarget(null); }}
        >
          <Pressable style={styles.dialogCard} onPress={() => {}}>
            <Text style={styles.dialogTitle}>Reject Connection Request</Text>
            {rejectTarget ? (
              <Text style={styles.dialogSub}>
                {rejectTarget.playerName || 'Player'}{' '}
                {rejectTarget.uniquePlayerId ? `(${rejectTarget.uniquePlayerId})` : ''}
              </Text>
            ) : null}
            <Text style={styles.fieldLabel}>Reason (Optional)</Text>
            <TextInput
              value={rejectReason}
              onChangeText={setRejectReason}
              placeholder="e.g. Batch currently full, apply next season..."
              placeholderTextColor={COLORS.textMuted}
              style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
              multiline
              maxLength={350}
            />
            <View style={styles.btnRowWrap}>
              <Pressable
                disabled={connActionBusy}
                onPress={() => setRejectTarget(null)}
                style={[styles.smallBtnNeutral, { flex: 1 }]}
              >
                <Text style={styles.smallBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={connActionBusy}
                onPress={() => void handleConfirmReject()}
                style={[
                  styles.smallBtnDangerSolid,
                  { flex: 1 },
                  connActionBusy && { opacity: 0.6 },
                ]}
              >
                <Text style={[styles.smallBtnText, { color: COLORS.white }]}>
                  {connActionBusy ? 'Declining...' : 'Confirm Reject'}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Remove Member Modal */}
      <Modal
        visible={Boolean(removeTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => { if (!connActionBusy) setRemoveTarget(null); }}
      >
        <Pressable
          style={styles.dialogOverlay}
          onPress={() => { if (!connActionBusy) setRemoveTarget(null); }}
        >
          <Pressable style={styles.dialogCard} onPress={() => {}}>
            <Text style={styles.dialogTitle}>Remove Member from Academy</Text>
            {removeTarget ? (
              <Text style={styles.dialogSub}>
                {removeTarget.fullName || 'Member'} · {removeTarget.roleInAcademy}
              </Text>
            ) : null}
            <Text style={styles.mutedText}>
              Removing a member unlinks this academy from their Player ID card while
              preserving all historical match stats and achievements.
            </Text>
            <Text style={styles.fieldLabel}>Removal Reason (Required) *</Text>
            <TextInput
              value={removeReason}
              onChangeText={setRemoveReason}
              placeholder="Explain why this member is being removed..."
              placeholderTextColor={COLORS.textMuted}
              style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
              multiline
              maxLength={350}
            />
            <View style={styles.btnRowWrap}>
              <Pressable
                disabled={connActionBusy}
                onPress={() => setRemoveTarget(null)}
                style={[styles.smallBtnNeutral, { flex: 1 }]}
              >
                <Text style={styles.smallBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={connActionBusy || removeReason.trim().length < 3}
                onPress={() => void handleConfirmRemove()}
                style={[
                  styles.smallBtnDangerSolid,
                  { flex: 1 },
                  (connActionBusy || removeReason.trim().length < 3) && { opacity: 0.5 },
                ]}
              >
                <Text style={[styles.smallBtnText, { color: COLORS.white }]}>
                  {connActionBusy ? 'Removing...' : 'Confirm Remove'}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 12,
  },
  eyebrow: {
    color: COLORS.brand,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontSize: 21,
    fontWeight: '800',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addBtnText: {
    color: COLORS.white,
    fontSize: 12.5,
    fontWeight: '800',
  },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 9,
  },
  tabBtnActive: {
    backgroundColor: COLORS.brand,
  },
  tabText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: COLORS.white,
  },
  tabBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.live,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  tabBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },
  scrollContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 36,
    gap: 12,
  },
  listGap: {
    gap: 12,
  },
  loadingBox: {
    paddingVertical: 32,
    alignItems: 'center',
    gap: 8,
  },
  mutedText: {
    color: COLORS.textMuted,
    fontSize: 12.5,
    lineHeight: 18,
  },
  errBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    borderRadius: 12,
    padding: 12,
  },
  errBannerText: {
    color: COLORS.live,
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  okBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
    borderRadius: 12,
    padding: 12,
  },
  okBannerText: {
    color: COLORS.emerald,
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  guestCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  guestTitle: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  guestDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  emptyDesc: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  acHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  acName: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  statusBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  policyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  policyPillText: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statText: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  noteBox: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
  noteLabel: {
    color: COLORS.amber,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  noteText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  smallBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  smallBtnNeutral: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  smallBtnBrand: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  smallBtnEmerald: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.emerald,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  smallBtnDanger: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  smallBtnDangerSolid: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.live,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  smallBtnText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  primaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  filterPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  selectChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  selectChipActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  selectChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  selectChipTextActive: {
    color: COLORS.white,
  },
  innerRowCard: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 11,
    gap: 8,
  },
  personTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  personName: {
    color: COLORS.textPrimary,
    fontSize: 13.5,
    fontWeight: '800',
    flexShrink: 1,
  },
  personSub: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
  },
  personDate: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  quoteText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 17,
  },
  btnRowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 12,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  searchBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lookupItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    padding: 9,
  },
  fieldLabel: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 8,
  },
  rosterManageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  roleMiniChip: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  roleMiniChipActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  roleMiniChipText: {
    color: COLORS.textSecondary,
    fontSize: 10.5,
    fontWeight: '800',
  },
  historyRow: {
    paddingVertical: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    gap: 2,
  },
  historyTitle: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  historyMeta: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  historyReason: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
  },
  threadCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 13,
    gap: 4,
  },
  threadCardUnread: {
    borderColor: COLORS.brand,
  },
  threadTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  threadName: {
    color: COLORS.textPrimary,
    fontSize: 14.5,
    fontWeight: '800',
    flex: 1,
  },
  threadRightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  threadTime: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  threadSub: {
    color: COLORS.emerald,
    fontSize: 11.5,
    fontWeight: '700',
  },
  threadPreview: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    lineHeight: 17,
  },
  modalScreen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  modalSub: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  closeIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trialBox: {
    margin: 12,
    marginBottom: 4,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  trialTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  trialTitle: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  trialStatus: {
    fontSize: 11,
    fontWeight: '800',
  },
  trialMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  chatScroll: {
    padding: 14,
    gap: 10,
    flexGrow: 1,
  },
  msgBubbleWrap: {
    width: '100%',
  },
  msgBubble: {
    maxWidth: '82%',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 2,
  },
  msgMine: {
    backgroundColor: COLORS.brand,
    borderBottomRightRadius: 4,
  },
  msgOther: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderBottomLeftRadius: 4,
  },
  msgSender: {
    color: COLORS.white,
    opacity: 0.78,
    fontSize: 10,
    fontWeight: '700',
  },
  msgText: {
    color: COLORS.white,
    fontSize: 13.5,
    lineHeight: 19,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    padding: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  composerInput: {
    flex: 1,
    maxHeight: 100,
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 13.5,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  dialogCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 16,
    padding: 18,
    gap: 10,
  },
  dialogTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  dialogSub: {
    color: COLORS.brand,
    fontSize: 12.5,
    fontWeight: '700',
  },
});

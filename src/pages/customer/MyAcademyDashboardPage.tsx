import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  UserMinus,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import {
  AcademyConnectionHistoryItem,
  AcademyConnectionRequestData,
  AcademyData,
  AcademyEnquiryMessage,
  AcademyEnquiryThread,
  AcademyMembershipData,
  AcademyRole,
} from '../../types/index.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { authService } from '../../services/auth/authService.ts';
import { getSocketClient } from '../../services/socket/socketClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { Modal } from '../../components/common/Modal.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useMyAcademiesQuery, useMyEnquiriesQuery } from '../../hooks/queries/useEngagementQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';

function sortThreadsByLatest(list: AcademyEnquiryThread[]): AcademyEnquiryThread[] {
  return [...list].sort(
    (a, b) => new Date(b.lastMessageAt || 0).getTime() - new Date(a.lastMessageAt || 0).getTime()
  );
}

function upsertSortedThread(
  list: AcademyEnquiryThread[],
  incoming: AcademyEnquiryThread
): AcademyEnquiryThread[] {
  const filtered = list.filter((t) => t.id !== incoming.id);
  return sortThreadsByLatest([incoming, ...filtered]);
}

export function MyAcademyDashboardPage() {
  const { customerUser } = useAuth();
  const { t } = useLanguage();
  const { customerScope } = useViewerScope();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTabParam = searchParams.get('tab');
  const academyIdParam = searchParams.get('academyId');
  const threadParam = searchParams.get('thread');

  const myAcademiesQuery = useMyAcademiesQuery(Boolean(customerUser));
  const myEnquiriesQuery = useMyEnquiriesQuery(Boolean(customerUser));

  const [tab, setTab] = useState<'academies' | 'connections' | 'enquiries'>(
    initialTabParam === 'enquiries' || Boolean(threadParam)
      ? 'enquiries'
      : initialTabParam === 'connections'
        ? 'connections'
        : 'academies'
  );
  const [selectedConnAcademyId, setSelectedConnAcademyId] = useState<string>(academyIdParam || '');
  const [connData, setConnData] = useState<{
    myRole: AcademyRole | null;
    affiliationMode: 'SINGLE' | 'MULTIPLE';
    members: AcademyMembershipData[];
    incomingRequests: AcademyConnectionRequestData[];
    outgoingInvitations: AcademyConnectionRequestData[];
    history: AcademyConnectionHistoryItem[];
  } | null>(null);
  const [connLoading, setConnLoading] = useState(false);
  const [connActionBusy, setConnActionBusy] = useState(false);
  const [playerSearchQ, setPlayerSearchQ] = useState('');
  const [playerSearchResults, setPlayerSearchResults] = useState<
    Array<{
      playerProfileId: string;
      userId: string;
      uniquePlayerId: string;
      fullName: string;
      profilePhotoUrl?: string;
      city?: string;
      state?: string;
      sports?: Array<{ sportName: string; playingRole?: string }>;
    }>
  >([]);
  const [searchingPlayers, setSearchingPlayers] = useState(false);
  const [inviteRole, setInviteRole] = useState<'PLAYER' | 'COACH' | 'MANAGER'>('PLAYER');
  const [inviteMessage, setInviteMessage] = useState('');
  const [rejectTarget, setRejectTarget] = useState<AcademyConnectionRequestData | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [removeTarget, setRemoveTarget] = useState<AcademyMembershipData | null>(null);
  const [removeReason, setRemoveReason] = useState('');
  const [academies, setAcademies] = useState<AcademyData[]>(() => myAcademiesQuery.data || []);
  const [receivedThreads, setReceivedThreads] = useState<AcademyEnquiryThread[]>(() =>
    sortThreadsByLatest(myEnquiriesQuery.data?.receivedThreads || [])
  );
  const [sentThreads, setSentThreads] = useState<AcademyEnquiryThread[]>(() =>
    sortThreadsByLatest(myEnquiriesQuery.data?.sentThreads || [])
  );
  const hasCachedInitial = Boolean(myAcademiesQuery.data && myEnquiriesQuery.data);
  const [loading, setLoading] = useState(Boolean(customerUser) && !hasCachedInitial);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useScrollRestoration('my-academy-dashboard', { ready: !loading });

  // Selected Chat Thread & Trial Booking Management
  const [enquiryFilter, setEnquiryFilter] = useState<'ALL' | 'TRIALS' | 'GENERAL'>('ALL');
  const [activeThread, setActiveThread] = useState<AcademyEnquiryThread | null>(null);
  const [threadMessages, setThreadMessages] = useState<AcademyEnquiryMessage[]>([]);
  const [replyInput, setReplyInput] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [trialBusy, setTrialBusy] = useState(false);
  const [rescheduleMode, setRescheduleMode] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlot, setRescheduleSlot] = useState('');
  const [rescheduleNote, setRescheduleNote] = useState('');
  const msgEndRef = useRef<HTMLDivElement | null>(null);
  const activeThreadRef = useRef<AcademyEnquiryThread | null>(null);
  activeThreadRef.current = activeThread;
  const customerIdRef = useRef<string | undefined>(customerUser?.id);
  customerIdRef.current = customerUser?.id;

  const openThread = useCallback(async (thread: AcademyEnquiryThread) => {
    setActiveThread(thread);
    try {
      const res = await academyService.getEnquiryMessages(thread.id);
      const latestThread = res.thread || thread;
      const uid = customerIdRef.current;
      const isOwnerThread = Boolean(uid && latestThread.academyOwnerUserId === uid);
      const clearedThread = {
        ...latestThread,
        ...(isOwnerThread ? { unreadForOwner: 0 } : { unreadForEnquirer: 0 }),
      };
      setActiveThread(clearedThread);
      setThreadMessages(res.messages || []);
      await academyService.markEnquiryRead(thread.id).catch(() => {});
      if (isOwnerThread) {
        setReceivedThreads((prev) => upsertSortedThread(prev, clearedThread));
      } else {
        setSentThreads((prev) => upsertSortedThread(prev, clearedThread));
      }
      window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
    } catch (err) {
      setError(extractApiError(err, 'Unable to load conversation.'));
    }
  }, []);

  useEffect(() => {
    if (myAcademiesQuery.data) {
      setAcademies(myAcademiesQuery.data);
    }
  }, [myAcademiesQuery.data]);

  useEffect(() => {
    if (myEnquiriesQuery.data) {
      setReceivedThreads(sortThreadsByLatest(myEnquiriesQuery.data.receivedThreads || []));
      setSentThreads(sortThreadsByLatest(myEnquiriesQuery.data.sentThreads || []));
    }
  }, [myEnquiriesQuery.data]);

  const loadAll = useCallback(async () => {
    if (!customerUser) {
      setLoading(false);
      return;
    }
    if (!myAcademiesQuery.data || !myEnquiriesQuery.data) {
      setLoading(true);
    }
    try {
      const [acRes, enqRes] = await Promise.all([
        myAcademiesQuery.refetch(),
        myEnquiriesQuery.refetch(),
      ]);
      if (acRes.data) setAcademies(acRes.data);
      if (enqRes.data) {
        setReceivedThreads(sortThreadsByLatest(enqRes.data.receivedThreads || []));
        setSentThreads(sortThreadsByLatest(enqRes.data.sentThreads || []));
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to load My Academy dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [customerUser, myAcademiesQuery, myEnquiriesQuery]);

  useEffect(() => {
    if (!customerUser) {
      setLoading(false);
      return;
    }
    if (myAcademiesQuery.data && myEnquiriesQuery.data) {
      setLoading(false);
      return;
    }
    if (!myAcademiesQuery.isLoading && !myEnquiriesQuery.isLoading) {
      setLoading(false);
    }
  }, [
    customerUser,
    myAcademiesQuery.data,
    myEnquiriesQuery.data,
    myAcademiesQuery.isLoading,
    myEnquiriesQuery.isLoading,
  ]);

  // Sync URL query params (?tab=enquiries&thread=... or ?tab=connections&academyId=...)
  useEffect(() => {
    if (initialTabParam === 'enquiries' || threadParam) {
      setTab('enquiries');
    } else if (initialTabParam === 'connections') {
      setTab('connections');
    } else if (initialTabParam === 'academies') {
      setTab('academies');
    }
    if (academyIdParam) {
      setSelectedConnAcademyId(academyIdParam);
    }
  }, [initialTabParam, threadParam, academyIdParam]);

  useEffect(() => {
    if (!selectedConnAcademyId && academies.length > 0) {
      setSelectedConnAcademyId(academies[0].id);
    }
  }, [academies, selectedConnAcademyId]);

  const loadAcademyConnections = useCallback(async (targetAcademyId: string) => {
    if (!targetAcademyId || !customerUser) return;
    setConnLoading(true);
    try {
      const res = await academyService.getAcademyConnections(targetAcademyId);
      setConnData(res);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load academy connections.'));
    } finally {
      setConnLoading(false);
    }
  }, [customerUser]);

  useEffect(() => {
    if (tab === 'connections' && selectedConnAcademyId) {
      void loadAcademyConnections(selectedConnAcademyId);
    }
  }, [tab, selectedConnAcademyId, loadAcademyConnections]);

  useEffect(() => {
    if (!customerUser || loading || !threadParam) return;
    if (activeThreadRef.current?.id === threadParam) return;
    const match =
      receivedThreads.find((t) => t.id === threadParam) ||
      sentThreads.find((t) => t.id === threadParam);
    if (match) {
      openThread(match);
    } else {
      academyService
        .getEnquiryMessages(threadParam)
        .then((res) => {
          if (res.thread) {
            openThread(res.thread);
          }
        })
        .catch(() => {});
    }
  }, [customerUser, loading, threadParam, receivedThreads, sentThreads, openThread]);

  // Join dedicated enquiry thread room while viewing an active thread, and resync on reconnect
  useEffect(() => {
    if (!customerUser || !activeThread?.id) return;
    const threadId = activeThread.id;
    const socket = getSocketClient();
    let disposed = false;

    const joinThreadRoom = () => {
      authService.ensureFreshCustomerToken().then((freshToken) => {
        if (disposed) return;
        const tok = freshToken || authService.getCustomerToken();
        if (tok) {
          socket.emit('enquiry:join', { token: tok, threadId });
        }
      });
    };

    const resyncActiveThread = () => {
      academyService
        .getEnquiryMessages(threadId)
        .then((res) => {
          if (disposed || activeThreadRef.current?.id !== threadId) return;
          setThreadMessages(res.messages || []);
          academyService.markEnquiryRead(threadId).catch(() => {});
        })
        .catch(() => {});
    };

    joinThreadRoom();

    const onSocketReconnect = () => {
      joinThreadRoom();
      resyncActiveThread();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        joinThreadRoom();
        resyncActiveThread();
      }
    };

    socket.on('connect', onSocketReconnect);
    socket.io?.on?.('reconnect', onSocketReconnect);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      disposed = true;
      socket.off('connect', onSocketReconnect);
      socket.io?.off?.('reconnect', onSocketReconnect);
      document.removeEventListener('visibilitychange', onVisibility);
      socket.emit('enquiry:leave', { threadId });
    };
  }, [customerUser?.id, activeThread?.id]);

  // Listen to Socket.IO real-time enquiry updates (received & sent threads)
  useEffect(() => {
    const syncThreadSummary = (incomingThread: AcademyEnquiryThread) => {
      const uid = customerIdRef.current;
      const isOpen = activeThreadRef.current?.id === incomingThread.id;
      const isOwnerThread = Boolean(uid && incomingThread.academyOwnerUserId === uid);
      const patched: AcademyEnquiryThread = isOpen
        ? {
            ...incomingThread,
            ...(isOwnerThread ? { unreadForOwner: 0 } : { unreadForEnquirer: 0 }),
          }
        : incomingThread;

      if (isOwnerThread) {
        setReceivedThreads((prev) => upsertSortedThread(prev, patched));
      } else if (!uid || incomingThread.enquirerUserId === uid) {
        setSentThreads((prev) => upsertSortedThread(prev, patched));
      }

      if (isOpen) {
        setActiveThread(patched);
      }
    };

    const onEnquiry = (ev: Event) => {
      const detail = (ev as CustomEvent).detail as {
        threadId?: string;
        message?: AcademyEnquiryMessage;
        thread?: AcademyEnquiryThread;
      };
      if (!detail) return;
      if (detail.thread) {
        syncThreadSummary(detail.thread);
      }
      const openThreadObj = activeThreadRef.current;
      if (openThreadObj && detail.threadId === openThreadObj.id && detail.message) {
        setThreadMessages((prev) =>
          prev.some((m) => m.id === detail.message!.id) ? prev : [...prev, detail.message!]
        );
        if (detail.message.senderUserId !== customerIdRef.current) {
          academyService.markEnquiryRead(openThreadObj.id).catch(() => {});
          window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
        }
      }
    };

    const onEnquiryRead = (ev: Event) => {
      const detail = (ev as CustomEvent).detail as {
        threadId?: string;
        thread?: AcademyEnquiryThread;
      };
      if (detail?.thread) {
        syncThreadSummary(detail.thread);
      }
    };

    const socket = getSocketClient();
    const resyncListOnConnect = () => {
      if (!customerIdRef.current) return;
      academyService
        .listMyEnquiries()
        .then((enq) => {
          setReceivedThreads(sortThreadsByLatest(enq.receivedThreads || []));
          setSentThreads(sortThreadsByLatest(enq.sentThreads || []));
        })
        .catch(() => {});
    };

    window.addEventListener('maidanlive:enquiry-message', onEnquiry);
    window.addEventListener('maidanlive:enquiry-read', onEnquiryRead);
    socket.io?.on?.('reconnect', resyncListOnConnect);
    return () => {
      window.removeEventListener('maidanlive:enquiry-message', onEnquiry);
      window.removeEventListener('maidanlive:enquiry-read', onEnquiryRead);
      socket.io?.off?.('reconnect', resyncListOnConnect);
    };
  }, []);

  const allThreads = useMemo(() => {
    const byId = new Map<string, AcademyEnquiryThread>();
    for (const th of [...receivedThreads, ...sentThreads]) {
      byId.set(th.id, th);
    }
    return sortThreadsByLatest(Array.from(byId.values()));
  }, [receivedThreads, sentThreads]);

  useEffect(() => {
    if (activeThread) {
      setTimeout(() => msgEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  }, [threadMessages, activeThread?.id]);

  if (!customerUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {t('auth.signInRequired', 'Sign in Required')}
        </h1>
        <Link to="/login" className="inline-flex px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold">
          {t('nav.signIn', 'Sign In')}
        </Link>
      </div>
    );
  }

  const handleToggleAdmission = async (ac: AcademyData) => {
    setError(null);
    try {
      const res = await academyService.toggleAdmission(ac.id, !ac.admissionOpen);
      setAcademies((prev) =>
        prev.map((item) => (item.id === ac.id ? { ...item, admissionOpen: res.admissionOpen } : item))
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.myAcademies(customerScope) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.academiesRoot });
      setSuccess(`${ac.name} admissions marked ${res.admissionOpen ? 'OPEN' : 'CLOSED'}.`);
    } catch (err) {
      setError(extractApiError(err, 'Unable to toggle admission status.'));
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyInput.trim()) return;
    setSendingReply(true);
    try {
      const res = await academyService.sendEnquiryMessage(activeThread.id, replyInput.trim());
      setThreadMessages((prev) =>
        prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
      );
      if (res.thread) {
        const isOwnerThread = res.thread.academyOwnerUserId === customerUser.id;
        const patched = {
          ...res.thread,
          ...(isOwnerThread ? { unreadForOwner: 0 } : { unreadForEnquirer: 0 }),
        };
        setActiveThread(patched);
        if (isOwnerThread) {
          setReceivedThreads((prev) => upsertSortedThread(prev, patched));
        } else {
          setSentThreads((prev) => upsertSortedThread(prev, patched));
        }
      }
      setReplyInput('');
      void queryClient.invalidateQueries({ queryKey: queryKeys.myEnquiries(customerScope) });
    } catch (err) {
      setError(extractApiError(err, 'Unable to send reply.'));
    } finally {
      setSendingReply(false);
    }
  };

  const handleUpdateTrialStatus = async (status: 'CONFIRMED' | 'RESCHEDULED') => {
    if (!activeThread) return;
    setTrialBusy(true);
    setError(null);
    try {
      const res = await academyService.updateTrialBookingStatus(activeThread.id, {
        status,
        ...(status === 'RESCHEDULED'
          ? {
              preferredDate: rescheduleDate || activeThread.trialBooking?.preferredDate,
              preferredSlot: rescheduleSlot || activeThread.trialBooking?.preferredSlot,
              note: rescheduleNote.trim() || undefined,
            }
          : {
              note: rescheduleNote.trim() || undefined,
            }),
      });
      if (res.message) {
        setThreadMessages((prev) =>
          prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
        );
      }
      if (res.thread) {
        const patched = { ...res.thread, unreadForOwner: 0 };
        setActiveThread(patched);
        setReceivedThreads((prev) => upsertSortedThread(prev, patched));
      }
      setRescheduleMode(false);
      setRescheduleNote('');
      setSuccess(
        status === 'CONFIRMED'
          ? 'Trial session slot confirmed and athlete notified.'
          : 'New trial slot suggestion sent to athlete.'
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.myEnquiries(customerScope) });
    } catch (err) {
      setError(extractApiError(err, 'Unable to update trial slot status.'));
    } finally {
      setTrialBusy(false);
    }
  };

  const totalUnreadInbox = allThreads.reduce((s, t) => {
    const isOwnerThread = t.academyOwnerUserId === customerUser.id;
    return s + (isOwnerThread ? t.unreadForOwner || 0 : t.unreadForEnquirer || 0);
  }, 0);

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {t('academy.dashboardTitle', 'My Academy Dashboard')}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage admission open/closed status, update details, and reply live to student enquiries.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 gap-1">
        <button
          type="button"
          onClick={() => {
            setTab('academies');
            setSearchParams({}, { replace: true });
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${
            tab === 'academies' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>My Academies ({academies.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('connections');
            setSearchParams(
              selectedConnAcademyId
                ? { tab: 'connections', academyId: selectedConnAcademyId }
                : { tab: 'connections' },
              { replace: true }
            );
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${
            tab === 'connections' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Connections &amp; Roster</span>
          {(connData?.incomingRequests.length || 0) > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[11px] font-bold tabular-nums">
              {connData?.incomingRequests.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('enquiries');
            setSearchParams({ tab: 'enquiries' }, { replace: true });
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${
            tab === 'enquiries' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <MessageCircle className="w-4 h-4" />
          <span>Enquiry Inbox</span>
          {totalUnreadInbox > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#EA580C] text-white text-[11px] font-bold tabular-nums">
              {totalUnreadInbox}
            </span>
          )}
        </button>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {loading ? (
        <div className="h-56 rounded-2xl bg-slate-100 animate-pulse" />
      ) : tab === 'academies' ? (
        academies.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
            <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
            <h2 className="font-display text-lg font-bold text-slate-900">No Academies Found</h2>
            <p className="text-sm text-slate-500">
              You do not own any academy listings on this account.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {academies.map((ac) => (
              <div
                key={ac.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4"
              >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            ac.approvalStatus === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ac.approvalStatus === 'REJECTED' || ac.approvalStatus === 'SUSPENDED'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ac.approvalStatus.replace(/_/g, ' ')}
                        </span>
                        {ac.hasPendingReverification && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-xs font-semibold">
                            <Clock className="w-3 h-3" />
                            Updates Pending Admin Approval (Live Listing Intact)
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500 tabular-nums">
                          <Eye className="w-3.5 h-3.5" />
                          {ac.viewsCount || 0} views
                        </span>
                      </div>

                      <h2 className="font-display text-xl font-bold text-slate-900">{ac.name}</h2>
                      <p className="text-xs text-slate-500">
                        {ac.city}, {ac.state} · {ac.images?.length || 0} photos ·{' '}
                        {ac.enquiryStats?.total || 0} enquiries
                      </p>
                      {(ac.rejectionReason || ac.infoRequestReason || ac.suspensionReason) && (
                        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                          Reviewer Note: {ac.suspensionReason || ac.rejectionReason || ac.infoRequestReason}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleAdmission(ac)}
                        className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border ${
                          ac.admissionOpen
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-slate-100 border-slate-300 text-slate-700'
                        }`}
                      >
                        {ac.admissionOpen ? (
                          <ToggleRight className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <ToggleLeft className="w-4 h-4 text-slate-500" />
                        )}
                        {ac.admissionOpen ? 'Admission Open' : 'Admission Closed'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedConnAcademyId(ac.id);
                          setTab('connections');
                          setSearchParams({ tab: 'connections', academyId: ac.id }, { replace: true });
                        }}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold"
                      >
                        <Users className="w-4 h-4" />
                        Connections
                      </button>

                      <Link
                        to={`/academies/${ac.id}/edit`}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                      >
                        <Edit3 className="w-4 h-4" />
                        Edit All Details
                      </Link>

                      {ac.approvalStatus === 'APPROVED' && (
                        <Link
                          to={`/academies/${ac.id}`}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                        >
                          <ExternalLink className="w-4 h-4" />
                          Public Page
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
            ))}
          </div>
        )
      ) : tab === 'connections' ? (
        academies.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
            <Users className="w-10 h-10 text-slate-400 mx-auto" />
            <h2 className="font-display text-lg font-bold text-slate-900">No Academies Linked</h2>
            <p className="text-sm text-slate-500">
              You do not have an owned sports academy listing to manage here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Academy selector & policy bar */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Managing Academy
                </label>
                <select
                  value={selectedConnAcademyId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedConnAcademyId(nextId);
                    setSearchParams({ tab: 'connections', academyId: nextId }, { replace: true });
                  }}
                  className="min-h-[40px] px-3 py-1.5 text-sm font-bold text-slate-900 border border-slate-300 rounded-xl bg-white"
                >
                  {academies.map((ac) => (
                    <option key={ac.id} value={ac.id}>
                      {ac.name} ({ac.city})
                    </option>
                  ))}
                </select>
              </div>
              {connData && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-semibold">
                    Your Role: {connData.myRole || 'OWNER'}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                    Policy: {connData.affiliationMode === 'SINGLE' ? 'Single Academy' : 'Multiple Academies'}
                  </span>
                </div>
              )}
            </div>

            {connLoading || !connData ? (
              <div className="h-48 rounded-2xl bg-slate-100 animate-pulse" />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Incoming Player Connection Requests */}
                <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Incoming Player Requests ({connData.incomingRequests.length})
                    </h2>
                  </div>
                  {connData.incomingRequests.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No pending join requests from players right now.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {connData.incomingRequests.map((reqItem) => (
                        <div
                          key={reqItem.id}
                          className="border border-slate-200 rounded-xl p-3.5 space-y-2.5 bg-slate-50/70"
                        >
                          <div className="flex items-center gap-3">
                            <TeamAvatar
                              logoUrl={resolveApiMediaUrl(reqItem.playerPhotoUrl)}
                              name={reqItem.playerName || 'Player'}
                              size="sm"
                              variant="player"
                              fallbackMode="initials"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-sm text-slate-900 truncate">
                                  {reqItem.playerName}
                                </span>
                                {reqItem.isVerifiedPlayer && (
                                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 flex flex-wrap gap-2">
                                {reqItem.uniquePlayerId && (
                                  <span className="font-mono font-semibold text-emerald-700">
                                    {reqItem.uniquePlayerId}
                                  </span>
                                )}
                                {(reqItem.playerCity || reqItem.playerState) && (
                                  <span>
                                    {[reqItem.playerCity, reqItem.playerState].filter(Boolean).join(', ')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          {reqItem.message && (
                            <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2">
                              &ldquo;{reqItem.message}&rdquo;
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={connActionBusy}
                              onClick={async () => {
                                setConnActionBusy(true);
                                setError(null);
                                try {
                                  await academyService.respondToConnectionRequest(reqItem.id, 'ACCEPT');
                                  setSuccess(`${reqItem.playerName} is now connected to your academy.`);
                                  await loadAcademyConnections(selectedConnAcademyId);
                                } catch (err) {
                                  setError(extractApiError(err, 'Unable to approve player connection request.'));
                                } finally {
                                  setConnActionBusy(false);
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={connActionBusy}
                              onClick={() => {
                                setRejectReason('');
                                setRejectTarget(reqItem);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </button>
                            {(reqItem.uniquePlayerId || reqItem.playerProfileId) && (
                              <Link
                                to={`/players/${encodeURIComponent(reqItem.uniquePlayerId || reqItem.playerProfileId || '')}`}
                                className="ml-auto text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline"
                              >
                                View Player Card →
                              </Link>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Search & Invite Players / Coaches / Managers */}
                <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-[#EA580C]" />
                    Invite Player by ID or Name
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={playerSearchQ}
                        onChange={(e) => setPlayerSearchQ(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (playerSearchQ.trim().length >= 2) {
                              setSearchingPlayers(true);
                              academyService
                                .searchPlayersForAcademy(playerSearchQ.trim())
                                .then((list) => setPlayerSearchResults(list))
                                .catch((err) => setError(extractApiError(err, 'Search failed.')))
                                .finally(() => setSearchingPlayers(false));
                            }
                          }
                        }}
                        placeholder="MLP-0000001 or player name..."
                        className="w-full min-h-[40px] pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={searchingPlayers || playerSearchQ.trim().length < 2}
                      onClick={() => {
                        setSearchingPlayers(true);
                        academyService
                          .searchPlayersForAcademy(playerSearchQ.trim())
                          .then((list) => setPlayerSearchResults(list))
                          .catch((err) => setError(extractApiError(err, 'Player search failed.')))
                          .finally(() => setSearchingPlayers(false));
                      }}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50"
                    >
                      {searchingPlayers ? 'Searching...' : 'Search Players'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as 'PLAYER' | 'COACH' | 'MANAGER')}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="PLAYER">Invite as Player</option>
                      {(connData.myRole === 'OWNER' || connData.myRole === 'MANAGER') && (
                        <option value="COACH">Invite as Coach</option>
                      )}
                      {connData.myRole === 'OWNER' && (
                        <option value="MANAGER">Invite as Manager</option>
                      )}
                    </select>
                    <input
                      type="text"
                      maxLength={200}
                      value={inviteMessage}
                      onChange={(e) => setInviteMessage(e.target.value)}
                      placeholder="Optional invitation note..."
                      className="min-h-[38px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>

                  {playerSearchResults.length > 0 && (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-56 overflow-y-auto">
                      {playerSearchResults.map((pl) => (
                        <div key={pl.playerProfileId} className="p-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <TeamAvatar
                              logoUrl={resolveApiMediaUrl(pl.profilePhotoUrl)}
                              name={pl.fullName}
                              size="sm"
                              variant="player"
                              fallbackMode="initials"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-slate-900 truncate">{pl.fullName}</div>
                              <div className="text-[11px] text-slate-500 font-mono">
                                {pl.uniquePlayerId}
                                {pl.city ? ` · ${pl.city}` : ''}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={connActionBusy}
                            onClick={async () => {
                              setConnActionBusy(true);
                              setError(null);
                              try {
                                await academyService.invitePlayerToAcademy(selectedConnAcademyId, {
                                  playerProfileId: pl.playerProfileId,
                                  uniquePlayerId: pl.uniquePlayerId,
                                  requestedRole: inviteRole,
                                  message: inviteMessage.trim() || undefined,
                                });
                                setSuccess(`Invitation sent to ${pl.fullName} (${pl.uniquePlayerId}).`);
                                setInviteMessage('');
                                await loadAcademyConnections(selectedConnAcademyId);
                              } catch (err) {
                                setError(extractApiError(err, 'Unable to send academy invitation.'));
                              } finally {
                                setConnActionBusy(false);
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-xs font-bold shrink-0 disabled:opacity-50"
                          >
                            Invite
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {connData.outgoingInvitations.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <div className="text-xs font-bold text-slate-700">
                        Pending Outgoing Invitations ({connData.outgoingInvitations.length})
                      </div>
                      <div className="space-y-1.5">
                        {connData.outgoingInvitations.map((inv) => (
                          <div
                            key={inv.id}
                            className="flex items-center justify-between gap-2 text-xs bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-2"
                          >
                            <span className="truncate font-medium text-slate-800">
                              {inv.playerName} {inv.uniquePlayerId ? `(${inv.uniquePlayerId})` : ''} ·{' '}
                              <strong>{inv.requestedRole}</strong>
                            </span>
                            <button
                              type="button"
                              disabled={connActionBusy}
                              onClick={async () => {
                                setConnActionBusy(true);
                                try {
                                  await academyService.cancelConnectionRequest(inv.id);
                                  setSuccess('Invitation cancelled.');
                                  await loadAcademyConnections(selectedConnAcademyId);
                                } catch (err) {
                                  setError(extractApiError(err, 'Unable to cancel invitation.'));
                                } finally {
                                  setConnActionBusy(false);
                                }
                              }}
                              className="text-red-700 font-bold hover:underline shrink-0"
                            >
                              Cancel
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                {/* Active Connected Members & Role Management */}
                <section className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Connected Academy Roster ({connData.members.length})
                  </h2>
                  {connData.members.length === 0 ? (
                    <p className="text-xs text-slate-500">No connected members yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {connData.members.map((m) => {
                        const canOwnerChangeRole = connData.myRole === 'OWNER' && !m.isOwner;
                        const canRemoveMember =
                          !m.isOwner &&
                          (connData.myRole === 'OWNER' ||
                            (connData.myRole === 'MANAGER' && m.roleInAcademy === 'PLAYER'));
                        return (
                          <div
                            key={m.id}
                            className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <TeamAvatar
                                logoUrl={resolveApiMediaUrl(m.profilePhotoUrl)}
                                name={m.fullName || 'Member'}
                                size="sm"
                                variant="player"
                                fallbackMode="initials"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-sm text-slate-900 truncate">
                                    {m.fullName}
                                  </span>
                                  {m.isVerifiedPlayer && (
                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  )}
                                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-bold">
                                    {m.roleInAcademy}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-500 flex flex-wrap gap-2 mt-0.5">
                                  {m.uniquePlayerId && (
                                    <Link
                                      to={`/players/${encodeURIComponent(m.uniquePlayerId)}`}
                                      className="font-mono font-semibold text-emerald-700 hover:underline"
                                    >
                                      {m.uniquePlayerId}
                                    </Link>
                                  )}
                                  {m.joinedAt && (
                                    <span>
                                      Joined{' '}
                                      {new Date(m.joinedAt).toLocaleDateString('en-IN', {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric',
                                      })}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {canOwnerChangeRole && (
                                <select
                                  aria-label={`Change role for ${m.fullName}`}
                                  disabled={connActionBusy}
                                  value={m.roleInAcademy}
                                  onChange={async (e) => {
                                    const nextRole = e.target.value as 'PLAYER' | 'COACH' | 'MANAGER';
                                    setConnActionBusy(true);
                                    setError(null);
                                    try {
                                      await academyService.updateMemberRole(
                                        selectedConnAcademyId,
                                        m.userId,
                                        nextRole
                                      );
                                      setSuccess(`${m.fullName} role updated to ${nextRole}.`);
                                      await loadAcademyConnections(selectedConnAcademyId);
                                    } catch (err) {
                                      setError(extractApiError(err, 'Unable to update member role.'));
                                    } finally {
                                      setConnActionBusy(false);
                                    }
                                  }}
                                  className="min-h-[36px] px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                                >
                                  <option value="PLAYER">Player</option>
                                  <option value="COACH">Coach</option>
                                  <option value="MANAGER">Manager</option>
                                </select>
                              )}

                              {canRemoveMember && (
                                <button
                                  type="button"
                                  disabled={connActionBusy}
                                  onClick={() => {
                                    setRemoveReason('');
                                    setRemoveTarget(m);
                                  }}
                                  className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold"
                                >
                                  <UserMinus className="w-3.5 h-3.5" />
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Connection / Removal / Leave History */}
                {connData.history.length > 0 && (
                  <section className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Connection &amp; Removal History
                    </h3>
                    <div className="divide-y divide-slate-100 text-xs">
                      {connData.history.slice(0, 15).map((h) => (
                        <div key={h.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-bold text-slate-800">{h.playerName}</span>{' '}
                            {h.uniquePlayerId && (
                              <span className="font-mono text-slate-500">({h.uniquePlayerId})</span>
                            )}{' '}
                            ·{' '}
                            <span className="font-semibold text-slate-700">{h.status}</span>
                            {h.reason && <span className="text-slate-600"> — {h.reason}</span>}
                          </div>
                          {h.timestamp && (
                            <span className="text-slate-400">
                              {new Date(h.timestamp).toLocaleDateString('en-IN')}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        )
      ) : (
        /* Real-Time Enquiry Inbox */
        <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col max-h-[580px]">
            <div className="px-4 py-3 border-b border-slate-100 space-y-2">
              <div className="font-bold text-sm text-slate-900">
                Admission &amp; Trial Inbox ({allThreads.length})
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                {(
                  [
                    { key: 'ALL' as const, label: 'All' },
                    {
                      key: 'TRIALS' as const,
                      label: `Trials (${allThreads.filter((t) => t.enquiryKind === 'TRIAL_BOOKING').length})`,
                    },
                    { key: 'GENERAL' as const, label: 'General' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setEnquiryFilter(item.key)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                      enquiryFilter === item.key
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {(() => {
                const visibleThreads = allThreads.filter((t) => {
                  if (enquiryFilter === 'TRIALS') return t.enquiryKind === 'TRIAL_BOOKING';
                  if (enquiryFilter === 'GENERAL') return t.enquiryKind !== 'TRIAL_BOOKING';
                  return true;
                });
                if (visibleThreads.length === 0) {
                  return (
                    <div className="p-6 text-center text-xs text-slate-500">
                      No matching threads in this view.
                    </div>
                  );
                }
                return visibleThreads.map((th) => {
                  const isOwnerThread = th.academyOwnerUserId === customerUser.id;
                  const unread = isOwnerThread ? th.unreadForOwner : th.unreadForEnquirer;
                  const active = activeThread?.id === th.id;
                  const isTrial = th.enquiryKind === 'TRIAL_BOOKING' && th.trialBooking;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => {
                        setRescheduleMode(false);
                        setSearchParams({ tab: 'enquiries', thread: th.id }, { replace: true });
                        openThread(th);
                      }}
                      className={`w-full text-left p-4 transition-colors ${
                        active ? 'bg-orange-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-slate-900 truncate">
                          {isOwnerThread ? th.enquirerName : th.academyName}
                        </span>
                        {unread > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#EA580C] text-white text-[10px] font-bold tabular-nums">
                            {unread}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-emerald-700 font-semibold truncate">
                        {isTrial
                          ? `Trial · ${th.trialBooking!.sportName} · ${th.trialBooking!.preferredDate} (${th.trialBooking!.status})`
                          : `${th.academyName}${th.sportInterest ? ` · ${th.sportInterest}` : ''}`}
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-1">{th.lastMessagePreview}</p>
                    </button>
                  );
                });
              })()}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col h-[580px]">
            {!activeThread ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-sm gap-2">
                <MessageCircle className="w-8 h-8" />
                <span>Select a student or academy enquiry thread to view &amp; reply live</span>
              </div>
            ) : (
              <>
                <div className="pb-3 border-b border-slate-100 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">
                        {activeThread.academyOwnerUserId === customerUser.id
                          ? activeThread.enquirerName
                          : activeThread.academyName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {activeThread.academyName}
                        {activeThread.sportInterest ? ` · Sport: ${activeThread.sportInterest}` : ''}
                        {activeThread.ageGroup ? ` · Age: ${activeThread.ageGroup}` : ''}
                      </div>
                    </div>
                  </div>

                  {activeThread.enquiryKind === 'TRIAL_BOOKING' && activeThread.trialBooking && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                          <Calendar className="w-3.5 h-3.5 text-[#EA580C]" />
                          Trial Session · {activeThread.trialBooking.sportName}
                        </span>
                        <span
                          className={`font-bold tabular-nums ${
                            activeThread.trialBooking.status === 'CONFIRMED'
                              ? 'text-emerald-700'
                              : activeThread.trialBooking.status === 'RESCHEDULED'
                                ? 'text-amber-700'
                                : 'text-[#EA580C]'
                          }`}
                        >
                          {activeThread.trialBooking.status}
                        </span>
                      </div>

                      <div className="text-slate-600 tabular-nums">
                        {activeThread.trialBooking.preferredDate} · {activeThread.trialBooking.preferredSlot} ·{' '}
                        {activeThread.trialBooking.experienceLevel}
                      </div>

                      {activeThread.academyOwnerUserId === customerUser.id && (
                        <>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {activeThread.trialBooking.status !== 'CONFIRMED' && (
                              <button
                                type="button"
                                disabled={trialBusy}
                                onClick={() => handleUpdateTrialStatus('CONFIRMED')}
                                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Confirm Trial Slot</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={trialBusy}
                              onClick={() => {
                                setRescheduleDate(activeThread.trialBooking?.preferredDate || '');
                                setRescheduleSlot(activeThread.trialBooking?.preferredSlot || '');
                                setRescheduleMode((v) => !v);
                              }}
                              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-semibold"
                            >
                              <Clock className="w-3.5 h-3.5" />
                              <span>{rescheduleMode ? 'Cancel Reschedule' : 'Suggest Another Time'}</span>
                            </button>
                          </div>

                          {rescheduleMode && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                              <input
                                type="date"
                                value={rescheduleDate}
                                onChange={(e) => setRescheduleDate(e.target.value)}
                                className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs tabular-nums"
                              />
                              <input
                                type="text"
                                value={rescheduleSlot}
                                onChange={(e) => setRescheduleSlot(e.target.value)}
                                placeholder="e.g. Evening 5:30 PM"
                                className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
                              />
                              <button
                                type="button"
                                disabled={trialBusy}
                                onClick={() => handleUpdateTrialStatus('RESCHEDULED')}
                                className="min-h-[38px] px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold disabled:opacity-50"
                              >
                                {trialBusy ? 'Saving...' : 'Send New Slot'}
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto py-4 space-y-3">
                  {threadMessages.map((msg) => {
                    const isMine = msg.senderUserId === customerUser.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col max-w-[80%] ${
                          isMine ? 'ml-auto items-end' : 'mr-auto items-start'
                        }`}
                      >
                        <div
                          className={`px-3.5 py-2.5 rounded-2xl text-sm ${
                            isMine
                              ? 'bg-slate-900 text-white rounded-br-xs'
                              : 'bg-slate-100 text-slate-900 rounded-bl-xs'
                          }`}
                        >
                          <div className="text-[10px] opacity-70 font-semibold mb-0.5">
                            {msg.senderName}
                          </div>
                          <p className="whitespace-pre-wrap">{msg.message}</p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={msgEndRef} />
                </div>

                <form onSubmit={handleSendReply} className="pt-3 border-t border-slate-100 flex gap-2">
                  <input
                    type="text"
                    value={replyInput}
                    onChange={(e) => setReplyInput(e.target.value)}
                    placeholder="Type a real-time reply..."
                    className="flex-1 min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                  <button
                    type="submit"
                    disabled={sendingReply || !replyInput.trim()}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    Reply
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Reject Request Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => !connActionBusy && setRejectTarget(null)}
        title="Reject Player Connection Request"
        subtitle={rejectTarget ? `${rejectTarget.playerName} (${rejectTarget.uniquePlayerId || ''})` : ''}
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!rejectTarget) return;
            setConnActionBusy(true);
            setError(null);
            try {
              await academyService.respondToConnectionRequest(
                rejectTarget.id,
                'REJECT',
                rejectReason.trim() || undefined
              );
              setSuccess(`Connection request from ${rejectTarget.playerName} declined.`);
              setRejectTarget(null);
              await loadAcademyConnections(selectedConnAcademyId);
            } catch (err) {
              setError(extractApiError(err, 'Unable to reject request.'));
            } finally {
              setConnActionBusy(false);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reason (Optional)
            </label>
            <textarea
              rows={3}
              maxLength={350}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Batch currently full, please apply next season..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={connActionBusy}
              onClick={() => setRejectTarget(null)}
              className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={connActionBusy}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
            >
              {connActionBusy ? 'Declining...' : 'Confirm Reject'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Remove Member Modal (Mandatory Reason) */}
      <Modal
        open={Boolean(removeTarget)}
        onClose={() => !connActionBusy && setRemoveTarget(null)}
        title="Remove Member from Academy"
        subtitle={removeTarget ? `${removeTarget.fullName} · ${removeTarget.roleInAcademy}` : ''}
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!removeTarget || removeReason.trim().length < 3) return;
            setConnActionBusy(true);
            setError(null);
            try {
              await academyService.removeAcademyMember(
                selectedConnAcademyId,
                removeTarget.userId,
                removeReason.trim()
              );
              setSuccess(`${removeTarget.fullName} was removed from the academy. Match stats remain preserved.`);
              setRemoveTarget(null);
              await loadAcademyConnections(selectedConnAcademyId);
            } catch (err) {
              setError(extractApiError(err, 'Unable to remove member.'));
            } finally {
              setConnActionBusy(false);
            }
          }}
          className="space-y-4"
        >
          <p className="text-xs text-slate-600">
            Removing a member unlinks this academy from their Player ID card while preserving all historical match stats and achievements.
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Removal Reason (Required) *
            </label>
            <textarea
              rows={3}
              required
              minLength={3}
              maxLength={350}
              value={removeReason}
              onChange={(e) => setRemoveReason(e.target.value)}
              placeholder="Explain why this member is being removed..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={connActionBusy}
              onClick={() => setRemoveTarget(null)}
              className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={connActionBusy || removeReason.trim().length < 3}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
            >
              {connActionBusy ? 'Removing...' : 'Confirm Remove'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

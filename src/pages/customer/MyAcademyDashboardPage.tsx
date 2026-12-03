import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  MessageCircle,
  Plus,
  Send,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import {
  AcademyData,
  AcademyEnquiryMessage,
  AcademyEnquiryThread,
} from '../../types/index.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { authService } from '../../services/auth/authService.ts';
import { getSocketClient } from '../../services/socket/socketClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { Modal } from '../../components/common/Modal.tsx';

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
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTabParam = searchParams.get('tab');
  const threadParam = searchParams.get('thread');

  const [tab, setTab] = useState<'academies' | 'enquiries'>(
    initialTabParam === 'enquiries' || Boolean(threadParam) ? 'enquiries' : 'academies'
  );
  const [academies, setAcademies] = useState<AcademyData[]>([]);
  const [receivedThreads, setReceivedThreads] = useState<AcademyEnquiryThread[]>([]);
  const [sentThreads, setSentThreads] = useState<AcademyEnquiryThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Edit modal
  const [editingAcademy, setEditingAcademy] = useState<AcademyData | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [editMonthlyFee, setEditMonthlyFee] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Selected Chat Thread
  const [activeThread, setActiveThread] = useState<AcademyEnquiryThread | null>(null);
  const [threadMessages, setThreadMessages] = useState<AcademyEnquiryMessage[]>([]);
  const [replyInput, setReplyInput] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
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

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [acList, enq] = await Promise.all([
        academyService.getMyAcademies(),
        academyService.listMyEnquiries(),
      ]);
      setAcademies(acList);
      setReceivedThreads(sortThreadsByLatest(enq.receivedThreads || []));
      setSentThreads(sortThreadsByLatest(enq.sentThreads || []));
    } catch (err) {
      setError(extractApiError(err, 'Unable to load My Academy dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!customerUser) {
      setLoading(false);
      return;
    }
    loadAll();
  }, [customerUser?.id, loadAll]);

  // Sync URL query params (?tab=enquiries&thread=...)
  useEffect(() => {
    if (initialTabParam === 'enquiries' || threadParam) {
      setTab('enquiries');
    }
  }, [initialTabParam, threadParam]);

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
        <h1 className="font-display text-2xl font-bold text-slate-900">Sign in Required</h1>
        <Link to="/login" className="inline-flex px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold">
          Sign In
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
      setSuccess(`${ac.name} admissions marked ${res.admissionOpen ? 'OPEN' : 'CLOSED'}.`);
    } catch (err) {
      setError(extractApiError(err, 'Unable to toggle admission status.'));
    }
  };

  const openEdit = (ac: AcademyData) => {
    setEditingAcademy(ac);
    setEditName(ac.name);
    setEditDescription(ac.description || '');
    setEditMobile(ac.contactMobile || '');
    setEditMonthlyFee(
      ac.feeDetails?.monthlyFee !== null && ac.feeDetails?.monthlyFee !== undefined
        ? String(ac.feeDetails.monthlyFee)
        : ''
    );
    setEditAddress(ac.fullAddress || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAcademy) return;
    setSavingEdit(true);
    setError(null);
    try {
      const res = await academyService.updateAcademy(editingAcademy.id, {
        name: editName.trim(),
        description: editDescription.trim(),
        contactMobile: editMobile.trim(),
        fullAddress: editAddress.trim(),
        feeDetails: {
          ...editingAcademy.feeDetails,
          monthlyFee: editMonthlyFee.trim() ? Number(editMonthlyFee) : null,
        },
      });
      setEditingAcademy(null);
      setSuccess(
        res.pendingReverificationTriggered
          ? 'Updates submitted! Sensitive field edits are queued for admin re-verification while your approved listing remains live.'
          : 'Academy details updated.'
      );
      await loadAll();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update academy.'));
    } finally {
      setSavingEdit(false);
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
    } catch (err) {
      setError(extractApiError(err, 'Unable to send reply.'));
    } finally {
      setSendingReply(false);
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
            My Academy &amp; Admission Enquiries
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage admission open/closed status, update details, and reply live to student enquiries.
          </p>
        </div>

        <Link
          to="/academies/register"
          className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Register Another Academy
        </Link>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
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
            <h2 className="font-display text-lg font-bold text-slate-900">No Academies Registered Yet</h2>
            <p className="text-sm text-slate-500">
              List your sports academy to start receiving admissions and direct student enquiries.
            </p>
            <Link
              to="/academies/register"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Register Sports Academy
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {academies.map((ac) => (
              <div
                key={ac.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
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
                        Pending Re-Verification (Live Listing Intact)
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

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleAdmission(ac)}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-bold border ${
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
                    onClick={() => openEdit(ac)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                  >
                    <Edit3 className="w-4 h-4" />
                    Edit
                  </button>

                  {ac.approvalStatus === 'APPROVED' && (
                    <Link
                      to={`/academies/${ac.id}`}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Public Page
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Real-Time Enquiry Inbox */
        <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col max-h-[580px]">
            <div className="px-4 py-3 border-b border-slate-100 font-bold text-sm text-slate-900">
              Admission Threads ({allThreads.length})
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {allThreads.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No enquiries received or sent yet.
                </div>
              ) : (
                allThreads.map((th) => {
                  const isOwnerThread = th.academyOwnerUserId === customerUser.id;
                  const unread = isOwnerThread ? th.unreadForOwner : th.unreadForEnquirer;
                  const active = activeThread?.id === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => {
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
                        {th.academyName} {th.sportInterest ? `· ${th.sportInterest}` : ''}
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-1">{th.lastMessagePreview}</p>
                    </button>
                  );
                })
              )}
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
                <div className="pb-3 border-b border-slate-100 flex items-center justify-between gap-2">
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

      {/* Quick Edit Academy Modal */}
      <Modal
        open={Boolean(editingAcademy)}
        onClose={() => setEditingAcademy(null)}
        title={editingAcademy ? `Edit ${editingAcademy.name}` : 'Edit Academy'}
        subtitle="Non-sensitive updates apply immediately; sensitive address/name edits queue for admin re-verification"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Academy Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Mobile</label>
              <input
                type="text"
                value={editMobile}
                onChange={(e) => setEditMobile(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Fee (₹)</label>
              <input
                type="number"
                value={editMonthlyFee}
                onChange={(e) => setEditMonthlyFee(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Address</label>
            <input
              type="text"
              value={editAddress}
              onChange={(e) => setEditAddress(e.target.value)}
              className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">About Academy</label>
            <textarea
              rows={3}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingAcademy(null)}
              className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="px-5 py-2 rounded-lg bg-[#EA580C] text-white text-xs font-bold"
            >
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

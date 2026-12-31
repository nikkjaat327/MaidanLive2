import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCheck,
  Clock,
  Loader2,
  RefreshCw,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import {
  communityService,
  type FollowRequestItem,
} from '../../services/community/communityService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { AppImage } from '../../components/common/AppImage.tsx';

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

type TabKey = 'incoming' | 'sent';

export function FollowRequestsPage() {
  const { customerUser, customerLoading, refreshCustomer, socket } = useAuth();
  const { language } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const isHi = language === 'hi';
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<TabKey>('incoming');
  const [incoming, setIncoming] = useState<FollowRequestItem[]>([]);
  const [incomingTotal, setIncomingTotal] = useState(0);
  const [incomingPage, setIncomingPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [sent, setSent] = useState<FollowRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busyIds, setBusyIds] = useState<Record<string, 'ACCEPT' | 'REJECT' | 'CANCEL' | undefined>>({});
  const [bulkConfirm, setBulkConfirm] = useState<'ACCEPT_ALL' | 'REJECT_ALL' | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadIncoming = useCallback(
    async (page = 1, append = false) => {
      const res = await communityService.listFollowRequestsPage(page, 25);
      setIncoming((prev) => {
        if (!append) return res.requests;
        const seen = new Set(prev.map((r) => r.userId));
        return [...prev, ...res.requests.filter((r) => !seen.has(r.userId))];
      });
      setIncomingTotal(res.total);
      setIncomingPage(res.page);
      setHasMore(res.hasMore);
    },
    []
  );

  const loadSent = useCallback(async () => {
    const items = await communityService.listOutgoingFollowRequests();
    setSent(items);
  }, []);

  const loadAll = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (!customerUser) return;
      if (mode === 'initial') setLoading(true);
      else setRefreshing(true);
      setError(null);
      try {
        await Promise.all([loadIncoming(1, false), loadSent()]);
      } catch (err) {
        setError(extractApiError(err, 'Unable to load follow requests.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [customerUser, loadIncoming, loadSent]
  );

  useEffect(() => {
    if (!customerUser) return;
    void loadAll('initial');
  }, [customerUser, loadAll]);

  useEffect(() => {
    if (!customerUser || !socket) return;
    const handleSync = () => {
      void loadIncoming(1, false).catch(() => {});
      void loadSent().catch(() => {});
    };
    socket.on('community:follow-changed', handleSync);
    window.addEventListener('maidanlive:notification-updated', handleSync);
    return () => {
      socket.off('community:follow-changed', handleSync);
      window.removeEventListener('maidanlive:notification-updated', handleSync);
    };
  }, [customerUser, socket, loadIncoming, loadSent]);

  if (!customerLoading && !customerUser) {
    return <Navigate to="/login?next=/follow-requests" replace />;
  }

  async function handleRespond(followerUserId: string, action: 'ACCEPT' | 'REJECT') {
    if (busyIds[followerUserId]) return;
    setBusyIds((prev) => ({ ...prev, [followerUserId]: action }));
    setError(null);
    setSuccess(null);
    try {
      await communityService.respondFollowRequest(followerUserId, action);
      setIncoming((prev) => prev.filter((r) => r.userId !== followerUserId));
      setIncomingTotal((prev) => Math.max(0, prev - 1));
      void queryClient.invalidateQueries({ queryKey: ['userPrivate', 'followRequests'] });
      void queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      refreshCustomer();
      setSuccess(
        action === 'ACCEPT'
          ? isHi
            ? 'फ़ॉलो अनुरोध स्वीकार किया गया।'
            : 'Follow request accepted.'
          : isHi
            ? 'फ़ॉलो अनुरोध अस्वीकार किया गया।'
            : 'Follow request rejected.'
      );
      window.setTimeout(() => setSuccess(null), 2200);
    } catch (err) {
      const status =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { status?: number } }).response?.status
          : undefined;
      if (status === 409 || status === 404) {
        setIncoming((prev) => prev.filter((r) => r.userId !== followerUserId));
        setIncomingTotal((prev) => Math.max(0, prev - 1));
        void queryClient.invalidateQueries({ queryKey: ['userPrivate', 'followRequests'] });
      }
      setError(extractApiError(err, 'Unable to respond to follow request.'));
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[followerUserId];
        return next;
      });
    }
  }

  async function handleCancelOutgoing(targetUserId: string) {
    if (busyIds[targetUserId]) return;
    setBusyIds((prev) => ({ ...prev, [targetUserId]: 'CANCEL' }));
    setError(null);
    try {
      await communityService.cancelFollowRequest(targetUserId);
      setSent((prev) => prev.filter((r) => r.userId !== targetUserId));
      void queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      setSuccess(isHi ? 'फ़ॉलो अनुरोध रद्द किया गया।' : 'Follow request cancelled.');
      window.setTimeout(() => setSuccess(null), 2200);
    } catch (err) {
      setError(extractApiError(err, 'Unable to cancel follow request.'));
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[targetUserId];
        return next;
      });
    }
  }

  async function handleBulkAction(action: 'ACCEPT_ALL' | 'REJECT_ALL') {
    setBulkBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await communityService.bulkRespondFollowRequests(action);
      setIncoming([]);
      setIncomingTotal(0);
      setHasMore(false);
      setBulkConfirm(null);
      void queryClient.invalidateQueries({ queryKey: ['userPrivate', 'followRequests'] });
      void queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      refreshCustomer();
      setSuccess(
        action === 'ACCEPT_ALL'
          ? isHi
            ? `${res.processedCount} अनुरोध स्वीकार किए गए।`
            : `Accepted ${res.processedCount} follow request${res.processedCount === 1 ? '' : 's'}.`
          : isHi
            ? `${res.processedCount} अनुरोध अस्वीकार किए गए।`
            : `Rejected ${res.processedCount} follow request${res.processedCount === 1 ? '' : 's'}.`
      );
      window.setTimeout(() => setSuccess(null), 2600);
    } catch (err) {
      setError(extractApiError(err, 'Unable to process follow requests.'));
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleLoadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      await loadIncoming(incomingPage + 1, true);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load more follow requests.'));
    } finally {
      setLoadingMore(false);
    }
  }

  const surface = isDarkArena
    ? 'bg-[#121927] border-white/10 text-slate-100'
    : 'bg-white border-slate-200/80 text-[#0B162B] shadow-[0_4px_20px_rgba(15,23,42,0.05)]';
  const muted = isDarkArena ? 'text-slate-400' : 'text-slate-500';
  const subtleCard = isDarkArena
    ? 'bg-white/[0.03] border-white/10'
    : 'bg-slate-50/80 border-slate-200/80';

  return (
    <div className="w-full max-w-3xl lg:max-w-4xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/profile"
            aria-label="Back to profile"
            className={`w-10 h-10 rounded-xl border inline-flex items-center justify-center shrink-0 transition-colors ${
              isDarkArena
                ? 'bg-[#121927] border-white/10 text-white hover:bg-white/10'
                : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h1
              className={`font-sans text-[20px] sm:text-[22px] font-extrabold tracking-tight truncate ${
                isDarkArena ? 'text-white' : 'text-[#0B162B]'
              }`}
            >
              {isHi ? 'फ़ॉलो अनुरोध' : 'Follow Requests'}
            </h1>
            <p className={`text-[12px] sm:text-[13px] truncate ${muted}`}>
              {isHi
                ? `${incomingTotal} लंबित अनुरोध · ${sent.length} भेजे गए`
                : `${incomingTotal} pending · ${sent.length} sent`}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={refreshing || loading}
          onClick={() => void loadAll('refresh')}
          className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50 cursor-pointer ${
            isDarkArena
              ? 'bg-[#121927] border-white/10 text-slate-200 hover:bg-white/10'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">{isHi ? 'रिफ़्रेश' : 'Refresh'}</span>
        </button>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      {success && (
        <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />
      )}

      {/* Tabs */}
      <div className={`grid grid-cols-2 gap-1.5 p-1 rounded-2xl border ${surface}`}>
        <button
          type="button"
          onClick={() => {
            setTab('incoming');
            setBulkConfirm(null);
          }}
          className={`min-h-[40px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            tab === 'incoming'
              ? 'bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm'
              : isDarkArena
                ? 'text-slate-300 hover:bg-white/5'
                : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <UserPlus className="w-4 h-4" />
          <span>{isHi ? 'आने वाले' : 'Received'}</span>
          {incomingTotal > 0 && (
            <span
              className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-extrabold inline-flex items-center justify-center tabular-nums ${
                tab === 'incoming' ? 'bg-white/25 text-white' : 'bg-[#FFF0E3] text-[#EA580C]'
              }`}
            >
              {incomingTotal}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('sent');
            setBulkConfirm(null);
          }}
          className={`min-h-[40px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            tab === 'sent'
              ? 'bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm'
              : isDarkArena
                ? 'text-slate-300 hover:bg-white/5'
                : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>{isHi ? 'भेजे गए' : 'Sent'}</span>
          {sent.length > 0 && (
            <span
              className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-extrabold inline-flex items-center justify-center tabular-nums ${
                tab === 'sent' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {sent.length}
            </span>
          )}
        </button>
      </div>

      {/* Main Content Card */}
      <section className={`rounded-[22px] border overflow-hidden ${surface}`}>
        {tab === 'incoming' && incomingTotal > 1 && (
          <div
            className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
              isDarkArena ? 'border-white/10' : 'border-slate-100'
            }`}
          >
            {bulkConfirm ? (
              <div className="w-full flex flex-wrap items-center justify-between gap-2.5">
                <p className="text-xs font-bold">
                  {bulkConfirm === 'ACCEPT_ALL'
                    ? isHi
                      ? `सभी ${incomingTotal} फ़ॉलो अनुरोध स्वीकार करें?`
                      : `Accept all ${incomingTotal} pending follow requests?`
                    : isHi
                      ? `सभी ${incomingTotal} फ़ॉलो अनुरोध अस्वीकार करें?`
                      : `Reject all ${incomingTotal} pending follow requests?`}
                </p>
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => setBulkConfirm(null)}
                    className={`min-h-[34px] px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                      isDarkArena
                        ? 'border-white/15 text-slate-200 hover:bg-white/10'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {isHi ? 'रद्द करें' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => void handleBulkAction(bulkConfirm)}
                    className={`min-h-[34px] px-3.5 rounded-lg text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer ${
                      bulkConfirm === 'ACCEPT_ALL'
                        ? 'bg-[#EA580C] hover:bg-[#C2410C]'
                        : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    {bulkBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>
                      {bulkConfirm === 'ACCEPT_ALL'
                        ? isHi
                          ? 'सभी स्वीकार करें'
                          : 'Confirm Accept All'
                        : isHi
                          ? 'सभी अस्वीकार करें'
                          : 'Confirm Reject All'}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className={`text-xs font-semibold ${muted}`}>
                  {isHi
                    ? `${incomingTotal} लंबित फ़ॉलो अनुरोध`
                    : `${incomingTotal} pending follow requests`}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkConfirm('ACCEPT_ALL')}
                    className="min-h-[34px] px-3 rounded-lg bg-[#FFF0E3] text-[#EA580C] hover:bg-[#FFE3C7] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>{isHi ? 'सभी स्वीकार करें' : 'Accept All'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkConfirm('REJECT_ALL')}
                    className={`min-h-[34px] px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                      isDarkArena
                        ? 'border-white/15 text-slate-300 hover:bg-white/10'
                        : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {isHi ? 'सभी अस्वीकार करें' : 'Reject All'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {loading ? (
          <div className="p-4 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-36 rounded bg-slate-200 dark:bg-white/10 animate-pulse" />
                  <div className="h-3 w-24 rounded bg-slate-100 dark:bg-white/5 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : tab === 'incoming' ? (
          incoming.length === 0 ? (
            <div className="p-8 sm:p-10">
              <EmptyState
                icon={<Users className="w-6 h-6" />}
                title={isHi ? 'कोई लंबित फ़ॉलो अनुरोध नहीं' : 'No pending follow requests'}
                description={
                  isHi
                    ? 'जब कोई आपके प्राइवेट अकाउंट को फ़ॉलो करने का अनुरोध करेगा तो वह यहाँ दिखाई देगा।'
                    : 'When someone requests to follow your private account, they will appear here.'
                }
              />
            </div>
          ) : (
            <div className="p-3 sm:p-4 space-y-2.5">
              {incoming.map((req) => {
                const profileLink = req.username
                  ? `/u/${encodeURIComponent(req.username)}`
                  : `/users/${req.userId}`;
                const busy = busyIds[req.userId];
                return (
                  <div
                    key={req.userId}
                    className={`rounded-2xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${subtleCard}`}
                  >
                    <Link to={profileLink} className="flex items-center gap-3 min-w-0 flex-1">
                      <AppImage
                        src={req.avatarUrl || null}
                        name={req.name}
                        alt={req.name}
                        variant="avatar"
                        maxWidth={96}
                        showSkeleton={false}
                        className="w-12 h-12 rounded-full shrink-0 font-bold text-sm"
                        fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 min-w-0">
                          <p className="text-sm font-bold truncate">{req.name}</p>
                          {req.isVerified && (
                            <BadgeCheck className="w-4 h-4 text-sky-500 shrink-0" />
                          )}
                        </div>
                        <p className={`text-xs truncate ${muted}`}>
                          {req.username ? `@${req.username}` : req.city || req.favoriteSport}
                          {req.requestedAt ? ` · ${formatRelativeTime(req.requestedAt)}` : ''}
                        </p>
                        {typeof req.mutualFollowersCount === 'number' && req.mutualFollowersCount > 0 && (
                          <p className={`text-[11px] font-medium mt-0.5 ${muted}`}>
                            {req.mutualFollowersCount} mutual follower
                            {req.mutualFollowersCount === 1 ? '' : 's'}
                          </p>
                        )}
                      </div>
                    </Link>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={Boolean(busy) || bulkBusy}
                        onClick={() => void handleRespond(req.userId, 'ACCEPT')}
                        className="flex-1 sm:flex-none min-h-[38px] px-4 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] hover:brightness-105 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm shadow-orange-600/20 disabled:opacity-60 transition-all active:scale-[.97] cursor-pointer"
                      >
                        {busy === 'ACCEPT' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>{isHi ? 'स्वीकार करें' : 'Accept'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(busy) || bulkBusy}
                        onClick={() => void handleRespond(req.userId, 'REJECT')}
                        className={`flex-1 sm:flex-none min-h-[38px] px-4 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 transition-all active:scale-[.97] cursor-pointer ${
                          isDarkArena
                            ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {busy === 'REJECT' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <X className="w-3.5 h-3.5" />
                        )}
                        <span>{isHi ? 'अस्वीकार करें' : 'Reject'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {hasMore && (
                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => void handleLoadMore()}
                    className={`min-h-[40px] px-5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
                      isDarkArena
                        ? 'border-white/15 text-slate-200 hover:bg-white/10'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{isHi ? 'और लोड करें' : 'Load More'}</span>
                  </button>
                </div>
              )}
            </div>
          )
        ) : sent.length === 0 ? (
          <div className="p-8 sm:p-10">
            <EmptyState
              icon={<Clock className="w-6 h-6" />}
              title={isHi ? 'कोई भेजा गया अनुरोध नहीं' : 'No pending sent requests'}
              description={
                isHi
                  ? 'प्राइवेट अकाउंट को भेजे गए आपके लंबित फ़ॉलो अनुरोध यहाँ दिखाई देंगे।'
                  : 'Pending follow requests you have sent to private accounts will appear here.'
              }
            />
          </div>
        ) : (
          <div className="p-3 sm:p-4 space-y-2.5">
            {sent.map((req) => {
              const profileLink = req.username
                ? `/u/${encodeURIComponent(req.username)}`
                : `/users/${req.userId}`;
              const busy = busyIds[req.userId];
              return (
                <div
                  key={req.userId}
                  className={`rounded-2xl border p-3 flex items-center justify-between gap-3 ${subtleCard}`}
                >
                  <Link to={profileLink} className="flex items-center gap-3 min-w-0 flex-1">
                    <AppImage
                      src={req.avatarUrl || null}
                      name={req.name}
                      alt={req.name}
                      variant="avatar"
                      maxWidth={96}
                      showSkeleton={false}
                      className="w-11 h-11 rounded-full shrink-0 font-bold text-sm"
                      fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 min-w-0">
                        <p className="text-sm font-bold truncate">{req.name}</p>
                        {req.isVerified && (
                          <BadgeCheck className="w-4 h-4 text-sky-500 shrink-0" />
                        )}
                      </div>
                      <p className={`text-xs truncate ${muted}`}>
                        {req.username ? `@${req.username}` : 'Private Account'}
                        {req.requestedAt ? ` · ${formatRelativeTime(req.requestedAt)}` : ''}
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => void handleCancelOutgoing(req.userId)}
                    className={`min-h-[36px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60 cursor-pointer ${
                      isDarkArena
                        ? 'border-amber-400/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                        : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    }`}
                  >
                    {busy === 'CANCEL' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{isHi ? 'अनुरोध रद्द करें' : 'Cancel Request'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

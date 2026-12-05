import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  NotificationData,
  TournamentData,
  TournamentStatusOverrideMode,
} from '../../types/index.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { entityService } from '../../services/entities/entityService.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { getSocketClient } from '../../services/socket/socketClient.ts';
import { buildTournamentUrl } from '../../utils/shareUrl.ts';
import { safeExternalUrl } from '../../utils/safeUrl.ts';
import { computeDateDrivenTournamentStatus } from '../../utils/tournamentStatus.ts';
import { CardGridSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { ImagePlaceholder } from '../../components/common/ImagePlaceholder.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { Modal } from '../../components/common/Modal.tsx';
import { ShareButton } from '../../components/common/ShareButton.tsx';
import { PaymentProofViewerModal } from '../../components/common/PaymentProofViewerModal.tsx';
import { ApplyTournamentModal } from '../../components/tournaments/ApplyTournamentModal.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useTournamentsListQuery } from '../../hooks/queries/useTournamentsQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import {
  getPreferredCity,
  matchesPreferredCity,
  onPreferredCityChange,
  setPreferredCity,
  sortNearMeFirst,
} from '../../utils/locationPref.ts';

export function TournamentsPage() {
  const isOnline = useOnlineStatus();
  const { customerUser } = useAuth();
  const { customerScope, isCustomer } = useViewerScope();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab =
    searchParams.get('tab') === 'my-applications' && customerUser ? 'my-applications' : 'public';
  const [activeTab, setActiveTab] = useState<'public' | 'my-applications'>(initialTab);

  const tournamentsQuery = useTournamentsListQuery();
  const myApplicationsQuery = useQuery({
    queryKey: ['userPrivate', 'tournamentApplications', customerScope] as const,
    queryFn: () => platformOpsService.listMyTournamentApplications(),
    enabled: isCustomer,
    staleTime: CACHE_POLICIES.tournaments.staleTime,
    gcTime: CACHE_POLICIES.tournaments.gcTime,
  });

  const tournaments = tournamentsQuery.data || [];
  const myApplications = isCustomer ? myApplicationsQuery.data || [] : [];
  const loading = tournamentsQuery.isLoading && tournaments.length === 0;
  const appsLoading = myApplicationsQuery.isLoading && myApplications.length === 0;
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const queryError =
    error ||
    (tournamentsQuery.isError
      ? extractApiError(tournamentsQuery.error, 'Unable to load tournaments.')
      : null) ||
    (myApplicationsQuery.isError
      ? extractApiError(myApplicationsQuery.error, 'Unable to load your tournament applications.')
      : null);

  useScrollRestoration('tournaments', { ready: !loading && !appsLoading });

  const [searchTerm, setSearchTerm] = useState('');
  const [sportFilter, setSportFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [regFilter, setRegFilter] = useState('');
  const [preferredCity, setPreferredCityState] = useState<string>(() => getPreferredCity());
  const [nearMeOnly, setNearMeOnly] = useState(false);

  useEffect(() => {
    return onPreferredCityChange((next) => {
      setPreferredCityState(next);
      if (!next) setNearMeOnly(false);
    });
  }, []);

  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [editingApplication, setEditingApplication] = useState<TournamentData | null>(null);
  const [statusModalTarget, setStatusModalTarget] = useState<TournamentData | null>(null);
  const [statusMode, setStatusMode] = useState<TournamentStatusOverrideMode>('AUTO');
  const [statusValue, setStatusValue] = useState<'UPCOMING' | 'ONGOING' | 'COMPLETED'>('UPCOMING');
  const [statusReason, setStatusReason] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);
  const [docPreview, setDocPreview] = useState<{
    title: string;
    fileUrlPath: string;
    fileName: string;
    mimeTypeHint?: string;
  } | null>(null);

  const highlightId = searchParams.get('highlight') || '';

  const loadPublicTournaments = useCallback(async () => {
    await tournamentsQuery.refetch();
  }, [tournamentsQuery]);

  const loadMyApplications = useCallback(async () => {
    if (!isCustomer) return;
    await myApplicationsQuery.refetch();
  }, [isCustomer, myApplicationsQuery]);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'my-applications' && customerUser) {
      setActiveTab('my-applications');
    } else if (tabParam === 'public') {
      setActiveTab('public');
    }
    if (searchParams.get('apply') === '1' && customerUser) {
      setEditingApplication(null);
      setApplyModalOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('apply');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, customerUser, setSearchParams]);

  // Real-time refresh when Admin approves, marks under review, rejects, or updates tournament status
  useEffect(() => {
    const socket = getSocketClient();
    const invalidateTournaments = () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tournamentsRoot });
      if (customerUser) {
        void queryClient.invalidateQueries({
          queryKey: ['userPrivate', 'tournamentApplications', customerScope],
        });
      }
    };
    socket.on('tournament:updated', invalidateTournaments);

    const onNotif = (ev: Event) => {
      if (!customerUser) return;
      const detail = (
        ev as CustomEvent<{ portal?: string; notification?: NotificationData | null }>
      ).detail;
      if (detail?.portal !== 'customer' || !detail.notification) return;
      const t = detail.notification.type;
      if (
        t === 'TOURNAMENT_APPLICATION_APPROVED' ||
        t === 'TOURNAMENT_APPLICATION_UNDER_REVIEW' ||
        t === 'TOURNAMENT_APPLICATION_REJECTED' ||
        t === 'TOURNAMENT_FEE_REFUNDED' ||
        t === 'TOURNAMENT_PUBLISHED'
      ) {
        invalidateTournaments();
      }
    };
    window.addEventListener('maidanlive:notification', onNotif);
    return () => {
      socket.off('tournament:updated', invalidateTournaments);
      window.removeEventListener('maidanlive:notification', onNotif);
    };
  }, [customerUser, customerScope, queryClient]);

  const isOrganizerOfTournament = useCallback(
    (t?: TournamentData | null) => {
      if (!t || !customerUser?.id) return false;
      const uid = String(customerUser.id);
      const extractRefId = (val: unknown): string => {
        if (!val) return '';
        if (typeof val === 'object') {
          const obj = val as { _id?: unknown; id?: unknown };
          return obj._id ? String(obj._id) : obj.id ? String(obj.id) : '';
        }
        return String(val);
      };
      return [t.publisherUserId, t.applicantUserId, t.createdBy]
        .map(extractRefId)
        .filter(Boolean)
        .includes(uid);
    },
    [customerUser?.id]
  );

  const openOrganizerStatusModal = (app: TournamentData) => {
    if (!isOrganizerOfTournament(app)) return;
    setStatusModalTarget(app);
    setStatusMode(app.statusOverrideMode || 'AUTO');
    setStatusValue(app.status);
    setStatusReason(app.statusOverrideReason || '');
  };

  const handleSaveOrganizerStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalTarget || !isOrganizerOfTournament(statusModalTarget)) return;
    if (statusMode === 'MANUAL' && statusReason.trim().length < 3) {
      setError('Please enter a reason (at least 3 characters) when overriding tournament status.');
      return;
    }
    try {
      setSavingStatus(true);
      setError(null);
      const updated = await entityService.updateTournamentStatus(
        statusModalTarget.id,
        {
          mode: statusMode,
          status: statusMode === 'MANUAL' ? statusValue : undefined,
          reason:
            statusReason.trim() ||
            (statusMode === 'AUTO' ? 'Restored automatic date-based schedule' : ''),
        },
        'customer'
      );
      setStatusModalTarget(null);
      setSuccess(`Updated "${updated.name}" status to ${updated.status} (${updated.statusOverrideMode || statusMode}).`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tournamentsRoot }),
        queryClient.invalidateQueries({
          queryKey: ['userPrivate', 'tournamentApplications', customerScope],
        }),
      ]);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update tournament status.'));
    } finally {
      setSavingStatus(false);
    }
  };

  const handleOpenCreateClick = () => {
    if (!customerUser) {
      navigate('/login?next=%2Ftournaments%3Fapply%3D1');
      return;
    }
    setEditingApplication(null);
    setApplyModalOpen(true);
  };

  const switchTab = (nextTab: 'public' | 'my-applications') => {
    setActiveTab(nextTab);
    const next = new URLSearchParams(searchParams);
    if (nextTab === 'my-applications') {
      next.set('tab', 'my-applications');
    } else {
      next.delete('tab');
      next.delete('highlight');
    }
    setSearchParams(next, { replace: true });
  };

  const locations = useMemo(() => {
    const set = new Set<string>();
    tournaments.forEach((t) => {
      if (t.location?.trim()) set.add(t.location.trim());
    });
    return Array.from(set).sort();
  }, [tournaments]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = tournaments.filter((t) => {
      if (sportFilter && t.sportType !== sportFilter) return false;
      if (statusFilter && t.status !== statusFilter) return false;
      if (locationFilter && (t.location || '').trim() !== locationFilter) return false;
      if (nearMeOnly && preferredCity && !matchesPreferredCity(t.location, preferredCity)) {
        return false;
      }
      if (regFilter === 'open' && !(t.registrationOpen && t.status !== 'COMPLETED')) return false;
      if (regFilter === 'closed' && t.registrationOpen && t.status !== 'COMPLETED') return false;
      if (q) {
        const hay = `${t.name} ${t.location || ''} ${t.organizerName || ''} ${t.sportType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortNearMeFirst(list, (t) => t.location, preferredCity);
  }, [tournaments, searchTerm, sportFilter, statusFilter, locationFilter, regFilter, nearMeOnly, preferredCity]);

  const pendingAppsCount = myApplications.filter(
    (a) => a.approvalStatus === 'PENDING_VERIFICATION' || a.approvalStatus === 'UNDER_REVIEW'
  ).length;

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Tournaments
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Explore verified cups or submit your own tournament for Admin verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {customerUser && (
            <button
              type="button"
              onClick={() =>
                switchTab(activeTab === 'my-applications' ? 'public' : 'my-applications')
              }
              className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors ${
                activeTab === 'my-applications'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>My Applications</span>
              {myApplications.length > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded font-mono text-[11px] font-bold ${
                    pendingAppsCount > 0
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-slate-200 text-slate-800'
                  }`}
                >
                  {myApplications.length}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenCreateClick}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-700 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Create Tournament</span>
          </button>
        </div>
      </div>

      {customerUser && (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
          <button
            type="button"
            onClick={() => switchTab('public')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition-colors ${
              activeTab === 'public'
                ? 'border-[#EA580C] text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Public Tournaments ({tournaments.length})
          </button>
          <button
            type="button"
            onClick={() => switchTab('my-applications')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition-colors ${
              activeTab === 'my-applications'
                ? 'border-[#EA580C] text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            My Applications ({myApplications.length})
          </button>
        </div>
      )}

      <FeedbackBanner type="error" message={queryError} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {activeTab === 'my-applications' && customerUser ? (
        appsLoading ? (
          <CardGridSkeleton count={3} />
        ) : myApplications.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="w-6 h-6" />}
            title="No tournament applications yet"
            description="Submit a tournament request with your phone number and Aadhaar verification. Admin will verify and publish it."
            action={
              <button
                type="button"
                onClick={handleOpenCreateClick}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-700"
              >
                <Plus className="w-4 h-4" />
                <span>Create Tournament</span>
              </button>
            }
          />
        ) : (
          <div className="space-y-4">
            {myApplications.map((app) => {
              const isHighlighted = highlightId === app.id;
              const status = app.approvalStatus || 'PENDING_VERIFICATION';
              const safeAadhaarDrive = safeExternalUrl(app.aadhaarDriveLink);
              const safeProofLink = safeExternalUrl(app.creationFeeProofLink);
              const aadhaarFileId = app.aadhaarDocFileId || app.aadhaarDocMeta?.fileId;
              const feeProofFileId = app.creationFeeProofFileId || app.creationFeeProofMeta?.fileId;

              return (
                <div
                  key={app.id}
                  className={`bg-white rounded-xl border p-5 space-y-4 transition-colors ${
                    isHighlighted ? 'border-[#EA580C] ring-2 ring-orange-200' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold uppercase text-[#EA580C]">{app.sportType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-600">{app.location}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-500 tabular-nums">
                          Submitted {new Date(app.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h2 className="font-display text-lg font-bold text-slate-900">{app.name}</h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        {app.status} · {app.statusOverrideMode === 'MANUAL' ? 'Manual' : 'Auto Dates'}
                      </span>
                      {status === 'APPROVED' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approved &amp; Live</span>
                        </span>
                      )}
                      {status === 'PENDING_VERIFICATION' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Pending Verification</span>
                        </span>
                      )}
                      {status === 'UNDER_REVIEW' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold">
                          <Eye className="w-3.5 h-3.5" />
                          <span>Under Review</span>
                        </span>
                      )}
                      {status === 'REJECTED' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs font-bold">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Rejected</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {app.reviewNotes && status !== 'REJECTED' && (
                    <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
                      <p className="font-bold">Admin Review Notes:</p>
                      <p className="mt-0.5">{app.reviewNotes}</p>
                    </div>
                  )}

                  {app.statusOverrideMode === 'MANUAL' && app.statusOverrideReason && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      <span className="font-bold">Manual Status Override Reason:</span>{' '}
                      {app.statusOverrideReason}
                    </div>
                  )}

                  {status === 'REJECTED' && app.rejectionReason && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                      <p className="font-bold">Admin Rejection Reason:</p>
                      <p className="mt-0.5">{app.rejectionReason}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                    <div>
                      <p className="text-slate-500 font-medium">Contact Phone</p>
                      <p className="text-slate-900 font-semibold mt-0.5 tabular-nums">
                        {app.applicantPhone || '—'}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500 font-medium">Aadhaar Verification</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {aadhaarFileId ? (
                          <button
                            type="button"
                            onClick={() =>
                              setDocPreview({
                                title: `Aadhaar Verification · ${app.name}`,
                                fileUrlPath: `/v1/documents/${aadhaarFileId}`,
                                fileName: app.aadhaarDocMeta?.fileName || 'aadhaar-document',
                                mimeTypeHint: app.aadhaarDocMeta?.mimeType || '',
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Uploaded Aadhaar</span>
                          </button>
                        ) : safeAadhaarDrive ? (
                          <a
                            href={safeAadhaarDrive}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Open Drive Link</span>
                          </a>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-slate-500 font-medium">Verification Fee &amp; Refund</p>
                      {(app.creationFeeAmount || 0) > 0 ? (
                        <div className="mt-0.5 space-y-1">
                          <p className="text-slate-900 font-semibold tabular-nums">
                            {app.creationFeeCurrency || 'INR'} {app.creationFeeAmount} ·{' '}
                            <span className="text-emerald-700">100% Refundable</span>
                          </p>
                          <p className="text-[11px] text-slate-600">
                            Refund Status:{' '}
                            <span className="font-bold text-slate-800">
                              {(app.creationFeeRefundStatus || 'HELD').replace(/_/g, ' ')}
                            </span>
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            {feeProofFileId && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDocPreview({
                                    title: `Payment Proof · ${app.name}`,
                                    fileUrlPath: `/v1/documents/${feeProofFileId}`,
                                    fileName: app.creationFeeProofMeta?.fileName || 'payment-proof',
                                    mimeTypeHint: app.creationFeeProofMeta?.mimeType || '',
                                  })
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
                              >
                                <Eye className="w-3 h-3" />
                                <span>View Proof</span>
                              </button>
                            )}
                            {safeProofLink && (
                              <a
                                href={safeProofLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Proof Link</span>
                              </a>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className="text-slate-700 font-medium mt-0.5">No fee required</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {status === 'APPROVED' && isOrganizerOfTournament(app) && (
                      <button
                        type="button"
                        onClick={() => openOrganizerStatusModal(app)}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Change Status</span>
                      </button>
                    )}

                    {status !== 'APPROVED' && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingApplication(app);
                          setApplyModalOpen(true);
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{status === 'REJECTED' ? 'Edit & Resubmit' : 'Edit Application'}</span>
                      </button>
                    )}

                    {status === 'APPROVED' && (
                      <Link
                        to={`/tournaments/${app.id}`}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
                      >
                        <span>Open Public Page</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <>
          {/* Filters */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search cup, city, organizer..."
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>

            <select
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="">All Sports</option>
              {SPORT_OPTIONS.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="">All Statuses</option>
              <option value="ONGOING">Ongoing</option>
              <option value="UPCOMING">Upcoming</option>
              <option value="COMPLETED">Completed</option>
            </select>

            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="">All Locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>

            <select
              value={regFilter}
              onChange={(e) => setRegFilter(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="">All Registration States</option>
              <option value="open">Registration Open</option>
              <option value="closed">Registration Closed</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (preferredCity) {
                    setNearMeOnly((v) => !v);
                  } else if (customerUser?.city?.trim()) {
                    setPreferredCity(customerUser.city.trim());
                    setNearMeOnly(true);
                  }
                }}
                className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                  nearMeOnly && preferredCity
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : preferredCity
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>
                  {preferredCity
                    ? nearMeOnly
                      ? `Near Me Only: ${preferredCity}`
                      : `Near Me First (${preferredCity})`
                    : 'Near Me'}
                </span>
              </button>
              <input
                type="text"
                value={preferredCity}
                onChange={(e) => setPreferredCity(e.target.value)}
                placeholder="Your city (e.g. Pune)"
                aria-label="Your preferred city for Near Me sorting"
                className="min-h-[36px] px-3 py-1 text-xs bg-white border border-slate-300 rounded-lg w-40"
              />
            </div>
          </div>

          {loading ? (
            <CardGridSkeleton count={6} />
          ) : !isOnline && tournaments.length === 0 ? (
            <OfflineState onRetry={() => void loadPublicTournaments()} />
          ) : queryError && tournaments.length === 0 ? (
            <ErrorState message={queryError} onRetry={() => void loadPublicTournaments()} />
          ) : filtered.length === 0 ? (
            <EmptyState
              variant="tournaments"
              icon={<Trophy className="w-6 h-6" />}
              title={tournaments.length === 0 ? 'No tournaments created yet' : 'No matching tournaments'}
              description={
                tournaments.length === 0
                  ? 'Tournaments verified and published on MaidanLive will appear here with linked match broadcasts and teams.'
                  : 'Try adjusting your sport, status, location, or search filter.'
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((t) => {
                const firstPrizeSummary =
                  t.prizes?.first?.amount?.trim() ||
                  t.prizes?.first?.label?.trim() ||
                  t.prizeMoney?.trim() ||
                  '';
                const datesLabel = t.startDate
                  ? `${new Date(t.startDate).toLocaleDateString()}${
                      t.endDate ? ` – ${new Date(t.endDate).toLocaleDateString()}` : ''
                    }`
                  : undefined;
                const shareUrl = buildTournamentUrl(t.id);

                return (
                  <div
                    key={t.id}
                    className="bg-white border border-slate-200 rounded-xl hover:border-slate-300 transition-colors flex flex-col justify-between"
                  >
                    <Link to={`/tournaments/${t.id}`} className="p-5 pb-4 flex-1 flex items-start gap-3.5">
                      <ImagePlaceholder
                        src={t.logoUrl}
                        alt={t.name}
                        variant="tournament"
                        className="w-12 h-12 rounded-xl border border-slate-200 shrink-0 mt-0.5"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-bold text-[#EA580C] uppercase">{t.sportType}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              t.status === 'ONGOING'
                                ? 'text-emerald-700 font-semibold'
                                : t.status === 'UPCOMING'
                                  ? 'text-amber-700 font-medium'
                                  : 'text-slate-500'
                            }
                          >
                            {t.status}
                          </span>
                          {t.registrationOpen && t.status !== 'COMPLETED' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                                Reg Open
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                          {t.name}
                        </h2>
                        {t.description && (
                          <p className="text-sm text-slate-600 line-clamp-2">{t.description}</p>
                        )}
                      </div>
                    </Link>

                    <div className="px-5 py-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                        {t.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{t.location}</span>
                            {preferredCity && matchesPreferredCity(t.location, preferredCity) && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold shrink-0">
                                Near You
                              </span>
                            )}
                          </span>
                        )}
                        {t.startDate && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            <span>{new Date(t.startDate).toLocaleDateString()}</span>
                          </span>
                        )}
                        {firstPrizeSummary && (
                          <span className="text-amber-800 font-semibold truncate">
                            {t.prizes?.first?.amount?.trim()
                              ? `1st: ${firstPrizeSummary}`
                              : firstPrizeSummary}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isOrganizerOfTournament(t) && (
                          <button
                            type="button"
                            onClick={() => openOrganizerStatusModal(t)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 transition-colors"
                          >
                            <SlidersHorizontal className="w-3 h-3" />
                            <span>Change Status</span>
                          </button>
                        )}
                        <ShareButton
                          variant="card-icon"
                          title={t.name}
                          text={`${t.sportType} Tournament on MaidanLive`}
                          url={shareUrl}
                          shareCard={{
                            type: 'TOURNAMENT',
                            title: t.name,
                            sport: t.sportType,
                            format: t.format,
                            status: t.status,
                            season: t.season,
                            location: t.location,
                            datesText: datesLabel,
                            prizeMoney: t.prizeMoney,
                            prizes: t.prizes,
                            teamCount: t.teamIds?.length,
                            logoUrl: t.logoUrl,
                            shareUrl,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <ApplyTournamentModal
        open={applyModalOpen}
        onClose={() => {
          setApplyModalOpen(false);
          setEditingApplication(null);
        }}
        initialApplication={editingApplication}
        defaultApplicantName={customerUser?.name || ''}
        defaultApplicantPhone={customerUser?.phone || ''}
        onSuccess={(_created, msg) => {
          setSuccess(msg);
          void queryClient.invalidateQueries({
            queryKey: ['userPrivate', 'tournamentApplications', customerScope],
          });
          switchTab('my-applications');
        }}
      />

      <Modal
        open={Boolean(statusModalTarget && isOrganizerOfTournament(statusModalTarget))}
        onClose={() => setStatusModalTarget(null)}
        title={`Organizer Status Control · ${statusModalTarget?.name || ''}`}
        subtitle="Status updates automatically by dates, or override manually with a clear reason."
        maxWidthClass="max-w-lg"
      >
        {statusModalTarget && (
          <form onSubmit={handleSaveOrganizerStatus} className="space-y-4">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
              <p>
                <span className="font-semibold">Schedule Dates:</span>{' '}
                {statusModalTarget.startDate
                  ? new Date(statusModalTarget.startDate).toLocaleDateString()
                  : 'No start date'}{' '}
                {statusModalTarget.endDate
                  ? `– ${new Date(statusModalTarget.endDate).toLocaleDateString()}`
                  : ''}
              </p>
              <p>
                <span className="font-semibold">Date-Computed Status:</span>{' '}
                <span className="font-bold text-slate-900">
                  {computeDateDrivenTournamentStatus(
                    statusModalTarget.startDate,
                    statusModalTarget.endDate
                  ) || 'Not enough dates (keeps current)'}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStatusMode('AUTO')}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                  statusMode === 'AUTO'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Auto (By Dates)</span>
              </button>
              <button
                type="button"
                onClick={() => setStatusMode('MANUAL')}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                  statusMode === 'MANUAL'
                    ? 'bg-[#EA580C] text-white border-[#EA580C]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Manual Override</span>
              </button>
            </div>

            {statusMode === 'MANUAL' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New Status *
                </label>
                <select
                  value={statusValue}
                  onChange={(e) =>
                    setStatusValue(e.target.value as 'UPCOMING' | 'ONGOING' | 'COMPLETED')
                  }
                  className="w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="UPCOMING">UPCOMING</option>
                  <option value="ONGOING">ONGOING (Running)</option>
                  <option value="COMPLETED">COMPLETED</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {statusMode === 'MANUAL' ? 'Reason for Change *' : 'Note (Optional)'}
              </label>
              <textarea
                rows={2}
                required={statusMode === 'MANUAL'}
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder={
                  statusMode === 'MANUAL'
                    ? 'e.g. Postponed due to rain, or finals rescheduled'
                    : 'e.g. Resuming automatic date-based schedule'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            {statusModalTarget.statusHistory && statusModalTarget.statusHistory.length > 0 && (
              <div className="space-y-1.5 max-h-32 overflow-y-auto border-t border-slate-200 pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Recent Status History
                </p>
                {statusModalTarget.statusHistory
                  .slice()
                  .reverse()
                  .slice(0, 4)
                  .map((h, i) => (
                    <div
                      key={`${h.changedAt}-${i}`}
                      className="text-[11px] bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 flex items-center justify-between gap-2"
                    >
                      <span className="min-w-0 truncate">
                        <strong>{h.status}</strong> ({h.mode}) · {h.reason}
                      </span>
                      <span className="text-slate-400 shrink-0">
                        {new Date(h.changedAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStatusModalTarget(null)}
                className="min-h-[38px] px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingStatus}
                className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
              >
                {savingStatus ? 'Saving...' : 'Save Status'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <PaymentProofViewerModal
        open={Boolean(docPreview)}
        onClose={() => setDocPreview(null)}
        title={docPreview?.title || 'Document Preview'}
        fileUrlPath={docPreview?.fileUrlPath || ''}
        fileName={docPreview?.fileName}
        mimeTypeHint={docPreview?.mimeTypeHint}
        portal="customer"
      />
    </div>
  );
}

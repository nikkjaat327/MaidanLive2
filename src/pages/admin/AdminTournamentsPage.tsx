import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  GitBranch,
  Loader2,
  MapPin,
  Medal,
  Phone,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  NotificationData,
  PlayerData,
  TeamData,
  TournamentBestPlayerEntry,
  TournamentCustomAwardField,
  TournamentData,
  TournamentPaymentMode,
  TournamentPositionEntry,
  TournamentPrizesConfig,
  TournamentStatusOverrideMode,
  TournamentTemplateData,
} from '../../types/index.ts';
import { entityService } from '../../services/entities/entityService.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { CACHE_POLICIES, queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useTournamentsListQuery } from '../../hooks/queries/useTournamentsQueries.ts';
import { useTeamsListQuery } from '../../hooks/queries/useTeamsQueries.ts';
import { useVenuesListQuery } from '../../hooks/queries/useEngagementQueries.ts';
import {
  useAdminTournamentApplicationsQuery,
  useAdminTournamentTemplatesQuery,
} from '../../hooks/queries/useAdminQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { safeExternalUrl } from '../../utils/safeUrl.ts';
import { computeDateDrivenTournamentStatus } from '../../utils/tournamentStatus.ts';
import { Modal } from '../../components/common/Modal.tsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TableSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { PaymentProofViewerModal } from '../../components/common/PaymentProofViewerModal.tsx';
import { UpdatedFieldsDiffPanel } from '../../components/common/UpdatedFieldsDiffPanel.tsx';
import {
  TournamentSetupWizardModal,
  type TournamentWizardFormState,
} from '../../components/admin/TournamentSetupWizardModal.tsx';

function createInitialWizardForm(): TournamentWizardFormState {
  return {
    name: '',
    sportType: 'Cricket',
    format: 'KNOCKOUT',
    season: '',
    prizeMoney: '',
    firstPrizeAmount: '',
    firstPrizeLabel: '',
    secondPrizeAmount: '',
    secondPrizeLabel: '',
    thirdPrizeAmount: '',
    thirdPrizeLabel: '',
    customAwardFields: [],
    registrationOpen: false,
    paymentMode: 'NONE',
    registrationFee: '0',
    securityDepositAmount: '0',
    refundPolicy: '',
    paymentInstructions: '',
    logoUrl: '',
    galleryImages: [],
    venueId: '',
    location: '',
    googleMapsUrl: '',
    latitude: null,
    longitude: null,
    organizerName: '',
    status: 'UPCOMING',
    statusOverrideMode: 'AUTO',
    statusOverrideReason: '',
    startDate: '',
    endDate: '',
    groupCount: '2',
    rules: '',
    qualificationRules: '',
    description: '',
    isPublished: true,
    teamIds: [],
  };
}

export function AdminTournamentsPage() {
  const { adminUser } = useAuth();
  const { adminId, scope } = useViewerScope();
  const queryClient = useQueryClient();
  const isPublisherUser = useCallback(
    (t?: TournamentData | null) => {
      if (!t || !adminUser?.id) return false;
      const uid = String(adminUser.id);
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
    [adminUser?.id]
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const tournamentsQuery = useTournamentsListQuery({ adminView: true });
  const venuesQuery = useVenuesListQuery();
  const teamsQuery = useTeamsListQuery();
  const templatesQuery = useAdminTournamentTemplatesQuery(adminId);
  const applicationsQuery = useAdminTournamentApplicationsQuery(adminId);

  const tournaments = tournamentsQuery.data ?? [];
  const venues = venuesQuery.data ?? [];
  const teams = teamsQuery.data ?? [];
  const templates = templatesQuery.data ?? [];
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [savingTemplate, setSavingTemplate] = useState(false);
  const loading = tournamentsQuery.isLoading && !tournamentsQuery.data;
  const [mutationError, setMutationError] = useState<string | null>(null);
  const error =
    mutationError ||
    (tournamentsQuery.isError
      ? extractApiError(tournamentsQuery.error, 'Failed to load tournaments.')
      : null);
  const setError = useCallback((val: string | null) => setMutationError(val), []);
  const [success, setSuccess] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TournamentData | null>(null);
  const [wizardForm, setWizardForm] = useState<TournamentWizardFormState>(() =>
    createInitialWizardForm()
  );
  const [saving, setSaving] = useState(false);

  // Results, Positions & Custom Awards modal state
  const [awardsTarget, setAwardsTarget] = useState<TournamentData | null>(null);
  const [awardsTeams, setAwardsTeams] = useState<TeamData[]>([]);
  const [awardsPlayers, setAwardsPlayers] = useState<PlayerData[]>([]);
  const [awardsStatus, setAwardsStatus] = useState<'UPCOMING' | 'ONGOING' | 'COMPLETED'>('COMPLETED');
  const [positions, setPositions] = useState<TournamentPositionEntry[]>([]);
  const [bestPlayer, setBestPlayer] = useState<TournamentBestPlayerEntry>({
    mode: 'NONE',
    playerId: null,
    playerName: '',
    teamId: null,
    teamName: '',
    title: 'Player of the Tournament',
    performanceNote: '',
  });
  const [customAwardFields, setCustomAwardFields] = useState<TournamentCustomAwardField[]>([]);
  const [savingAwards, setSavingAwards] = useState(false);

  const applications = applicationsQuery.data ?? [];
  const [adminTab, setAdminTab] = useState<'directory' | 'applications'>(() =>
    searchParams.get('tab') === 'applications' ? 'applications' : 'directory'
  );
  const [appStatusFilter, setAppStatusFilter] = useState<string>('PENDING_VERIFICATION');
  const [reviewingAppId, setReviewingAppId] = useState<string | null>(null);
  const [reviewingAction, setReviewingAction] = useState<string | null>(null);
  const [rejectModalApp, setRejectModalApp] = useState<TournamentData | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectPostEditModalApp, setRejectPostEditModalApp] = useState<TournamentData | null>(null);
  const [rejectPostEditReason, setRejectPostEditReason] = useState('');
  const [underReviewModalApp, setUnderReviewModalApp] = useState<TournamentData | null>(null);
  const [underReviewNotes, setUnderReviewNotes] = useState('');

  // Status Override modal state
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

  const [deleteTarget, setDeleteTarget] = useState<TournamentData | null>(null);
  const [deleting, setDeleting] = useState(false);

  const highlightAppId = searchParams.get('highlight') || '';

  const loadTournaments = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.tournamentsRoot }),
      queryClient.invalidateQueries({ queryKey: queryKeys.venues() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.teamsRoot }),
      ...(adminId
        ? [
            queryClient.invalidateQueries({
              queryKey: queryKeys.adminTournamentTemplates(adminId),
            }),
            queryClient.invalidateQueries({
              queryKey: queryKeys.adminTournamentApplications(adminId),
            }),
            queryClient.invalidateQueries({ queryKey: queryKeys.adminDashboard(adminId) }),
          ]
        : []),
    ]);
    window.dispatchEvent(new CustomEvent('maidanlive:admin-pending-changed'));
  }, [adminId, queryClient]);

  useScrollRestoration(`admin-tournaments-${adminTab}`, { ready: !loading });

  useEffect(() => {
    const onRealtimeAdminNotif = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{ portal?: string; notification?: NotificationData | null }>
      ).detail;
      if (detail?.portal !== 'admin' || !detail.notification) return;
      if (detail.notification.type === 'TOURNAMENT_APPLICATION_SUBMITTED') {
        loadTournaments();
      }
    };
    window.addEventListener('maidanlive:notification', onRealtimeAdminNotif);
    return () => window.removeEventListener('maidanlive:notification', onRealtimeAdminNotif);
  }, [loadTournaments]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setSelectedTemplateId('');
    setTemplateName('');
    setWizardForm(createInitialWizardForm());
    setModalOpen(true);
  }, []);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'applications') {
      setAdminTab('applications');
      setAppStatusFilter('');
    }
    if (searchParams.get('create') === '1') {
      openCreate();
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, openCreate]);

  function openEdit(t: TournamentData) {
    setEditing(t);
    setSelectedTemplateId('');
    setTemplateName('');
    const derivedMode: TournamentPaymentMode =
      t.paymentMode || ((t.registrationFee || 0) > 0 ? 'ENTRY_FEE' : 'NONE');
    setWizardForm({
      name: t.name,
      sportType: t.sportType,
      format: t.format || 'KNOCKOUT',
      season: t.season || '',
      prizeMoney: t.prizeMoney || '',
      firstPrizeAmount: t.prizes?.first?.amount || '',
      firstPrizeLabel: t.prizes?.first?.label || '',
      secondPrizeAmount: t.prizes?.second?.amount || '',
      secondPrizeLabel: t.prizes?.second?.label || '',
      thirdPrizeAmount: t.prizes?.third?.amount || '',
      thirdPrizeLabel: t.prizes?.third?.label || '',
      customAwardFields: Array.isArray(t.customAwardFields)
        ? t.customAwardFields.map((f) => ({ ...f }))
        : [],
      registrationOpen: Boolean(t.registrationOpen),
      paymentMode: derivedMode,
      registrationFee: String(t.registrationFee ?? 0),
      securityDepositAmount: String(t.securityDepositAmount ?? 0),
      refundPolicy: t.refundPolicy || '',
      paymentInstructions: t.paymentInstructions || '',
      logoUrl: t.logoUrl || '',
      galleryImages: Array.isArray(t.galleryImages) ? t.galleryImages.slice(0, 3) : [],
      venueId:
        typeof t.venueId === 'object' && t.venueId
          ? t.venueId.id || t.venueId._id || ''
          : t.venueId || '',
      location: t.location || '',
      googleMapsUrl: t.googleMapsUrl || '',
      latitude: typeof t.latitude === 'number' ? t.latitude : null,
      longitude: typeof t.longitude === 'number' ? t.longitude : null,
      organizerName: t.organizerName || '',
      status: t.status,
      statusOverrideMode: t.statusOverrideMode || 'AUTO',
      statusOverrideReason: t.statusOverrideReason || '',
      startDate: t.startDate ? t.startDate.slice(0, 10) : '',
      endDate: t.endDate ? t.endDate.slice(0, 10) : '',
      groupCount: String(t.groupCount || 2),
      rules: t.rules || '',
      qualificationRules: t.qualificationRules || '',
      description: t.description || '',
      isPublished:
        t.approvalStatus && t.approvalStatus !== 'APPROVED' ? false : (t.isPublished ?? true),
      teamIds: (t.teamIds || []).map((id) => String(id)),
    });
    setModalOpen(true);
  }

  function openStatusOverrideModal(t: TournamentData) {
    setStatusModalTarget(t);
    setStatusMode(t.statusOverrideMode || 'AUTO');
    setStatusValue(t.status);
    setStatusReason(t.statusOverrideReason || '');
  }

  function defaultRankLabel(rank: number): string {
    if (rank === 1) return '1st Position (Champion)';
    if (rank === 2) return '2nd Position (Runner-Up)';
    if (rank === 3) return '3rd Position';
    return `${rank}th Position`;
  }

  async function openAwardsModal(t: TournamentData) {
    setAwardsTarget(t);
    setAwardsStatus(t.status);
    const existingPositions = Array.isArray(t.positions) && t.positions.length > 0
      ? t.positions
      : [
          { rank: 1, label: '1st Position (Champion)', teamId: null, teamName: '', prizeNote: '' },
          { rank: 2, label: '2nd Position (Runner-Up)', teamId: null, teamName: '', prizeNote: '' },
          { rank: 3, label: '3rd Position', teamId: null, teamName: '', prizeNote: '' },
        ];
    setPositions(existingPositions);
    setBestPlayer(
      t.bestPlayer || {
        mode: 'NONE',
        playerId: null,
        playerName: '',
        teamId: null,
        teamName: '',
        title: 'Player of the Tournament',
        performanceNote: '',
      }
    );
    setCustomAwardFields(Array.isArray(t.customAwardFields) ? t.customAwardFields : []);

    try {
      const detail = await queryClient.fetchQuery({
        queryKey: queryKeys.tournamentDetail(t.id, scope),
        queryFn: () => entityService.getTournamentDetail(t.id),
        staleTime: CACHE_POLICIES.tournaments.staleTime,
      });
      setAwardsTeams(detail.teams || []);
      setAwardsPlayers(detail.players || []);
    } catch {
      setAwardsTeams(teams.filter((tm) => (t.teamIds || []).includes(tm.id)));
      setAwardsPlayers([]);
    }
  }

  async function handleSaveAwards(e: React.FormEvent) {
    e.preventDefault();
    if (!awardsTarget) return;
    try {
      setSavingAwards(true);
      setError(null);
      const cleanedPositions = positions
        .filter((p) => p.teamName.trim() || p.teamId)
        .map((p, idx) => ({
          ...p,
          rank: Number(p.rank) || idx + 1,
          label: p.label.trim() || defaultRankLabel(Number(p.rank) || idx + 1),
          teamName: p.teamName.trim(),
          prizeNote: (p.prizeNote || '').trim(),
        }));
      const cleanedBestPlayer: TournamentBestPlayerEntry =
        bestPlayer.mode === 'NONE' || !bestPlayer.playerName.trim()
          ? { mode: 'NONE', playerId: null, playerName: '', teamId: null, teamName: '', title: '', performanceNote: '' }
          : {
              ...bestPlayer,
              playerName: bestPlayer.playerName.trim(),
              teamName: (bestPlayer.teamName || '').trim(),
              title: (bestPlayer.title || 'Player of the Tournament').trim(),
              performanceNote: (bestPlayer.performanceNote || '').trim(),
            };
      const cleanedCustom = customAwardFields
        .filter((f) => f.label.trim())
        .map((f) => ({
          id: f.id || `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label: f.label.trim(),
          value: f.value.trim(),
        }));

      await entityService.updateTournamentResultsAwards(awardsTarget.id, {
        positions: cleanedPositions,
        bestPlayer: cleanedBestPlayer,
        customAwardFields: cleanedCustom,
        ...(isPublisherUser(awardsTarget) ? { status: awardsStatus } : {}),
      });
      setAwardsTarget(null);
      setSuccess(`Saved results & awards for "${awardsTarget.name}".`);
      await loadTournaments();
    } catch (err) {
      setError(extractApiError(err, 'Failed to save tournament results & awards.'));
    } finally {
      setSavingAwards(false);
    }
  }

  function buildPrizesPayload(form: TournamentWizardFormState = wizardForm): TournamentPrizesConfig {
    const out: TournamentPrizesConfig = {};
    if (form.firstPrizeAmount.trim() || form.firstPrizeLabel.trim()) {
      out.first = { amount: form.firstPrizeAmount.trim(), label: form.firstPrizeLabel.trim() };
    }
    if (form.secondPrizeAmount.trim() || form.secondPrizeLabel.trim()) {
      out.second = { amount: form.secondPrizeAmount.trim(), label: form.secondPrizeLabel.trim() };
    }
    if (form.thirdPrizeAmount.trim() || form.thirdPrizeLabel.trim()) {
      out.third = { amount: form.thirdPrizeAmount.trim(), label: form.thirdPrizeLabel.trim() };
    }
    return out;
  }

  function handleApplyTemplate(tplId: string) {
    setSelectedTemplateId(tplId);
    const tpl = templates.find((item) => item.id === tplId);
    if (!tpl) return;
    setWizardForm((prev) => ({
      ...prev,
      sportType: tpl.sportType,
      format: tpl.format,
      groupCount: String(tpl.groupCount || 2),
      location: tpl.location || prev.location,
      prizeMoney: tpl.prizeMoney || prev.prizeMoney,
      firstPrizeAmount: tpl.prizes?.first?.amount || '',
      firstPrizeLabel: tpl.prizes?.first?.label || '',
      secondPrizeAmount: tpl.prizes?.second?.amount || '',
      secondPrizeLabel: tpl.prizes?.second?.label || '',
      thirdPrizeAmount: tpl.prizes?.third?.amount || '',
      thirdPrizeLabel: tpl.prizes?.third?.label || '',
      registrationFee: String(tpl.registrationFee ?? 0),
      paymentMode: (tpl.registrationFee ?? 0) > 0 ? 'ENTRY_FEE' : prev.paymentMode,
      rules: tpl.rules || '',
      qualificationRules: tpl.qualificationRules || '',
      description: tpl.description || '',
    }));
  }

  async function handleSaveAsTemplate() {
    const label =
      templateName.trim() || `${wizardForm.sportType} ${wizardForm.format.replace('_', ' ')} Preset`;
    try {
      setSavingTemplate(true);
      setError(null);
      const created = await entityService.createTournamentTemplate({
        name: label,
        sportType: wizardForm.sportType,
        format: wizardForm.format,
        groupCount: Math.max(1, Number(wizardForm.groupCount) || 2),
        location: wizardForm.location.trim(),
        prizeMoney: wizardForm.prizeMoney.trim(),
        prizes: buildPrizesPayload(wizardForm),
        registrationFee: Math.max(0, Number(wizardForm.registrationFee) || 0),
        rules: wizardForm.rules.trim(),
        qualificationRules: wizardForm.qualificationRules.trim(),
        description: wizardForm.description.trim(),
      });
      if (adminId) {
        queryClient.setQueryData<TournamentTemplateData[]>(
          queryKeys.adminTournamentTemplates(adminId),
          (prev) => [created, ...(prev || [])]
        );
      }
      setSelectedTemplateId(created.id);
      setTemplateName('');
      setSuccess(`Template "${created.name}" saved.`);
    } catch (err) {
      setError(extractApiError(err, 'Failed to save tournament template.'));
    } finally {
      setSavingTemplate(false);
    }
  }

  async function handleDeleteTemplate(tplId: string) {
    try {
      await entityService.deleteTournamentTemplate(tplId);
      if (adminId) {
        queryClient.setQueryData<TournamentTemplateData[]>(
          queryKeys.adminTournamentTemplates(adminId),
          (prev) => (prev || []).filter((item) => item.id !== tplId)
        );
      }
      if (selectedTemplateId === tplId) setSelectedTemplateId('');
    } catch (err) {
      setError(extractApiError(err, 'Unable to delete template.'));
    }
  }

  async function handleSave(e?: React.FormEvent) {
    e?.preventDefault();
    const cleanMaps = wizardForm.googleMapsUrl.trim();
    if (cleanMaps) {
      try {
        const u = new URL(cleanMaps);
        if (!['http:', 'https:'].includes(u.protocol)) {
          setError('Google Maps link must start with https:// or http://.');
          return;
        }
      } catch {
        setError('Please enter a valid Google Maps URL.');
        return;
      }
    }

    const entryAmt = Math.max(0, Number(wizardForm.registrationFee) || 0);
    const depositAmt = Math.max(0, Number(wizardForm.securityDepositAmount) || 0);
    if (wizardForm.paymentMode === 'ENTRY_FEE' && entryAmt <= 0) {
      setError('Enter an Entry Fee amount greater than 0, or choose No Payment Required.');
      return;
    }
    if (wizardForm.paymentMode === 'SECURITY_DEPOSIT' && depositAmt <= 0) {
      setError('Enter a Refundable Security Deposit amount greater than 0, or choose No Payment Required.');
      return;
    }

    if (wizardForm.statusOverrideMode === 'MANUAL' && wizardForm.statusOverrideReason.trim().length < 3) {
      setError('Please enter a reason (at least 3 characters) when overriding tournament status manually.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      const keepUnpublishedSubmission = Boolean(
        editing?.approvalStatus && editing.approvalStatus !== 'APPROVED'
      );
      const canEditTargetStatus = !editing || isPublisherUser(editing);
      const payload: Partial<TournamentData> = {
        name: wizardForm.name.trim(),
        sportType: wizardForm.sportType,
        format: wizardForm.format,
        season: wizardForm.season.trim(),
        prizeMoney: wizardForm.prizeMoney.trim(),
        prizes: buildPrizesPayload(wizardForm),
        customAwardFields: (wizardForm.customAwardFields || [])
          .filter((f) => f.label.trim())
          .map((f, idx) => ({
            id: f.id || `custom-${Date.now()}-${idx}`,
            label: f.label.trim(),
            value: f.value.trim(),
          })),
        registrationOpen: wizardForm.registrationOpen,
        paymentMode: wizardForm.paymentMode,
        registrationFee: wizardForm.paymentMode === 'ENTRY_FEE' ? entryAmt : 0,
        securityDepositAmount: wizardForm.paymentMode === 'SECURITY_DEPOSIT' ? depositAmt : 0,
        refundPolicy:
          wizardForm.paymentMode === 'SECURITY_DEPOSIT' ? wizardForm.refundPolicy.trim() : '',
        paymentInstructions:
          wizardForm.paymentMode !== 'NONE' ? wizardForm.paymentInstructions.trim() : '',
        logoUrl: wizardForm.logoUrl.trim(),
        galleryImages: (wizardForm.galleryImages || []).slice(0, 3),
        venueId: wizardForm.venueId || null,
        location: wizardForm.location.trim(),
        googleMapsUrl: cleanMaps,
        ...(typeof wizardForm.latitude === 'number' && typeof wizardForm.longitude === 'number'
          ? { latitude: wizardForm.latitude, longitude: wizardForm.longitude }
          : { latitude: null, longitude: null }),
        organizerName: wizardForm.organizerName.trim(),
        ...(canEditTargetStatus
          ? {
              status: wizardForm.status,
              statusOverrideMode: wizardForm.statusOverrideMode,
              statusOverrideReason:
                wizardForm.statusOverrideMode === 'MANUAL'
                  ? wizardForm.statusOverrideReason.trim()
                  : '',
            }
          : {}),
        startDate: wizardForm.startDate || null,
        endDate: wizardForm.endDate || null,
        groupCount: Math.max(1, Number(wizardForm.groupCount) || 2),
        rules: wizardForm.rules.trim(),
        qualificationRules: wizardForm.qualificationRules.trim(),
        description: wizardForm.description.trim(),
        isPublished: keepUnpublishedSubmission ? false : wizardForm.isPublished,
        teamIds: wizardForm.teamIds,
      };
      if (editing) {
        await entityService.updateTournament(editing.id, payload);
        setSuccess(
          keepUnpublishedSubmission
            ? 'Tournament application details updated. Use Review actions when ready to publish.'
            : 'Tournament updated.'
        );
      } else {
        await entityService.createTournament(payload);
        setSuccess('Tournament created.');
      }
      setModalOpen(false);
      await loadTournaments();
    } catch (err) {
      setError(extractApiError(err, 'Failed to save tournament.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      setError(null);
      await entityService.deleteTournament(deleteTarget.id);
      setDeleteTarget(null);
      setSuccess('Tournament deleted.');
      await loadTournaments();
    } catch (err) {
      setDeleteTarget(null);
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        setSuccess('Tournament was already removed. List refreshed.');
        await loadTournaments();
      } else {
        setError(extractApiError(err, 'Failed to delete tournament.'));
      }
    } finally {
      setDeleting(false);
    }
  }

  async function handleApproveApplication(app: TournamentData) {
    try {
      setReviewingAppId(app.id);
      setReviewingAction(`${app.id}:APPROVE`);
      setError(null);
      const res = await platformOpsService.reviewTournamentApplication(app.id, {
        decision: 'APPROVE',
      });
      setSuccess(res.message || `Approved "${app.name}".`);
      await loadTournaments();
    } catch (err) {
      setError(extractApiError(err, 'Failed to approve tournament application.'));
    } finally {
      setReviewingAppId(null);
      setReviewingAction(null);
    }
  }

  async function handleConfirmReject(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectModalApp) return;
    const trimmedReason = rejectReason.trim();
    if (!trimmedReason) {
      setError('Please enter a rejection reason.');
      return;
    }
    try {
      setReviewingAppId(rejectModalApp.id);
      setReviewingAction(`${rejectModalApp.id}:REJECT`);
      setError(null);
      const res = await platformOpsService.reviewTournamentApplication(rejectModalApp.id, {
        decision: 'REJECT',
        rejectionReason: trimmedReason,
      });
      setRejectModalApp(null);
      setRejectReason('');
      setSuccess(res.message || 'Application rejected.');
      await loadTournaments();
    } catch (err) {
      setError(extractApiError(err, 'Failed to reject tournament application.'));
    } finally {
      setReviewingAppId(null);
      setReviewingAction(null);
    }
  }

  async function handleConfirmUnderReview(e: React.FormEvent) {
    e.preventDefault();
    if (!underReviewModalApp) return;
    try {
      setReviewingAppId(underReviewModalApp.id);
      setReviewingAction(`${underReviewModalApp.id}:UNDER_REVIEW`);
      setError(null);
      const res = await platformOpsService.reviewTournamentApplication(underReviewModalApp.id, {
        decision: 'UNDER_REVIEW',
        notes: underReviewNotes.trim() || undefined,
      });
      setUnderReviewModalApp(null);
      setUnderReviewNotes('');
      setSuccess(res.message || `Moved "${underReviewModalApp.name}" to Under Review.`);
      await loadTournaments();
    } catch (err) {
      setError(extractApiError(err, 'Failed to move tournament application to Under Review.'));
    } finally {
      setReviewingAppId(null);
      setReviewingAction(null);
    }
  }

  async function handleApprovePostApprovalEdit(app: TournamentData) {
    try {
      setReviewingAppId(app.id);
      setReviewingAction(`${app.id}:APPROVE_EDIT`);
      setError(null);
      const res = await platformOpsService.reviewPostApprovalTournamentEdit(app.id, {
        decision: 'APPROVE',
      });
      setSuccess(res.message || `Approved & published edits for "${app.name}".`);
      await loadTournaments();
    } catch (err) {
      setError(extractApiError(err, 'Failed to approve post-approval edit.'));
    } finally {
      setReviewingAppId(null);
      setReviewingAction(null);
    }
  }

  async function handleConfirmRejectPostApprovalEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectPostEditModalApp) return;
    const reason = rejectPostEditReason.trim();
    if (!reason) {
      setError('Please enter a reason for rejecting this tournament edit.');
      return;
    }
    try {
      setReviewingAppId(rejectPostEditModalApp.id);
      setReviewingAction(`${rejectPostEditModalApp.id}:REJECT_EDIT`);
      setError(null);
      const res = await platformOpsService.reviewPostApprovalTournamentEdit(
        rejectPostEditModalApp.id,
        {
          decision: 'REJECT',
          rejectionReason: reason,
        }
      );
      setRejectPostEditModalApp(null);
      setRejectPostEditReason('');
      setSuccess(res.message || 'Post-approval edit rejected.');
      await loadTournaments();
    } catch (err) {
      setError(extractApiError(err, 'Failed to reject post-approval edit.'));
    } finally {
      setReviewingAppId(null);
      setReviewingAction(null);
    }
  }

  async function handleSaveStatusOverride(e: React.FormEvent) {
    e.preventDefault();
    if (!statusModalTarget) return;
    if (statusMode === 'MANUAL' && statusReason.trim().length < 3) {
      setError('Please enter a clear reason (at least 3 characters) for changing tournament status.');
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
        'admin'
      );
      setStatusModalTarget(null);
      setSuccess(`Updated status for "${updated.name}" to ${updated.status} (${updated.statusOverrideMode || statusMode}).`);
      await loadTournaments();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update tournament status.'));
    } finally {
      setSavingStatus(false);
    }
  }

  async function handleUpdateAppRefund(
    appId: string,
    refundStatus: 'HELD' | 'REFUND_INITIATED' | 'REFUNDED'
  ) {
    try {
      setReviewingAppId(appId);
      setError(null);
      const res = await platformOpsService.updateTournamentApplicationRefund(appId, {
        refundStatus,
      });
      setSuccess(res.message || 'Refund status updated.');
      await loadTournaments();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update refund status.'));
    } finally {
      setReviewingAppId(null);
    }
  }

  const switchAdminTab = (nextTab: 'directory' | 'applications') => {
    setAdminTab(nextTab);
    const next = new URLSearchParams(searchParams);
    if (nextTab === 'applications') {
      next.set('tab', 'applications');
    } else {
      next.delete('tab');
      next.delete('highlight');
    }
    setSearchParams(next, { replace: true });
  };

  const pendingAppsCount = applications.filter(
    (a) => (a.approvalStatus || 'PENDING_VERIFICATION') === 'PENDING_VERIFICATION'
  ).length;
  const underReviewCount = applications.filter(
    (a) => (a.approvalStatus || 'PENDING_VERIFICATION') === 'UNDER_REVIEW'
  ).length;
  const pendingEditsCount = applications.filter((a) => Boolean(a.hasPendingPostApprovalEdit)).length;

  const filteredApplications = applications.filter((a) => {
    if (appStatusFilter === 'PENDING_EDITS') {
      return Boolean(a.hasPendingPostApprovalEdit);
    }
    if (!appStatusFilter) return true;
    return (a.approvalStatus || 'PENDING_VERIFICATION') === appStatusFilter;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Tournaments
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage leagues, cups, brackets, and verify user-submitted tournament requests.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Tournament</span>
        </button>
      </div>

      {/* Tabs: Directory vs User Verification Requests */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-1">
        <button
          type="button"
          onClick={() => switchAdminTab('directory')}
          className={`min-h-[38px] inline-flex items-center gap-2 px-3.5 py-1.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
            adminTab === 'directory'
              ? 'border-[#EA580C] text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>Tournaments Directory ({tournaments.length})</span>
        </button>
        <button
          type="button"
          onClick={() => switchAdminTab('applications')}
          className={`min-h-[38px] inline-flex items-center gap-2 px-3.5 py-1.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
            adminTab === 'applications'
              ? 'border-[#EA580C] text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Verification Requests</span>
          {pendingAppsCount + underReviewCount + pendingEditsCount > 0 && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#EA580C] text-white font-mono text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              {pendingAppsCount + underReviewCount + pendingEditsCount}
            </span>
          )}
        </button>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {loading ? (
        <TableSkeleton rows={4} />
      ) : adminTab === 'applications' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'PENDING_VERIFICATION', label: `Pending (${pendingAppsCount})`, hasPendingDot: pendingAppsCount > 0 },
              { id: 'PENDING_EDITS', label: `Pending Post-Approval Edits (${pendingEditsCount})`, hasPendingDot: pendingEditsCount > 0 },
              { id: 'UNDER_REVIEW', label: `Under Review (${underReviewCount})`, hasPendingDot: underReviewCount > 0 },
              { id: '', label: `All (${applications.length})`, hasPendingDot: false },
              { id: 'APPROVED', label: 'Approved', hasPendingDot: false },
              { id: 'REJECTED', label: 'Rejected', hasPendingDot: false },
            ].map((opt) => (
              <button
                key={opt.id || 'all'}
                type="button"
                onClick={() => setAppStatusFilter(opt.id)}
                className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                  appStatusFilter === opt.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {opt.hasPendingDot && (
                  <span className="w-2 h-2 rounded-full bg-[#EA580C] shrink-0" aria-hidden="true" />
                )}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          {filteredApplications.length === 0 ? (
            <EmptyState
              icon={<ClipboardCheck className="w-6 h-6" />}
              title="No matching tournament requests"
              description="User-submitted tournament requests with Aadhaar verification will appear here in real time."
            />
          ) : (
            <div className="space-y-3">
              {filteredApplications.map((app) => {
                const status = app.approvalStatus || 'PENDING_VERIFICATION';
                const isBusy = reviewingAppId === app.id;
                const isHighlighted = highlightAppId === app.id;
                const aadhaarFileId = app.aadhaarDocFileId || app.aadhaarDocMeta?.fileId;
                const safeAadhaarDrive = safeExternalUrl(app.aadhaarDriveLink);
                const feeProofFileId =
                  app.creationFeeProofFileId || app.creationFeeProofMeta?.fileId;
                const safeFeeProofLink = safeExternalUrl(app.creationFeeProofLink);

                return (
                  <div
                    key={app.id}
                    className={`bg-white rounded-xl border p-4 sm:p-5 space-y-4 ${
                      isHighlighted
                        ? 'border-[#EA580C] ring-2 ring-orange-200'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-bold uppercase text-[#EA580C]">
                            {app.sportType}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{(app.format || 'KNOCKOUT').replace(/_/g, ' ')}</span>
                          <span aria-hidden="true">·</span>
                          <span>{app.location}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {new Date(app.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <h2 className="font-display text-lg font-bold text-slate-900">
                          {app.name}
                        </h2>
                        {app.description && (
                          <p className="text-xs text-slate-600 line-clamp-2">{app.description}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {(app.lastUpdatedFields?.length || 0) > 0 && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-orange-100 border border-orange-200 text-orange-950 text-xs font-bold">
                            Updated ({app.lastUpdatedFields!.length})
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                          {app.status} · {app.statusOverrideMode === 'MANUAL' ? 'Manual' : 'Auto'}
                        </span>
                        {status === 'PENDING_VERIFICATION' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pending Verification</span>
                          </span>
                        )}
                        {status === 'UNDER_REVIEW' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold">
                            <Eye className="w-3.5 h-3.5" />
                            <span>Under Review</span>
                          </span>
                        )}
                        {status === 'APPROVED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approved &amp; Live</span>
                          </span>
                        )}
                        {status === 'REJECTED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs font-bold">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Rejected</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs">
                      <div className="space-y-1">
                        <p className="text-slate-500 font-semibold uppercase tracking-wide text-[11px]">
                          Applicant Contact
                        </p>
                        <p className="font-bold text-slate-900">{app.applicantName || 'Member'}</p>
                        {app.applicantEmail && (
                          <p className="text-slate-600 truncate">{app.applicantEmail}</p>
                        )}
                        <p className="inline-flex items-center gap-1 font-semibold text-slate-800 tabular-nums">
                          <Phone className="w-3 h-3 text-[#EA580C]" />
                          <span>{app.applicantPhone || '—'}</span>
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-slate-500 font-semibold uppercase tracking-wide text-[11px]">
                          Aadhaar Verification
                        </p>
                        {aadhaarFileId && (
                          <div>
                            <button
                              type="button"
                              onClick={() =>
                                setDocPreview({
                                  title: `Aadhaar Card · ${app.applicantName || app.name}`,
                                  fileUrlPath: `/v1/documents/${aadhaarFileId}`,
                                  fileName: app.aadhaarDocMeta?.fileName || 'aadhaar-card',
                                  mimeTypeHint: app.aadhaarDocMeta?.mimeType || '',
                                })
                              }
                              className="min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-300 text-blue-700 font-semibold hover:bg-blue-50"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Uploaded Aadhaar</span>
                            </button>
                          </div>
                        )}
                        {safeAadhaarDrive && (
                          <div>
                            <a
                              href={safeAadhaarDrive}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Open Aadhaar Drive Link</span>
                            </a>
                          </div>
                        )}
                        {!aadhaarFileId && !safeAadhaarDrive && (
                          <p className="text-slate-500">Not attached</p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-slate-500 font-semibold uppercase tracking-wide text-[11px]">
                          Creation Fee &amp; Refund
                        </p>
                        {(app.creationFeeAmount || 0) > 0 ? (
                          <>
                            <p className="font-bold text-slate-900 tabular-nums">
                              {app.creationFeeCurrency || 'INR'} {app.creationFeeAmount} ·{' '}
                              <span className="text-emerald-700">100% Refundable</span>
                            </p>
                            {app.creationFeePaymentRef && (
                              <p className="text-slate-600 font-mono text-[11px]">
                                Ref: {app.creationFeePaymentRef}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                              {feeProofFileId && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDocPreview({
                                      title: `Payment Proof · ${app.name}`,
                                      fileUrlPath: `/v1/documents/${feeProofFileId}`,
                                      fileName:
                                        app.creationFeeProofMeta?.fileName || 'payment-proof',
                                      mimeTypeHint: app.creationFeeProofMeta?.mimeType || '',
                                    })
                                  }
                                  className="inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View Proof</span>
                                </button>
                              )}
                              {safeFeeProofLink && (
                                <a
                                  href={safeFeeProofLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>Proof Link</span>
                                </a>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <span className="text-[11px] text-slate-500">Refund:</span>
                              <select
                                disabled={isBusy}
                                value={app.creationFeeRefundStatus || 'HELD'}
                                onChange={(e) =>
                                  handleUpdateAppRefund(
                                    app.id,
                                    e.target.value as 'HELD' | 'REFUND_INITIATED' | 'REFUNDED'
                                  )
                                }
                                className="min-h-[28px] px-2 py-0.5 text-[11px] font-semibold border border-slate-300 rounded bg-white"
                              >
                                <option value="HELD">Held</option>
                                <option value="REFUND_INITIATED">Refund Initiated</option>
                                <option value="REFUNDED">Refunded</option>
                              </select>
                            </div>
                          </>
                        ) : (
                          <p className="text-slate-600">No creation fee required</p>
                        )}
                      </div>
                    </div>

                    {app.hasPendingPostApprovalEdit && (
                      <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-amber-950">
                              1-Time Post-Approval Edit Pending Admin Review
                            </p>
                            <p className="text-[11px] text-amber-800">
                              Live public tournament details remain unchanged until you approve &amp; publish these edits.
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleApprovePostApprovalEdit(app)}
                              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
                            >
                              {reviewingAction === `${app.id}:APPROVE_EDIT` ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>
                                {reviewingAction === `${app.id}:APPROVE_EDIT`
                                  ? 'Approving...'
                                  : 'Approve & Publish Edit'}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setRejectPostEditModalApp(app);
                                setRejectPostEditReason('');
                              }}
                              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50"
                            >
                              {reviewingAction === `${app.id}:REJECT_EDIT` ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                              ) : (
                                <XCircle className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>Reject Edit</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {app.lastUpdatedFields && app.lastUpdatedFields.length > 0 && (
                      <UpdatedFieldsDiffPanel
                        diffs={app.lastUpdatedFields}
                        title="Updated Tournament Organiser Details to Verify"
                        subtitle="Exact fields changed by the organiser since previous submission."
                        updatedAt={app.lastUpdatedAt}
                        accent="orange"
                        maxVisibleDefault={6}
                      />
                    )}

                    {app.reviewNotes && status !== 'REJECTED' && (
                      <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
                        <span className="font-bold">Review Notes:</span> {app.reviewNotes}
                      </div>
                    )}

                    {app.rejectionReason && status === 'REJECTED' && (
                      <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                        <span className="font-bold">Rejection Reason:</span> {app.rejectionReason}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(app)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit All Details (4 Steps)</span>
                      </button>

                      {isPublisherUser(app) && (
                        <button
                          type="button"
                          onClick={() => openStatusOverrideModal(app)}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>Status</span>
                        </button>
                      )}

                      {status === 'APPROVED' && (
                        <Link
                          to={`/admin/tournaments/${app.id}/fixtures`}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl"
                        >
                          <GitBranch className="w-3.5 h-3.5" />
                          <span>Fixtures</span>
                        </Link>
                      )}

                      {status !== 'UNDER_REVIEW' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setUnderReviewModalApp(app);
                            setUnderReviewNotes(app.reviewNotes || '');
                          }}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {reviewingAction === `${app.id}:UNDER_REVIEW` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          ) : (
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>
                            {reviewingAction === `${app.id}:UNDER_REVIEW`
                              ? 'Updating...'
                              : 'Mark Under Review'}
                          </span>
                        </button>
                      )}

                      {status !== 'APPROVED' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleApproveApplication(app)}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {reviewingAction === `${app.id}:APPROVE` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>
                            {reviewingAction === `${app.id}:APPROVE`
                              ? 'Processing...'
                              : 'Approve & Publish'}
                          </span>
                        </button>
                      )}

                      {status !== 'REJECTED' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setRejectModalApp(app);
                            setRejectReason(app.rejectionReason || '');
                          }}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          {reviewingAction === `${app.id}:REJECT` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{status === 'APPROVED' ? 'Revoke & Reject' : 'Reject'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : tournaments.length === 0 ? (
        <EmptyState
          icon={<Trophy className="w-6 h-6" />}
          title="No tournaments in database"
          description="Create your first tournament to organize teams and live streams."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg"
            >
              Create First Tournament
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Tournament</th>
                <th className="py-3 px-4">Sport &amp; Format</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {tournaments.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-medium text-slate-900">
                    <div>{t.name}</div>
                    {t.season && <div className="text-xs text-slate-400">{t.season}</div>}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    <div>{t.sportType}</div>
                    <div className="text-xs text-slate-400">
                      {(t.format || 'KNOCKOUT').replace(/_/g, ' ')}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-slate-800">{t.status}</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          t.statusOverrideMode === 'MANUAL'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {t.statusOverrideMode === 'MANUAL' ? 'Manual' : 'Auto Dates'}
                      </span>
                    </div>
                    {t.statusOverrideMode === 'MANUAL' && t.statusOverrideReason && (
                      <p className="text-[11px] text-amber-800 mt-0.5 line-clamp-1" title={t.statusOverrideReason}>
                        Reason: {t.statusOverrideReason}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {t.isPublished === false && (
                        <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                          Draft
                        </span>
                      )}
                      {t.approvalStatus && t.approvalStatus !== 'APPROVED' && (
                        <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                          {t.approvalStatus.replace(/_/g, ' ')}
                        </span>
                      )}
                      {t.registrationOpen && (
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                          Reg Open
                          {t.paymentMode === 'SECURITY_DEPOSIT' && (t.securityDepositAmount || 0) > 0
                            ? ` (Deposit ₹${t.securityDepositAmount})`
                            : (t.registrationFee || 0) > 0
                              ? ` (Fee ₹${t.registrationFee})`
                              : ' (Free)'}
                        </span>
                      )}
                      {(t.prizeMoney || t.prizes?.first?.amount || t.prizes?.first?.label) && (
                        <span className="text-[11px] font-semibold text-[#EA580C] bg-orange-50 px-1.5 py-0.5 rounded">
                          Prize:{' '}
                          {t.prizeMoney ||
                            t.prizes?.first?.amount ||
                            t.prizes?.first?.label}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    <div>{t.location || '—'}</div>
                    {t.googleMapsUrl && (
                      <a
                        href={t.googleMapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline mt-0.5"
                      >
                        <MapPin className="w-3 h-3" />
                        <span>Maps Link</span>
                      </a>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <Link
                      to={`/admin/tournaments/${t.id}/fixtures`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded-md mr-1"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>Fixtures</span>
                    </Link>
                    {isPublisherUser(t) && (
                      <button
                        type="button"
                        onClick={() => openStatusOverrideModal(t)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 rounded-md mr-1"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Status</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={reviewingAppId === t.id}
                      onClick={() => {
                        setUnderReviewModalApp(t);
                        setUnderReviewNotes(t.reviewNotes || '');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 rounded-md mr-1 disabled:opacity-60"
                    >
                      {reviewingAction === `${t.id}:UNDER_REVIEW` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      ) : (
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{t.approvalStatus === 'UNDER_REVIEW' ? 'Under Review' : 'Mark Review'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAwardsModal(t)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#EA580C] hover:bg-orange-50 rounded-md mr-1"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>Results &amp; Awards</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md mr-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(t)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TournamentSetupWizardModal
        open={modalOpen}
        editing={editing}
        canEditStatus={!editing || isPublisherUser(editing)}
        form={wizardForm}
        setForm={setWizardForm}
        venues={venues}
        teams={teams}
        templates={templates}
        selectedTemplateId={selectedTemplateId}
        templateName={templateName}
        setTemplateName={setTemplateName}
        savingTemplate={savingTemplate}
        saving={saving}
        onApplyTemplate={handleApplyTemplate}
        onSaveAsTemplate={handleSaveAsTemplate}
        onDeleteTemplate={handleDeleteTemplate}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        onValidationError={(msg) => setError(msg)}
      />

      {/* Dynamic Positions, Best Player & Custom Awards Modal */}
      <Modal
        open={Boolean(awardsTarget)}
        onClose={() => setAwardsTarget(null)}
        title={`Results, Positions & Awards · ${awardsTarget?.name || ''}`}
        subtitle="Publish partial or final rankings, Best Player, and unlimited custom awards."
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSaveAwards} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tournament Status
              </label>
              {isPublisherUser(awardsTarget) ? (
                <select
                  value={awardsStatus}
                  onChange={(e) =>
                    setAwardsStatus(e.target.value as 'UPCOMING' | 'ONGOING' | 'COMPLETED')
                  }
                  className="w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="UPCOMING">UPCOMING</option>
                  <option value="ONGOING">ONGOING</option>
                  <option value="COMPLETED">COMPLETED</option>
                </select>
              ) : (
                <div className="min-h-[38px] px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-700 flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{awardsStatus}</span>
                  <span>Publisher-only lock</span>
                </div>
              )}
            </div>
          </div>

          {/* Tournament Positions */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 inline-flex items-center gap-1.5">
                <Medal className="w-4 h-4 text-[#EA580C]" />
                <span>Tournament Positions (Optional / Partial Allowed)</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  const nextRank =
                    positions.reduce((m, p) => Math.max(m, Number(p.rank) || 0), 0) + 1;
                  setPositions((prev) => [
                    ...prev,
                    {
                      rank: nextRank,
                      label: defaultRankLabel(nextRank),
                      teamId: null,
                      teamName: '',
                      prizeNote: '',
                    },
                  ]);
                }}
                className="min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Position</span>
              </button>
            </div>

            <div className="space-y-2">
              {positions.map((pos, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-lg border border-slate-200"
                >
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      value={pos.label}
                      onChange={(e) =>
                        setPositions((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                        )
                      }
                      placeholder="1st Position"
                      className="w-full min-h-[34px] px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <select
                      value={pos.teamId || ''}
                      onChange={(e) => {
                        const tid = e.target.value;
                        const tm = awardsTeams.find((x) => x.id === tid);
                        setPositions((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  teamId: tid || null,
                                  teamName: tm ? tm.name : item.teamName,
                                }
                              : item
                          )
                        );
                      }}
                      className="w-full min-h-[34px] px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
                    >
                      <option value="">Select team or enter manually →</option>
                      {awardsTeams.map((tm) => (
                        <option key={tm.id} value={tm.id}>
                          {tm.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      value={pos.teamName}
                      onChange={(e) =>
                        setPositions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, teamName: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Team name"
                      className="w-full min-h-[34px] px-2.5 py-1 text-xs border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      value={pos.prizeNote || ''}
                      onChange={(e) =>
                        setPositions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, prizeNote: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Prize note"
                      className="w-full min-h-[34px] px-2.5 py-1 text-xs border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setPositions((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove position"
                      className="min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-md text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Best Player Selection */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 inline-flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Best Player / Player of the Tournament</span>
              </h3>
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'NONE', label: 'None' },
                    { id: 'PLAYER', label: 'From Roster' },
                    { id: 'MANUAL', label: 'Manual Entry' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setBestPlayer((prev) => ({ ...prev, mode: m.id }))
                    }
                    className={`min-h-[28px] px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                      bestPlayer.mode === m.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {bestPlayer.mode === 'PLAYER' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Select Registered Player
                  </label>
                  <select
                    value={bestPlayer.playerId || ''}
                    onChange={(e) => {
                      const pid = e.target.value;
                      const found = awardsPlayers.find((p) => p.id === pid);
                      const tObj =
                        found && typeof found.teamId === 'object' && found.teamId
                          ? found.teamId
                          : null;
                      setBestPlayer((prev) => ({
                        ...prev,
                        playerId: pid || null,
                        playerName: found ? found.name : '',
                        teamId: tObj?._id || (typeof found?.teamId === 'string' ? found.teamId : null),
                        teamName: tObj?.name || '',
                      }));
                    }}
                    className="w-full min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">Choose player...</option>
                    {awardsPlayers.map((p) => {
                      const teamLabel =
                        typeof p.teamId === 'object' && p.teamId ? ` (${p.teamId.name})` : '';
                      return (
                        <option key={p.id} value={p.id}>
                          {p.name}
                          {teamLabel}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Performance Summary
                  </label>
                  <input
                    type="text"
                    value={bestPlayer.performanceNote || ''}
                    onChange={(e) =>
                      setBestPlayer((prev) => ({ ...prev, performanceNote: e.target.value }))
                    }
                    placeholder="e.g. 240 Runs & 9 Wickets"
                    className="w-full min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            )}

            {bestPlayer.mode === 'MANUAL' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={bestPlayer.playerName}
                  onChange={(e) =>
                    setBestPlayer((prev) => ({ ...prev, playerName: e.target.value, playerId: null }))
                  }
                  placeholder="Player name *"
                  className="min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="text"
                  value={bestPlayer.teamName || ''}
                  onChange={(e) =>
                    setBestPlayer((prev) => ({ ...prev, teamName: e.target.value }))
                  }
                  placeholder="Team name"
                  className="min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="text"
                  value={bestPlayer.performanceNote || ''}
                  onChange={(e) =>
                    setBestPlayer((prev) => ({ ...prev, performanceNote: e.target.value }))
                  }
                  placeholder="Stats / Achievement"
                  className="min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
            )}
          </div>

          {/* Unlimited Custom Label + Value Awards */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Custom Awards &amp; Recognitions
              </h3>
              <button
                type="button"
                onClick={() =>
                  setCustomAwardFields((prev) => [
                    ...prev,
                    {
                      id: `cf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      label: '',
                      value: '',
                    },
                  ])
                }
                className="min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Custom Field</span>
              </button>
            </div>

            {customAwardFields.length === 0 ? (
              <p className="text-xs text-slate-500">
                Add awards such as Best Bowler, Highest Run Scorer, Fair Play Team, or Emerging Player.
              </p>
            ) : (
              <div className="space-y-2">
                {customAwardFields.map((field, idx) => (
                  <div key={field.id || idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) =>
                        setCustomAwardFields((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                        )
                      }
                      placeholder="Label (e.g. Best Bowler)"
                      className="col-span-5 min-h-[34px] px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
                    />
                    <input
                      type="text"
                      value={field.value}
                      onChange={(e) =>
                        setCustomAwardFields((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                        )
                      }
                      placeholder="Value (e.g. Rahul Sharma · 14 Wkts)"
                      className="col-span-6 min-h-[34px] px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
                    />
                    <div className="col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setCustomAwardFields((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Delete custom field"
                        className="min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-md text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAwardsTarget(null)}
              className="min-h-[36px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAwards}
              className="min-h-[36px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50"
            >
              {savingAwards && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
              <span>{savingAwards ? 'Saving...' : 'Save Results & Awards'}</span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Tournament"
        message={`Delete "${deleteTarget?.name}" from MongoDB? Existing live streams will remain preserved.`}
        confirmLabel="Delete"
      />

      <Modal
        open={Boolean(rejectModalApp)}
        onClose={() => setRejectModalApp(null)}
        title={`Reject Application · ${rejectModalApp?.name || ''}`}
        subtitle="The applicant will be notified in real time and can edit & resubmit."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Rejection Reason *
            </label>
            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Aadhaar image is blurry or Drive link is private..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectModalApp(null)}
              className="min-h-[38px] px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(reviewingAppId)}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              {reviewingAction === `${rejectModalApp?.id}:REJECT` && (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              )}
              <span>{reviewingAppId ? 'Rejecting...' : 'Confirm Reject'}</span>
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(underReviewModalApp)}
        onClose={() => setUnderReviewModalApp(null)}
        title={`Move to Under Review · ${underReviewModalApp?.name || ''}`}
        subtitle="Temporarily unpublishes public listing (if approved) while verification or edits are reviewed."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleConfirmUnderReview} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Review Notes (Visible to applicant)
            </label>
            <textarea
              rows={3}
              value={underReviewNotes}
              onChange={(e) => setUnderReviewNotes(e.target.value)}
              placeholder="e.g. Verifying venue booking and updated prize pool details..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setUnderReviewModalApp(null)}
              className="min-h-[38px] px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(reviewingAppId)}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              {reviewingAction === `${underReviewModalApp?.id}:UNDER_REVIEW` && (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              )}
              <span>{reviewingAppId ? 'Updating...' : 'Set Under Review'}</span>
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(statusModalTarget)}
        onClose={() => setStatusModalTarget(null)}
        title={`Tournament Status Control · ${statusModalTarget?.name || ''}`}
        subtitle="Automatically tracks start & end dates, or manually override with a reason."
        maxWidthClass="max-w-lg"
      >
        {statusModalTarget && (
          <form onSubmit={handleSaveStatusOverride} className="space-y-4">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
              <p>
                <span className="font-semibold">Dates:</span>{' '}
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
                  Override Status *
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
                {statusMode === 'MANUAL' ? 'Reason for Manual Change *' : 'Note (Optional)'}
              </label>
              <textarea
                rows={2}
                required={statusMode === 'MANUAL'}
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder={
                  statusMode === 'MANUAL'
                    ? 'e.g. Postponed due to rain, or started matches early'
                    : 'e.g. Resuming automatic date-based schedule'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            {statusModalTarget.statusHistory && statusModalTarget.statusHistory.length > 0 && (
              <div className="space-y-1.5 max-h-36 overflow-y-auto border-t border-slate-200 pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Recent Status Changes
                </p>
                {statusModalTarget.statusHistory
                  .slice()
                  .reverse()
                  .slice(0, 5)
                  .map((h, i) => (
                    <div
                      key={`${h.changedAt}-${i}`}
                      className="text-[11px] bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 flex items-center justify-between gap-2"
                    >
                      <span className="min-w-0 truncate">
                        <strong>{h.status}</strong> ({h.mode}) · {h.reason} — {h.actorName}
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
                className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
              >
                {savingStatus && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                <span>{savingStatus ? 'Saving...' : 'Apply Status'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      <PaymentProofViewerModal
        open={Boolean(docPreview)}
        onClose={() => setDocPreview(null)}
        title={docPreview?.title || 'Document Verification'}
        fileUrlPath={docPreview?.fileUrlPath || ''}
        fileName={docPreview?.fileName}
        mimeTypeHint={docPreview?.mimeTypeHint}
        portal="admin"
      />

      <Modal
        open={Boolean(rejectPostEditModalApp)}
        onClose={() => setRejectPostEditModalApp(null)}
        title={`Reject Post-Approval Edit · ${rejectPostEditModalApp?.name || ''}`}
      >
        <form onSubmit={handleConfirmRejectPostApprovalEdit} className="space-y-4">
          <p className="text-xs text-slate-600">
            The current live tournament listing will remain intact. Provide a clear reason so the organizer knows why the edit was declined.
          </p>
          <textarea
            rows={3}
            required
            value={rejectPostEditReason}
            onChange={(e) => setRejectPostEditReason(e.target.value)}
            placeholder="Reason for rejecting post-approval edit..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectPostEditModalApp(null)}
              className="min-h-[38px] px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(reviewingAppId)}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              {reviewingAction === `${rejectPostEditModalApp?.id}:REJECT_EDIT` && (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              )}
              <span>{reviewingAppId ? 'Rejecting...' : 'Confirm Reject Edit'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

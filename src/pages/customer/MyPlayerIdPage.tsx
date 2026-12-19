import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Building2,
  CalendarCheck2,
  Check,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  FileText,
  IdCard,
  Lock,
  LogOut,
  MapPin,
  Send,
  Share2,
  Shield,
  ShieldCheck,
  Trash2,
  User,
  UserPlus,
  XCircle,
} from 'lucide-react';
import {
  AcademyConnectionHistoryItem,
  AcademyConnectionRequestData,
  AcademyMembershipData,
  PlayerAchievementEntry,
  PlayerProfileData,
  PlayerSportEntry,
  PublicPlayerProfileData,
} from '../../types/index.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { playerProfileService } from '../../services/players/playerProfileService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { Modal } from '../../components/common/Modal.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import { SharePlayerProfileModal } from '../../components/players/SharePlayerProfileModal.tsx';
import { ShareContentModal } from '../../components/community/ShareContentModal.tsx';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import {
  useMyPlayerProfileQuery,
  useVerifiedPlayerDetailQuery,
} from '../../hooks/queries/usePlayersQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import {
  buildPlayerRegistrationRedirectPath,
  isPlayerIdRequiredApiError,
} from '../../utils/playerIdGate.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

export function MyPlayerIdPage() {
  const { customerUser } = useAuth();
  const { t } = useLanguage();
  const { customerScope } = useViewerScope();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const myProfileQuery = useMyPlayerProfileQuery(Boolean(customerUser));
  const data = myProfileQuery.data;
  const profile: PlayerProfileData | null = data?.profile ?? null;
  const sports: PlayerSportEntry[] = data?.sports || [];
  const achievements: PlayerAchievementEntry[] = data?.achievements || [];
  const linkedAcademies: Array<{
    id: string;
    name: string;
    city: string;
    state: string;
    logoUrl?: string;
  }> = data?.linkedAcademies || [];
  const publicIdentifier =
    profile?.approvalStatus === 'APPROVED' ? profile.uniquePlayerId || profile.id : '';
  const publicQuery = useVerifiedPlayerDetailQuery(publicIdentifier, Boolean(publicIdentifier));
  const publicView: PublicPlayerProfileData | null = publicQuery.data ?? null;

  const loading = Boolean(customerUser) && myProfileQuery.isLoading && !data;
  const [shareOpen, setShareOpen] = useState(false);
  const [chatShareOpen, setChatShareOpen] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [savingAvailability, setSavingAvailability] = useState(false);
  const [availabilityStatus, setAvailabilityStatus] = useState<'NONE' | 'OPEN_TO_JOIN' | 'LOOKING_FOR_TRIALS'>('NONE');
  const [availabilityNote, setAvailabilityNote] = useState('');
  const [requestingDeletion, setRequestingDeletion] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingProfile, setDeletingProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [copiedPlayerId, setCopiedPlayerId] = useState(false);

  const [searchParams] = useSearchParams();
  const focusAcademies = searchParams.get('tab') === 'academies';
  const [connState, setConnState] = useState<{
    affiliationMode: 'SINGLE' | 'MULTIPLE';
    memberships: AcademyMembershipData[];
    incomingInvitations: AcademyConnectionRequestData[];
    outgoingRequests: AcademyConnectionRequestData[];
    history: AcademyConnectionHistoryItem[];
  } | null>(null);
  const [connBusy, setConnBusy] = useState(false);
  const [leaveTarget, setLeaveTarget] = useState<AcademyMembershipData | null>(null);
  const [leaveReason, setLeaveReason] = useState('');

  const loadMyAcademyConnections = useCallback(async () => {
    if (!customerUser) return;
    try {
      const res = await academyService.getMyConnections();
      setConnState(res);
    } catch {
      // ignore if user hasn't synced yet
    }
  }, [customerUser]);

  useEffect(() => {
    void loadMyAcademyConnections();
  }, [loadMyAcademyConnections]);

  useEffect(() => {
    if (profile) {
      setAvailabilityStatus(profile.availabilityStatus || 'NONE');
      setAvailabilityNote(profile.availabilityNote || '');
    }
  }, [profile]);

  const queryError =
    error ||
    (myProfileQuery.isError
      ? extractApiError(myProfileQuery.error, 'Unable to load My Player ID.')
      : null);

  useScrollRestoration('my-player-id', { ready: !loading });

  const loadData = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.myPlayerProfile(customerScope) });
    if (publicIdentifier) {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.verifiedPlayerDetail(publicIdentifier),
      });
    }
  };

  if (!customerUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {t('auth.signInRequired', 'Sign in Required')}
        </h1>
        <p className="text-sm text-slate-600">Sign in to view your MaidanLive Verified Player ID.</p>
        <Link
          to="/login"
          className="inline-flex px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold"
        >
          {t('nav.signIn', 'Sign In')}
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-10">
        <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-emerald-600 mx-auto" />
          <h1 className="font-display text-2xl font-bold text-slate-900">
            You haven&apos;t registered as a player yet
          </h1>
          <p className="text-sm text-slate-600">
            Complete player registration to receive your permanent Verified MaidanLive Player ID (`MLP-XXXXXXX`).
          </p>
          <Link
            to="/players/register"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold"
          >
            <UserPlus className="w-4 h-4" />
            Register as a Player
          </Link>
        </div>
      </div>
    );
  }

  const handleTogglePrivacy = async (
    key: keyof PlayerProfileData['privacySettings'],
    value: boolean
  ) => {
    setSavingPrivacy(true);
    setError(null);
    try {
      const updated = await playerProfileService.updatePrivacy({ [key]: value });
      queryClient.setQueryData(queryKeys.myPlayerProfile(customerScope), (prev: any) =>
        prev?.profile
          ? {
              ...prev,
              profile: { ...prev.profile, privacySettings: updated.privacySettings },
            }
          : prev
      );
      if (publicIdentifier) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.verifiedPlayerDetail(publicIdentifier),
        });
      }
      setSuccess('Privacy visibility settings updated.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to update privacy settings.'));
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleSaveAvailability = async (
    nextStatus: 'NONE' | 'OPEN_TO_JOIN' | 'LOOKING_FOR_TRIALS' = availabilityStatus,
    nextNote: string = availabilityNote
  ) => {
    setSavingAvailability(true);
    setError(null);
    try {
      const updated = await playerProfileService.updateMyAvailability({
        availabilityStatus: nextStatus,
        availabilityNote: nextNote.trim(),
      });
      setAvailabilityStatus(updated.availabilityStatus);
      setAvailabilityNote(updated.availabilityNote || '');
      queryClient.setQueryData(queryKeys.myPlayerProfile(customerScope), (prev: any) =>
        prev?.profile
          ? {
              ...prev,
              profile: {
                ...prev.profile,
                availabilityStatus: updated.availabilityStatus,
                availabilityNote: updated.availabilityNote || '',
              },
            }
          : prev
      );
      if (publicIdentifier) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.verifiedPlayerDetail(publicIdentifier),
        });
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.playersRoot });
      setSuccess('Player availability badge updated.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to update availability status.'));
    } finally {
      setSavingAvailability(false);
    }
  };

  const handleRequestIdentityDeletion = async () => {
    setRequestingDeletion(true);
    setError(null);
    try {
      const res = await playerProfileService.requestIdentityDeletion();
      setSuccess(res.message || 'Identity data deletion request submitted.');
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Unable to submit deletion request.'));
    } finally {
      setRequestingDeletion(false);
    }
  };

  const handleDeletePlayerId = async () => {
    setDeletingProfile(true);
    setError(null);
    try {
      const res = await playerProfileService.deleteMyProfile();
      setDeleteConfirmOpen(false);
      setSuccess(res.message || 'Your Player ID has been deleted and retired permanently.');
      window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.myPlayerProfile(customerScope) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myPlayerSummary(customerScope) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.playersRoot }),
      ]);
    } catch (err) {
      setDeleteConfirmOpen(false);
      setError(extractApiError(err, 'Unable to delete Player ID right now.'));
    } finally {
      setDeletingProfile(false);
    }
  };

  const handleCopyOwnPlayerId = async () => {
    const code = profile.uniquePlayerId;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedPlayerId(true);
      setTimeout(() => setCopiedPlayerId(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const isApproved = profile.approvalStatus === 'APPROVED';
  const avatarUrl = resolveApiMediaUrl(profile.profilePhotoUrl);
  const locationLine = [profile.city, profile.state, profile.country].filter(Boolean).join(', ');
  const genderSymbol =
    profile.gender === 'Male' ? '♂' : profile.gender === 'Female' ? '♀' : '';
  const hasAnyAcademySectionData = Boolean(
    linkedAcademies.length ||
      connState?.memberships?.length ||
      connState?.incomingInvitations?.length ||
      connState?.outgoingRequests?.length
  );

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {t('playerId.title', 'My Player ID')}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage your official player credentials, achievements, and privacy visibility.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/players/register"
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold whitespace-nowrap"
          >
            <Edit3 className="w-4 h-4" />
            Edit / Add Achievements
          </Link>
          {isApproved && (
            <button
              type="button"
              onClick={() => setChatShareOpen(true)}
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg bg-orange-50 border border-orange-200 hover:bg-orange-100 text-[#EA580C] text-sm font-semibold whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              Send in Chat
            </button>
          )}
          {isApproved && publicView && (
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold whitespace-nowrap shadow-sm"
            >
              <Share2 className="w-4 h-4" />
              Share Player Card &amp; QR
            </button>
          )}
        </div>
      </div>

      <FeedbackBanner type="error" message={queryError} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {/* Official Dark Emerald Stadium ID Card (Image 3) */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#061816] via-[#082221] to-[#041412] text-white p-5 sm:p-8 shadow-xl border border-emerald-500/25">
        {/* Bottom-right emerald stadium glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-12 w-72 h-72 rounded-full bg-emerald-500/25 blur-3xl"
        />
        {/* Decorative subtle batsman / athlete silhouette */}
        <svg
          aria-hidden="true"
          viewBox="0 0 180 180"
          className="pointer-events-none absolute right-3 bottom-2 w-44 h-44 sm:w-56 sm:h-56 opacity-[0.14] text-emerald-300"
          fill="currentColor"
        >
          <circle cx="96" cy="40" r="14" />
          <path d="M90 58c-10 3-18 12-20 23l-6 29 14 4 6-24 8 18-12 42 15 4 13-39 14 39 15-4-16-49c3-14-4-29-17-37l21-15 24-21-7-8-24 19-28 9z" />
          <path d="M126 30l30-16 4 7-30 16z" />
        </svg>

        <div className="relative space-y-5">
          <div className="flex items-start gap-4 sm:gap-6">
            {/* Rounded-square emerald-glowing avatar */}
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-2 border-emerald-400/65 shadow-[0_0_24px_rgba(16,185,129,0.28)] bg-slate-300/85 overflow-hidden shrink-0 flex items-center justify-center">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={profile.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-14 h-14 text-white" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2.5">
              {/* Top Copyable Player ID Pill */}
              <div className="flex flex-wrap items-center gap-2">
                {profile.uniquePlayerId ? (
                  <button
                    type="button"
                    onClick={() => void handleCopyOwnPlayerId()}
                    className="min-h-[38px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/60 text-white font-mono text-sm font-bold tabular-nums hover:bg-emerald-500/25 transition-colors"
                    title="Copy Player ID"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{profile.uniquePlayerId}</span>
                    {copiedPlayerId ? (
                      <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                    ) : (
                      <Copy className="w-4 h-4 text-slate-300 shrink-0" />
                    )}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    Player ID Assigned Upon Approval
                  </span>
                )}
              </div>

              {/* Status Pill */}
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/10 text-xs font-semibold text-slate-100">
                  <FileText className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>
                    {profile.identityVerification?.status === 'VERIFIED'
                      ? 'Verified ✓ Identity'
                      : profile.approvalStatus === 'APPROVED' &&
                          profile.identityVerification?.status === 'PENDING'
                        ? 'Player ID Active • Identity Verification Pending'
                        : profile.approvalStatus === 'APPROVED' &&
                            profile.identityVerification?.status === 'NOT_SUBMITTED'
                          ? 'Player ID Active • Identity Docs Not Submitted'
                          : profile.approvalStatus === 'APPROVED' &&
                              profile.identityVerification?.status === 'REJECTED'
                            ? 'Player ID Active • Identity Rejected'
                            : profile.approvalStatus === 'APPROVED' &&
                                profile.identityVerification?.status === 'INFO_REQUIRED'
                              ? 'Player ID Active • Info Requested'
                              : `Status: ${profile.approvalStatus.replace(/_/g, ' ')}`}
                  </span>
                </span>
              </div>

              {/* Name & Location | Gender */}
              <div className="space-y-1">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight break-words">
                  {profile.fullName}
                </h2>
                <p className="text-sm text-slate-200 flex flex-wrap items-center gap-2">
                  {locationLine && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-slate-300 shrink-0" />
                      <span>{locationLine}</span>
                    </span>
                  )}
                  {locationLine && profile.gender && <span className="text-slate-500">|</span>}
                  {profile.gender && (
                    <span className="inline-flex items-center gap-1">
                      {genderSymbol && <span className="font-semibold">{genderSymbol}</span>}
                      <span>{profile.gender}</span>
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Full-width Verify Identity CTA */}
          {(profile.identityVerification?.status === 'NOT_SUBMITTED' ||
            profile.identityVerification?.status === 'REJECTED') && (
            <Link
              to="/players/register"
              className="w-full min-h-[48px] flex items-center justify-center gap-2.5 px-4 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/60 hover:bg-emerald-500/25 text-white text-sm font-bold transition-colors"
            >
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>Verify Identity Now for Verified Badge</span>
              <ArrowRight className="w-5 h-5 text-emerald-400 shrink-0" />
            </Link>
          )}

          {/* Crisp White View Public Card Button */}
          {isApproved && profile.uniquePlayerId && (
            <div>
              <Link
                to={`/players/id/${encodeURIComponent(profile.uniquePlayerId)}`}
                className="min-h-[46px] inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-2xl bg-white text-slate-900 hover:bg-slate-100 text-sm font-extrabold shadow-md transition-colors"
              >
                <IdCard className="w-5 h-5 text-slate-800 shrink-0" />
                <span>View Public Card</span>
                <ExternalLink className="w-4 h-4 text-slate-700 shrink-0" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Profile Completeness Meter for Scouting Readiness */}
      {(() => {
        const checklist = [
          {
            label: 'Profile photo added',
            done: Boolean(profile.profilePhotoUrl),
            to: '/players/register',
          },
          {
            label: 'Identity verified',
            done: profile.identityVerification?.status === 'VERIFIED',
            to: '/players/register',
          },
          {
            label: 'Primary sport & role set',
            done: sports.some((s) => Boolean(s.playingRole || s.playingPosition)),
            to: '/players/register',
          },
          {
            label: 'Match / Trial availability set',
            done: availabilityStatus !== 'NONE',
            to: '#availability-toggle',
          },
          {
            label: 'First Skill video uploaded',
            done: false,
            to: '/skills',
            optional: true,
          },
        ];
        const coreChecks = checklist.filter((c) => !c.optional);
        const completedCore = coreChecks.filter((c) => c.done).length;
        const pct = Math.round((completedCore / coreChecks.length) * 100);
        if (pct >= 100) return null;
        return (
          <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Scouting Profile Readiness
                </h3>
                <p className="text-xs text-slate-500">
                  Complete your profile so captains and academy coaches can discover and invite you faster.
                </p>
              </div>
              <span className="font-mono text-sm font-extrabold text-[#EA580C] tabular-nums">
                {pct}% Complete
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-[#EA580C] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
              {checklist.map((item) =>
                item.to.startsWith('#') ? (
                  <span
                    key={item.label}
                    className={`inline-flex items-center gap-1.5 ${
                      item.done ? 'text-emerald-700 font-semibold' : 'text-slate-600'
                    }`}
                  >
                    <Check className={`w-3.5 h-3.5 ${item.done ? 'text-emerald-600' : 'text-slate-300'}`} />
                    <span>{item.label}</span>
                  </span>
                ) : (
                  <Link
                    key={item.label}
                    to={item.to}
                    className={`inline-flex items-center gap-1.5 hover:underline ${
                      item.done ? 'text-emerald-700 font-semibold' : 'text-slate-700 font-medium'
                    }`}
                  >
                    <Check className={`w-3.5 h-3.5 ${item.done ? 'text-emerald-600' : 'text-slate-300'}`} />
                    <span>{item.label}</span>
                  </Link>
                )
              )}
            </div>
          </section>
        );
      })()}

      {/* Team & Trial Availability Toggle */}
      <section id="availability-toggle" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="w-5 h-5 text-[#EA580C]" />
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Match &amp; Trial Availability
              </h3>
              <p className="text-xs text-slate-500">
                Let local captains, clubs, and academies see if you are available to join matches or trials.
              </p>
            </div>
          </div>
          {availabilityStatus !== 'NONE' && (
            <span
              className={`px-2.5 py-1 rounded-md text-xs font-bold border ${
                availabilityStatus === 'OPEN_TO_JOIN'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {availabilityStatus === 'OPEN_TO_JOIN' ? 'Open to Join Team' : 'Looking for Trials'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {(
            [
              { value: 'OPEN_TO_JOIN', label: 'Open to Join Team', hint: 'Available for local squads & tournaments' },
              { value: 'LOOKING_FOR_TRIALS', label: 'Looking for Trials', hint: 'Seeking club / academy selection trials' },
              { value: 'NONE', label: 'Not Available', hint: 'Hide availability badge from directory' },
            ] as const
          ).map((opt) => {
            const active = availabilityStatus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={savingAvailability}
                onClick={() => {
                  setAvailabilityStatus(opt.value);
                  void handleSaveAvailability(opt.value, availabilityNote);
                }}
                className={`min-h-[48px] text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#EA580C] bg-orange-50/70 text-slate-900'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <p className="text-xs font-bold">{opt.label}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{opt.hint}</p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            maxLength={160}
            value={availabilityNote}
            onChange={(e) => setAvailabilityNote(e.target.value)}
            placeholder="Optional note (e.g. Available weekends · Fast bowler / Raider)"
            className="flex-1 min-h-[40px] px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
          <button
            type="button"
            disabled={savingAvailability}
            onClick={() => void handleSaveAvailability()}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer shrink-0"
          >
            {savingAvailability ? 'Saving...' : 'Save Note'}
          </button>
        </div>
      </section>

      {/* Sports Summary */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-slate-900">
          Registered Sports ({sports.length})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {sports.map((sp, i) => (
            <div key={`${sp.sportName}-${i}`} className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">{sp.sportName}</span>
                {sp.jerseyNumber && (
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                    #{sp.jerseyNumber}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {[sp.playingRole, sp.playingPosition, sp.battingStyle, sp.bowlingStyle, sp.preferredFoot, sp.experienceLevel]
                  .filter(Boolean)
                  .join(' · ') || 'Registered Athlete'}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Achievements & Per-Achievement Verification Status */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-slate-900">
            My Achievements &amp; Verification Status ({achievements.length})
          </h3>
          <Link to="/players/register" className="text-xs font-semibold text-[#EA580C] hover:underline">
            + Add Achievement
          </Link>
        </div>

        {achievements.length === 0 ? (
          <p className="text-sm text-slate-500">
            No achievements submitted yet. Only verified achievements appear on your public profile and share cards.
          </p>
        ) : (
          <div className="space-y-3">
            {achievements.map((ach, idx) => (
              <div
                key={ach.id || idx}
                className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                      <Award className="w-3 h-3" />
                      {ach.level}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        ach.verificationStatus === 'VERIFIED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ach.verificationStatus === 'REJECTED'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {(ach.verificationStatus || 'PENDING').replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-900 text-sm">{ach.title}</div>
                  <div className="text-xs text-slate-500">
                    {ach.sportName} · {ach.year} · Proof: {ach.proofFileName}
                  </div>
                  {ach.verificationRemarks && (
                    <div className="text-xs text-amber-800 mt-1">
                      Note: {ach.verificationRemarks}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Linked Academies & Network */}
      {hasAnyAcademySectionData && (
        <section
          id="linked-academies-network"
          className={`bg-white border rounded-2xl p-5 sm:p-6 space-y-4 ${
            focusAcademies ? 'border-emerald-400 ring-2 ring-emerald-500/20' : 'border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-700" />
                Linked Academies &amp; Network
              </h3>
              <p className="text-xs text-slate-500">
                {connState?.affiliationMode === 'SINGLE'
                  ? 'Single-academy policy active (1 connected academy at a time).'
                  : 'Manage linked academy affiliations and invitations.'}
              </p>
            </div>
          </div>

          {/* Incoming Academy Invitations */}
          {connState && connState.incomingInvitations.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wide text-amber-800">
                Incoming Academy Invitations ({connState.incomingInvitations.length})
              </div>
              <div className="space-y-2">
                {connState.incomingInvitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-sm text-slate-900">
                        {inv.academy?.name || 'Sports Academy'}{' '}
                        <span className="text-xs font-semibold text-amber-800">
                          · Invited as {inv.requestedRole}
                        </span>
                      </div>
                      {inv.academy && (
                        <div className="text-xs text-slate-600">
                          {[inv.academy.city, inv.academy.state].filter(Boolean).join(', ')}
                        </div>
                      )}
                      {inv.message && (
                        <p className="text-xs text-slate-700 mt-1">&ldquo;{inv.message}&rdquo;</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={connBusy}
                        onClick={async () => {
                          if (!profile?.approvalStatus || profile.approvalStatus !== 'APPROVED' || !profile.uniquePlayerId) {
                            navigate(
                              buildPlayerRegistrationRedirectPath(
                                '/my-player-id?tab=academies',
                                'academy-join'
                              )
                            );
                            return;
                          }
                          setConnBusy(true);
                          setError(null);
                          try {
                            await academyService.respondToConnectionRequest(inv.id, 'ACCEPT');
                            setSuccess(`Connected to ${inv.academy?.name || 'academy'}!`);
                            await Promise.all([loadMyAcademyConnections(), loadData()]);
                          } catch (err) {
                            if (isPlayerIdRequiredApiError(err)) {
                              navigate(
                                buildPlayerRegistrationRedirectPath(
                                  '/my-player-id?tab=academies',
                                  'academy-join'
                                )
                              );
                              return;
                            }
                            setError(extractApiError(err, 'Unable to accept invitation.'));
                          } finally {
                            setConnBusy(false);
                          }
                        }}
                        className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={connBusy}
                        onClick={async () => {
                          setConnBusy(true);
                          setError(null);
                          try {
                            await academyService.respondToConnectionRequest(inv.id, 'REJECT');
                            setSuccess('Invitation declined.');
                            await loadMyAcademyConnections();
                          } catch (err) {
                            setError(extractApiError(err, 'Unable to decline invitation.'));
                          } finally {
                            setConnBusy(false);
                          }
                        }}
                        className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-semibold disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Memberships */}
          {connState && connState.memberships.length > 0 && (
            <div className="space-y-2.5">
              {connState.memberships.map((m) => (
                <div
                  key={m.id}
                  className="border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Link
                        to={`/academies/${m.academyId}`}
                        className="font-bold text-sm text-slate-900 hover:text-emerald-700 hover:underline truncate"
                      >
                        {m.academy?.name || 'Academy'}
                      </Link>
                      {m.academy?.isVerified && (
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      )}
                      <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 text-[11px] font-bold">
                        {m.roleInAcademy}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {[m.academy?.city, m.academy?.state].filter(Boolean).join(', ')}
                      {m.joinedAt
                        ? ` · Connected since ${new Date(m.joinedAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}`
                        : ''}
                    </div>
                  </div>
                  {!m.isOwner && (
                    <button
                      type="button"
                      disabled={connBusy}
                      onClick={() => {
                        setLeaveReason('');
                        setLeaveTarget(m);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Leave Academy
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Pending Outgoing Requests */}
          {connState && connState.outgoingRequests.length > 0 && (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="text-xs font-bold text-slate-700">
                Pending Connection Requests ({connState.outgoingRequests.length})
              </div>
              <div className="space-y-1.5">
                {connState.outgoingRequests.map((reqItem) => (
                  <div
                    key={reqItem.id}
                    className="flex items-center justify-between gap-2 text-xs bg-sky-50/70 border border-sky-200 rounded-lg px-3 py-2"
                  >
                    <span className="font-medium text-slate-800 truncate">
                      {reqItem.academy?.name || 'Academy'} · Pending approval
                    </span>
                    <button
                      type="button"
                      disabled={connBusy}
                      onClick={async () => {
                        setConnBusy(true);
                        try {
                          await academyService.cancelConnectionRequest(reqItem.id);
                          setSuccess('Connection request cancelled.');
                          await loadMyAcademyConnections();
                        } catch (err) {
                          setError(extractApiError(err, 'Unable to cancel request.'));
                        } finally {
                          setConnBusy(false);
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
      )}

      {/* Privacy & Data Retention Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-700" />
            <h3 className="font-display text-lg font-bold text-slate-900">
              Public Privacy Controls
            </h3>
          </div>
          {profile.isMinor && (
            <p className="text-xs text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-3 py-2">
              Youth Protection: Phone and email visibility are locked OFF while under 18.
            </p>
          )}
          <div className="space-y-3 text-sm">
            {[
              { key: 'showCity' as const, label: 'Show City & State publicly', locked: false },
              { key: 'showEmail' as const, label: 'Show Email Address publicly', locked: profile.isMinor },
              { key: 'showPhone' as const, label: 'Show Mobile Number publicly', locked: profile.isMinor },
              { key: 'showAcademyAffiliations' as const, label: 'Show Linked Sports Academies', locked: false },
              { key: 'allowPublicSearch' as const, label: 'Appear in Public Player Directory search', locked: false },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between gap-3 cursor-pointer">
                <span className={item.locked ? 'text-slate-400' : 'text-slate-700 font-medium'}>
                  {item.label}
                </span>
                <input
                  type="checkbox"
                  disabled={savingPrivacy || item.locked}
                  checked={item.locked ? false : Boolean(profile.privacySettings?.[item.key])}
                  onChange={(e) => handleTogglePrivacy(item.key, e.target.checked)}
                />
              </label>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-slate-700" />
            <h3 className="font-display text-lg font-bold text-slate-900">
              Identity Security &amp; Retention
            </h3>
          </div>
          <div className="text-xs text-slate-600 space-y-1.5">
            <div>
              Method: <strong className="text-slate-900">{profile.identityVerification.verificationMethod}</strong>
            </div>
            {profile.identityVerification.aadhaarMasked && (
              <div>
                Masked Aadhaar:{' '}
                <strong className="font-mono text-slate-900">{profile.identityVerification.aadhaarMasked}</strong>
              </div>
            )}
            <div>
              Verification Status:{' '}
              <strong className="text-slate-900">{profile.identityVerification.status}</strong>
            </div>
            <div>
              Retention Status:{' '}
              <strong className="text-slate-900">
                {profile.identityVerification.retentionStatus || 'ACTIVE'}
              </strong>
            </div>
          </div>

          <button
            type="button"
            disabled={
              requestingDeletion ||
              profile.identityVerification.retentionStatus === 'DELETION_REQUESTED' ||
              profile.identityVerification.retentionStatus === 'PURGED'
            }
            onClick={handleRequestIdentityDeletion}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              {profile.identityVerification.retentionStatus === 'DELETION_REQUESTED'
                ? 'Identity Deletion Requested'
                : 'Request Identity Document Deletion / Purge'}
            </span>
          </button>

          {linkedAcademies.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                Linked Academies
              </div>
              <div className="flex flex-wrap gap-2">
                {linkedAcademies.map((ac) => (
                  <Link
                    key={ac.id}
                    to={`/academies/${ac.id}`}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-xs font-medium text-slate-800"
                  >
                    {ac.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Delete Player ID Danger Zone */}
      <section className="bg-red-50/60 border border-red-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-red-900">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <h3 className="font-display text-base font-bold">Delete Player ID</h3>
          </div>
          <p className="text-xs text-red-800/90 max-w-2xl">
            Permanently retire your Player ID ({profile.uniquePlayerId || 'draft'}) and remove your
            identity documents. Historical match scorecards stay preserved, and retired Player IDs
            are never reused. Active tournament captains must transfer captaincy before deleting.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDeleteConfirmOpen(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white border border-red-300 hover:bg-red-100 text-red-700 text-xs font-bold whitespace-nowrap shrink-0"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete Player ID</span>
        </button>
      </section>

      <Modal
        open={deleteConfirmOpen}
        onClose={() => !deletingProfile && setDeleteConfirmOpen(false)}
        title="Delete Player ID Permanently?"
        subtitle={profile.uniquePlayerId || profile.fullName}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            This will permanently delete your Player Profile and retire{' '}
            <strong className="font-mono text-slate-900">
              {profile.uniquePlayerId || 'your Player ID'}
            </strong>
            . If you register again later, a brand new Player ID will be assigned and past match
            statistics will remain safely archived.
          </p>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={deletingProfile}
              onClick={() => setDeleteConfirmOpen(false)}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deletingProfile}
              onClick={() => void handleDeletePlayerId()}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
            >
              {deletingProfile ? 'Deleting...' : 'Confirm Delete Player ID'}
            </button>
          </div>
        </div>
      </Modal>

      <SharePlayerProfileModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        player={publicView}
      />

      {isApproved && (
        <ShareContentModal
          open={chatShareOpen}
          onClose={() => setChatShareOpen(false)}
          payload={{
            mode: 'player',
            playerProfileId: profile.id,
            uniquePlayerId: profile.uniquePlayerId || profile.id,
            fullName: profile.fullName,
          }}
        />
      )}

      <Modal
        open={Boolean(leaveTarget)}
        onClose={() => !connBusy && setLeaveTarget(null)}
        title={`Leave ${leaveTarget?.academy?.name || 'Academy'}`}
        subtitle="Your historical match stats and verified achievements stay safely preserved."
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!leaveTarget || leaveReason.trim().length < 3) return;
            setConnBusy(true);
            setError(null);
            try {
              await academyService.leaveAcademy(leaveTarget.academyId, leaveReason.trim());
              setSuccess(`You have left ${leaveTarget.academy?.name || 'the academy'}.`);
              setLeaveTarget(null);
              await Promise.all([loadMyAcademyConnections(), loadData()]);
            } catch (err) {
              setError(extractApiError(err, 'Unable to leave academy.'));
            } finally {
              setConnBusy(false);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reason for Leaving (Required) *
            </label>
            <textarea
              rows={3}
              required
              minLength={3}
              maxLength={350}
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder="e.g. Moving to another city / joining new club..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={connBusy}
              onClick={() => setLeaveTarget(null)}
              className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={connBusy || leaveReason.trim().length < 3}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
            >
              {connBusy ? 'Leaving...' : 'Confirm Leave Academy'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

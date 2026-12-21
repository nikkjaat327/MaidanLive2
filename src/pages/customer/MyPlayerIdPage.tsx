import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BadgeCheck,
  Ban,
  Briefcase,
  Building2,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  IdCard,
  Layers,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Send,
  Share2,
  Shield,
  ShieldCheck,
  Timer,
  Trash2,
  Trophy,
  User,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import playerCardKabaddi from '../../assets/images/player_card_kabaddi_1797860701866.jpg';
import playerCardCricket from '../../assets/images/player_card_cricket_1797860700148.jpg';
import playerCardVolleyball from '../../assets/images/player_card_volleyball_clean_1797860811151.jpg';
import playerCardFootball from '../../assets/images/player_card_football_clean_1797860812873.jpg';
import heroStadiumBanner from '../../assets/images/profile_stadium_banner_1797852696116.jpg';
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

function getSportCardBackground(sports: PlayerSportEntry[], fallbackSport?: string): string {
  const candidates = [
    sports[0]?.sportName,
    ...sports.slice(1).map((s) => s.sportName),
    fallbackSport,
  ]
    .filter(Boolean)
    .map((s) => String(s).toLowerCase());

  for (const name of candidates) {
    if (name.includes('kabaddi')) return playerCardKabaddi;
    if (name.includes('volley')) return playerCardVolleyball;
    if (name.includes('cricket')) return playerCardCricket;
    if (name.includes('football') || name.includes('soccer')) return playerCardFootball;
  }
  return playerCardCricket;
}

function getSportBadgeMeta(sportName: string): {
  bg: string;
  color: string;
  glyph: string;
} {
  const key = sportName.toLowerCase();
  if (key.includes('kabaddi')) {
    return { bg: 'bg-rose-50', color: 'text-rose-600', glyph: 'kabaddi' };
  }
  if (key.includes('volley')) {
    return { bg: 'bg-sky-50', color: 'text-sky-600', glyph: 'volleyball' };
  }
  if (key.includes('cricket')) {
    return { bg: 'bg-emerald-50', color: 'text-emerald-600', glyph: 'cricket' };
  }
  if (key.includes('football') || key.includes('soccer')) {
    return { bg: 'bg-amber-50', color: 'text-amber-600', glyph: 'football' };
  }
  return { bg: 'bg-orange-50', color: 'text-[#EA580C]', glyph: 'generic' };
}

function SportRowIcon({ sportName }: { sportName: string }) {
  const meta = getSportBadgeMeta(sportName);
  return (
    <div
      className={`w-11 h-11 rounded-xl shrink-0 flex items-center justify-center ${meta.bg} ${meta.color}`}
      aria-hidden="true"
    >
      {meta.glyph === 'kabaddi' ? (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="currentColor">
          <circle cx="9.5" cy="7.5" r="2.3" />
          <circle cx="18.5" cy="7.5" r="2.3" />
          <path d="M5.5 15.5c.8-2.6 2.3-4.2 4.2-4.2 1.2 0 2.3.7 3.2 1.8l1.1 1.3 1.1-1.3c.9-1.1 2-1.8 3.2-1.8 1.9 0 3.4 1.6 4.2 4.2l-1.9.7-.9-2.5-1.1 2.9 1.6 5.9-2.2.6-1.4-4.7-1.4 2.1h-2.4l-1.4-2.1-1.4 4.7-2.2-.6 1.6-5.9-1.1-2.9-.9 2.5-1.9-.7z" />
        </svg>
      ) : meta.glyph === 'volleyball' ? (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3a13 13 0 0 1 6 11" />
          <path d="M4.2 15.8A13 13 0 0 1 12 3" />
          <path d="M19.8 15.8A13 13 0 0 1 4.2 15.8" />
        </svg>
      ) : meta.glyph === 'cricket' ? (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.5 3.5l6 6-8.2 8.2-4.5-1.5-1.5-4.5L14.5 3.5z" />
          <path d="M7.8 16.2L3.5 20.5" />
          <circle cx="18.5" cy="18.5" r="2" fill="currentColor" stroke="none" />
        </svg>
      ) : meta.glyph === 'football' ? (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="12" cy="12" r="9" />
          <polygon points="12,7.5 15.5,10 14.2,14 9.8,14 8.5,10" fill="currentColor" stroke="none" />
        </svg>
      ) : (
        <Trophy className="w-5 h-5" />
      )}
    </div>
  );
}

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
  const [availabilityStatus, setAvailabilityStatus] = useState<
    'NONE' | 'OPEN_TO_JOIN' | 'LOOKING_FOR_TRIALS'
  >('NONE');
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
      <div className="max-w-2xl mx-auto px-3 sm:px-5 py-6 space-y-4">
        <div className="h-72 rounded-3xl bg-slate-200 animate-pulse" />
        <div className="h-44 rounded-2xl bg-slate-100 animate-pulse" />
        <div className="h-28 rounded-2xl bg-slate-100 animate-pulse" />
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
            Complete player registration to receive your permanent Verified MaidanLive Player ID
            (`MLP-XXXXXXX`).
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
  const noteDirty = availabilityNote.trim() !== (profile.availabilityNote || '').trim();
  const cardBgImage = getSportCardBackground(sports, customerUser?.favoriteSport);
  const primarySportLabel = sports[0]?.sportName || customerUser?.favoriteSport || 'Athlete';
  const identityStatus = profile.identityVerification?.status || 'NOT_SUBMITTED';
  const retentionStatus = profile.identityVerification?.retentionStatus || 'ACTIVE';
  const hasIdentityDocUploaded = Boolean(
    profile.identityVerification?.verificationMethod !== 'NONE' &&
      (profile.identityVerification?.hasIdentityDoc ||
        profile.identityVerification?.identityDocName)
  );
  const hasAchievementCertUploaded = achievements.some((ach) => Boolean(ach.proofFileId));
  const hasVerificationBadge = Boolean(
    identityStatus === 'VERIFIED' && hasIdentityDocUploaded && hasAchievementCertUploaded
  );

  return (
    <div className="max-w-2xl lg:max-w-3xl mx-auto px-0 sm:px-5 pb-8 space-y-3.5">
      {/* Dark Hero Banner + Overlapping Sport-Specific Emerald ID Card */}
      <section className="relative overflow-hidden sm:rounded-3xl bg-[#0A1426] sm:mt-4 shadow-lg">
        {/* Stadium floodlight glow artwork */}
        <img
          src={heroStadiumBanner}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-60 sm:h-64 w-full object-cover object-right opacity-85"
        />
        {/* Smooth navy-to-amber vignette blending hero into card zone */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#081224] via-[#0B172E]/82 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-[#081224]/30 via-transparent to-[#0A1426]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-12 w-64 h-64 rounded-full bg-amber-500/20 blur-3xl"
        />

        <div className="relative px-4 pt-5 pb-4 sm:px-6 sm:pt-7 sm:pb-6 space-y-4 sm:space-y-5">
          {/* Hero Header Copy & 3 Icon Action Buttons */}
          <div className="max-w-[265px] sm:max-w-md space-y-1.5">
            <h1 className="font-display text-[26px] sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2 leading-tight">
              <span>{t('playerId.title', 'My Player ID')}</span>
              {hasVerificationBadge ? (
                <BadgeCheck
                  className="w-6 h-6 sm:w-7 sm:h-7 text-white fill-[#F97316] shrink-0"
                  aria-label="Verified"
                />
              ) : null}
            </h1>
            <p className="text-[12.5px] sm:text-sm text-slate-200/90 leading-snug">
              Manage your official player credentials, achievements, and privacy visibility.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/players/register?step=3"
              aria-label="Edit Player ID or Upload Verification Documents"
              title="Edit Player ID / Upload Documents"
              className="w-12 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
            >
              <Pencil className="w-[18px] h-[18px]" />
            </Link>
            {isApproved && (
              <button
                type="button"
                onClick={() => setChatShareOpen(true)}
                aria-label="Send Player ID in Chat"
                title="Send in Chat"
                className="w-12 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
              >
                <Send className="w-[18px] h-[18px]" />
              </button>
            )}
            {isApproved && publicView && (
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                aria-label="Share Player Card & QR"
                title="Share Player Card & QR"
                className="w-12 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
              >
                <Share2 className="w-[18px] h-[18px]" />
              </button>
            )}
          </div>

          {/* Floating Sport-Specific Emerald Verified ID Card */}
          <div className="relative overflow-hidden rounded-[22px] border border-emerald-400/35 shadow-[0_14px_34px_rgba(0,0,0,0.45)] bg-[#022619]">
            <img
              src={cardBgImage}
              alt={`${primarySportLabel} player card backdrop`}
              className="pointer-events-none absolute inset-0 w-full h-full object-cover object-right"
            />
            {/* Soft left scrim keeping athlete silhouette visible on the right */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#022417]/80 via-[#033221]/35 to-transparent"
            />

            <div className="relative p-4 sm:p-5 space-y-3.5">
              <div className="flex items-start gap-3.5 sm:gap-5">
                {/* Left Column: Glowing Avatar + Compact Public ID Card Button */}
                <div className="flex flex-col items-start gap-2.5 shrink-0">
                  <div className="w-[86px] h-[86px] sm:w-24 sm:h-24 rounded-2xl border-2 border-emerald-400/80 shadow-[0_0_20px_rgba(16,185,129,0.4)] bg-emerald-950/60 overflow-hidden flex items-center justify-center">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={profile.fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-11 h-11 text-emerald-100" />
                    )}
                  </div>

                  {isApproved && profile.uniquePlayerId && (
                    <Link
                      to={`/players/id/${encodeURIComponent(profile.uniquePlayerId)}`}
                      aria-label="View Public Player Card"
                      title="View Public Card"
                      className="w-12 h-9 rounded-xl bg-[#07442E]/75 hover:bg-[#0A5A3E]/90 border border-emerald-300/45 text-white flex items-center justify-center backdrop-blur-sm shadow-sm transition-colors"
                    >
                      <IdCard className="w-5 h-5" />
                    </Link>
                  )}
                </div>

                {/* Right Column: ID Pill, Status Pill, Name, Location | Gender */}
                <div className="min-w-0 flex-1 space-y-2">
                  {/* Copyable Player ID Pill */}
                  <div>
                    {profile.uniquePlayerId ? (
                      <button
                        type="button"
                        onClick={() => void handleCopyOwnPlayerId()}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#063A27]/80 border border-emerald-400/55 text-white font-mono text-xs sm:text-sm font-bold tabular-nums hover:bg-[#084C33]/90 transition-colors cursor-pointer backdrop-blur-sm"
                        title="Copy Player ID"
                      >
                        <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                        <span>{profile.uniquePlayerId}</span>
                        {copiedPlayerId ? (
                          <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-emerald-100/80 shrink-0" />
                        )}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/45 text-amber-200 text-xs font-semibold backdrop-blur-sm">
                        <Clock className="w-3.5 h-3.5" />
                        Pending Approval
                      </span>
                    )}
                  </div>

                  {/* Verification Status Pill */}
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#052E1F]/80 border border-emerald-300/25 text-[11px] sm:text-xs font-semibold text-white backdrop-blur-sm">
                      <Briefcase className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      {hasVerificationBadge ? (
                        <span>
                          <span className="text-amber-300 font-bold">Verified</span>
                          <span className="text-emerald-100/80"> / Identity</span>
                        </span>
                      ) : !hasIdentityDocUploaded && !hasAchievementCertUploaded ? (
                        <span>ID Active · Upload Both Docs</span>
                      ) : !hasIdentityDocUploaded ? (
                        <span>ID Active · Upload Aadhaar / ID</span>
                      ) : !hasAchievementCertUploaded ? (
                        <span>ID Active · Upload Certificate</span>
                      ) : isApproved && identityStatus === 'PENDING' ? (
                        <span>ID Active · Verification Pending</span>
                      ) : isApproved && identityStatus === 'REJECTED' ? (
                        <span className="text-red-200">ID Active · Verification Rejected</span>
                      ) : isApproved && identityStatus === 'INFO_REQUIRED' ? (
                        <span className="text-amber-200">ID Active · Info Requested</span>
                      ) : (
                        <span>{profile.approvalStatus.replace(/_/g, ' ')}</span>
                      )}
                    </span>
                  </div>

                  {/* Player Full Name */}
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-tight break-words pt-0.5 drop-shadow-sm">
                    {profile.fullName}
                  </h2>

                  {/* Location | Gender */}
                  <p className="text-[11px] sm:text-xs text-emerald-50/95 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {locationLine && (
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                        <span className="truncate max-w-[175px] sm:max-w-none">{locationLine}</span>
                      </span>
                    )}
                    {locationLine && profile.gender && (
                      <span className="text-emerald-200/50">|</span>
                    )}
                    {profile.gender && (
                      <span className="inline-flex items-center gap-1 shrink-0">
                        {genderSymbol && <span className="font-semibold">{genderSymbol}</span>}
                        <span>{profile.gender}</span>
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Upload Both Documents CTA (whenever either doc is missing or verification rejected) */}
              {(!hasIdentityDocUploaded ||
                !hasAchievementCertUploaded ||
                identityStatus === 'NOT_SUBMITTED' ||
                identityStatus === 'REJECTED') && (
                <Link
                  to="/players/register?step=3"
                  className="w-full min-h-[42px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/55 hover:bg-emerald-500/30 text-white text-xs sm:text-sm font-bold transition-colors backdrop-blur-sm"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>
                    {!hasIdentityDocUploaded || !hasAchievementCertUploaded
                      ? 'Upload Both Docs for Verification Badge'
                      : 'Verify Identity Now for Verified Badge'}
                  </span>
                  <ArrowRight className="w-4 h-4 text-emerald-300 shrink-0" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="px-3 sm:px-0 space-y-3.5">
        <FeedbackBanner type="error" message={queryError} onDismiss={() => setError(null)} />
        <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

        {/* Match & Trial Availability Card */}
        <section
          id="availability-toggle"
          className="bg-white border border-slate-200/85 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#EA580C] flex items-center justify-center shrink-0 mt-0.5">
              <CalendarDays className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-[17px] sm:text-lg font-extrabold text-slate-900 leading-snug">
                Match &amp; Trial Availability
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                Let local captains, clubs, and academies see if you are available to join matches or
                trials.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {(
              [
                { value: 'OPEN_TO_JOIN', label: 'Open to Join Team', Icon: Users },
                { value: 'LOOKING_FOR_TRIALS', label: 'Looking for Trials', Icon: Timer },
                { value: 'NONE', label: 'Not Available', Icon: Ban },
              ] as const
            ).map(({ value, label, Icon }) => {
              const active = availabilityStatus === value;
              return (
                <button
                  key={value}
                  type="button"
                  disabled={savingAvailability}
                  onClick={() => {
                    setAvailabilityStatus(value);
                    void handleSaveAvailability(value, availabilityNote);
                  }}
                  className={`relative min-h-[78px] px-2 py-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer disabled:opacity-60 ${
                    active
                      ? 'border-[#FB923C] bg-[#FFF7ED] text-slate-900 shadow-xs'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {active && (
                    <span
                      className="absolute top-1.5 right-1.5 w-[18px] h-[18px] rounded-full bg-[#F97316] text-white flex items-center justify-center"
                      aria-hidden="true"
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                  <Icon
                    className={`w-5 h-5 shrink-0 ${active ? 'text-[#EA580C]' : 'text-slate-600'}`}
                  />
                  <span className="text-[11.5px] sm:text-xs font-bold leading-tight text-slate-900">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 min-h-[42px] focus-within:border-[#EA580C] focus-within:bg-white transition-colors">
            <Pencil className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              maxLength={160}
              value={availabilityNote}
              onChange={(e) => setAvailabilityNote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && noteDirty && !savingAvailability) {
                  e.preventDefault();
                  void handleSaveAvailability();
                }
              }}
              onBlur={() => {
                if (noteDirty && !savingAvailability) {
                  void handleSaveAvailability();
                }
              }}
              placeholder="Optional note (e.g. Available weekends · Fast bowler)"
              className="w-full py-2 text-xs text-slate-800 placeholder:text-slate-400 bg-transparent outline-none"
            />
            {noteDirty && (
              <button
                type="button"
                disabled={savingAvailability}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void handleSaveAvailability()}
                className="px-2.5 py-1 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-[11px] font-bold shrink-0 cursor-pointer disabled:opacity-50"
              >
                {savingAvailability ? '...' : 'Save'}
              </button>
            )}
          </div>
        </section>

        {/* Registered Sports Card */}
        <section className="bg-white border border-slate-200/85 rounded-2xl p-4 sm:p-5 space-y-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <Link
            to="/players/register"
            className="flex items-center justify-between gap-2 group"
          >
            <h3 className="font-display text-[17px] sm:text-lg font-extrabold text-slate-900 flex items-center gap-2.5">
              <Layers className="w-5 h-5 text-[#F97316] shrink-0" />
              <span>Registered Sports ({sports.length})</span>
            </h3>
            <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-slate-900 transition-colors shrink-0" />
          </Link>

          <div className="space-y-2.5">
            {sports.map((sp, i) => (
              <div
                key={`${sp.sportName}-${i}`}
                className="bg-slate-50/90 border border-slate-200/75 rounded-xl px-3.5 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <SportRowIcon sportName={sp.sportName} />
                  <div className="min-w-0">
                    <div className="font-extrabold text-[15px] text-slate-900 truncate">
                      {sp.sportName}
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {[
                        sp.playingRole,
                        sp.playingPosition,
                        sp.battingStyle,
                        sp.bowlingStyle,
                        sp.preferredFoot,
                        sp.experienceLevel,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Registered Athlete'}
                    </p>
                  </div>
                </div>
                {sp.jerseyNumber && (
                  <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-200/75 text-slate-800 tabular-nums shrink-0">
                    #{sp.jerseyNumber}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* My Achievements & Verification Card */}
        <section className="bg-white border border-slate-200/85 rounded-2xl p-4 sm:p-5 space-y-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[17px] sm:text-lg font-extrabold text-slate-900 flex items-center gap-2.5">
              <Award className="w-5 h-5 text-[#F97316] shrink-0" />
              <span>My Achievements &amp; Verification</span>
            </h3>
            <Link
              to="/players/register?step=3"
              aria-label="Add Achievement"
              title="Add Achievement"
              className="w-8 h-8 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white flex items-center justify-center shrink-0 transition-colors shadow-xs"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </Link>
          </div>

          {achievements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-5 flex items-center justify-center gap-3.5">
              <Trophy className="w-9 h-9 text-slate-400 shrink-0 stroke-[1.6]" />
              <div className="min-w-0">
                <div className="font-bold text-sm text-slate-900">No achievements added yet</div>
                <p className="text-xs text-slate-500 leading-snug mt-0.5">
                  Add your achievements and verified records to showcase on your public profile.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {achievements.map((ach, idx) => (
                <div
                  key={ach.id || idx}
                  className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-3.5 space-y-1"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                      <Award className="w-3 h-3" />
                      {ach.level}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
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
                  <div className="font-bold text-slate-900 text-sm">{ach.title}</div>
                  <div className="text-xs text-slate-500">
                    {ach.sportName} · {ach.year} · Proof: {ach.proofFileName}
                  </div>
                  {ach.verificationRemarks && (
                    <div className="text-xs text-amber-800 mt-1">
                      Note: {ach.verificationRemarks}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Linked Academies & Network */}
        {hasAnyAcademySectionData && (
          <section
            id="linked-academies-network"
            className={`bg-white border rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] ${
              focusAcademies
                ? 'border-emerald-400 ring-2 ring-emerald-500/20'
                : 'border-slate-200/85'
            }`}
          >
            <div>
              <h3 className="font-display text-[17px] sm:text-lg font-extrabold text-slate-900 flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-[#F97316] shrink-0" />
                <span>Linked Academies &amp; Network</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {connState?.affiliationMode === 'SINGLE'
                  ? 'Single-academy policy active (1 connected academy at a time).'
                  : 'Manage linked academy affiliations and invitations.'}
              </p>
            </div>

            {/* Incoming Academy Invitations */}
            {connState && connState.incomingInvitations.length > 0 && (
              <div className="space-y-2">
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
                            if (
                              !profile?.approvalStatus ||
                              profile.approvalStatus !== 'APPROVED' ||
                              !profile.uniquePlayerId
                            ) {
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
              <div className="space-y-2">
                {connState.memberships.map((m) => (
                  <div
                    key={m.id}
                    className="border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/75"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Link
                          to={`/academies/${m.academyId}`}
                          className="font-bold text-sm text-slate-900 hover:text-[#EA580C] hover:underline truncate"
                        >
                          {m.academy?.name || 'Academy'}
                        </Link>
                        {m.academy?.isVerified && (
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                        <span className="px-2 py-0.5 rounded bg-slate-200/80 text-slate-800 text-[11px] font-bold">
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

            {/* Quick linked academy chips if no detailed memberships fetched */}
            {(!connState || connState.memberships.length === 0) && linkedAcademies.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {linkedAcademies.map((ac) => (
                  <Link
                    key={ac.id}
                    to={`/academies/${ac.id}`}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-orange-50 text-xs font-semibold text-slate-800"
                  >
                    {ac.name}
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Public Privacy Controls Card */}
        <section className="bg-white border border-slate-200/85 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <h3 className="font-display text-[17px] sm:text-lg font-extrabold text-slate-900 flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#F97316] shrink-0" />
            <span>Public Privacy Controls</span>
          </h3>

          {profile.isMinor && (
            <p className="text-xs text-sky-800 bg-sky-50 border border-sky-200 rounded-xl px-3 py-2">
              Youth Protection: Phone and email visibility are locked OFF while under 18.
            </p>
          )}

          <div className="space-y-3">
            {(
              [
                {
                  key: 'showCity' as const,
                  label: 'Show City & State publicly',
                  locked: false,
                  Icon: MapPin,
                },
                {
                  key: 'showEmail' as const,
                  label: 'Show Email Address publicly',
                  locked: profile.isMinor,
                  Icon: Mail,
                },
                {
                  key: 'showPhone' as const,
                  label: 'Show Mobile Number publicly',
                  locked: profile.isMinor,
                  Icon: Phone,
                },
                {
                  key: 'showAcademyAffiliations' as const,
                  label: 'Show Linked Sports Academies',
                  locked: false,
                  Icon: Building2,
                },
                {
                  key: 'allowPublicSearch' as const,
                  label: 'Appear in Public Player Directory search',
                  locked: false,
                  Icon: Users,
                },
              ]
            ).map(({ key, label, locked, Icon }) => {
              const checked = locked ? false : Boolean(profile.privacySettings?.[key]);
              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-3 py-0.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        locked ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    />
                    <span
                      className={`text-[13px] sm:text-sm font-semibold truncate ${
                        locked ? 'text-slate-400' : 'text-slate-800'
                      }`}
                    >
                      {label}
                    </span>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    aria-label={label}
                    disabled={savingPrivacy || locked}
                    onClick={() => void handleTogglePrivacy(key, !checked)}
                    className={`relative inline-flex h-[26px] w-[46px] shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-1 ${
                      checked ? 'bg-[#F97316]' : 'bg-slate-200'
                    } ${savingPrivacy || locked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-[22px] w-[22px] rounded-full bg-white shadow-sm transform transition-transform duration-200 mt-[2px] ${
                        checked ? 'translate-x-[22px]' : 'translate-x-[2px]'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Identity Security & Retention Card */}
        <section className="bg-white border border-slate-200/85 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <h3 className="font-display text-[17px] sm:text-lg font-extrabold text-slate-900 flex items-center gap-2.5">
            <Lock className="w-5 h-5 text-[#F97316] shrink-0" />
            <span>Identity Security &amp; Retention</span>
          </h3>

          <div className="space-y-2.5 text-[13px] text-slate-700">
            <div className="flex flex-wrap items-center gap-2">
              <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
              <span>Method:</span>
              <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-900 font-bold text-xs uppercase tracking-wide">
                {profile.identityVerification.verificationMethod}
              </span>
            </div>

            {profile.identityVerification.aadhaarMasked && (
              <div className="flex flex-wrap items-center gap-2">
                <CreditCard className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Masked Aadhaar:</span>
                <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-900 font-mono font-bold text-xs tabular-nums">
                  {profile.identityVerification.aadhaarMasked}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
              <span>Verification Status:</span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold uppercase ${
                  identityStatus === 'VERIFIED'
                    ? 'bg-emerald-50 text-emerald-700'
                    : identityStatus === 'REJECTED'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-amber-50 text-amber-800'
                }`}
              >
                {identityStatus === 'VERIFIED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>{identityStatus.replace(/_/g, ' ')}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
              <span>Retention Status:</span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold uppercase ${
                  retentionStatus === 'PURGED' || retentionStatus === 'DELETION_REQUESTED'
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-sky-50 text-sky-700'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>{retentionStatus.replace(/_/g, ' ')}</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={
              requestingDeletion ||
              retentionStatus === 'DELETION_REQUESTED' ||
              retentionStatus === 'PURGED'
            }
            onClick={handleRequestIdentityDeletion}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs sm:text-[13px] font-bold transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>
              {retentionStatus === 'DELETION_REQUESTED'
                ? 'Identity Deletion Requested'
                : 'Request Identity Document Deletion / Purge'}
            </span>
          </button>
        </section>

        {/* Delete Player ID Danger Card */}
        <section className="bg-[#FFF5F5] border border-red-200/85 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#991B1B]">
              <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0" />
              <h3 className="font-display text-[17px] sm:text-lg font-extrabold">Delete Player ID</h3>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
              Permanently retire your Player ID ({profile.uniquePlayerId || 'draft'}) and remove your
              identity documents. Historical match scorecards stay preserved. Active tournament
              captains must transfer captaincy before deleting.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setDeleteConfirmOpen(true)}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>Delete Player ID</span>
          </button>
        </section>
      </div>

      {/* Delete Confirmation Modal */}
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

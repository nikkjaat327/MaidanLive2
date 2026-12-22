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
  RefreshCw,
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
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';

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

function getSportBadgeMeta(
  sportName: string,
  isDarkArena = false
): {
  bg: string;
  color: string;
  glyph: string;
} {
  const key = sportName.toLowerCase();
  if (key.includes('kabaddi')) {
    return isDarkArena
      ? { bg: 'bg-rose-500/20', color: 'text-rose-300', glyph: 'kabaddi' }
      : { bg: 'bg-rose-50', color: 'text-rose-600', glyph: 'kabaddi' };
  }
  if (key.includes('volley')) {
    return isDarkArena
      ? { bg: 'bg-sky-500/20', color: 'text-sky-300', glyph: 'volleyball' }
      : { bg: 'bg-sky-50', color: 'text-sky-600', glyph: 'volleyball' };
  }
  if (key.includes('cricket')) {
    return isDarkArena
      ? { bg: 'bg-emerald-500/20', color: 'text-emerald-300', glyph: 'cricket' }
      : { bg: 'bg-emerald-50', color: 'text-emerald-600', glyph: 'cricket' };
  }
  if (key.includes('football') || key.includes('soccer')) {
    return isDarkArena
      ? { bg: 'bg-amber-500/20', color: 'text-amber-300', glyph: 'football' }
      : { bg: 'bg-amber-50', color: 'text-amber-600', glyph: 'football' };
  }
  return isDarkArena
    ? { bg: 'bg-orange-500/20', color: 'text-orange-300', glyph: 'generic' }
    : { bg: 'bg-orange-50', color: 'text-[#EA580C]', glyph: 'generic' };
}

function SportRowIcon({ sportName, isDarkArena = false }: { sportName: string; isDarkArena?: boolean }) {
  const meta = getSportBadgeMeta(sportName, isDarkArena);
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
  const { t, language } = useLanguage();
  const isHi = language === 'hi';
  const { isDarkArena } = useCustomerTheme();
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
      ? extractApiError(
          myProfileQuery.error,
          isHi ? 'मेरी प्लेयर आईडी लोड करने में असमर्थ।' : 'Unable to load My Player ID.'
        )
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

  const cardCls = isDarkArena
    ? 'bg-[#121927] border border-white/10 text-white shadow-[0_2px_10px_rgba(0,0,0,0.3)]'
    : 'bg-white border border-slate-200/85 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.04)]';
  const subCardCls = isDarkArena
    ? 'bg-white/[0.04] border border-white/10 text-white'
    : 'bg-slate-50/90 border border-slate-200/75 text-slate-900';
  const headingCls = isDarkArena ? 'text-white' : 'text-slate-900';
  const mutedCls = isDarkArena ? 'text-slate-400' : 'text-slate-500';
  const bodyCls = isDarkArena ? 'text-slate-300' : 'text-slate-600';

  if (!customerUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center space-y-4">
        <div className={`${cardCls} rounded-2xl p-7 space-y-4`}>
          <h1 className={`font-display text-2xl font-bold ${headingCls}`}>
            {t('auth.signInRequired', isHi ? 'साइन इन आवश्यक है' : 'Sign in Required')}
          </h1>
          <p className={`text-sm ${bodyCls}`}>
            {isHi
              ? 'अपनी MaidanLive सत्यापित प्लेयर आईडी देखने के लिए साइन इन करें।'
              : 'Sign in to view your MaidanLive Verified Player ID.'}
          </p>
          <Link
            to="/login"
            className="inline-flex px-5 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold"
          >
            {t('nav.signIn', isHi ? 'साइन इन' : 'Sign In')}
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-2xl lg:max-w-3xl mx-auto px-3 sm:px-5 py-5 space-y-3">
        <div
          className={`h-64 rounded-3xl animate-pulse ${
            isDarkArena ? 'bg-white/10' : 'bg-slate-200'
          }`}
        />
        <div
          className={`h-40 rounded-2xl animate-pulse ${
            isDarkArena ? 'bg-white/[0.06]' : 'bg-slate-100'
          }`}
        />
        <div
          className={`h-24 rounded-2xl animate-pulse ${
            isDarkArena ? 'bg-white/[0.06]' : 'bg-slate-100'
          }`}
        />
      </div>
    );
  }

  if (myProfileQuery.isError && !data) {
    return (
      <div className="max-w-2xl mx-auto px-3 sm:px-6 py-10">
        <div className={`${cardCls} rounded-2xl p-7 text-center space-y-4`}>
          <AlertTriangle className="w-10 h-10 text-[#F97316] mx-auto" />
          <h1 className={`font-display text-xl font-bold ${headingCls}`}>
            {isHi ? 'प्लेयर आईडी लोड नहीं हो सकी' : 'Unable to load Player ID'}
          </h1>
          <p className={`text-sm ${bodyCls}`}>
            {extractApiError(
              myProfileQuery.error,
              isHi
                ? 'नेटवर्क या सर्वर समस्या के कारण डेटा लोड नहीं हो पाया। कृपया पुनः प्रयास करें।'
                : 'A network or server error prevented loading your Player ID. Please try again.'
            )}
          </p>
          <button
            type="button"
            onClick={() => void myProfileQuery.refetch()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-bold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            {isHi ? 'पुनः प्रयास करें' : 'Retry'}
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto px-3 sm:px-6 py-10">
        <div className={`${cardCls} rounded-2xl p-7 text-center space-y-4`}>
          <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto" />
          <h1 className={`font-display text-2xl font-bold ${headingCls}`}>
            {isHi
              ? 'आपने अभी खिलाड़ी पंजीकरण नहीं किया है'
              : "You haven't registered as a player yet"}
          </h1>
          <p className={`text-sm ${bodyCls}`}>
            {isHi
              ? 'अपनी स्थायी सत्यापित MaidanLive प्लेयर आईडी (MLP-XXXXXXX) पाने के लिए खिलाड़ी पंजीकरण पूरा करें।'
              : 'Complete player registration to receive your permanent Verified MaidanLive Player ID (`MLP-XXXXXXX`).'}
          </p>
          <Link
            to="/players/register"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold"
          >
            <UserPlus className="w-4 h-4" />
            {isHi ? 'खिलाड़ी के रूप में पंजीकरण करें' : 'Register as a Player'}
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
      setSuccess(
        isHi ? 'प्राइवेसी दृश्यता सेटिंग्स अपडेट हो गईं।' : 'Privacy visibility settings updated.'
      );
    } catch (err) {
      setError(
        extractApiError(
          err,
          isHi ? 'प्राइवेसी सेटिंग्स अपडेट करने में असमर्थ।' : 'Unable to update privacy settings.'
        )
      );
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
      setSuccess(
        isHi ? 'प्लेयर उपलब्धता स्थिति अपडेट हो गई।' : 'Player availability badge updated.'
      );
    } catch (err) {
      setError(
        extractApiError(
          err,
          isHi ? 'उपलब्धता स्थिति अपडेट करने में असमर्थ।' : 'Unable to update availability status.'
        )
      );
    } finally {
      setSavingAvailability(false);
    }
  };

  const handleRequestIdentityDeletion = async () => {
    setRequestingDeletion(true);
    setError(null);
    try {
      const res = await playerProfileService.requestIdentityDeletion();
      setSuccess(
        res.message ||
          (isHi
            ? 'पहचान डेटा हटाने का अनुरोध सबमिट हो गया।'
            : 'Identity data deletion request submitted.')
      );
      await loadData();
    } catch (err) {
      setError(
        extractApiError(
          err,
          isHi ? 'हटाने का अनुरोध सबमिट करने में असमर्थ।' : 'Unable to submit deletion request.'
        )
      );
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
      setSuccess(
        res.message ||
          (isHi
            ? 'आपकी प्लेयर आईडी स्थायी रूप से हटा दी गई है।'
            : 'Your Player ID has been deleted and retired permanently.')
      );
      window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.myPlayerProfile(customerScope) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myPlayerSummary(customerScope) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.playersRoot }),
      ]);
    } catch (err) {
      setDeleteConfirmOpen(false);
      setError(
        extractApiError(
          err,
          isHi ? 'अभी प्लेयर आईडी हटाने में असमर्थ।' : 'Unable to delete Player ID right now.'
        )
      );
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

  const genderLabel =
    profile.gender === 'Male'
      ? isHi
        ? 'पुरुष'
        : 'Male'
      : profile.gender === 'Female'
        ? isHi
          ? 'महिला'
          : 'Female'
        : profile.gender === 'Other'
          ? isHi
            ? 'अन्य'
            : 'Other'
          : profile.gender === 'Prefer not to say'
            ? isHi
              ? 'बताना नहीं चाहते'
              : 'Prefer not to say'
            : profile.gender;

  return (
    <div className="max-w-2xl lg:max-w-3xl mx-auto px-0 sm:px-5 pb-8 space-y-3">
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

        <div className="relative px-3.5 pt-4 pb-3.5 sm:px-6 sm:pt-6 sm:pb-5 space-y-3.5 sm:space-y-4">
          {/* Hero Header Copy & 3 Icon Action Buttons */}
          <div className="max-w-[270px] sm:max-w-md space-y-1">
            <h1 className="font-display text-[25px] sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2 leading-tight">
              <span>{t('playerId.title', isHi ? 'मेरी प्लेयर आईडी' : 'My Player ID')}</span>
              {hasVerificationBadge ? (
                <BadgeCheck
                  className="w-6 h-6 sm:w-7 sm:h-7 text-white fill-[#F97316] shrink-0"
                  aria-label={isHi ? 'सत्यापित' : 'Verified'}
                />
              ) : null}
            </h1>
            <p className="text-[12px] sm:text-sm text-slate-200/90 leading-snug">
              {isHi
                ? 'अपने आधिकारिक खिलाड़ी क्रेडेंशियल, उपलब्धियां और प्राइवेसी सेटिंग्स प्रबंधित करें।'
                : 'Manage your official player credentials, achievements, and privacy visibility.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/players/register?step=1"
              aria-label={isHi ? 'प्लेयर आईडी संपादित करें' : 'Edit Player ID'}
              title={isHi ? 'प्लेयर आईडी संपादित करें' : 'Edit Player ID'}
              className="w-11 h-9 sm:w-12 sm:h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
            >
              <Pencil className="w-[17px] h-[17px]" />
            </Link>
            {isApproved && (
              <button
                type="button"
                onClick={() => setChatShareOpen(true)}
                aria-label={isHi ? 'चैट में प्लेयर आईडी भेजें' : 'Send Player ID in Chat'}
                title={isHi ? 'चैट में भेजें' : 'Send in Chat'}
                className="w-11 h-9 sm:w-12 sm:h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
              >
                <Send className="w-[17px] h-[17px]" />
              </button>
            )}
            {isApproved && publicView && (
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                aria-label={isHi ? 'प्लेयर कार्ड व QR साझा करें' : 'Share Player Card & QR'}
                title={isHi ? 'प्लेयर कार्ड व QR साझा करें' : 'Share Player Card & QR'}
                className="w-11 h-9 sm:w-12 sm:h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
              >
                <Share2 className="w-[17px] h-[17px]" />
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

            <div className="relative p-3.5 sm:p-5 space-y-3">
              <div className="flex items-start gap-3 sm:gap-5">
                {/* Left Column: Glowing Avatar + Compact Public ID Card Button */}
                <div className="flex flex-col items-start gap-2 shrink-0">
                  <div
                    className={`w-[82px] h-[82px] sm:w-24 sm:h-24 overflow-hidden flex items-center justify-center ${
                      avatarUrl
                        ? 'rounded-full border-2 border-emerald-400/80 shadow-[0_0_20px_rgba(16,185,129,0.4)] bg-emerald-950/60'
                        : 'rounded-full border-2 border-white/80 shadow-[0_6px_20px_rgba(234,88,12,0.4)] bg-gradient-to-br from-[#FF8A1F] to-[#EA580C]'
                    }`}
                  >
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={profile.fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-white text-3xl sm:text-4xl font-extrabold select-none leading-none">
                        {(Array.from((profile.fullName || 'P').trim())[0] || 'P').toUpperCase()}
                      </span>
                    )}
                  </div>

                  {isApproved && profile.uniquePlayerId && (
                    <Link
                      to={`/players/id/${encodeURIComponent(profile.uniquePlayerId)}`}
                      aria-label={isHi ? 'सार्वजनिक प्लेयर कार्ड देखें' : 'View Public Player Card'}
                      title={isHi ? 'सार्वजनिक कार्ड देखें' : 'View Public Card'}
                      className="w-12 h-8 sm:h-9 rounded-xl bg-[#07442E]/75 hover:bg-[#0A5A3E]/90 border border-emerald-300/45 text-white flex items-center justify-center backdrop-blur-sm shadow-sm transition-colors"
                    >
                      <IdCard className="w-5 h-5" />
                    </Link>
                  )}
                </div>

                {/* Right Column: ID Pill, Status Pill, Name, Location | Gender */}
                <div className="min-w-0 flex-1 space-y-1.5">
                  {/* Copyable Player ID Pill */}
                  <div>
                    {profile.uniquePlayerId ? (
                      <button
                        type="button"
                        onClick={() => void handleCopyOwnPlayerId()}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#063A27]/80 border border-emerald-400/55 text-white font-mono text-xs sm:text-sm font-bold tabular-nums hover:bg-[#084C33]/90 transition-colors cursor-pointer backdrop-blur-sm"
                        title={isHi ? 'प्लेयर आईडी कॉपी करें' : 'Copy Player ID'}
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
                        {isHi ? 'स्वीकृति लंबित' : 'Pending Approval'}
                      </span>
                    )}
                  </div>

                  {/* Verification Status Pill */}
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#052E1F]/80 border border-emerald-300/25 text-[11px] sm:text-xs font-semibold text-white backdrop-blur-sm">
                      <Briefcase className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      {hasVerificationBadge ? (
                        <span>
                          <span className="text-amber-300 font-bold">
                            {isHi ? 'सत्यापित' : 'Verified'}
                          </span>
                          <span className="text-emerald-100/80">
                            {isHi ? ' / पहचान' : ' / Identity'}
                          </span>
                        </span>
                      ) : !hasIdentityDocUploaded && !hasAchievementCertUploaded ? (
                        <span>
                          {isHi ? 'ID सक्रिय · दोनों दस्तावेज़ अपलोड करें' : 'ID Active · Upload Both Docs'}
                        </span>
                      ) : !hasIdentityDocUploaded ? (
                        <span>
                          {isHi ? 'ID सक्रिय · आधार/ID अपलोड करें' : 'ID Active · Upload Aadhaar / ID'}
                        </span>
                      ) : !hasAchievementCertUploaded ? (
                        <span>
                          {isHi ? 'ID सक्रिय · प्रमाणपत्र अपलोड करें' : 'ID Active · Upload Certificate'}
                        </span>
                      ) : isApproved && identityStatus === 'PENDING' ? (
                        <span>
                          {isHi ? 'ID सक्रिय · सत्यापन लंबित' : 'ID Active · Verification Pending'}
                        </span>
                      ) : isApproved && identityStatus === 'REJECTED' ? (
                        <span className="text-red-200">
                          {isHi ? 'ID सक्रिय · सत्यापन अस्वीकृत' : 'ID Active · Verification Rejected'}
                        </span>
                      ) : isApproved && identityStatus === 'INFO_REQUIRED' ? (
                        <span className="text-amber-200">
                          {isHi ? 'ID सक्रिय · जानकारी अपेक्षित' : 'ID Active · Info Requested'}
                        </span>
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
                        <span>{genderLabel}</span>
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
                  className="w-full min-h-[40px] flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/55 hover:bg-emerald-500/30 text-white text-xs sm:text-sm font-bold transition-colors backdrop-blur-sm"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>
                    {!hasIdentityDocUploaded || !hasAchievementCertUploaded
                      ? isHi
                        ? 'वेरिफिकेशन बैज के लिए दोनों दस्तावेज़ अपलोड करें'
                        : 'Upload Both Docs for Verification Badge'
                      : isHi
                        ? 'वेरिफाइड बैज के लिए पहचान सत्यापित करें'
                        : 'Verify Identity Now for Verified Badge'}
                  </span>
                  <ArrowRight className="w-4 h-4 text-emerald-300 shrink-0" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="px-3 sm:px-0 space-y-3">
        <FeedbackBanner type="error" message={queryError} onDismiss={() => setError(null)} />
        <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

        {/* Match & Trial Availability Card */}
        <section
          id="availability-toggle"
          className={`${cardCls} rounded-2xl p-3.5 sm:p-4 space-y-3`}
        >
          <div className="flex items-start gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                isDarkArena ? 'bg-orange-500/15 text-[#FB923C]' : 'bg-orange-50 text-[#EA580C]'
              }`}
            >
              <CalendarDays className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <h3 className={`font-display text-[16px] sm:text-lg font-extrabold leading-snug ${headingCls}`}>
                {isHi ? 'मैच व ट्रायल उपलब्धता' : 'Match & Trial Availability'}
              </h3>
              <p className={`text-xs leading-relaxed mt-0.5 ${mutedCls}`}>
                {isHi
                  ? 'स्थानीय कप्तानों, क्लबों और अकादमियों को बताएं कि आप मैच या ट्रायल के लिए उपलब्ध हैं।'
                  : 'Let local captains, clubs, and academies see if you are available to join matches or trials.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {
                  value: 'OPEN_TO_JOIN',
                  label: isHi ? 'टीम जुड़ने को तैयार' : 'Open to Join Team',
                  Icon: Users,
                },
                {
                  value: 'LOOKING_FOR_TRIALS',
                  label: isHi ? 'ट्रायल की तलाश' : 'Looking for Trials',
                  Icon: Timer,
                },
                {
                  value: 'NONE',
                  label: isHi ? 'उपलब्ध नहीं' : 'Not Available',
                  Icon: Ban,
                },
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
                  className={`relative min-h-[72px] px-1.5 py-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer disabled:opacity-60 ${
                    active
                      ? isDarkArena
                        ? 'border-[#FB923C] bg-orange-500/15 text-white'
                        : 'border-[#FB923C] bg-[#FFF7ED] text-slate-900 shadow-xs'
                      : isDarkArena
                        ? 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-slate-200'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {active && (
                    <span
                      className="absolute top-1.5 right-1.5 w-[17px] h-[17px] rounded-full bg-[#F97316] text-white flex items-center justify-center"
                      aria-hidden="true"
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      active
                        ? 'text-[#F97316]'
                        : isDarkArena
                          ? 'text-slate-300'
                          : 'text-slate-600'
                    }`}
                  />
                  <span
                    className={`text-[11px] sm:text-xs font-bold leading-tight ${
                      isDarkArena ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            className={`flex items-center gap-2 rounded-xl border px-3 min-h-[40px] transition-colors focus-within:border-[#EA580C] ${
              isDarkArena
                ? 'border-white/10 bg-white/[0.04] focus-within:bg-white/[0.06]'
                : 'border-slate-200 bg-slate-50/70 focus-within:bg-white'
            }`}
          >
            <Pencil className={`w-4 h-4 shrink-0 ${mutedCls}`} />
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
              placeholder={
                isHi
                  ? 'वैकल्पिक नोट (जैसे, वीकेंड उपलब्ध · तेज़ गेंदबाज़)'
                  : 'Optional note (e.g. Available weekends · Fast bowler)'
              }
              className={`w-full py-2 text-xs bg-transparent outline-none ${
                isDarkArena
                  ? 'text-white placeholder:text-slate-500'
                  : 'text-slate-800 placeholder:text-slate-400'
              }`}
            />
            {noteDirty && (
              <button
                type="button"
                disabled={savingAvailability}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void handleSaveAvailability()}
                className="px-2.5 py-1 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-[11px] font-bold shrink-0 cursor-pointer disabled:opacity-50"
              >
                {savingAvailability ? '...' : isHi ? 'सहेजें' : 'Save'}
              </button>
            )}
          </div>
        </section>

        {/* Registered Sports Card */}
        <section className={`${cardCls} rounded-2xl p-3.5 sm:p-4 space-y-2.5`}>
          <Link
            to="/players/register?step=2"
            className="flex items-center justify-between gap-2 group"
          >
            <h3 className={`font-display text-[16px] sm:text-lg font-extrabold flex items-center gap-2 ${headingCls}`}>
              <Layers className="w-5 h-5 text-[#F97316] shrink-0" />
              <span>
                {isHi ? `पंजीकृत खेल (${sports.length})` : `Registered Sports (${sports.length})`}
              </span>
            </h3>
            <ChevronRight
              className={`w-5 h-5 transition-colors shrink-0 ${
                isDarkArena
                  ? 'text-slate-400 group-hover:text-white'
                  : 'text-slate-500 group-hover:text-slate-900'
              }`}
            />
          </Link>

          {sports.length === 0 ? (
            <div
              className={`rounded-xl border border-dashed px-3.5 py-4 text-center space-y-2 ${
                isDarkArena ? 'border-white/15 bg-white/[0.03]' : 'border-slate-300 bg-slate-50/60'
              }`}
            >
              <p className={`text-xs font-semibold ${mutedCls}`}>
                {isHi ? 'अभी कोई खेल जोड़ा नहीं गया है।' : 'No sports registered yet.'}
              </p>
              <Link
                to="/players/register?step=2"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#F97316] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                {isHi ? 'खेल जोड़ें' : 'Add Sport'}
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {sports.map((sp, i) => (
                <div
                  key={`${sp.sportName}-${i}`}
                  className={`${subCardCls} rounded-xl px-3 py-2.5 flex items-center justify-between gap-3`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <SportRowIcon sportName={sp.sportName} isDarkArena={isDarkArena} />
                    <div className="min-w-0">
                      <div className={`font-extrabold text-[14.5px] truncate ${headingCls}`}>
                        {sp.sportName}
                      </div>
                      <p className={`text-xs truncate mt-0.5 ${mutedCls}`}>
                        {[
                          sp.playingRole,
                          sp.playingPosition,
                          sp.battingStyle,
                          sp.bowlingStyle,
                          sp.preferredFoot,
                          sp.experienceLevel,
                        ]
                          .filter(Boolean)
                          .join(' · ') || (isHi ? 'पंजीकृत खिलाड़ी' : 'Registered Athlete')}
                      </p>
                    </div>
                  </div>
                  {sp.jerseyNumber && (
                    <span
                      className={`font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg tabular-nums shrink-0 ${
                        isDarkArena
                          ? 'bg-white/10 text-white'
                          : 'bg-slate-200/75 text-slate-800'
                      }`}
                    >
                      #{sp.jerseyNumber}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* My Achievements & Verification Card */}
        <section className={`${cardCls} rounded-2xl p-3.5 sm:p-4 space-y-2.5`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className={`font-display text-[16px] sm:text-lg font-extrabold flex items-center gap-2 ${headingCls}`}>
              <Award className="w-5 h-5 text-[#F97316] shrink-0" />
              <span>
                {isHi ? 'मेरी उपलब्धियां व सत्यापन' : 'My Achievements & Verification'}
              </span>
            </h3>
            <Link
              to="/players/register?step=3"
              aria-label={isHi ? 'उपलब्धि जोड़ें' : 'Add Achievement'}
              title={isHi ? 'उपलब्धि जोड़ें' : 'Add Achievement'}
              className="w-8 h-8 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white flex items-center justify-center shrink-0 transition-colors shadow-xs"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </Link>
          </div>

          {achievements.length === 0 ? (
            <Link
              to="/players/register?step=3"
              className={`rounded-xl border border-dashed px-3.5 py-4 flex items-center justify-center gap-3 transition-colors ${
                isDarkArena
                  ? 'border-white/15 bg-white/[0.03] hover:bg-white/[0.06]'
                  : 'border-slate-300 bg-slate-50/60 hover:bg-slate-100/70'
              }`}
            >
              <Trophy className={`w-8 h-8 shrink-0 stroke-[1.6] ${mutedCls}`} />
              <div className="min-w-0">
                <div className={`font-bold text-sm ${headingCls}`}>
                  {isHi ? 'अभी कोई उपलब्धि नहीं जोड़ी गई' : 'No achievements added yet'}
                </div>
                <p className={`text-xs leading-snug mt-0.5 ${mutedCls}`}>
                  {isHi
                    ? 'अपनी सार्वजनिक प्रोफ़ाइल पर दिखाने के लिए उपलब्धियां व प्रमाणपत्र जोड़ें।'
                    : 'Add your achievements and verified records to showcase on your public profile.'}
                </p>
              </div>
            </Link>
          ) : (
            <div className="space-y-2">
              {achievements.map((ach, idx) => (
                <div
                  key={ach.id || idx}
                  className={`${subCardCls} rounded-xl p-3 space-y-1`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                        isDarkArena
                          ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      <Award className="w-3 h-3" />
                      {ach.level}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        ach.verificationStatus === 'VERIFIED'
                          ? isDarkArena
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-emerald-100 text-emerald-800'
                          : ach.verificationStatus === 'REJECTED'
                            ? isDarkArena
                              ? 'bg-red-500/20 text-red-300'
                              : 'bg-red-100 text-red-800'
                            : isDarkArena
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {(ach.verificationStatus || 'PENDING').replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className={`font-bold text-sm ${headingCls}`}>{ach.title}</div>
                  <div className={`text-xs ${mutedCls}`}>
                    {ach.sportName} · {ach.year} · {isHi ? 'प्रमाण:' : 'Proof:'}{' '}
                    {ach.proofFileName}
                  </div>
                  {ach.verificationRemarks && (
                    <div
                      className={`text-xs mt-1 ${
                        isDarkArena ? 'text-amber-300' : 'text-amber-800'
                      }`}
                    >
                      {isHi ? 'नोट:' : 'Note:'} {ach.verificationRemarks}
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
            className={`${cardCls} rounded-2xl p-3.5 sm:p-4 space-y-3 ${
              focusAcademies ? 'border-emerald-400 ring-2 ring-emerald-500/20' : ''
            }`}
          >
            <div>
              <h3 className={`font-display text-[16px] sm:text-lg font-extrabold flex items-center gap-2 ${headingCls}`}>
                <Building2 className="w-5 h-5 text-[#F97316] shrink-0" />
                <span>{isHi ? 'लिंक्ड अकादमी व नेटवर्क' : 'Linked Academies & Network'}</span>
              </h3>
              <p className={`text-xs mt-0.5 ${mutedCls}`}>
                {connState?.affiliationMode === 'SINGLE'
                  ? isHi
                    ? 'एकल-अकादमी नीति सक्रिय (एक समय में 1 जुड़ी अकादमी)।'
                    : 'Single-academy policy active (1 connected academy at a time).'
                  : isHi
                    ? 'अपनी जुड़ी हुई अकादमियों और निमंत्रणों को प्रबंधित करें।'
                    : 'Manage linked academy affiliations and invitations.'}
              </p>
            </div>

            {/* Incoming Academy Invitations */}
            {connState && connState.incomingInvitations.length > 0 && (
              <div className="space-y-2">
                <div
                  className={`text-xs font-bold uppercase tracking-wide ${
                    isDarkArena ? 'text-amber-300' : 'text-amber-800'
                  }`}
                >
                  {isHi
                    ? `आए हुए अकादमी निमंत्रण (${connState.incomingInvitations.length})`
                    : `Incoming Academy Invitations (${connState.incomingInvitations.length})`}
                </div>
                <div className="space-y-2">
                  {connState.incomingInvitations.map((inv) => (
                    <div
                      key={inv.id}
                      className={`rounded-xl p-3 border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                        isDarkArena
                          ? 'bg-amber-500/10 border-amber-400/25'
                          : 'bg-amber-50/70 border-amber-200'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className={`font-bold text-sm ${headingCls}`}>
                          {inv.academy?.name || (isHi ? 'खेल अकादमी' : 'Sports Academy')}{' '}
                          <span
                            className={`text-xs font-semibold ${
                              isDarkArena ? 'text-amber-300' : 'text-amber-800'
                            }`}
                          >
                            · {isHi ? `${inv.requestedRole} के रूप में आमंत्रित` : `Invited as ${inv.requestedRole}`}
                          </span>
                        </div>
                        {inv.academy && (
                          <div className={`text-xs ${bodyCls}`}>
                            {[inv.academy.city, inv.academy.state].filter(Boolean).join(', ')}
                          </div>
                        )}
                        {inv.message && (
                          <p className={`text-xs mt-1 ${bodyCls}`}>&ldquo;{inv.message}&rdquo;</p>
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
                              setSuccess(
                                isHi
                                  ? `${inv.academy?.name || 'अकादमी'} से जुड़ गए!`
                                  : `Connected to ${inv.academy?.name || 'academy'}!`
                              );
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
                              setError(
                                extractApiError(
                                  err,
                                  isHi ? 'निमंत्रण स्वीकार करने में असमर्थ।' : 'Unable to accept invitation.'
                                )
                              );
                            } finally {
                              setConnBusy(false);
                            }
                          }}
                          className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {isHi ? 'स्वीकारें' : 'Accept'}
                        </button>
                        <button
                          type="button"
                          disabled={connBusy}
                          onClick={async () => {
                            setConnBusy(true);
                            setError(null);
                            try {
                              await academyService.respondToConnectionRequest(inv.id, 'REJECT');
                              setSuccess(isHi ? 'निमंत्रण अस्वीकार किया गया।' : 'Invitation declined.');
                              await loadMyAcademyConnections();
                            } catch (err) {
                              setError(
                                extractApiError(
                                  err,
                                  isHi ? 'निमंत्रण अस्वीकार करने में असमर्थ।' : 'Unable to decline invitation.'
                                )
                              );
                            } finally {
                              setConnBusy(false);
                            }
                          }}
                          className={`min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                            isDarkArena
                              ? 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          {isHi ? 'अस्वीकारें' : 'Decline'}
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
                    className={`${subCardCls} rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Link
                          to={`/academies/${m.academyId}`}
                          className={`font-bold text-sm hover:text-[#F97316] hover:underline truncate ${headingCls}`}
                        >
                          {m.academy?.name || (isHi ? 'अकादमी' : 'Academy')}
                        </Link>
                        {m.academy?.isVerified && (
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        )}
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            isDarkArena ? 'bg-white/10 text-slate-200' : 'bg-slate-200/80 text-slate-800'
                          }`}
                        >
                          {m.roleInAcademy}
                        </span>
                      </div>
                      <div className={`text-xs mt-0.5 ${mutedCls}`}>
                        {[m.academy?.city, m.academy?.state].filter(Boolean).join(', ')}
                        {m.joinedAt
                          ? ` · ${isHi ? 'जुड़े:' : 'Connected since'} ${new Date(m.joinedAt).toLocaleDateString(
                              isHi ? 'hi-IN' : 'en-IN',
                              {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              }
                            )}`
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
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold shrink-0 cursor-pointer ${
                          isDarkArena
                            ? 'bg-red-500/10 border-red-500/30 hover:bg-red-500/20 text-red-300'
                            : 'bg-white border-red-200 hover:bg-red-50 text-red-700'
                        }`}
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        {isHi ? 'अकादमी छोड़ें' : 'Leave Academy'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Pending Outgoing Requests */}
            {connState && connState.outgoingRequests.length > 0 && (
              <div
                className={`pt-2 border-t space-y-2 ${
                  isDarkArena ? 'border-white/10' : 'border-slate-100'
                }`}
              >
                <div className={`text-xs font-bold ${bodyCls}`}>
                  {isHi
                    ? `लंबित अनुरोध (${connState.outgoingRequests.length})`
                    : `Pending Connection Requests (${connState.outgoingRequests.length})`}
                </div>
                <div className="space-y-1.5">
                  {connState.outgoingRequests.map((reqItem) => (
                    <div
                      key={reqItem.id}
                      className={`flex items-center justify-between gap-2 text-xs border rounded-lg px-3 py-2 ${
                        isDarkArena
                          ? 'bg-sky-500/10 border-sky-400/25 text-slate-200'
                          : 'bg-sky-50/70 border-sky-200 text-slate-800'
                      }`}
                    >
                      <span className="font-medium truncate">
                        {reqItem.academy?.name || (isHi ? 'अकादमी' : 'Academy')} ·{' '}
                        {isHi ? 'स्वीकृति लंबित' : 'Pending approval'}
                      </span>
                      <button
                        type="button"
                        disabled={connBusy}
                        onClick={async () => {
                          setConnBusy(true);
                          try {
                            await academyService.cancelConnectionRequest(reqItem.id);
                            setSuccess(isHi ? 'अनुरोध रद्द किया गया।' : 'Connection request cancelled.');
                            await loadMyAcademyConnections();
                          } catch (err) {
                            setError(
                              extractApiError(
                                err,
                                isHi ? 'अनुरोध रद्द करने में असमर्थ।' : 'Unable to cancel request.'
                              )
                            );
                          } finally {
                            setConnBusy(false);
                          }
                        }}
                        className={`font-bold hover:underline shrink-0 cursor-pointer ${
                          isDarkArena ? 'text-red-300' : 'text-red-700'
                        }`}
                      >
                        {isHi ? 'रद्द करें' : 'Cancel'}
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
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      isDarkArena
                        ? 'bg-white/[0.06] hover:bg-orange-500/20 text-slate-200'
                        : 'bg-slate-100 hover:bg-orange-50 text-slate-800'
                    }`}
                  >
                    {ac.name}
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Public Privacy Controls Card */}
        <section className={`${cardCls} rounded-2xl p-3.5 sm:p-4 space-y-3`}>
          <h3 className={`font-display text-[16px] sm:text-lg font-extrabold flex items-center gap-2 ${headingCls}`}>
            <Shield className="w-5 h-5 text-[#F97316] shrink-0" />
            <span>{isHi ? 'सार्वजनिक प्राइवेसी नियंत्रण' : 'Public Privacy Controls'}</span>
          </h3>

          {profile.isMinor && (
            <p
              className={`text-xs border rounded-xl px-3 py-2 ${
                isDarkArena
                  ? 'text-sky-200 bg-sky-500/15 border-sky-400/30'
                  : 'text-sky-800 bg-sky-50 border-sky-200'
              }`}
            >
              {isHi
                ? 'युवा सुरक्षा: 18 वर्ष से कम आयु में फ़ोन व ईमेल दृश्यता स्वतः बंद रहती है।'
                : 'Youth Protection: Phone and email visibility are locked OFF while under 18.'}
            </p>
          )}

          <div className="space-y-2.5">
            {(
              [
                {
                  key: 'showCity' as const,
                  label: isHi ? 'शहर व राज्य सार्वजनिक दिखाएं' : 'Show City & State publicly',
                  locked: false,
                  Icon: MapPin,
                },
                {
                  key: 'showEmail' as const,
                  label: isHi ? 'ईमेल पता सार्वजनिक दिखाएं' : 'Show Email Address publicly',
                  locked: profile.isMinor,
                  Icon: Mail,
                },
                {
                  key: 'showPhone' as const,
                  label: isHi ? 'मोबाइल नंबर सार्वजनिक दिखाएं' : 'Show Mobile Number publicly',
                  locked: profile.isMinor,
                  Icon: Phone,
                },
                {
                  key: 'showAcademyAffiliations' as const,
                  label: isHi ? 'जुड़ी हुई खेल अकादमियां दिखाएं' : 'Show Linked Sports Academies',
                  locked: false,
                  Icon: Building2,
                },
                {
                  key: 'allowPublicSearch' as const,
                  label: isHi
                    ? 'सार्वजनिक प्लेयर डायरेक्टरी में दिखें'
                    : 'Appear in Public Player Directory search',
                  locked: false,
                  Icon: Users,
                },
              ]
            ).map(({ key, label, locked, Icon }) => {
              const checked = locked ? false : Boolean(profile.privacySettings?.[key]);
              return (
                <div key={key} className="flex items-center justify-between gap-3 py-0.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        locked
                          ? isDarkArena
                            ? 'text-slate-600'
                            : 'text-slate-300'
                          : isDarkArena
                            ? 'text-slate-300'
                            : 'text-slate-600'
                      }`}
                    />
                    <span
                      className={`text-[13px] sm:text-sm font-semibold truncate ${
                        locked
                          ? isDarkArena
                            ? 'text-slate-500'
                            : 'text-slate-400'
                          : isDarkArena
                            ? 'text-slate-100'
                            : 'text-slate-800'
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
                      checked
                        ? 'bg-[#F97316]'
                        : isDarkArena
                          ? 'bg-white/15'
                          : 'bg-slate-200'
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
        <section className={`${cardCls} rounded-2xl p-3.5 sm:p-4 space-y-3`}>
          <h3 className={`font-display text-[16px] sm:text-lg font-extrabold flex items-center gap-2 ${headingCls}`}>
            <Lock className="w-5 h-5 text-[#F97316] shrink-0" />
            <span>{isHi ? 'पहचान सुरक्षा व डेटा संरक्षण' : 'Identity Security & Retention'}</span>
          </h3>

          <div className={`space-y-2 text-[13px] ${bodyCls}`}>
            <div className="flex flex-wrap items-center gap-2">
              <MapPin className={`w-4 h-4 shrink-0 ${mutedCls}`} />
              <span>{isHi ? 'विधि:' : 'Method:'}</span>
              <span
                className={`px-2.5 py-0.5 rounded-md font-bold text-xs uppercase tracking-wide ${
                  isDarkArena ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-900'
                }`}
              >
                {profile.identityVerification.verificationMethod}
              </span>
            </div>

            {profile.identityVerification.aadhaarMasked && (
              <div className="flex flex-wrap items-center gap-2">
                <CreditCard className={`w-4 h-4 shrink-0 ${mutedCls}`} />
                <span>{isHi ? 'मास्क्ड आधार:' : 'Masked Aadhaar:'}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-md font-mono font-bold text-xs tabular-nums ${
                    isDarkArena ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-900'
                  }`}
                >
                  {profile.identityVerification.aadhaarMasked}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className={`w-4 h-4 shrink-0 ${mutedCls}`} />
              <span>{isHi ? 'सत्यापन स्थिति:' : 'Verification Status:'}</span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold uppercase ${
                  identityStatus === 'VERIFIED'
                    ? isDarkArena
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-emerald-50 text-emerald-700'
                    : identityStatus === 'REJECTED'
                      ? isDarkArena
                        ? 'bg-red-500/20 text-red-300'
                        : 'bg-red-50 text-red-700'
                      : isDarkArena
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-amber-50 text-amber-800'
                }`}
              >
                {identityStatus === 'VERIFIED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>{identityStatus.replace(/_/g, ' ')}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Calendar className={`w-4 h-4 shrink-0 ${mutedCls}`} />
              <span>{isHi ? 'डेटा स्थिति:' : 'Retention Status:'}</span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold uppercase ${
                  retentionStatus === 'PURGED' || retentionStatus === 'DELETION_REQUESTED'
                    ? isDarkArena
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-amber-50 text-amber-800'
                    : isDarkArena
                      ? 'bg-sky-500/20 text-sky-300'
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
            className={`w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-[13px] font-bold transition-colors disabled:opacity-50 cursor-pointer ${
              isDarkArena
                ? 'bg-white/[0.04] hover:bg-red-500/15 text-red-300 border-red-500/30'
                : 'bg-white hover:bg-red-50 text-red-600 border-red-200'
            }`}
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>
              {retentionStatus === 'DELETION_REQUESTED'
                ? isHi
                  ? 'पहचान डेटा हटाने का अनुरोध लंबित है'
                  : 'Identity Deletion Requested'
                : isHi
                  ? 'पहचान दस्तावेज़ हटाने / पर्ज का अनुरोध करें'
                  : 'Request Identity Document Deletion / Purge'}
            </span>
          </button>
        </section>

        {/* Delete Player ID Danger Card */}
        <section
          className={`rounded-2xl p-3.5 sm:p-4 space-y-3 border ${
            isDarkArena
              ? 'bg-red-950/35 border-red-500/30'
              : 'bg-[#FFF5F5] border-red-200/85'
          }`}
        >
          <div className="space-y-1">
            <div
              className={`flex items-center gap-2 ${
                isDarkArena ? 'text-red-300' : 'text-[#991B1B]'
              }`}
            >
              <AlertTriangle
                className={`w-5 h-5 shrink-0 ${
                  isDarkArena ? 'text-red-400' : 'text-[#DC2626]'
                }`}
              />
              <h3 className="font-display text-[16px] sm:text-lg font-extrabold">
                {isHi ? 'प्लेयर आईडी हटाएं' : 'Delete Player ID'}
              </h3>
            </div>
            <p className={`text-xs sm:text-[13px] leading-relaxed ${bodyCls}`}>
              {isHi
                ? `अपनी प्लेयर आईडी (${profile.uniquePlayerId || 'ड्राफ़्ट'}) स्थायी रूप से हटाएं और पहचान दस्तावेज़ मिटाएं। पुराने मैच स्कोरकार्ड सुरक्षित रहेंगे। सक्रिय टूर्नामेंट कप्तानों को पहले कप्तानी ट्रांसफर करनी होगी।`
                : `Permanently retire your Player ID (${profile.uniquePlayerId || 'draft'}) and remove your identity documents. Historical match scorecards stay preserved. Active tournament captains must transfer captaincy before deleting.`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setDeleteConfirmOpen(true)}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>{isHi ? 'प्लेयर आईडी हटाएं' : 'Delete Player ID'}</span>
          </button>
        </section>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteConfirmOpen}
        onClose={() => !deletingProfile && setDeleteConfirmOpen(false)}
        title={isHi ? 'प्लेयर आईडी स्थायी रूप से हटाएं?' : 'Delete Player ID Permanently?'}
        subtitle={profile.uniquePlayerId || profile.fullName}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className={`text-sm leading-relaxed ${bodyCls}`}>
            {isHi ? (
              <>
                यह आपकी खिलाड़ी प्रोफ़ाइल और{' '}
                <strong className={`font-mono ${headingCls}`}>
                  {profile.uniquePlayerId || 'आपकी प्लेयर आईडी'}
                </strong>{' '}
                को स्थायी रूप से हटा देगा। बाद में फिर पंजीकरण करने पर नई प्लेयर आईडी मिलेगी और
                पुराने मैच आँकड़े सुरक्षित रहेंगे।
              </>
            ) : (
              <>
                This will permanently delete your Player Profile and retire{' '}
                <strong className={`font-mono ${headingCls}`}>
                  {profile.uniquePlayerId || 'your Player ID'}
                </strong>
                . If you register again later, a brand new Player ID will be assigned and past match
                statistics will remain safely archived.
              </>
            )}
          </p>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={deletingProfile}
              onClick={() => setDeleteConfirmOpen(false)}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                isDarkArena
                  ? 'bg-white/10 hover:bg-white/15 text-slate-200'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
              }`}
            >
              {isHi ? 'रद्द करें' : 'Cancel'}
            </button>
            <button
              type="button"
              disabled={deletingProfile}
              onClick={() => void handleDeletePlayerId()}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {deletingProfile
                ? isHi
                  ? 'हटाया जा रहा है...'
                  : 'Deleting...'
                : isHi
                  ? 'प्लेयर आईडी हटाने की पुष्टि करें'
                  : 'Confirm Delete Player ID'}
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
        title={
          isHi
            ? `${leaveTarget?.academy?.name || 'अकादमी'} छोड़ें`
            : `Leave ${leaveTarget?.academy?.name || 'Academy'}`
        }
        subtitle={
          isHi
            ? 'आपके पुराने मैच आँकड़े और सत्यापित उपलब्धियां सुरक्षित रहेंगी।'
            : 'Your historical match stats and verified achievements stay safely preserved.'
        }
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
              setSuccess(
                isHi
                  ? `आपने ${leaveTarget.academy?.name || 'अकादमी'} छोड़ दी है।`
                  : `You have left ${leaveTarget.academy?.name || 'the academy'}.`
              );
              setLeaveTarget(null);
              await Promise.all([loadMyAcademyConnections(), loadData()]);
            } catch (err) {
              setError(
                extractApiError(
                  err,
                  isHi ? 'अकादमी छोड़ने में असमर्थ।' : 'Unable to leave academy.'
                )
              );
            } finally {
              setConnBusy(false);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label
              className={`block text-xs font-semibold mb-1 ${
                isDarkArena ? 'text-slate-200' : 'text-slate-700'
              }`}
            >
              {isHi ? 'छोड़ने का कारण (अनिवार्य) *' : 'Reason for Leaving (Required) *'}
            </label>
            <textarea
              rows={3}
              required
              minLength={3}
              maxLength={350}
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder={
                isHi
                  ? 'जैसे, दूसरे शहर जा रहा हूँ / नई क्लब में शामिल...'
                  : 'e.g. Moving to another city / joining new club...'
              }
              className={`w-full px-3 py-2 text-sm border rounded-lg ${
                isDarkArena
                  ? 'bg-white/[0.04] border-white/15 text-white placeholder:text-slate-500'
                  : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={connBusy}
              onClick={() => setLeaveTarget(null)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                isDarkArena
                  ? 'bg-white/10 hover:bg-white/15 text-slate-200'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {isHi ? 'रद्द करें' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={connBusy || leaveReason.trim().length < 3}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {connBusy
                ? isHi
                  ? 'छोड़ा जा रहा है...'
                  : 'Leaving...'
                : isHi
                  ? 'अकादमी छोड़ने की पुष्टि करें'
                  : 'Confirm Leave Academy'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

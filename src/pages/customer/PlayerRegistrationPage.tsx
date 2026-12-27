import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Capacitor } from '@capacitor/core';
import {
  AlertTriangle,
  Award,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Crop,
  Eye,
  FileText,
  IdCard,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import {
  AchievementLevel,
  PlayerAchievementEntry,
  PlayerProfileData,
  PlayerSportEntry,
} from '../../types/index.ts';
import {
  playerProfileService,
  type PlayerRegistrationPolicy,
} from '../../services/players/playerProfileService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { AppImage } from '../../components/common/AppImage.tsx';
import { Modal } from '../../components/common/Modal.tsx';
import { ImageCropEditModal } from '../../components/community/ImageCropEditModal.tsx';
import { InAppGalleryPickerModal } from '../../components/mediaPicker/InAppGalleryPickerModal.tsx';
import { useFormDraft } from '../../hooks/useFormDraft.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { pickNativeImageAsFile } from '../../services/native/cameraMediaService.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import {
  getPlayerIdGateReasonCopy,
  sanitizeSafeInternalPath,
} from '../../utils/playerIdGate.ts';

const CORE_SPORTS = ['Cricket', 'Kabaddi', 'Football', 'Volleyball'] as const;

const SPORT_HI: Record<string, string> = {
  Cricket: 'क्रिकेट',
  Kabaddi: 'कबड्डी',
  Football: 'फ़ुटबॉल',
  Volleyball: 'वॉलीबॉल',
};

const ACHIEVEMENT_LEVELS: AchievementLevel[] = [
  'National Player',
  'State Player',
  'District Player',
  'University Level',
  'School Level',
  'Club Level',
  'Professional',
  'Other',
];

const ACHIEVEMENT_LEVEL_HI: Record<AchievementLevel, string> = {
  'National Player': 'राष्ट्रीय खिलाड़ी',
  'State Player': 'राज्य स्तर खिलाड़ी',
  'District Player': 'जिला स्तर खिलाड़ी',
  'University Level': 'विश्वविद्यालय स्तर',
  'School Level': 'स्कूल स्तर',
  'Club Level': 'क्लब स्तर',
  Professional: 'पेशेवर',
  Other: 'अन्य',
};

function computeAge(dobStr: string): number | null {
  if (!dobStr) return null;
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age;
}

export function PlayerRegistrationPage() {
  const { customerUser } = useAuth();
  const { customerScope } = useViewerScope();
  const queryClient = useQueryClient();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const { isDarkArena } = useCustomerTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const safeNextPath = useMemo(
    () => sanitizeSafeInternalPath(searchParams.get('next')),
    [searchParams]
  );
  const gateReason = searchParams.get('reason');
  const gateCopy = useMemo(
    () => (gateReason || safeNextPath ? getPlayerIdGateReasonCopy(gateReason, isHi) : null),
    [gateReason, safeNextPath, isHi]
  );

  const initialStep = (() => {
    const raw = Number(searchParams.get('step'));
    if (raw === 2) return 2 as const;
    if (raw === 3 || raw === 4) return 3 as const;
    return 1 as const;
  })();
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savingStep, setSavingStep] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const [idPhotoGalleryOpen, setIdPhotoGalleryOpen] = useState(false);
  const [uploadingIdDoc, setUploadingIdDoc] = useState(false);
  const [deletingIdDoc, setDeletingIdDoc] = useState(false);
  const [uploadingAchIdx, setUploadingAchIdx] = useState<number | null>(null);
  const [expandedAchIdx, setExpandedAchIdx] = useState<number | null>(null);
  const [docPreview, setDocPreview] = useState<{
    open: boolean;
    title: string;
    url: string;
    mimeType: string;
    loading: boolean;
    error: string | null;
  }>({ open: false, title: '', url: '', mimeType: '', loading: false, error: null });
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [existingProfile, setExistingProfile] = useState<PlayerProfileData | null>(null);

  useEffect(() => {
    const raw = searchParams.get('step');
    if (raw === '1') setStep(1);
    else if (raw === '2') setStep(2);
    else if (raw === '3' || raw === '4') setStep(3);
  }, [searchParams]);

  // Step 1: Basic Info
  const [fullName, setFullName] = useState('');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState('');
  const [profilePhotoFileId, setProfilePhotoFileId] = useState<string | null>(null);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other' | 'Prefer not to say'>('Male');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [country, setCountry] = useState('India');
  const [fullAddress, setFullAddress] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');

  // Minor Protection
  const [guardianName, setGuardianName] = useState('');
  const [guardianMobile, setGuardianMobile] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('Parent');
  const [guardianConsentAccepted, setGuardianConsentAccepted] = useState(false);

  // Step 2: Sports
  const [sports, setSports] = useState<PlayerSportEntry[]>([
    { sportName: 'Cricket', playingRole: 'All-Rounder', battingStyle: 'Right-hand', bowlingStyle: 'Right-arm Medium', jerseyNumber: '' },
  ]);
  const [customSportInput, setCustomSportInput] = useState('');

  // Step 3: Achievements
  const [achievements, setAchievements] = useState<PlayerAchievementEntry[]>([]);

  // Step 4: Identity Verification (Optional) + Academies
  const [registrationPolicy, setRegistrationPolicy] = useState<PlayerRegistrationPolicy>({
    requirePlayerAdminApproval: false,
    academyAffiliationMode: 'MULTIPLE',
    identityVerificationOptional: true,
  });
  const [includeIdentityDocs, setIncludeIdentityDocs] = useState(false);
  const [verificationMethod, setVerificationMethod] = useState<'AADHAAR' | 'ALTERNATIVE_GOV_ID'>('AADHAAR');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [alternativeIdType, setAlternativeIdType] = useState('Passport');
  const [alternativeIdMasked, setAlternativeIdMasked] = useState('');
  const [identityDocFileId, setIdentityDocFileId] = useState('');
  const [identityDocName, setIdentityDocName] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  const ageYears = useMemo(() => computeAge(dateOfBirth), [dateOfBirth]);
  const isMinor = ageYears !== null && ageYears < 18;

  useEffect(() => {
    playerProfileService
      .getRegistrationPolicy()
      .then((pol) => {
        if (pol) setRegistrationPolicy(pol);
      })
      .catch(() => {});
  }, []);

  const loadRegistrationProfile = () => {
    if (!customerUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    playerProfileService
      .getMyProfile()
      .then((data) => {
        if (data.profile) {
          const p = data.profile;
          setExistingProfile(p);
          setFullName(p.fullName || customerUser.name || '');
          setProfilePhotoUrl(p.profilePhotoUrl || '');
          setProfilePhotoFileId(p.profilePhotoFileId || null);
          setDateOfBirth(p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : '');
          setGender(p.gender || 'Male');
          setMobileNumber(p.mobileNumber || '');
          setEmail(p.email || customerUser.email || '');
          setCity(p.city || '');
          setStateName(p.state || '');
          setCountry(p.country || 'India');
          setFullAddress(p.fullAddress || '');
          setEmergencyContact(p.emergencyContact || '');
          if (p.minorProtection) {
            setGuardianName(p.minorProtection.guardianName || '');
            setGuardianMobile(p.minorProtection.guardianMobile || '');
            setGuardianRelation(p.minorProtection.guardianRelation || 'Parent');
            setGuardianConsentAccepted(Boolean(p.minorProtection.guardianConsentAccepted));
          }
          if (data.sports?.length) {
            setSports(data.sports);
          }
          if (data.achievements?.length) {
            setAchievements(data.achievements);
          }
          if (p.identityVerification) {
            const hasSubmittedDocs =
              p.identityVerification.verificationMethod !== 'NONE' &&
              Boolean(
                p.identityVerification.hasIdentityDoc ||
                  p.identityVerification.aadhaarMasked ||
                  p.identityVerification.alternativeIdMasked
              );
            setIncludeIdentityDocs(hasSubmittedDocs);
            setVerificationMethod(
              p.identityVerification.verificationMethod === 'ALTERNATIVE_GOV_ID'
                ? 'ALTERNATIVE_GOV_ID'
                : 'AADHAAR'
            );
            setAlternativeIdType(p.identityVerification.alternativeIdType || 'Passport');
            setAlternativeIdMasked(p.identityVerification.alternativeIdMasked || '');
            setIdentityDocName(p.identityVerification.identityDocName || '');
            setConsentAccepted(Boolean(p.identityVerification.consentAccepted));
          }
        } else {
          setFullName(customerUser.name || '');
          setEmail(customerUser.email || '');
        }
      })
      .catch((err) => {
        const msg = extractApiError(
          err,
          isHi
            ? 'आपका पंजीकरण प्रोफ़ाइल लोड करने में असमर्थ।'
            : 'Unable to load your registration profile.'
        );
        setLoadError(msg);
        setError(msg);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRegistrationProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerUser]);

  const playerDraftSnapshot = {
    step,
    fullName,
    profilePhotoUrl,
    profilePhotoFileId,
    dateOfBirth,
    gender,
    mobileNumber,
    email,
    city,
    stateName,
    country,
    fullAddress,
    emergencyContact,
    guardianName,
    guardianMobile,
    guardianRelation,
    guardianConsentAccepted,
    sports,
    achievements,
    includeIdentityDocs,
    verificationMethod,
    alternativeIdType,
    alternativeIdMasked,
    identityDocFileId,
    identityDocName,
    consentAccepted,
  };

  const {
    hasRestoredDraft: hasRestoredPlayerDraft,
    clearDraft: clearPlayerDraft,
    dismissRestoredNotice: dismissPlayerDraftNotice,
  } = useFormDraft({
    storageKey:
      !loading && !existingProfile && customerUser?.id
        ? `maidanlive:draft:player:${customerUser.id}`
        : null,
    value: playerDraftSnapshot,
    enabled: !loading && !existingProfile && Boolean(customerUser?.id),
    onRestore: (d) => {
      if (!d) return;
      if (d.step) {
        const clamped = Number(d.step) >= 3 ? 3 : Number(d.step) === 2 ? 2 : 1;
        setStep(clamped);
      }
      if (d.fullName) setFullName(d.fullName);
      if (d.profilePhotoUrl) setProfilePhotoUrl(d.profilePhotoUrl);
      if (d.profilePhotoFileId) setProfilePhotoFileId(d.profilePhotoFileId);
      if (d.dateOfBirth) setDateOfBirth(d.dateOfBirth);
      if (d.gender) setGender(d.gender);
      if (d.mobileNumber) setMobileNumber(d.mobileNumber);
      if (d.email) setEmail(d.email);
      if (d.city) setCity(d.city);
      if (d.stateName) setStateName(d.stateName);
      if (d.country) setCountry(d.country);
      if (d.fullAddress) setFullAddress(d.fullAddress);
      if (d.emergencyContact) setEmergencyContact(d.emergencyContact);
      if (d.guardianName) setGuardianName(d.guardianName);
      if (d.guardianMobile) setGuardianMobile(d.guardianMobile);
      if (d.guardianRelation) setGuardianRelation(d.guardianRelation);
      if (typeof d.guardianConsentAccepted === 'boolean') {
        setGuardianConsentAccepted(d.guardianConsentAccepted);
      }
      if (Array.isArray(d.sports) && d.sports.length > 0) setSports(d.sports);
      if (Array.isArray(d.achievements)) setAchievements(d.achievements);
      if (typeof d.includeIdentityDocs === 'boolean') setIncludeIdentityDocs(d.includeIdentityDocs);
      if (d.verificationMethod === 'AADHAAR' || d.verificationMethod === 'ALTERNATIVE_GOV_ID') {
        setVerificationMethod(d.verificationMethod);
      }
      if (d.alternativeIdType) setAlternativeIdType(d.alternativeIdType);
      if (d.alternativeIdMasked) setAlternativeIdMasked(d.alternativeIdMasked);
      if (d.identityDocFileId) setIdentityDocFileId(d.identityDocFileId);
      if (d.identityDocName) setIdentityDocName(d.identityDocName);
      if (typeof d.consentAccepted === 'boolean') setConsentAccepted(d.consentAccepted);
    },
  });

  const cardCls = isDarkArena
    ? 'bg-[#121927] border border-white/10 text-white shadow-[0_2px_10px_rgba(0,0,0,0.3)]'
    : 'bg-white border border-slate-200/85 text-slate-900 shadow-[0_1px_4px_rgba(15,23,42,0.04)]';
  const subCardCls = isDarkArena
    ? 'bg-white/[0.04] border border-white/10'
    : 'bg-slate-50/80 border border-slate-200/85';
  const headingCls = isDarkArena ? 'text-white' : 'text-slate-900';
  const mutedCls = isDarkArena ? 'text-slate-400' : 'text-slate-500';
  const bodyCls = isDarkArena ? 'text-slate-300' : 'text-slate-600';
  const labelCls = `block text-xs font-semibold mb-1 ${isDarkArena ? 'text-slate-200' : 'text-slate-700'}`;
  const compactLabelCls = `block text-[11px] font-bold mb-1 ${isDarkArena ? 'text-slate-200' : 'text-slate-700'}`;
  const inputCls = `w-full min-h-[42px] px-3 py-2 text-sm border rounded-lg focus:border-[#F97316] focus:outline-none ${
    isDarkArena
      ? 'bg-white/[0.05] border-white/15 text-white placeholder:text-slate-500 [color-scheme:dark]'
      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
  }`;
  const compactInputCls = `w-full min-h-[38px] px-2.5 py-1 text-xs border rounded-lg focus:border-[#F97316] focus:outline-none ${
    isDarkArena
      ? 'bg-white/[0.05] border-white/15 text-white placeholder:text-slate-500'
      : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400'
  }`;
  const secondaryBtnCls = isDarkArena
    ? 'bg-white/10 hover:bg-white/15 text-slate-100'
    : 'bg-slate-100 hover:bg-slate-200 text-slate-800';
  const iconBtnCls = isDarkArena
    ? 'bg-white/[0.06] border-white/15 hover:bg-white/[0.12] text-slate-200'
    : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700';
  const dangerIconBtnCls = isDarkArena
    ? 'bg-red-500/10 border-red-500/30 hover:bg-red-500/20 text-red-300'
    : 'bg-white border-red-200 hover:bg-red-50 text-red-600';

  if (!customerUser) {
    return (
      <div className="max-w-2xl mx-auto px-3 sm:px-6 py-10">
        <div className={`${cardCls} rounded-2xl p-7 text-center space-y-4`}>
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto ${
              isDarkArena ? 'bg-orange-500/15 text-[#FB923C]' : 'bg-orange-50 text-[#EA580C]'
            }`}
          >
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className={`font-display text-2xl font-bold ${headingCls}`}>
            {isHi ? 'खिलाड़ी के रूप में पंजीकरण करने के लिए साइन इन करें' : 'Sign in to Register as a Player'}
          </h1>
          <p className={`text-sm ${bodyCls}`}>
            {isHi
              ? 'अपनी स्थायी सत्यापित प्लेयर आईडी (MLP-XXXXXXX) प्राप्त करने के लिए MaidanLive खाता बनाएं या साइन इन करें।'
              : 'Create or sign in to your MaidanLive account to apply for your permanent Verified Player ID (`MLP-XXXXXXX`).'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="px-5 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold"
            >
              {isHi ? 'साइन इन' : 'Sign In'}
            </Link>
            <Link
              to="/register"
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold ${secondaryBtnCls}`}
            >
              {isHi ? 'खाता बनाएं' : 'Create Account'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const syncPlayerCaches = async (nextProfile?: PlayerProfileData | null) => {
    if (nextProfile) {
      setExistingProfile(nextProfile);
    }
    window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.myPlayerSummary(customerScope) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.myPlayerProfile(customerScope) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.playersRoot }),
    ]);
  };

  const handlePhotoUpload = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(isHi ? 'कृपया केवल JPG, PNG या WebP फ़ोटो चुनें।' : 'Please select a valid JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError(isHi ? 'फ़ोटो का आकार 5 MB से कम होना चाहिए।' : 'Profile photo must be smaller than 5 MB.');
      return;
    }
    setUploadingPhoto(true);
    setUploadProgress(0);
    setError(null);
    setSuccess(null);
    try {
      const res = await playerProfileService.uploadPublicImage(
        file,
        'PLAYER_AVATAR',
        'customer',
        (pct) => setUploadProgress(pct),
      );
      setProfilePhotoUrl(res.url);
      setProfilePhotoFileId(res.fileId);

      if (existingProfile) {
        try {
          const saved = await playerProfileService.updateMyPhoto({
            profilePhotoUrl: res.url,
            profilePhotoFileId: res.fileId,
          });
          await syncPlayerCaches(saved.profile);
          setSuccess(
            isHi
              ? 'प्रोफ़ाइल फ़ोटो अपने-आप सेव हो गई।'
              : 'Profile photo uploaded and saved automatically.'
          );
        } catch (saveErr) {
          setError(
            extractApiError(
              saveErr,
              isHi
                ? 'फ़ोटो अपलोड हुई, पर सेव नहीं हो सकी। कृपया Save & Next दबाएं।'
                : 'Photo uploaded, but auto-save failed. Tap Save & Next to save.'
            )
          );
        }
      } else {
        setSuccess(
          isHi
            ? 'प्रोफ़ाइल फ़ोटो अपलोड हो गई और ड्राफ़्ट में सेव है।'
            : 'Profile photo uploaded and saved to draft.'
        );
      }
    } catch (err) {
      setError(extractApiError(err, isHi ? 'प्रोफ़ाइल फ़ोटो अपलोड करने में असमर्थ।' : 'Unable to upload profile photo.'));
    } finally {
      setUploadingPhoto(false);
      setUploadProgress(null);
    }
  };

  const handleDeletePhoto = async () => {
    setProfilePhotoUrl('');
    setProfilePhotoFileId(null);
    if (existingProfile) {
      setUploadingPhoto(true);
      setError(null);
      try {
        const saved = await playerProfileService.updateMyPhoto({
          profilePhotoUrl: '',
          profilePhotoFileId: null,
        });
        await syncPlayerCaches(saved.profile);
        setSuccess(
          isHi ? 'प्रोफ़ाइल फ़ोटो हटाकर सेव कर दी गई।' : 'Profile photo removed and saved.'
        );
      } catch (err) {
        setError(
          extractApiError(
            err,
            isHi ? 'फ़ोटो हटाने में समस्या आई। कृपया पुनः प्रयास करें।' : 'Unable to save photo removal.'
          )
        );
      } finally {
        setUploadingPhoto(false);
      }
      return;
    }
    setSuccess(
      isHi ? 'प्रोफ़ाइल फ़ोटो हटा दी गई।' : 'Profile photo removed from draft.'
    );
  };

  const handleOpenDocPreview = async (
    title: string,
    source: { kind: 'identity' } | { kind: 'file'; fileId: string }
  ) => {
    setDocPreview({ open: true, title, url: '', mimeType: '', loading: true, error: null });
    try {
      const res =
        source.kind === 'identity'
          ? await playerProfileService.fetchMyIdentityDocBlob()
          : await playerProfileService.fetchMyRestrictedDocBlob(source.fileId);
      const url = URL.createObjectURL(res.blob);
      setDocPreview({ open: true, title, url, mimeType: res.mimeType, loading: false, error: null });
    } catch (err) {
      setDocPreview({
        open: true,
        title,
        url: '',
        mimeType: '',
        loading: false,
        error: extractApiError(err, isHi ? 'दस्तावेज़ खोलने में असमर्थ।' : 'Unable to preview document.'),
      });
    }
  };

  const closeDocPreview = () => {
    if (docPreview.url) {
      URL.revokeObjectURL(docPreview.url);
    }
    setDocPreview({ open: false, title: '', url: '', mimeType: '', loading: false, error: null });
  };

  const handleDeleteIdentityDoc = async () => {
    if (identityDocFileId && !existingProfile?.identityVerification?.hasIdentityDoc) {
      setIdentityDocFileId('');
      setIdentityDocName('');
      return;
    }
    if (existingProfile?.identityVerification?.hasIdentityDoc) {
      setDeletingIdDoc(true);
      setError(null);
      try {
        await playerProfileService.requestIdentityDeletion();
        setIdentityDocFileId('');
        setIdentityDocName('');
        setIncludeIdentityDocs(false);
        setConsentAccepted(false);
        const refreshed = await playerProfileService.getMyProfile();
        if (refreshed.profile) setExistingProfile(refreshed.profile);
        window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.myPlayerSummary(customerScope) }),
          queryClient.invalidateQueries({ queryKey: queryKeys.myPlayerProfile(customerScope) }),
          queryClient.invalidateQueries({ queryKey: queryKeys.playersRoot }),
        ]);
        setSuccess(
          isHi
            ? 'पहचान दस्तावेज़ हटा दिया गया। वेरिफिकेशन बैज के लिए नया दस्तावेज़ अपलोड करें।'
            : 'Identity document deleted. Upload a new ID document to qualify for the verification badge.'
        );
      } catch (err) {
        setError(extractApiError(err, isHi ? 'पहचान दस्तावेज़ हटाने में असमर्थ।' : 'Unable to delete identity document.'));
      } finally {
        setDeletingIdDoc(false);
      }
      return;
    }
    setIdentityDocFileId('');
    setIdentityDocName('');
  };

  const buildUpdatePayload = (options?: {
    intermediateStep?: boolean;
    achievementsOverride?: PlayerAchievementEntry[];
    identityOverride?: {
      docFileId?: string;
      includeDocs?: boolean;
    };
  }) => {
    const intermediate = Boolean(options?.intermediateStep);
    const sourceAchievements = options?.achievementsOverride ?? achievements;
    const isValidAch = (ach: PlayerAchievementEntry) => {
      const parsedYear = Number(ach.year);
      return (
        Boolean(ach.title?.trim()) &&
        Boolean(ach.sportName?.trim()) &&
        Boolean(String(ach.year ?? '').trim()) &&
        Number.isInteger(parsedYear) &&
        parsedYear >= 1950 &&
        parsedYear <= new Date().getFullYear() + 1 &&
        Boolean(ach.proofFileId)
      );
    };
    const finalAchievements = intermediate
      ? sourceAchievements.filter((a) => Boolean(a.id && a.proofFileId) || isValidAch(a))
      : sourceAchievements;

    const existingIdMethod = existingProfile?.identityVerification?.verificationMethod;
    const hasExistingIdDoc = Boolean(existingProfile?.identityVerification?.hasIdentityDoc);
    const useDocFileId = options?.identityOverride?.docFileId ?? identityDocFileId;
    const useIncludeDocs = options?.identityOverride?.includeDocs ?? includeIdentityDocs;

    const submittingIdentity = intermediate
      ? Boolean(hasExistingIdDoc)
      : Boolean(useIncludeDocs || aadhaarNumber.trim() || useDocFileId || alternativeIdMasked.trim());

    const identityPayload = intermediate
      ? hasExistingIdDoc
        ? {
            verificationMethod:
              existingIdMethod === 'ALTERNATIVE_GOV_ID'
                ? ('ALTERNATIVE_GOV_ID' as const)
                : ('AADHAAR' as const),
            ...(existingIdMethod === 'ALTERNATIVE_GOV_ID'
              ? {
                  alternativeIdType:
                    existingProfile?.identityVerification?.alternativeIdType || alternativeIdType,
                  alternativeIdMasked:
                    existingProfile?.identityVerification?.alternativeIdMasked || alternativeIdMasked,
                }
              : {}),
            identityDocFileId: 'KEEP_EXISTING',
            consentAccepted: Boolean(
              existingProfile?.identityVerification?.consentAccepted ?? consentAccepted
            ),
          }
        : {
            verificationMethod: 'NONE' as const,
            consentAccepted: false,
          }
      : submittingIdentity
        ? {
            verificationMethod,
            ...(verificationMethod === 'AADHAAR' && aadhaarNumber.trim()
              ? { aadhaarNumber: aadhaarNumber.replace(/[\s-]/g, '') }
              : {}),
            ...(verificationMethod === 'ALTERNATIVE_GOV_ID'
              ? {
                  alternativeIdType: alternativeIdType.trim(),
                  alternativeIdMasked: alternativeIdMasked.trim(),
                }
              : {}),
            identityDocFileId: useDocFileId || (existingProfile ? 'KEEP_EXISTING' : ''),
            consentAccepted,
          }
        : {
            verificationMethod: 'NONE' as const,
            consentAccepted: false,
          };

    return {
      fullName: fullName.trim(),
      profilePhotoUrl,
      profilePhotoFileId,
      dateOfBirth,
      gender,
      mobileNumber: mobileNumber.trim(),
      email: email.trim(),
      city: city.trim(),
      state: stateName.trim(),
      country: country.trim(),
      fullAddress: fullAddress.trim(),
      emergencyContact: emergencyContact.trim(),
      ...(isMinor
        ? {
            minorProtection: {
              guardianName: guardianName.trim(),
              guardianMobile: guardianMobile.trim(),
              guardianRelation: guardianRelation.trim() || 'Parent',
              guardianConsentAccepted,
            },
          }
        : {}),
      sports,
      achievements: finalAchievements.map((a) => ({
        ...a,
        year: Number(a.year),
      })),
      linkedAcademyIds: [],
      identityVerification: identityPayload,
    };
  };

  const canAutoSaveIdentity = (hasUploadedFile: boolean): boolean => {
    if (!existingProfile || !consentAccepted || !hasUploadedFile) return false;
    if (verificationMethod === 'AADHAAR') {
      const digits = aadhaarNumber.replace(/[\s-]/g, '');
      return /^\d{12}$/.test(digits) || Boolean(existingProfile.identityVerification?.aadhaarMasked);
    }
    return Boolean(
      alternativeIdType.trim() &&
        (alternativeIdMasked.trim() || existingProfile.identityVerification?.alternativeIdMasked)
    );
  };

  const handleIdentityDocUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingIdDoc(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await playerProfileService.uploadRestrictedDoc(file, 'PLAYER_IDENTITY_DOC');
      setIdentityDocFileId(res.fileId);
      setIdentityDocName(res.fileName);
      setIncludeIdentityDocs(true);

      if (canAutoSaveIdentity(true)) {
        try {
          const payload = buildUpdatePayload({
            identityOverride: { docFileId: res.fileId, includeDocs: true },
          });
          const updatedRes = await playerProfileService.updateMyProfile(payload);
          await syncPlayerCaches(updatedRes?.profile);
          setAadhaarNumber('');
          setSuccess(
            isHi
              ? 'पहचान दस्तावेज़ अपलोड और अपने-आप सेव हो गया।'
              : 'Identity document uploaded and saved automatically.'
          );
        } catch {
          setSuccess(
            isHi
              ? 'दस्तावेज़ अपलोड हो गया। कृपया सहमति जांचें और नीचे सेव दबाएं।'
              : 'Document uploaded! Confirm details & consent, then tap Save.'
          );
        }
      } else {
        setSuccess(
          isHi
            ? 'दस्तावेज़ अपलोड हो गया। कृपया आईडी विवरण और सहमति भरकर सेव दबाएं।'
            : 'Document uploaded! Fill ID details & consent, then tap Save.'
        );
      }
    } catch (err) {
      setError(extractApiError(err, isHi ? 'पहचान सत्यापन दस्तावेज़ अपलोड करने में असमर्थ।' : 'Unable to upload identity verification document.'));
    } finally {
      setUploadingIdDoc(false);
    }
  };

  const handleAchievementProofUpload = async (index: number, file: File | null) => {
    if (!file) return;
    setUploadingAchIdx(index);
    setError(null);
    setSuccess(null);
    try {
      const res = await playerProfileService.uploadRestrictedDoc(file, 'ACHIEVEMENT_PROOF');
      const nextAchievements = achievements.map((item, idx) =>
        idx === index
          ? {
              ...item,
              proofFileId: res.fileId,
              proofFileName: res.fileName,
              proofMimeType: res.mimeType,
            }
          : item
      );
      setAchievements(nextAchievements);

      const target = nextAchievements[index];
      const parsedYear = Number(target?.year);
      const targetReady =
        Boolean(target?.title?.trim()) &&
        Boolean(target?.sportName?.trim()) &&
        Number.isInteger(parsedYear) &&
        parsedYear >= 1950 &&
        parsedYear <= new Date().getFullYear() + 1;

      if (existingProfile && targetReady) {
        try {
          const payload = buildUpdatePayload({
            intermediateStep: true,
            achievementsOverride: nextAchievements,
          });
          const updatedRes = await playerProfileService.updateMyProfile(payload);
          if (updatedRes?.achievements?.length) {
            setAchievements((prev) =>
              prev.map((row) => {
                if (row.id) {
                  return updatedRes.achievements.find((s: PlayerAchievementEntry) => s.id === row.id) || row;
                }
                if (row.proofFileId) {
                  const matched = updatedRes.achievements.find(
                    (s: PlayerAchievementEntry) => s.proofFileId === row.proofFileId
                  );
                  return matched || row;
                }
                return row;
              })
            );
          }
          await syncPlayerCaches(updatedRes?.profile);
          setSuccess(
            isHi
              ? 'प्रमाणपत्र अपलोड और अपने-आप सेव हो गया।'
              : 'Certificate uploaded and saved automatically.'
          );
        } catch {
          setSuccess(
            isHi
              ? 'प्रमाणपत्र अपलोड हो गया। बदलाव सहेजने के लिए सेव दबाएं।'
              : 'Certificate uploaded! Tap Save to update your profile.'
          );
        }
      } else {
        setSuccess(
          isHi
            ? 'प्रमाणपत्र अपलोड हो गया। शीर्षक व वर्ष भरकर सेव दबाएं।'
            : 'Certificate uploaded! Complete title & year, then tap Save.'
        );
      }
    } catch (err) {
      setError(extractApiError(err, isHi ? 'उपलब्धि प्रमाण दस्तावेज़ अपलोड करने में असमर्थ।' : 'Unable to upload achievement proof document.'));
    } finally {
      setUploadingAchIdx(null);
    }
  };

  const toggleCoreSport = (sportName: string) => {
    setSports((prev) => {
      const exists = prev.some((s) => s.sportName.toLowerCase() === sportName.toLowerCase());
      if (exists) {
        if (prev.length === 1) return prev; // require at least 1 sport
        return prev.filter((s) => s.sportName.toLowerCase() !== sportName.toLowerCase());
      }
      return [...prev, { sportName, playingRole: '', playingPosition: '', jerseyNumber: '' }];
    });
  };

  const addCustomSport = () => {
    const clean = customSportInput.trim();
    if (!clean) return;
    if (sports.some((s) => s.sportName.toLowerCase() === clean.toLowerCase())) {
      setCustomSportInput('');
      return;
    }
    setSports((prev) => [...prev, { sportName: clean, playingRole: '', playingPosition: '', jerseyNumber: '' }]);
    setCustomSportInput('');
  };

  const updateSportField = (index: number, field: keyof PlayerSportEntry, value: string) => {
    setSports((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const addAchievement = () => {
    const nextIdx = achievements.length;
    setAchievements((prev) => [
      ...prev,
      {
        level: 'District Player',
        title: '',
        sportName: sports[0]?.sportName || 'Cricket',
        organizationOrTournament: '',
        year: new Date().getFullYear(),
        description: '',
        proofFileId: '',
        proofFileName: '',
        proofMimeType: '',
      },
    ]);
    setExpandedAchIdx(nextIdx);
  };

  const validateAll = (): string | null => {
    if (!fullName.trim()) return isHi ? 'पूरा नाम आवश्यक है।' : 'Full Name is required.';
    if (!dateOfBirth) return isHi ? 'जन्म तिथि आवश्यक है।' : 'Date of Birth is required.';
    if (!mobileNumber.trim() || mobileNumber.trim().length < 8) {
      return isHi ? 'वैध मोबाइल नंबर आवश्यक है।' : 'Valid Mobile Number is required.';
    }
    if (!city.trim() || !stateName.trim() || !country.trim()) {
      return isHi ? 'शहर, राज्य और देश आवश्यक हैं।' : 'City, State, and Country are required.';
    }
    if (isMinor) {
      if (!guardianName.trim() || !guardianMobile.trim() || !guardianConsentAccepted) {
        return isHi
          ? '18 वर्ष से कम आयु के खिलाड़ियों के लिए अभिभावक का नाम, मोबाइल और सहमति अनिवार्य है।'
          : 'Players under 18 require Guardian Name, Guardian Mobile, and Guardian Consent.';
      }
    }
    if (sports.length === 0) return isHi ? 'कम से कम एक खेल चुनें।' : 'Select at least one sport.';
    for (let i = 0; i < achievements.length; i += 1) {
      const ach = achievements[i];
      if (!ach.title.trim()) {
        return isHi ? `उपलब्धि #${i + 1} के लिए शीर्षक आवश्यक है।` : `Achievement #${i + 1} requires a title.`;
      }
      if (!ach.sportName.trim()) {
        return isHi ? `उपलब्धि #${i + 1} के लिए खेल का नाम आवश्यक है।` : `Achievement #${i + 1} requires a sport name.`;
      }
      const parsedYear = Number(ach.year);
      if (
        !String(ach.year ?? '').trim() ||
        !Number.isFinite(parsedYear) ||
        parsedYear < 1950 ||
        parsedYear > new Date().getFullYear() + 1
      ) {
        return isHi
          ? `उपलब्धि #${i + 1} के लिए वैध वर्ष (1950–${new Date().getFullYear() + 1}) आवश्यक है।`
          : `Achievement #${i + 1} requires a valid year (1950–${new Date().getFullYear() + 1}).`;
      }
      if (!ach.proofFileId) {
        return isHi
          ? `उपलब्धि "${ach.title || `#${i + 1}`}" को सबमिट करने से पहले सहायक प्रमाण दस्तावेज़ अपलोड करना आवश्यक है।`
          : `Achievement "${ach.title || `#${i + 1}`}" requires a supporting proof document before submission.`;
      }
    }
    const hasExistingIdentity = Boolean(
      existingProfile?.identityVerification?.verificationMethod !== 'NONE' &&
        (existingProfile?.identityVerification?.hasIdentityDoc ||
          existingProfile?.identityVerification?.aadhaarMasked ||
          existingProfile?.identityVerification?.alternativeIdMasked)
    );
    const submittingIdentity = Boolean(
      includeIdentityDocs || aadhaarNumber.trim() || identityDocFileId || alternativeIdMasked.trim()
    );

    if (submittingIdentity) {
      if (!hasExistingIdentity) {
        if (verificationMethod === 'AADHAAR') {
          const digits = aadhaarNumber.replace(/[\s-]/g, '');
          if (!/^\d{12}$/.test(digits)) {
            return isHi ? 'कृपया वैध 12-अंकीय आधार संख्या दर्ज करें।' : 'Please enter a valid 12-digit Aadhaar number.';
          }
        } else if (!alternativeIdType.trim() || !alternativeIdMasked.trim()) {
          return isHi
            ? 'वैकल्पिक सरकारी आईडी प्रकार और संदर्भ संख्या आवश्यक हैं।'
            : 'Alternative Government ID type and number reference are required.';
        }
        if (!identityDocFileId) {
          return isHi
            ? 'कृपया अपना पहचान सत्यापन दस्तावेज़ अपलोड करें।'
            : 'Please upload your Identity Verification document.';
        }
      } else if (verificationMethod === 'AADHAAR' && aadhaarNumber.trim()) {
        const digits = aadhaarNumber.replace(/[\s-]/g, '');
        if (!/^\d{12}$/.test(digits)) {
          return isHi ? 'अपडेट की गई आधार संख्या 12 अंकों की होनी चाहिए।' : 'Updated Aadhaar number must be 12 digits.';
        }
      }
      if (!consentAccepted) {
        return isHi
          ? 'सबमिट करने के लिए कृपया पहचान सत्यापन व डेटा सुरक्षा सहमति स्वीकार करें।'
          : 'Please accept the Identity Verification & Data Protection consent to submit.';
      }
    }
    return null;
  };

  const validateStep1 = (): string | null => {
    if (!fullName.trim()) return isHi ? 'पूरा नाम आवश्यक है।' : 'Full Name is required.';
    if (!dateOfBirth) return isHi ? 'जन्म तिथि आवश्यक है।' : 'Date of Birth is required.';
    if (!mobileNumber.trim() || mobileNumber.trim().length < 8) {
      return isHi ? 'वैध मोबाइल नंबर आवश्यक है।' : 'Valid Mobile Number is required.';
    }
    if (!city.trim() || !stateName.trim() || !country.trim()) {
      return isHi ? 'शहर, राज्य और देश आवश्यक हैं।' : 'City, State, and Country are required.';
    }
    if (isMinor) {
      if (!guardianName.trim() || !guardianMobile.trim() || !guardianConsentAccepted) {
        return isHi
          ? '18 वर्ष से कम आयु के खिलाड़ियों के लिए अभिभावक का नाम, मोबाइल और सहमति अनिवार्य है।'
          : 'Players under 18 require Guardian Name, Guardian Mobile, and Guardian Consent.';
      }
    }
    return null;
  };

  const handleSaveAndNext = async () => {
    setError(null);
    setSuccess(null);

    if (step === 1) {
      const err1 = validateStep1();
      if (err1) {
        setError(err1);
        return;
      }
    } else if (step === 2) {
      if (sports.length === 0) {
        setError(isHi ? 'कम से कम एक खेल चुनें।' : 'Select at least one sport.');
        return;
      }
      if (existingProfile) {
        const err1 = validateStep1();
        if (err1) {
          setError(err1);
          setStep(1);
          return;
        }
      }
    }

    const nextStep: 1 | 2 | 3 = step === 1 ? 2 : 3;

    if (existingProfile) {
      setSavingStep(true);
      try {
        const payload = buildUpdatePayload({ intermediateStep: true });
        const updatedRes = await playerProfileService.updateMyProfile(payload);
        await syncPlayerCaches(updatedRes?.profile);
        setSuccess(
          isHi
            ? 'विवरण सफलतापूर्वक सेव हो गया।'
            : 'Details saved successfully.'
        );
        setStep(nextStep);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        setError(
          extractApiError(
            err,
            isHi ? 'विवरण सेव करने में विफल। कृपया पुनः प्रयास करें।' : 'Failed to save details. Please try again.'
          )
        );
      } finally {
        setSavingStep(false);
      }
      return;
    }

    // New user: useFormDraft automatically persists state & uploaded photo URL/fileId to localStorage
    setSuccess(isHi ? 'विवरण ड्राफ़्ट में सेव हो गया।' : 'Details saved to draft.');
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const validationError = validateAll();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const payload = buildUpdatePayload();

      let issuedPlayerIdNow = false;
      if (existingProfile) {
        const updatedRes = await playerProfileService.updateMyProfile(payload);
        issuedPlayerIdNow = Boolean(
          updatedRes?.profile?.approvalStatus === 'APPROVED' && updatedRes?.profile?.uniquePlayerId
        );
        if (updatedRes?.achievements) {
          setAchievements(updatedRes.achievements);
        }
        setSuccess(
          existingProfile.approvalStatus === 'APPROVED'
            ? isHi
              ? 'खिलाड़ी प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई।'
              : 'Player profile updated cleanly.'
            : isHi
              ? 'खिलाड़ी पंजीकरण अपडेट कर सत्यापन के लिए सबमिट किया गया।'
              : 'Player registration updated and submitted for verification.'
        );
      } else {
        const created = await playerProfileService.submitRegistration(payload as any);
        clearPlayerDraft();
        issuedPlayerIdNow = Boolean(created?.profile?.uniquePlayerId);
        if (created?.profile?.uniquePlayerId) {
          setSuccess(
            isHi
              ? `बधाई! आपकी प्लेयर आईडी (${created.profile.uniquePlayerId}) तुरंत सक्रिय हो गई है।`
              : `Player ID issued immediately! Your MaidanLive Player ID (${created.profile.uniquePlayerId}) is now active.`
          );
        } else {
          setSuccess(
            isHi
              ? 'खिलाड़ी पंजीकरण सबमिट हो गया! हमारी सत्यापन टीम शीघ्र ही आपकी पहचान और उपलब्धियों की समीक्षा करेगी।'
              : 'Player registration submitted! Our verification team will review your registration shortly.'
          );
        }
      }
      await syncPlayerCaches();
      const refreshed = await playerProfileService.getMyProfile();
      if (refreshed.profile) setExistingProfile(refreshed.profile);
      setAadhaarNumber('');

      if (
        safeNextPath &&
        (issuedPlayerIdNow ||
          (refreshed.profile?.approvalStatus === 'APPROVED' && refreshed.profile?.uniquePlayerId))
      ) {
        window.setTimeout(() => navigate(safeNextPath), 700);
      }
    } catch (err) {
      setError(extractApiError(err, isHi ? 'खिलाड़ी पंजीकरण सबमिट करने में विफल।' : 'Failed to submit player registration.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl lg:max-w-3xl mx-auto px-3 sm:px-5 py-5 space-y-3">
        <div
          className={`h-16 rounded-2xl animate-pulse ${
            isDarkArena ? 'bg-white/[0.06]' : 'bg-slate-100'
          }`}
        />
        <div
          className={`h-64 rounded-2xl animate-pulse ${
            isDarkArena ? 'bg-white/[0.06]' : 'bg-slate-100'
          }`}
        />
      </div>
    );
  }

  if (loadError && !existingProfile && !fullName) {
    return (
      <div className="max-w-2xl mx-auto px-3 sm:px-6 py-10">
        <div className={`${cardCls} rounded-2xl p-7 text-center space-y-4`}>
          <AlertTriangle className="w-10 h-10 text-[#F97316] mx-auto" />
          <h1 className={`font-display text-xl font-bold ${headingCls}`}>
            {isHi ? 'पंजीकरण प्रोफ़ाइल लोड नहीं हो सका' : 'Unable to load registration profile'}
          </h1>
          <p className={`text-sm ${bodyCls}`}>{loadError}</p>
          <button
            type="button"
            onClick={() => loadRegistrationProfile()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-bold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            {isHi ? 'पुनः प्रयास करें' : 'Retry'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl lg:max-w-3xl mx-auto px-3 sm:px-5 py-3.5 sm:py-5 space-y-3">
      {/* Compact Header matching Manage Player Registration layout */}
      <div className="space-y-2">
        <div>
          <h1 className={`font-display text-xl sm:text-2xl font-extrabold leading-tight ${headingCls}`}>
            {existingProfile
              ? isHi
                ? 'खिलाड़ी पंजीकरण प्रबंधित करें'
                : 'Manage Player Registration'
              : isHi
                ? 'खिलाड़ी के रूप में पंजीकरण करें'
                : 'Register as a Player'}
          </h1>
          <p className={`text-xs sm:text-sm mt-0.5 ${mutedCls}`}>
            {isHi
              ? 'अपनी सत्यापित प्लेयर आईडी के लिए आवेदन करें और उपलब्धियां दिखाएं।'
              : 'Apply for your Verified Player ID and showcase your achievements.'}
          </p>
        </div>

        {/* Compact Action Row: My Player ID + Status Pill */}
        {(existingProfile || safeNextPath) && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {existingProfile?.approvalStatus === 'APPROVED' && (
                <Link
                  to="/my-player-id"
                  className={`min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shadow-xs ${
                    isDarkArena
                      ? 'bg-white/10 hover:bg-white/15 border border-white/15 text-white'
                      : 'bg-[#0F172A] hover:bg-slate-800 text-white'
                  }`}
                >
                  <IdCard className="w-4 h-4 shrink-0" />
                  <span>{isHi ? 'मेरी प्लेयर आईडी' : 'My Player ID'}</span>
                </Link>
              )}
              {safeNextPath && existingProfile?.approvalStatus === 'APPROVED' && existingProfile?.uniquePlayerId && (
                <Link
                  to={safeNextPath}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold whitespace-nowrap"
                >
                  <span>{isHi ? 'आगे बढ़ें' : 'Continue'}</span>
                </Link>
              )}
            </div>

            {existingProfile && (
              <div
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold ${
                  existingProfile.approvalStatus === 'APPROVED'
                    ? isDarkArena
                      ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : existingProfile.approvalStatus === 'REJECTED'
                      ? isDarkArena
                        ? 'bg-red-500/15 border-red-400/35 text-red-300'
                        : 'bg-red-50 border-red-200 text-red-800'
                      : isDarkArena
                        ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{existingProfile.approvalStatus.replace(/_/g, ' ')}</span>
                </span>
                {existingProfile.uniquePlayerId && (
                  <>
                    <span
                      className={`h-3.5 w-px ${
                        isDarkArena ? 'bg-emerald-400/30' : 'bg-emerald-200'
                      }`}
                    />
                    <span
                      className={`font-mono text-[11px] font-extrabold px-2 py-0.5 rounded-full border tabular-nums ${
                        isDarkArena
                          ? 'text-white bg-[#0B1120] border-emerald-400/30'
                          : 'text-slate-900 bg-white border-emerald-200/80'
                      }`}
                    >
                      {existingProfile.uniquePlayerId}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {gateCopy && !(existingProfile?.approvalStatus === 'APPROVED' && existingProfile?.uniquePlayerId) && (
        <div
          className={`rounded-xl border p-3 flex items-start gap-2.5 text-xs ${
            isDarkArena
              ? 'border-orange-400/30 bg-orange-500/10 text-orange-100'
              : 'border-orange-200 bg-orange-50 text-orange-950'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold">{gateCopy.title}</p>
            <p className={isDarkArena ? 'text-orange-200/90' : 'text-orange-900'}>
              {gateCopy.description}
            </p>
          </div>
        </div>
      )}

      {existingProfile &&
        (existingProfile.adminRemarks ||
          existingProfile.rejectionReason ||
          existingProfile.infoRequestReason) && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs ${
              isDarkArena
                ? 'border-amber-400/30 bg-amber-500/10 text-amber-200'
                : 'border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            <span className="font-bold">{isHi ? 'समीक्षक नोट:' : 'Reviewer Note:'}</span>{' '}
            {existingProfile.rejectionReason ||
              existingProfile.infoRequestReason ||
              existingProfile.adminRemarks}
          </div>
        )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {hasRestoredPlayerDraft && !existingProfile && (
        <div
          className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
            isDarkArena
              ? 'bg-amber-500/10 border-amber-400/30 text-amber-100'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <span className="font-semibold">
            {isHi
              ? 'सहेजा गया खिलाड़ी पंजीकरण ड्राफ़्ट स्वतः पुनर्स्थापित हो गया।'
              : 'Saved player registration draft restored automatically.'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={dismissPlayerDraftNotice}
              className={`px-2.5 py-1 rounded border font-semibold cursor-pointer ${
                isDarkArena
                  ? 'bg-white/10 border-amber-400/30 text-amber-100 hover:bg-white/15'
                  : 'bg-white border-amber-300 text-amber-900 hover:bg-amber-100'
              }`}
            >
              {isHi ? 'रखें' : 'Keep'}
            </button>
            <button
              type="button"
              onClick={() => {
                clearPlayerDraft();
                setFullName(customerUser?.name || '');
                setDateOfBirth('');
                setMobileNumber('');
                setCity('');
                setStateName('');
                setFullAddress('');
                setAchievements([]);
              }}
              className={`px-2.5 py-1 rounded border font-semibold cursor-pointer ${
                isDarkArena
                  ? 'bg-red-500/15 border-red-400/30 text-red-300 hover:bg-red-500/25'
                  : 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
              }`}
            >
              {isHi ? 'ड्राफ़्ट हटाएं' : 'Discard Draft'}
            </button>
          </div>
        </div>
      )}

      {/* Compact Stepper Pills */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {[
          { id: 1 as const, label: isHi ? '1. बुनियादी जानकारी' : '1. Basic Info' },
          { id: 2 as const, label: isHi ? '2. खेल' : '2. Sports' },
          { id: 3 as const, label: isHi ? '3. सत्यापन व सबमिट' : '3. Verification & Submit' },
        ].map((item) => {
          const isActive = step === item.id;
          const isCompleted = Boolean(existingProfile && !isActive) || item.id < step;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setStep(item.id)}
              className={`min-h-[36px] px-3 sm:px-3.5 py-1.5 rounded-full text-[11.5px] sm:text-xs font-bold border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer ${
                isActive
                  ? 'bg-[#F97316] text-white border-[#F97316] shadow-xs'
                  : isDarkArena
                    ? 'bg-[#121927] text-slate-200 border-white/10 hover:bg-white/[0.06]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {isCompleted && !isActive && (
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 stroke-[2.6]" />
              )}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        className={
          step === 3
            ? 'space-y-3'
            : `${cardCls} rounded-2xl p-3.5 sm:p-5 space-y-4`
        }
      >
        {/* STEP 1: BASIC INFO & MINOR PROTECTION */}
        {step === 1 && (
          <div className="space-y-4">
            <div
              className={`flex flex-col sm:flex-row items-start sm:items-center gap-3.5 pb-3.5 border-b ${
                isDarkArena ? 'border-white/10' : 'border-slate-100'
              }`}
            >
              <div className="relative shrink-0">
                <AppImage
                  src={resolveApiMediaUrl(profilePhotoUrl)}
                  name={fullName || customerUser?.name || 'P'}
                  alt={fullName || 'Player'}
                  variant="avatar"
                  maxWidth={160}
                  showSkeleton={false}
                  className="w-16 h-16 rounded-full border-2 border-white shadow-sm text-xl font-bold"
                  fallbackClassName="bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
                />
                {uploadingPhoto && uploadProgress !== null && (
                  <div
                    aria-live="polite"
                    className="absolute inset-0 rounded-full bg-slate-950/65 flex items-center justify-center text-white"
                  >
                    <span className="text-xs font-extrabold tabular-nums">
                      {uploadProgress}%
                    </span>
                  </div>
                )}
              </div>
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {Capacitor.isNativePlatform() ? (
                    <>
                      <button
                        type="button"
                        disabled={uploadingPhoto}
                        onClick={() => {
                          void pickNativeImageAsFile({
                            source: 'CAMERA',
                            quality: 90,
                            fileNamePrefix: 'player-profile',
                          })
                            .then((f) => f && setPendingCropFile(f))
                            .catch((err) =>
                              setError(err instanceof Error ? err.message : 'Camera access failed.')
                            );
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer ${secondaryBtnCls}`}
                      >
                        <Camera className="w-4 h-4" />
                        <span>{isHi ? 'कैमरा' : 'Camera'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={uploadingPhoto}
                        onClick={() => setIdPhotoGalleryOpen(true)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer ${secondaryBtnCls}`}
                      >
                        <Crop className="w-4 h-4" />
                        <span>
                          {uploadingPhoto
                            ? isHi
                              ? 'अपलोड हो रहा है...'
                              : 'Uploading...'
                            : isHi
                              ? 'गैलरी से चुनें व क्रॉप करें'
                              : 'Gallery & Crop'}
                        </span>
                      </button>
                    </>
                  ) : (
                    <label
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${secondaryBtnCls}`}
                    >
                      <Upload className="w-4 h-4" />
                      <span>
                        {uploadingPhoto
                          ? isHi
                            ? 'फ़ोटो अपलोड हो रही है...'
                            : 'Uploading Photo...'
                          : profilePhotoUrl
                            ? isHi
                              ? 'फ़ोटो बदलें व क्रॉप करें'
                              : 'Change & Crop Photo'
                            : isHi
                              ? 'प्रोफ़ाइल फ़ोटो अपलोड करें'
                              : 'Upload Profile Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={uploadingPhoto}
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          e.target.value = '';
                          if (file) setPendingCropFile(file);
                        }}
                      />
                    </label>
                  )}

                  {profilePhotoUrl && (
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={handleDeletePhoto}
                      aria-label={isHi ? 'प्रोफ़ाइल फ़ोटो हटाएं' : 'Delete Player ID Photo'}
                      title={isHi ? 'फ़ोटो हटाएं' : 'Delete Photo'}
                      className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${dangerIconBtnCls}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {uploadingPhoto && uploadProgress !== null && (
                  <div
                    className="space-y-1 max-w-xs"
                    role="progressbar"
                    aria-valuenow={uploadProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className={`flex items-center justify-between text-[11px] font-semibold ${mutedCls}`}>
                      <span>{isHi ? 'फ़ोटो अपलोड हो रही है…' : 'Uploading profile photo…'}</span>
                      <span className="tabular-nums text-[#EA580C] font-bold">{uploadProgress}%</span>
                    </div>
                    <div className={`h-1.5 w-full rounded-full overflow-hidden ${isDarkArena ? 'bg-white/10' : 'bg-slate-200'}`}>
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#FF8A1F] to-[#EA580C] transition-[width] duration-150"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
                <p className={`text-xs ${mutedCls}`}>
                  {isHi
                    ? 'JPG, PNG या WebP अधिकतम 5 MB तक। अपलोड के बाद आप अपने हिसाब से फ़ोटो क्रॉप कर सकते हैं।'
                    : 'JPG, PNG, or WebP up to 5 MB. Crop and adjust your photo before saving.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelCls}>
                  {isHi ? 'पूरा नाम *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder={isHi ? 'जैसे, रोहित वर्मा' : 'e.g., Rohit Verma'}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>
                  {isHi ? 'जन्म तिथि *' : 'Date of Birth *'}
                </label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  required
                  max={new Date().toISOString().slice(0, 10)}
                  className={inputCls}
                />
                {ageYears !== null && (
                  <p className={`text-[11px] mt-1 tabular-nums ${mutedCls}`}>
                    {isHi ? `आयु: ${ageYears} वर्ष` : `Age: ${ageYears} years`}{' '}
                    {isMinor ? (isHi ? '· अवयस्क सुरक्षा सक्रिय' : '· Minor Protection Active') : ''}
                  </p>
                )}
              </div>

              <div>
                <label className={labelCls}>
                  {isHi ? 'लिंग *' : 'Gender *'}
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  className={inputCls}
                >
                  <option value="Male">{isHi ? 'पुरुष' : 'Male'}</option>
                  <option value="Female">{isHi ? 'महिला' : 'Female'}</option>
                  <option value="Other">{isHi ? 'अन्य' : 'Other'}</option>
                  <option value="Prefer not to say">{isHi ? 'बताना नहीं चाहते' : 'Prefer not to say'}</option>
                </select>
              </div>

              <div>
                <label className={labelCls}>
                  {isHi ? 'मोबाइल नंबर *' : 'Mobile Number *'}
                </label>
                <input
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  required
                  placeholder="+91 9876543210"
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>
                  {isHi ? 'ईमेल पता' : 'Email Address'}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g., player@example.com"
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>
                  {isHi ? 'शहर *' : 'City *'}
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                  placeholder={isHi ? 'जैसे, जयपुर' : 'e.g., Jaipur'}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>
                  {isHi ? 'राज्य *' : 'State *'}
                </label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  required
                  placeholder={isHi ? 'जैसे, राजस्थान' : 'e.g., Rajasthan'}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>
                  {isHi ? 'देश *' : 'Country *'}
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  required
                  placeholder={isHi ? 'जैसे, भारत' : 'e.g., India'}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>
                  {isHi ? 'पूरा पता (निजी / वैकल्पिक)' : 'Full Address (Private / Optional)'}
                </label>
                <input
                  type="text"
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  placeholder={isHi ? 'मकान नंबर, गली, मोहल्ला' : 'House no., street, locality'}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>
                  {isHi ? 'आपातकालीन संपर्क (वैकल्पिक)' : 'Emergency Contact (Optional)'}
                </label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder={isHi ? 'नाम व फ़ोन नंबर' : 'Name & Phone'}
                  className={inputCls}
                />
              </div>
            </div>

            {isMinor && (
              <div
                className={`border rounded-xl p-3.5 space-y-3 ${
                  isDarkArena
                    ? 'bg-sky-500/10 border-sky-400/30'
                    : 'bg-sky-50 border-sky-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <Shield className={`w-5 h-5 shrink-0 mt-0.5 ${isDarkArena ? 'text-sky-300' : 'text-sky-600'}`} />
                  <div>
                    <h3 className={`text-sm font-bold ${isDarkArena ? 'text-sky-100' : 'text-sky-950'}`}>
                      {isHi
                        ? 'अवयस्क सुरक्षा व माता-पिता/अभिभावक सहमति आवश्यक'
                        : 'Minor Protection & Parent/Guardian Consent Required'}
                    </h3>
                    <p className={`text-xs mt-0.5 ${isDarkArena ? 'text-sky-200/85' : 'text-sky-800'}`}>
                      {isHi
                        ? 'चूंकि आपकी आयु 18 वर्ष से कम है, आपका फ़ोन नंबर, ईमेल और पता सार्वजनिक प्रोफ़ाइल और शेयर कार्ड से पूरी तरह छिपा रहेगा।'
                        : 'Because you are under 18, phone number, email, and address are strictly hidden from public profiles and share cards.'}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDarkArena ? 'text-sky-100' : 'text-sky-900'}`}>
                      {isHi ? 'अभिभावक का नाम *' : 'Guardian Name *'}
                    </label>
                    <input
                      type="text"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder={isHi ? 'माता-पिता या अभिभावक का नाम' : 'Parent or guardian name'}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDarkArena ? 'text-sky-100' : 'text-sky-900'}`}>
                      {isHi ? 'अभिभावक मोबाइल *' : 'Guardian Mobile *'}
                    </label>
                    <input
                      type="tel"
                      value={guardianMobile}
                      onChange={(e) => setGuardianMobile(e.target.value)}
                      placeholder="+91 9876543210"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDarkArena ? 'text-sky-100' : 'text-sky-900'}`}>
                      {isHi ? 'संबंध' : 'Relationship'}
                    </label>
                    <input
                      type="text"
                      value={guardianRelation}
                      onChange={(e) => setGuardianRelation(e.target.value)}
                      placeholder={isHi ? 'माता-पिता / कानूनी अभिभावक' : 'Parent / Legal Guardian'}
                      className={inputCls}
                    />
                  </div>
                </div>
                <label className={`flex items-start gap-2.5 text-xs cursor-pointer ${isDarkArena ? 'text-sky-100' : 'text-sky-950'}`}>
                  <input
                    type="checkbox"
                    checked={guardianConsentAccepted}
                    onChange={(e) => setGuardianConsentAccepted(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    {isHi
                      ? 'मैं MaidanLive पर इस अवयस्क खिलाड़ी के पंजीकरण और पहचान दस्तावेज़ सत्यापन के लिए माता-पिता/कानूनी अभिभावक की सहमति की पुष्टि करता हूँ।'
                      : 'I confirm parent/legal guardian consent for registering this minor athlete on MaidanLive and verifying identity documents.'}
                  </span>
                </label>
              </div>
            )}

          </div>
        )}

        {/* STEP 2: MULTI-SPORT SELECTION */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className={`font-display text-lg font-bold ${headingCls}`}>
                {isHi ? 'अपने खेल चुनें (बहु-खेल समर्थित)' : 'Select Your Sports (Multi-Sport Supported)'}
              </h2>
              <p className={`text-xs mt-0.5 ${mutedCls}`}>
                {isHi
                  ? 'एक या अधिक खेल चुनें और प्रत्येक खेल के लिए अपनी भूमिका, शैली या जर्सी नंबर सेट करें।'
                  : 'Pick one or more sports and configure your role, style, or jersey number per sport.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {CORE_SPORTS.map((sp) => {
                const active = sports.some((s) => s.sportName.toLowerCase() === sp.toLowerCase());
                const spLabel = isHi ? SPORT_HI[sp] || sp : sp;
                return (
                  <button
                    key={sp}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleCoreSport(sp)}
                    className={`px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : isDarkArena
                          ? 'bg-white/[0.04] text-slate-200 border-white/10 hover:bg-white/[0.08]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {active ? `✓ ${spLabel}` : `+ ${spLabel}`}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 max-w-sm">
              <input
                type="text"
                value={customSportInput}
                onChange={(e) => setCustomSportInput(e.target.value)}
                placeholder={isHi ? 'अन्य खेल जोड़ें (जैसे, बैडमिंटन)...' : 'Add another sport (e.g., Badminton)...'}
                className={`flex-1 ${inputCls}`}
              />
              <button
                type="button"
                onClick={addCustomSport}
                className={`min-h-[42px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${secondaryBtnCls}`}
              >
                {isHi ? '+ खेल जोड़ें' : '+ Add Sport'}
              </button>
            </div>

            <div className="space-y-3">
              {sports.map((sp, idx) => {
                const lower = sp.sportName.toLowerCase();
                return (
                  <div
                    key={`${sp.sportName}-${idx}`}
                    className={`${subCardCls} rounded-xl p-3.5 space-y-3`}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className={`font-display font-bold ${headingCls}`}>
                        {isHi ? `${SPORT_HI[sp.sportName] || sp.sportName} प्रोफ़ाइल` : `${sp.sportName} Profile`}
                      </h3>
                      {sports.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setSports((prev) => prev.filter((_, i) => i !== idx))}
                          className={`text-xs font-semibold cursor-pointer ${
                            isDarkArena ? 'text-red-300 hover:text-red-200' : 'text-red-600 hover:text-red-700'
                          }`}
                        >
                          {isHi ? 'हटाएं' : 'Remove'}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {lower === 'cricket' ? (
                        <>
                          <div>
                            <label className={labelCls}>
                              {isHi ? 'खेलने की भूमिका' : 'Playing Role'}
                            </label>
                            <select
                              value={sp.playingRole || ''}
                              onChange={(e) => updateSportField(idx, 'playingRole', e.target.value)}
                              className={inputCls}
                            >
                              <option value="">{isHi ? 'भूमिका चुनें' : 'Select Role'}</option>
                              <option value="Batsman">{isHi ? 'बल्लेबाज़ (Batsman)' : 'Batsman'}</option>
                              <option value="Bowler">{isHi ? 'गेंदबाज़ (Bowler)' : 'Bowler'}</option>
                              <option value="All-Rounder">{isHi ? 'ऑल-राउंडर' : 'All-Rounder'}</option>
                              <option value="Wicket Keeper">{isHi ? 'विकेटकीपर' : 'Wicket Keeper'}</option>
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>
                              {isHi ? 'बल्लेबाज़ी शैली' : 'Batting Style'}
                            </label>
                            <input
                              type="text"
                              value={sp.battingStyle || ''}
                              onChange={(e) => updateSportField(idx, 'battingStyle', e.target.value)}
                              placeholder={isHi ? 'दाएं हाथ / बाएं हाथ' : 'Right-hand / Left-hand'}
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className={labelCls}>
                              {isHi ? 'गेंदबाज़ी शैली' : 'Bowling Style'}
                            </label>
                            <input
                              type="text"
                              value={sp.bowlingStyle || ''}
                              onChange={(e) => updateSportField(idx, 'bowlingStyle', e.target.value)}
                              placeholder={isHi ? 'राइट-आर्म फास्ट / ऑफ-स्पिन' : 'Right-arm Fast / Off-spin'}
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className={labelCls}>
                              {isHi ? 'पसंदीदा पोज़िशन' : 'Preferred Position'}
                            </label>
                            <input
                              type="text"
                              value={sp.playingPosition || ''}
                              onChange={(e) => updateSportField(idx, 'playingPosition', e.target.value)}
                              placeholder={isHi ? 'ओपनर / फिनिशर' : 'Opener / Finisher'}
                              className={inputCls}
                            />
                          </div>
                        </>
                      ) : lower === 'kabaddi' ? (
                        <div>
                          <label className={labelCls}>
                            {isHi ? 'खेलने की पोज़िशन' : 'Playing Position'}
                          </label>
                          <select
                            value={sp.playingPosition || ''}
                            onChange={(e) => updateSportField(idx, 'playingPosition', e.target.value)}
                            className={inputCls}
                          >
                            <option value="">{isHi ? 'पोज़िशन चुनें' : 'Select Position'}</option>
                            <option value="Raider">{isHi ? 'रेडर (Raider)' : 'Raider'}</option>
                            <option value="Defender">{isHi ? 'डिफेंडर (Defender)' : 'Defender'}</option>
                            <option value="All-Rounder">{isHi ? 'ऑल-राउंडर' : 'All-Rounder'}</option>
                            <option value="Left Corner">{isHi ? 'लेफ्ट कॉर्नर' : 'Left Corner'}</option>
                            <option value="Right Corner">{isHi ? 'राइट कॉर्नर' : 'Right Corner'}</option>
                          </select>
                        </div>
                      ) : lower === 'football' ? (
                        <>
                          <div>
                            <label className={labelCls}>
                              {isHi ? 'खेलने की पोज़िशन' : 'Playing Position'}
                            </label>
                            <select
                              value={sp.playingPosition || ''}
                              onChange={(e) => updateSportField(idx, 'playingPosition', e.target.value)}
                              className={inputCls}
                            >
                              <option value="">{isHi ? 'पोज़िशन चुनें' : 'Select Position'}</option>
                              <option value="Goalkeeper">{isHi ? 'गोलकीपर' : 'Goalkeeper'}</option>
                              <option value="Defender">{isHi ? 'डिफेंडर' : 'Defender'}</option>
                              <option value="Midfielder">{isHi ? 'मिडफ़ील्डर' : 'Midfielder'}</option>
                              <option value="Forward">{isHi ? 'फ़ॉरवर्ड' : 'Forward'}</option>
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>
                              {isHi ? 'पसंदीदा पैर' : 'Preferred Foot'}
                            </label>
                            <select
                              value={sp.preferredFoot || ''}
                              onChange={(e) => updateSportField(idx, 'preferredFoot', e.target.value)}
                              className={inputCls}
                            >
                              <option value="">{isHi ? 'पैर चुनें' : 'Select Foot'}</option>
                              <option value="Right">{isHi ? 'दायां' : 'Right'}</option>
                              <option value="Left">{isHi ? 'बायां' : 'Left'}</option>
                              <option value="Both">{isHi ? 'दोनों' : 'Both'}</option>
                            </select>
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <label className={labelCls}>
                              {isHi ? 'भूमिका / पोज़िशन' : 'Role / Position'}
                            </label>
                            <input
                              type="text"
                              value={sp.playingPosition || ''}
                              onChange={(e) => updateSportField(idx, 'playingPosition', e.target.value)}
                              placeholder={
                                lower === 'volleyball'
                                  ? isHi
                                    ? 'सेटर / आउटसाइड हिटर / लिबेरो'
                                    : 'Setter / Outside Hitter / Libero'
                                  : isHi
                                    ? 'मुख्य भूमिका'
                                    : 'Primary Role'
                              }
                              className={inputCls}
                            />
                          </div>
                        </>
                      )}

                      <div>
                        <label className={labelCls}>
                          {isHi ? 'जर्सी नंबर' : 'Jersey Number'}
                        </label>
                        <input
                          type="text"
                          value={sp.jerseyNumber || ''}
                          onChange={(e) => updateSportField(idx, 'jerseyNumber', e.target.value)}
                          placeholder="e.g., 18"
                          className={inputCls}
                        />
                      </div>

                      <div>
                        <label className={labelCls}>
                          {isHi ? 'अनुभव स्तर' : 'Experience Level'}
                        </label>
                        <select
                          value={sp.experienceLevel || ''}
                          onChange={(e) => updateSportField(idx, 'experienceLevel', e.target.value)}
                          className={inputCls}
                        >
                          <option value="">{isHi ? 'स्तर चुनें' : 'Select Level'}</option>
                          <option value="Beginner">{isHi ? 'शुरुआती' : 'Beginner'}</option>
                          <option value="Club / District">{isHi ? 'क्लब / जिला स्तर' : 'Club / District'}</option>
                          <option value="State Level">{isHi ? 'राज्य स्तर' : 'State Level'}</option>
                          <option value="National / Pro">{isHi ? 'राष्ट्रीय / पेशेवर' : 'National / Pro'}</option>
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        )}

        {/* STEP 3: COMPACT VERIFICATION & SUBMIT MATCHING REFERENCE LAYOUT */}
        {step === 3 && (() => {
          const hasIdDocReady = Boolean(
            identityDocFileId ||
              (existingProfile?.identityVerification?.verificationMethod !== 'NONE' &&
                (existingProfile?.identityVerification?.hasIdentityDoc ||
                  Boolean(existingProfile?.identityVerification?.identityDocName)))
          );
          const hasCertReady = achievements.some((a) => Boolean(a.proofFileId));
          const hasBothReady = hasIdDocReady && hasCertReady;
          const displayIdDocName =
            identityDocName ||
            existingProfile?.identityVerification?.identityDocName ||
            (isHi ? 'पहचान दस्तावेज़' : 'Identity Document');
          const scrollToSection = (id: string) => {
            const el = document.getElementById(id);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          };

          return (
            <div className="space-y-3">
              {/* Card 1: Verification Badge Documents Summary Checklist */}
              <div
                className={`rounded-2xl border p-3.5 space-y-2.5 ${
                  isDarkArena
                    ? 'border-orange-400/25 bg-gradient-to-br from-orange-500/15 via-[#121927] to-amber-500/10'
                    : 'border-orange-100 bg-gradient-to-br from-orange-50/75 via-white to-amber-50/40 shadow-[0_1px_4px_rgba(15,23,42,0.04)]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      isDarkArena ? 'bg-orange-500/20 text-[#FB923C]' : 'bg-orange-100 text-[#EA580C]'
                    }`}
                  >
                    <ShieldCheck className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className={`font-display text-[15px] font-extrabold leading-tight ${headingCls}`}>
                      {isHi ? 'वेरिफिकेशन बैज दस्तावेज़' : 'Verification Badge Documents'}
                    </h2>
                    <p className={`text-[11.5px] leading-snug ${bodyCls}`}>
                      {isHi
                        ? 'वेरिफाइड बैज पाने के लिए दोनों दस्तावेज़ अपलोड करें।'
                        : 'Upload both documents to get your verified badge.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => scrollToSection('ml-step3-id-card')}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border transition-colors text-left cursor-pointer ${
                      isDarkArena
                        ? 'bg-white/[0.04] border-white/10 hover:border-orange-400/40'
                        : 'bg-white border-slate-200/80 hover:border-orange-200'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <IdCard className={`w-4 h-4 shrink-0 ${bodyCls}`} />
                      <span className={`text-[13px] font-bold truncate ${headingCls}`}>
                        {isHi ? 'आधार / सरकारी आईडी' : 'Aadhaar / Govt ID'}
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {hasIdDocReady ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${
                            isDarkArena
                              ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {isHi ? 'अपलोड' : 'Uploaded'}
                        </span>
                      ) : (
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${
                            isDarkArena
                              ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                              : 'bg-amber-50 border-amber-200 text-amber-700'
                          }`}
                        >
                          {isHi ? 'आवश्यक' : 'Missing'}
                        </span>
                      )}
                      <ChevronRight className={`w-4 h-4 ${mutedCls}`} />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToSection('ml-step3-ach-card')}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border transition-colors text-left cursor-pointer ${
                      isDarkArena
                        ? 'bg-white/[0.04] border-white/10 hover:border-orange-400/40'
                        : 'bg-white border-slate-200/80 hover:border-orange-200'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Award className="w-4 h-4 text-[#F97316] shrink-0" />
                      <span className={`text-[13px] font-bold truncate ${headingCls}`}>
                        {isHi ? 'उपलब्धि प्रमाणपत्र' : 'Achievement Certificate'}
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {hasCertReady ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${
                            isDarkArena
                              ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {isHi ? 'अपलोड' : 'Uploaded'}
                        </span>
                      ) : (
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${
                            isDarkArena
                              ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                              : 'bg-amber-50 border-amber-200 text-amber-700'
                          }`}
                        >
                          {isHi ? 'आवश्यक' : 'Missing'}
                        </span>
                      )}
                      <ChevronRight className={`w-4 h-4 ${mutedCls}`} />
                    </span>
                  </button>
                </div>
              </div>

              {/* Card 2: 1. Aadhaar / Government ID Verification */}
              <div
                id="ml-step3-id-card"
                className={`${cardCls} rounded-2xl p-3.5 sm:p-4 space-y-3`}
              >
                <div className="flex items-start gap-2.5">
                  <Lock className={`w-5 h-5 shrink-0 mt-0.5 ${isDarkArena ? 'text-emerald-400' : 'text-emerald-600'}`} />
                  <div className="min-w-0">
                    <h3 className={`font-display text-[15px] font-extrabold leading-tight ${headingCls}`}>
                      {isHi ? '1. आधार / सरकारी आईडी सत्यापन' : '1. Aadhaar / Government ID Verification'}
                    </h3>
                    <p className={`text-[11.5px] mt-0.5 leading-snug ${mutedCls}`}>
                      {isHi
                        ? 'आधार संख्या AES-256-GCM द्वारा एन्क्रिप्ट, मास्क और निजी रखी जाती है।'
                        : 'Aadhaar numbers are encrypted with AES-256-GCM, masked, and never displayed publicly.'}
                    </p>
                  </div>
                </div>

                {/* Segmented Method Toggle */}
                <div
                  className={`grid grid-cols-2 gap-1.5 p-1 rounded-xl ${
                    isDarkArena ? 'bg-white/[0.06]' : 'bg-slate-100/80'
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={verificationMethod === 'AADHAAR'}
                    onClick={() => setVerificationMethod('AADHAAR')}
                    className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-[11.5px] sm:text-xs font-bold transition-colors cursor-pointer ${
                      verificationMethod === 'AADHAAR'
                        ? 'bg-[#F97316] text-white shadow-xs'
                        : isDarkArena
                          ? 'text-slate-200 hover:bg-white/[0.08]'
                          : 'text-slate-700 hover:bg-white/70'
                    }`}
                  >
                    {isHi ? 'आधार सत्यापन' : 'Aadhaar Verification'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={verificationMethod === 'ALTERNATIVE_GOV_ID'}
                    onClick={() => setVerificationMethod('ALTERNATIVE_GOV_ID')}
                    className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-[11.5px] sm:text-xs font-bold transition-colors cursor-pointer ${
                      verificationMethod === 'ALTERNATIVE_GOV_ID'
                        ? 'bg-[#F97316] text-white shadow-xs'
                        : isDarkArena
                          ? 'text-slate-200 hover:bg-white/[0.08]'
                          : 'text-slate-700 hover:bg-white/70'
                    }`}
                  >
                    {isHi ? 'वैकल्पिक सरकारी आईडी' : 'Alternative Government ID'}
                  </button>
                </div>

                {verificationMethod === 'AADHAAR' ? (
                  <div>
                    <label className={`block text-[11.5px] font-bold mb-1 ${headingCls}`}>
                      {isHi ? '12-अंकीय आधार संख्या' : '12-Digit Aadhaar Number'}{' '}
                      {existingProfile?.identityVerification?.aadhaarMasked
                        ? isHi
                          ? '(मौजूदा रखने के लिए खाली छोड़ें)'
                          : '(Leave blank to keep existing)'
                        : '*'}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={14}
                      value={aadhaarNumber}
                      onChange={(e) => {
                        setAadhaarNumber(e.target.value);
                        if (e.target.value.trim()) setIncludeIdentityDocs(true);
                      }}
                      placeholder={
                        existingProfile?.identityVerification?.aadhaarMasked || 'XXXX - XXXX - 1234'
                      }
                      className={`${inputCls} font-mono rounded-xl`}
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className={`block text-[11.5px] font-bold mb-1 ${headingCls}`}>
                        {isHi ? 'आईडी प्रकार *' : 'ID Document Type *'}
                      </label>
                      <select
                        value={alternativeIdType}
                        onChange={(e) => setAlternativeIdType(e.target.value)}
                        className={compactInputCls}
                      >
                        <option value="Passport">{isHi ? 'पासपोर्ट' : 'Passport'}</option>
                        <option value="Driving License">{isHi ? 'ड्राइविंग लाइसेंस' : 'Driving License'}</option>
                        <option value="Voter ID">{isHi ? 'मतदाता पहचान पत्र' : 'Voter ID'}</option>
                        <option value="School / University ID">{isHi ? 'स्कूल / कॉलेज आईडी' : 'School / University ID'}</option>
                      </select>
                    </div>
                    <div>
                      <label className={`block text-[11.5px] font-bold mb-1 ${headingCls}`}>
                        {isHi ? 'संदर्भ संख्या *' : 'ID Number Reference *'}
                      </label>
                      <input
                        type="text"
                        value={alternativeIdMasked}
                        onChange={(e) => {
                          setAlternativeIdMasked(e.target.value);
                          if (e.target.value.trim()) setIncludeIdentityDocs(true);
                        }}
                        placeholder={isHi ? 'अंतिम 4 अंक या संदर्भ' : 'Last 4 digits or ref'}
                        className={compactInputCls}
                      />
                    </div>
                  </div>
                )}

                {/* Document Attached Row with Eye Preview + Trash Delete */}
                {hasIdDocReady ? (
                  <div className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border ${subCardCls}`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                          isDarkArena
                            ? 'bg-white/[0.06] border-white/10 text-slate-300'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <FileText className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-[11.5px] font-extrabold leading-tight ${
                            isDarkArena ? 'text-emerald-300' : 'text-emerald-700'
                          }`}
                        >
                          {isHi ? 'दस्तावेज़ संलग्न' : 'Document Attached'}
                        </p>
                        <p
                          className={`text-[11.5px] truncate ${
                            isDarkArena ? 'text-emerald-300/80' : 'text-emerald-700/85'
                          }`}
                        >
                          {displayIdDocName}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void handleOpenDocPreview(
                            displayIdDocName,
                            identityDocFileId
                              ? { kind: 'file', fileId: identityDocFileId }
                              : { kind: 'identity' }
                          )
                        }
                        aria-label={isHi ? 'आईडी दस्तावेज़ देखें' : 'Preview ID Document'}
                        title={isHi ? 'देखें' : 'Preview'}
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${iconBtnCls}`}
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingIdDoc}
                        onClick={() => void handleDeleteIdentityDoc()}
                        aria-label={isHi ? 'आईडी दस्तावेज़ हटाएं' : 'Delete ID Document'}
                        title={isHi ? 'हटाएं' : 'Delete'}
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50 ${dangerIconBtnCls}`}
                      >
                        {deletingIdDoc ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border border-dashed cursor-pointer transition-colors ${
                      isDarkArena
                        ? 'bg-white/[0.03] hover:bg-white/[0.06] border-white/20'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                          isDarkArena
                            ? 'bg-white/[0.06] border-white/10 text-slate-300'
                            : 'bg-white border-slate-200 text-slate-500'
                        }`}
                      >
                        <Upload className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className={`block text-xs font-bold truncate ${headingCls}`}>
                          {uploadingIdDoc
                            ? isHi
                              ? 'अपलोड हो रहा है...'
                              : 'Uploading...'
                            : isHi
                              ? 'आधार / सरकारी आईडी अपलोड करें'
                              : 'Upload Aadhaar / Govt ID'}
                        </span>
                        <span className={`block text-[11px] ${mutedCls}`}>
                          {isHi ? 'PDF, JPG, PNG या WebP' : 'PDF, JPG, PNG, or WebP'}
                        </span>
                      </span>
                    </span>
                    <span className="px-3 py-1.5 rounded-lg bg-[#F97316] text-white text-[11px] font-bold shrink-0">
                      {isHi ? 'चुनें' : 'Upload'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp,application/pdf"
                      className="hidden"
                      disabled={uploadingIdDoc}
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        e.target.value = '';
                        void handleIdentityDocUpload(file);
                      }}
                    />
                  </label>
                )}

                {/* Consent Checkbox */}
                <label
                  className={`flex items-start gap-2.5 px-3 py-2.5 rounded-xl border text-[11.5px] leading-snug cursor-pointer ${
                    isDarkArena
                      ? 'bg-white/[0.03] border-white/10 text-slate-200'
                      : 'bg-slate-50/70 border-slate-200/80 text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-[#F97316] shrink-0"
                  />
                  <span>
                    {isHi
                      ? 'मैं MaidanLive द्वारा वेरिफिकेशन बैज के लिए मेरे पहचान दस्तावेज़ की सुरक्षित समीक्षा की सहमति देता हूँ।'
                      : 'I consent to MaidanLive securely reviewing my identity document for Verification Badge issuance.'}
                  </span>
                </label>
              </div>

              {/* Card 3: 2. Achievements & Certificates */}
              <div
                id="ml-step3-ach-card"
                className={`${cardCls} rounded-2xl p-3.5 sm:p-4 space-y-3`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      isDarkArena ? 'bg-orange-500/15 text-[#FB923C]' : 'bg-orange-50 text-[#F97316]'
                    }`}
                  >
                    <Award className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className={`font-display text-[15px] font-extrabold leading-tight ${headingCls}`}>
                      {isHi ? '2. उपलब्धियां व प्रमाणपत्र' : '2. Achievements & Certificates'}
                    </h3>
                    <p className={`text-[11.5px] mt-0.5 leading-snug ${mutedCls}`}>
                      {isHi
                        ? 'वेरिफिकेशन बैज के लिए कम से कम एक प्रमाणपत्र, आधिकारिक स्कोरकार्ड या पुरस्कार पत्र अपलोड करें।'
                        : 'Upload at least one certificate, official scorecard, or award letter to qualify for the verification badge.'}
                    </p>
                  </div>
                </div>

                {/* Full-width Soft Amber "+ Add Achievement" Button */}
                <button
                  type="button"
                  onClick={addAchievement}
                  className={`w-full min-h-[40px] rounded-xl border text-xs sm:text-[13px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    isDarkArena
                      ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/35 text-amber-200'
                      : 'bg-amber-50/80 hover:bg-amber-100/80 border-amber-300/90 text-[#B45309]'
                  }`}
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>{isHi ? 'उपलब्धि जोड़ें' : 'Add Achievement'}</span>
                </button>

                {achievements.length > 0 && (
                  <div className="space-y-2.5">
                    {achievements.map((ach, idx) => {
                      const isExpanded = expandedAchIdx === idx || !ach.proofFileId || !ach.title.trim();
                      const displayTitle =
                        ach.title?.trim() ||
                        ach.proofFileName ||
                        (isHi ? `उपलब्धि #${idx + 1}` : `Achievement #${idx + 1}`);
                      return (
                        <div
                          key={ach.id || `ach-${idx}`}
                          className={`rounded-xl border overflow-hidden ${subCardCls}`}
                        >
                          {/* Compact Row Header */}
                          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                            <button
                              type="button"
                              onClick={() => setExpandedAchIdx(isExpanded ? null : idx)}
                              className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <span
                                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                                  isDarkArena
                                    ? 'bg-sky-500/15 text-sky-300'
                                    : 'bg-blue-50 text-blue-600'
                                }`}
                              >
                                <FileText className="w-4 h-4" />
                              </span>
                              <div className="min-w-0">
                                <p className={`text-xs sm:text-[13px] font-bold truncate ${headingCls}`}>
                                  {displayTitle}
                                </p>
                                <p className={`text-[11px] truncate ${mutedCls}`}>
                                  {[
                                    ach.level || 'Certificate',
                                    ach.year ? String(ach.year) : '',
                                    ach.proofFileId ? '' : isHi ? 'प्रमाण आवश्यक' : 'Proof missing',
                                  ]
                                    .filter(Boolean)
                                    .join(' • ')}
                                </p>
                              </div>
                            </button>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {ach.proofFileId && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleOpenDocPreview(
                                      ach.proofFileName || displayTitle,
                                      { kind: 'file', fileId: ach.proofFileId! }
                                    )
                                  }
                                  aria-label={isHi ? 'प्रमाणपत्र देखें' : 'Preview Certificate'}
                                  title={isHi ? 'देखें' : 'Preview'}
                                  className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${iconBtnCls}`}
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setAchievements((prev) => prev.filter((_, i) => i !== idx));
                                  if (expandedAchIdx === idx) setExpandedAchIdx(null);
                                }}
                                aria-label={isHi ? 'उपलब्धि हटाएं' : 'Remove Achievement'}
                                title={isHi ? 'हटाएं' : 'Remove'}
                                className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${dangerIconBtnCls}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Expandable Compact Form Fields */}
                          {isExpanded && (
                            <div
                              className={`border-t p-3 space-y-2.5 ${
                                isDarkArena
                                  ? 'border-white/10 bg-[#0D1422]'
                                  : 'border-slate-200/80 bg-white'
                              }`}
                            >
                              {ach.verificationRemarks && (
                                <p
                                  className={`text-[11.5px] border rounded-lg px-2.5 py-1.5 ${
                                    isDarkArena
                                      ? 'text-amber-200 bg-amber-500/10 border-amber-400/30'
                                      : 'text-amber-800 bg-amber-50 border-amber-200'
                                  }`}
                                >
                                  {isHi ? 'समीक्षक नोट:' : 'Reviewer Note:'} {ach.verificationRemarks}
                                </p>
                              )}

                              <div className="grid grid-cols-2 gap-2.5">
                                <div>
                                  <label className={compactLabelCls}>
                                    {isHi ? 'स्तर *' : 'Level *'}
                                  </label>
                                  <select
                                    value={ach.level}
                                    onChange={(e) =>
                                      setAchievements((prev) =>
                                        prev.map((item, i) =>
                                          i === idx ? { ...item, level: e.target.value as AchievementLevel } : item
                                        )
                                      )
                                    }
                                    className={compactInputCls}
                                  >
                                    {ACHIEVEMENT_LEVELS.map((lvl) => (
                                      <option key={lvl} value={lvl}>
                                        {isHi ? ACHIEVEMENT_LEVEL_HI[lvl] || lvl : lvl}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div>
                                  <label className={compactLabelCls}>
                                    {isHi ? 'खेल *' : 'Sport *'}
                                  </label>
                                  <input
                                    type="text"
                                    value={ach.sportName}
                                    onChange={(e) =>
                                      setAchievements((prev) =>
                                        prev.map((item, i) =>
                                          i === idx ? { ...item, sportName: e.target.value } : item
                                        )
                                      )
                                    }
                                    placeholder={isHi ? 'जैसे, कबड्डी' : 'e.g., Kabaddi'}
                                    className={compactInputCls}
                                  />
                                </div>
                              </div>

                              <div>
                                <label className={compactLabelCls}>
                                  {isHi ? 'उपलब्धि शीर्षक *' : 'Achievement Title *'}
                                </label>
                                <input
                                  type="text"
                                  value={ach.title}
                                  onChange={(e) =>
                                    setAchievements((prev) =>
                                      prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                                    )
                                  }
                                  placeholder={isHi ? 'जैसे, राज्य स्तर कबड्डी प्रमाणपत्र' : 'e.g., State Level Kabaddi Certificate'}
                                  className={compactInputCls}
                                />
                              </div>

                              <div className="grid grid-cols-3 gap-2.5">
                                <div className="col-span-2">
                                  <label className={compactLabelCls}>
                                    {isHi ? 'टूर्नामेंट / संघ' : 'Tournament / Federation'}
                                  </label>
                                  <input
                                    type="text"
                                    value={ach.organizationOrTournament || ''}
                                    onChange={(e) =>
                                      setAchievements((prev) =>
                                        prev.map((item, i) =>
                                          i === idx ? { ...item, organizationOrTournament: e.target.value } : item
                                        )
                                      )
                                    }
                                    placeholder={isHi ? 'वैकल्पिक' : 'Optional'}
                                    className={compactInputCls}
                                  />
                                </div>
                                <div>
                                  <label className={compactLabelCls}>
                                    {isHi ? 'वर्ष *' : 'Year *'}
                                  </label>
                                  <input
                                    type="number"
                                    min={1950}
                                    max={new Date().getFullYear() + 1}
                                    value={ach.year === 0 || (ach.year as unknown) === '' ? '' : ach.year}
                                    onChange={(e) => {
                                      const raw = e.target.value;
                                      setAchievements((prev) =>
                                        prev.map((item, i) =>
                                          i === idx
                                            ? { ...item, year: (raw === '' ? '' : Number(raw)) as number }
                                            : item
                                        )
                                      );
                                    }}
                                    className={compactInputCls}
                                  />
                                </div>
                              </div>

                              <div
                                className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border ${
                                  isDarkArena
                                    ? 'bg-white/[0.04] border-white/10'
                                    : 'bg-slate-50 border-slate-200'
                                }`}
                              >
                                <span className="flex items-center gap-1.5 text-[11px] min-w-0">
                                  {ach.proofFileId ? (
                                    <>
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                      <span
                                        className={`font-semibold truncate ${
                                          isDarkArena ? 'text-emerald-300' : 'text-emerald-800'
                                        }`}
                                      >
                                        {ach.proofFileName || (isHi ? 'प्रमाणपत्र संलग्न' : 'Certificate Attached')}
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                      <span
                                        className={`font-semibold truncate ${
                                          isDarkArena ? 'text-amber-300' : 'text-amber-800'
                                        }`}
                                      >
                                        {isHi ? 'प्रमाणपत्र PDF/इमेज आवश्यक *' : 'Upload Certificate (PDF/Image) *'}
                                      </span>
                                    </>
                                  )}
                                </span>
                                <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[11px] font-bold shrink-0 cursor-pointer">
                                  <Upload className="w-3 h-3" />
                                  <span>
                                    {uploadingAchIdx === idx
                                      ? '...'
                                      : ach.proofFileId
                                        ? isHi
                                          ? 'बदलें'
                                          : 'Replace'
                                        : isHi
                                          ? 'अपलोड'
                                          : 'Upload'}
                                  </span>
                                  <input
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp,application/pdf"
                                    className="hidden"
                                    disabled={uploadingAchIdx === idx}
                                    onChange={(e) => {
                                      const file = e.target.files?.[0] || null;
                                      e.target.value = '';
                                      void handleAchievementProofUpload(idx, file);
                                    }}
                                  />
                                </label>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Verification Badge Status Callout */}
              <div
                className={`rounded-2xl border p-3.5 flex items-start gap-2.5 ${
                  isDarkArena
                    ? 'bg-emerald-500/10 border-emerald-400/30'
                    : hasBothReady
                      ? 'bg-emerald-50 border-emerald-200'
                      : 'bg-emerald-50/75 border-emerald-200/80'
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-4 h-4 stroke-[2.8]" />
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-[13.5px] font-extrabold leading-tight ${
                      isDarkArena ? 'text-emerald-200' : 'text-emerald-950'
                    }`}
                  >
                    {isHi ? 'वेरिफिकेशन बैज' : 'Verification Badge'}
                  </p>
                  <p
                    className={`text-[11.5px] mt-0.5 leading-snug ${
                      isDarkArena ? 'text-emerald-200/80' : 'text-emerald-900/85'
                    }`}
                  >
                    {hasBothReady
                      ? isHi
                        ? 'दोनों दस्तावेज़ संलग्न हैं। सत्यापन पूरा होते ही आपका वेरिफिकेशन बैज दिखने लगेगा।'
                        : 'Both documents are uploaded. Your badge will be issued after verification review.'
                      : isHi
                        ? 'आईडी और कम से कम एक उपलब्धि प्रमाणपत्र दोनों सत्यापित होने के बाद आपका बैज जारी होगा।'
                        : 'Your badge will be issued after both ID and at least one achievement certificate are verified.'}
                  </p>
                </div>
              </div>

            </div>
          );
        })()}

        {/* Always-Visible Sticky Save & Next / Submit Action Bar */}
        <div
          style={{ bottom: 'var(--ml-bottom-nav-offset, 0px)' }}
          className={`sticky z-30 backdrop-blur-md border-t shadow-[0_-6px_22px_rgba(15,23,42,0.12)] px-3.5 sm:px-5 py-2.5 ${
            step === 3
              ? '-mx-3 sm:mx-0 sm:border sm:rounded-2xl'
              : '-mx-3.5 sm:-mx-5 -mb-3.5 sm:-mb-5 rounded-b-2xl'
          } ${
            isDarkArena
              ? 'bg-[#0B101B]/95 border-white/10'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2.5">
            {step > 1 && (
              <button
                type="button"
                disabled={savingStep || submitting}
                onClick={() => setStep(step === 3 ? 2 : 1)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shrink-0 cursor-pointer disabled:opacity-50 ${secondaryBtnCls}`}
              >
                {isHi ? '← पीछे' : '← Back'}
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                disabled={savingStep || uploadingPhoto}
                onClick={() => void handleSaveAndNext()}
                className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {savingStep ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Save className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {savingStep
                    ? isHi
                      ? 'सेव हो रहा है...'
                      : 'Saving...'
                    : uploadingPhoto
                      ? isHi
                        ? 'फ़ोटो सेव हो रही है...'
                        : 'Saving Photo...'
                      : isHi
                        ? 'सेव करें और आगे बढ़ें →'
                        : 'Save & Next →'}
                </span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting || uploadingIdDoc || uploadingAchIdx !== null}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Save className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {submitting
                    ? isHi
                      ? 'सबमिट हो रहा है...'
                      : 'Submitting...'
                    : existingProfile
                      ? isHi
                        ? 'प्रोफ़ाइल सहेजें व अपडेट करें'
                        : 'Save & Update Player Profile'
                      : registrationPolicy.requirePlayerAdminApproval
                        ? isHi
                          ? 'सत्यापन के लिए सबमिट करें'
                          : 'Submit for Player ID Review'
                        : isHi
                          ? 'तुरंत प्लेयर आईडी बनाएं'
                          : 'Create My Player ID Now'}
                </span>
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Player ID Photo Crop Modal */}
      <ImageCropEditModal
        open={Boolean(pendingCropFile)}
        file={pendingCropFile}
        title={isHi ? 'प्लेयर आईडी फ़ोटो क्रॉप करें' : 'Crop Player ID Photo'}
        defaultAspect="1:1"
        allowedAspects={['1:1', '3:4', '4:5']}
        autoSelectClosestAspect={false}
        outputSize={{ w: 640, h: 640 }}
        onCancel={() => setPendingCropFile(null)}
        onSkipOriginal={(orig) => {
          setPendingCropFile(null);
          void handlePhotoUpload(orig);
        }}
        onApply={(edited) => {
          setPendingCropFile(null);
          void handlePhotoUpload(edited);
        }}
      />

      {/* In-App Restricted Document Preview Modal */}
      <Modal
        open={docPreview.open}
        onClose={closeDocPreview}
        title={docPreview.title || (isHi ? 'दस्तावेज़ पूर्वावलोकन' : 'Document Preview')}
        maxWidthClass="max-w-2xl"
      >
        {docPreview.loading ? (
          <div className="py-12 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#F97316]" />
          </div>
        ) : docPreview.error ? (
          <div className="py-8 text-center text-sm text-red-500 font-semibold">
            {docPreview.error}
          </div>
        ) : docPreview.url ? (
          docPreview.mimeType.includes('pdf') ? (
            <iframe
              src={docPreview.url}
              title={docPreview.title}
              className={`w-full h-[65dvh] rounded-xl border ${
                isDarkArena ? 'border-white/10' : 'border-slate-200'
              }`}
            />
          ) : (
            <div
              className={`flex items-center justify-center rounded-xl overflow-hidden border max-h-[68dvh] ${
                isDarkArena ? 'bg-black/40 border-white/10' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <img
                src={docPreview.url}
                alt={docPreview.title}
                className="max-w-full max-h-[68dvh] object-contain"
              />
            </div>
          )
        ) : null}
      </Modal>
      <InAppGalleryPickerModal
        open={idPhotoGalleryOpen}
        mode="image"
        multiple={false}
        maxSelection={1}
        title={isHi ? 'खिलाड़ी आईडी फ़ोटो चुनें' : 'Select Player ID Photo'}
        onClose={() => setIdPhotoGalleryOpen(false)}
        onConfirm={(files) => {
          const picked = files[0];
          if (picked) setPendingCropFile(picked);
        }}
      />
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  FileText,
  Lock,
  Plus,
  Search,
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
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import { useFormDraft } from '../../hooks/useFormDraft.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { pickNativeImageAsFile } from '../../services/native/cameraMediaService.ts';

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
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingIdDoc, setUploadingIdDoc] = useState(false);
  const [uploadingAchIdx, setUploadingAchIdx] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [existingProfile, setExistingProfile] = useState<PlayerProfileData | null>(null);
  const [availableAcademies, setAvailableAcademies] = useState<
    Array<{ id: string; name: string; city: string; state: string; approvalStatus?: string }>
  >([]);
  const [academySearch, setAcademySearch] = useState('');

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
  const [linkedAcademyIds, setLinkedAcademyIds] = useState<string[]>([]);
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

    academyService
      .listPublicAcademies({ limit: 80, sort: 'alpha' })
      .then((res) =>
        setAvailableAcademies(
          (res.academies || []).map((a) => ({
            id: a.id,
            name: a.name,
            city: a.city,
            state: a.state,
            approvalStatus: a.approvalStatus,
          }))
        )
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!customerUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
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
          setLinkedAcademyIds(p.linkedAcademyIds || []);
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
      .catch((err) => setError(extractApiError(err, isHi ? 'आपका पंजीकरण प्रोफ़ाइल लोड करने में असमर्थ।' : 'Unable to load your registration profile.')))
      .finally(() => setLoading(false));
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
    linkedAcademyIds,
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
      if (d.step) setStep(d.step);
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
      if (Array.isArray(d.linkedAcademyIds)) setLinkedAcademyIds(d.linkedAcademyIds);
    },
  });

  if (!customerUser) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#EA580C] flex items-center justify-center mx-auto">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {isHi ? 'खिलाड़ी के रूप में पंजीकरण करने के लिए साइन इन करें' : 'Sign in to Register as a Player'}
          </h1>
          <p className="text-sm text-slate-600">
            {isHi
              ? 'अपनी स्थायी सत्यापित प्लेयर आईडी (ML-PLY-XXXXXX) प्राप्त करने के लिए MaidanLive खाता बनाएं या साइन इन करें।'
              : 'Create or sign in to your MaidanLive account to apply for your permanent Verified Player ID (`ML-PLY-XXXXXX`).'}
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
              className="px-5 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold"
            >
              {isHi ? 'खाता बनाएं' : 'Create Account'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handlePhotoUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingPhoto(true);
    setError(null);
    try {
      const res = await playerProfileService.uploadPublicImage(file, 'PLAYER_AVATAR');
      setProfilePhotoUrl(res.url);
      setProfilePhotoFileId(res.fileId);
    } catch (err) {
      setError(extractApiError(err, isHi ? 'प्रोफ़ाइल फ़ोटो अपलोड करने में असमर्थ।' : 'Unable to upload profile photo.'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleIdentityDocUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingIdDoc(true);
    setError(null);
    try {
      const res = await playerProfileService.uploadRestrictedDoc(file, 'PLAYER_IDENTITY_DOC');
      setIdentityDocFileId(res.fileId);
      setIdentityDocName(res.fileName);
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
    try {
      const res = await playerProfileService.uploadRestrictedDoc(file, 'ACHIEVEMENT_PROOF');
      setAchievements((prev) =>
        prev.map((item, idx) =>
          idx === index
            ? {
                ...item,
                proofFileId: res.fileId,
                proofFileName: res.fileName,
                proofMimeType: res.mimeType,
              }
            : item
        )
      );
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const validationError = validateAll();
    if (validationError) {
      setError(validationError);
      return;
    }

    const submittingIdentity = Boolean(
      includeIdentityDocs || aadhaarNumber.trim() || identityDocFileId || alternativeIdMasked.trim()
    );

    setSubmitting(true);
    try {
      const payload = {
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
        achievements: achievements.map((a) => ({
          ...a,
          year: Number(a.year),
        })),
        linkedAcademyIds:
          registrationPolicy.academyAffiliationMode === 'SINGLE'
            ? linkedAcademyIds.slice(0, 1)
            : linkedAcademyIds,
        identityVerification: submittingIdentity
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
              identityDocFileId: identityDocFileId || (existingProfile ? 'KEEP_EXISTING' : ''),
              consentAccepted,
            }
          : {
              verificationMethod: 'NONE' as const,
              consentAccepted: false,
            },
      };

      if (existingProfile) {
        await playerProfileService.updateMyProfile(payload);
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
      window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
      const refreshed = await playerProfileService.getMyProfile();
      if (refreshed.profile) setExistingProfile(refreshed.profile);
      setAadhaarNumber('');
    } catch (err) {
      setError(extractApiError(err, isHi ? 'खिलाड़ी पंजीकरण सबमिट करने में विफल।' : 'Failed to submit player registration.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-10">
        <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {existingProfile
              ? isHi
                ? 'खिलाड़ी पंजीकरण प्रबंधित करें'
                : 'Manage Player Registration'
              : isHi
                ? 'खिलाड़ी के रूप में पंजीकरण करें'
                : 'Register as a Player'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isHi
              ? 'अपनी स्थायी सत्यापित MaidanLive प्लेयर आईडी के लिए आवेदन करें और सत्यापित उपलब्धियां दिखाएं।'
              : 'Apply for your permanent Verified MaidanLive Player ID and showcase verified achievements.'}
          </p>
        </div>

        {existingProfile?.approvalStatus === 'APPROVED' && (
          <Link
            to="/my-player-id"
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" />
            {isHi ? `मेरी प्लेयर आईडी देखें (${existingProfile.uniquePlayerId})` : `View My Player ID (${existingProfile.uniquePlayerId})`}
          </Link>
        )}
      </div>

      {/* Status Banner when existing profile exists */}
      {existingProfile && (
        <div
          className={`rounded-xl border p-4 space-y-1.5 ${
            existingProfile.approvalStatus === 'APPROVED'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : existingProfile.approvalStatus === 'REJECTED'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              {isHi ? 'पंजीकरण स्थिति:' : 'Registration Status:'}{' '}
              {existingProfile.approvalStatus.replace(/_/g, ' ')}
            </span>
            {existingProfile.uniquePlayerId && (
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-white/80 border border-emerald-300 tabular-nums">
                {existingProfile.uniquePlayerId}
              </span>
            )}
          </div>
          {(existingProfile.adminRemarks ||
            existingProfile.rejectionReason ||
            existingProfile.infoRequestReason) && (
            <p className="text-xs leading-relaxed">
              {isHi ? 'समीक्षक नोट:' : 'Reviewer Note:'}{' '}
              {existingProfile.rejectionReason ||
                existingProfile.infoRequestReason ||
                existingProfile.adminRemarks}
            </p>
          )}
        </div>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {hasRestoredPlayerDraft && !existingProfile && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
          <span className="font-semibold">
            {isHi
              ? 'सहेजा गया खिलाड़ी पंजीकरण ड्राफ़्ट स्वतः पुनर्स्थापित हो गया।'
              : 'Saved player registration draft restored automatically.'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={dismissPlayerDraftNotice}
              className="px-2.5 py-1 rounded bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100"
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
              className="px-2.5 py-1 rounded bg-red-50 border border-red-200 text-red-700 font-semibold hover:bg-red-100"
            >
              {isHi ? 'ड्राफ़्ट हटाएं' : 'Discard Draft'}
            </button>
          </div>
        </div>
      )}

      {/* Stepper Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { id: 1 as const, label: isHi ? '1. बुनियादी जानकारी' : '1. Basic Info' },
          { id: 2 as const, label: isHi ? '2. खेल' : '2. Sports' },
          { id: 3 as const, label: isHi ? '3. उपलब्धियां' : '3. Achievements' },
          { id: 4 as const, label: isHi ? '4. पहचान व सबमिट' : '4. Identity & Submit' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={step === item.id}
            onClick={() => setStep(item.id)}
            className={`min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
              step === item.id
                ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6 shadow-xs">
        {/* STEP 1: BASIC INFO & MINOR PROTECTION */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-4 border-b border-slate-100">
              <TeamAvatar
                name={fullName || 'Player'}
                logoUrl={resolveApiMediaUrl(profilePhotoUrl)}
                size="lg"
              />
              <div className="space-y-1.5">
                {Capacitor.isNativePlatform() ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => {
                        void pickNativeImageAsFile({
                          source: 'CAMERA',
                          quality: 88,
                          fileNamePrefix: 'player-profile',
                        })
                          .then((f) => f && handlePhotoUpload(f))
                          .catch((err) =>
                            setError(err instanceof Error ? err.message : 'Camera access failed.')
                          );
                      }}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold disabled:opacity-50"
                    >
                      <Camera className="w-4 h-4" />
                      <span>{isHi ? 'कैमरा' : 'Camera'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => {
                        void pickNativeImageAsFile({
                          source: 'PHOTOS',
                          quality: 88,
                          fileNamePrefix: 'player-profile',
                        })
                          .then((f) => f && handlePhotoUpload(f))
                          .catch((err) =>
                            setError(err instanceof Error ? err.message : 'Gallery access failed.')
                          );
                      }}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold disabled:opacity-50"
                    >
                      <Upload className="w-4 h-4" />
                      <span>
                        {uploadingPhoto
                          ? isHi
                            ? 'फ़ोटो अपलोड हो रही है...'
                            : 'Uploading Photo...'
                          : isHi
                            ? 'गैलरी से फ़ोटो चुनें'
                            : 'Gallery Photo'}
                      </span>
                    </button>
                  </div>
                ) : (
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>
                      {uploadingPhoto
                        ? isHi
                          ? 'फ़ोटो अपलोड हो रही है...'
                          : 'Uploading Photo...'
                        : isHi
                          ? 'प्रोफ़ाइल फ़ोटो अपलोड करें'
                          : 'Upload Profile Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={uploadingPhoto}
                      onChange={(e) => handlePhotoUpload(e.target.files?.[0] || null)}
                    />
                  </label>
                )}
                <p className="text-xs text-slate-500">
                  {isHi
                    ? 'JPG, PNG या WebP अधिकतम 5 MB तक। आपकी सार्वजनिक प्लेयर आईडी पर दिखाया जाएगा।'
                    : 'JPG, PNG, or WebP up to 5 MB. Shown on your public Player ID.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'पूरा नाम *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder={isHi ? 'जैसे, रोहित वर्मा' : 'e.g., Rohit Verma'}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'जन्म तिथि *' : 'Date of Birth *'}
                </label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  required
                  max={new Date().toISOString().slice(0, 10)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                {ageYears !== null && (
                  <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    {isHi ? `आयु: ${ageYears} वर्ष` : `Age: ${ageYears} years`}{' '}
                    {isMinor ? (isHi ? '· अवयस्क सुरक्षा सक्रिय' : '· Minor Protection Active') : ''}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'लिंग *' : 'Gender *'}
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Male">{isHi ? 'पुरुष' : 'Male'}</option>
                  <option value="Female">{isHi ? 'महिला' : 'Female'}</option>
                  <option value="Other">{isHi ? 'अन्य' : 'Other'}</option>
                  <option value="Prefer not to say">{isHi ? 'बताना नहीं चाहते' : 'Prefer not to say'}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'मोबाइल नंबर *' : 'Mobile Number *'}
                </label>
                <input
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  required
                  placeholder="+91 9876543210"
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'ईमेल पता' : 'Email Address'}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g., player@example.com"
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'शहर *' : 'City *'}
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                  placeholder={isHi ? 'जैसे, जयपुर' : 'e.g., Jaipur'}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'राज्य *' : 'State *'}
                </label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  required
                  placeholder={isHi ? 'जैसे, राजस्थान' : 'e.g., Rajasthan'}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'देश *' : 'Country *'}
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  required
                  placeholder={isHi ? 'जैसे, भारत' : 'e.g., India'}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'पूरा पता (निजी / वैकल्पिक)' : 'Full Address (Private / Optional)'}
                </label>
                <input
                  type="text"
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  placeholder={isHi ? 'मकान नंबर, गली, मोहल्ला' : 'House no., street, locality'}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'आपातकालीन संपर्क (वैकल्पिक)' : 'Emergency Contact (Optional)'}
                </label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder={isHi ? 'नाम व फ़ोन नंबर' : 'Name & Phone'}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {isMinor && (
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-4">
                <div className="flex items-start gap-2.5">
                  <Shield className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-sky-950">
                      {isHi
                        ? 'अवयस्क सुरक्षा व माता-पिता/अभिभावक सहमति आवश्यक'
                        : 'Minor Protection & Parent/Guardian Consent Required'}
                    </h3>
                    <p className="text-xs text-sky-800 mt-0.5">
                      {isHi
                        ? 'चूंकि आपकी आयु 18 वर्ष से कम है, आपका फ़ोन नंबर, ईमेल और पता सार्वजनिक प्रोफ़ाइल और शेयर कार्ड से पूरी तरह छिपा रहेगा।'
                        : 'Because you are under 18, phone number, email, and address are strictly hidden from public profiles and share cards.'}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-sky-900 mb-1">
                      {isHi ? 'अभिभावक का नाम *' : 'Guardian Name *'}
                    </label>
                    <input
                      type="text"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder={isHi ? 'माता-पिता या अभिभावक का नाम' : 'Parent or guardian name'}
                      className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-sky-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-sky-900 mb-1">
                      {isHi ? 'अभिभावक मोबाइल *' : 'Guardian Mobile *'}
                    </label>
                    <input
                      type="tel"
                      value={guardianMobile}
                      onChange={(e) => setGuardianMobile(e.target.value)}
                      placeholder="+91 9876543210"
                      className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-sky-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-sky-900 mb-1">
                      {isHi ? 'संबंध' : 'Relationship'}
                    </label>
                    <input
                      type="text"
                      value={guardianRelation}
                      onChange={(e) => setGuardianRelation(e.target.value)}
                      placeholder={isHi ? 'माता-पिता / कानूनी अभिभावक' : 'Parent / Legal Guardian'}
                      className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-sky-300 rounded-lg"
                    />
                  </div>
                </div>
                <label className="flex items-start gap-2.5 text-xs text-sky-950 cursor-pointer">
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

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
              >
                {isHi ? 'आगे: बहु-खेल विवरण →' : 'Next: Multi-Sport Details →'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: MULTI-SPORT SELECTION */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {isHi ? 'अपने खेल चुनें (बहु-खेल समर्थित)' : 'Select Your Sports (Multi-Sport Supported)'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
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
                    className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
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
                className="flex-1 min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={addCustomSport}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold whitespace-nowrap"
              >
                {isHi ? '+ खेल जोड़ें' : '+ Add Sport'}
              </button>
            </div>

            <div className="space-y-4">
              {sports.map((sp, idx) => {
                const lower = sp.sportName.toLowerCase();
                return (
                  <div
                    key={`${sp.sportName}-${idx}`}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-slate-900">
                        {isHi ? `${SPORT_HI[sp.sportName] || sp.sportName} प्रोफ़ाइल` : `${sp.sportName} Profile`}
                      </h3>
                      {sports.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setSports((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-xs font-semibold text-red-600 hover:text-red-700"
                        >
                          {isHi ? 'हटाएं' : 'Remove'}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {lower === 'cricket' ? (
                        <>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {isHi ? 'खेलने की भूमिका' : 'Playing Role'}
                            </label>
                            <select
                              value={sp.playingRole || ''}
                              onChange={(e) => updateSportField(idx, 'playingRole', e.target.value)}
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            >
                              <option value="">{isHi ? 'भूमिका चुनें' : 'Select Role'}</option>
                              <option value="Batsman">{isHi ? 'बल्लेबाज़ (Batsman)' : 'Batsman'}</option>
                              <option value="Bowler">{isHi ? 'गेंदबाज़ (Bowler)' : 'Bowler'}</option>
                              <option value="All-Rounder">{isHi ? 'ऑल-राउंडर' : 'All-Rounder'}</option>
                              <option value="Wicket Keeper">{isHi ? 'विकेटकीपर' : 'Wicket Keeper'}</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {isHi ? 'बल्लेबाज़ी शैली' : 'Batting Style'}
                            </label>
                            <input
                              type="text"
                              value={sp.battingStyle || ''}
                              onChange={(e) => updateSportField(idx, 'battingStyle', e.target.value)}
                              placeholder={isHi ? 'दाएं हाथ / बाएं हाथ' : 'Right-hand / Left-hand'}
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {isHi ? 'गेंदबाज़ी शैली' : 'Bowling Style'}
                            </label>
                            <input
                              type="text"
                              value={sp.bowlingStyle || ''}
                              onChange={(e) => updateSportField(idx, 'bowlingStyle', e.target.value)}
                              placeholder={isHi ? 'राइट-आर्म फास्ट / ऑफ-स्पिन' : 'Right-arm Fast / Off-spin'}
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {isHi ? 'पसंदीदा पोज़िशन' : 'Preferred Position'}
                            </label>
                            <input
                              type="text"
                              value={sp.playingPosition || ''}
                              onChange={(e) => updateSportField(idx, 'playingPosition', e.target.value)}
                              placeholder={isHi ? 'ओपनर / फिनिशर' : 'Opener / Finisher'}
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            />
                          </div>
                        </>
                      ) : lower === 'kabaddi' ? (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {isHi ? 'खेलने की पोज़िशन' : 'Playing Position'}
                          </label>
                          <select
                            value={sp.playingPosition || ''}
                            onChange={(e) => updateSportField(idx, 'playingPosition', e.target.value)}
                            className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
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
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {isHi ? 'खेलने की पोज़िशन' : 'Playing Position'}
                            </label>
                            <select
                              value={sp.playingPosition || ''}
                              onChange={(e) => updateSportField(idx, 'playingPosition', e.target.value)}
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            >
                              <option value="">{isHi ? 'पोज़िशन चुनें' : 'Select Position'}</option>
                              <option value="Goalkeeper">{isHi ? 'गोलकीपर' : 'Goalkeeper'}</option>
                              <option value="Defender">{isHi ? 'डिफेंडर' : 'Defender'}</option>
                              <option value="Midfielder">{isHi ? 'मिडफ़ील्डर' : 'Midfielder'}</option>
                              <option value="Forward">{isHi ? 'फ़ॉरवर्ड' : 'Forward'}</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {isHi ? 'पसंदीदा पैर' : 'Preferred Foot'}
                            </label>
                            <select
                              value={sp.preferredFoot || ''}
                              onChange={(e) => updateSportField(idx, 'preferredFoot', e.target.value)}
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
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
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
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
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            />
                          </div>
                        </>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {isHi ? 'जर्सी नंबर' : 'Jersey Number'}
                        </label>
                        <input
                          type="text"
                          value={sp.jerseyNumber || ''}
                          onChange={(e) => updateSportField(idx, 'jerseyNumber', e.target.value)}
                          placeholder="e.g., 18"
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {isHi ? 'अनुभव स्तर' : 'Experience Level'}
                        </label>
                        <select
                          value={sp.experienceLevel || ''}
                          onChange={(e) => updateSportField(idx, 'experienceLevel', e.target.value)}
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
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

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-semibold"
              >
                {isHi ? '← पीछे' : '← Back'}
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
              >
                {isHi ? 'आगे: उपलब्धियां (वैकल्पिक) →' : 'Next: Achievements (Optional) →'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: ACHIEVEMENTS WITH MANDATORY PROOF PER ENTRY */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {isHi ? 'उपलब्धियां व प्रमाणपत्र (वैकल्पिक)' : 'Achievements & Certificates (Optional)'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isHi
                    ? 'प्रत्येक जोड़ी गई उपलब्धि के लिए सहायक प्रमाण (प्रमाणपत्र, आधिकारिक स्कोरकार्ड या पुरस्कार पत्र) आवश्यक है और स्वतंत्र रूप से सत्यापित किया जाता है।'
                    : 'Every added achievement requires supporting proof (certificate, official scorecard, or award letter) and is verified independently.'}
                </p>
              </div>
              <button
                type="button"
                onClick={addAchievement}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {isHi ? 'उपलब्धि जोड़ें' : 'Add Achievement'}
              </button>
            </div>

            {achievements.length === 0 ? (
              <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-6 text-center space-y-2">
                <Award className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-sm text-slate-600">
                  {isHi
                    ? 'अभी कोई उपलब्धि नहीं जोड़ी गई है। उपलब्धियां वैकल्पिक हैं और पंजीकरण के बाद भी कभी जोड़ी जा सकती हैं।'
                    : 'No achievements added yet. Achievements are optional and can also be added anytime after registration.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {achievements.map((ach, idx) => (
                  <div
                    key={ach.id || `ach-${idx}`}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800">
                          {isHi ? `उपलब्धि #${idx + 1}` : `Achievement #${idx + 1}`}
                        </span>
                        {ach.verificationStatus && (
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                              ach.verificationStatus === 'VERIFIED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : ach.verificationStatus === 'REJECTED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {ach.verificationStatus.replace(/_/g, ' ')}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setAchievements((prev) => prev.filter((_, i) => i !== idx))}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {isHi ? 'हटाएं' : 'Remove'}
                      </button>
                    </div>

                    {ach.verificationRemarks && (
                      <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                        {isHi ? 'समीक्षक नोट:' : 'Reviewer Note:'} {ach.verificationRemarks}
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {isHi ? 'उपलब्धि स्तर *' : 'Achievement Level *'}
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
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                        >
                          {ACHIEVEMENT_LEVELS.map((lvl) => (
                            <option key={lvl} value={lvl}>
                              {isHi ? ACHIEVEMENT_LEVEL_HI[lvl] || lvl : lvl}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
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
                          placeholder={isHi ? 'जैसे, क्रिकेट' : 'e.g., Cricket'}
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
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
                          placeholder={
                            isHi
                              ? 'जैसे, स्वर्ण पदक — राज्य सब-जूनियर कबड्डी चैंपियनशिप'
                              : 'e.g., Gold Medal — State Sub-Junior Kabaddi Championship'
                          }
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {isHi ? 'टूर्नामेंट / महासंघ' : 'Tournament / Federation'}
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
                          placeholder={isHi ? 'जैसे, राज्य खेल महासंघ' : 'e.g., State Sports Federation'}
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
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
                          placeholder={`e.g., ${new Date().getFullYear()}`}
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {isHi ? 'विवरण (वैकल्पिक)' : 'Description (Optional)'}
                        </label>
                        <textarea
                          rows={2}
                          value={ach.description || ''}
                          onChange={(e) =>
                            setAchievements((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, description: e.target.value } : item
                              )
                            )
                          }
                          placeholder={isHi ? 'मैच प्रदर्शन, पदक या पुरस्कार विवरण लिखें...' : 'Mention match performance, medal, or award details...'}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    {/* Mandatory Proof Upload */}
                    <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs">
                        {ach.proofFileId ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span className="font-semibold text-emerald-800 truncate max-w-[260px]">
                              {isHi ? 'प्रमाण संलग्न: ' : 'Proof Attached: '}
                              {ach.proofFileName || (isHi ? 'दस्तावेज़' : 'Document')}
                            </span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                            <span className="font-semibold text-red-700">
                              {isHi
                                ? 'सहायक प्रमाण आवश्यक (प्रमाणपत्र / स्कोरकार्ड PDF या छवि) *'
                                : 'Supporting Proof Required (Certificate / Scorecard PDF or Image) *'}
                            </span>
                          </>
                        )}
                      </div>

                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingAchIdx === idx
                            ? isHi
                              ? 'अपलोड हो रहा है...'
                              : 'Uploading...'
                            : ach.proofFileId
                              ? isHi
                                ? 'प्रमाण बदलें'
                                : 'Replace Proof'
                              : isHi
                                ? 'प्रमाण अपलोड करें'
                                : 'Upload Proof'}
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp,application/pdf"
                          className="hidden"
                          disabled={uploadingAchIdx === idx}
                          onChange={(e) => handleAchievementProofUpload(idx, e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-semibold"
              >
                {isHi ? '← पीछे' : '← Back'}
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
              >
                {isHi ? 'आगे: पहचान सत्यापन →' : 'Next: Identity Verification →'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: OPTIONAL IDENTITY VERIFICATION + ACADEMY AFFILIATION + SUBMIT */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                    {registrationPolicy.requirePlayerAdminApproval
                      ? isHi
                        ? 'प्लेयर आईडी पंजीकरण (समीक्षा नीति सक्रिय)'
                        : 'Player ID Registration (Admin Review Enabled)'
                      : isHi
                        ? 'तुरंत प्लेयर आईडी पाएं · पहचान सत्यापन वैकल्पिक है'
                        : 'Instant Player ID · Identity Docs Optional'}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {isHi
                      ? 'आप बिना आधार या सरकारी आईडी के भी अपनी प्लेयर आईडी बना सकते हैं। डिजिटल कार्ड पर "Verified ✓" बैज पाने के लिए पहचान दस्तावेज़ जोड़ें।'
                      : 'You can create your official Player ID immediately without Aadhaar or Govt ID. Add an optional ID document anytime to earn the "Verified ✓" badge on your Digital Player Card.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-pressed={includeIdentityDocs}
                onClick={() => setIncludeIdentityDocs((prev) => !prev)}
                className={`min-h-[42px] px-4 py-2 rounded-lg text-xs font-bold border transition-colors shrink-0 ${
                  includeIdentityDocs
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-50'
                }`}
              >
                {includeIdentityDocs
                  ? isHi
                    ? '✓ पहचान दस्तावेज़ जोड़ रहे हैं (बंद करें)'
                    : '✓ Adding Identity Docs (Skip Instead)'
                  : isHi
                    ? '+ Verified ✓ बैज के लिए ID जोड़ें (वैकल्पिक)'
                    : '+ Verify Identity for Verified ✓ Badge (Optional)'}
              </button>
            </div>

            {includeIdentityDocs && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
                <div className="flex items-start gap-3">
                  <Lock className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {isHi ? 'वैकल्पिक पहचान सत्यापन (एन्क्रिप्टेड व सीमित)' : 'Optional Identity Verification (Encrypted & Restricted)'}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {isHi
                        ? 'आधार संख्या AES-256-GCM द्वारा एन्क्रिप्ट की जाती है, तुरंत मास्क होती है और कभी सार्वजनिक नहीं दिखती। दस्तावेज़ केवल अधिकृत MaidanLive समीक्षकों के लिए सीमित हैं।'
                        : 'Aadhaar numbers are encrypted at rest with AES-256-GCM, masked immediately, and never displayed publicly. Verification documents are restricted solely to authorized MaidanLive reviewers.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={verificationMethod === 'AADHAAR'}
                    onClick={() => setVerificationMethod('AADHAAR')}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      verificationMethod === 'AADHAAR'
                        ? 'bg-[#EA580C] text-white border-[#EA580C]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {isHi ? 'आधार सत्यापन' : 'Aadhaar Verification'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={verificationMethod === 'ALTERNATIVE_GOV_ID'}
                    onClick={() => setVerificationMethod('ALTERNATIVE_GOV_ID')}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      verificationMethod === 'ALTERNATIVE_GOV_ID'
                        ? 'bg-[#EA580C] text-white border-[#EA580C]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {isHi ? 'वैकल्पिक सरकारी आईडी' : 'Alternative Government ID'}
                  </button>
                </div>

                {verificationMethod === 'AADHAAR' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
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
                        onChange={(e) => setAadhaarNumber(e.target.value)}
                        placeholder={
                          existingProfile?.identityVerification?.aadhaarMasked || 'XXXX XXXX 1234'
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {isHi ? 'आईडी दस्तावेज़ प्रकार *' : 'ID Document Type *'}
                      </label>
                      <select
                        value={alternativeIdType}
                        onChange={(e) => setAlternativeIdType(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="Passport">{isHi ? 'पासपोर्ट' : 'Passport'}</option>
                        <option value="Driving License">{isHi ? 'ड्राइविंग लाइसेंस' : 'Driving License'}</option>
                        <option value="Voter ID">{isHi ? 'मतदाता पहचान पत्र' : 'Voter ID'}</option>
                        <option value="School / University ID">{isHi ? 'स्कूल / कॉलेज आईडी' : 'School / University ID'}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {isHi ? 'आईडी संदर्भ संख्या *' : 'ID Number Reference *'}
                      </label>
                      <input
                        type="text"
                        value={alternativeIdMasked}
                        onChange={(e) => setAlternativeIdMasked(e.target.value)}
                        placeholder={isHi ? 'अंतिम 4 अंक या संदर्भ' : 'Last 4 digits or ref'}
                        className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                )}

                <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs">
                    <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                    {identityDocFileId || existingProfile?.identityVerification?.hasIdentityDoc ? (
                      <span className="font-semibold text-emerald-700">
                        {isHi ? 'दस्तावेज़ संलग्न: ' : 'Document Attached: '}
                        {identityDocName || existingProfile?.identityVerification?.identityDocName || (isHi ? 'सत्यापित अपलोड' : 'Verified Upload')}
                      </span>
                    ) : (
                      <span className="font-semibold text-slate-700">
                        {isHi
                          ? 'आगे/पीछे का आधार या सरकारी आईडी अपलोड करें (छवि या PDF) *'
                          : 'Upload Front/Back Aadhaar or Govt ID (Image or PDF) *'}
                      </span>
                    )}
                  </div>

                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingIdDoc ? (isHi ? 'अपलोड हो रहा है...' : 'Uploading...') : isHi ? 'आईडी दस्तावेज़ अपलोड करें' : 'Upload ID Document'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp,application/pdf"
                      className="hidden"
                      disabled={uploadingIdDoc}
                      onChange={(e) => handleIdentityDocUpload(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>

                {/* Explicit Consent when submitting identity docs */}
                <label className="flex items-start gap-2.5 text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    {isHi
                      ? 'मैं केवल पहचान सत्यापन बैज जारी करने के लिए MaidanLive द्वारा मेरे पहचान दस्तावेज़ को सुरक्षित रूप से एन्क्रिप्ट कर समीक्षा करने की स्पष्ट सहमति देता हूँ।'
                      : 'I explicitly consent to MaidanLive securely encrypting and reviewing my identity document solely for Identity Verification Badge issuance.'}
                  </span>
                </label>
              </div>
            )}

            {/* Optional Academy Connection Request */}
            {availableAcademies.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      {isHi ? 'स्पोर्ट्स अकादमियों से जुड़ने का अनुरोध करें (वैकल्पिक)' : 'Request Academy Connection (Optional)'}
                    </label>
                    <p className="text-[11px] text-slate-500">
                      {isHi
                        ? 'चयनित अकादमियों को कनेक्शन अनुरोध भेजा जाएगा (अकादमी मालिक की स्वीकृति के बाद लिंक दिखेगा)।'
                        : 'Selected academies receive a connection request and appear on your card once accepted by the academy.'}
                    </p>
                  </div>
                  {registrationPolicy.academyAffiliationMode === 'SINGLE' && (
                    <span className="text-[11px] font-semibold text-amber-700">
                      {isHi ? 'एक समय में अधिकतम 1 अकादमी' : 'Single academy policy active (max 1)'}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={academySearch}
                    onChange={(e) => setAcademySearch(e.target.value)}
                    placeholder={isHi ? 'नाम या शहर से अकादमी खोजें...' : 'Search academy by name, city, or state...'}
                    className="w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto border border-slate-200 rounded-xl p-3">
                  {availableAcademies
                    .filter((ac) => {
                      const q = academySearch.trim().toLowerCase();
                      if (!q) return true;
                      return `${ac.name} ${ac.city} ${ac.state}`.toLowerCase().includes(q);
                    })
                    .map((ac) => {
                      const checked = linkedAcademyIds.includes(ac.id);
                      return (
                        <label
                          key={ac.id}
                          className={`flex items-center gap-2 text-xs text-slate-700 cursor-pointer p-2 rounded-lg border transition-colors ${
                            checked
                              ? 'bg-emerald-50/70 border-emerald-300'
                              : 'border-transparent hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setLinkedAcademyIds((prev) => {
                                if (checked) return prev.filter((id) => id !== ac.id);
                                if (registrationPolicy.academyAffiliationMode === 'SINGLE') {
                                  return [ac.id];
                                }
                                return [...prev, ac.id];
                              })
                            }
                          />
                          <span className="truncate font-medium flex-1">{ac.name}</span>
                          {ac.approvalStatus === 'APPROVED' && (
                            <ShieldCheck
                              className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                              aria-label="Verified Academy"
                            />
                          )}
                          <span className="text-slate-400 shrink-0">({ac.city})</span>
                        </label>
                      );
                    })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-4 py-2.5 rounded-lg bg-slate-100 text-slate-700 text-sm font-semibold"
              >
                {isHi ? '← पीछे' : '← Back'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-6 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-50"
              >
                {submitting
                  ? isHi
                    ? 'सबमिट हो रहा है...'
                    : 'Submitting...'
                  : existingProfile
                    ? isHi
                      ? 'खिलाड़ी प्रोफ़ाइल सहेजें व अपडेट करें'
                      : 'Save & Update Player Profile'
                    : registrationPolicy.requirePlayerAdminApproval
                      ? isHi
                        ? 'सत्यापन के लिए सबमिट करें'
                        : 'Submit for Player ID Review'
                      : isHi
                        ? 'तुरंत प्लेयर आईडी बनाएं'
                        : 'Create My Player ID Now'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

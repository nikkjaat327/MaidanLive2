import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  FileText,
  Lock,
  Plus,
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
import { playerProfileService } from '../../services/players/playerProfileService.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';

const CORE_SPORTS = ['Cricket', 'Kabaddi', 'Football', 'Volleyball'] as const;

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
    Array<{ id: string; name: string; city: string; state: string }>
  >([]);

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

  // Step 4: Identity Verification + Academies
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
    academyService
      .listPublicAcademies({ limit: 50, sort: 'alpha' })
      .then((res) =>
        setAvailableAcademies(
          (res.academies || []).map((a) => ({
            id: a.id,
            name: a.name,
            city: a.city,
            state: a.state,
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
            setVerificationMethod(p.identityVerification.verificationMethod || 'AADHAAR');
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
      .catch((err) => setError(extractApiError(err, 'Unable to load your registration profile.')))
      .finally(() => setLoading(false));
  }, [customerUser]);

  if (!customerUser) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#EA580C] flex items-center justify-center mx-auto">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Sign in to Register as a Player
          </h1>
          <p className="text-sm text-slate-600">
            Create or sign in to your MaidanLive account to apply for your permanent Verified Player ID (`ML-PLY-XXXXXX`).
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="px-5 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-5 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold"
            >
              Create Account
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
      setError(extractApiError(err, 'Unable to upload profile photo.'));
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
      setError(extractApiError(err, 'Unable to upload identity verification document.'));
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
      setError(extractApiError(err, 'Unable to upload achievement proof document.'));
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
    if (!fullName.trim()) return 'Full Name is required.';
    if (!dateOfBirth) return 'Date of Birth is required.';
    if (!mobileNumber.trim() || mobileNumber.trim().length < 8) return 'Valid Mobile Number is required.';
    if (!city.trim() || !stateName.trim() || !country.trim()) {
      return 'City, State, and Country are required.';
    }
    if (isMinor) {
      if (!guardianName.trim() || !guardianMobile.trim() || !guardianConsentAccepted) {
        return 'Players under 18 require Guardian Name, Guardian Mobile, and Guardian Consent.';
      }
    }
    if (sports.length === 0) return 'Select at least one sport.';
    for (let i = 0; i < achievements.length; i += 1) {
      const ach = achievements[i];
      if (!ach.title.trim()) return `Achievement #${i + 1} requires a title.`;
      if (!ach.sportName.trim()) return `Achievement #${i + 1} requires a sport name.`;
      const parsedYear = Number(ach.year);
      if (
        !String(ach.year ?? '').trim() ||
        !Number.isFinite(parsedYear) ||
        parsedYear < 1950 ||
        parsedYear > new Date().getFullYear() + 1
      ) {
        return `Achievement #${i + 1} requires a valid year (1950–${new Date().getFullYear() + 1}).`;
      }
      if (!ach.proofFileId) {
        return `Achievement "${ach.title || `#${i + 1}`}" requires a supporting proof document before submission.`;
      }
    }
    if (!existingProfile) {
      if (verificationMethod === 'AADHAAR') {
        const digits = aadhaarNumber.replace(/[\s-]/g, '');
        if (!/^\d{12}$/.test(digits)) {
          return 'Please enter a valid 12-digit Aadhaar number.';
        }
      } else if (!alternativeIdType.trim() || !alternativeIdMasked.trim()) {
        return 'Alternative Government ID type and number reference are required.';
      }
      if (!identityDocFileId) {
        return 'Please upload your Identity Verification document.';
      }
    } else if (verificationMethod === 'AADHAAR' && aadhaarNumber.trim()) {
      const digits = aadhaarNumber.replace(/[\s-]/g, '');
      if (!/^\d{12}$/.test(digits)) {
        return 'Updated Aadhaar number must be 12 digits.';
      }
    }
    if (!consentAccepted) {
      return 'Please accept the Identity Verification & Data Protection consent to submit.';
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
        linkedAcademyIds,
        identityVerification: {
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
        },
      };

      if (existingProfile) {
        await playerProfileService.updateMyProfile(payload);
        setSuccess(
          existingProfile.approvalStatus === 'APPROVED'
            ? 'Player profile updated cleanly.'
            : 'Player registration updated and submitted for verification.'
        );
      } else {
        await playerProfileService.submitRegistration(payload as any);
        setSuccess(
          'Player registration submitted! Our verification team will review your identity and achievements shortly.'
        );
      }
      window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
      const refreshed = await playerProfileService.getMyProfile();
      if (refreshed.profile) setExistingProfile(refreshed.profile);
      setAadhaarNumber('');
    } catch (err) {
      setError(extractApiError(err, 'Failed to submit player registration.'));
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
            {existingProfile ? 'Manage Player Registration' : 'Register as a Player'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Apply for your permanent Verified MaidanLive Player ID and showcase verified achievements.
          </p>
        </div>

        {existingProfile?.approvalStatus === 'APPROVED' && (
          <Link
            to="/my-player-id"
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" />
            View My Player ID ({existingProfile.uniquePlayerId})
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
              Registration Status: {existingProfile.approvalStatus.replace(/_/g, ' ')}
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
              Reviewer Note:{' '}
              {existingProfile.rejectionReason ||
                existingProfile.infoRequestReason ||
                existingProfile.adminRemarks}
            </p>
          )}
        </div>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {/* Stepper Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { id: 1 as const, label: '1. Basic Info' },
          { id: 2 as const, label: '2. Sports' },
          { id: 3 as const, label: '3. Achievements' },
          { id: 4 as const, label: '4. Identity & Submit' },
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
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{uploadingPhoto ? 'Uploading Photo...' : 'Upload Profile Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploadingPhoto}
                    onChange={(e) => handlePhotoUpload(e.target.files?.[0] || null)}
                  />
                </label>
                <p className="text-xs text-slate-500">JPG, PNG, or WebP up to 5 MB. Shown on your public Player ID.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder="e.g., Rohit Verma"
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth *</label>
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
                    Age: {ageYears} years {isMinor ? '· Minor Protection Active' : ''}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g., player@example.com"
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                  placeholder="e.g., Jaipur"
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  required
                  placeholder="e.g., Rajasthan"
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Country *</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  required
                  placeholder="e.g., India"
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Address (Private / Optional)</label>
                <input
                  type="text"
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  placeholder="House no., street, locality"
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Contact (Optional)</label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Name & Phone"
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
                      Minor Protection &amp; Parent/Guardian Consent Required
                    </h3>
                    <p className="text-xs text-sky-800 mt-0.5">
                      Because you are under 18, phone number, email, and address are strictly hidden from public profiles and share cards.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-sky-900 mb-1">Guardian Name *</label>
                    <input
                      type="text"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder="Parent or guardian name"
                      className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-sky-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-sky-900 mb-1">Guardian Mobile *</label>
                    <input
                      type="tel"
                      value={guardianMobile}
                      onChange={(e) => setGuardianMobile(e.target.value)}
                      placeholder="+91 9876543210"
                      className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-sky-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-sky-900 mb-1">Relationship</label>
                    <input
                      type="text"
                      value={guardianRelation}
                      onChange={(e) => setGuardianRelation(e.target.value)}
                      placeholder="Parent / Legal Guardian"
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
                    I confirm parent/legal guardian consent for registering this minor athlete on MaidanLive and verifying identity documents.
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
                Next: Multi-Sport Details →
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: MULTI-SPORT SELECTION */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Select Your Sports (Multi-Sport Supported)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pick one or more sports and configure your role, style, or jersey number per sport.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {CORE_SPORTS.map((sp) => {
                const active = sports.some((s) => s.sportName.toLowerCase() === sp.toLowerCase());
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
                    {active ? `✓ ${sp}` : `+ ${sp}`}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 max-w-sm">
              <input
                type="text"
                value={customSportInput}
                onChange={(e) => setCustomSportInput(e.target.value)}
                placeholder="Add another sport (e.g., Badminton)..."
                className="flex-1 min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={addCustomSport}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold whitespace-nowrap"
              >
                + Add Sport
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
                      <h3 className="font-display font-bold text-slate-900">{sp.sportName} Profile</h3>
                      {sports.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setSports((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-xs font-semibold text-red-600 hover:text-red-700"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {lower === 'cricket' ? (
                        <>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Playing Role</label>
                            <select
                              value={sp.playingRole || ''}
                              onChange={(e) => updateSportField(idx, 'playingRole', e.target.value)}
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            >
                              <option value="">Select Role</option>
                              <option value="Batsman">Batsman</option>
                              <option value="Bowler">Bowler</option>
                              <option value="All-Rounder">All-Rounder</option>
                              <option value="Wicket Keeper">Wicket Keeper</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Batting Style</label>
                            <input
                              type="text"
                              value={sp.battingStyle || ''}
                              onChange={(e) => updateSportField(idx, 'battingStyle', e.target.value)}
                              placeholder="Right-hand / Left-hand"
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Bowling Style</label>
                            <input
                              type="text"
                              value={sp.bowlingStyle || ''}
                              onChange={(e) => updateSportField(idx, 'bowlingStyle', e.target.value)}
                              placeholder="Right-arm Fast / Off-spin"
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Position</label>
                            <input
                              type="text"
                              value={sp.playingPosition || ''}
                              onChange={(e) => updateSportField(idx, 'playingPosition', e.target.value)}
                              placeholder="Opener / Finisher"
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            />
                          </div>
                        </>
                      ) : lower === 'kabaddi' ? (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Playing Position</label>
                          <select
                            value={sp.playingPosition || ''}
                            onChange={(e) => updateSportField(idx, 'playingPosition', e.target.value)}
                            className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                          >
                            <option value="">Select Position</option>
                            <option value="Raider">Raider</option>
                            <option value="Defender">Defender</option>
                            <option value="All-Rounder">All-Rounder</option>
                            <option value="Left Corner">Left Corner</option>
                            <option value="Right Corner">Right Corner</option>
                          </select>
                        </div>
                      ) : lower === 'football' ? (
                        <>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Playing Position</label>
                            <select
                              value={sp.playingPosition || ''}
                              onChange={(e) => updateSportField(idx, 'playingPosition', e.target.value)}
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            >
                              <option value="">Select Position</option>
                              <option value="Goalkeeper">Goalkeeper</option>
                              <option value="Defender">Defender</option>
                              <option value="Midfielder">Midfielder</option>
                              <option value="Forward">Forward</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Foot</label>
                            <select
                              value={sp.preferredFoot || ''}
                              onChange={(e) => updateSportField(idx, 'preferredFoot', e.target.value)}
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            >
                              <option value="">Select Foot</option>
                              <option value="Right">Right</option>
                              <option value="Left">Left</option>
                              <option value="Both">Both</option>
                            </select>
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Role / Position</label>
                            <input
                              type="text"
                              value={sp.playingPosition || ''}
                              onChange={(e) => updateSportField(idx, 'playingPosition', e.target.value)}
                              placeholder={lower === 'volleyball' ? 'Setter / Outside Hitter / Libero' : 'Primary Role'}
                              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            />
                          </div>
                        </>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Jersey Number</label>
                        <input
                          type="text"
                          value={sp.jerseyNumber || ''}
                          onChange={(e) => updateSportField(idx, 'jerseyNumber', e.target.value)}
                          placeholder="e.g., 18"
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Experience Level</label>
                        <select
                          value={sp.experienceLevel || ''}
                          onChange={(e) => updateSportField(idx, 'experienceLevel', e.target.value)}
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                        >
                          <option value="">Select Level</option>
                          <option value="Beginner">Beginner</option>
                          <option value="Club / District">Club / District</option>
                          <option value="State Level">State Level</option>
                          <option value="National / Pro">National / Pro</option>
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
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
              >
                Next: Achievements (Optional) →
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
                  Achievements &amp; Certificates (Optional)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Every added achievement requires supporting proof (certificate, official scorecard, or award letter) and is verified independently.
                </p>
              </div>
              <button
                type="button"
                onClick={addAchievement}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add Achievement
              </button>
            </div>

            {achievements.length === 0 ? (
              <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-6 text-center space-y-2">
                <Award className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-sm text-slate-600">
                  No achievements added yet. Achievements are optional and can also be added anytime after registration.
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
                        <span className="text-xs font-bold text-slate-800">Achievement #{idx + 1}</span>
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
                        Remove
                      </button>
                    </div>

                    {ach.verificationRemarks && (
                      <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                        Reviewer Note: {ach.verificationRemarks}
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Achievement Level *</label>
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
                              {lvl}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Sport *</label>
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
                          placeholder="e.g., Cricket"
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Achievement Title *</label>
                        <input
                          type="text"
                          value={ach.title}
                          onChange={(e) =>
                            setAchievements((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                            )
                          }
                          placeholder="e.g., Gold Medal — State Sub-Junior Kabaddi Championship"
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Tournament / Federation</label>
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
                          placeholder="e.g., State Sports Federation"
                          className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Year *</label>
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
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Description (Optional)</label>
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
                          placeholder="Mention match performance, medal, or award details..."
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
                              Proof Attached: {ach.proofFileName || 'Document'}
                            </span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                            <span className="font-semibold text-red-700">
                              Supporting Proof Required (Certificate / Scorecard PDF or Image) *
                            </span>
                          </>
                        )}
                      </div>

                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingAchIdx === idx
                            ? 'Uploading...'
                            : ach.proofFileId
                            ? 'Replace Proof'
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
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
              >
                Next: Identity Verification →
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: IDENTITY VERIFICATION + ACADEMY AFFILIATION + SUBMIT */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Mandatory Identity Verification (Encrypted &amp; Restricted)
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Aadhaar numbers are encrypted at rest with AES-256-GCM, masked immediately, and never displayed publicly. Verification documents are restricted solely to authorized MaidanLive reviewers.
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
                  Aadhaar Verification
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
                  Alternative Government ID
                </button>
              </div>

              {verificationMethod === 'AADHAAR' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      12-Digit Aadhaar Number {existingProfile ? '(Leave blank to keep existing)' : '*'}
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
                    <label className="block text-xs font-semibold text-slate-700 mb-1">ID Document Type *</label>
                    <select
                      value={alternativeIdType}
                      onChange={(e) => setAlternativeIdType(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="Passport">Passport</option>
                      <option value="Driving License">Driving License</option>
                      <option value="Voter ID">Voter ID</option>
                      <option value="School / University ID">School / University ID</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">ID Number Reference *</label>
                    <input
                      type="text"
                      value={alternativeIdMasked}
                      onChange={(e) => setAlternativeIdMasked(e.target.value)}
                      placeholder="Last 4 digits or ref"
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
                      Document Attached: {identityDocName || existingProfile?.identityVerification?.identityDocName || 'Verified Upload'}
                    </span>
                  ) : (
                    <span className="font-semibold text-slate-700">
                      Upload Front/Back Aadhaar or Govt ID (Image or PDF) *
                    </span>
                  )}
                </div>

                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingIdDoc ? 'Uploading...' : 'Upload ID Document'}</span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp,application/pdf"
                    className="hidden"
                    disabled={uploadingIdDoc}
                    onChange={(e) => handleIdentityDocUpload(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>

            {/* Optional Academy Affiliation */}
            {availableAcademies.length > 0 && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Link to Sports Academies (Optional)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto border border-slate-200 rounded-xl p-3">
                  {availableAcademies.map((ac) => {
                    const checked = linkedAcademyIds.includes(ac.id);
                    return (
                      <label
                        key={ac.id}
                        className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer p-1.5 rounded hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setLinkedAcademyIds((prev) =>
                              checked ? prev.filter((id) => id !== ac.id) : [...prev, ac.id]
                            )
                          }
                        />
                        <span className="truncate font-medium">{ac.name}</span>
                        <span className="text-slate-400 shrink-0">({ac.city})</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Explicit Consent */}
            <label className="flex items-start gap-2.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I explicitly consent to MaidanLive securely encrypting and reviewing my identity document and sports achievement proofs solely for Player Verification &amp; Player ID issuance.
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-4 py-2.5 rounded-lg bg-slate-100 text-slate-700 text-sm font-semibold"
              >
                ← Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-6 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-50"
              >
                {submitting
                  ? 'Submitting...'
                  : existingProfile
                  ? 'Save & Update Player Profile'
                  : 'Submit Player Registration'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

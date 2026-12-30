import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useFormRouteGuard } from '../../src/utils/formManager';
import { useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FileText,
  IdCard,
  Info,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Shield,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import {
  AchievementLevel,
  MyPlayerProfileData,
  PlayerRegistrationAchievementInput,
  PlayerRegistrationPolicy,
  PlayerRegistrationSportInput,
  playersApi,
} from '../../src/services/playersApi';
import { extractApiError } from '../../src/api/client';
import { COLORS } from '../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../src/theme/themedPalette';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';
import { ImageCropUploadButtons } from '../../src/components/common/ImageCropUploadButton';

const CORE_SPORTS = ['Cricket', 'Kabaddi', 'Football', 'Volleyball'] as const;

const GENDERS: Array<'Male' | 'Female' | 'Other' | 'Prefer not to say'> = [
  'Male',
  'Female',
  'Other',
  'Prefer not to say',
];

const CRICKET_ROLES = ['Batsman', 'Bowler', 'All-Rounder', 'Wicket Keeper'];
const KABADDI_POSITIONS = ['Raider', 'Defender', 'All-Rounder', 'Left Corner', 'Right Corner'];
const FOOTBALL_POSITIONS = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'];
const FOOTBALL_FEET = ['Right', 'Left', 'Both'];
const EXPERIENCE_LEVELS = ['Beginner', 'Club / District', 'State Level', 'National / Pro'];
const ALT_ID_TYPES = ['Passport', 'Driving License', 'Voter ID', 'School / University ID'];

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
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobStr.trim())) return null;
  const dob = new Date(`${dobStr.trim()}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
}

function sanitizeSafeInternalPath(raw?: string | string[] | null): string | null {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('://')) {
    return null;
  }
  return trimmed;
}

function draftKey(userId: string) {
  return `maidanlive_draft_player_${userId.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
}

export default function PlayerRegistrationScreen() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { tr } = useLanguage();
  const { user } = useAuth();
  useFormRouteGuard();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ step?: string; next?: string }>();
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);

  const safeNextPath = useMemo(() => sanitizeSafeInternalPath(params.next), [params.next]);

  const [step, setStep] = useState<1 | 2 | 3>(() => {
    const n = Number(params.step);
    if (n === 2) return 2;
    if (n === 3 || n === 4) return 3;
    return 1;
  });

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savingStep, setSavingStep] = useState(false);
  const [removingPhoto, setRemovingPhoto] = useState(false);
  const [deletingIdDoc, setDeletingIdDoc] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false);
  const [draftHydrated, setDraftHydrated] = useState(false);

  const [existingProfile, setExistingProfile] = useState<MyPlayerProfileData | null>(null);
  const [policy, setPolicy] = useState<PlayerRegistrationPolicy>({
    requirePlayerAdminApproval: false,
    academyAffiliationMode: 'MULTIPLE',
    identityVerificationOptional: true,
  });

  // Step 1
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

  // Step 2
  const [sports, setSports] = useState<PlayerRegistrationSportInput[]>([
    {
      sportName: 'Cricket',
      playingRole: 'All-Rounder',
      battingStyle: 'Right-hand',
      bowlingStyle: 'Right-arm Medium',
      jerseyNumber: '',
    },
  ]);
  const [customSportInput, setCustomSportInput] = useState('');

  // Step 3
  const [achievements, setAchievements] = useState<PlayerRegistrationAchievementInput[]>([]);
  const [expandedAchIdx, setExpandedAchIdx] = useState<number | null>(null);
  const [levelPickerIdx, setLevelPickerIdx] = useState<number | null>(null);

  const [includeIdentityDocs, setIncludeIdentityDocs] = useState(false);
  const [verificationMethod, setVerificationMethod] = useState<'AADHAAR' | 'ALTERNATIVE_GOV_ID'>(
    'AADHAAR'
  );
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [alternativeIdType, setAlternativeIdType] = useState('Passport');
  const [alternativeIdMasked, setAlternativeIdMasked] = useState('');
  const [identityDocName, setIdentityDocName] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  const ageYears = useMemo(() => computeAge(dateOfBirth), [dateOfBirth]);
  const isMinor = ageYears !== null && ageYears < 18;

  const loadData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const [polRes, profileRes] = await Promise.allSettled([
        playersApi.getRegistrationPolicy(),
        playersApi.getMyProfile(),
      ]);
      if (polRes.status === 'fulfilled' && polRes.value) {
        setPolicy(polRes.value);
      }
      if (profileRes.status === 'rejected') {
        throw profileRes.reason;
      }
      const data = profileRes.value;
      if (data.profile) {
        const p = data.profile;
        setExistingProfile(p);
        setFullName(p.fullName || user.name || '');
        setProfilePhotoUrl(p.profilePhotoUrl || '');
        setProfilePhotoFileId(p.profilePhotoFileId || null);
        setDateOfBirth(p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : '');
        setGender(p.gender || 'Male');
        setMobileNumber(p.mobileNumber || '');
        setEmail(p.email || user.email || '');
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
        if (data.sports.length > 0) setSports(data.sports);
        if (data.achievements.length > 0) setAchievements(data.achievements);
        if (p.identityVerification) {
          const hasDocs =
            p.identityVerification.verificationMethod !== 'NONE' &&
            Boolean(
              p.identityVerification.hasIdentityDoc ||
                p.identityVerification.aadhaarMasked ||
                p.identityVerification.alternativeIdMasked
            );
          setIncludeIdentityDocs(hasDocs);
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
        setDraftHydrated(true);
      } else {
        setExistingProfile(null);
        setFullName(user.name || '');
        setEmail(user.email || '');
        // Try restoring local draft for new registrations
        try {
          const raw = await SecureStore.getItemAsync(draftKey(user.id));
          if (raw) {
            const d = JSON.parse(raw);
            if (d && typeof d === 'object') {
              if (d.step === 2 || d.step === 3) setStep(d.step);
              if (d.fullName) setFullName(d.fullName);
              if (d.dateOfBirth) setDateOfBirth(d.dateOfBirth);
              if (GENDERS.includes(d.gender)) setGender(d.gender);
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
              if (d.verificationMethod === 'AADHAAR' || d.verificationMethod === 'ALTERNATIVE_GOV_ID') {
                setVerificationMethod(d.verificationMethod);
              }
              if (d.alternativeIdType) setAlternativeIdType(d.alternativeIdType);
              if (d.alternativeIdMasked) setAlternativeIdMasked(d.alternativeIdMasked);
              setHasRestoredDraft(true);
            }
          }
        } catch {
          // Ignore draft read errors
        } finally {
          setDraftHydrated(true);
        }
      }
    } catch (err) {
      setLoadError(extractApiError(err, 'Unable to load your registration profile.'));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Persist draft for new registrations (excluding sensitive Aadhaar digits)
  useEffect(() => {
    if (!user?.id || loading || existingProfile || !draftHydrated) return;
    const timer = setTimeout(() => {
      const payload = {
        step,
        fullName,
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
        verificationMethod,
        alternativeIdType,
        alternativeIdMasked,
      };
      void SecureStore.setItemAsync(draftKey(user.id), JSON.stringify(payload)).catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, [
    user?.id,
    loading,
    existingProfile,
    draftHydrated,
    step,
    fullName,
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
    verificationMethod,
    alternativeIdType,
    alternativeIdMasked,
  ]);

  const clearDraft = async () => {
    if (!user?.id) return;
    setHasRestoredDraft(false);
    await SecureStore.deleteItemAsync(draftKey(user.id)).catch(() => {});
  };

  const scrollToTop = () => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const syncCaches = async (nextProfile?: MyPlayerProfileData | null) => {
    if (nextProfile) setExistingProfile(nextProfile);
    await queryClient.invalidateQueries({ queryKey: ['players'] });
  };

  const handleRemoveSavedPhoto = async () => {
    setProfilePhotoUrl('');
    setProfilePhotoFileId(null);
    if (!existingProfile) {
      setSuccess('Profile photo cleared from draft.');
      return;
    }
    setRemovingPhoto(true);
    setError(null);
    setSuccess(null);
    try {
      const saved = await playersApi.updateMyPhoto({
        profilePhotoUrl: '',
        profilePhotoFileId: null,
      });
      await syncCaches(saved.profile);
      setSuccess('Profile photo removed and saved.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to remove saved photo.'));
    } finally {
      setRemovingPhoto(false);
    }
  };

  const handleDeleteIdentityDoc = async () => {
    if (!existingProfile?.identityVerification?.hasIdentityDoc) {
      setIdentityDocName('');
      return;
    }
    setDeletingIdDoc(true);
    setError(null);
    setSuccess(null);
    try {
      await playersApi.requestIdentityDeletion();
      setIdentityDocName('');
      setIncludeIdentityDocs(false);
      setConsentAccepted(false);
      const refreshed = await playersApi.getMyProfile();
      if (refreshed.profile) setExistingProfile(refreshed.profile);
      await syncCaches(refreshed.profile);
      setSuccess(
        'Identity document removed. Upload a new ID document on the web app to qualify for the verification badge.'
      );
    } catch (err) {
      setError(extractApiError(err, 'Unable to remove identity document.'));
    } finally {
      setDeletingIdDoc(false);
    }
  };

  const buildPayload = (intermediateStep = false) => {
    const isValidAch = (ach: PlayerRegistrationAchievementInput) => {
      const yr = Number(ach.year);
      return (
        Boolean(ach.title?.trim()) &&
        Boolean(ach.sportName?.trim()) &&
        Number.isInteger(yr) &&
        yr >= 1950 &&
        yr <= new Date().getFullYear() + 1 &&
        Boolean(ach.proofFileId)
      );
    };

    const finalAchievements = (
      intermediateStep
        ? achievements.filter((a) => Boolean(a.id && a.proofFileId) || isValidAch(a))
        : achievements
    ).map((a) => ({ ...a, year: Number(a.year) }));

    const existingIdMethod = existingProfile?.identityVerification?.verificationMethod;
    const hasExistingIdDoc = Boolean(existingProfile?.identityVerification?.hasIdentityDoc);

    const submittingIdentity = intermediateStep
      ? hasExistingIdDoc
      : Boolean(includeIdentityDocs || aadhaarNumber.trim() || alternativeIdMasked.trim());

    const identityVerification = intermediateStep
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
                    existingProfile?.identityVerification?.alternativeIdMasked ||
                    alternativeIdMasked,
                }
              : {}),
            identityDocFileId: 'KEEP_EXISTING',
            consentAccepted: Boolean(
              existingProfile?.identityVerification?.consentAccepted ?? consentAccepted
            ),
          }
        : { verificationMethod: 'NONE' as const, consentAccepted: false }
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
          identityDocFileId: hasExistingIdDoc ? 'KEEP_EXISTING' : '',
          consentAccepted,
        }
      : { verificationMethod: 'NONE' as const, consentAccepted: false };

    return {
      fullName: fullName.trim(),
      profilePhotoUrl,
      profilePhotoFileId,
      dateOfBirth: dateOfBirth.trim(),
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
      achievements: finalAchievements,
      linkedAcademyIds: [],
      identityVerification,
    };
  };

  const validateStep1 = (): string | null => {
    if (!fullName.trim()) return 'Full Name is required.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth.trim())) {
      return 'Date of Birth must be in YYYY-MM-DD format.';
    }
    if (ageYears === null) return 'Please enter a valid Date of Birth.';
    if (!mobileNumber.trim() || mobileNumber.trim().length < 8) {
      return 'Valid Mobile Number is required.';
    }
    if (!city.trim() || !stateName.trim() || !country.trim()) {
      return 'City, State, and Country are required.';
    }
    if (isMinor) {
      if (!guardianName.trim() || !guardianMobile.trim() || !guardianConsentAccepted) {
        return 'Players under 18 require Guardian Name, Guardian Mobile, and Guardian Consent.';
      }
    }
    return null;
  };

  const validateAll = (): string | null => {
    const err1 = validateStep1();
    if (err1) return err1;
    if (sports.length === 0) return 'Select at least one sport.';
    const maxYear = new Date().getFullYear() + 1;
    for (let i = 0; i < achievements.length; i += 1) {
      const ach = achievements[i];
      if (!ach.title.trim()) return `Achievement #${i + 1} requires a title.`;
      if (!ach.sportName.trim()) return `Achievement #${i + 1} requires a sport name.`;
      const yr = Number(ach.year);
      if (!String(ach.year ?? '').trim() || !Number.isFinite(yr) || yr < 1950 || yr > maxYear) {
        return `Achievement #${i + 1} requires a valid year (1950–${maxYear}).`;
      }
      if (!ach.proofFileId) {
        return `Achievement "${ach.title || `#${i + 1}`}" needs a supporting certificate file. Remove it or upload proof from the web app before submitting.`;
      }
    }
    const hasExistingIdentity = Boolean(
      existingProfile?.identityVerification?.verificationMethod !== 'NONE' &&
        (existingProfile?.identityVerification?.hasIdentityDoc ||
          existingProfile?.identityVerification?.aadhaarMasked ||
          existingProfile?.identityVerification?.alternativeIdMasked)
    );
    const submittingIdentity = Boolean(
      includeIdentityDocs || aadhaarNumber.trim() || alternativeIdMasked.trim()
    );
    if (submittingIdentity) {
      if (!hasExistingIdentity) {
        return 'To submit new ID verification documents, please upload the document file from the MaidanLive web app. You can leave this blank and create your Player ID now.';
      }
      if (verificationMethod === 'AADHAAR' && aadhaarNumber.trim()) {
        const digits = aadhaarNumber.replace(/[\s-]/g, '');
        if (!/^\d{12}$/.test(digits)) return 'Updated Aadhaar number must be 12 digits.';
      }
      if (!consentAccepted) {
        return 'Please accept the Identity Verification & Data Protection consent to submit.';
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
        scrollToTop();
        return;
      }
    } else if (step === 2) {
      if (sports.length === 0) {
        setError('Select at least one sport.');
        return;
      }
      if (existingProfile) {
        const err1 = validateStep1();
        if (err1) {
          setError(err1);
          setStep(1);
          scrollToTop();
          return;
        }
      }
    }

    const nextStep: 1 | 2 | 3 = step === 1 ? 2 : 3;
    if (existingProfile) {
      setSavingStep(true);
      try {
        const res = await playersApi.updateMyProfile(buildPayload(true));
        await syncCaches(res.profile);
        setSuccess('Details saved successfully.');
        setStep(nextStep);
        scrollToTop();
      } catch (err) {
        setError(extractApiError(err, 'Failed to save details. Please try again.'));
        scrollToTop();
      } finally {
        setSavingStep(false);
      }
      return;
    }

    setSuccess('Details saved to draft.');
    setStep(nextStep);
    scrollToTop();
  };

  const handleSubmit = async () => {
    setError(null);
    setSuccess(null);
    const validationErr = validateAll();
    if (validationErr) {
      setError(validationErr);
      scrollToTop();
      return;
    }
    setSubmitting(true);
    try {
      const payload = buildPayload(false);
      let issuedNow = false;
      if (existingProfile) {
        const res = await playersApi.updateMyProfile(payload);
        issuedNow = Boolean(
          res.profile?.approvalStatus === 'APPROVED' && res.profile?.uniquePlayerId
        );
        if (res.achievements) setAchievements(res.achievements);
        setSuccess(
          existingProfile.approvalStatus === 'APPROVED'
            ? 'Player profile updated cleanly.'
            : 'Player registration updated and submitted for verification.'
        );
      } else {
        const created = await playersApi.submitRegistration(payload);
        await clearDraft();
        issuedNow = Boolean(created.profile?.uniquePlayerId);
        setSuccess(
          created.profile?.uniquePlayerId
            ? `Player ID issued! Your MaidanLive Player ID (${created.profile.uniquePlayerId}) is now active.`
            : 'Player registration submitted! Our team will review it shortly.'
        );
      }
      await syncCaches();
      const refreshed = await playersApi.getMyProfile();
      if (refreshed.profile) setExistingProfile(refreshed.profile);
      setAadhaarNumber('');
      scrollToTop();

      if (
        safeNextPath &&
        (issuedNow ||
          (refreshed.profile?.approvalStatus === 'APPROVED' && refreshed.profile?.uniquePlayerId))
      ) {
        setTimeout(() => {
          router.replace(safeNextPath as any);
        }, 700);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to submit player registration.'));
      scrollToTop();
    } finally {
      setSubmitting(false);
    }
  };

  const toggleCoreSport = (sportName: string) => {
    setSports((prev) => {
      const exists = prev.some((s) => s.sportName.toLowerCase() === sportName.toLowerCase());
      if (exists) {
        if (prev.length === 1) return prev;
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

  const updateSportField = (
    index: number,
    field: keyof PlayerRegistrationSportInput,
    value: string
  ) => {
    setSports((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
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

  const hasIdDocReady = Boolean(
    existingProfile?.identityVerification?.verificationMethod !== 'NONE' &&
      (existingProfile?.identityVerification?.hasIdentityDoc ||
        Boolean(existingProfile?.identityVerification?.identityDocName))
  );
  const hasCertReady = achievements.some((a) => Boolean(a.proofFileId));

  // Guest state
  if (!user) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen options={{ title: tr('Player Registration', 'खिलाड़ी पंजीकरण') }} />
        <View style={styles.centerBox}>
          <View style={styles.guestIconWrap}>
            <UserPlus size={28} color={COLORS.brand} />
          </View>
          <Text style={styles.guestTitle}>{tr('Sign in to Register as a Player', 'खिलाड़ी के रूप में रजिस्टर करने के लिए साइन इन करें')}</Text>
          <Text style={styles.guestDesc}>
            {tr(
              'Create or sign in to your MaidanLive account to get your permanent Verified Player ID (MLP-XXXXXXX).',
              'अपनी स्थायी वेरिफाइड प्लेयर ID (MLP-XXXXXXX) पाने के लिए साइन इन या खाता बनाएं।'
            )}
          </Text>
          <View style={styles.guestActions}>
            <Pressable style={styles.primaryBtn} onPress={() => router.push('/login')}>
              <Text style={styles.primaryBtnText}>{tr('Sign In', 'साइन इन')}</Text>
            </Pressable>
            <Pressable style={styles.secondaryBtn} onPress={() => router.push('/register')}>
              <Text style={styles.secondaryBtnText}>{tr('Create Account', 'खाता बनाएं')}</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen options={{ title: tr('Player Registration', 'खिलाड़ी पंजीकरण') }} />
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.brand} />
          <Text style={styles.mutedText}>{tr('Loading registration profile…', 'पंजीकरण प्रोफ़ाइल लोड हो रही है…')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (loadError && !existingProfile && !fullName) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen options={{ title: tr('Player Registration', 'खिलाड़ी पंजीकरण') }} />
        <View style={styles.centerBox}>
          <AlertTriangle size={34} color={COLORS.brand} />
          <Text style={styles.guestTitle}>{tr('Unable to load profile', 'प्रोफ़ाइल लोड नहीं हो सकी')}</Text>
          <Text style={styles.guestDesc}>{loadError}</Text>
          <Pressable style={styles.primaryBtn} onPress={() => void loadData()}>
            <RefreshCw size={15} color={COLORS.white} />
            <Text style={styles.primaryBtnText}>{tr('Retry', 'पुनः प्रयास करें')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: existingProfile
            ? tr('Manage Player ID', 'प्लेयर ID प्रबंधित करें')
            : tr('Player Registration', 'खिलाड़ी पंजीकरण'),
        }}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Status Card */}
          <View style={styles.headerBlock}>
            <Text style={styles.pageTitle}>
              {existingProfile
                ? tr('Manage Player Registration', 'खिलाड़ी पंजीकरण प्रबंधित करें')
                : tr('Register as a Player', 'खिलाड़ी के रूप में रजिस्टर करें')}
            </Text>
            <Text style={styles.pageSub}>
              {tr(
                'Apply for your permanent Player ID and showcase your verified sports profile.',
                'अपनी स्थायी प्लेयर ID के लिए आवेदन करें और अपनी वेरिफाइड स्पोर्ट्स प्रोफ़ाइल दिखाएं।'
              )}
            </Text>

            {existingProfile ? (
              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusPill,
                    existingProfile.approvalStatus === 'APPROVED'
                      ? styles.statusOk
                      : existingProfile.approvalStatus === 'REJECTED'
                      ? styles.statusErr
                      : styles.statusWarn,
                  ]}
                >
                  <CheckCircle2
                    size={13}
                    color={
                      existingProfile.approvalStatus === 'APPROVED'
                        ? COLORS.emerald
                        : existingProfile.approvalStatus === 'REJECTED'
                        ? COLORS.live
                        : COLORS.amber
                    }
                  />
                  <Text
                    style={[
                      styles.statusPillText,
                      existingProfile.approvalStatus === 'APPROVED'
                        ? { color: COLORS.emerald }
                        : existingProfile.approvalStatus === 'REJECTED'
                        ? { color: COLORS.live }
                        : { color: COLORS.amber },
                    ]}
                  >
                    {existingProfile.approvalStatus.replace(/_/g, ' ')}
                  </Text>
                </View>

                {existingProfile.uniquePlayerId ? (
                  <View style={styles.idCodePill}>
                    <IdCard size={13} color={COLORS.textPrimary} />
                    <Text style={styles.idCodeText}>{existingProfile.uniquePlayerId}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>

          {/* Reviewer Remarks */}
          {existingProfile &&
          (existingProfile.adminRemarks ||
            existingProfile.rejectionReason ||
            existingProfile.infoRequestReason) ? (
            <View style={styles.remarkBanner}>
              <Text style={styles.remarkTitle}>Reviewer Note</Text>
              <Text style={styles.remarkBody}>
                {existingProfile.rejectionReason ||
                  existingProfile.infoRequestReason ||
                  existingProfile.adminRemarks}
              </Text>
            </View>
          ) : null}

          {/* Error / Success Banners */}
          {error ? (
            <Pressable style={styles.errorBanner} onPress={() => setError(null)}>
              <AlertTriangle size={15} color={COLORS.live} />
              <Text style={styles.errorBannerText}>{error}</Text>
              <X size={14} color={COLORS.live} />
            </Pressable>
          ) : null}
          {success ? (
            <Pressable style={styles.successBanner} onPress={() => setSuccess(null)}>
              <CheckCircle2 size={15} color={COLORS.emerald} />
              <Text style={styles.successBannerText}>{success}</Text>
              <X size={14} color={COLORS.emerald} />
            </Pressable>
          ) : null}

          {/* Restored Draft Notice */}
          {hasRestoredDraft && !existingProfile ? (
            <View style={styles.draftBanner}>
              <Text style={styles.draftText}>Saved registration draft restored.</Text>
              <View style={styles.draftBtns}>
                <Pressable
                  style={styles.draftBtn}
                  onPress={() => setHasRestoredDraft(false)}
                >
                  <Text style={styles.draftBtnText}>Keep</Text>
                </Pressable>
                <Pressable
                  style={[styles.draftBtn, styles.draftDiscardBtn]}
                  onPress={() => {
                    void clearDraft();
                    setFullName(user.name || '');
                    setDateOfBirth('');
                    setMobileNumber('');
                    setCity('');
                    setStateName('');
                    setFullAddress('');
                    setEmergencyContact('');
                    setAchievements([]);
                    setStep(1);
                  }}
                >
                  <Text style={[styles.draftBtnText, { color: COLORS.live }]}>Discard</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* Stepper */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stepperRow}
          >
            {(
              [
                { id: 1 as const, label: tr('1. Basic Info', '1. बुनियादी जानकारी') },
                { id: 2 as const, label: tr('2. Sports', '2. खेल') },
                { id: 3 as const, label: tr('3. Verify & Submit', '3. वेरिफाई और सबमिट') },
              ] as const
            ).map((item) => {
              const active = step === item.id;
              const completed = Boolean(existingProfile && !active) || item.id < step;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setStep(item.id)}
                  style={[styles.stepPill, active && styles.stepPillActive]}
                >
                  {completed && !active ? (
                    <Check size={13} color={COLORS.emerald} />
                  ) : null}
                  <Text style={[styles.stepPillText, active && styles.stepPillTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* STEP 1 */}
          {step === 1 ? (
            <View style={styles.card}>
              <View style={styles.avatarRow}>
                <TeamAvatar name={fullName || user.name || 'P'} logoUrl={profilePhotoUrl} size={60} />
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.fieldLabel}>Profile Photo</Text>
                  <Text style={styles.hintText}>
                    {profilePhotoUrl
                      ? 'Your Player ID photo is active. Upload a new one anytime and crop it to fit.'
                      : 'Optional. Choose from gallery or camera — you can crop before uploading.'}
                  </Text>
                  <ImageCropUploadButtons
                    aspect={[1, 1]}
                    target="PLAYER_AVATAR"
                    compact
                    onUploaded={async (uploaded) => {
                      setProfilePhotoUrl(uploaded.url);
                      setProfilePhotoFileId(uploaded.fileId || uploaded.id || null);
                    }}
                  />
                  {profilePhotoUrl ? (
                    <Pressable
                      onPress={() => void handleRemoveSavedPhoto()}
                      disabled={removingPhoto}
                      style={[styles.dangerOutlineBtn, removingPhoto && { opacity: 0.6 }]}
                    >
                      <Trash2 size={13} color={COLORS.live} />
                      <Text style={styles.dangerOutlineText}>
                        {removingPhoto ? 'Removing…' : 'Remove Photo'}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>

              <Field label="Full Name *">
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="e.g., Rohit Verma"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
              </Field>

              <Field
                label="Date of Birth (YYYY-MM-DD) *"
                hint={
                  ageYears !== null
                    ? `Age: ${ageYears} years${isMinor ? ' · Minor Protection Active' : ''}`
                    : 'Format: YYYY-MM-DD (e.g., 2001-05-14)'
                }
              >
                <TextInput
                  value={dateOfBirth}
                  onChangeText={setDateOfBirth}
                  placeholder="2001-05-14"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  style={styles.input}
                />
              </Field>

              <Field label="Gender *">
                <View style={styles.chipWrap}>
                  {GENDERS.map((g) => (
                    <Pressable
                      key={g}
                      onPress={() => setGender(g)}
                      style={[styles.choiceChip, gender === g && styles.choiceChipActive]}
                    >
                      <Text
                        style={[
                          styles.choiceChipText,
                          gender === g && styles.choiceChipTextActive,
                        ]}
                      >
                        {g}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </Field>

              <Field label="Mobile Number *">
                <TextInput
                  value={mobileNumber}
                  onChangeText={setMobileNumber}
                  placeholder="+91 9876543210"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="phone-pad"
                  style={styles.input}
                />
              </Field>

              <Field label="Email Address">
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="player@example.com"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.input}
                />
              </Field>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Field label="City *">
                    <TextInput
                      value={city}
                      onChangeText={setCity}
                      placeholder="Jaipur"
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="State *">
                    <TextInput
                      value={stateName}
                      onChangeText={setStateName}
                      placeholder="Rajasthan"
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                    />
                  </Field>
                </View>
              </View>

              <Field label="Country *">
                <TextInput
                  value={country}
                  onChangeText={setCountry}
                  placeholder="India"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
              </Field>

              <Field label="Full Address (Private / Optional)">
                <TextInput
                  value={fullAddress}
                  onChangeText={setFullAddress}
                  placeholder="House no., street, locality"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
              </Field>

              <Field label="Emergency Contact (Optional)">
                <TextInput
                  value={emergencyContact}
                  onChangeText={setEmergencyContact}
                  placeholder="Name & Phone"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />
              </Field>

              {isMinor ? (
                <View style={styles.minorCard}>
                  <View style={styles.minorHeader}>
                    <Shield size={18} color={'#38BDF8'} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.minorTitle}>
                        Minor Protection & Guardian Consent Required
                      </Text>
                      <Text style={styles.minorDesc}>
                        Phone, email, and address stay strictly hidden from public profiles and share cards.
                      </Text>
                    </View>
                  </View>
                  <Field label="Guardian Name *">
                    <TextInput
                      value={guardianName}
                      onChangeText={setGuardianName}
                      placeholder="Parent or legal guardian name"
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                    />
                  </Field>
                  <Field label="Guardian Mobile *">
                    <TextInput
                      value={guardianMobile}
                      onChangeText={setGuardianMobile}
                      placeholder="+91 9876543210"
                      placeholderTextColor={COLORS.textMuted}
                      keyboardType="phone-pad"
                      style={styles.input}
                    />
                  </Field>
                  <Field label="Relationship">
                    <TextInput
                      value={guardianRelation}
                      onChangeText={setGuardianRelation}
                      placeholder="Parent / Legal Guardian"
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.input}
                    />
                  </Field>
                  <CheckboxRow
                    checked={guardianConsentAccepted}
                    onToggle={() => setGuardianConsentAccepted((v) => !v)}
                    label="I confirm parent/legal guardian consent for registering this minor athlete on MaidanLive."
                  />
                </View>
              ) : null}
            </View>
          ) : null}

          {/* STEP 2 */}
          {step === 2 ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Select Your Sports</Text>
              <Text style={styles.hintText}>
                Pick one or more sports and configure your role, style, or jersey number.
              </Text>

              <View style={styles.chipWrap}>
                {CORE_SPORTS.map((sp) => {
                  const active = sports.some(
                    (s) => s.sportName.toLowerCase() === sp.toLowerCase()
                  );
                  return (
                    <Pressable
                      key={sp}
                      onPress={() => toggleCoreSport(sp)}
                      style={[styles.sportToggle, active && styles.sportToggleActive]}
                    >
                      <Text
                        style={[
                          styles.sportToggleText,
                          active && styles.sportToggleTextActive,
                        ]}
                      >
                        {active ? `✓ ${sp}` : `+ ${sp}`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.customSportRow}>
                <TextInput
                  value={customSportInput}
                  onChangeText={setCustomSportInput}
                  placeholder="Add another sport (e.g., Badminton)…"
                  placeholderTextColor={COLORS.textMuted}
                  style={[styles.input, { flex: 1 }]}
                  returnKeyType="done"
                  onSubmitEditing={addCustomSport}
                />
                <Pressable onPress={addCustomSport} style={styles.secondaryBtnSmall}>
                  <Text style={styles.secondaryBtnText}>+ Add</Text>
                </Pressable>
              </View>

              {sports.map((sp, idx) => {
                const lower = sp.sportName.toLowerCase();
                return (
                  <View key={`${sp.sportName}-${idx}`} style={styles.subCard}>
                    <View style={styles.subCardHeader}>
                      <Text style={styles.subCardTitle}>{sp.sportName} Profile</Text>
                      {sports.length > 1 ? (
                        <Pressable
                          onPress={() =>
                            setSports((prev) => prev.filter((_, i) => i !== idx))
                          }
                          hitSlop={8}
                        >
                          <Text style={styles.removeLink}>Remove</Text>
                        </Pressable>
                      ) : null}
                    </View>

                    {lower === 'cricket' ? (
                      <>
                        <Field label="Playing Role">
                          <ChipGroup
                            options={CRICKET_ROLES}
                            value={sp.playingRole || ''}
                            onSelect={(v) => updateSportField(idx, 'playingRole', v)}
                          />
                        </Field>
                        <View style={styles.twoCol}>
                          <View style={{ flex: 1 }}>
                            <Field label="Batting Style">
                              <TextInput
                                value={sp.battingStyle || ''}
                                onChangeText={(v) => updateSportField(idx, 'battingStyle', v)}
                                placeholder="Right-hand"
                                placeholderTextColor={COLORS.textMuted}
                                style={styles.input}
                              />
                            </Field>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Field label="Bowling Style">
                              <TextInput
                                value={sp.bowlingStyle || ''}
                                onChangeText={(v) => updateSportField(idx, 'bowlingStyle', v)}
                                placeholder="Off-spin"
                                placeholderTextColor={COLORS.textMuted}
                                style={styles.input}
                              />
                            </Field>
                          </View>
                        </View>
                        <Field label="Preferred Position">
                          <TextInput
                            value={sp.playingPosition || ''}
                            onChangeText={(v) => updateSportField(idx, 'playingPosition', v)}
                            placeholder="Opener / Finisher"
                            placeholderTextColor={COLORS.textMuted}
                            style={styles.input}
                          />
                        </Field>
                      </>
                    ) : lower === 'kabaddi' ? (
                      <Field label="Playing Position">
                        <ChipGroup
                          options={KABADDI_POSITIONS}
                          value={sp.playingPosition || ''}
                          onSelect={(v) => updateSportField(idx, 'playingPosition', v)}
                        />
                      </Field>
                    ) : lower === 'football' ? (
                      <>
                        <Field label="Playing Position">
                          <ChipGroup
                            options={FOOTBALL_POSITIONS}
                            value={sp.playingPosition || ''}
                            onSelect={(v) => updateSportField(idx, 'playingPosition', v)}
                          />
                        </Field>
                        <Field label="Preferred Foot">
                          <ChipGroup
                            options={FOOTBALL_FEET}
                            value={sp.preferredFoot || ''}
                            onSelect={(v) => updateSportField(idx, 'preferredFoot', v)}
                          />
                        </Field>
                      </>
                    ) : (
                      <Field label="Role / Position">
                        <TextInput
                          value={sp.playingPosition || ''}
                          onChangeText={(v) => updateSportField(idx, 'playingPosition', v)}
                          placeholder={
                            lower === 'volleyball'
                              ? 'Setter / Outside Hitter / Libero'
                              : 'Primary Role'
                          }
                          placeholderTextColor={COLORS.textMuted}
                          style={styles.input}
                        />
                      </Field>
                    )}

                    <View style={styles.twoCol}>
                      <View style={{ flex: 1 }}>
                        <Field label="Jersey Number">
                          <TextInput
                            value={sp.jerseyNumber || ''}
                            onChangeText={(v) => updateSportField(idx, 'jerseyNumber', v)}
                            placeholder="18"
                            placeholderTextColor={COLORS.textMuted}
                            keyboardType="number-pad"
                            style={styles.input}
                          />
                        </Field>
                      </View>
                      <View style={{ flex: 1.5 }}>
                        <Field label="Experience Level">
                          <ChipGroup
                            options={EXPERIENCE_LEVELS}
                            value={sp.experienceLevel || ''}
                            onSelect={(v) => updateSportField(idx, 'experienceLevel', v)}
                          />
                        </Field>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}

          {/* STEP 3 */}
          {step === 3 ? (
            <View style={{ gap: 12 }}>
              {/* Checklist Card */}
              <View style={styles.checklistCard}>
                <View style={styles.iconHeadingRow}>
                  <View style={styles.orangeBadgeIcon}>
                    <ShieldCheck size={18} color={COLORS.brand} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>Verification Badge Documents</Text>
                    <Text style={styles.hintText}>
                      Optional for Player ID. Both documents are required only for the Verified Badge.
                    </Text>
                  </View>
                </View>

                <ChecklistRow
                  icon={<IdCard size={16} color={COLORS.textSecondary} />}
                  title="Aadhaar / Govt ID"
                  ready={hasIdDocReady}
                />
                <ChecklistRow
                  icon={<Award size={16} color={COLORS.brand} />}
                  title="Achievement Certificate"
                  ready={hasCertReady}
                />
              </View>

              {/* Identity Verification */}
              <View style={styles.card}>
                <View style={styles.iconHeadingRow}>
                  <Lock size={17} color={COLORS.emerald} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>1. Aadhaar / Government ID</Text>
                    <Text style={styles.hintText}>
                      Encrypted with AES-256-GCM, masked, and never shown publicly.
                    </Text>
                  </View>
                </View>

                <View style={styles.segmentRow}>
                  <Pressable
                    onPress={() => setVerificationMethod('AADHAAR')}
                    style={[
                      styles.segmentBtn,
                      verificationMethod === 'AADHAAR' && styles.segmentBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        verificationMethod === 'AADHAAR' && styles.segmentTextActive,
                      ]}
                    >
                      Aadhaar
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setVerificationMethod('ALTERNATIVE_GOV_ID')}
                    style={[
                      styles.segmentBtn,
                      verificationMethod === 'ALTERNATIVE_GOV_ID' && styles.segmentBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        verificationMethod === 'ALTERNATIVE_GOV_ID' && styles.segmentTextActive,
                      ]}
                    >
                      Other Govt ID
                    </Text>
                  </Pressable>
                </View>

                {verificationMethod === 'AADHAAR' ? (
                  <Field
                    label={
                      existingProfile?.identityVerification?.aadhaarMasked
                        ? '12-Digit Aadhaar (leave blank to keep existing)'
                        : '12-Digit Aadhaar Number'
                    }
                  >
                    <TextInput
                      value={aadhaarNumber}
                      onChangeText={(v) => {
                        setAadhaarNumber(v);
                        if (v.trim()) setIncludeIdentityDocs(true);
                      }}
                      placeholder={
                        existingProfile?.identityVerification?.aadhaarMasked ||
                        'XXXX - XXXX - 1234'
                      }
                      placeholderTextColor={COLORS.textMuted}
                      keyboardType="number-pad"
                      maxLength={14}
                      style={[styles.input, { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }]}
                    />
                  </Field>
                ) : (
                  <>
                    <Field label="ID Document Type">
                      <ChipGroup
                        options={ALT_ID_TYPES}
                        value={alternativeIdType}
                        onSelect={(v) => setAlternativeIdType(v)}
                      />
                    </Field>
                    <Field label="ID Number Reference">
                      <TextInput
                        value={alternativeIdMasked}
                        onChangeText={(v) => {
                          setAlternativeIdMasked(v);
                          if (v.trim()) setIncludeIdentityDocs(true);
                        }}
                        placeholder="Last 4 digits or reference"
                        placeholderTextColor={COLORS.textMuted}
                        style={styles.input}
                      />
                    </Field>
                  </>
                )}

                {hasIdDocReady ? (
                  <View style={styles.docAttachedRow}>
                    <FileText size={16} color={COLORS.emerald} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.docAttachedTitle}>Document Attached</Text>
                      <Text style={styles.docAttachedName} numberOfLines={1}>
                        {identityDocName ||
                          existingProfile?.identityVerification?.identityDocName ||
                          'Identity Document'}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => void handleDeleteIdentityDoc()}
                      disabled={deletingIdDoc}
                      style={styles.iconDangerBtn}
                    >
                      {deletingIdDoc ? (
                        <ActivityIndicator size="small" color={COLORS.live} />
                      ) : (
                        <Trash2 size={15} color={COLORS.live} />
                      )}
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.infoNoteBox}>
                    <Info size={15} color={COLORS.amber} />
                    <Text style={styles.infoNoteText}>
                      Local document upload (PDF/image) is supported on the MaidanLive web app. You can create your Player ID now and upload ID docs later.
                    </Text>
                  </View>
                )}

                <CheckboxRow
                  checked={consentAccepted}
                  onToggle={() => setConsentAccepted((v) => !v)}
                  label="I consent to MaidanLive securely reviewing my identity document for Verification Badge issuance."
                />
              </View>

              {/* Achievements */}
              <View style={styles.card}>
                <View style={styles.iconHeadingRow}>
                  <Award size={18} color={COLORS.brand} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>2. Achievements & Certificates</Text>
                    <Text style={styles.hintText}>
                      Verified achievements unlock your Verified Player badge.
                    </Text>
                  </View>
                </View>

                <Pressable onPress={addAchievement} style={styles.addAchBtn}>
                  <Plus size={15} color={COLORS.amber} />
                  <Text style={styles.addAchText}>Add Achievement</Text>
                </Pressable>

                {achievements.map((ach, idx) => {
                  const isExpanded =
                    expandedAchIdx === idx || !ach.proofFileId || !ach.title.trim();
                  return (
                    <View key={ach.id || `ach-${idx}`} style={styles.subCard}>
                      <Pressable
                        onPress={() => setExpandedAchIdx(isExpanded ? null : idx)}
                        style={styles.achHeaderRow}
                      >
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={styles.achTitle} numberOfLines={1}>
                            {ach.title?.trim() || ach.proofFileName || `Achievement #${idx + 1}`}
                          </Text>
                          <Text style={styles.hintText} numberOfLines={1}>
                            {[
                              ach.level || 'Certificate',
                              ach.year ? String(ach.year) : '',
                              ach.proofFileId ? 'Proof attached' : 'Proof missing',
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => {
                            setAchievements((prev) => prev.filter((_, i) => i !== idx));
                            if (expandedAchIdx === idx) setExpandedAchIdx(null);
                          }}
                          hitSlop={8}
                          style={styles.iconDangerBtn}
                        >
                          <Trash2 size={14} color={COLORS.live} />
                        </Pressable>
                        {isExpanded ? (
                          <ChevronUp size={16} color={COLORS.textMuted} />
                        ) : (
                          <ChevronDown size={16} color={COLORS.textMuted} />
                        )}
                      </Pressable>

                      {isExpanded ? (
                        <View style={styles.achBody}>
                          {ach.verificationRemarks ? (
                            <View style={styles.remarkBanner}>
                              <Text style={styles.remarkBody}>
                                Reviewer Note: {ach.verificationRemarks}
                              </Text>
                            </View>
                          ) : null}

                          <Field label="Level *">
                            <Pressable
                              onPress={() => setLevelPickerIdx(idx)}
                              style={styles.selectInput}
                            >
                              <Text style={styles.selectInputText}>{ach.level}</Text>
                              <ChevronDown size={16} color={COLORS.textMuted} />
                            </Pressable>
                          </Field>

                          <Field label="Achievement Title *">
                            <TextInput
                              value={ach.title}
                              onChangeText={(v) =>
                                setAchievements((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, title: v } : item))
                                )
                              }
                              placeholder="e.g., State Level Kabaddi Certificate"
                              placeholderTextColor={COLORS.textMuted}
                              style={styles.input}
                            />
                          </Field>

                          <View style={styles.twoCol}>
                            <View style={{ flex: 1.5 }}>
                              <Field label="Sport *">
                                <TextInput
                                  value={ach.sportName}
                                  onChangeText={(v) =>
                                    setAchievements((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, sportName: v } : item
                                      )
                                    )
                                  }
                                  placeholder="Cricket"
                                  placeholderTextColor={COLORS.textMuted}
                                  style={styles.input}
                                />
                              </Field>
                            </View>
                            <View style={{ flex: 1 }}>
                              <Field label="Year *">
                                <TextInput
                                  value={String(ach.year ?? '')}
                                  onChangeText={(v) =>
                                    setAchievements((prev) =>
                                      prev.map((item, i) =>
                                        i === idx
                                          ? { ...item, year: v.replace(/[^0-9]/g, '') }
                                          : item
                                      )
                                    )
                                  }
                                  placeholder="2025"
                                  placeholderTextColor={COLORS.textMuted}
                                  keyboardType="number-pad"
                                  maxLength={4}
                                  style={styles.input}
                                />
                              </Field>
                            </View>
                          </View>

                          <Field label="Tournament / Federation (Optional)">
                            <TextInput
                              value={ach.organizationOrTournament || ''}
                              onChangeText={(v) =>
                                setAchievements((prev) =>
                                  prev.map((item, i) =>
                                    i === idx
                                      ? { ...item, organizationOrTournament: v }
                                      : item
                                  )
                                )
                              }
                              placeholder="Optional"
                              placeholderTextColor={COLORS.textMuted}
                              style={styles.input}
                            />
                          </Field>

                          {ach.proofFileId ? (
                            <View style={styles.docAttachedRow}>
                              <CheckCircle2 size={15} color={COLORS.emerald} />
                              <Text style={styles.docAttachedName} numberOfLines={1}>
                                {ach.proofFileName || 'Certificate Attached'}
                              </Text>
                            </View>
                          ) : (
                            <View style={styles.infoNoteBox}>
                              <Info size={14} color={COLORS.amber} />
                              <Text style={styles.infoNoteText}>
                                Supporting certificate upload requires the MaidanLive web app. Remove this entry if submitting from mobile without proof.
                              </Text>
                            </View>
                          )}
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>

              {/* Verification Badge Callout */}
              <View style={styles.badgeCallout}>
                <View style={styles.badgeCheckCircle}>
                  <Check size={14} color={COLORS.white} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.badgeCalloutTitle}>Verification Badge</Text>
                  <Text style={styles.badgeCalloutText}>
                    {hasIdDocReady && hasCertReady
                      ? 'Both documents are attached. Your badge will appear after verification review.'
                      : 'Your Verified Badge is issued after both an ID document and at least one achievement certificate are verified.'}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}
        </ScrollView>

        {/* Sticky Bottom Action Bar */}
        <View style={styles.footerBar}>
          {step > 1 ? (
            <Pressable
              disabled={savingStep || submitting}
              onPress={() => {
                setStep(step === 3 ? 2 : 1);
                scrollToTop();
              }}
              style={[styles.backBtn, (savingStep || submitting) && { opacity: 0.6 }]}
            >
              <Text style={styles.backBtnText}>{tr('← Back', '← पीछे')}</Text>
            </Pressable>
          ) : null}

          {step < 3 ? (
            <Pressable
              disabled={savingStep}
              onPress={() => void handleSaveAndNext()}
              style={[styles.primaryBtn, { flex: 1 }, savingStep && { opacity: 0.6 }]}
            >
              {savingStep ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Save size={15} color={COLORS.white} />
              )}
              <Text style={styles.primaryBtnText}>
                {savingStep ? tr('Saving…', 'सेव हो रहा है…') : tr('Save & Next →', 'सेव करें और आगे बढ़ें →')}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              disabled={submitting}
              onPress={() => void handleSubmit()}
              style={[styles.primaryBtn, { flex: 1 }, submitting && { opacity: 0.6 }]}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Save size={15} color={COLORS.white} />
              )}
              <Text style={styles.primaryBtnText}>
                {submitting
                  ? tr('Submitting…', 'सबमिट हो रहा है…')
                  : existingProfile
                  ? tr('Save & Update Profile', 'प्रोफ़ाइल सेव और अपडेट करें')
                  : policy.requirePlayerAdminApproval
                  ? tr('Submit for Review', 'समीक्षा के लिए सबमिट करें')
                  : tr('Create My Player ID', 'मेरी प्लेयर ID बनाएं')}
              </Text>
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>

      {/* Achievement Level Picker Modal */}
      <Modal
        visible={levelPickerIdx !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setLevelPickerIdx(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setLevelPickerIdx(null)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Achievement Level</Text>
              <Pressable onPress={() => setLevelPickerIdx(null)} hitSlop={8}>
                <X size={20} color={COLORS.textPrimary} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              {ACHIEVEMENT_LEVELS.map((lvl) => {
                const selected =
                  levelPickerIdx !== null && achievements[levelPickerIdx]?.level === lvl;
                return (
                  <Pressable
                    key={lvl}
                    onPress={() => {
                      if (levelPickerIdx !== null) {
                        setAchievements((prev) =>
                          prev.map((item, i) =>
                            i === levelPickerIdx ? { ...item, level: lvl } : item
                          )
                        );
                      }
                      setLevelPickerIdx(null);
                    }}
                    style={[styles.modalOption, selected && styles.modalOptionActive]}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        selected && { color: COLORS.brand, fontWeight: '800' },
                      ]}
                    >
                      {lvl}
                    </Text>
                    {selected ? <Check size={16} color={COLORS.brand} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  const styles = useScreenStyles();
  return (
    <View style={{ gap: 5 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
      {hint ? <Text style={styles.hintText}>{hint}</Text> : null}
    </View>
  );
}

function ChipGroup({
  options,
  value,
  onSelect,
}: {
  options: string[];
  value: string;
  onSelect: (val: string) => void;
}) {
  const styles = useScreenStyles();
  return (
    <View style={styles.chipWrap}>
      {options.map((opt) => {
        const active = value === opt;
        return (
          <Pressable
            key={opt}
            onPress={() => onSelect(active ? '' : opt)}
            style={[styles.choiceChip, active && styles.choiceChipActive]}
          >
            <Text style={[styles.choiceChipText, active && styles.choiceChipTextActive]}>
              {opt}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function CheckboxRow({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  return (
    <Pressable onPress={onToggle} style={styles.checkboxRow}>
      <View style={[styles.checkboxBox, checked && styles.checkboxBoxChecked]}>
        {checked ? <Check size={12} color={COLORS.white} /> : null}
      </View>
      <Text style={styles.checkboxLabel}>{label}</Text>
    </Pressable>
  );
}

function ChecklistRow({
  icon,
  title,
  ready,
}: {
  icon: React.ReactNode;
  title: string;
  ready: boolean;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  return (
    <View style={styles.checkRow}>
      <View style={styles.checkRowLeft}>
        {icon}
        <Text style={styles.checkRowTitle}>{title}</Text>
      </View>
      <View style={styles.checkRowRight}>
        <View style={[styles.checkBadge, ready ? styles.checkBadgeOk : styles.checkBadgeMiss]}>
          <Text style={[styles.checkBadgeText, { color: ready ? COLORS.emerald : COLORS.amber }]}>
            {ready ? 'Uploaded' : 'Optional'}
          </Text>
        </View>
        <ChevronRight size={14} color={COLORS.textMuted} />
      </View>
    </View>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: { padding: 14, gap: 12, paddingBottom: 24 },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 12,
  },
  guestIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTitle: { color: COLORS.textPrimary, fontSize: 19, fontWeight: '800', textAlign: 'center' },
  guestDesc: { color: COLORS.textSecondary, fontSize: 13.5, lineHeight: 20, textAlign: 'center' },
  guestActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  mutedText: { color: COLORS.textMuted, fontSize: 13 },

  headerBlock: { gap: 6 },
  pageTitle: { color: COLORS.textPrimary, fontSize: 21, fontWeight: '800' },
  pageSub: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 18 },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 2 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusOk: { backgroundColor: COLORS.emeraldSoft, borderColor: 'rgba(16,185,129,0.35)' },
  statusWarn: { backgroundColor: 'rgba(245,158,11,0.16)', borderColor: 'rgba(245,158,11,0.35)' },
  statusErr: { backgroundColor: COLORS.liveSoft, borderColor: 'rgba(239,68,68,0.35)' },
  statusPillText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
  idCodePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  idCodeText: {
    color: COLORS.textPrimary,
    fontSize: 11.5,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },

  remarkBanner: {
    backgroundColor: 'rgba(245,158,11,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.35)',
    borderRadius: 12,
    padding: 12,
    gap: 2,
  },
  remarkTitle: { color: COLORS.amber, fontSize: 12, fontWeight: '800' },
  remarkBody: { color: COLORS.textPrimary, fontSize: 12.5, lineHeight: 18 },

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
    borderRadius: 12,
    padding: 12,
  },
  errorBannerText: { flex: 1, color: COLORS.live, fontSize: 12.5, lineHeight: 17 },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
    borderRadius: 12,
    padding: 12,
  },
  successBannerText: { flex: 1, color: COLORS.emerald, fontSize: 12.5, lineHeight: 17 },

  draftBanner: {
    backgroundColor: 'rgba(245,158,11,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.35)',
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  draftText: { color: COLORS.amber, fontSize: 12.5, fontWeight: '700' },
  draftBtns: { flexDirection: 'row', gap: 8 },
  draftBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  draftDiscardBtn: { borderColor: 'rgba(239,68,68,0.4)', backgroundColor: COLORS.liveSoft },
  draftBtnText: { color: COLORS.textPrimary, fontSize: 12, fontWeight: '700' },

  stepperRow: { gap: 8, paddingVertical: 2 },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stepPillActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  stepPillText: { color: COLORS.textSecondary, fontSize: 12.5, fontWeight: '700' },
  stepPillTextActive: { color: COLORS.white },

  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    gap: 13,
  },
  cardTitle: { color: COLORS.textPrimary, fontSize: 15.5, fontWeight: '800' },
  subCard: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    gap: 11,
  },
  subCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  subCardTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '800' },
  removeLink: { color: COLORS.live, fontSize: 12.5, fontWeight: '700' },

  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  fieldLabel: { color: COLORS.textPrimary, fontSize: 12, fontWeight: '700' },
  hintText: { color: COLORS.textMuted, fontSize: 11.5, lineHeight: 16 },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  twoCol: { flexDirection: 'row', gap: 10 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  choiceChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  choiceChipActive: { backgroundColor: COLORS.brandSoft, borderColor: COLORS.brand },
  choiceChipText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  choiceChipTextActive: { color: COLORS.brand },

  sportToggle: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  sportToggleActive: { backgroundColor: COLORS.emerald, borderColor: COLORS.emerald },
  sportToggleText: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '700' },
  sportToggleTextActive: { color: COLORS.white },
  customSportRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  minorCard: {
    backgroundColor: 'rgba(6,182,212,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(6,182,212,0.32)',
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  minorHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  minorTitle: { color: '#38BDF8', fontSize: 13, fontWeight: '800' },
  minorDesc: { color: COLORS.textSecondary, fontSize: 11.5, lineHeight: 16, marginTop: 2 },

  checklistCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: 'rgba(249,115,22,0.28)',
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  iconHeadingRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  orangeBadgeIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  checkRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkRowTitle: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '700' },
  checkRowRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  checkBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  checkBadgeOk: { backgroundColor: COLORS.emeraldSoft, borderColor: 'rgba(16,185,129,0.35)' },
  checkBadgeMiss: { backgroundColor: 'rgba(245,158,11,0.16)', borderColor: 'rgba(245,158,11,0.35)' },
  checkBadgeText: { fontSize: 10.5, fontWeight: '800' },

  segmentRow: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: COLORS.bg,
    padding: 4,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  segmentBtnActive: { backgroundColor: COLORS.brand },
  segmentText: { color: COLORS.textSecondary, fontSize: 12.5, fontWeight: '700' },
  segmentTextActive: { color: COLORS.white },

  docAttachedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.3)',
    borderRadius: 11,
    padding: 10,
  },
  docAttachedTitle: { color: COLORS.emerald, fontSize: 11.5, fontWeight: '800' },
  docAttachedName: { flex: 1, color: COLORS.textPrimary, fontSize: 12 },

  infoNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(245,158,11,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.3)',
    borderRadius: 10,
    padding: 10,
  },
  infoNoteText: { flex: 1, color: COLORS.textSecondary, fontSize: 11.5, lineHeight: 16 },

  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingTop: 4,
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxBoxChecked: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  checkboxLabel: { flex: 1, color: COLORS.textSecondary, fontSize: 12, lineHeight: 17 },

  addAchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: 'rgba(245,158,11,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.4)',
  },
  addAchText: { color: COLORS.amber, fontSize: 13, fontWeight: '800' },
  achHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  achTitle: { color: COLORS.textPrimary, fontSize: 13.5, fontWeight: '700' },
  achBody: {
    gap: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  selectInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  selectInputText: { color: COLORS.textPrimary, fontSize: 13.5, fontWeight: '600' },

  badgeCallout: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.35)',
    borderRadius: 14,
    padding: 12,
  },
  badgeCheckCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.emerald,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  badgeCalloutTitle: { color: COLORS.emerald, fontSize: 13.5, fontWeight: '800' },
  badgeCalloutText: { color: COLORS.textSecondary, fontSize: 12, lineHeight: 17, marginTop: 2 },

  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 12,
  },
  primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  secondaryBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnSmall: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { color: COLORS.textPrimary, fontSize: 13.5, fontWeight: '700' },
  backBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 12,
  },
  backBtnText: { color: COLORS.textPrimary, fontSize: 13.5, fontWeight: '700' },
  dangerOutlineBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
  },
  dangerOutlineText: { color: COLORS.live, fontSize: 12, fontWeight: '700' },
  iconDangerBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '72%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  modalTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '800' },
  modalBody: { padding: 14, gap: 6 },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 11,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalOptionActive: { borderColor: COLORS.brand, backgroundColor: COLORS.brandSoft },
  modalOptionText: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '600' },
});

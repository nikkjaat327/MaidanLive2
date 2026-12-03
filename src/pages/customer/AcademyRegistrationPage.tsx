import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  ImagePlus,
  Lock,
  Plus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AcademyCoach,
  AcademyData,
  AcademyFacilities,
  AcademyImageEntry,
  AcademySportProgram,
} from '../../types/index.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { playerProfileService } from '../../services/players/playerProfileService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import {
  normalizeGenderBatchList,
  SportProgramEditorCard,
} from '../../components/academies/SportProgramEditorCard.tsx';

const DEFAULT_FACILITIES: AcademyFacilities = {
  hostelAvailable: false,
  separateBoysGirlsHostel: false,
  foodAvailable: false,
  transportAvailable: false,
  gymFitnessArea: false,
  indoorTrainingArea: false,
  outdoorGround: true,
  swimmingPool: false,
  medicalFirstAid: true,
  equipmentProvided: false,
  changingRooms: true,
  washrooms: true,
  parkingAvailable: false,
};

const FACILITY_OPTIONS: Array<{ key: keyof AcademyFacilities; label: string }> = [
  { key: 'hostelAvailable', label: 'Hostel Available' },
  { key: 'foodAvailable', label: 'Food / Mess Available' },
  { key: 'transportAvailable', label: 'Transport Available' },
  { key: 'gymFitnessArea', label: 'Gym & Fitness Area' },
  { key: 'indoorTrainingArea', label: 'Indoor Training Hall' },
  { key: 'outdoorGround', label: 'Outdoor Ground' },
  { key: 'swimmingPool', label: 'Swimming Pool' },
  { key: 'medicalFirstAid', label: 'Medical & First Aid' },
  { key: 'equipmentProvided', label: 'Training Equipment Provided' },
  { key: 'changingRooms', label: 'Changing Rooms' },
  { key: 'washrooms', label: 'Clean Washrooms' },
  { key: 'parkingAvailable', label: 'Parking Area' },
];

export function AcademyRegistrationPage() {
  const { customerUser } = useAuth();
  const navigate = useNavigate();
  const { id: editAcademyId } = useParams<{ id?: string }>();
  const isEditMode = Boolean(editAcademyId);

  const [loadingExisting, setLoadingExisting] = useState(isEditMode);
  const [existingAcademy, setExistingAcademy] = useState<AcademyData | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingCoachPhotoIdx, setUploadingCoachPhotoIdx] = useState<number | null>(null);
  const [uploadingIdDoc, setUploadingIdDoc] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Basic Info
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [ownerManagerName, setOwnerManagerName] = useState(customerUser?.name || '');
  const [contactMobile, setContactMobile] = useState('');
  const [contactEmail, setContactEmail] = useState(customerUser?.email || '');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [country, setCountry] = useState('India');
  const [fullAddress, setFullAddress] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [establishmentYear, setEstablishmentYear] = useState('');
  const [admissionOpen, setAdmissionOpen] = useState(true);
  const [instagram, setInstagram] = useState('');
  const [youtube, setYoutube] = useState('');

  // Mandatory 1-5 Gallery Images
  const [images, setImages] = useState<AcademyImageEntry[]>([]);

  // Optional Sports Programs
  const [sports, setSports] = useState<AcademySportProgram[]>([]);

  // Optional Fees
  const [feeDisplayMode, setFeeDisplayMode] = useState<'exact' | 'starting' | 'contact'>('exact');
  const [admissionFee, setAdmissionFee] = useState('');
  const [monthlyFee, setMonthlyFee] = useState('');
  const [quarterlyFee, setQuarterlyFee] = useState('');
  const [annualFee, setAnnualFee] = useState('');
  const [trialClassAvailable, setTrialClassAvailable] = useState(false);
  const [freeTrialAvailable, setFreeTrialAvailable] = useState(false);
  const [scholarshipInfo, setScholarshipInfo] = useState('');
  const [feeNotes, setFeeNotes] = useState('');

  // Facilities & Conditional Hostel
  const [facilities, setFacilities] = useState<AcademyFacilities>(DEFAULT_FACILITIES);
  const [separateBoysGirls, setSeparateBoysGirls] = useState(false);
  const [hostelFee, setHostelFee] = useState('');
  const [foodCharges, setFoodCharges] = useState('');
  const [roomSharingInfo, setRoomSharingInfo] = useState('');
  const [hostelDetailsText, setHostelDetailsText] = useState('');

  // Optional Coaches
  const [coaches, setCoaches] = useState<AcademyCoach[]>([]);

  // Mandatory Owner Identity Verification
  const [verificationMethod, setVerificationMethod] = useState<'AADHAAR' | 'ALTERNATIVE_GOV_ID'>('AADHAAR');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [alternativeIdType, setAlternativeIdType] = useState('Passport');
  const [alternativeIdMasked, setAlternativeIdMasked] = useState('');
  const [identityDocFileId, setIdentityDocFileId] = useState('');
  const [identityDocName, setIdentityDocName] = useState('');
  const [identityDocMimeType, setIdentityDocMimeType] = useState('');
  const [hasExistingIdentityDoc, setHasExistingIdentityDoc] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);

  useEffect(() => {
    if (!isEditMode || !editAcademyId || !customerUser) {
      setLoadingExisting(false);
      return;
    }
    let cancelled = false;
    setLoadingExisting(true);
    setError(null);
    academyService
      .getOwnerAcademyDetail(editAcademyId)
      .then((ac) => {
        if (cancelled) return;
        setExistingAcademy(ac);
        const pending =
          ac.hasPendingReverification && ac.pendingUpdates && typeof ac.pendingUpdates === 'object'
            ? (ac.pendingUpdates as Record<string, any>)
            : null;
        const draft: any = pending ? { ...ac, ...pending } : ac;

        setName(draft.name || '');
        setDescription(draft.description || '');
        setOwnerManagerName(draft.ownerManagerName || customerUser.name || '');
        setContactMobile(draft.contactMobile || '');
        setContactEmail(draft.contactEmail || '');
        setCity(draft.city || '');
        setStateName(draft.state || '');
        setCountry(draft.country || 'India');
        setFullAddress(draft.fullAddress || '');
        setGoogleMapsUrl(draft.googleMapsUrl || '');
        setWebsiteUrl(draft.websiteUrl || '');
        setEstablishmentYear(
          draft.establishmentYear !== null && draft.establishmentYear !== undefined
            ? String(draft.establishmentYear)
            : ''
        );
        setAdmissionOpen(draft.admissionOpen !== false);
        setInstagram(draft.socialLinks?.instagram || '');
        setYoutube(draft.socialLinks?.youtube || '');
        setImages(Array.isArray(draft.images) ? draft.images : []);
        setSports(
          Array.isArray(draft.sports)
            ? draft.sports.map((sp: any, idx: number) => ({
                ...sp,
                id: sp?.id || sp?._id || `sp_existing_${idx}`,
                genderBatches: normalizeGenderBatchList(sp?.genderBatches),
                feeMode: sp?.feeMode || 'inherit',
              }))
            : []
        );
        setCoaches(Array.isArray(draft.coaches) ? draft.coaches : []);

        const fd = draft.feeDetails || {};
        setFeeDisplayMode(
          fd.feeDisplayMode === 'exact' || fd.feeDisplayMode === 'starting' || fd.feeDisplayMode === 'contact'
            ? fd.feeDisplayMode
            : 'exact'
        );
        setAdmissionFee(fd.admissionFee !== null && fd.admissionFee !== undefined ? String(fd.admissionFee) : '');
        setMonthlyFee(fd.monthlyFee !== null && fd.monthlyFee !== undefined ? String(fd.monthlyFee) : '');
        setQuarterlyFee(fd.quarterlyFee !== null && fd.quarterlyFee !== undefined ? String(fd.quarterlyFee) : '');
        setAnnualFee(fd.annualFee !== null && fd.annualFee !== undefined ? String(fd.annualFee) : '');
        setTrialClassAvailable(Boolean(fd.trialClassAvailable));
        setFreeTrialAvailable(Boolean(fd.freeTrialAvailable));
        setScholarshipInfo(fd.scholarshipInfo || '');
        setFeeNotes(fd.notes || '');

        const fac = { ...DEFAULT_FACILITIES, ...(draft.facilities || {}) };
        setFacilities(fac);
        const hd = draft.hostelDetails || {};
        setSeparateBoysGirls(Boolean(hd.separateBoysGirls ?? fac.separateBoysGirlsHostel));
        setHostelFee(hd.hostelFee !== null && hd.hostelFee !== undefined ? String(hd.hostelFee) : '');
        setFoodCharges(hd.foodCharges !== null && hd.foodCharges !== undefined ? String(hd.foodCharges) : '');
        setRoomSharingInfo(hd.roomSharingInfo || '');
        setHostelDetailsText(hd.detailsText || '');

        const pendingId = pending?.identityVerificationUpdate;
        const effectiveMethod =
          pendingId?.verificationMethod || ac.identityVerification?.verificationMethod || 'AADHAAR';
        setVerificationMethod(effectiveMethod === 'ALTERNATIVE_GOV_ID' ? 'ALTERNATIVE_GOV_ID' : 'AADHAAR');
        setAlternativeIdType(pendingId?.alternativeIdType || ac.identityVerification?.alternativeIdType || 'Passport');
        setAlternativeIdMasked(pendingId?.alternativeIdMasked || ac.identityVerification?.alternativeIdMasked || '');
        if (pendingId?.identityDocFileId) {
          setIdentityDocFileId(pendingId.identityDocFileId);
        }
        setIdentityDocName(pendingId?.identityDocName || ac.identityVerification?.identityDocName || '');
        setIdentityDocMimeType(
          pendingId?.identityDocMimeType || ac.identityVerification?.identityDocMimeType || ''
        );
        setHasExistingIdentityDoc(Boolean(pendingId?.identityDocFileId || ac.identityVerification?.hasIdentityDoc));
        setConsentAccepted(true);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractApiError(err, 'Unable to load academy details for editing.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingExisting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isEditMode, editAcademyId, customerUser?.id]);

  if (!customerUser) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <Building2 className="w-10 h-10 text-[#EA580C] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Sign in to Register Your Sports Academy
          </h1>
          <p className="text-sm text-slate-600">
            Create or sign in to a MaidanLive account to list your academy, manage admissions, and reply to live student enquiries.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/login" className="px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold">
              Sign In
            </Link>
            <Link to="/register" className="px-5 py-2.5 rounded-lg bg-slate-100 text-slate-800 text-sm font-semibold">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = 5 - images.length;
    if (remaining <= 0) {
      setError('Maximum 5 academy images are allowed.');
      return;
    }
    const chosen = Array.from(files).slice(0, remaining);
    setUploadingImages(true);
    setError(null);
    try {
      const uploaded: AcademyImageEntry[] = [];
      for (const file of chosen) {
        const res = await playerProfileService.uploadPublicImage(file, 'ACADEMY_IMAGE');
        uploaded.push({
          url: res.url,
          fileId: res.fileId,
          isPrimary: images.length === 0 && uploaded.length === 0,
          caption: '',
        });
      }
      setImages((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(extractApiError(err, 'Failed to upload academy image.'));
    } finally {
      setUploadingImages(false);
    }
  };

  const setPrimaryImage = (idx: number) => {
    setImages((prev) => prev.map((img, i) => ({ ...img, isPrimary: i === idx })));
  };

  const removeImage = (idx: number) => {
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (next.length > 0 && !next.some((i) => i.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  };

  const handleIdentityDocUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingIdDoc(true);
    setError(null);
    try {
      const res = await playerProfileService.uploadRestrictedDoc(file, 'ACADEMY_IDENTITY_DOC');
      setIdentityDocFileId(res.fileId);
      setIdentityDocName(res.fileName);
      setIdentityDocMimeType(res.mimeType || file.type || '');
      setHasExistingIdentityDoc(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to upload owner identity document.'));
    } finally {
      setUploadingIdDoc(false);
    }
  };

  const addSportProgram = () => {
    setSports((prev) => [
      {
        id: `sp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        sportName: 'Cricket',
        skillLevels: ['Beginner', 'Intermediate'],
        ageGroups: ['U-14', 'U-19'],
        genderBatches: ['Boys', 'Girls'],
        coachingAvailable: true,
        trainingDays: 'Mon – Sat',
        trainingTimings: '6:00 AM – 8:30 AM & 4:00 PM – 6:30 PM',
        batchCapacity: 25,
        coachCount: 2,
        coachQualifications: '',
        feeMode: 'inherit',
        admissionFee: null,
        monthlyFee: null,
        quarterlyFee: null,
        annualFee: null,
        feeNotes: '',
      },
      ...prev,
    ]);
  };

  const handleCoachPhotoUpload = async (idx: number, file: File | null) => {
    if (!file) return;
    setUploadingCoachPhotoIdx(idx);
    setError(null);
    try {
      const res = await playerProfileService.uploadPublicImage(file, 'ACADEMY_IMAGE');
      setCoaches((prev) =>
        prev.map((c, i) => (i === idx ? { ...c, photoUrl: res.url } : c))
      );
    } catch (err) {
      setError(extractApiError(err, 'Failed to upload coach photo.'));
    } finally {
      setUploadingCoachPhotoIdx(null);
    }
  };

  const addCoach = () => {
    setCoaches((prev) => [
      ...prev,
      {
        name: '',
        photoUrl: '',
        sportName: '',
        role: '',
        experienceYears: null,
        qualifications: '',
        achievements: '',
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!name.trim() || !description.trim() || !ownerManagerName.trim() || !contactMobile.trim() || !city.trim() || !stateName.trim() || !fullAddress.trim()) {
      setError('Please complete all required academy basic, description, contact, and address fields.');
      return;
    }
    if (images.length < 1 || images.length > 5) {
      setError('Between 1 and 5 academy images are required before submission.');
      return;
    }
    const cleanedAadhaar = aadhaarNumber.replace(/[\s-]/g, '');
    const keepingExistingAadhaar = isEditMode && hasExistingIdentityDoc && cleanedAadhaar.length === 0;
    if (verificationMethod === 'AADHAAR' && !keepingExistingAadhaar && !/^\d{12}$/.test(cleanedAadhaar)) {
      setError('Please enter a valid 12-digit Aadhaar number for Owner Verification.');
      return;
    }
    if (verificationMethod === 'ALTERNATIVE_GOV_ID' && (!alternativeIdType.trim() || !alternativeIdMasked.trim())) {
      setError('Please enter alternative government ID details.');
      return;
    }
    if (!identityDocFileId && !(isEditMode && hasExistingIdentityDoc)) {
      setError('Please upload your Owner/Manager Identity Document (PDF or Image).');
      return;
    }
    if (!consentAccepted) {
      setError('Please confirm the identity verification & data consent checkbox.');
      return;
    }

    setSubmitting(true);
    try {
      const primaryImg = images.find((i) => i.isPrimary) || images[0];
      const payload: Record<string, unknown> = {
        name: name.trim(),
        description: description.trim(),
        ownerManagerName: ownerManagerName.trim(),
        contactMobile: contactMobile.trim(),
        contactEmail: contactEmail.trim(),
        city: city.trim(),
        state: stateName.trim(),
        country: country.trim() || 'India',
        fullAddress: fullAddress.trim(),
        googleMapsUrl: googleMapsUrl.trim(),
        websiteUrl: websiteUrl.trim(),
        socialLinks: {
          instagram: instagram.trim(),
          youtube: youtube.trim(),
        },
        establishmentYear: establishmentYear.trim() ? Number(establishmentYear) : null,
        admissionOpen,
        coverImageUrl: primaryImg?.url || '',
        logoUrl: primaryImg?.url || '',
        images,
        sports: sports
          .filter((s) => s.sportName.trim())
          .map(({ id: _clientKey, ...s }) => ({
            ...s,
            genderBatches: normalizeGenderBatchList(s.genderBatches),
            feeMode: s.feeMode || 'inherit',
            admissionFee: s.feeMode === 'exact' || s.feeMode === 'starting' ? (s.admissionFee ?? null) : null,
            monthlyFee: s.feeMode === 'exact' || s.feeMode === 'starting' ? (s.monthlyFee ?? null) : null,
            quarterlyFee: s.feeMode === 'exact' || s.feeMode === 'starting' ? (s.quarterlyFee ?? null) : null,
            annualFee: s.feeMode === 'exact' || s.feeMode === 'starting' ? (s.annualFee ?? null) : null,
            feeNotes: (s.feeNotes || '').trim(),
          })),
        coaches: coaches.filter((c) => c.name.trim()),
        facilities: {
          ...facilities,
          separateBoysGirlsHostel: facilities.hostelAvailable ? separateBoysGirls : false,
        },
        hostelDetails: facilities.hostelAvailable
          ? {
              available: true,
              separateBoysGirls,
              hostelFee: hostelFee ? Number(hostelFee) : null,
              foodCharges: foodCharges ? Number(foodCharges) : null,
              roomSharingInfo: roomSharingInfo.trim(),
              detailsText: hostelDetailsText.trim(),
            }
          : { available: false },
        feeDetails: {
          feeDisplayMode,
          currency: 'INR',
          admissionFee: admissionFee ? Number(admissionFee) : null,
          monthlyFee: monthlyFee ? Number(monthlyFee) : null,
          quarterlyFee: quarterlyFee ? Number(quarterlyFee) : null,
          annualFee: annualFee ? Number(annualFee) : null,
          trialClassAvailable,
          freeTrialAvailable,
          scholarshipInfo: scholarshipInfo.trim(),
          notes: feeNotes.trim(),
        },
      };

      const shouldIncludeIdentity =
        !isEditMode ||
        Boolean(identityDocFileId) ||
        cleanedAadhaar.length > 0 ||
        verificationMethod !== (existingAcademy?.identityVerification?.verificationMethod || 'AADHAAR');

      if (shouldIncludeIdentity) {
        payload.identityVerification = {
          verificationMethod,
          ...(verificationMethod === 'AADHAAR' && cleanedAadhaar
            ? { aadhaarNumber: cleanedAadhaar }
            : verificationMethod === 'ALTERNATIVE_GOV_ID'
              ? { alternativeIdType: alternativeIdType.trim(), alternativeIdMasked: alternativeIdMasked.trim() }
              : {}),
          ...(identityDocFileId ? { identityDocFileId } : {}),
          consentAccepted,
        };
      }

      if (isEditMode && editAcademyId) {
        const res = await academyService.updateAcademy(editAcademyId, payload);
        window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
        setSuccess(
          res.pendingReverificationTriggered
            ? 'Academy edits submitted! Admin approval is required before your updated details publish live.'
            : 'Academy details updated and submitted for review.'
        );
        setTimeout(() => navigate('/my-academy'), 1100);
      } else {
        await academyService.createAcademy(payload);
        window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
        setSuccess('Academy submitted for verification! Redirecting to My Academy dashboard...');
        setTimeout(() => navigate('/my-academy'), 900);
      }
    } catch (err) {
      setError(
        extractApiError(
          err,
          isEditMode ? 'Failed to submit academy edits.' : 'Failed to submit academy registration.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingExisting) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-10 space-y-4">
        <div className="h-10 w-64 rounded-xl bg-slate-200 animate-pulse" />
        <div className="h-72 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {isEditMode ? `Edit Academy · ${existingAcademy?.name || ''}` : 'Register Your Sports Academy'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isEditMode
              ? 'Update any details, photos, programs, fees, or verification documents below.'
              : 'Submit your academy details, 1–5 verified photos, optional programs/fees, and owner ID to get listed in the public directory.'}
          </p>
        </div>
        {isEditMode && (
          <Link
            to="/my-academy"
            className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
          >
            Back to My Academy
          </Link>
        )}
      </div>

      {isEditMode && existingAcademy?.approvalStatus === 'APPROVED' && (
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex items-start gap-3 text-xs text-sky-950">
          <Clock className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
          <div>
            <strong>Admin Re-Approval Required for Publishing Updates:</strong> Your current approved listing remains live while your edited details are reviewed by Admin. Once approved, all new changes will publish automatically.
          </div>
        </div>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Basic Info */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">1. Academy Basic &amp; Contact Info</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Academy Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Champions Elite Cricket & Kabaddi Academy"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Owner / Manager Name *</label>
              <input
                type="text"
                required
                value={ownerManagerName}
                onChange={(e) => setOwnerManagerName(e.target.value)}
                placeholder="e.g., Rajesh Sharma"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Mobile *</label>
              <input
                type="tel"
                required
                value={contactMobile}
                onChange={(e) => setContactMobile(e.target.value)}
                placeholder="e.g., +91 98765 43210"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="e.g., contact@youracademy.in"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Establishment Year</label>
              <input
                type="number"
                inputMode="numeric"
                value={establishmentYear}
                onChange={(e) => setEstablishmentYear(e.target.value)}
                placeholder="e.g., 2016"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Jaipur"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
              <input
                type="text"
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="e.g., Rajasthan"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Country *</label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g., India"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Address *</label>
              <input
                type="text"
                required
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="e.g., Plot 14, Stadium Road, Sector 4"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Google Maps Link (Optional)</label>
              <input
                type="url"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/..."
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Website URL (Optional)</label>
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://www.youracademy.com"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Instagram Link (Optional)</label>
              <input
                type="text"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="https://instagram.com/youracademy"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">YouTube Channel (Optional)</label>
              <input
                type="text"
                value={youtube}
                onChange={(e) => setYoutube(e.target.value)}
                placeholder="https://youtube.com/@youracademy"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">About Academy *</label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe training philosophy, grounds, safety, and athlete support..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={admissionOpen}
                onChange={(e) => setAdmissionOpen(e.target.checked)}
              />
              <span>Admissions Currently Open</span>
            </label>
          </div>
        </section>

        {/* Section 2: Mandatory 1-5 Academy Gallery Images */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                2. Academy Photos ({images.length}/5 Required) *
              </h2>
              <p className="text-xs text-slate-500">
                Upload at least 1 and up to 5 real photos of your training ground, indoor hall, or turf.
              </p>
            </div>
            {images.length < 5 && (
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                <span>{uploadingImages ? 'Uploading...' : 'Upload Photos'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  disabled={uploadingImages}
                  onChange={(e) => handleGalleryUpload(e.target.files)}
                />
              </label>
            )}
          </div>

          {images.length === 0 ? (
            <div className="border border-dashed border-amber-300 bg-amber-50/60 rounded-xl p-6 text-center text-xs text-amber-900 flex flex-col items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <span>At least 1 academy photo is mandatory to submit registration.</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {images.map((img, idx) => (
                <div key={`${img.fileId || img.url}-${idx}`} className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-video group">
                  <img
                    src={resolveApiMediaUrl(img.url)}
                    alt={`Academy upload ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-1.5 bg-slate-950/75 flex items-center justify-between text-[11px] text-white">
                    <button
                      type="button"
                      onClick={() => setPrimaryImage(idx)}
                      className={`inline-flex items-center gap-1 font-semibold ${
                        img.isPrimary ? 'text-amber-300' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <Star className={`w-3 h-3 ${img.isPrimary ? 'fill-current' : ''}`} />
                      {img.isPrimary ? 'Cover' : 'Set Cover'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      aria-label="Remove image"
                      className="text-red-300 hover:text-red-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 3: Optional Multi-Sport Programs */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                3. Sports Programs &amp; Game-Wise Fees (Optional)
              </h2>
              <p className="text-xs text-slate-500">
                Tap training days, select batch timings, pick age groups, and set separate fees per sport if needed.
              </p>
            </div>
            <button
              type="button"
              onClick={addSportProgram}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs"
            >
              <Plus className="w-4 h-4" />
              Add Sport Program
            </button>
          </div>

          {sports.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center space-y-2">
              <p className="text-xs text-slate-600">
                No sports added yet. Tap <strong>Add Sport Program</strong> to add Cricket, Football, Volleyball, or multiple sports with separate fees and schedules.
              </p>
              <button
                type="button"
                onClick={addSportProgram}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-800"
              >
                <Plus className="w-4 h-4" />
                Add First Sport Program
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {sports.map((sp, idx) => (
                <SportProgramEditorCard
                  key={sp.id || `sport-${idx}`}
                  program={sp}
                  index={idx}
                  totalSports={sports.length}
                  onChange={(updated) =>
                    setSports((prev) => prev.map((item, i) => (i === idx ? updated : item)))
                  }
                  onRemove={() => setSports((prev) => prev.filter((_, i) => i !== idx))}
                />
              ))}
            </div>
          )}
        </section>

        {/* Section 4: Optional Fees */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              4. General Fee Structure (Optional)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Default academy fee applied across games (unless a sport above has its own custom fee).
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { id: 'exact' as const, label: 'Show Exact Fees' },
              { id: 'starting' as const, label: 'Starting From Fees' },
              { id: 'contact' as const, label: 'Contact Academy for Fees' },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                aria-pressed={feeDisplayMode === mode.id}
                onClick={() => setFeeDisplayMode(mode.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  feeDisplayMode === mode.id
                    ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {feeDisplayMode !== 'contact' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Fee (₹)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={admissionFee}
                  onChange={(e) => setAdmissionFee(e.target.value)}
                  placeholder="e.g., 1500"
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Fee (₹)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={monthlyFee}
                  onChange={(e) => setMonthlyFee(e.target.value)}
                  placeholder="e.g., 2500"
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quarterly Fee (₹)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={quarterlyFee}
                  onChange={(e) => setQuarterlyFee(e.target.value)}
                  placeholder="e.g., 7000"
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Fee (₹)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={annualFee}
                  onChange={(e) => setAnnualFee(e.target.value)}
                  placeholder="e.g., 24000"
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-5 text-xs">
            <label className="inline-flex items-center gap-2 font-medium text-slate-700">
              <input
                type="checkbox"
                checked={trialClassAvailable}
                onChange={(e) => setTrialClassAvailable(e.target.checked)}
              />
              Trial Sessions Available
            </label>
            <label className="inline-flex items-center gap-2 font-medium text-slate-700">
              <input
                type="checkbox"
                checked={freeTrialAvailable}
                onChange={(e) => setFreeTrialAvailable(e.target.checked)}
              />
              Free Trial Available
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={scholarshipInfo}
              onChange={(e) => setScholarshipInfo(e.target.value)}
              placeholder="Scholarship / Fee concession info (optional)"
              className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={feeNotes}
              onChange={(e) => setFeeNotes(e.target.value)}
              placeholder="Additional fee notes (optional)"
              className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </section>

        {/* Section 5: Facilities & Conditional Hostel Details */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            5. Facilities &amp; Hostel
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            {FACILITY_OPTIONS.map((opt) => (
              <label
                key={opt.key}
                className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(facilities[opt.key])}
                  onChange={(e) =>
                    setFacilities((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                  }
                />
                <span className="font-medium text-slate-800">{opt.label}</span>
              </label>
            ))}
          </div>

          {facilities.hostelAvailable && (
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-bold text-sky-950">Hostel Details</h3>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-sky-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={separateBoysGirls}
                  onChange={(e) => setSeparateBoysGirls(e.target.checked)}
                />
                Separate Boys &amp; Girls Hostel Available
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-sky-900 mb-1">Hostel Fee (₹/mo)</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={hostelFee}
                    onChange={(e) => setHostelFee(e.target.value)}
                    placeholder="e.g., 5500"
                    className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-sky-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-sky-900 mb-1">Food / Mess Charges (₹/mo)</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={foodCharges}
                    onChange={(e) => setFoodCharges(e.target.value)}
                    placeholder="e.g., 3000"
                    className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-sky-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-sky-900 mb-1">Room Sharing</label>
                  <input
                    type="text"
                    value={roomSharingInfo}
                    onChange={(e) => setRoomSharingInfo(e.target.value)}
                    placeholder="e.g., 2 / 3 sharing"
                    className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-sky-300 rounded-lg"
                  />
                </div>
              </div>
              <textarea
                rows={2}
                value={hostelDetailsText}
                onChange={(e) => setHostelDetailsText(e.target.value)}
                placeholder="Hostel rules, warden supervision, and meal schedule..."
                className="w-full px-3 py-2 text-sm bg-white border border-sky-300 rounded-lg"
              />
            </div>
          )}
        </section>

        {/* Section 6: Optional Coaches */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">6. Coaches (Optional)</h2>
              <p className="text-xs text-slate-500">Highlight certified coaches and former athletes.</p>
            </div>
            <button
              type="button"
              onClick={addCoach}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              Add Coach
            </button>
          </div>

          {coaches.map((c, idx) => (
            <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {c.photoUrl ? (
                    <img
                      src={resolveApiMediaUrl(c.photoUrl)}
                      alt={c.name || `Coach ${idx + 1}`}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-300 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-slate-200 text-slate-600 flex items-center justify-center text-sm font-bold shrink-0">
                      {(c.name || 'C').trim().charAt(0).toUpperCase() || 'C'}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>
                        {uploadingCoachPhotoIdx === idx
                          ? 'Uploading...'
                          : c.photoUrl
                            ? 'Change Photo'
                            : 'Upload Coach Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={uploadingCoachPhotoIdx === idx}
                        onChange={(e) => handleCoachPhotoUpload(idx, e.target.files?.[0] || null)}
                      />
                    </label>
                    {c.photoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setCoaches((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, photoUrl: '' } : x))
                          )
                        }
                        className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-600 hover:text-red-600"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setCoaches((prev) => prev.filter((_, i) => i !== idx))}
                  className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Coach</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Coach Name *</label>
                  <input
                    type="text"
                    value={c.name}
                    onChange={(e) =>
                      setCoaches((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                    }
                    placeholder="e.g., Vikram Rathore"
                    className="w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Role / Designation</label>
                  <input
                    type="text"
                    value={c.role || ''}
                    onChange={(e) =>
                      setCoaches((prev) => prev.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)))
                    }
                    placeholder="e.g., Head Coach / Bowling Coach"
                    className="w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sport</label>
                  <input
                    type="text"
                    value={c.sportName || ''}
                    onChange={(e) =>
                      setCoaches((prev) => prev.map((x, i) => (i === idx ? { ...x, sportName: e.target.value } : x)))
                    }
                    placeholder="e.g., Cricket / Kabaddi"
                    className="w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Experience (Years)</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={80}
                    value={c.experienceYears ?? ''}
                    onChange={(e) =>
                      setCoaches((prev) =>
                        prev.map((x, i) =>
                          i === idx
                            ? {
                                ...x,
                                experienceYears: e.target.value === '' ? null : Number(e.target.value),
                              }
                            : x
                        )
                      )
                    }
                    placeholder="e.g., 8"
                    className="w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Qualifications &amp; Certifications</label>
                  <input
                    type="text"
                    value={c.qualifications || ''}
                    onChange={(e) =>
                      setCoaches((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, qualifications: e.target.value } : x))
                      )
                    }
                    placeholder="e.g., NIS Diploma / BCCI Level-1 / AFC C-License"
                    className="w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Coach Achievements &amp; Highlights</label>
                  <input
                    type="text"
                    value={c.achievements || ''}
                    onChange={(e) =>
                      setCoaches((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, achievements: e.target.value } : x))
                      )
                    }
                    placeholder="e.g., Ex-Ranji Player · Trained 15+ State & National athletes"
                    className="w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* Section 7: Mandatory Owner Identity Verification */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                7. Owner / Manager Identity Verification *
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Aadhaar numbers are AES-256-GCM encrypted and strictly masked. Documents are accessible only to authorized MaidanLive verification admins.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={verificationMethod === 'AADHAAR'}
              onClick={() => setVerificationMethod('AADHAAR')}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                verificationMethod === 'AADHAAR'
                  ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Aadhaar Verification
            </button>
            <button
              type="button"
              aria-pressed={verificationMethod === 'ALTERNATIVE_GOV_ID'}
              onClick={() => setVerificationMethod('ALTERNATIVE_GOV_ID')}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                verificationMethod === 'ALTERNATIVE_GOV_ID'
                  ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Alternative Government ID
            </button>
          </div>

          {verificationMethod === 'AADHAAR' ? (
            <div className="max-w-sm">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                12-Digit Aadhaar Number {isEditMode && hasExistingIdentityDoc ? '(Leave blank to keep existing)' : '*'}
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={14}
                value={aadhaarNumber}
                onChange={(e) => setAadhaarNumber(e.target.value)}
                placeholder={existingAcademy?.identityVerification?.aadhaarMasked || 'XXXX XXXX 1234'}
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={alternativeIdType}
                onChange={(e) => setAlternativeIdType(e.target.value)}
                placeholder="ID Type (Passport / PAN / Driving License)"
                className="min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={alternativeIdMasked}
                onChange={(e) => setAlternativeIdMasked(e.target.value)}
                placeholder="ID Reference Number"
                className="min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              {identityDocFileId || (isEditMode && hasExistingIdentityDoc) ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-semibold text-emerald-800">
                    Attached: {identityDocName || 'Existing Verified Document'}
                  </span>
                  {(identityDocMimeType === 'application/pdf' ||
                    identityDocName.toLowerCase().endsWith('.pdf')) && (
                    <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">
                      PDF
                    </span>
                  )}
                  {(identityDocMimeType.startsWith('image/') ||
                    /\.(jpg|jpeg|png|webp)$/i.test(identityDocName)) && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                      IMAGE
                    </span>
                  )}
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                  <span className="font-semibold text-slate-700">
                    Upload Aadhaar / Owner Identity Document (PDF, JPG, PNG, WebP — max 10 MB) *
                  </span>
                </>
              )}
            </div>

            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>
                {uploadingIdDoc
                  ? 'Uploading...'
                  : identityDocFileId || (isEditMode && hasExistingIdentityDoc)
                    ? 'Replace Document (PDF / Image)'
                    : 'Upload PDF or Image'}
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

          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I confirm that I am authorized to register this sports academy and consent to encrypted identity verification by MaidanLive.
            </span>
          </label>
        </section>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
          <Link
            to={isEditMode ? '/my-academy' : '/academies'}
            className="min-h-[48px] px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold text-center inline-flex items-center justify-center"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] px-6 py-3 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-bold shadow-sm disabled:opacity-50"
          >
            {submitting
              ? 'Submitting...'
              : isEditMode
                ? existingAcademy?.approvalStatus === 'APPROVED'
                  ? 'Submit Edits for Admin Approval'
                  : 'Save & Resubmit Academy'
                : 'Submit Academy for Verification'}
          </button>
        </div>
      </form>
    </div>
  );
}

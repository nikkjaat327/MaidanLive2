import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import {
  AlertTriangle,
  Building2,
  Camera,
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
import { createEmptySportProgram } from '../../utils/sportProgram.ts';
import { normalizeImageFileForUpload } from '../../utils/mediaProcessing.ts';
import { AppImage } from '../../components/common/AppImage.tsx';
import { MapPinPicker } from '../../components/common/MapPinPicker.tsx';
import { useFormDraft } from '../../hooks/useFormDraft.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import {
  pickNativeGalleryImagesAsFiles,
  pickNativeImageAsFile,
} from '../../services/native/cameraMediaService.ts';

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

const FACILITY_OPTIONS: Array<{ key: keyof AcademyFacilities; label: string; labelHi: string }> = [
  { key: 'hostelAvailable', label: 'Hostel Available', labelHi: 'हॉस्टल उपलब्ध' },
  { key: 'foodAvailable', label: 'Food / Mess Available', labelHi: 'भोजन / मेस उपलब्ध' },
  { key: 'transportAvailable', label: 'Transport Available', labelHi: 'परिवहन उपलब्ध' },
  { key: 'gymFitnessArea', label: 'Gym & Fitness Area', labelHi: 'जिम व फिटनेस क्षेत्र' },
  { key: 'indoorTrainingArea', label: 'Indoor Training Hall', labelHi: 'इनडोर ट्रेनिंग हॉल' },
  { key: 'outdoorGround', label: 'Outdoor Ground', labelHi: 'आउटडोर मैदान' },
  { key: 'swimmingPool', label: 'Swimming Pool', labelHi: 'स्विमिंग पूल' },
  { key: 'medicalFirstAid', label: 'Medical & First Aid', labelHi: 'मेडिकल व प्राथमिक उपचार' },
  { key: 'equipmentProvided', label: 'Training Equipment Provided', labelHi: 'ट्रेनिंग उपकरण उपलब्ध' },
  { key: 'changingRooms', label: 'Changing Rooms', labelHi: 'चेंजिंग रूम' },
  { key: 'washrooms', label: 'Clean Washrooms', labelHi: 'स्वच्छ वॉशरूम' },
  { key: 'parkingAvailable', label: 'Parking Area', labelHi: 'पार्किंग क्षेत्र' },
];

export function AcademyRegistrationPage() {
  const { customerUser } = useAuth();
  const { language } = useLanguage();
  const isHi = language === 'hi';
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
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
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
        setLatitude(typeof draft.latitude === 'number' ? draft.latitude : null);
        setLongitude(typeof draft.longitude === 'number' ? draft.longitude : null);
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
          setError(
            extractApiError(
              err,
              isHi
                ? 'संपादन के लिए अकादमी विवरण लोड करने में असमर्थ।'
                : 'Unable to load academy details for editing.'
            )
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingExisting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isEditMode, editAcademyId, customerUser?.id]);

  const academyDraftSnapshot = {
    name,
    description,
    ownerManagerName,
    contactMobile,
    contactEmail,
    city,
    stateName,
    country,
    fullAddress,
    googleMapsUrl,
    latitude,
    longitude,
    websiteUrl,
    establishmentYear,
    admissionOpen,
    instagram,
    youtube,
    sports,
    feeDisplayMode,
    admissionFee,
    monthlyFee,
    quarterlyFee,
    annualFee,
    trialClassAvailable,
    freeTrialAvailable,
    scholarshipInfo,
    feeNotes,
    facilities,
    separateBoysGirls,
    hostelFee,
    foodCharges,
    roomSharingInfo,
    hostelDetailsText,
    coaches,
  };

  const {
    hasRestoredDraft: hasRestoredAcademyDraft,
    clearDraft: clearAcademyDraft,
    dismissRestoredNotice: dismissAcademyDraftNotice,
  } = useFormDraft({
    storageKey:
      !isEditMode && customerUser?.id
        ? `maidanlive:draft:academy:${customerUser.id}`
        : null,
    value: academyDraftSnapshot,
    enabled: !isEditMode && Boolean(customerUser?.id),
    onRestore: (d) => {
      if (!d) return;
      if (d.name) setName(d.name);
      if (d.description) setDescription(d.description);
      if (d.ownerManagerName) setOwnerManagerName(d.ownerManagerName);
      if (d.contactMobile) setContactMobile(d.contactMobile);
      if (d.contactEmail) setContactEmail(d.contactEmail);
      if (d.city) setCity(d.city);
      if (d.stateName) setStateName(d.stateName);
      if (d.country) setCountry(d.country);
      if (d.fullAddress) setFullAddress(d.fullAddress);
      if (d.googleMapsUrl) setGoogleMapsUrl(d.googleMapsUrl);
      if (typeof d.latitude === 'number') setLatitude(d.latitude);
      if (typeof d.longitude === 'number') setLongitude(d.longitude);
      if (d.websiteUrl) setWebsiteUrl(d.websiteUrl);
      if (d.establishmentYear) setEstablishmentYear(d.establishmentYear);
      if (typeof d.admissionOpen === 'boolean') setAdmissionOpen(d.admissionOpen);
      if (d.instagram) setInstagram(d.instagram);
      if (d.youtube) setYoutube(d.youtube);
      if (Array.isArray(d.sports)) setSports(d.sports);
      if (d.feeDisplayMode) setFeeDisplayMode(d.feeDisplayMode);
      if (d.admissionFee) setAdmissionFee(d.admissionFee);
      if (d.monthlyFee) setMonthlyFee(d.monthlyFee);
      if (d.quarterlyFee) setQuarterlyFee(d.quarterlyFee);
      if (d.annualFee) setAnnualFee(d.annualFee);
      if (typeof d.trialClassAvailable === 'boolean') setTrialClassAvailable(d.trialClassAvailable);
      if (typeof d.freeTrialAvailable === 'boolean') setFreeTrialAvailable(d.freeTrialAvailable);
      if (d.scholarshipInfo) setScholarshipInfo(d.scholarshipInfo);
      if (d.feeNotes) setFeeNotes(d.feeNotes);
      if (d.facilities) setFacilities(d.facilities);
      if (typeof d.separateBoysGirls === 'boolean') setSeparateBoysGirls(d.separateBoysGirls);
      if (d.hostelFee) setHostelFee(d.hostelFee);
      if (d.foodCharges) setFoodCharges(d.foodCharges);
      if (d.roomSharingInfo) setRoomSharingInfo(d.roomSharingInfo);
      if (d.hostelDetailsText) setHostelDetailsText(d.hostelDetailsText);
      if (Array.isArray(d.coaches)) setCoaches(d.coaches);
    },
  });

  if (!customerUser) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <Building2 className="w-10 h-10 text-[#EA580C] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {isHi ? 'अपनी स्पोर्ट्स अकादमी पंजीकृत करने के लिए साइन इन करें' : 'Sign in to Register Your Sports Academy'}
          </h1>
          <p className="text-sm text-slate-600">
            {isHi
              ? 'अपनी अकादमी सूचीबद्ध करने, प्रवेश प्रबंधित करने और छात्रों की पूछताछ का जवाब देने के लिए MaidanLive खाता बनाएं या साइन इन करें।'
              : 'Create or sign in to a MaidanLive account to list your academy, manage admissions, and reply to live student enquiries.'}
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/login" className="px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold">
              {isHi ? 'साइन इन' : 'Sign In'}
            </Link>
            <Link to="/register" className="px-5 py-2.5 rounded-lg bg-slate-100 text-slate-800 text-sm font-semibold">
              {isHi ? 'खाता बनाएं' : 'Create Account'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleGalleryFiles = async (chosenFiles: File[]) => {
    if (chosenFiles.length === 0) return;
    const remaining = 5 - images.length;
    if (remaining <= 0) {
      setError(isHi ? 'अधिकतम 5 अकादमी फोटो की अनुमति है।' : 'Maximum 5 academy images are allowed.');
      return;
    }
    const chosen = chosenFiles.slice(0, remaining);
    setUploadingImages(true);
    setError(null);
    try {
      const uploaded: AcademyImageEntry[] = [];
      for (const file of chosen) {
        const preparedFile = await normalizeImageFileForUpload(file, 1600, 0.88);
        const res = await playerProfileService.uploadPublicImage(preparedFile, 'ACADEMY_IMAGE');
        uploaded.push({
          url: res.url,
          fileId: res.fileId,
          isPrimary: images.length === 0 && uploaded.length === 0,
          caption: '',
        });
      }
      setImages((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(extractApiError(err, isHi ? 'अकादमी फोटो अपलोड करने में विफल।' : 'Failed to upload academy image.'));
    } finally {
      setUploadingImages(false);
    }
  };

  const handleGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    await handleGalleryFiles(Array.from(files));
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
      setError(extractApiError(err, isHi ? 'मालिक का पहचान दस्तावेज़ अपलोड करने में विफल।' : 'Failed to upload owner identity document.'));
    } finally {
      setUploadingIdDoc(false);
    }
  };

  const addSportProgram = () => {
    setSports((prev) => [createEmptySportProgram(), ...prev]);
  };

  const handleCoachPhotoUpload = async (idx: number, file: File | null) => {
    if (!file) return;
    setUploadingCoachPhotoIdx(idx);
    setError(null);
    try {
      const preparedFile = await normalizeImageFileForUpload(file, 1000, 0.88);
      const res = await playerProfileService.uploadPublicImage(preparedFile, 'ACADEMY_IMAGE');
      setCoaches((prev) =>
        prev.map((c, i) => (i === idx ? { ...c, photoUrl: res.url } : c))
      );
    } catch (err) {
      setError(extractApiError(err, isHi ? 'कोच फोटो अपलोड करने में विफल।' : 'Failed to upload coach photo.'));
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
      setError(
        isHi
          ? 'कृपया सभी आवश्यक अकादमी बुनियादी, विवरण, संपर्क और पता फ़ील्ड भरें।'
          : 'Please complete all required academy basic, description, contact, and address fields.'
      );
      return;
    }
    if (images.length < 1 || images.length > 5) {
      setError(
        isHi
          ? 'सबमिट करने से पहले कम से कम 1 और अधिकतम 5 अकादमी फ़ोटो आवश्यक हैं।'
          : 'Between 1 and 5 academy images are required before submission.'
      );
      return;
    }
    const cleanedAadhaar = aadhaarNumber.replace(/[\s-]/g, '');
    const keepingExistingAadhaar = isEditMode && hasExistingIdentityDoc && cleanedAadhaar.length === 0;
    if (verificationMethod === 'AADHAAR' && !keepingExistingAadhaar && !/^\d{12}$/.test(cleanedAadhaar)) {
      setError(
        isHi
          ? 'कृपया मालिक सत्यापन के लिए वैध 12-अंकीय आधार संख्या दर्ज करें।'
          : 'Please enter a valid 12-digit Aadhaar number for Owner Verification.'
      );
      return;
    }
    if (verificationMethod === 'ALTERNATIVE_GOV_ID' && (!alternativeIdType.trim() || !alternativeIdMasked.trim())) {
      setError(
        isHi
          ? 'कृपया वैकल्पिक सरकारी आईडी विवरण दर्ज करें।'
          : 'Please enter alternative government ID details.'
      );
      return;
    }
    if (!identityDocFileId && !(isEditMode && hasExistingIdentityDoc)) {
      setError(
        isHi
          ? 'कृपया मालिक / प्रबंधक पहचान दस्तावेज़ (PDF या छवि) अपलोड करें।'
          : 'Please upload your Owner/Manager Identity Document (PDF or Image).'
      );
      return;
    }
    if (!consentAccepted) {
      setError(
        isHi
          ? 'कृपया पहचान सत्यापन और डेटा सहमति चेकबॉक्स को स्वीकार करें।'
          : 'Please confirm the identity verification & data consent checkbox.'
      );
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
        ...(typeof latitude === 'number' && typeof longitude === 'number'
          ? { latitude, longitude }
          : { latitude: null, longitude: null }),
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
            ? isHi
              ? 'अकादमी संपादन सबमिट किया गया! आपका अपडेट लाइव होने से पहले एडमिन की स्वीकृति आवश्यक है।'
              : 'Academy edits submitted! Admin approval is required before your updated details publish live.'
            : isHi
              ? 'अकादमी विवरण अपडेट कर समीक्षा के लिए सबमिट किए गए।'
              : 'Academy details updated and submitted for review.'
        );
        setTimeout(() => navigate('/my-academy'), 1100);
      } else {
        await academyService.createAcademy(payload);
        clearAcademyDraft();
        window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
        setSuccess(
          isHi
            ? 'अकादमी सत्यापन के लिए सबमिट हो गई! मेरी अकादमी डैशबोर्ड पर जा रहे हैं...'
            : 'Academy submitted for verification! Redirecting to My Academy dashboard...'
        );
        setTimeout(() => navigate('/my-academy'), 900);
      }
    } catch (err) {
      setError(
        extractApiError(
          err,
          isEditMode
            ? isHi
              ? 'अकादमी संपादन सबमिट करने में विफल।'
              : 'Failed to submit academy edits.'
            : isHi
              ? 'अकादमी पंजीकरण सबमिट करने में विफल।'
              : 'Failed to submit academy registration.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isEditMode) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <Building2 className="w-10 h-10 text-slate-500 mx-auto" />
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {isHi ? 'नई अकादमी पंजीकरण बंद है' : 'Academy Registration Closed'}
          </h1>
          <p className="text-sm text-slate-600">
            {isHi
              ? 'ग्राहक खातों से नई स्पोर्ट्स अकादमी बनाना वर्तमान में बंद है। आप निर्देशिका में सभी सत्यापित अकादमियां देख सकते हैं।'
              : 'New sports academy creation from user accounts is currently disabled. You can browse all verified academies in the directory.'}
          </p>
          <div className="flex justify-center pt-2">
            <Link
              to="/academies"
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              {isHi ? 'अकादमियों पर वापस जाएं' : 'Back to Academies'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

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
            {isEditMode
              ? isHi
                ? `अकादमी संपादित करें · ${existingAcademy?.name || ''}`
                : `Edit Academy · ${existingAcademy?.name || ''}`
              : isHi
                ? 'अपनी स्पोर्ट्स अकादमी पंजीकृत करें'
                : 'Register Your Sports Academy'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isEditMode
              ? isHi
                ? 'नीचे कोई भी विवरण, फ़ोटो, कार्यक्रम, शुल्क या सत्यापन दस्तावेज़ अपडेट करें।'
                : 'Update any details, photos, programs, fees, or verification documents below.'
              : isHi
                ? 'सार्वजनिक निर्देशिका में सूचीबद्ध होने के लिए अपनी अकादमी का विवरण, 1–5 सत्यापित फ़ोटो, वैकल्पिक खेल कार्यक्रम/शुल्क और मालिक की आईडी सबमिट करें।'
                : 'Submit your academy details, 1–5 verified photos, optional programs/fees, and owner ID to get listed in the public directory.'}
          </p>
        </div>
        {isEditMode && (
          <Link
            to="/my-academy"
            className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
          >
            {isHi ? 'मेरी अकादमी पर लौटें' : 'Back to My Academy'}
          </Link>
        )}
      </div>

      {isEditMode && existingAcademy?.approvalStatus === 'APPROVED' && (
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex items-start gap-3 text-xs text-sky-950">
          <Clock className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
          <div>
            <strong>
              {isHi
                ? 'अपडेट प्रकाशित करने के लिए एडमिन पुनः-स्वीकृति आवश्यक:'
                : 'Admin Re-Approval Required for Publishing Updates:'}
            </strong>{' '}
            {isHi
              ? 'एडमिन द्वारा आपके संपादित विवरण की समीक्षा तक आपकी वर्तमान स्वीकृत लिस्टिंग लाइव रहेगी। स्वीकृत होते ही नए बदलाव स्वतः प्रकाशित हो जाएंगे।'
              : 'Your current approved listing remains live while your edited details are reviewed by Admin. Once approved, all new changes will publish automatically.'}
          </div>
        </div>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {hasRestoredAcademyDraft && !isEditMode && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
          <span className="font-semibold">
            {isHi
              ? 'सहेजा गया अकादमी पंजीकरण ड्राफ़्ट स्वतः पुनर्स्थापित हो गया।'
              : 'Saved academy registration draft restored automatically.'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={dismissAcademyDraftNotice}
              className="px-2.5 py-1 rounded bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100"
            >
              {isHi ? 'रखें' : 'Keep'}
            </button>
            <button
              type="button"
              onClick={() => {
                clearAcademyDraft();
                setName('');
                setDescription('');
                setFullAddress('');
                setGoogleMapsUrl('');
                setLatitude(null);
                setLongitude(null);
              }}
              className="px-2.5 py-1 rounded bg-red-50 border border-red-200 text-red-700 font-semibold hover:bg-red-100"
            >
              {isHi ? 'ड्राफ़्ट हटाएं' : 'Discard Draft'}
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Basic Info */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {isHi ? '1. अकादमी की बुनियादी व संपर्क जानकारी' : '1. Academy Basic & Contact Info'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'अकादमी का नाम *' : 'Academy Name *'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isHi ? 'जैसे, चैंपियंस एलीट क्रिकेट एवं कबड्डी अकादमी' : 'e.g., Champions Elite Cricket & Kabaddi Academy'}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'मालिक / प्रबंधक का नाम *' : 'Owner / Manager Name *'}
              </label>
              <input
                type="text"
                required
                value={ownerManagerName}
                onChange={(e) => setOwnerManagerName(e.target.value)}
                placeholder={isHi ? 'जैसे, राजेश शर्मा' : 'e.g., Rajesh Sharma'}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'संपर्क मोबाइल *' : 'Contact Mobile *'}
              </label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'संपर्क ईमेल' : 'Contact Email'}
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="e.g., contact@youracademy.in"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'स्थापना वर्ष' : 'Establishment Year'}
              </label>
              <input
                type="number"
                inputMode="numeric"
                value={establishmentYear}
                onChange={(e) => setEstablishmentYear(e.target.value)}
                placeholder={isHi ? 'जैसे, 2016' : 'e.g., 2016'}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'शहर *' : 'City *'}
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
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
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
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
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder={isHi ? 'जैसे, भारत' : 'e.g., India'}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'पूरा पता *' : 'Full Address *'}
              </label>
              <input
                type="text"
                required
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder={isHi ? 'जैसे, प्लॉट 14, स्टेडियम रोड, सेक्टर 4' : 'e.g., Plot 14, Stadium Road, Sector 4'}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'Google मैप्स लिंक (वैकल्पिक)' : 'Google Maps Link (Optional)'}
              </label>
              <input
                type="url"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/..."
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <MapPinPicker
                latitude={latitude}
                longitude={longitude}
                locationLabel={[fullAddress, city, stateName].filter(Boolean).join(', ')}
                onChange={(pin) => {
                  setLatitude(pin.latitude);
                  setLongitude(pin.longitude);
                  if (!city.trim() && pin.city) setCity(pin.city);
                  if (!stateName.trim() && pin.state) setStateName(pin.state);
                  if (!fullAddress.trim() && pin.addressLabel) setFullAddress(pin.addressLabel);
                  if (!googleMapsUrl.trim() && pin.googleMapsUrl) setGoogleMapsUrl(pin.googleMapsUrl);
                }}
                onClear={() => {
                  setLatitude(null);
                  setLongitude(null);
                }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'वेबसाइट URL (वैकल्पिक)' : 'Website URL (Optional)'}
              </label>
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://www.youracademy.com"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'इंस्टाग्राम लिंक (वैकल्पिक)' : 'Instagram Link (Optional)'}
              </label>
              <input
                type="text"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="https://instagram.com/youracademy"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'यूट्यूब चैनल (वैकल्पिक)' : 'YouTube Channel (Optional)'}
              </label>
              <input
                type="text"
                value={youtube}
                onChange={(e) => setYoutube(e.target.value)}
                placeholder="https://youtube.com/@youracademy"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'अकादमी के बारे में *' : 'About Academy *'}
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  isHi
                    ? 'प्रशिक्षण दृष्टिकोण, मैदान, सुरक्षा और खिलाड़ी सहायता के बारे में बताएं...'
                    : 'Describe training philosophy, grounds, safety, and athlete support...'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={admissionOpen}
                onChange={(e) => setAdmissionOpen(e.target.checked)}
              />
              <span>{isHi ? 'प्रवेश अभी खुले हैं' : 'Admissions Currently Open'}</span>
            </label>
          </div>
        </section>

        {/* Section 2: Mandatory 1-5 Academy Gallery Images */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {isHi ? `2. अकादमी फ़ोटो (${images.length}/5 आवश्यक) *` : `2. Academy Photos (${images.length}/5 Required) *`}
              </h2>
              <p className="text-xs text-slate-500">
                {isHi
                  ? 'अपने प्रशिक्षण मैदान, इनडोर हॉल या टर्फ की कम से कम 1 और अधिकतम 5 वास्तविक फ़ोटो अपलोड करें।'
                  : 'Upload at least 1 and up to 5 real photos of your training ground, indoor hall, or turf.'}
              </p>
            </div>
            {images.length < 5 && (
              Capacitor.isNativePlatform() ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadingImages}
                    onClick={() => {
                      void pickNativeImageAsFile({
                        source: 'CAMERA',
                        quality: 86,
                        fileNamePrefix: 'academy',
                      })
                        .then((f) => f && handleGalleryFiles([f]))
                        .catch((err) => setError(err instanceof Error ? err.message : 'Camera error.'));
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold disabled:opacity-50"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{isHi ? 'कैमरा' : 'Camera'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={uploadingImages}
                    onClick={() => {
                      void pickNativeGalleryImagesAsFiles({
                        limit: Math.max(1, 5 - images.length),
                        quality: 86,
                        fileNamePrefix: 'academy',
                      })
                        .then((fs) => {
                          if (fs.length > 0) void handleGalleryFiles(fs);
                        })
                        .catch((err) => setError(err instanceof Error ? err.message : 'Gallery error.'));
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>
                      {uploadingImages ? (isHi ? 'अपलोड हो रहा है...' : 'Uploading...') : isHi ? 'फ़ोटो अपलोड करें' : 'Upload Photos'}
                    </span>
                  </button>
                </div>
              ) : (
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                  <ImagePlus className="w-4 h-4" />
                  <span>
                    {uploadingImages ? (isHi ? 'अपलोड हो रहा है...' : 'Uploading...') : isHi ? 'फ़ोटो अपलोड करें' : 'Upload Photos'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    disabled={uploadingImages}
                    onChange={(e) => handleGalleryUpload(e.target.files)}
                  />
                </label>
              )
            )}
          </div>

          {images.length === 0 ? (
            <div className="border border-dashed border-amber-300 bg-amber-50/60 rounded-xl p-6 text-center text-xs text-amber-900 flex flex-col items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <span>
                {isHi ? 'पंजीकरण सबमिट करने के लिए कम से कम 1 अकादमी फ़ोटो अनिवार्य है।' : 'At least 1 academy photo is mandatory to submit registration.'}
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {images.map((img, idx) => (
                <div key={`${img.fileId || img.url}-${idx}`} className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-video group">
                  <AppImage
                    src={img.url}
                    alt={`Academy upload ${idx + 1}`}
                    variant="academy"
                    maxWidth={360}
                    showRetryButton
                    className="w-full h-full"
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
                      {img.isPrimary ? (isHi ? 'कवर' : 'Cover') : isHi ? 'कवर सेट करें' : 'Set Cover'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      aria-label={isHi ? 'फ़ोटो हटाएं' : 'Remove image'}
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
                {isHi ? '3. खेल कार्यक्रम व खेल-वार शुल्क (वैकल्पिक)' : '3. Sports Programs & Game-Wise Fees (Optional)'}
              </h2>
              <p className="text-xs text-slate-500">
                {isHi
                  ? 'प्रशिक्षण दिन चुनें, बैच समय सेट करें, आयु वर्ग चुनें और आवश्यकतानुसार प्रत्येक खेल के लिए अलग शुल्क तय करें।'
                  : 'Tap training days, select batch timings, pick age groups, and set separate fees per sport if needed.'}
              </p>
            </div>
            <button
              type="button"
              onClick={addSportProgram}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs"
            >
              <Plus className="w-4 h-4" />
              {isHi ? 'खेल कार्यक्रम जोड़ें' : 'Add Sport Program'}
            </button>
          </div>

          {sports.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center space-y-2">
              <p className="text-xs text-slate-600">
                {isHi ? (
                  <>
                    अभी कोई खेल नहीं जोड़ा गया है। अलग शुल्क और समय के साथ क्रिकेट, फ़ुटबॉल, वॉलीबॉल या कई खेल जोड़ने के लिए{' '}
                    <strong>खेल कार्यक्रम जोड़ें</strong> दबाएं।
                  </>
                ) : (
                  <>
                    No sports added yet. Tap <strong>Add Sport Program</strong> to add Cricket, Football, Volleyball, or multiple sports with separate fees and schedules.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={addSportProgram}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-800"
              >
                <Plus className="w-4 h-4" />
                {isHi ? 'पहला खेल कार्यक्रम जोड़ें' : 'Add First Sport Program'}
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
              {isHi ? '4. सामान्य शुल्क संरचना (वैकल्पिक)' : '4. General Fee Structure (Optional)'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isHi
                ? 'सभी खेलों पर लागू डिफ़ॉल्ट अकादमी शुल्क (जब तक ऊपर किसी खेल का अलग कस्टम शुल्क न हो)।'
                : 'Default academy fee applied across games (unless a sport above has its own custom fee).'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { id: 'exact' as const, label: isHi ? 'सटीक शुल्क दिखाएं' : 'Show Exact Fees' },
              { id: 'starting' as const, label: isHi ? 'न्यूनतम शुल्क से शुरू' : 'Starting From Fees' },
              { id: 'contact' as const, label: isHi ? 'शुल्क के लिए अकादमी से संपर्क करें' : 'Contact Academy for Fees' },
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'प्रवेश शुल्क (₹)' : 'Admission Fee (₹)'}
                </label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'मासिक शुल्क (₹)' : 'Monthly Fee (₹)'}
                </label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'तिमाही शुल्क (₹)' : 'Quarterly Fee (₹)'}
                </label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'वार्षिक शुल्क (₹)' : 'Annual Fee (₹)'}
                </label>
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
              {isHi ? 'ट्रायल सत्र उपलब्ध' : 'Trial Sessions Available'}
            </label>
            <label className="inline-flex items-center gap-2 font-medium text-slate-700">
              <input
                type="checkbox"
                checked={freeTrialAvailable}
                onChange={(e) => setFreeTrialAvailable(e.target.checked)}
              />
              {isHi ? 'निःशुल्क ट्रायल उपलब्ध' : 'Free Trial Available'}
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={scholarshipInfo}
              onChange={(e) => setScholarshipInfo(e.target.value)}
              placeholder={isHi ? 'छात्रवृत्ति / शुल्क रियायत जानकारी (वैकल्पिक)' : 'Scholarship / Fee concession info (optional)'}
              className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={feeNotes}
              onChange={(e) => setFeeNotes(e.target.value)}
              placeholder={isHi ? 'अतिरिक्त शुल्क नोट्स (वैकल्पिक)' : 'Additional fee notes (optional)'}
              className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </section>

        {/* Section 5: Facilities & Conditional Hostel Details */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {isHi ? '5. सुविधाएं एवं हॉस्टल' : '5. Facilities & Hostel'}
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
                <span className="font-medium text-slate-800">{isHi ? opt.labelHi : opt.label}</span>
              </label>
            ))}
          </div>

          {facilities.hostelAvailable && (
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-bold text-sky-950">{isHi ? 'हॉस्टल विवरण' : 'Hostel Details'}</h3>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-sky-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={separateBoysGirls}
                  onChange={(e) => setSeparateBoysGirls(e.target.checked)}
                />
                {isHi ? 'लड़कों व लड़कियों के लिए अलग हॉस्टल उपलब्ध' : 'Separate Boys & Girls Hostel Available'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-sky-900 mb-1">
                    {isHi ? 'हॉस्टल शुल्क (₹/माह)' : 'Hostel Fee (₹/mo)'}
                  </label>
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
                  <label className="block text-xs font-semibold text-sky-900 mb-1">
                    {isHi ? 'भोजन / मेस शुल्क (₹/माह)' : 'Food / Mess Charges (₹/mo)'}
                  </label>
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
                  <label className="block text-xs font-semibold text-sky-900 mb-1">
                    {isHi ? 'रूम शेयरिंग' : 'Room Sharing'}
                  </label>
                  <input
                    type="text"
                    value={roomSharingInfo}
                    onChange={(e) => setRoomSharingInfo(e.target.value)}
                    placeholder={isHi ? 'जैसे, 2 / 3 शेयरिंग' : 'e.g., 2 / 3 sharing'}
                    className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-sky-300 rounded-lg"
                  />
                </div>
              </div>
              <textarea
                rows={2}
                value={hostelDetailsText}
                onChange={(e) => setHostelDetailsText(e.target.value)}
                placeholder={isHi ? 'हॉस्टल नियम, वार्डन देखरेख और भोजन समय...' : 'Hostel rules, warden supervision, and meal schedule...'}
                className="w-full px-3 py-2 text-sm bg-white border border-sky-300 rounded-lg"
              />
            </div>
          )}
        </section>

        {/* Section 6: Optional Coaches */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {isHi ? '6. कोच (वैकल्पिक)' : '6. Coaches (Optional)'}
              </h2>
              <p className="text-xs text-slate-500">
                {isHi ? 'प्रमाणित कोच और पूर्व खिलाड़ियों का विवरण दिखाएं।' : 'Highlight certified coaches and former athletes.'}
              </p>
            </div>
            <button
              type="button"
              onClick={addCoach}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              {isHi ? 'कोच जोड़ें' : 'Add Coach'}
            </button>
          </div>

          {coaches.map((c, idx) => (
            <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {c.photoUrl ? (
                    <AppImage
                      src={c.photoUrl}
                      alt={c.name || `Coach ${idx + 1}`}
                      name={c.name || `Coach ${idx + 1}`}
                      variant="player"
                      maxWidth={160}
                      className="w-14 h-14 rounded-xl border border-slate-300 shrink-0"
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
                          ? isHi
                            ? 'अपलोड हो रहा है...'
                            : 'Uploading...'
                          : c.photoUrl
                            ? isHi
                              ? 'फ़ोटो बदलें'
                              : 'Change Photo'
                            : isHi
                              ? 'कोच फ़ोटो अपलोड करें'
                              : 'Upload Coach Photo'}
                      </span>
                      {Capacitor.isNativePlatform() && (
                        <button
                          type="button"
                          disabled={uploadingCoachPhotoIdx === idx}
                          onClick={(e) => {
                            e.preventDefault();
                            void pickNativeImageAsFile({
                              source: 'PROMPT',
                              quality: 86,
                              fileNamePrefix: 'coach',
                            })
                              .then((f) => f && handleCoachPhotoUpload(idx, f))
                              .catch((err) => setError(err instanceof Error ? err.message : 'Camera/Gallery error.'));
                          }}
                          className="sr-only"
                          aria-hidden="true"
                        />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingCoachPhotoIdx === idx}
                        onClick={(e) => {
                          if (Capacitor.isNativePlatform()) {
                            e.preventDefault();
                            void pickNativeImageAsFile({
                              source: 'PROMPT',
                              quality: 86,
                              fileNamePrefix: 'coach',
                            })
                              .then((f) => f && handleCoachPhotoUpload(idx, f))
                              .catch((err) => setError(err instanceof Error ? err.message : 'Camera/Gallery error.'));
                          }
                        }}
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
                        {isHi ? 'फ़ोटो हटाएं' : 'Remove Photo'}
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
                  <span>{isHi ? 'कोच हटाएं' : 'Remove Coach'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {isHi ? 'कोच का नाम *' : 'Coach Name *'}
                  </label>
                  <input
                    type="text"
                    value={c.name}
                    onChange={(e) =>
                      setCoaches((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                    }
                    placeholder={isHi ? 'जैसे, विक्रम राठौड़' : 'e.g., Vikram Rathore'}
                    className="w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {isHi ? 'भूमिका / पद' : 'Role / Designation'}
                  </label>
                  <input
                    type="text"
                    value={c.role || ''}
                    onChange={(e) =>
                      setCoaches((prev) => prev.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)))
                    }
                    placeholder={isHi ? 'जैसे, मुख्य कोच / बॉलिंग कोच' : 'e.g., Head Coach / Bowling Coach'}
                    className="w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {isHi ? 'खेल' : 'Sport'}
                  </label>
                  <input
                    type="text"
                    value={c.sportName || ''}
                    onChange={(e) =>
                      setCoaches((prev) => prev.map((x, i) => (i === idx ? { ...x, sportName: e.target.value } : x)))
                    }
                    placeholder={isHi ? 'जैसे, क्रिकेट / कबड्डी' : 'e.g., Cricket / Kabaddi'}
                    className="w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {isHi ? 'अनुभव (वर्ष)' : 'Experience (Years)'}
                  </label>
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
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {isHi ? 'योग्यता व प्रमाणपत्र' : 'Qualifications & Certifications'}
                  </label>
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
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {isHi ? 'कोच की उपलब्धियाँ व मुख्य बिंदु' : 'Coach Achievements & Highlights'}
                  </label>
                  <input
                    type="text"
                    value={c.achievements || ''}
                    onChange={(e) =>
                      setCoaches((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, achievements: e.target.value } : x))
                      )
                    }
                    placeholder={
                      isHi
                        ? 'जैसे, पूर्व रणजी खिलाड़ी · 15+ राज्य व राष्ट्रीय खिलाड़ियों को प्रशिक्षण'
                        : 'e.g., Ex-Ranji Player · Trained 15+ State & National athletes'
                    }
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
                {isHi ? '7. मालिक / प्रबंधक पहचान सत्यापन *' : '7. Owner / Manager Identity Verification *'}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {isHi
                  ? 'आधार संख्या AES-256-GCM द्वारा एन्क्रिप्टेड और मास्क की जाती है। दस्तावेज़ केवल अधिकृत MaidanLive सत्यापन एडमिन को ही दिखाई देते हैं।'
                  : 'Aadhaar numbers are AES-256-GCM encrypted and strictly masked. Documents are accessible only to authorized MaidanLive verification admins.'}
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
              {isHi ? 'आधार सत्यापन' : 'Aadhaar Verification'}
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
              {isHi ? 'वैकल्पिक सरकारी आईडी' : 'Alternative Government ID'}
            </button>
          </div>

          {verificationMethod === 'AADHAAR' ? (
            <div className="max-w-sm">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? '12-अंकीय आधार संख्या' : '12-Digit Aadhaar Number'}{' '}
                {isEditMode && hasExistingIdentityDoc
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
                placeholder={isHi ? 'आईडी प्रकार (पासपोर्ट / पैन / ड्राइविंग लाइसेंस)' : 'ID Type (Passport / PAN / Driving License)'}
                className="min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={alternativeIdMasked}
                onChange={(e) => setAlternativeIdMasked(e.target.value)}
                placeholder={isHi ? 'आईडी संदर्भ संख्या' : 'ID Reference Number'}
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
                    {isHi ? 'संलग्न: ' : 'Attached: '}
                    {identityDocName || (isHi ? 'मौजूदा सत्यापित दस्तावेज़' : 'Existing Verified Document')}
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
                    {isHi
                      ? 'आधार / मालिक पहचान दस्तावेज़ अपलोड करें (PDF, JPG, PNG, WebP — अधिकतम 10 MB) *'
                      : 'Upload Aadhaar / Owner Identity Document (PDF, JPG, PNG, WebP — max 10 MB) *'}
                  </span>
                </>
              )}
            </div>

            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>
                {uploadingIdDoc
                  ? isHi
                    ? 'अपलोड हो रहा है...'
                    : 'Uploading...'
                  : identityDocFileId || (isEditMode && hasExistingIdentityDoc)
                    ? isHi
                      ? 'दस्तावेज़ बदलें (PDF / छवि)'
                      : 'Replace Document (PDF / Image)'
                    : isHi
                      ? 'PDF या छवि अपलोड करें'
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
              {isHi
                ? 'मैं पुष्टि करता हूँ कि मैं इस स्पोर्ट्स अकादमी को पंजीकृत करने के लिए अधिकृत हूँ और MaidanLive द्वारा एन्क्रिप्टेड पहचान सत्यापन के लिए सहमति देता हूँ।'
                : 'I confirm that I am authorized to register this sports academy and consent to encrypted identity verification by MaidanLive.'}
            </span>
          </label>
        </section>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
          <Link
            to={isEditMode ? '/my-academy' : '/academies'}
            className="min-h-[48px] px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold text-center inline-flex items-center justify-center"
          >
            {isHi ? 'रद्द करें' : 'Cancel'}
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] px-6 py-3 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-bold shadow-sm disabled:opacity-50"
          >
            {submitting
              ? isHi
                ? 'सबमिट हो रहा है...'
                : 'Submitting...'
              : isEditMode
                ? existingAcademy?.approvalStatus === 'APPROVED'
                  ? isHi
                    ? 'एडमिन स्वीकृति के लिए संपादन सबमिट करें'
                    : 'Submit Edits for Admin Approval'
                  : isHi
                    ? 'अकादमी सहेजें व पुनः सबमिट करें'
                    : 'Save & Resubmit Academy'
                : isHi
                  ? 'सत्यापन के लिए अकादमी सबमिट करें'
                  : 'Submit Academy for Verification'}
          </button>
        </div>
      </form>
    </div>
  );
}

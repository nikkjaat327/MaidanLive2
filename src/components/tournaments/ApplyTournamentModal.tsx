import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Check,
  FileCheck2,
  Link as LinkIcon,
  Loader2,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import type {
  StoredDocMeta,
  TournamentCreationConfig,
  TournamentCustomAwardField,
  TournamentData,
  TournamentFormat,
  TournamentPaymentMode,
  TournamentPrizesConfig,
  VenueData,
} from '../../types/index.ts';
import { SPORT_OPTIONS, type SportOption } from '../../constants/sports.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { isPlayerIdRequiredApiError } from '../../utils/playerIdGate.ts';
import { safeExternalUrl } from '../../utils/safeUrl.ts';
import { computeDateDrivenTournamentStatus } from '../../utils/tournamentStatus.ts';
import { Modal } from '../common/Modal.tsx';
import { FeedbackBanner } from '../common/FeedbackBanner.tsx';
import { DocumentUploadField } from '../common/DocumentUploadField.tsx';
import { TournamentGalleryUploadField } from '../common/TournamentGalleryUploadField.tsx';
import { MapPinPicker } from '../common/MapPinPicker.tsx';
import { useFormDraft } from '../../hooks/useFormDraft.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';

type ApplyStepIndex = 0 | 1 | 2 | 3;

function getApplySteps(isHi: boolean): Array<{ id: ApplyStepIndex; title: string; subtitle: string }> {
  return isHi
    ? [
        { id: 0, title: 'मूल विवरण और खेल', subtitle: 'नाम, खेल, सीज़न और लोगो' },
        { id: 1, title: 'प्रारूप और मैदान', subtitle: 'ब्रैकेट प्रारूप, तिथियां और मैदान' },
        { id: 2, title: 'टीम और शुल्क', subtitle: 'पंजीकरण नियम और टीम शुल्क' },
        { id: 3, title: 'पुरस्कार, नियम और KYC', subtitle: 'पुरस्कार, नियम और सत्यापन' },
      ]
    : [
        { id: 0, title: 'Basics & Sport', subtitle: 'Name, sport, season & logo' },
        { id: 1, title: 'Format & Venue', subtitle: 'Bracket format, dates & ground' },
        { id: 2, title: 'Teams & Fees', subtitle: 'Registration rules & team fees' },
        { id: 3, title: 'Prizes, Rules & KYC', subtitle: 'Awards, rules & verification' },
      ];
}

interface ApplyTournamentModalProps {
  open: boolean;
  onClose: () => void;
  initialApplication?: TournamentData | null;
  mode?: 'create' | 'edit' | 'post_approval_edit';
  draftUserId?: string;
  defaultApplicantName?: string;
  defaultApplicantPhone?: string;
  onSuccess: (tournament: TournamentData, message: string) => void;
  onPlayerIdRequired?: () => void;
}

export function ApplyTournamentModal({
  open,
  onClose,
  initialApplication = null,
  mode,
  draftUserId = 'anon',
  defaultApplicantName = '',
  defaultApplicantPhone = '',
  onSuccess,
  onPlayerIdRequired,
}: ApplyTournamentModalProps) {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const applySteps = getApplySteps(isHi);
  const effectiveMode: 'create' | 'edit' | 'post_approval_edit' =
    mode || (initialApplication ? 'edit' : 'create');
  const isPostApprovalEdit = effectiveMode === 'post_approval_edit';

  const [step, setStep] = useState<ApplyStepIndex>(0);
  const [config, setConfig] = useState<TournamentCreationConfig | null>(null);
  const [venues, setVenues] = useState<VenueData[]>([]);
  const [loadingConfig, setLoadingConfig] = useState(false);

  // Step 1: Basics & Sport
  const [name, setName] = useState('');
  const [sportType, setSportType] = useState<SportOption>('Cricket');
  const [season, setSeason] = useState('');
  const [organizerName, setOrganizerName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [description, setDescription] = useState('');

  // Step 2: Format, Dates & Venue
  const [format, setFormat] = useState<TournamentFormat>('KNOCKOUT');
  const [groupCount, setGroupCount] = useState('2');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [venueId, setVenueId] = useState('');
  const [location, setLocation] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  // Step 3: Registration & Payment Mode
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [requireRosterApproval, setRequireRosterApproval] = useState(true);
  const [paymentMode, setPaymentMode] = useState<TournamentPaymentMode>('NONE');
  const [registrationFee, setRegistrationFee] = useState('0');
  const [securityDepositAmount, setSecurityDepositAmount] = useState('0');
  const [refundPolicy, setRefundPolicy] = useState('');
  const [paymentInstructions, setPaymentInstructions] = useState('');

  // Step 4: Prizes, Rules & KYC
  const [prizeMoney, setPrizeMoney] = useState('');
  const [firstPrizeAmount, setFirstPrizeAmount] = useState('');
  const [firstPrizeLabel, setFirstPrizeLabel] = useState('');
  const [secondPrizeAmount, setSecondPrizeAmount] = useState('');
  const [secondPrizeLabel, setSecondPrizeLabel] = useState('');
  const [thirdPrizeAmount, setThirdPrizeAmount] = useState('');
  const [thirdPrizeLabel, setThirdPrizeLabel] = useState('');
  const [customAwardFields, setCustomAwardFields] = useState<TournamentCustomAwardField[]>([]);
  const [rules, setRules] = useState('');
  const [qualificationRules, setQualificationRules] = useState('');

  const [applicantPhone, setApplicantPhone] = useState('');
  const [aadhaarMode, setAadhaarMode] = useState<'UPLOAD' | 'LINK'>('UPLOAD');
  const [aadhaarDocMeta, setAadhaarDocMeta] = useState<StoredDocMeta | null>(null);
  const [aadhaarDocFileId, setAadhaarDocFileId] = useState<string>('');
  const [aadhaarDriveLink, setAadhaarDriveLink] = useState('');

  const [feeProofMode, setFeeProofMode] = useState<'UPLOAD' | 'LINK'>('UPLOAD');
  const [feeProofMeta, setFeeProofMeta] = useState<StoredDocMeta | null>(null);
  const [feeProofFileId, setFeeProofFileId] = useState<string>('');
  const [feeProofLink, setFeeProofLink] = useState('');
  const [feePaymentRef, setFeePaymentRef] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setError(null);
    setLoadingConfig(true);
    Promise.all([
      platformOpsService.getTournamentCreationConfig().catch(() => null),
      platformOpsService.listVenues().catch(() => [] as VenueData[]),
    ])
      .then(([cfg, vList]) => {
        setConfig(cfg);
        setVenues(vList || []);
      })
      .finally(() => setLoadingConfig(false));

    if (initialApplication) {
      setName(initialApplication.name || '');
      setSportType(initialApplication.sportType || 'Cricket');
      setSeason(initialApplication.season || '');
      setOrganizerName(initialApplication.organizerName || defaultApplicantName || '');
      setLogoUrl(initialApplication.logoUrl || '');
      setGalleryImages(
        Array.isArray(initialApplication.galleryImages)
          ? initialApplication.galleryImages.slice(0, 3)
          : []
      );
      setDescription(initialApplication.description || '');

      setFormat(initialApplication.format || 'KNOCKOUT');
      setGroupCount(String(initialApplication.groupCount || 2));
      setStartDate(initialApplication.startDate ? initialApplication.startDate.slice(0, 10) : '');
      setEndDate(initialApplication.endDate ? initialApplication.endDate.slice(0, 10) : '');
      setVenueId(
        typeof initialApplication.venueId === 'object' && initialApplication.venueId
          ? initialApplication.venueId.id || initialApplication.venueId._id || ''
          : initialApplication.venueId || ''
      );
      setLocation(initialApplication.location || '');
      setGoogleMapsUrl(initialApplication.googleMapsUrl || '');
      setLatitude(
        typeof initialApplication.latitude === 'number' ? initialApplication.latitude : null
      );
      setLongitude(
        typeof initialApplication.longitude === 'number' ? initialApplication.longitude : null
      );

      setRegistrationOpen(initialApplication.registrationOpen !== false);
      setRequireRosterApproval(initialApplication.requireRosterApproval !== false);
      const derivedMode: TournamentPaymentMode =
        initialApplication.paymentMode ||
        ((initialApplication.securityDepositAmount || 0) > 0
          ? 'SECURITY_DEPOSIT'
          : (initialApplication.registrationFee || 0) > 0
            ? 'ENTRY_FEE'
            : 'NONE');
      setPaymentMode(derivedMode);
      setRegistrationFee(String(initialApplication.registrationFee ?? 0));
      setSecurityDepositAmount(String(initialApplication.securityDepositAmount ?? 0));
      setRefundPolicy(initialApplication.refundPolicy || '');
      setPaymentInstructions(initialApplication.paymentInstructions || '');

      setPrizeMoney(initialApplication.prizeMoney || '');
      setFirstPrizeAmount(initialApplication.prizes?.first?.amount || '');
      setFirstPrizeLabel(initialApplication.prizes?.first?.label || '');
      setSecondPrizeAmount(initialApplication.prizes?.second?.amount || '');
      setSecondPrizeLabel(initialApplication.prizes?.second?.label || '');
      setThirdPrizeAmount(initialApplication.prizes?.third?.amount || '');
      setThirdPrizeLabel(initialApplication.prizes?.third?.label || '');
      setCustomAwardFields(
        Array.isArray(initialApplication.customAwardFields)
          ? initialApplication.customAwardFields.map((f) => ({ ...f }))
          : []
      );
      setRules(initialApplication.rules || '');
      setQualificationRules(initialApplication.qualificationRules || '');

      setApplicantPhone(initialApplication.applicantPhone || defaultApplicantPhone || '');

      const hasDriveLink =
        Boolean(initialApplication.aadhaarDriveLink) && !initialApplication.aadhaarDocFileId;
      setAadhaarMode(hasDriveLink || initialApplication.aadhaarInputMode === 'LINK' ? 'LINK' : 'UPLOAD');
      setAadhaarDocMeta(initialApplication.aadhaarDocMeta || null);
      setAadhaarDocFileId(
        initialApplication.aadhaarDocFileId || initialApplication.aadhaarDocMeta?.fileId || ''
      );
      setAadhaarDriveLink(initialApplication.aadhaarDriveLink || '');

      const hasFeeLink =
        Boolean(initialApplication.creationFeeProofLink) && !initialApplication.creationFeeProofFileId;
      setFeeProofMode(hasFeeLink ? 'LINK' : 'UPLOAD');
      setFeeProofMeta(initialApplication.creationFeeProofMeta || null);
      setFeeProofFileId(
        initialApplication.creationFeeProofFileId || initialApplication.creationFeeProofMeta?.fileId || ''
      );
      setFeeProofLink(initialApplication.creationFeeProofLink || '');
      setFeePaymentRef(initialApplication.creationFeePaymentRef || '');
    } else {
      setName('');
      setSportType('Cricket');
      setSeason('');
      setOrganizerName(defaultApplicantName || '');
      setLogoUrl('');
      setGalleryImages([]);
      setDescription('');

      setFormat('KNOCKOUT');
      setGroupCount('2');
      setStartDate('');
      setEndDate('');
      setVenueId('');
      setLocation('');
      setGoogleMapsUrl('');
      setLatitude(null);
      setLongitude(null);

      setRegistrationOpen(true);
      setRequireRosterApproval(true);
      setPaymentMode('NONE');
      setRegistrationFee('0');
      setSecurityDepositAmount('0');
      setRefundPolicy('');
      setPaymentInstructions('');

      setPrizeMoney('');
      setFirstPrizeAmount('');
      setFirstPrizeLabel('');
      setSecondPrizeAmount('');
      setSecondPrizeLabel('');
      setThirdPrizeAmount('');
      setThirdPrizeLabel('');
      setCustomAwardFields([]);
      setRules('');
      setQualificationRules('');

      setApplicantPhone(defaultApplicantPhone || '');
      setAadhaarMode('UPLOAD');
      setAadhaarDocMeta(null);
      setAadhaarDocFileId('');
      setAadhaarDriveLink('');
      setFeeProofMode('UPLOAD');
      setFeeProofMeta(null);
      setFeeProofFileId('');
      setFeeProofLink('');
      setFeePaymentRef('');
    }
  }, [open, initialApplication, defaultApplicantName, defaultApplicantPhone]);

  const draftSnapshot = {
    name,
    sportType,
    season,
    organizerName,
    logoUrl,
    galleryImages,
    description,
    format,
    groupCount,
    startDate,
    endDate,
    venueId,
    location,
    googleMapsUrl,
    latitude,
    longitude,
    registrationOpen,
    requireRosterApproval,
    paymentMode,
    registrationFee,
    securityDepositAmount,
    refundPolicy,
    paymentInstructions,
    prizeMoney,
    firstPrizeAmount,
    firstPrizeLabel,
    secondPrizeAmount,
    secondPrizeLabel,
    thirdPrizeAmount,
    thirdPrizeLabel,
    customAwardFields,
    rules,
    qualificationRules,
    applicantPhone,
  };

  const { hasRestoredDraft, clearDraft, dismissRestoredNotice } = useFormDraft({
    storageKey:
      open && !initialApplication && effectiveMode === 'create'
        ? `maidanlive:draft:tournament:${draftUserId || 'anon'}`
        : null,
    value: draftSnapshot,
    enabled: open && !initialApplication && effectiveMode === 'create',
    onRestore: (d) => {
      if (!d) return;
      if (d.name) setName(d.name);
      if (d.sportType) setSportType(d.sportType);
      if (d.season) setSeason(d.season);
      if (d.organizerName) setOrganizerName(d.organizerName);
      if (d.logoUrl) setLogoUrl(d.logoUrl);
      if (Array.isArray(d.galleryImages)) setGalleryImages(d.galleryImages.slice(0, 3));
      if (d.description) setDescription(d.description);
      if (d.format) setFormat(d.format);
      if (d.groupCount) setGroupCount(d.groupCount);
      if (d.startDate) setStartDate(d.startDate);
      if (d.endDate) setEndDate(d.endDate);
      if (d.venueId) setVenueId(d.venueId);
      if (d.location) setLocation(d.location);
      if (d.googleMapsUrl) setGoogleMapsUrl(d.googleMapsUrl);
      if (typeof d.latitude === 'number') setLatitude(d.latitude);
      if (typeof d.longitude === 'number') setLongitude(d.longitude);
      if (typeof d.registrationOpen === 'boolean') setRegistrationOpen(d.registrationOpen);
      if (typeof d.requireRosterApproval === 'boolean') setRequireRosterApproval(d.requireRosterApproval);
      if (d.paymentMode) setPaymentMode(d.paymentMode);
      if (d.registrationFee) setRegistrationFee(d.registrationFee);
      if (d.securityDepositAmount) setSecurityDepositAmount(d.securityDepositAmount);
      if (d.refundPolicy) setRefundPolicy(d.refundPolicy);
      if (d.paymentInstructions) setPaymentInstructions(d.paymentInstructions);
      if (d.prizeMoney) setPrizeMoney(d.prizeMoney);
      if (d.firstPrizeAmount) setFirstPrizeAmount(d.firstPrizeAmount);
      if (d.firstPrizeLabel) setFirstPrizeLabel(d.firstPrizeLabel);
      if (d.secondPrizeAmount) setSecondPrizeAmount(d.secondPrizeAmount);
      if (d.secondPrizeLabel) setSecondPrizeLabel(d.secondPrizeLabel);
      if (d.thirdPrizeAmount) setThirdPrizeAmount(d.thirdPrizeAmount);
      if (d.thirdPrizeLabel) setThirdPrizeLabel(d.thirdPrizeLabel);
      if (Array.isArray(d.customAwardFields)) setCustomAwardFields(d.customAwardFields);
      if (d.rules) setRules(d.rules);
      if (d.qualificationRules) setQualificationRules(d.qualificationRules);
      if (d.applicantPhone) setApplicantPhone(d.applicantPhone);
    },
  });

  const activeFeeEnabled = initialApplication
    ? (initialApplication.creationFeeAmount || 0) > 0
    : Boolean(config?.feeEnabled && (config?.feeAmount || 0) > 0);
  const activeFeeAmount = initialApplication
    ? Number(initialApplication.creationFeeAmount || 0)
    : Number(config?.feeAmount || 0);
  const activeFeeCurrency = initialApplication?.creationFeeCurrency || config?.currency || 'INR';

  const autoStatusPreview = computeDateDrivenTournamentStatus(startDate || null, endDate || null);

  function validateStep(targetStep: ApplyStepIndex): boolean {
    setError(null);
    if (targetStep === 0) {
      if (name.trim().length < 3) {
        setError(
          isHi
            ? 'टूर्नामेंट का नाम कम से कम 3 अक्षरों का होना चाहिए।'
            : 'Tournament name must be at least 3 characters.'
        );
        return false;
      }
      if (logoUrl.trim() && !safeExternalUrl(logoUrl)) {
        setError(
          isHi
            ? 'लोगो URL https:// या http:// से शुरू होना चाहिए।'
            : 'Logo URL must start with https:// or http://.'
        );
        return false;
      }
    }
    if (targetStep === 1) {
      if (!location.trim()) {
        setError(isHi ? 'मैदान / शहर का स्थान आवश्यक है।' : 'Ground / city location is required.');
        return false;
      }
      if (googleMapsUrl.trim() && !safeExternalUrl(googleMapsUrl)) {
        setError(
          isHi
            ? 'Google Maps लिंक https:// या http:// से शुरू होना चाहिए।'
            : 'Google Maps link must start with https:// or http://.'
        );
        return false;
      }
      if (startDate && endDate && endDate < startDate) {
        setError(
          isHi
            ? 'समाप्ति तिथि प्रारंभ तिथि से पहले नहीं हो सकती।'
            : 'End date cannot be earlier than start date.'
        );
        return false;
      }
    }
    if (targetStep === 2) {
      const entryAmt = Math.max(0, Number(registrationFee) || 0);
      const depositAmt = Math.max(0, Number(securityDepositAmount) || 0);
      if (paymentMode === 'ENTRY_FEE' && entryAmt <= 0) {
        setError(
          isHi
            ? '0 से अधिक प्रवेश शुल्क दर्ज करें या निःशुल्क प्रवेश चुनें।'
            : 'Enter an Entry Fee amount greater than 0, or choose Free Entry.'
        );
        return false;
      }
      if (paymentMode === 'SECURITY_DEPOSIT' && depositAmt <= 0) {
        setError(
          isHi
            ? '0 से अधिक वापसी योग्य सुरक्षा जमा राशि दर्ज करें या निःशुल्क प्रवेश चुनें।'
            : 'Enter a Refundable Security Deposit greater than 0, or choose Free Entry.'
        );
        return false;
      }
    }
    return true;
  }

  function handleNext() {
    if (!validateStep(step)) return;
    if (step < 3) {
      setStep((prev) => (prev + 1) as ApplyStepIndex);
    }
  }

  function handleStepTabClick(nextStep: ApplyStepIndex) {
    if (nextStep > step && !initialApplication) {
      for (let s = step; s < nextStep; s += 1) {
        if (!validateStep(s as ApplyStepIndex)) return;
      }
    }
    setError(null);
    setStep(nextStep);
  }

  function buildPrizesPayload(): TournamentPrizesConfig {
    const out: TournamentPrizesConfig = {};
    if (firstPrizeAmount.trim() || firstPrizeLabel.trim()) {
      out.first = { amount: firstPrizeAmount.trim(), label: firstPrizeLabel.trim() };
    }
    if (secondPrizeAmount.trim() || secondPrizeLabel.trim()) {
      out.second = { amount: secondPrizeAmount.trim(), label: secondPrizeLabel.trim() };
    }
    if (thirdPrizeAmount.trim() || thirdPrizeLabel.trim()) {
      out.third = { amount: thirdPrizeAmount.trim(), label: thirdPrizeLabel.trim() };
    }
    return out;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateStep(0) || !validateStep(1) || !validateStep(2)) return;
    setError(null);

    const phoneDigits = applicantPhone.replace(/\D/g, '');
    if (!isPostApprovalEdit && (!applicantPhone.trim() || phoneDigits.length < 7)) {
      setError(isHi ? 'मान्य फ़ोन नंबर अनिवार्य है।' : 'A valid phone number is mandatory.');
      return;
    }

    const cleanAadhaarLink = aadhaarDriveLink.trim();
    if (!isPostApprovalEdit) {
      if (aadhaarMode === 'UPLOAD' && !aadhaarDocFileId) {
        setError(
          isHi
            ? 'कृपया अपना आधार कार्ड दस्तावेज़ अपलोड करें या Google Drive लिंक चुनें।'
            : 'Please upload your Aadhaar Card document or switch to Google Drive Link.'
        );
        return;
      }
      if (aadhaarMode === 'LINK') {
        if (!cleanAadhaarLink || !safeExternalUrl(cleanAadhaarLink)) {
          setError(
            isHi
              ? 'कृपया आधार कार्ड के लिए मान्य https:// या http:// Google Drive लिंक दें।'
              : 'Please provide a valid https:// or http:// Google Drive link for your Aadhaar Card.'
          );
          return;
        }
      }
    }

    const cleanFeeLink = feeProofLink.trim();
    if (!isPostApprovalEdit && activeFeeEnabled) {
      if (cleanFeeLink && !safeExternalUrl(cleanFeeLink)) {
        setError(
          isHi
            ? 'भुगतान प्रमाण लिंक https:// या http:// से शुरू होना चाहिए।'
            : 'Payment proof link must start with https:// or http://.'
        );
        return;
      }
      if (!feeProofFileId && !cleanFeeLink && !feePaymentRef.trim()) {
        setError(
          isHi
            ? `${activeFeeCurrency} ${activeFeeAmount} सत्यापन शुल्क के लिए भुगतान प्रमाण अपलोड करें, लिंक पेस्ट करें, या ट्रांज़ैक्शन संदर्भ दर्ज करें।`
            : `Please upload payment proof, paste a proof link, or enter a transaction reference for the ${activeFeeCurrency} ${activeFeeAmount} verification fee.`
        );
        return;
      }
    }

    const entryAmt = Math.max(0, Number(registrationFee) || 0);
    const depositAmt = Math.max(0, Number(securityDepositAmount) || 0);

    const payload: Record<string, unknown> = {
      name: name.trim(),
      sportType,
      season: season.trim(),
      organizerName: organizerName.trim(),
      logoUrl: logoUrl.trim(),
      galleryImages: galleryImages.slice(0, 3),
      description: description.trim(),

      format,
      groupCount: Math.max(1, Math.min(8, Number(groupCount) || 2)),
      startDate: startDate || null,
      endDate: endDate || null,
      venueId: venueId || null,
      location: location.trim(),
      googleMapsUrl: googleMapsUrl.trim(),
      ...(typeof latitude === 'number' && typeof longitude === 'number'
        ? { latitude, longitude }
        : { latitude: null, longitude: null }),

      registrationOpen,
      requireRosterApproval,
      paymentMode,
      registrationFee: paymentMode === 'ENTRY_FEE' ? entryAmt : 0,
      securityDepositAmount: paymentMode === 'SECURITY_DEPOSIT' ? depositAmt : 0,
      refundPolicy: paymentMode === 'SECURITY_DEPOSIT' ? refundPolicy.trim() : '',
      paymentInstructions: paymentMode !== 'NONE' ? paymentInstructions.trim() : '',

      prizeMoney: prizeMoney.trim(),
      prizes: buildPrizesPayload(),
      customAwardFields: customAwardFields
        .filter((f) => f.label.trim())
        .map((f, idx) => ({
          id: f.id || `custom-${Date.now()}-${idx}`,
          label: f.label.trim(),
          value: f.value.trim(),
        })),
      rules: rules.trim(),
      qualificationRules: qualificationRules.trim(),
    };

    if (!isPostApprovalEdit) {
      payload.applicantPhone = applicantPhone.trim();
      payload.aadhaarDocFileId = aadhaarMode === 'UPLOAD' ? aadhaarDocFileId : null;
      payload.aadhaarDriveLink = aadhaarMode === 'LINK' ? cleanAadhaarLink : '';

      if (activeFeeEnabled) {
        payload.creationFeeProofFileId = feeProofMode === 'UPLOAD' ? feeProofFileId || null : null;
        payload.creationFeeProofLink = feeProofMode === 'LINK' ? cleanFeeLink : '';
        payload.creationFeePaymentRef = feePaymentRef.trim();
      }
    }

    try {
      setSubmitting(true);
      const res =
        isPostApprovalEdit && initialApplication
          ? await platformOpsService.submitPostApprovalTournamentEdit(initialApplication.id, payload)
          : initialApplication
            ? await platformOpsService.updateMyTournamentApplication(initialApplication.id, payload)
            : await platformOpsService.applyForTournament(payload);
      if (!initialApplication && effectiveMode === 'create') {
        clearDraft();
      }
      onSuccess(res.tournament, res.message);
      onClose();
    } catch (err) {
      if (isPlayerIdRequiredApiError(err) && onPlayerIdRequired) {
        onClose();
        onPlayerIdRequired();
        return;
      }
      setError(
        extractApiError(
          err,
          isHi ? 'टूर्नामेंट अनुरोध सबमिट करने में असमर्थ।' : 'Unable to submit tournament request.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        isPostApprovalEdit && initialApplication
          ? isHi
            ? `1-बार स्वीकृति-पूर्व संपादन · ${initialApplication.name}`
            : `1-Time Post-Approval Edit · ${initialApplication.name}`
          : initialApplication
            ? isHi
              ? `टूर्नामेंट आवेदन संपादित करें · ${initialApplication.name}`
              : `Edit Tournament Application · ${initialApplication.name}`
            : isHi
              ? 'टूर्नामेंट बनाएं / आवेदन करें'
              : 'Create / Apply for a Tournament'
      }
      subtitle={
        isHi
          ? `चरण ${step + 1} / 4 · ${applySteps[step].subtitle}`
          : `Step ${step + 1} of 4 · ${applySteps[step].subtitle}`
      }
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

        {hasRestoredDraft && effectiveMode === 'create' && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
            <span className="font-semibold">
              {isHi
                ? 'सहेजा गया टूर्नामेंट ड्राफ़्ट स्वतः पुनर्स्थापित हो गया।'
                : 'Saved tournament draft restored automatically.'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={dismissRestoredNotice}
                className="px-2 py-1 rounded bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100"
              >
                {isHi ? 'रखें' : 'Keep'}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearDraft();
                  setName('');
                  setSeason('');
                  setDescription('');
                  setStartDate('');
                  setEndDate('');
                  setLocation('');
                  setGoogleMapsUrl('');
                  setLatitude(null);
                  setLongitude(null);
                }}
                className="px-2 py-1 rounded bg-red-50 border border-red-200 text-red-700 font-semibold hover:bg-red-100"
              >
                {isHi ? 'ड्राफ़्ट हटाएं' : 'Discard Draft'}
              </button>
            </div>
          </div>
        )}

        {isPostApprovalEdit && (
          <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950">
            <p className="font-bold">
              {isHi
                ? '1-बार मैच-पूर्व संपादन · एडमिन स्वीकृति आवश्यक'
                : '1-Time Pre-Start Edit · Requires Admin Approval'}
            </p>
            <p className="mt-0.5">
              {isHi
                ? 'मैच शुरू होने से पहले आप किसी भी टूर्नामेंट विवरण को एक बार संपादित कर सकते हैं। एडमिन स्वीकृति मिलने तक आपकी वर्तमान लाइव सूची सक्रिय रहेगी।'
                : 'You can edit any tournament field once before matches begin. Your current live listing stays active until an Admin approves these changes.'}
            </p>
          </div>
        )}

        {(initialApplication?.rejectionReason || initialApplication?.reviewNotes) && (
          <div
            className={`p-3 rounded-lg border text-xs ${
              initialApplication.approvalStatus === 'REJECTED'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-blue-50 border-blue-200 text-blue-900'
            }`}
          >
            <p className="font-bold">{isHi ? 'एडमिन समीक्षा नोट:' : 'Admin Review Note:'}</p>
            <p className="mt-0.5">
              {initialApplication.rejectionReason || initialApplication.reviewNotes}
            </p>
          </div>
        )}

        {/* 4-Step Progress Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {applySteps.map((s) => {
            const isActive = step === s.id;
            const isCompleted = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleStepTabClick(s.id)}
                className={`text-left px-3 py-2 rounded-xl border transition-colors flex items-center gap-2 ${
                  isActive
                    ? 'bg-[#EA580C] text-white border-[#EA580C]'
                    : isCompleted
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full text-[11px] font-mono font-bold flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'bg-[#EA580C] text-white'
                      : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {isCompleted ? <Check className="w-3 h-3" /> : s.id + 1}
                </span>
                <span className="text-xs font-semibold truncate">{s.title}</span>
              </button>
            );
          })}
        </div>

        {/* STEP 1: BASICS & SPORT */}
        {step === 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'टूर्नामेंट का नाम *' : 'Tournament Name *'}
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  isHi
                    ? 'उदा. जिला मानसून क्रिकेट कप 2026'
                    : 'e.g. District Monsoon Cricket Cup 2026'
                }
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'खेल *' : 'Sport *'}
              </label>
              <select
                value={sportType}
                onChange={(e) => setSportType(e.target.value as SportOption)}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {SPORT_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'सीज़न / संस्करण (वैकल्पिक)' : 'Season / Edition (Optional)'}
              </label>
              <input
                type="text"
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                placeholder={isHi ? 'उदा. सीज़न 2026' : 'e.g. Season 2026'}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'आयोजक / समिति का नाम' : 'Organizer / Committee Name'}
              </label>
              <input
                type="text"
                value={organizerName}
                onChange={(e) => setOrganizerName(e.target.value)}
                placeholder={isHi ? 'क्लब या संघ का नाम' : 'Club or association name'}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'टूर्नामेंट लोगो URL (वैकल्पिक)' : 'Tournament Logo URL (Optional)'}
              </label>
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <TournamentGalleryUploadField
                images={galleryImages}
                onChange={setGalleryImages}
                portal="customer"
                maxCount={3}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'टूर्नामेंट विवरण (वैकल्पिक)' : 'Tournament Overview / Description (Optional)'}
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  isHi
                    ? 'ओवर, आयु वर्ग, टीम संख्या या प्रतियोगिता की मुख्य विशेषताएं...'
                    : 'Overs, age group, squad size, or key highlights of the competition...'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>
        )}

        {/* STEP 2: FORMAT, DATES & VENUE */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'प्रारूप *' : 'Format *'}
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as TournamentFormat)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="KNOCKOUT">{isHi ? 'नॉकआउट ब्रैकेट' : 'Knockout Bracket'}</option>
                  <option value="LEAGUE">{isHi ? 'लीग / राउंड रॉबिन' : 'League / Round Robin'}</option>
                  <option value="GROUP_STAGE">{isHi ? 'ग्रुप स्टेज' : 'Group Stage'}</option>
                  <option value="GROUP_KNOCKOUT">
                    {isHi ? 'ग्रुप स्टेज + नॉकआउट' : 'Group Stage + Knockout'}
                  </option>
                </select>
              </div>

              {(format === 'GROUP_STAGE' || format === 'GROUP_KNOCKOUT') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isHi ? 'ग्रुप संख्या' : 'Group Count'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={groupCount}
                    onChange={(e) => setGroupCount(e.target.value)}
                    placeholder={isHi ? 'उदा. 2' : 'e.g., 2'}
                    className="w-full min-h-[42px] px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'प्रारंभ तिथि (वैकल्पिक)' : 'Start Date (Optional)'}
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'समाप्ति तिथि (वैकल्पिक)' : 'End Date (Optional)'}
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>

              {venues.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isHi ? 'सहेजा गया मैदान (वैकल्पिक)' : 'Saved Ground / Venue (Optional)'}
                  </label>
                  <select
                    value={venueId}
                    onChange={(e) => {
                      const vid = e.target.value;
                      setVenueId(vid);
                      const found = venues.find((v) => v.id === vid);
                      if (found && !location.trim()) {
                        setLocation([found.name, found.city].filter(Boolean).join(', '));
                      }
                    }}
                    className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">
                      {isHi ? 'स्थान मैन्युअल रूप से दर्ज करें' : 'Enter location manually'}
                    </option>
                    {venues.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} {v.city ? `(${v.city})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className={venues.length > 0 ? '' : 'sm:col-span-2'}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'मैदान / शहर का स्थान *' : 'Ground / City Location *'}
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={isHi ? 'उदा. सेक्टर 12 स्टेडियम, जयपुर' : 'e.g. Sector 12 Stadium, Jaipur'}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'Google Maps लिंक (वैकल्पिक)' : 'Google Maps Link (Optional)'}
                </label>
                <input
                  type="url"
                  value={googleMapsUrl}
                  onChange={(e) => setGoogleMapsUrl(e.target.value)}
                  placeholder="https://maps.google.com/?q=..."
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <MapPinPicker
                  latitude={latitude}
                  longitude={longitude}
                  locationLabel={location}
                  onChange={(pin) => {
                    setLatitude(pin.latitude);
                    setLongitude(pin.longitude);
                    if (!location.trim() && pin.addressLabel) {
                      setLocation(pin.addressLabel);
                    }
                    if (!googleMapsUrl.trim() && pin.googleMapsUrl) {
                      setGoogleMapsUrl(pin.googleMapsUrl);
                    }
                  }}
                  onClear={() => {
                    setLatitude(null);
                    setLongitude(null);
                  }}
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-700">
              <CalendarClock className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900">
                  {isHi ? 'स्वचालित तिथि-आधारित स्थिति: ' : 'Automatic Date-Driven Lifecycle Status: '}
                  <span className="text-[#EA580C] font-bold">
                    {autoStatusPreview || (isHi ? 'UPCOMING (तिथियां सेट होने तक डिफ़ॉल्ट)' : 'UPCOMING (Default until dates set)')}
                  </span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isHi
                    ? 'आपकी तिथियों के अनुसार टूर्नामेंट की स्थिति आगामी, जारी और समाप्त के बीच स्वतः अपडेट होती है। बनने के बाद आप या एडमिन कारण देकर स्थिति मैन्युअल रूप से भी बदल सकते हैं।'
                    : 'Tournament status updates automatically between Upcoming, Ongoing, and Completed based on your dates. Once created, you or an Admin can also manually override status with a reason.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: REGISTRATION & PAYMENT MODE */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-800">
                  {isHi ? 'टीम प्रवेश भुगतान आवश्यकता' : 'Team Entry Payment Requirement'}
                </label>
                <span className="text-[11px] text-slate-500">
                  {isHi ? 'निःशुल्क, प्रवेश शुल्क, या वापसी योग्य सुरक्षा जमा' : 'Free, Entry Fee, or Refundable Security Deposit'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: 'NONE', label: isHi ? 'कोई शुल्क नहीं (निःशुल्क)' : 'No Payment (Free)' },
                    { id: 'ENTRY_FEE', label: isHi ? 'प्रवेश शुल्क' : 'Entry Fee' },
                    { id: 'SECURITY_DEPOSIT', label: isHi ? 'वापसी योग्य जमा' : 'Refundable Deposit' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={paymentMode === opt.id}
                    onClick={() => setPaymentMode(opt.id)}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      paymentMode === opt.id
                        ? 'bg-[#EA580C] text-white border-[#EA580C]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {paymentMode === 'ENTRY_FEE' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {isHi ? 'प्रवेश पंजीकरण शुल्क (₹) *' : 'Entry Registration Fee (₹) *'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={registrationFee}
                      onChange={(e) => setRegistrationFee(e.target.value)}
                      placeholder={isHi ? 'उदा. 1500' : 'e.g., 1500'}
                      className="w-full min-h-[38px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {isHi ? 'भुगतान / UPI निर्देश' : 'Payment / UPI Instructions'}
                    </label>
                    <input
                      type="text"
                      value={paymentInstructions}
                      onChange={(e) => setPaymentInstructions(e.target.value)}
                      placeholder={isHi ? 'उदा. UPI ID: club@upi — स्क्रीनशॉट अपलोड करें' : 'e.g. UPI ID: club@upi — upload screenshot'}
                      className="w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                </div>
              )}

              {paymentMode === 'SECURITY_DEPOSIT' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {isHi ? 'वापसी योग्य सुरक्षा जमा (₹) *' : 'Refundable Security Deposit (₹) *'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={securityDepositAmount}
                        onChange={(e) => setSecurityDepositAmount(e.target.value)}
                        placeholder={isHi ? 'उदा. 2000' : 'e.g., 2000'}
                        className="w-full min-h-[38px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {isHi ? 'भुगतान / UPI निर्देश' : 'Payment / UPI Instructions'}
                      </label>
                      <input
                        type="text"
                        value={paymentInstructions}
                        onChange={(e) => setPaymentInstructions(e.target.value)}
                        placeholder={isHi ? 'उदा. UPI ID: club@upi — रसीद अपलोड करें' : 'e.g. UPI ID: club@upi — upload receipt'}
                        className="w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {isHi ? 'वापसी योग्य जमा नीति' : 'Refundable Deposit Policy'}
                    </label>
                    <textarea
                      rows={2}
                      value={refundPolicy}
                      onChange={(e) => setRefundPolicy(e.target.value)}
                      placeholder={
                        isHi
                          ? 'उदा. ग्रुप मैच पूरे होने के बाद 100% राशि वापस कर दी जाएगी।'
                          : 'e.g. 100% refundable after completion of group matches.'
                      }
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={registrationOpen}
                  onChange={(e) => setRegistrationOpen(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#EA580C]"
                />
                <span>
                  {isHi
                    ? 'सत्यापित और प्रकाशित होते ही टीम पंजीकरण तुरंत खोलें'
                    : 'Open team registration immediately once verified & published'}
                </span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireRosterApproval}
                  onChange={(e) => setRequireRosterApproval(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#EA580C]"
                />
                <span>
                  {isHi
                    ? 'स्वीकृत टीम रोस्टर संपादित करने पर आयोजक/एडमिन की पुनः स्वीकृति अनिवार्य करें'
                    : 'Require organizer approval when teams edit approved rosters'}
                </span>
              </label>
            </div>
          </div>
        )}

        {/* STEP 4: PRIZES, RULES & ORGANIZER KYC */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isHi ? 'कुल पुरस्कार राशि सारांश (वैकल्पिक)' : 'Prize Pool Summary (Optional)'}
              </label>
              <input
                type="text"
                value={prizeMoney}
                onChange={(e) => setPrizeMoney(e.target.value)}
                placeholder={isHi ? 'उदा. ₹50,000 + ट्रॉफी' : 'e.g. ₹50,000 + Trophy'}
                className="w-full min-h-[40px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-600" />
                  <span>{isHi ? 'पोडियम पुरस्कार विवरण (वैकल्पिक)' : 'Podium Prize Breakdown (Optional)'}</span>
                </span>
                <span className="text-[11px] text-slate-500">
                  {isHi ? 'यदि लागू न हो तो खाली छोड़ें' : 'Leave blank if not awarded'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="p-2.5 rounded-lg bg-white border border-amber-200 space-y-1.5">
                  <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
                    {isHi ? 'प्रथम पुरस्कार' : '1st Prize'}
                  </p>
                  <input
                    type="text"
                    value={firstPrizeAmount}
                    onChange={(e) => setFirstPrizeAmount(e.target.value)}
                    placeholder={isHi ? 'राशि (उदा. ₹25,000)' : 'Amount (e.g. ₹25,000)'}
                    className="w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    value={firstPrizeLabel}
                    onChange={(e) => setFirstPrizeLabel(e.target.value)}
                    placeholder={isHi ? 'लेबल (उदा. विजेता)' : 'Label (e.g. Champion)'}
                    className="w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    {isHi ? 'द्वितीय पुरस्कार' : '2nd Prize'}
                  </p>
                  <input
                    type="text"
                    value={secondPrizeAmount}
                    onChange={(e) => setSecondPrizeAmount(e.target.value)}
                    placeholder={isHi ? 'राशि (उदा. ₹15,000)' : 'Amount (e.g. ₹15,000)'}
                    className="w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    value={secondPrizeLabel}
                    onChange={(e) => setSecondPrizeLabel(e.target.value)}
                    placeholder={isHi ? 'लेबल (उदा. उपविजेता)' : 'Label (e.g. Runner-Up)'}
                    className="w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-orange-200/80 space-y-1.5">
                  <p className="text-[11px] font-bold text-orange-800 uppercase tracking-wider">
                    {isHi ? 'तृतीय पुरस्कार' : '3rd Prize'}
                  </p>
                  <input
                    type="text"
                    value={thirdPrizeAmount}
                    onChange={(e) => setThirdPrizeAmount(e.target.value)}
                    placeholder={isHi ? 'राशि (उदा. ₹5,000)' : 'Amount (e.g. ₹5,000)'}
                    className="w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    value={thirdPrizeLabel}
                    onChange={(e) => setThirdPrizeLabel(e.target.value)}
                    placeholder={isHi ? 'लेबल (उदा. तीसरा स्थान)' : 'Label (e.g. 3rd Place)'}
                    className="w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-800">
                    {isHi ? 'विशेष पुरस्कार और कस्टम लेबल (वैकल्पिक)' : 'Special Awards & Custom Labels (Optional)'}
                  </span>
                  <p className="text-[11px] text-slate-500">
                    {isHi
                      ? 'सर्वश्रेष्ठ खिलाड़ी, सर्वश्रेष्ठ रेडर, सर्वश्रेष्ठ बल्लेबाज़ आदि पुरस्कार जोड़ें।'
                      : 'Add awards like Best Player, Best Raider, Best Batsman, Best Bowler, etc.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCustomAwardFields((prev) => [
                      ...prev,
                      {
                        id: `award-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                        label: '',
                        value: '',
                      },
                    ])
                  }
                  className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isHi ? 'लेबल जोड़ें' : 'Add Label & Input'}</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['Best Player', 'Best Raider', 'Best Batsman', 'Best Bowler', 'Best Defender'].map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setCustomAwardFields((prev) => {
                          if (prev.some((x) => x.label.trim().toLowerCase() === preset.toLowerCase())) {
                            return prev;
                          }
                          return [
                            ...prev,
                            {
                              id: `award-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                              label: preset,
                              value: '',
                            },
                          ];
                        })
                      }
                      className="px-2 py-1 text-[11px] font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-orange-50 hover:border-orange-300 hover:text-orange-800 transition-colors"
                    >
                      + {preset}
                    </button>
                  )
                )}
              </div>

              {customAwardFields.length > 0 && (
                <div className="space-y-2 pt-1">
                  {customAwardFields.map((field, idx) => (
                    <div key={field.id || idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) =>
                          setCustomAwardFields((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                          )
                        }
                        placeholder={isHi ? 'लेबल (उदा. बेस्ट रेडर)' : 'Label (e.g. Best Raider)'}
                        className="sm:col-span-5 min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
                      />
                      <input
                        type="text"
                        value={field.value}
                        onChange={(e) =>
                          setCustomAwardFields((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                          )
                        }
                        placeholder={isHi ? 'पुरस्कार / नोट (उदा. ₹5,000 + ट्रॉफी)' : 'Prize / Reward / Note (e.g. ₹5,000 + Trophy)'}
                        className="sm:col-span-6 min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
                      />
                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            setCustomAwardFields((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={isHi ? 'पुरस्कार हटाएं' : 'Remove custom award'}
                          className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-md text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'टूर्नामेंट नियम (वैकल्पिक)' : 'Tournament Rules (Optional)'}
                </label>
                <textarea
                  rows={2}
                  value={rules}
                  onChange={(e) => setRules(e.target.value)}
                  placeholder={isHi ? 'मैच ओवर, हाफ़ अवधि, टाई-ब्रेकर...' : 'Match overs, half durations, tie-breakers...'}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isHi ? 'योग्यता मानदंड (वैकल्पिक)' : 'Qualification Criteria (Optional)'}
                </label>
                <textarea
                  rows={2}
                  value={qualificationRules}
                  onChange={(e) => setQualificationRules(e.target.value)}
                  placeholder={isHi ? 'हर ग्रुप की शीर्ष 2 टीमें सेमीफ़ाइनल में जाएंगी...' : 'Top 2 per group advance to Semi-Finals...'}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>

            {/* Mandatory Identity & Contact Verification */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    {isHi ? 'अनिवार्य आयोजक KYC सत्यापन' : 'Mandatory Organizer KYC Verification'}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {isHi
                      ? 'फ़ोन नंबर और आधार कार्ड पूर्णतः निजी हैं और केवल सत्यापन हेतु MaidanLive एडमिन को ही दिखाई देते हैं।'
                      : 'Phone number and Aadhaar Card are strictly private and visible only to MaidanLive Admins for verification.'}
                  </p>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                  <Phone className="w-3.5 h-3.5 text-slate-500" />
                  <span>{isHi ? 'संपर्क फ़ोन नंबर *' : 'Contact Phone Number *'}</span>
                </label>
                <input
                  type="tel"
                  required
                  value={applicantPhone}
                  onChange={(e) => setApplicantPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white tabular-nums"
                />
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    {isHi
                      ? 'आधार कार्ड सत्यापन * (फ़ाइल अपलोड या Google Drive लिंक)'
                      : 'Aadhaar Card Verification * (Upload File or Google Drive Link)'}
                  </label>
                  <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
                    <button
                      type="button"
                      aria-pressed={aadhaarMode === 'UPLOAD'}
                      onClick={() => setAadhaarMode('UPLOAD')}
                      className={`min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                        aadhaarMode === 'UPLOAD'
                          ? 'bg-[#EA580C] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Upload className="w-3 h-3" />
                      <span>{isHi ? 'फ़ाइल अपलोड' : 'Upload File'}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={aadhaarMode === 'LINK'}
                      onClick={() => setAadhaarMode('LINK')}
                      className={`min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                        aadhaarMode === 'LINK'
                          ? 'bg-[#EA580C] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <LinkIcon className="w-3 h-3" />
                      <span>{isHi ? 'Google Drive लिंक' : 'Google Drive Link'}</span>
                    </button>
                  </div>
                </div>

                {aadhaarMode === 'UPLOAD' ? (
                  <DocumentUploadField
                    label={isHi ? 'आधार कार्ड अपलोड करें (PDF या फ़ोटो)' : 'Upload Aadhaar Card (PDF or Photo)'}
                    helperText={isHi ? 'अधिकतम 10 MB · JPG, PNG, WEBP, PDF' : 'Max 10 MB · JPG, PNG, WEBP, PDF'}
                    purpose="VERIFICATION_DOC"
                    accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                    allowedMimeTypesForPicker={[
                      'application/pdf',
                      'image/jpeg',
                      'image/png',
                      'image/webp',
                    ]}
                    value={aadhaarDocMeta}
                    onUploaded={(meta) => {
                      setAadhaarDocMeta(meta);
                      setAadhaarDocFileId(meta.fileId || meta.id || '');
                    }}
                  />
                ) : (
                  <div>
                    <input
                      type="url"
                      value={aadhaarDriveLink}
                      onChange={(e) => setAadhaarDriveLink(e.target.value)}
                      placeholder="https://drive.google.com/file/d/..."
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      {isHi
                        ? 'सुनिश्चित करें कि सत्यापन के लिए एडमिन इस लिंक को देख सकें।'
                        : 'Ensure link sharing allows Admins with the link to view for verification.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {loadingConfig ? (
              <div className="flex items-center gap-2 text-xs text-slate-500 py-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EA580C]" />
                <span>
                  {isHi
                    ? 'टूर्नामेंट सत्यापन सेटिंग्स जांची जा रही हैं...'
                    : 'Checking tournament verification settings...'}
                </span>
              </div>
            ) : (
              activeFeeEnabled &&
              activeFeeAmount > 0 && (
                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <BadgeCheck className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                          {isHi ? 'सत्यापन जमा राशि:' : 'Verification Deposit:'} {activeFeeCurrency} {activeFeeAmount}
                        </h3>
                        <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                          {isHi
                            ? 'एडमिन द्वारा टूर्नामेंट सत्यापित होने के बाद 100% वापसी योग्य।'
                            : '100% Refundable after your tournament is verified by Admin.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {config?.paymentInfo && (
                    <div className="p-2.5 rounded-lg bg-white border border-amber-200 text-xs text-slate-700 whitespace-pre-wrap">
                      {config.paymentInfo}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-800">
                        {isHi ? 'भुगतान प्रमाण अपलोड करें *' : 'Upload Payment Proof *'}
                      </label>
                      <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
                        <button
                          type="button"
                          aria-pressed={feeProofMode === 'UPLOAD'}
                          onClick={() => setFeeProofMode('UPLOAD')}
                          className={`min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${
                            feeProofMode === 'UPLOAD'
                              ? 'bg-[#EA580C] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <FileCheck2 className="w-3 h-3" />
                          <span>{isHi ? 'रसीद अपलोड करें' : 'Upload Receipt'}</span>
                        </button>
                        <button
                          type="button"
                          aria-pressed={feeProofMode === 'LINK'}
                          onClick={() => setFeeProofMode('LINK')}
                          className={`min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${
                            feeProofMode === 'LINK'
                              ? 'bg-[#EA580C] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <LinkIcon className="w-3 h-3" />
                          <span>{isHi ? 'Drive / प्रमाण लिंक' : 'Drive / Proof Link'}</span>
                        </button>
                      </div>
                    </div>

                    {feeProofMode === 'UPLOAD' ? (
                      <DocumentUploadField
                        label={isHi ? 'भुगतान स्क्रीनशॉट या रसीद' : 'Payment Screenshot or Receipt'}
                        helperText={isHi ? 'अधिकतम 10 MB · JPG, PNG, WEBP, PDF' : 'Max 10 MB · JPG, PNG, WEBP, PDF'}
                        purpose="PAYMENT_PROOF"
                        accept=".jpg,.jpeg,.png,.webp,.pdf"
                        allowedMimeTypesForPicker={[
                          'image/jpeg',
                          'image/png',
                          'image/webp',
                          'application/pdf',
                        ]}
                        value={feeProofMeta}
                        onUploaded={(meta) => {
                          setFeeProofMeta(meta);
                          setFeeProofFileId(meta.fileId || meta.id || '');
                        }}
                      />
                    ) : (
                      <input
                        type="url"
                        value={feeProofLink}
                        onChange={(e) => setFeeProofLink(e.target.value)}
                        placeholder="https://drive.google.com/..."
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {isHi ? 'UPI / ट्रांज़ैक्शन संदर्भ ID' : 'UPI / Transaction Reference ID'}
                      </label>
                      <input
                        type="text"
                        value={feePaymentRef}
                        onChange={(e) => setFeePaymentRef(e.target.value)}
                        placeholder={isHi ? 'उदा. UTR / UPI संदर्भ संख्या' : 'e.g. UTR / UPI Ref No.'}
                        className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        )}

        {/* Footer Wizard Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {isHi ? 'रद्द करें' : 'Cancel'}
            </button>
            {step > 0 && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep((prev) => (prev - 1) as ApplyStepIndex);
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isHi ? 'पिछला' : 'Back'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                <span>
                  {isHi
                    ? `अगला: ${applySteps[step + 1].title}`
                    : `Next: ${applySteps[step + 1].title}`}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[40px] inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-700 disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {submitting
                    ? isHi
                      ? 'सबमिट हो रहा है...'
                      : 'Submitting...'
                    : isPostApprovalEdit
                      ? isHi
                        ? 'एडमिन स्वीकृति के लिए संपादन भेजें'
                        : 'Submit Edit for Admin Approval'
                      : initialApplication
                        ? initialApplication.approvalStatus === 'REJECTED'
                          ? isHi
                            ? 'सहेजें और पुनः सबमिट करें'
                            : 'Save & Resubmit for Verification'
                          : isHi
                            ? 'आवेदन अपडेट सहेजें'
                            : 'Save Application Updates'
                        : isHi
                          ? 'टूर्नामेंट अनुरोध सबमिट करें'
                          : 'Submit Tournament Request'}
                </span>
              </button>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}

import { useEffect, useState, useMemo } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useFormRouteGuard } from "../../src/utils/formManager";
import * as SecureStore from "expo-secure-store";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lock,
  LogIn,
  Plus,
  Star,
  Trash2,
} from "lucide-react-native";
import {
  academiesApi,
  ACADEMY_SPORT_OPTIONS,
  type AcademyCoach,
  type AcademyData,
  type AcademyFacilities,
  type AcademyImageEntry,
  type AcademySportProgram,
} from "../../src/services/academiesApi";
import { useAuth } from "../../src/context/AuthContext";
import { useLanguage } from "../../src/context/LanguageContext";
import { extractApiError, resolveApiMediaUrl } from "../../src/api/client";
import { ImageCropUploadButtons } from "../../src/components/common/ImageCropUploadButton";
import { COLORS } from "../../src/theme/colors";
import {
  useThemedColors,
  type LegacyThemedColors,
} from "../../src/theme/themedPalette";

const ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || "")
  .trim()
  .replace(/\/+$/, "");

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

const FACILITY_OPTIONS: Array<{ key: keyof AcademyFacilities; label: string }> =
  [
    { key: "hostelAvailable", label: "Hostel Available" },
    { key: "foodAvailable", label: "Food / Mess" },
    { key: "transportAvailable", label: "Transport" },
    { key: "gymFitnessArea", label: "Gym & Fitness" },
    { key: "indoorTrainingArea", label: "Indoor Hall" },
    { key: "outdoorGround", label: "Outdoor Ground" },
    { key: "swimmingPool", label: "Swimming Pool" },
    { key: "medicalFirstAid", label: "Medical / First Aid" },
    { key: "equipmentProvided", label: "Equipment Provided" },
    { key: "changingRooms", label: "Changing Rooms" },
    { key: "washrooms", label: "Clean Washrooms" },
    { key: "parkingAvailable", label: "Parking" },
  ];

const SKILL_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
const GENDER_BATCHES = ["Boys", "Girls"] as const;
const FEE_MODES: Array<{
  id: "exact" | "starting" | "contact";
  label: string;
}> = [
  { id: "exact", label: "Exact Fees" },
  { id: "starting", label: "Starting From" },
  { id: "contact", label: "Contact for Fees" },
];

function createEmptyProgram(): AcademySportProgram {
  return {
    id: `sp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    sportName: "Cricket",
    skillLevels: ["Beginner"],
    ageGroups: [],
    genderBatches: ["Boys", "Girls"],
    trainingDays: "",
    trainingTimings: "",
    feeMode: "inherit",
    admissionFee: null,
    monthlyFee: null,
    quarterlyFee: null,
    annualFee: null,
    feeNotes: "",
  };
}

function normalizeBatches(raw?: unknown): Array<"Boys" | "Girls"> {
  if (!Array.isArray(raw)) return [];
  const out: Array<"Boys" | "Girls"> = [];
  for (const item of raw) {
    const s = String(item || "").trim();
    if (s === "Mixed" || s === "All") {
      out.push("Boys", "Girls");
    } else if (s === "Boys" || s === "Girls") {
      out.push(s);
    }
  }
  return Array.from(new Set(out));
}

export default function AcademyRegistrationScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const { user } = useAuth();
  useFormRouteGuard();
  const { editId: rawEditId } = useLocalSearchParams<{ editId?: string }>();
  const editAcademyId = Array.isArray(rawEditId)
    ? rawEditId[0]
    : rawEditId || "";
  const isEditMode = Boolean(editAcademyId);
  const draftKey =
    !isEditMode && user?.id ? `maidanlive_academy_draft_${user.id}` : "";

  const [loadingExisting, setLoadingExisting] = useState(isEditMode);
  const [existingAcademy, setExistingAcademy] = useState<AcademyData | null>(
    null,
  );
  const [draftRestored, setDraftRestored] = useState(false);

  const [name, setName] = useState("");
  const [ownerManagerName, setOwnerManagerName] = useState(user?.name || "");
  const [contactMobile, setContactMobile] = useState(user?.phone || "");
  const [contactEmail, setContactEmail] = useState(user?.email || "");
  const [establishmentYear, setEstablishmentYear] = useState("");
  const [city, setCity] = useState(user?.city || "");
  const [stateName, setStateName] = useState("");
  const [country, setCountry] = useState("India");
  const [fullAddress, setFullAddress] = useState("");
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [instagram, setInstagram] = useState("");
  const [youtube, setYoutube] = useState("");
  const [description, setDescription] = useState("");
  const [admissionOpen, setAdmissionOpen] = useState(true);

  // Images (URL-based in mobile until native image picker is added)
  const [images, setImages] = useState<AcademyImageEntry[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");

  // Sports programs
  const [sports, setSports] = useState<AcademySportProgram[]>([]);

  // General Fees
  const [feeDisplayMode, setFeeDisplayMode] = useState<
    "exact" | "starting" | "contact"
  >("exact");
  const [admissionFee, setAdmissionFee] = useState("");
  const [monthlyFee, setMonthlyFee] = useState("");
  const [quarterlyFee, setQuarterlyFee] = useState("");
  const [annualFee, setAnnualFee] = useState("");
  const [trialClassAvailable, setTrialClassAvailable] = useState(false);
  const [freeTrialAvailable, setFreeTrialAvailable] = useState(false);
  const [scholarshipInfo, setScholarshipInfo] = useState("");
  const [feeNotes, setFeeNotes] = useState("");

  // Facilities & Hostel
  const [facilities, setFacilities] =
    useState<AcademyFacilities>(DEFAULT_FACILITIES);
  const [separateBoysGirls, setSeparateBoysGirls] = useState(false);
  const [hostelFee, setHostelFee] = useState("");
  const [foodCharges, setFoodCharges] = useState("");
  const [roomSharingInfo, setRoomSharingInfo] = useState("");
  const [hostelDetailsText, setHostelDetailsText] = useState("");

  // Coaches
  const [coaches, setCoaches] = useState<AcademyCoach[]>([]);

  // Owner Identity Verification (never persisted to draft storage)
  const [verificationMethod, setVerificationMethod] = useState<
    "AADHAAR" | "ALTERNATIVE_GOV_ID"
  >("AADHAAR");
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [alternativeIdType, setAlternativeIdType] = useState("Passport");
  const [alternativeIdMasked, setAlternativeIdMasked] = useState("");
  const [hasExistingIdentityDoc, setHasExistingIdentityDoc] = useState(false);
  const [identityDocName, setIdentityDocName] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Load existing academy in Edit Mode
  useEffect(() => {
    if (!isEditMode || !editAcademyId || !user) {
      setLoadingExisting(false);
      return;
    }
    let cancelled = false;
    setLoadingExisting(true);
    setError(null);
    academiesApi
      .getOwnerAcademyDetail(editAcademyId)
      .then((ac) => {
        if (cancelled) return;
        setExistingAcademy(ac);
        const pending =
          ac.hasPendingReverification &&
          ac.pendingUpdates &&
          typeof ac.pendingUpdates === "object"
            ? (ac.pendingUpdates as Record<string, unknown>)
            : null;
        const d: Record<string, unknown> = pending
          ? { ...ac, ...pending }
          : (ac as unknown as Record<string, unknown>);

        setName(String(d.name || ""));
        setDescription(String(d.description || ""));
        setOwnerManagerName(String(d.ownerManagerName || user.name || ""));
        setContactMobile(String(d.contactMobile || ""));
        setContactEmail(String(d.contactEmail || ""));
        setCity(String(d.city || ""));
        setStateName(String(d.state || ""));
        setCountry(String(d.country || "India"));
        setFullAddress(String(d.fullAddress || ""));
        setGoogleMapsUrl(String(d.googleMapsUrl || ""));
        setWebsiteUrl(String(d.websiteUrl || ""));
        setEstablishmentYear(
          d.establishmentYear !== null && d.establishmentYear !== undefined
            ? String(d.establishmentYear)
            : "",
        );
        setAdmissionOpen(d.admissionOpen !== false);
        const social = (d.socialLinks || {}) as Record<string, unknown>;
        setInstagram(String(social.instagram || ""));
        setYoutube(String(social.youtube || ""));
        setImages(
          Array.isArray(d.images) ? (d.images as AcademyImageEntry[]) : [],
        );
        setSports(
          Array.isArray(d.sports)
            ? (d.sports as AcademySportProgram[]).map((sp, i) => ({
                ...sp,
                id: sp.id || `sp_existing_${i}`,
                skillLevels: Array.isArray(sp.skillLevels)
                  ? sp.skillLevels
                  : [],
                ageGroups: Array.isArray(sp.ageGroups) ? sp.ageGroups : [],
                genderBatches: normalizeBatches(sp.genderBatches),
                feeMode: sp.feeMode || "inherit",
              }))
            : [],
        );
        setCoaches(
          Array.isArray(d.coaches) ? (d.coaches as AcademyCoach[]) : [],
        );

        const fd = (d.feeDetails || {}) as Record<string, unknown>;
        setFeeDisplayMode(
          fd.feeDisplayMode === "exact" ||
            fd.feeDisplayMode === "starting" ||
            fd.feeDisplayMode === "contact"
            ? fd.feeDisplayMode
            : "exact",
        );
        setAdmissionFee(fd.admissionFee != null ? String(fd.admissionFee) : "");
        setMonthlyFee(fd.monthlyFee != null ? String(fd.monthlyFee) : "");
        setQuarterlyFee(fd.quarterlyFee != null ? String(fd.quarterlyFee) : "");
        setAnnualFee(fd.annualFee != null ? String(fd.annualFee) : "");
        setTrialClassAvailable(Boolean(fd.trialClassAvailable));
        setFreeTrialAvailable(Boolean(fd.freeTrialAvailable));
        setScholarshipInfo(String(fd.scholarshipInfo || ""));
        setFeeNotes(String(fd.notes || ""));

        const fac = {
          ...DEFAULT_FACILITIES,
          ...((d.facilities || {}) as Partial<AcademyFacilities>),
        };
        setFacilities(fac);
        const hd = (d.hostelDetails || {}) as Record<string, unknown>;
        setSeparateBoysGirls(
          Boolean(hd.separateBoysGirls ?? fac.separateBoysGirlsHostel),
        );
        setHostelFee(hd.hostelFee != null ? String(hd.hostelFee) : "");
        setFoodCharges(hd.foodCharges != null ? String(hd.foodCharges) : "");
        setRoomSharingInfo(String(hd.roomSharingInfo || ""));
        setHostelDetailsText(String(hd.detailsText || ""));

        const iv = ac.identityVerification;
        setVerificationMethod(
          iv?.verificationMethod === "ALTERNATIVE_GOV_ID"
            ? "ALTERNATIVE_GOV_ID"
            : "AADHAAR",
        );
        setAlternativeIdType(iv?.alternativeIdType || "Passport");
        setAlternativeIdMasked(iv?.alternativeIdMasked || "");
        setHasExistingIdentityDoc(Boolean(iv?.hasIdentityDoc));
        setIdentityDocName(iv?.identityDocName || "");
        setConsentAccepted(true);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            extractApiError(err, "Unable to load academy details for editing."),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingExisting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isEditMode, editAcademyId, user]);

  // Restore non-sensitive draft in Create Mode
  useEffect(() => {
    if (!draftKey) return;
    let cancelled = false;
    SecureStore.getItemAsync(draftKey)
      .then((raw) => {
        if (cancelled || !raw) return;
        const d = JSON.parse(raw) as Record<string, unknown>;
        if (!d || typeof d !== "object") return;
        if (typeof d.name === "string" && d.name) setName(d.name);
        if (typeof d.description === "string" && d.description)
          setDescription(d.description);
        if (typeof d.ownerManagerName === "string" && d.ownerManagerName) {
          setOwnerManagerName(d.ownerManagerName);
        }
        if (typeof d.contactMobile === "string" && d.contactMobile)
          setContactMobile(d.contactMobile);
        if (typeof d.contactEmail === "string" && d.contactEmail)
          setContactEmail(d.contactEmail);
        if (typeof d.city === "string" && d.city) setCity(d.city);
        if (typeof d.stateName === "string" && d.stateName)
          setStateName(d.stateName);
        if (typeof d.country === "string" && d.country) setCountry(d.country);
        if (typeof d.fullAddress === "string" && d.fullAddress)
          setFullAddress(d.fullAddress);
        if (typeof d.googleMapsUrl === "string")
          setGoogleMapsUrl(d.googleMapsUrl);
        if (typeof d.websiteUrl === "string") setWebsiteUrl(d.websiteUrl);
        if (typeof d.establishmentYear === "string")
          setEstablishmentYear(d.establishmentYear);
        if (typeof d.admissionOpen === "boolean")
          setAdmissionOpen(d.admissionOpen);
        if (typeof d.instagram === "string") setInstagram(d.instagram);
        if (typeof d.youtube === "string") setYoutube(d.youtube);
        if (Array.isArray(d.images)) setImages(d.images as AcademyImageEntry[]);
        if (Array.isArray(d.sports))
          setSports(d.sports as AcademySportProgram[]);
        if (d.facilities && typeof d.facilities === "object") {
          setFacilities({
            ...DEFAULT_FACILITIES,
            ...(d.facilities as Partial<AcademyFacilities>),
          });
        }
        if (typeof d.monthlyFee === "string") setMonthlyFee(d.monthlyFee);
        if (typeof d.admissionFee === "string") setAdmissionFee(d.admissionFee);
        setDraftRestored(true);
      })
      .catch(() => {
        // Ignore corrupt drafts
      });
    return () => {
      cancelled = true;
    };
  }, [draftKey]);

  // Save non-sensitive draft debounced
  useEffect(() => {
    if (!draftKey) return;
    if (!name.trim() && !description.trim() && !fullAddress.trim()) return;
    const t = setTimeout(() => {
      const snapshot = {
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
        websiteUrl,
        establishmentYear,
        admissionOpen,
        instagram,
        youtube,
        images,
        sports,
        facilities,
        monthlyFee,
        admissionFee,
      };
      void SecureStore.setItemAsync(draftKey, JSON.stringify(snapshot)).catch(
        () => {},
      );
    }, 600);
    return () => clearTimeout(t);
  }, [
    draftKey,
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
    websiteUrl,
    establishmentYear,
    admissionOpen,
    instagram,
    youtube,
    images,
    sports,
    facilities,
    monthlyFee,
    admissionFee,
  ]);

  const discardDraft = () => {
    if (draftKey) void SecureStore.deleteItemAsync(draftKey).catch(() => {});
    setDraftRestored(false);
    setName("");
    setDescription("");
    setFullAddress("");
    setGoogleMapsUrl("");
    setImages([]);
    setSports([]);
  };

  const handleAddImageUrl = () => {
    const clean = imageUrlInput.trim();
    if (!/^https?:\/\//i.test(clean)) {
      setError("Enter a valid http:// or https:// image URL.");
      return;
    }
    if (images.length >= 5) {
      setError("Maximum 5 academy images are allowed.");
      return;
    }
    setError(null);
    setImages((prev) => [
      ...prev,
      { url: clean, isPrimary: prev.length === 0, caption: "" },
    ]);
    setImageUrlInput("");
  };

  const setPrimaryImage = (idx: number) => {
    setImages((prev) =>
      prev.map((img, i) => ({ ...img, isPrimary: i === idx })),
    );
  };

  const removeImage = (idx: number) => {
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (next.length > 0 && !next.some((item) => item.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  };

  const openWebRegistration = () => {
    if (!ORIGIN_BASE) return;
    const url = isEditMode
      ? `${ORIGIN_BASE}/academies/${encodeURIComponent(editAcademyId)}/edit`
      : `${ORIGIN_BASE}/academies/register`;
    if (/^https?:\/\//i.test(url)) void Linking.openURL(url);
  };

  const handleSubmit = async () => {
    setError(null);
    setSuccess(null);

    if (
      !name.trim() ||
      !description.trim() ||
      !ownerManagerName.trim() ||
      !contactMobile.trim() ||
      !city.trim() ||
      !stateName.trim() ||
      !fullAddress.trim()
    ) {
      setError(
        "Please complete all required basic, description, contact, and address fields.",
      );
      return;
    }
    if (images.length < 1 || images.length > 5) {
      setError(
        "Add between 1 and 5 academy photo URLs (or upload files on the web app).",
      );
      return;
    }
    const cleanedAadhaar = aadhaarNumber.replace(/[\s-]/g, "");
    const keepingExisting =
      isEditMode && hasExistingIdentityDoc && cleanedAadhaar.length === 0;
    if (
      verificationMethod === "AADHAAR" &&
      !keepingExisting &&
      !/^\d{12}$/.test(cleanedAadhaar)
    ) {
      setError(
        "Please enter a valid 12-digit Aadhaar number for Owner Verification.",
      );
      return;
    }
    if (
      verificationMethod === "ALTERNATIVE_GOV_ID" &&
      (!alternativeIdType.trim() || !alternativeIdMasked.trim())
    ) {
      setError("Please enter alternative government ID details.");
      return;
    }
    if (!isEditMode || !hasExistingIdentityDoc) {
      setError(
        "Uploading the owner identity document (PDF/Image) is required for new academy submissions. Use the web app button below to complete file upload.",
      );
      return;
    }
    if (!consentAccepted) {
      setError(
        "Please confirm the identity verification & data consent toggle.",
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
        country: country.trim() || "India",
        fullAddress: fullAddress.trim(),
        googleMapsUrl: googleMapsUrl.trim(),
        websiteUrl: websiteUrl.trim(),
        socialLinks: {
          instagram: instagram.trim(),
          youtube: youtube.trim(),
        },
        establishmentYear: establishmentYear.trim()
          ? Number(establishmentYear)
          : null,
        admissionOpen,
        coverImageUrl: primaryImg?.url || "",
        logoUrl: primaryImg?.url || "",
        images,
        sports: sports
          .filter((s) => s.sportName.trim())
          .map(({ id: _clientKey, ...s }) => ({
            ...s,
            genderBatches: normalizeBatches(s.genderBatches),
            feeMode: s.feeMode || "inherit",
            admissionFee:
              s.feeMode === "exact" || s.feeMode === "starting"
                ? s.admissionFee ?? null
                : null,
            monthlyFee:
              s.feeMode === "exact" || s.feeMode === "starting"
                ? s.monthlyFee ?? null
                : null,
            quarterlyFee:
              s.feeMode === "exact" || s.feeMode === "starting"
                ? s.quarterlyFee ?? null
                : null,
            annualFee:
              s.feeMode === "exact" || s.feeMode === "starting"
                ? s.annualFee ?? null
                : null,
            feeNotes: (s.feeNotes || "").trim(),
          })),
        coaches: coaches.filter((c) => c.name.trim()),
        facilities: {
          ...facilities,
          separateBoysGirlsHostel: facilities.hostelAvailable
            ? separateBoysGirls
            : false,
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
          currency: "INR",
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
        cleanedAadhaar.length > 0 ||
        verificationMethod !==
          (existingAcademy?.identityVerification?.verificationMethod ||
            "AADHAAR");

      if (shouldIncludeIdentity) {
        payload.identityVerification = {
          verificationMethod,
          ...(verificationMethod === "AADHAAR" && cleanedAadhaar
            ? { aadhaarNumber: cleanedAadhaar }
            : verificationMethod === "ALTERNATIVE_GOV_ID"
            ? {
                alternativeIdType: alternativeIdType.trim(),
                alternativeIdMasked: alternativeIdMasked.trim(),
              }
            : {}),
          consentAccepted,
        };
      }

      if (isEditMode && editAcademyId) {
        const res = await academiesApi.updateAcademy(editAcademyId, payload);
        setSuccess(
          res.pendingReverificationTriggered
            ? "Academy edits submitted! Admin approval is required before updates go live."
            : "Academy details updated and submitted for review.",
        );
      } else {
        await academiesApi.createAcademy(payload);
        if (draftKey)
          void SecureStore.deleteItemAsync(draftKey).catch(() => {});
        setSuccess("Academy submitted for verification!");
      }
    } catch (err) {
      setError(
        extractApiError(
          err,
          isEditMode
            ? "Failed to submit academy edits."
            : "Failed to submit academy registration.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <View style={styles.center}>
        <Stack.Screen
          options={{ title: tr("Register Academy", "एकेडमी रजिस्टर करें") }}
        />
        <Building2 size={36} color={COLORS.brand} />
        <Text style={styles.guestTitle}>
          {tr(
            "Sign in to Register Your Academy",
            "एकेडमी रजिस्टर करने के लिए साइन इन करें",
          )}
        </Text>
        <Text style={styles.mutedCenter}>
          {tr(
            "Create or sign in to your MaidanLive account to list your sports academy and manage student enquiries.",
            "अपनी स्पोर्ट्स एकेडमी लिस्ट करने और पूछताछ मैनेज करने के लिए MaidanLive अकाउंट में साइन इन करें।",
          )}
        </Text>
        <Pressable
          onPress={() => router.push("/login")}
          style={styles.primaryBtn}
        >
          <LogIn size={16} color={COLORS.white} />
          <Text style={styles.primaryBtnText}>{tr("Sign In", "साइन इन")}</Text>
        </Pressable>
      </View>
    );
  }

  if (loadingExisting) {
    return (
      <View style={styles.center}>
        <Stack.Screen
          options={{ title: tr("Edit Academy", "एकेडमी संपादित करें") }}
        />
        <ActivityIndicator size="small" color={COLORS.brand} />
        <Text style={styles.mutedCenter}>
          {tr("Loading academy details...", "एकेडमी विवरण लोड हो रहा है...")}
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: COLORS.bg }}
    >
      <Stack.Screen
        options={{
          title: isEditMode
            ? tr("Edit Academy", "एकेडमी संपादित करें")
            : tr("Register Academy", "एकेडमी रजिस्टर करें"),
        }}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerCard}>
          <Text style={styles.eyebrow}>
            {isEditMode
              ? tr("UPDATE LISTING", "लिस्टिंग अपडेट करें")
              : tr("LIST YOUR CENTER", "अपना केंद्र जोड़ें")}
          </Text>
          <Text style={styles.pageTitle}>
            {isEditMode
              ? `${tr("Edit", "संपादित करें")} ${
                  existingAcademy?.name || tr("Academy", "एकेडमी")
                }`
              : tr(
                  "Register Your Sports Academy",
                  "अपनी स्पोर्ट्स एकेडमी रजिस्टर करें",
                )}
          </Text>
          <Text style={styles.mutedText}>
            {tr(
              "Submit academy details, photos, programs, fees, and owner ID. Listings publish after Admin verification.",
              "एकेडमी विवरण, फ़ोटो, प्रोग्राम, फ़ीस और मालिक का आईडी सबमिट करें। एडमिन सत्यापन के बाद लिस्टिंग लाइव होगी।",
            )}
          </Text>
        </View>

        {isEditMode && existingAcademy?.approvalStatus === "APPROVED" ? (
          <View style={styles.infoBanner}>
            <Clock size={16} color="#38BDF8" />
            <Text style={styles.infoBannerText}>
              Your approved listing stays live while edited details await Admin
              re-approval.
            </Text>
          </View>
        ) : null}

        {draftRestored && !isEditMode ? (
          <View style={styles.draftBanner}>
            <Text style={styles.draftText}>
              Saved draft restored automatically.
            </Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Pressable onPress={() => setDraftRestored(false)}>
                <Text style={styles.keepLink}>Keep</Text>
              </Pressable>
              <Pressable onPress={discardDraft}>
                <Text style={styles.discardLink}>Discard</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {error ? (
          <Pressable onPress={() => setError(null)} style={styles.errBanner}>
            <AlertTriangle size={15} color={COLORS.live} />
            <Text style={styles.errBannerText}>{error}</Text>
          </Pressable>
        ) : null}

        {success ? (
          <View
            style={[
              styles.okBanner,
              { flexDirection: "column", alignItems: "flex-start", gap: 10 },
            ]}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <CheckCircle2 size={15} color={COLORS.emerald} />
              <Text style={[styles.okBannerText, { flex: 1 }]}>{success}</Text>
            </View>
            <Pressable
              onPress={() => router.push("/my-academy")}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 10,
                backgroundColor: COLORS.emerald,
              }}
            >
              <Text
                style={{
                  color: COLORS.white,
                  fontSize: 12.5,
                  fontWeight: "800",
                }}
              >
                Go to My Academy
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* 1. Basic & Contact Info */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>
            {tr("1. Basic & Contact Info", "1. बुनियादी और संपर्क जानकारी")}
          </Text>
          <Field
            label="Academy Name *"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Champions Elite Academy"
          />
          <Field
            label="Owner / Manager Name *"
            value={ownerManagerName}
            onChangeText={setOwnerManagerName}
            placeholder="e.g. Rajesh Sharma"
          />
          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Field
                label="Contact Mobile *"
                value={contactMobile}
                onChangeText={setContactMobile}
                placeholder="+91 98765 43210"
                keyboardType="phone-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="Est. Year"
                value={establishmentYear}
                onChangeText={setEstablishmentYear}
                placeholder="2016"
                keyboardType="numeric"
              />
            </View>
          </View>
          <Field
            label="Contact Email"
            value={contactEmail}
            onChangeText={setContactEmail}
            placeholder="contact@academy.in"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Field
                label="City *"
                value={city}
                onChangeText={setCity}
                placeholder="Jaipur"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="State *"
                value={stateName}
                onChangeText={setStateName}
                placeholder="Rajasthan"
              />
            </View>
          </View>
          <Field
            label="Country *"
            value={country}
            onChangeText={setCountry}
            placeholder="India"
          />
          <Field
            label="Full Address *"
            value={fullAddress}
            onChangeText={setFullAddress}
            placeholder="Plot 14, Stadium Road, Sector 4"
          />
          <Field
            label="Google Maps URL"
            value={googleMapsUrl}
            onChangeText={setGoogleMapsUrl}
            placeholder="https://maps.google.com/..."
            autoCapitalize="none"
          />
          <Field
            label="Website URL"
            value={websiteUrl}
            onChangeText={setWebsiteUrl}
            placeholder="https://www.youracademy.com"
            autoCapitalize="none"
          />
          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Field
                label="Instagram URL"
                value={instagram}
                onChangeText={setInstagram}
                placeholder="https://instagram.com/..."
                autoCapitalize="none"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="YouTube URL"
                value={youtube}
                onChangeText={setYoutube}
                placeholder="https://youtube.com/..."
                autoCapitalize="none"
              />
            </View>
          </View>
          <Field
            label="About Academy *"
            value={description}
            onChangeText={setDescription}
            placeholder="Training philosophy, grounds, safety, and athlete support..."
            multiline
          />
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Admissions Currently Open</Text>
            <Switch
              value={admissionOpen}
              onValueChange={setAdmissionOpen}
              trackColor={{ false: COLORS.surfaceMuted, true: COLORS.brand }}
              thumbColor={COLORS.white}
            />
          </View>
        </View>

        {/* 2. Academy Photos */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>
            {tr("2. Academy Photos", "2. एकेडमी फ़ोटो")} ({images.length}/5) *
          </Text>
          <Text style={styles.mutedSmall}>
            {tr(
              "Upload 1–5 photos from gallery or camera (crop before upload) or paste a URL.",
              "गैलरी या कैमरे से 1–5 फ़ोटो अपलोड करें (अपलोड से पहले क्रॉप करें) या URL पेस्ट करें।",
            )}
          </Text>
          {images.length < 5 ? (
            <>
              <ImageCropUploadButtons
                aspect={[16, 9]}
                target="ACADEMY_IMAGE"
                compact
                onUploaded={(uploaded) => {
                  setImages((prev) => {
                    if (prev.length >= 5) return prev;
                    return [
                      ...prev,
                      {
                        url: uploaded.url,
                        fileId: uploaded.fileId || uploaded.id,
                        isPrimary: prev.length === 0,
                      },
                    ];
                  });
                }}
              />
              <View style={styles.inlineAddRow}>
                <TextInput
                  value={imageUrlInput}
                  onChangeText={setImageUrlInput}
                  placeholder="https://... photo URL"
                  placeholderTextColor={COLORS.textMuted}
                  autoCapitalize="none"
                  style={[styles.input, { flex: 1 }]}
                />
                <Pressable
                  onPress={handleAddImageUrl}
                  style={styles.addMiniBtn}
                >
                  <Plus size={16} color={COLORS.white} />
                  <Text style={styles.addMiniBtnText}>Add</Text>
                </Pressable>
              </View>
            </>
          ) : null}

          {images.map((img, idx) => {
            const resolved = resolveApiMediaUrl(img.url);
            return (
              <View key={`${img.url}-${idx}`} style={styles.imageRow}>
                {resolved ? (
                  <Image
                    source={{ uri: resolved }}
                    style={styles.imgThumb}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={[styles.imgThumb, styles.centerSmall]}>
                    <Building2 size={18} color={COLORS.textMuted} />
                  </View>
                )}
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.mutedSmall} numberOfLines={1}>
                    {img.url}
                  </Text>
                  <View style={{ flexDirection: "row", gap: 12 }}>
                    <Pressable
                      onPress={() => setPrimaryImage(idx)}
                      style={styles.inlineAction}
                    >
                      <Star
                        size={13}
                        color={img.isPrimary ? COLORS.amber : COLORS.textMuted}
                        fill={img.isPrimary ? COLORS.amber : "transparent"}
                      />
                      <Text
                        style={[
                          styles.inlineActionText,
                          img.isPrimary && { color: COLORS.amber },
                        ]}
                      >
                        {img.isPrimary ? "Cover" : "Set Cover"}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => removeImage(idx)}
                      style={styles.inlineAction}
                    >
                      <Trash2 size={13} color={COLORS.live} />
                      <Text
                        style={[
                          styles.inlineActionText,
                          { color: COLORS.live },
                        ]}
                      >
                        Remove
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* 3. Sports Programs */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>
              {tr(
                "3. Sports Programs (Optional)",
                "3. स्पोर्ट्स प्रोग्राम (वैकल्पिक)",
              )}
            </Text>
            <Pressable
              onPress={() =>
                setSports((prev) => [createEmptyProgram(), ...prev])
              }
              style={styles.addChipBtn}
            >
              <Plus size={14} color={COLORS.white} />
              <Text style={styles.addChipText}>
                {tr("Add Sport", "खेल जोड़ें")}
              </Text>
            </Pressable>
          </View>

          {sports.map((sp, idx) => (
            <View key={sp.id || idx} style={styles.subCard}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.subCardTitle}>Program #{idx + 1}</Text>
                <Pressable
                  onPress={() =>
                    setSports((prev) => prev.filter((_, i) => i !== idx))
                  }
                  hitSlop={8}
                >
                  <Trash2 size={15} color={COLORS.live} />
                </Pressable>
              </View>

              <Text style={styles.label}>Sport</Text>
              <View style={styles.chipWrap}>
                {ACADEMY_SPORT_OPTIONS.map((opt) => {
                  const active = sp.sportName === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() =>
                        setSports((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, sportName: opt } : x,
                          ),
                        )
                      }
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {opt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.label}>Skill Levels</Text>
              <View style={styles.chipWrap}>
                {SKILL_LEVELS.map((lvl) => {
                  const active = (sp.skillLevels || []).includes(lvl);
                  return (
                    <Pressable
                      key={lvl}
                      onPress={() =>
                        setSports((prev) =>
                          prev.map((x, i) => {
                            if (i !== idx) return x;
                            const curr = x.skillLevels || [];
                            return {
                              ...x,
                              skillLevels: active
                                ? curr.filter((v) => v !== lvl)
                                : [...curr, lvl],
                            };
                          }),
                        )
                      }
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {lvl}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.label}>Gender Batches</Text>
              <View style={styles.chipWrap}>
                {GENDER_BATCHES.map((gb) => {
                  const active = (sp.genderBatches || []).includes(gb);
                  return (
                    <Pressable
                      key={gb}
                      onPress={() =>
                        setSports((prev) =>
                          prev.map((x, i) => {
                            if (i !== idx) return x;
                            const curr = x.genderBatches || [];
                            return {
                              ...x,
                              genderBatches: active
                                ? curr.filter((v) => v !== gb)
                                : [...curr, gb],
                            };
                          }),
                        )
                      }
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {gb}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Field
                label="Training Days"
                value={sp.trainingDays || ""}
                onChangeText={(v) =>
                  setSports((prev) =>
                    prev.map((x, i) =>
                      i === idx ? { ...x, trainingDays: v } : x,
                    ),
                  )
                }
                placeholder="Mon–Sat"
              />
              <Field
                label="Training Timings"
                value={sp.trainingTimings || ""}
                onChangeText={(v) =>
                  setSports((prev) =>
                    prev.map((x, i) =>
                      i === idx ? { ...x, trainingTimings: v } : x,
                    ),
                  )
                }
                placeholder="6:00 AM – 8:30 AM"
              />
              <Field
                label="Custom Monthly Fee (₹, optional)"
                value={sp.monthlyFee != null ? String(sp.monthlyFee) : ""}
                onChangeText={(v) =>
                  setSports((prev) =>
                    prev.map((x, i) =>
                      i === idx
                        ? {
                            ...x,
                            feeMode: v.trim() ? "exact" : "inherit",
                            monthlyFee: v.trim()
                              ? Number(v.replace(/[^\d]/g, ""))
                              : null,
                          }
                        : x,
                    ),
                  )
                }
                placeholder="Leave blank to inherit general fee"
                keyboardType="numeric"
              />
            </View>
          ))}
        </View>

        {/* 4. General Fees */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>
            {tr(
              "4. General Fee Structure (Optional)",
              "4. सामान्य फ़ीस संरचना (वैकल्पिक)",
            )}
          </Text>
          <View style={styles.chipWrap}>
            {FEE_MODES.map((m) => {
              const active = feeDisplayMode === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setFeeDisplayMode(m.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {feeDisplayMode !== "contact" ? (
            <View style={styles.twoCol}>
              <View style={{ flex: 1, gap: 8 }}>
                <Field
                  label="Admission Fee (₹)"
                  value={admissionFee}
                  onChangeText={setAdmissionFee}
                  placeholder="1500"
                  keyboardType="numeric"
                />
                <Field
                  label="Quarterly Fee (₹)"
                  value={quarterlyFee}
                  onChangeText={setQuarterlyFee}
                  placeholder="7000"
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1, gap: 8 }}>
                <Field
                  label="Monthly Fee (₹)"
                  value={monthlyFee}
                  onChangeText={setMonthlyFee}
                  placeholder="2500"
                  keyboardType="numeric"
                />
                <Field
                  label="Annual Fee (₹)"
                  value={annualFee}
                  onChangeText={setAnnualFee}
                  placeholder="24000"
                  keyboardType="numeric"
                />
              </View>
            </View>
          ) : null}
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Trial Sessions Available</Text>
            <Switch
              value={trialClassAvailable}
              onValueChange={setTrialClassAvailable}
              trackColor={{ false: COLORS.surfaceMuted, true: COLORS.brand }}
              thumbColor={COLORS.white}
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Free Trial Available</Text>
            <Switch
              value={freeTrialAvailable}
              onValueChange={setFreeTrialAvailable}
              trackColor={{ false: COLORS.surfaceMuted, true: COLORS.brand }}
              thumbColor={COLORS.white}
            />
          </View>
          <Field
            label="Scholarship / Concession Info"
            value={scholarshipInfo}
            onChangeText={setScholarshipInfo}
            placeholder="Optional"
          />
          <Field
            label="Fee Notes"
            value={feeNotes}
            onChangeText={setFeeNotes}
            placeholder="Optional"
          />
        </View>

        {/* 5. Facilities & Hostel */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>
            {tr("5. Facilities & Hostel", "5. सुविधाएँ और हॉस्टल")}
          </Text>
          <View style={styles.chipWrap}>
            {FACILITY_OPTIONS.map((opt) => {
              const active = Boolean(facilities[opt.key]);
              return (
                <Pressable
                  key={opt.key}
                  onPress={() =>
                    setFacilities((prev) => ({
                      ...prev,
                      [opt.key]: !prev[opt.key],
                    }))
                  }
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {facilities.hostelAvailable ? (
            <View style={styles.hostelBox}>
              <Text style={styles.subCardTitle}>Hostel Details</Text>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>
                  Separate Boys & Girls Hostel
                </Text>
                <Switch
                  value={separateBoysGirls}
                  onValueChange={setSeparateBoysGirls}
                  trackColor={{
                    false: COLORS.surfaceMuted,
                    true: COLORS.brand,
                  }}
                  thumbColor={COLORS.white}
                />
              </View>
              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Field
                    label="Hostel Fee (₹/mo)"
                    value={hostelFee}
                    onChangeText={setHostelFee}
                    placeholder="5500"
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    label="Food Charges (₹/mo)"
                    value={foodCharges}
                    onChangeText={setFoodCharges}
                    placeholder="3000"
                    keyboardType="numeric"
                  />
                </View>
              </View>
              <Field
                label="Room Sharing"
                value={roomSharingInfo}
                onChangeText={setRoomSharingInfo}
                placeholder="2 / 3 sharing"
              />
              <Field
                label="Hostel Rules & Details"
                value={hostelDetailsText}
                onChangeText={setHostelDetailsText}
                placeholder="Meal timings, supervision..."
                multiline
              />
            </View>
          ) : null}
        </View>

        {/* 6. Coaches */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>
              {tr("6. Coaches (Optional)", "6. कोच (वैकल्पिक)")}
            </Text>
            <Pressable
              onPress={() =>
                setCoaches((prev) => [
                  ...prev,
                  {
                    name: "",
                    role: "",
                    sportName: "",
                    experienceYears: null,
                    qualifications: "",
                    achievements: "",
                  },
                ])
              }
              style={styles.addChipBtn}
            >
              <Plus size={14} color={COLORS.white} />
              <Text style={styles.addChipText}>
                {tr("Add Coach", "कोच जोड़ें")}
              </Text>
            </Pressable>
          </View>

          {coaches.map((c, idx) => (
            <View key={idx} style={styles.subCard}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.subCardTitle}>Coach #{idx + 1}</Text>
                <Pressable
                  onPress={() =>
                    setCoaches((prev) => prev.filter((_, i) => i !== idx))
                  }
                  hitSlop={8}
                >
                  <Trash2 size={15} color={COLORS.live} />
                </Pressable>
              </View>
              <Field
                label="Coach Name *"
                value={c.name}
                onChangeText={(v) =>
                  setCoaches((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, name: v } : x)),
                  )
                }
                placeholder="Vikram Rathore"
              />
              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Field
                    label="Role"
                    value={c.role || ""}
                    onChangeText={(v) =>
                      setCoaches((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, role: v } : x)),
                      )
                    }
                    placeholder="Head Coach"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    label="Exp (Years)"
                    value={
                      c.experienceYears != null ? String(c.experienceYears) : ""
                    }
                    onChangeText={(v) =>
                      setCoaches((prev) =>
                        prev.map((x, i) =>
                          i === idx
                            ? {
                                ...x,
                                experienceYears: v.trim()
                                  ? Number(v.replace(/[^\d]/g, ""))
                                  : null,
                              }
                            : x,
                        ),
                      )
                    }
                    placeholder="8"
                    keyboardType="numeric"
                  />
                </View>
              </View>
              <Field
                label="Qualifications"
                value={c.qualifications || ""}
                onChangeText={(v) =>
                  setCoaches((prev) =>
                    prev.map((x, i) =>
                      i === idx ? { ...x, qualifications: v } : x,
                    ),
                  )
                }
                placeholder="NIS Diploma / BCCI Level-1"
              />
              <Field
                label="Achievements"
                value={c.achievements || ""}
                onChangeText={(v) =>
                  setCoaches((prev) =>
                    prev.map((x, i) =>
                      i === idx ? { ...x, achievements: v } : x,
                    ),
                  )
                }
                placeholder="Ex-Ranji Player"
              />
            </View>
          ))}
        </View>

        {/* 7. Owner Identity Verification */}
        <View style={styles.sectionCard}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Lock size={16} color={COLORS.emerald} />
            <Text style={styles.sectionTitle}>
              7. Owner Identity Verification *
            </Text>
          </View>
          <Text style={styles.mutedSmall}>
            Aadhaar numbers are AES-256-GCM encrypted and strictly masked for
            Admin review only.
          </Text>

          <View style={styles.chipWrap}>
            {(
              [
                { id: "AADHAAR", label: "Aadhaar Verification" },
                { id: "ALTERNATIVE_GOV_ID", label: "Alternative Gov ID" },
              ] as const
            ).map((opt) => {
              const active = verificationMethod === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => setVerificationMethod(opt.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {verificationMethod === "AADHAAR" ? (
            <Field
              label={
                isEditMode && hasExistingIdentityDoc
                  ? "12-Digit Aadhaar (blank keeps existing)"
                  : "12-Digit Aadhaar Number *"
              }
              value={aadhaarNumber}
              onChangeText={setAadhaarNumber}
              placeholder={
                existingAcademy?.identityVerification?.aadhaarMasked ||
                "XXXX XXXX 1234"
              }
              keyboardType="numeric"
              maxLength={14}
            />
          ) : (
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Field
                  label="ID Type"
                  value={alternativeIdType}
                  onChangeText={setAlternativeIdType}
                  placeholder="Passport / PAN"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  label="ID Reference"
                  value={alternativeIdMasked}
                  onChangeText={setAlternativeIdMasked}
                  placeholder="Reference number"
                />
              </View>
            </View>
          )}

          {hasExistingIdentityDoc ? (
            <View style={styles.okBanner}>
              <CheckCircle2 size={15} color={COLORS.emerald} />
              <Text style={styles.okBannerText}>
                Attached: {identityDocName || "Existing Verified Document"}
              </Text>
            </View>
          ) : (
            <View style={styles.webUploadNote}>
              <Text style={styles.webUploadText}>
                Native PDF/image document pickers are not bundled in this mobile
                build.
                {ORIGIN_BASE
                  ? " Open the web form to attach your Owner Identity Document and submit."
                  : " Please attach your Owner Identity Document on the MaidanLive web app."}
              </Text>
              {ORIGIN_BASE ? (
                <Pressable
                  onPress={openWebRegistration}
                  style={styles.webLinkBtn}
                >
                  <ExternalLink size={14} color={COLORS.white} />
                  <Text style={styles.webLinkBtnText}>
                    Open Web Registration
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )}

          <View style={styles.switchRow}>
            <Text style={[styles.mutedSmall, { flex: 1, paddingRight: 10 }]}>
              I confirm I am authorized to register this academy and consent to
              encrypted identity verification.
            </Text>
            <Switch
              value={consentAccepted}
              onValueChange={setConsentAccepted}
              trackColor={{ false: COLORS.surfaceMuted, true: COLORS.emerald }}
              thumbColor={COLORS.white}
            />
          </View>
        </View>

        {/* Actions */}
        <View style={styles.footerActions}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.secondaryBtn, { flex: 1 }]}
          >
            <Text style={styles.secondaryBtnText}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={() => void handleSubmit()}
            disabled={submitting}
            style={[
              styles.primaryBtn,
              { flex: 1.8 },
              submitting && { opacity: 0.65 },
            ]}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <Text style={styles.primaryBtnText}>
                {isEditMode ? "Submit Edits" : "Submit Academy"}
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
  multiline = false,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "numeric" | "phone-pad" | "email-address";
  autoCapitalize?: "none" | "sentences" | "words";
  multiline?: boolean;
  maxLength?: number;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  return (
    <View style={{ gap: 5 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textMuted}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
        textAlignVertical={multiline ? "top" : "center"}
        maxLength={maxLength}
        style={[styles.input, multiline && { minHeight: 76, paddingTop: 10 }]}
      />
    </View>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    center: {
      flex: 1,
      backgroundColor: COLORS.bg,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
      gap: 12,
    },
    guestTitle: {
      color: COLORS.textPrimary,
      fontSize: 18,
      fontWeight: "800",
      textAlign: "center",
    },
    mutedCenter: {
      color: COLORS.textSecondary,
      fontSize: 13,
      textAlign: "center",
      lineHeight: 19,
    },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 48,
      gap: 16,
    },
    headerCard: {
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
      borderRadius: 22,
      padding: 19,
      gap: 8,
      borderColor: COLORS.borderStrong,
    },
    eyebrow: {
      color: COLORS.brand,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 1.4,
    },
    pageTitle: {
      color: COLORS.textPrimary,
      fontSize: 23,
      lineHeight: 29,
      fontWeight: "900",
    },
    mutedText: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 20 },
    mutedSmall: { color: COLORS.textMuted, fontSize: 11.5, lineHeight: 16 },
    infoBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: "rgba(56,189,248,0.12)",
      borderWidth: 1,
      borderColor: "rgba(56,189,248,0.35)",
      borderRadius: 12,
      padding: 12,
    },
    infoBannerText: { flex: 1, color: "#BAE6FD", fontSize: 12, lineHeight: 17 },
    draftBanner: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: "rgba(245,158,11,0.16)",
      borderWidth: 1,
      borderColor: "rgba(245,158,11,0.4)",
      borderRadius: 12,
      padding: 12,
    },
    draftText: { color: COLORS.amber, fontSize: 12, fontWeight: "700" },
    keepLink: { color: COLORS.textPrimary, fontSize: 12, fontWeight: "700" },
    discardLink: { color: COLORS.live, fontSize: 12, fontWeight: "700" },
    errBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: COLORS.liveSoft,
      borderWidth: 1,
      borderColor: "rgba(239,68,68,0.4)",
      borderRadius: 12,
      padding: 12,
    },
    errBannerText: {
      flex: 1,
      color: COLORS.live,
      fontSize: 12.5,
      fontWeight: "600",
    },
    okBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: COLORS.emeraldSoft,
      borderWidth: 1,
      borderColor: "rgba(16,185,129,0.4)",
      borderRadius: 12,
      padding: 12,
    },
    okBannerText: {
      flex: 1,
      color: COLORS.emerald,
      fontSize: 12.5,
      fontWeight: "700",
    },
    sectionCard: {
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 20,
      padding: 16,
      gap: 13,
    },
    sectionHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    sectionTitle: {
      color: COLORS.textPrimary,
      fontSize: 15.5,
      lineHeight: 21,
      fontWeight: "900",
      flexShrink: 1,
    },
    subCard: {
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 16,
      padding: 14,
      gap: 10,
    },
    subCardTitle: {
      color: COLORS.textPrimary,
      fontSize: 13.5,
      fontWeight: "800",
    },
    hostelBox: {
      backgroundColor: "rgba(56,189,248,0.08)",
      borderWidth: 1,
      borderColor: "rgba(56,189,248,0.28)",
      borderRadius: 12,
      padding: 12,
      gap: 8,
    },
    label: {
      color: COLORS.textSecondary,
      fontSize: 12,
      fontWeight: "800",
      marginBottom: 1,
    },
    input: {
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 13,
      paddingHorizontal: 14,
      paddingVertical: 13,
      minHeight: 48,
      color: COLORS.textPrimary,
      fontSize: 14,
    },
    twoCol: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 8,
      minHeight: 48,
    },
    switchLabel: {
      color: COLORS.textPrimary,
      fontSize: 13.5,
      fontWeight: "700",
    },
    inlineAddRow: { flexDirection: "row", gap: 8, alignItems: "center" },
    addMiniBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: COLORS.brand,
      borderRadius: 10,
      paddingHorizontal: 12,
      height: 40,
    },
    addMiniBtnText: { color: COLORS.white, fontSize: 12.5, fontWeight: "800" },
    addChipBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: COLORS.brand,
      borderRadius: 999,
      paddingHorizontal: 11,
      paddingVertical: 6,
    },
    addChipText: { color: COLORS.white, fontSize: 11.5, fontWeight: "800" },
    imageRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 11,
      padding: 8,
    },
    imgThumb: {
      width: 64,
      height: 48,
      borderRadius: 8,
      backgroundColor: COLORS.surfaceMuted,
    },
    centerSmall: { alignItems: "center", justifyContent: "center" },
    inlineAction: { flexDirection: "row", alignItems: "center", gap: 4 },
    inlineActionText: {
      color: COLORS.textSecondary,
      fontSize: 11.5,
      fontWeight: "700",
    },
    chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
    chip: {
      paddingHorizontal: 13,
      paddingVertical: 9,
      borderRadius: 999,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    chipActive: {
      backgroundColor: COLORS.brandSoft,
      borderColor: COLORS.brand,
    },
    chipText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "700" },
    chipTextActive: { color: COLORS.brand },
    webUploadNote: {
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
      borderRadius: 12,
      padding: 12,
      gap: 9,
    },
    webUploadText: {
      color: COLORS.textSecondary,
      fontSize: 12,
      lineHeight: 17,
    },
    webLinkBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      backgroundColor: COLORS.brand,
      borderRadius: 10,
      height: 40,
    },
    webLinkBtnText: { color: COLORS.white, fontSize: 12.5, fontWeight: "800" },
    footerActions: {
      flexDirection: "row",
      gap: 10,
      paddingTop: 8,
      paddingBottom: 8,
    },
    primaryBtn: {
      height: 52,
      paddingHorizontal: 18,
      borderRadius: 15,
      backgroundColor: COLORS.brand,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
    },
    primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
    secondaryBtn: {
      height: 52,
      paddingHorizontal: 16,
      borderRadius: 15,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
      alignItems: "center",
      justifyContent: "center",
    },
    secondaryBtnText: {
      color: COLORS.textPrimary,
      fontSize: 13.5,
      fontWeight: "700",
    },
  });

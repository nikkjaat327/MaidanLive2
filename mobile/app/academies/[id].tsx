import {
  type ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AcademyGrowthSection } from "../../src/components/academies/AcademyGrowthSection";
import {
  ActivityIndicator,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  BedDouble,
  Bookmark,
  Building2,
  Bus,
  Calendar,
  Car,
  CheckCircle2,
  ChevronRight,
  Clock,
  Dumbbell,
  Eye,
  Flag,
  Globe,
  GraduationCap,
  HeartPulse,
  IndianRupee,
  Info,
  LogIn,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  Navigation,
  Phone,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Shirt,
  Trees,
  Trophy,
  UserPlus,
  Users,
  Utensils,
  Waves,
  X,
} from "lucide-react-native";
import {
  academiesApi,
  type AcademyData,
  type AcademyEnquiryMessage,
  type AcademyEnquiryThread,
  type AcademyFacilities,
} from "../../src/services/academiesApi";
import { useAuth } from "../../src/context/AuthContext";
import {
  extractApiError,
  getStoredToken,
  resolveApiMediaUrl,
} from "../../src/api/client";
import { getSocketClient } from "../../src/socket/client";
import { BookTrialModal } from "../../src/components/academies/BookTrialModal";
import { TeamAvatar } from "../../src/components/home/TeamAvatar";
import { COLORS } from "../../src/theme/colors";
import {
  useThemedColors,
  type LegacyThemedColors,
} from "../../src/theme/themedPalette";

type SectionId = "programs" | "roster" | "fees" | "facilities" | "about";

const ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || "")
  .trim()
  .replace(/\/+$/, "");
const SCREEN_WIDTH = Dimensions.get("window").width;

const REPORT_REASONS = [
  "Incorrect Contact / Fee Info",
  "Misleading Facilities",
  "Duplicate Listing",
  "Inappropriate Content",
  "Other",
];

const FACILITY_ITEMS: Array<{
  key: keyof AcademyFacilities;
  label: string;
}> = [
  { key: "outdoorGround", label: "Outdoor Ground" },
  { key: "indoorTrainingArea", label: "Indoor Hall" },
  { key: "gymFitnessArea", label: "Gym & Fitness" },
  { key: "swimmingPool", label: "Swimming Pool" },
  { key: "hostelAvailable", label: "Hostel" },
  { key: "foodAvailable", label: "Food / Mess" },
  { key: "transportAvailable", label: "Transport" },
  { key: "medicalFirstAid", label: "Medical / First Aid" },
  { key: "equipmentProvided", label: "Equipment Provided" },
  { key: "changingRooms", label: "Changing Rooms" },
  { key: "parkingAvailable", label: "Parking" },
];

function renderFacilityIcon(
  key: keyof AcademyFacilities,
  color: string,
  size = 15,
) {
  switch (key) {
    case "outdoorGround":
      return <Trees size={size} color={color} />;
    case "indoorTrainingArea":
      return <Building2 size={size} color={color} />;
    case "gymFitnessArea":
      return <Dumbbell size={size} color={color} />;
    case "swimmingPool":
      return <Waves size={size} color={color} />;
    case "hostelAvailable":
      return <BedDouble size={size} color={color} />;
    case "foodAvailable":
      return <Utensils size={size} color={color} />;
    case "transportAvailable":
      return <Bus size={size} color={color} />;
    case "medicalFirstAid":
      return <HeartPulse size={size} color={color} />;
    case "equipmentProvided":
      return <Trophy size={size} color={color} />;
    case "changingRooms":
      return <Shirt size={size} color={color} />;
    case "parkingAvailable":
      return <Car size={size} color={color} />;
    default:
      return <Building2 size={size} color={color} />;
  }
}

function buildSafeMapsUrl(ac: AcademyData): string {
  const raw = (ac.googleMapsUrl || "").trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  const q = [ac.name, ac.fullAddress, ac.city, ac.state]
    .filter(Boolean)
    .join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    q,
  )}`;
}

function formatRupee(val?: number | null): string {
  if (val === null || val === undefined) return "—";
  return `₹${Number(val).toLocaleString("en-IN")}`;
}

export default function AcademyDetailScreen() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { id: rawId, enquiry } = useLocalSearchParams<{
    id: string;
    enquiry?: string;
  }>();
  const id = Array.isArray(rawId) ? rawId[0] : rawId || "";
  const enquiryParam = Array.isArray(enquiry) ? enquiry[0] : enquiry || "";
  const { user } = useAuth();
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState<SectionId>("programs");
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showAllRoster, setShowAllRoster] = useState(false);

  const [banner, setBanner] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);

  // Join Academy Modal
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinMessage, setJoinMessage] = useState("");
  const [joinBusy, setJoinBusy] = useState(false);

  // Report Modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState("");
  const [reporting, setReporting] = useState(false);

  // Book Trial Modal
  const [trialOpen, setTrialOpen] = useState(false);
  const [trialDefaultSport, setTrialDefaultSport] = useState<
    string | undefined
  >(undefined);

  // Real-Time Enquiry Chat Modal
  const [chatOpen, setChatOpen] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatThread, setChatThread] = useState<AcademyEnquiryThread | null>(
    null,
  );
  const [chatMessages, setChatMessages] = useState<AcademyEnquiryMessage[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [sportInterest, setSportInterest] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const chatScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const chatThreadRef = useRef<AcademyEnquiryThread | null>(null);
  chatThreadRef.current = chatThread;

  const academyQuery = useQuery({
    queryKey: ["academies", "detail", id],
    queryFn: () => academiesApi.getAcademyDetail(id),
    enabled: Boolean(id),
  });

  const membersQuery = useQuery({
    queryKey: ["academies", "members", id],
    queryFn: () => academiesApi.getAcademyPublicMembers(id),
    enabled: Boolean(id),
  });

  const bookmarksQuery = useQuery({
    queryKey: ["academies", "bookmarks", user?.id || "guest"],
    queryFn: () => academiesApi.getMyBookmarks(),
    enabled: Boolean(user),
  });

  const myConnectionsQuery = useQuery({
    queryKey: ["academies", "my-connections", user?.id || "guest"],
    queryFn: () => academiesApi.getMyConnections(),
    enabled: Boolean(user),
  });

  const academy = academyQuery.data || null;
  const members = membersQuery.data || [];
  const bookmarked = Boolean(
    user && id && (bookmarksQuery.data || []).includes(id),
  );

  const viewerConnStatus = useMemo<
    "NONE" | "ACTIVE" | "PENDING_OUTGOING" | "PENDING_INCOMING"
  >(() => {
    const conn = myConnectionsQuery.data;
    if (!user || !conn || !id) return "NONE";
    if (
      conn.memberships.some(
        (m) =>
          m.academyId === id && m.status !== "REMOVED" && m.status !== "LEFT",
      )
    ) {
      return "ACTIVE";
    }
    if (conn.outgoingRequests.some((r) => r.academyId === id)) {
      return "PENDING_OUTGOING";
    }
    if (conn.incomingInvitations.some((r) => r.academyId === id)) {
      return "PENDING_INCOMING";
    }
    return "NONE";
  }, [myConnectionsQuery.data, user, id]);

  const gallery = useMemo(() => {
    if (!academy) return [];
    const base = Array.isArray(academy.images) ? academy.images : [];
    const cover = String(academy.coverImageUrl || "").trim();
    const list = cover
      ? [
          { url: cover, isPrimary: true },
          ...base.filter((img) => String(img?.url || "").trim() !== cover),
        ]
      : base;
    return list
      .map((img) => ({ ...img, resolved: resolveApiMediaUrl(img.url) }))
      .filter((img) => Boolean(img.resolved));
  }, [academy]);

  useEffect(() => {
    if (academy?.sports?.length && !sportInterest) {
      setSportInterest(academy.sports[0].sportName || "");
    }
  }, [academy, sportInterest]);

  const openEnquiryModal = useCallback(
    async (
      preferredThreadId?: string,
      draftMessage?: string,
      draftSport?: string,
    ) => {
      if (draftSport) setSportInterest(draftSport);
      if (draftMessage !== undefined) setMessageInput(draftMessage);
      setChatOpen(true);
      if (!user || !academy) return;

      setChatLoading(true);
      try {
        if (preferredThreadId) {
          const res = await academiesApi.getEnquiryMessages(preferredThreadId);
          setChatThread(res.thread);
          setChatMessages(res.messages);
          await academiesApi.markEnquiryRead(preferredThreadId).catch(() => {});
          return;
        }
        const mine = await academiesApi.listMyEnquiries();
        const existing =
          mine.sentThreads.find((t) => t.academyId === academy.id) ||
          mine.receivedThreads.find((t) => t.academyId === academy.id);
        if (existing) {
          const res = await academiesApi.getEnquiryMessages(existing.id);
          setChatThread(res.thread);
          setChatMessages(res.messages);
          await academiesApi.markEnquiryRead(existing.id).catch(() => {});
        }
      } catch {
        // Ignore initial lookup failure; user can still send a new enquiry
      } finally {
        setChatLoading(false);
      }
    },
    [user, academy],
  );

  // Auto-open enquiry chat when navigated with ?enquiry=<threadId>
  useEffect(() => {
    if (!enquiryParam || !user || !academy) return;
    if (chatOpen && chatThread?.id === enquiryParam) return;
    void openEnquiryModal(enquiryParam);
  }, [enquiryParam, user, academy, chatOpen, chatThread?.id, openEnquiryModal]);

  // Real-time Socket.IO room join for enquiry chat
  useEffect(() => {
    if (!user || !chatOpen || !chatThread?.id) return;
    const threadId = chatThread.id;
    const socket = getSocketClient();
    let disposed = false;

    const joinRoom = () => {
      void getStoredToken().then((token) => {
        if (disposed || !token) return;
        socket.emit("enquiry:join", { token, threadId });
      });
    };

    const onEnquiryMessage = (payload: {
      threadId?: string;
      message?: AcademyEnquiryMessage;
      thread?: AcademyEnquiryThread;
    }) => {
      if (disposed || !payload?.message) return;
      if (payload.threadId !== threadId && payload.thread?.id !== threadId)
        return;
      if (payload.thread) setChatThread(payload.thread);
      setChatMessages((prev) =>
        prev.some((m) => m.id === payload.message!.id)
          ? prev
          : [...prev, payload.message!],
      );
      if (payload.message.senderUserId !== user.id) {
        void academiesApi.markEnquiryRead(threadId).catch(() => {});
      }
      setTimeout(
        () => chatScrollRef.current?.scrollToEnd({ animated: true }),
        80,
      );
    };

    joinRoom();
    socket.on("connect", joinRoom);
    socket.on("enquiry:message", onEnquiryMessage);

    return () => {
      disposed = true;
      socket.off("connect", joinRoom);
      socket.off("enquiry:message", onEnquiryMessage);
      socket.emit("enquiry:leave", { threadId });
    };
  }, [user, chatOpen, chatThread?.id]);

  const handleToggleBookmark = async () => {
    if (!academy) return;
    if (!user) {
      setBanner({
        type: "err",
        text: "Sign in to bookmark and save academies.",
      });
      return;
    }
    setBookmarkBusy(true);
    setBanner(null);
    const key = ["academies", "bookmarks", user.id];
    const prev = qc.getQueryData<string[]>(key) || [];
    qc.setQueryData<string[]>(
      key,
      prev.includes(academy.id)
        ? prev.filter((x) => x !== academy.id)
        : [...prev, academy.id],
    );
    try {
      const res = await academiesApi.toggleBookmark(academy.id);
      qc.setQueryData<string[]>(key, (curr: string[] = []) => {
        const has = curr.includes(academy.id);
        if (res.bookmarked && !has) return [...curr, academy.id];
        if (!res.bookmarked && has) return curr.filter((x) => x !== academy.id);
        return curr;
      });
    } catch (err) {
      qc.setQueryData<string[]>(key, prev);
      setBanner({
        type: "err",
        text: extractApiError(err, "Could not update bookmark."),
      });
    } finally {
      setBookmarkBusy(false);
    }
  };

  const handleShare = async () => {
    if (!academy) return;
    const url = ORIGIN_BASE
      ? `${ORIGIN_BASE}/academies/${encodeURIComponent(academy.id)}`
      : "";
    try {
      await Share.share({
        title: academy.name,
        message: url
          ? `Check out ${academy.name} (${academy.city}, ${academy.state}) on MaidanLive\n${url}`
          : `Check out ${academy.name} (${academy.city}, ${academy.state}) on MaidanLive`,
      });
    } catch {
      // Dismissed
    }
  };

  const openExternalUrl = async (rawUrl: string) => {
    const clean = (rawUrl || "").trim();
    if (
      !/^https?:\/\//i.test(clean) &&
      !/^tel:/i.test(clean) &&
      !/^mailto:/i.test(clean)
    ) {
      return;
    }
    try {
      await Linking.openURL(clean);
    } catch {
      setBanner({ type: "err", text: "Could not open link on this device." });
    }
  };

  const handleJoinSubmit = async () => {
    if (!academy) return;
    setJoinBusy(true);
    setBanner(null);
    try {
      await academiesApi.requestAcademyConnection(
        academy.id,
        joinMessage.trim() || undefined,
      );
      setJoinOpen(false);
      setJoinMessage("");
      setBanner({
        type: "ok",
        text: "Join request sent! The academy owner will review it shortly.",
      });
      await qc.invalidateQueries({ queryKey: ["academies", "my-connections"] });
    } catch (err) {
      const msg = extractApiError(err, "Unable to send join request.");
      setBanner({ type: "err", text: msg });
      if (/player\s*id/i.test(msg)) {
        setJoinOpen(false);
        router.push("/players/register");
      }
    } finally {
      setJoinBusy(false);
    }
  };

  const handleReportSubmit = async () => {
    if (!academy) return;
    if (!user) {
      setReportOpen(false);
      router.push("/login");
      return;
    }
    setReporting(true);
    setBanner(null);
    try {
      await academiesApi.reportAcademy(
        academy.id,
        reportReason,
        reportDetails.trim() || undefined,
      );
      setReportOpen(false);
      setReportDetails("");
      setBanner({
        type: "ok",
        text: "Thank you. Your report has been submitted for review.",
      });
    } catch (err) {
      setBanner({
        type: "err",
        text: extractApiError(err, "Unable to submit report."),
      });
    } finally {
      setReporting(false);
    }
  };

  const handleSendChat = async () => {
    if (!academy || !user || !messageInput.trim()) return;
    setSendingMsg(true);
    try {
      if (!chatThread) {
        const res = await academiesApi.startEnquiry(academy.id, {
          message: messageInput.trim(),
          sportInterest: sportInterest || undefined,
        });
        setChatThread(res.thread);
        setChatMessages([res.message]);
      } else {
        const res = await academiesApi.sendEnquiryMessage(
          chatThread.id,
          messageInput.trim(),
        );
        setChatThread(res.thread);
        setChatMessages((prev) =>
          prev.some((m) => m.id === res.message.id)
            ? prev
            : [...prev, res.message],
        );
      }
      setMessageInput("");
      setTimeout(
        () => chatScrollRef.current?.scrollToEnd({ animated: true }),
        80,
      );
    } catch (err) {
      setBanner({
        type: "err",
        text: extractApiError(err, "Could not send message."),
      });
    } finally {
      setSendingMsg(false);
    }
  };

  const onRefresh = useCallback(async () => {
    await Promise.all([
      academyQuery.refetch(),
      membersQuery.refetch(),
      user ? bookmarksQuery.refetch() : Promise.resolve(),
      user ? myConnectionsQuery.refetch() : Promise.resolve(),
    ]);
  }, [academyQuery, membersQuery, bookmarksQuery, myConnectionsQuery, user]);

  if (academyQuery.isLoading) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: "Academy" }} />
        <ActivityIndicator size="small" color={COLORS.brand} />
        <Text style={styles.mutedText}>Loading academy details...</Text>
      </View>
    );
  }

  if (academyQuery.isError || !academy) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: "Academy" }} />
        <Building2 size={32} color={COLORS.textMuted} />
        <Text style={styles.errorTitle}>Academy unavailable</Text>
        <Text style={styles.mutedText}>
          {extractApiError(academyQuery.error, "Sports academy not found.")}
        </Text>
        <Pressable
          onPress={() => void academyQuery.refetch()}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryBtnText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const f = academy.feeDetails;
  const heroLogoUrl =
    resolveApiMediaUrl(academy.logoUrl) || gallery[0]?.resolved || "";
  const activeFacilities = FACILITY_ITEMS.filter((item) =>
    Boolean(academy.facilities?.[item.key]),
  );
  const visibleMembers = showAllRoster ? members : members.slice(0, 6);
  const hasGeneralFees = Boolean(
    f &&
      f.feeDisplayMode !== "contact" &&
      (f.monthlyFee != null ||
        f.quarterlyFee != null ||
        f.halfYearlyFee != null ||
        f.annualFee != null ||
        f.admissionFee != null ||
        f.registrationFee != null),
  );
  const gameWiseSports = (academy.sports || []).filter(
    (sp) => sp.feeMode && sp.feeMode !== "inherit",
  );
  const socialEntries = [
    { label: "Instagram", url: academy.socialLinks?.instagram },
    { label: "YouTube", url: academy.socialLinks?.youtube },
    { label: "Facebook", url: academy.socialLinks?.facebook },
    { label: "Twitter / X", url: academy.socialLinks?.twitter },
  ].filter((item) =>
    Boolean(item.url && /^https?:\/\//i.test(item.url.trim())),
  );

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: academy.name }} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={academyQuery.isRefetching && !academyQuery.isLoading}
            onRefresh={() => void onRefresh()}
            tintColor={COLORS.brand}
            colors={[COLORS.brand]}
            progressBackgroundColor={COLORS.surface}
          />
        }
      >
        {banner ? (
          <Pressable
            onPress={() => setBanner(null)}
            style={[
              styles.banner,
              banner.type === "ok" ? styles.bannerOk : styles.bannerErr,
            ]}
          >
            <Text style={styles.bannerText}>{banner.text}</Text>
            <X size={15} color={COLORS.textSecondary} />
          </Pressable>
        ) : null}

        {/* Hero Card */}
        <View style={styles.heroCard}>
          {/* Cover / Gallery */}
          <View style={styles.galleryBox}>
            {gallery.length > 0 ? (
              <>
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={(e) => {
                    const idx = Math.round(
                      e.nativeEvent.contentOffset.x /
                        Math.max(1, SCREEN_WIDTH - 32),
                    );
                    setActiveImgIdx(
                      Math.max(0, Math.min(gallery.length - 1, idx)),
                    );
                  }}
                >
                  {gallery.map((img, i) => (
                    <Pressable
                      key={`${img.resolved}-${i}`}
                      onPress={() => setLightboxIdx(i)}
                      style={{ width: SCREEN_WIDTH - 32, height: 196 }}
                    >
                      <Image
                        source={{ uri: img.resolved }}
                        style={{ width: "100%", height: "100%" }}
                        resizeMode="cover"
                      />
                    </Pressable>
                  ))}
                </ScrollView>
                {gallery.length > 1 ? (
                  <View style={styles.imgCounter}>
                    <Text style={styles.imgCounterText}>
                      {activeImgIdx + 1} / {gallery.length}
                    </Text>
                  </View>
                ) : null}
                <Pressable
                  onPress={() => setLightboxIdx(activeImgIdx)}
                  style={styles.expandBtn}
                  hitSlop={8}
                >
                  <Maximize2 size={15} color={COLORS.white} />
                </Pressable>
              </>
            ) : (
              <View style={styles.galleryFallback}>
                <Building2 size={42} color={COLORS.textMuted} />
              </View>
            )}
          </View>

          {/* Identity Block */}
          <View style={styles.identityBody}>
            <View style={styles.identityTop}>
              <View style={styles.logoFrame}>
                {heroLogoUrl ? (
                  <Image
                    source={{ uri: heroLogoUrl }}
                    style={{ width: "100%", height: "100%" }}
                    resizeMode="cover"
                  />
                ) : (
                  <Building2 size={28} color={COLORS.brand} />
                )}
              </View>

              <View style={{ flex: 1, gap: 4, paddingTop: 6 }}>
                <View style={styles.nameLine}>
                  <Text style={styles.academyTitle} numberOfLines={2}>
                    {academy.name}
                  </Text>
                  {academy.approvalStatus === "APPROVED" ? (
                    <BadgeCheck size={18} color={COLORS.emerald} />
                  ) : null}
                </View>
                {typeof academy.viewsCount === "number" ? (
                  <View style={styles.inlineMeta}>
                    <Eye size={12} color={COLORS.textMuted} />
                    <Text style={styles.mutedSmall}>
                      {academy.viewsCount} views
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            {/* Status Tags */}
            <View style={styles.tagRow}>
              <View
                style={[
                  styles.statusChip,
                  academy.admissionOpen
                    ? styles.chipEmerald
                    : styles.chipNeutral,
                ]}
              >
                <GraduationCap
                  size={12}
                  color={
                    academy.admissionOpen
                      ? COLORS.emerald
                      : COLORS.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.statusChipText,
                    {
                      color: academy.admissionOpen
                        ? COLORS.emerald
                        : COLORS.textSecondary,
                    },
                  ]}
                >
                  {academy.admissionOpen
                    ? "Admissions Open"
                    : "Admissions Closed"}
                </Text>
              </View>

              {academy.approvalStatus === "APPROVED" ? (
                <View style={[styles.statusChip, styles.chipAmber]}>
                  <ShieldCheck size={12} color={COLORS.amber} />
                  <Text
                    style={[styles.statusChipText, { color: COLORS.amber }]}
                  >
                    Verified Academy
                  </Text>
                </View>
              ) : (
                <View style={[styles.statusChip, styles.chipNeutral]}>
                  <ShieldAlert size={12} color={COLORS.amber} />
                  <Text
                    style={[styles.statusChipText, { color: COLORS.amber }]}
                  >
                    Under Review
                  </Text>
                </View>
              )}
            </View>

            {academy.description ? (
              <Text style={styles.tagline} numberOfLines={3}>
                {academy.description}
              </Text>
            ) : null}

            {/* Contact Links */}
            <View style={styles.contactStack}>
              <Pressable
                onPress={() => void openExternalUrl(buildSafeMapsUrl(academy))}
                style={styles.contactRow}
              >
                <MapPin size={14} color={COLORS.brand} />
                <Text style={styles.contactText}>
                  {[
                    academy.fullAddress,
                    academy.city,
                    academy.state,
                    academy.country,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </Text>
              </Pressable>
              {academy.contactMobile ? (
                <Pressable
                  onPress={() =>
                    void openExternalUrl(`tel:${academy.contactMobile}`)
                  }
                  style={styles.contactRow}
                >
                  <Phone size={14} color={COLORS.textMuted} />
                  <Text style={styles.contactText}>
                    {academy.contactMobile}
                  </Text>
                </Pressable>
              ) : null}
              {academy.contactEmail ? (
                <Pressable
                  onPress={() =>
                    void openExternalUrl(`mailto:${academy.contactEmail}`)
                  }
                  style={styles.contactRow}
                >
                  <Mail size={14} color={COLORS.textMuted} />
                  <Text style={styles.contactText}>{academy.contactEmail}</Text>
                </Pressable>
              ) : null}
              {academy.websiteUrl &&
              /^https?:\/\//i.test(academy.websiteUrl.trim()) ? (
                <Pressable
                  onPress={() => void openExternalUrl(academy.websiteUrl!)}
                  style={styles.contactRow}
                >
                  <Globe size={14} color={COLORS.emerald} />
                  <Text
                    style={[styles.contactText, { color: COLORS.emerald }]}
                    numberOfLines={1}
                  >
                    {academy.websiteUrl}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {/* 5-Tile Action Bar */}
            <View style={styles.actionTilesRow}>
              <ActionTile
                label={bookmarked ? "Saved" : "Save"}
                active={bookmarked}
                disabled={bookmarkBusy}
                onPress={() => void handleToggleBookmark()}
                icon={
                  <Bookmark
                    size={16}
                    color={bookmarked ? COLORS.brand : COLORS.textPrimary}
                    fill={bookmarked ? COLORS.brand : "transparent"}
                  />
                }
              />
              <ActionTile
                label="Share"
                onPress={() => void handleShare()}
                icon={<Share2 size={16} color={COLORS.textPrimary} />}
              />
              <ActionTile
                label="Map"
                onPress={() => void openExternalUrl(buildSafeMapsUrl(academy))}
                icon={<Navigation size={16} color={COLORS.brand} />}
              />
              <ActionTile
                label="Report"
                onPress={() => setReportOpen(true)}
                icon={<Flag size={16} color={COLORS.textPrimary} />}
              />
              <ActionTile
                label="Enquiry"
                highlight
                onPress={() => void openEnquiryModal()}
                icon={<MessageCircle size={16} color={COLORS.brand} />}
              />
            </View>

            {/* Primary CTAs */}
            {academy.approvalStatus === "APPROVED" ? (
              <View style={{ gap: 8, paddingTop: 2 }}>
                <Pressable
                  onPress={() => {
                    setTrialDefaultSport(academy.sports?.[0]?.sportName);
                    setTrialOpen(true);
                  }}
                  style={styles.bookTrialCta}
                >
                  <Calendar size={16} color={COLORS.white} />
                  <Text style={styles.bookTrialCtaText}>
                    Book Trial Session
                  </Text>
                </Pressable>

                {viewerConnStatus === "ACTIVE" ? (
                  <View style={styles.connStatusPill}>
                    <CheckCircle2 size={14} color={COLORS.emerald} />
                    <Text
                      style={[styles.connStatusText, { color: COLORS.emerald }]}
                    >
                      Connected Member
                    </Text>
                  </View>
                ) : viewerConnStatus === "PENDING_OUTGOING" ? (
                  <View
                    style={[styles.connStatusPill, styles.connStatusPending]}
                  >
                    <Clock size={14} color={COLORS.amber} />
                    <Text
                      style={[styles.connStatusText, { color: COLORS.amber }]}
                    >
                      Join Request Pending
                    </Text>
                  </View>
                ) : viewerConnStatus === "PENDING_INCOMING" ? (
                  <Pressable
                    onPress={() => router.push("/my-player-id")}
                    style={styles.joinBtn}
                  >
                    <UserPlus size={15} color={COLORS.white} />
                    <Text style={styles.joinBtnText}>
                      Accept Academy Invite
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => {
                      if (!user) {
                        router.push("/login");
                        return;
                      }
                      setJoinOpen(true);
                    }}
                    style={styles.joinBtn}
                  >
                    <UserPlus size={15} color={COLORS.white} />
                    <Text style={styles.joinBtnText}>Join Academy</Text>
                  </Pressable>
                )}
              </View>
            ) : null}
          </View>
        </View>

        {/* Section Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {(
            [
              {
                id: "programs",
                label: `Programs (${academy.sports?.length || 0})`,
              },
              { id: "roster", label: `Roster (${members.length})` },
              { id: "fees", label: "Fees" },
              { id: "facilities", label: "Facilities" },
              { id: "about", label: "About" },
            ] as Array<{ id: SectionId; label: string }>
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* TAB: PROGRAMS */}
        {activeTab === "programs" ? (
          <View style={{ gap: 12 }}>
            {(academy.sports || []).length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.mutedText}>
                  Contact the academy via Enquiry for batch timings and sports
                  offered.
                </Text>
              </View>
            ) : (
              academy.sports.map((sp, idx) => {
                const hasCustomFee = Boolean(
                  sp.feeMode && sp.feeMode !== "inherit",
                );
                const feeLabel =
                  sp.feeMode === "contact"
                    ? "Contact for fee"
                    : hasCustomFee && sp.monthlyFee != null
                    ? `${sp.feeMode === "starting" ? "From " : ""}${formatRupee(
                        sp.monthlyFee,
                      )}/mo`
                    : f?.monthlyFee != null && f.feeDisplayMode !== "contact"
                    ? `${
                        f.feeDisplayMode === "starting" ? "From " : ""
                      }${formatRupee(f.monthlyFee)}/mo`
                    : "Contact for fee";
                const isContactFee = feeLabel === "Contact for fee";

                return (
                  <View key={`${sp.sportName}-${idx}`} style={styles.card}>
                    <View style={styles.cardTopRow}>
                      <View style={styles.programIconBox}>
                        <Trophy size={16} color={COLORS.brand} />
                      </View>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {sp.sportName}
                      </Text>
                      <View style={styles.feeTag}>
                        <Text style={styles.feeTagText}>{feeLabel}</Text>
                      </View>
                    </View>

                    <View style={styles.programGrid}>
                      <View style={styles.programCol}>
                        <Text style={styles.progLabel}>Levels</Text>
                        <Text style={styles.progVal}>
                          {sp.skillLevels?.length
                            ? sp.skillLevels.join(", ")
                            : "All Levels"}
                        </Text>
                      </View>
                      <View
                        style={[styles.programCol, styles.programColBorder]}
                      >
                        <Text style={styles.progLabel}>Age Groups</Text>
                        <Text style={styles.progVal}>
                          {sp.ageGroups?.length
                            ? sp.ageGroups.join(", ")
                            : "Open Age"}
                        </Text>
                      </View>
                      <View
                        style={[styles.programCol, styles.programColBorder]}
                      >
                        <Text style={styles.progLabel}>Batches</Text>
                        <Text style={styles.progVal}>
                          {sp.genderBatches?.length
                            ? sp.genderBatches.join(", ")
                            : "All"}
                        </Text>
                      </View>
                    </View>

                    {sp.trainingDays || sp.trainingTimings ? (
                      <View style={styles.inlineMeta}>
                        <Clock size={13} color={COLORS.textMuted} />
                        <Text style={styles.bodyText}>
                          {[sp.trainingDays, sp.trainingTimings]
                            .filter(Boolean)
                            .join(" • ")}
                        </Text>
                      </View>
                    ) : null}

                    {sp.feeNotes ? (
                      <Text style={styles.mutedSmall}>{sp.feeNotes}</Text>
                    ) : null}

                    <View style={{ flexDirection: "row", gap: 8 }}>
                      {isContactFee ? (
                        <Pressable
                          onPress={() =>
                            void openEnquiryModal(
                              undefined,
                              `Hi ${academy.name}, could you share the fee structure and batch timings for ${sp.sportName}?`,
                              sp.sportName,
                            )
                          }
                          style={[styles.secondaryBtn, { flex: 1 }]}
                        >
                          <MessageCircle size={14} color={COLORS.textPrimary} />
                          <Text style={styles.secondaryBtnText}>Ask Fee</Text>
                        </Pressable>
                      ) : null}
                      {academy.approvalStatus === "APPROVED" ? (
                        <Pressable
                          onPress={() => {
                            setTrialDefaultSport(sp.sportName);
                            setTrialOpen(true);
                          }}
                          style={[styles.outlineBrandBtn, { flex: 1 }]}
                        >
                          <Calendar size={14} color={COLORS.brand} />
                          <Text style={styles.outlineBrandText}>
                            Book Trial
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        ) : null}

        {/* TAB: ROSTER & COACHES */}
        {activeTab === "roster" ? (
          <View style={{ gap: 12 }}>
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Users size={16} color={COLORS.brand} />
                <Text style={styles.cardTitle}>
                  Connected Players ({members.length})
                </Text>
              </View>
              {membersQuery.isLoading ? (
                <ActivityIndicator size="small" color={COLORS.brand} />
              ) : members.length === 0 ? (
                <Text style={styles.mutedText}>
                  No public roster members listed yet.
                </Text>
              ) : (
                <>
                  {visibleMembers.map((m) => {
                    const targetId =
                      m.uniquePlayerId || m.playerProfileId || "";
                    const rowContent = (
                      <>
                        <TeamAvatar
                          name={m.fullName || "Player"}
                          logoUrl={m.profilePhotoUrl}
                          size={40}
                        />
                        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                          <View style={styles.nameLine}>
                            <Text style={styles.rowTitle} numberOfLines={1}>
                              {m.fullName || "Academy Member"}
                            </Text>
                            {m.isVerifiedPlayer ? (
                              <BadgeCheck size={14} color={COLORS.emerald} />
                            ) : null}
                          </View>
                          <Text style={styles.mutedSmall} numberOfLines={1}>
                            {[m.roleInAcademy, m.city, m.sports?.[0]?.sportName]
                              .filter(Boolean)
                              .join(" · ")}
                          </Text>
                        </View>
                        {targetId ? (
                          <ChevronRight size={16} color={COLORS.textMuted} />
                        ) : null}
                      </>
                    );

                    return targetId ? (
                      <Pressable
                        key={m.id}
                        onPress={() =>
                          router.push(
                            `/verified-player/${encodeURIComponent(targetId)}`,
                          )
                        }
                        style={styles.listRow}
                      >
                        {rowContent}
                      </Pressable>
                    ) : (
                      <View key={m.id} style={styles.listRow}>
                        {rowContent}
                      </View>
                    );
                  })}
                  {members.length > 6 ? (
                    <Pressable
                      onPress={() => setShowAllRoster((v) => !v)}
                      style={styles.secondaryBtn}
                    >
                      <Text style={styles.secondaryBtnText}>
                        {showAllRoster
                          ? "Show Less"
                          : `View All (${members.length})`}
                      </Text>
                    </Pressable>
                  ) : null}
                </>
              )}
            </View>

            {(academy.coaches || []).length > 0 ? (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <GraduationCap size={16} color={COLORS.brand} />
                  <Text style={styles.cardTitle}>
                    Coaching Staff ({academy.coaches.length})
                  </Text>
                </View>
                {academy.coaches.map((c, idx) => (
                  <View
                    key={c.id || `${c.name}-${idx}`}
                    style={styles.coachCard}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <TeamAvatar
                        name={c.name}
                        logoUrl={c.photoUrl}
                        size={42}
                      />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.rowTitle}>{c.name}</Text>
                        <Text style={styles.mutedSmall}>
                          {[
                            c.role || "Coach",
                            c.sportName,
                            c.experienceYears
                              ? `${c.experienceYears} yrs exp`
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </Text>
                      </View>
                    </View>
                    {c.qualifications ? (
                      <Text style={styles.bodyText}>{c.qualifications}</Text>
                    ) : null}
                    {c.bio ? (
                      <Text style={styles.mutedSmall}>{c.bio}</Text>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* TAB: FEES */}
        {activeTab === "fees" ? (
          <View style={{ gap: 12 }}>
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <IndianRupee size={16} color={COLORS.emerald} />
                <Text style={styles.cardTitle}>Fee Structure</Text>
              </View>

              {hasGeneralFees && f ? (
                <>
                  <InfoRow
                    label="Monthly Fee"
                    value={formatRupee(f.monthlyFee)}
                  />
                  <InfoRow
                    label="Quarterly Fee"
                    value={formatRupee(f.quarterlyFee)}
                  />
                  <InfoRow
                    label="Half-Yearly Fee"
                    value={formatRupee(f.halfYearlyFee)}
                  />
                  <InfoRow
                    label="Annual Fee"
                    value={formatRupee(f.annualFee)}
                  />
                  <InfoRow
                    label="Admission Fee"
                    value={formatRupee(f.admissionFee)}
                  />
                  <InfoRow
                    label="Registration Fee"
                    value={formatRupee(f.registrationFee)}
                  />
                </>
              ) : (
                <Text style={styles.mutedText}>
                  Contact academy directly for detailed batch fees.
                </Text>
              )}

              {f?.trialClassAvailable ? (
                <View style={styles.infoNoteBox}>
                  <Text style={styles.infoNoteText}>
                    Trial Class:{" "}
                    {f.freeTrialAvailable
                      ? "Free Trial Available"
                      : f.trialFee != null
                      ? formatRupee(f.trialFee)
                      : "Available (confirm fee)"}
                  </Text>
                </View>
              ) : null}
              {f?.scholarshipInfo ? (
                <Text style={styles.bodyText}>
                  Scholarship: {f.scholarshipInfo}
                </Text>
              ) : null}
              {f?.notes ? (
                <Text style={styles.mutedSmall}>{f.notes}</Text>
              ) : null}

              <Pressable
                onPress={() =>
                  void openEnquiryModal(
                    undefined,
                    `Hi ${academy.name}, please share the detailed fee structure and admission schedule.`,
                  )
                }
                style={styles.secondaryBtn}
              >
                <MessageCircle size={14} color={COLORS.textPrimary} />
                <Text style={styles.secondaryBtnText}>Request Fee Details</Text>
              </Pressable>
            </View>

            {gameWiseSports.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Sport-Specific Fees</Text>
                {gameWiseSports.map((sp, i) => (
                  <View key={`${sp.sportName}-${i}`} style={styles.listRow}>
                    <Text style={[styles.rowTitle, { flex: 1 }]}>
                      {sp.sportName}
                    </Text>
                    <Text style={styles.feeHighlight}>
                      {sp.feeMode === "contact"
                        ? "Contact"
                        : sp.monthlyFee != null
                        ? `${
                            sp.feeMode === "starting" ? "From " : ""
                          }${formatRupee(sp.monthlyFee)}/mo`
                        : sp.annualFee != null
                        ? `${formatRupee(sp.annualFee)}/yr`
                        : "Contact"}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* TAB: FACILITIES */}
        {activeTab === "facilities" ? (
          <View style={{ gap: 12 }}>
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Building2 size={16} color={COLORS.brand} />
                <Text style={styles.cardTitle}>
                  Facilities ({activeFacilities.length})
                </Text>
              </View>
              {activeFacilities.length === 0 ? (
                <Text style={styles.mutedText}>
                  Standard training ground facilities.
                </Text>
              ) : (
                <View style={styles.facilitiesGrid}>
                  {activeFacilities.map((fac) => (
                    <View key={fac.key} style={styles.facilityChip}>
                      {renderFacilityIcon(fac.key, COLORS.emerald, 14)}
                      <Text style={styles.facilityChipText}>{fac.label}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {academy.facilities?.hostelAvailable ? (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <BedDouble size={16} color={COLORS.brand} />
                  <Text style={styles.cardTitle}>Hostel & Accommodation</Text>
                </View>
                <InfoRow
                  label="Hostel Fee"
                  value={formatRupee(academy.hostelDetails?.hostelFee)}
                />
                <InfoRow
                  label="Food Charges"
                  value={formatRupee(academy.hostelDetails?.foodCharges)}
                />
                <InfoRow
                  label="Separate Boys/Girls"
                  value={
                    academy.hostelDetails?.separateBoysGirls ||
                    academy.facilities?.separateBoysGirlsHostel
                      ? "Yes"
                      : "No"
                  }
                />
                {academy.hostelDetails?.roomSharingInfo ? (
                  <Text style={styles.bodyText}>
                    Rooms: {academy.hostelDetails.roomSharingInfo}
                  </Text>
                ) : null}
                {academy.hostelDetails?.detailsText ? (
                  <Text style={styles.mutedSmall}>
                    {academy.hostelDetails.detailsText}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* TAB: ABOUT */}
        {activeTab === "about" ? (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Info size={16} color={COLORS.brand} />
              <Text style={styles.cardTitle}>About {academy.name}</Text>
            </View>
            <Text style={styles.bodyText}>
              {academy.description ||
                `${academy.name} is a registered sports training center offering structured coaching and athlete development.`}
            </Text>
            {academy.establishmentYear ? (
              <InfoRow
                label="Established"
                value={String(academy.establishmentYear)}
              />
            ) : null}
            {academy.ownerManagerName ? (
              <InfoRow
                label="Director / Manager"
                value={academy.ownerManagerName}
              />
            ) : null}
            {socialEntries.length > 0 ? (
              <View style={{ gap: 8, paddingTop: 4 }}>
                <Text style={styles.progLabel}>Social Links</Text>
                <View style={styles.tagRow}>
                  {socialEntries.map((s) => (
                    <Pressable
                      key={s.label}
                      onPress={() => void openExternalUrl(s.url!)}
                      style={styles.socialChip}
                    >
                      <Globe size={12} color={COLORS.brand} />
                      <Text style={styles.socialChipText}>{s.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
        <AcademyGrowthSection academyId={academy.id} />
      </ScrollView>

      {/* Lightbox Modal */}
      <Modal
        visible={lightboxIdx !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setLightboxIdx(null)}
      >
        <View style={styles.lightboxBackdrop}>
          <Pressable
            onPress={() => setLightboxIdx(null)}
            style={styles.lightboxClose}
            hitSlop={10}
          >
            <X size={22} color={COLORS.white} />
          </Pressable>
          {lightboxIdx !== null && gallery[lightboxIdx] ? (
            <Image
              source={{ uri: gallery[lightboxIdx].resolved }}
              style={styles.lightboxImg}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>

      {/* Join Academy Modal */}
      <Modal
        visible={joinOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setJoinOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setJoinOpen(false)}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Join {academy.name}</Text>
              <Pressable
                onPress={() => setJoinOpen(false)}
                style={styles.closeBtn}
              >
                <X size={18} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.mutedText}>
                Send an affiliation request using your Verified Player ID.
              </Text>
              <TextInput
                value={joinMessage}
                onChangeText={setJoinMessage}
                placeholder="Share your sport, age category, or preferred batch (optional)..."
                placeholderTextColor={COLORS.textMuted}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                maxLength={500}
                style={[styles.input, { minHeight: 84 }]}
              />
              <Pressable
                onPress={() => void handleJoinSubmit()}
                disabled={joinBusy}
                style={[styles.primaryBtn, joinBusy && { opacity: 0.65 }]}
              >
                {joinBusy ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>Request to Join</Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Report Modal */}
      <Modal
        visible={reportOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setReportOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setReportOpen(false)}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Report Listing</Text>
              <Pressable
                onPress={() => setReportOpen(false)}
                style={styles.closeBtn}
              >
                <X size={18} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            <View style={styles.modalBody}>
              <View style={styles.tagRow}>
                {REPORT_REASONS.map((r) => {
                  const active = reportReason === r;
                  return (
                    <Pressable
                      key={r}
                      onPress={() => setReportReason(r)}
                      style={[styles.tabPill, active && styles.tabPillActive]}
                    >
                      <Text
                        style={[styles.tabText, active && styles.tabTextActive]}
                      >
                        {r}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                value={reportDetails}
                onChangeText={setReportDetails}
                placeholder="Additional details (optional)..."
                placeholderTextColor={COLORS.textMuted}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                style={[styles.input, { minHeight: 80 }]}
              />
              <Pressable
                onPress={() => void handleReportSubmit()}
                disabled={reporting}
                style={[styles.primaryBtn, reporting && { opacity: 0.65 }]}
              >
                {reporting ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>Submit Report</Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Enquiry Chat Modal */}
      <Modal
        visible={chatOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setChatOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setChatOpen(false)}
          />
          <View style={[styles.modalSheet, { maxHeight: "85%" }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  Enquiry · {academy.name}
                </Text>
                <Text style={styles.mutedSmall}>Direct real-time chat</Text>
              </View>
              <Pressable
                onPress={() => setChatOpen(false)}
                style={styles.closeBtn}
              >
                <X size={18} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            {!user ? (
              <View style={styles.modalBody}>
                <Text style={styles.mutedText}>
                  Sign in to send an admission enquiry and receive live replies.
                </Text>
                <Pressable
                  onPress={() => {
                    setChatOpen(false);
                    router.push("/login");
                  }}
                  style={styles.primaryBtn}
                >
                  <LogIn size={15} color={COLORS.white} />
                  <Text style={styles.primaryBtnText}>Sign In to Enquire</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <ScrollView
                  ref={chatScrollRef}
                  contentContainerStyle={styles.chatList}
                  keyboardShouldPersistTaps="handled"
                >
                  {chatLoading ? (
                    <ActivityIndicator size="small" color={COLORS.brand} />
                  ) : chatMessages.length === 0 ? (
                    <Text style={[styles.mutedText, { textAlign: "center" }]}>
                      Ask about batch timings, admission fees, hostel, or
                      trials.
                    </Text>
                  ) : (
                    chatMessages.map((msg) => {
                      const isMine = msg.senderUserId === user.id;
                      return (
                        <View
                          key={msg.id}
                          style={[
                            styles.msgBubble,
                            isMine ? styles.msgMine : styles.msgTheirs,
                          ]}
                        >
                          <Text style={styles.msgSender}>
                            {isMine ? "You" : msg.senderName}
                          </Text>
                          <Text style={styles.msgBody}>{msg.message}</Text>
                        </View>
                      );
                    })
                  )}
                </ScrollView>

                <View style={styles.chatInputBar}>
                  <TextInput
                    value={messageInput}
                    onChangeText={setMessageInput}
                    placeholder="Write your enquiry..."
                    placeholderTextColor={COLORS.textMuted}
                    style={[
                      styles.input,
                      { flex: 1, minHeight: 40, maxHeight: 96 },
                    ]}
                    multiline
                  />
                  <Pressable
                    onPress={() => void handleSendChat()}
                    disabled={sendingMsg || !messageInput.trim()}
                    style={[
                      styles.sendBtn,
                      (sendingMsg || !messageInput.trim()) && { opacity: 0.5 },
                    ]}
                  >
                    {sendingMsg ? (
                      <ActivityIndicator size="small" color={COLORS.white} />
                    ) : (
                      <Send size={16} color={COLORS.white} />
                    )}
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Book Trial Modal */}
      <BookTrialModal
        visible={trialOpen}
        academy={academy}
        defaultSport={trialDefaultSport}
        onClose={() => setTrialOpen(false)}
        onBooked={(thread) => {
          setChatThread(thread);
          setBanner({
            type: "ok",
            text: `Trial request sent to ${thread.academyName}. Tap Enquiry anytime to track replies.`,
          });
        }}
      />
    </View>
  );
}

function ActionTile({
  label,
  icon,
  onPress,
  active = false,
  highlight = false,
  disabled = false,
}: {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  active?: boolean;
  highlight?: boolean;
  disabled?: boolean;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.actionTile,
        active && styles.actionTileActive,
        highlight && styles.actionTileHighlight,
        disabled && { opacity: 0.6 },
      ]}
    >
      {icon}
      <Text
        style={[
          styles.actionTileLabel,
          (active || highlight) && { color: COLORS.brand },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const styles = useScreenStyles();
  return (
    <View style={styles.infoRow}>
      <Text style={styles.mutedText}>{label}</Text>
      <Text style={styles.infoRowVal}>{value}</Text>
    </View>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.bg },
    center: {
      flex: 1,
      backgroundColor: COLORS.bg,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
      gap: 10,
    },
    scrollContent: {
      padding: 16,
      paddingBottom: 32,
      gap: 12,
    },
    banner: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
    },
    bannerOk: {
      backgroundColor: COLORS.emeraldSoft,
      borderColor: "rgba(16,185,129,0.4)",
    },
    bannerErr: {
      backgroundColor: COLORS.liveSoft,
      borderColor: "rgba(239,68,68,0.4)",
    },
    bannerText: {
      color: COLORS.textPrimary,
      fontSize: 12.5,
      fontWeight: "600",
      flex: 1,
    },
    heroCard: {
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
      borderRadius: 20,
      overflow: "hidden",
    },
    galleryBox: {
      height: 196,
      backgroundColor: COLORS.surfaceMuted,
      position: "relative",
    },
    galleryFallback: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    imgCounter: {
      position: "absolute",
      top: 10,
      left: 10,
      backgroundColor: "rgba(11,17,32,0.78)",
      borderRadius: 999,
      paddingHorizontal: 9,
      paddingVertical: 4,
    },
    imgCounterText: { color: COLORS.white, fontSize: 11, fontWeight: "800" },
    expandBtn: {
      position: "absolute",
      top: 10,
      right: 10,
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: "rgba(11,17,32,0.75)",
      alignItems: "center",
      justifyContent: "center",
    },
    identityBody: {
      padding: 14,
      gap: 11,
    },
    identityTop: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
    },
    logoFrame: {
      marginTop: -38,
      width: 72,
      height: 72,
      borderRadius: 16,
      borderWidth: 3,
      borderColor: COLORS.surface,
      backgroundColor: COLORS.surfaceElevated,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    nameLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      flexWrap: "wrap",
    },
    academyTitle: {
      color: COLORS.textPrimary,
      fontSize: 19,
      fontWeight: "800",
      flexShrink: 1,
    },
    inlineMeta: { flexDirection: "row", alignItems: "center", gap: 5 },
    mutedSmall: { color: COLORS.textMuted, fontSize: 11.5 },
    mutedText: { color: COLORS.textSecondary, fontSize: 13 },
    bodyText: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19 },
    errorTitle: { color: COLORS.textPrimary, fontSize: 17, fontWeight: "800" },
    tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
    statusChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      borderWidth: 1,
    },
    chipEmerald: {
      backgroundColor: COLORS.emeraldSoft,
      borderColor: "rgba(16,185,129,0.4)",
    },
    chipAmber: {
      backgroundColor: "rgba(245,158,11,0.16)",
      borderColor: "rgba(245,158,11,0.4)",
    },
    chipNeutral: {
      backgroundColor: COLORS.surfaceElevated,
      borderColor: COLORS.borderStrong,
    },
    statusChipText: { fontSize: 11.5, fontWeight: "800" },
    tagline: { color: COLORS.textSecondary, fontSize: 12.5, lineHeight: 18 },
    contactStack: { gap: 6 },
    contactRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
    contactText: {
      color: COLORS.textSecondary,
      fontSize: 12.5,
      flex: 1,
      lineHeight: 18,
    },
    actionTilesRow: { flexDirection: "row", gap: 7 },
    actionTile: {
      flex: 1,
      minHeight: 54,
      borderRadius: 12,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      paddingHorizontal: 4,
    },
    actionTileActive: {
      backgroundColor: COLORS.brandSoft,
      borderColor: "rgba(255,107,0,0.45)",
    },
    actionTileHighlight: {
      backgroundColor: COLORS.brandSoft,
      borderColor: COLORS.brand,
    },
    actionTileLabel: {
      color: COLORS.textPrimary,
      fontSize: 10.5,
      fontWeight: "700",
    },
    bookTrialCta: {
      height: 46,
      borderRadius: 12,
      backgroundColor: COLORS.emerald,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    bookTrialCtaText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
    joinBtn: {
      height: 42,
      borderRadius: 12,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
    },
    joinBtnText: { color: COLORS.textPrimary, fontSize: 13, fontWeight: "800" },
    connStatusPill: {
      height: 38,
      borderRadius: 999,
      backgroundColor: COLORS.emeraldSoft,
      borderWidth: 1,
      borderColor: "rgba(16,185,129,0.4)",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    connStatusPending: {
      backgroundColor: "rgba(245,158,11,0.16)",
      borderColor: "rgba(245,158,11,0.4)",
    },
    connStatusText: { fontSize: 12.5, fontWeight: "800" },
    tabsRow: { gap: 7, paddingVertical: 2 },
    tabPill: {
      paddingHorizontal: 13,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    tabPillActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
    tabText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "700" },
    tabTextActive: { color: COLORS.white },
    card: {
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 16,
      padding: 14,
      gap: 10,
    },
    cardHeader: { flexDirection: "row", alignItems: "center", gap: 7 },
    cardTopRow: { flexDirection: "row", alignItems: "center", gap: 9 },
    programIconBox: {
      width: 32,
      height: 32,
      borderRadius: 9,
      backgroundColor: COLORS.brandSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    cardTitle: {
      color: COLORS.textPrimary,
      fontSize: 15.5,
      fontWeight: "800",
      flex: 1,
    },
    feeTag: {
      backgroundColor: COLORS.emeraldSoft,
      borderWidth: 1,
      borderColor: "rgba(16,185,129,0.35)",
      borderRadius: 999,
      paddingHorizontal: 9,
      paddingVertical: 4,
    },
    feeTagText: { color: COLORS.emerald, fontSize: 11, fontWeight: "800" },
    programGrid: {
      flexDirection: "row",
      backgroundColor: COLORS.surfaceElevated,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: COLORS.border,
      padding: 10,
    },
    programCol: { flex: 1, gap: 3, paddingRight: 6 },
    programColBorder: {
      borderLeftWidth: StyleSheet.hairlineWidth,
      borderLeftColor: COLORS.borderStrong,
      paddingLeft: 8,
    },
    progLabel: {
      color: COLORS.textMuted,
      fontSize: 10.5,
      fontWeight: "800",
      textTransform: "uppercase",
    },
    progVal: { color: COLORS.textPrimary, fontSize: 12, fontWeight: "600" },
    listRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 9,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: COLORS.border,
    },
    rowTitle: { color: COLORS.textPrimary, fontSize: 13.5, fontWeight: "700" },
    coachCard: {
      backgroundColor: COLORS.surfaceElevated,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: COLORS.border,
      padding: 11,
      gap: 7,
    },
    infoRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 6,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: COLORS.border,
    },
    infoRowVal: {
      color: COLORS.textPrimary,
      fontSize: 13,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    infoNoteBox: {
      backgroundColor: COLORS.emeraldSoft,
      borderWidth: 1,
      borderColor: "rgba(16,185,129,0.35)",
      borderRadius: 10,
      padding: 10,
    },
    infoNoteText: { color: COLORS.emerald, fontSize: 12.5, fontWeight: "700" },
    feeHighlight: {
      color: COLORS.emerald,
      fontSize: 13,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    facilitiesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    facilityChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 10,
      paddingHorizontal: 11,
      paddingVertical: 8,
    },
    facilityChipText: {
      color: COLORS.textPrimary,
      fontSize: 12.5,
      fontWeight: "600",
    },
    socialChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: COLORS.brandSoft,
      borderWidth: 1,
      borderColor: "rgba(255,107,0,0.35)",
    },
    socialChipText: { color: COLORS.brand, fontSize: 12, fontWeight: "700" },
    primaryBtn: {
      height: 44,
      paddingHorizontal: 18,
      borderRadius: 12,
      backgroundColor: COLORS.brand,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
    },
    primaryBtnText: { color: COLORS.white, fontSize: 13.5, fontWeight: "800" },
    secondaryBtn: {
      height: 42,
      paddingHorizontal: 14,
      borderRadius: 11,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    secondaryBtnText: {
      color: COLORS.textPrimary,
      fontSize: 12.5,
      fontWeight: "700",
    },
    outlineBrandBtn: {
      height: 42,
      paddingHorizontal: 14,
      borderRadius: 11,
      backgroundColor: COLORS.brandSoft,
      borderWidth: 1,
      borderColor: COLORS.brand,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    outlineBrandText: {
      color: COLORS.brand,
      fontSize: 12.5,
      fontWeight: "800",
    },
    lightboxBackdrop: {
      flex: 1,
      backgroundColor: "rgba(2,6,23,0.96)",
      alignItems: "center",
      justifyContent: "center",
    },
    lightboxClose: {
      position: "absolute",
      top: 48,
      right: 20,
      zIndex: 10,
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: "rgba(255,255,255,0.14)",
      alignItems: "center",
      justifyContent: "center",
    },
    lightboxImg: { width: "100%", height: "80%" },
    modalBackdrop: {
      flex: 1,
      backgroundColor: "rgba(2,6,23,0.78)",
      justifyContent: "flex-end",
    },
    modalSheet: {
      backgroundColor: COLORS.surface,
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      borderTopWidth: 1,
      borderColor: COLORS.borderStrong,
      overflow: "hidden",
    },
    modalHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      paddingHorizontal: 18,
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: COLORS.border,
    },
    modalTitle: {
      color: COLORS.textPrimary,
      fontSize: 16.5,
      fontWeight: "800",
    },
    closeBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: "center",
      justifyContent: "center",
    },
    modalBody: { padding: 18, paddingBottom: 28, gap: 12 },
    input: {
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 11,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: COLORS.textPrimary,
      fontSize: 13,
    },
    chatList: { padding: 16, gap: 10 },
    msgBubble: {
      maxWidth: "82%",
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 9,
      gap: 2,
    },
    msgMine: {
      alignSelf: "flex-end",
      backgroundColor: COLORS.brand,
    },
    msgTheirs: {
      alignSelf: "flex-start",
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    msgSender: {
      color: "rgba(255,255,255,0.75)",
      fontSize: 10,
      fontWeight: "700",
    },
    msgBody: { color: COLORS.white, fontSize: 13, lineHeight: 18 },
    chatInputBar: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 8,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.border,
      backgroundColor: COLORS.surface,
    },
    sendBtn: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: COLORS.brand,
      alignItems: "center",
      justifyContent: "center",
    },
  });

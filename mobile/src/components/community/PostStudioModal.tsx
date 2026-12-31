import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSingleActiveForm } from "../../utils/formManager";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  AtSign,
  BadgeCheck,
  Camera,
  Check,
  ChevronRight,
  ImagePlus,
  MapPin,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Trash2,
  Type,
  Users,
  Video,
  X,
} from "lucide-react-native";
import { TeamAvatar } from "../home/TeamAvatar";
import { useTheme } from "../../context/ThemeContext";
import {
  MAX_SHORT_VIDEO_SECONDS,
  captureMediaWithCamera,
  pickMediaFromLibrary,
  trimVideoViaServer,
} from "../../utils/mediaPicker";
import {
  COMMUNITY_SPORT_OPTIONS,
  POST_CATEGORY_OPTIONS,
  communityApi,
  type SocialMediaItem,
  type SocialPostCategory,
  type SocialPostData,
} from "../../services/communityApi";
import { extractApiError, resolveApiMediaUrl } from "../../api/client";
import { triggerLightHaptic } from "../../utils/haptics";

type StudioStep = "select" | "edit" | "publish";
type AspectKey = "original" | "1:1" | "4:5" | "16:9";
type PostAdjustKey = "brightness" | "contrast" | "saturation" | "warmth";

interface PendingMediaDraft {
  id: string;
  uri: string;
  name?: string;
  mimeType?: string;
  type: "image" | "video";
  durationSeconds?: number | null;
  trimStartSec?: number;
  trimEndSec?: number;
  filterKey: string;
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  rotation: number;
  existing?: SocialMediaItem;
}

const POST_ADJUST_TABS: Array<{
  key: PostAdjustKey;
  label: string;
  min: number;
  max: number;
}> = [
  { key: "brightness", label: "Brightness", min: -50, max: 50 },
  { key: "contrast", label: "Contrast", min: -50, max: 50 },
  { key: "saturation", label: "Saturation", min: -100, max: 100 },
  { key: "warmth", label: "Warmth", min: -50, max: 50 },
];

const POST_RULER_TICKS = Array.from({ length: 33 }, (_, i) => i);

const POST_FILTERS: Array<{ key: string; label: string; tint: string }> = [
  { key: "normal", label: "Original", tint: "transparent" },
  { key: "vibrant", label: "Vibrant", tint: "rgba(255,107,0,0.08)" },
  { key: "warm", label: "Warm", tint: "rgba(245,158,11,0.18)" },
  { key: "cool", label: "Cool", tint: "rgba(56,189,248,0.16)" },
  { key: "cinema", label: "Cinema", tint: "rgba(15,23,42,0.22)" },
  { key: "golden", label: "Golden", tint: "rgba(251,191,36,0.20)" },
  { key: "fade", label: "Soft Fade", tint: "rgba(226,232,240,0.22)" },
  { key: "bw", label: "B&W", tint: "rgba(15,23,42,0.45)" },
];

const ASPECT_OPTIONS: Array<{ key: AspectKey; label: string; ratio?: number }> =
  [
    { key: "original", label: "Full" },
    { key: "1:1", label: "1:1", ratio: 1 },
    { key: "4:5", label: "4:5", ratio: 0.8 },
    { key: "16:9", label: "16:9", ratio: 16 / 9 },
  ];

const QUICK_HASHTAGS = [
  "#MaidanLive",
  "#Cricket",
  "#Kabaddi",
  "#Football",
  "#Tournament",
  "#Training",
];

function clampVal(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

/* ═══════════════════════════════════════════════════════════════
 * RULER SLIDER
 * ═══════════════════════════════════════════════════════════════ */
function PostAdjustRulerSlider({
  min,
  max,
  value,
  accentColor,
  onChange,
}: {
  min: number;
  max: number;
  value: number;
  accentColor: string;
  onChange: (next: number) => void;
}) {
  const trackWidthRef = useRef(240);
  const startValRef = useRef(value);
  const minRef = useRef(min);
  const maxRef = useRef(max);
  const onChangeRef = useRef(onChange);

  minRef.current = min;
  maxRef.current = max;
  onChangeRef.current = onChange;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        triggerLightHaptic();
        const w = Math.max(80, trackWidthRef.current);
        const relX = clampVal(evt.nativeEvent.locationX / w, 0, 1);
        const mapped = Math.round(
          minRef.current + relX * (maxRef.current - minRef.current),
        );
        startValRef.current = mapped;
        onChangeRef.current(mapped);
      },
      onPanResponderMove: (_, gs) => {
        const w = Math.max(80, trackWidthRef.current);
        const span = maxRef.current - minRef.current;
        const next = Math.round(
          clampVal(
            startValRef.current + (gs.dx / w) * span,
            minRef.current,
            maxRef.current,
          ),
        );
        onChangeRef.current(next);
      },
    }),
  ).current;

  const span = Math.max(1, max - min);
  const valPct = ((value - min) / span) * 100;
  const zeroPct = min < 0 ? ((0 - min) / span) * 100 : 0;
  const fillLeft = Math.min(valPct, zeroPct);
  const fillWidth = Math.abs(valPct - zeroPct);
  const centerIdx = min < 0 ? 16 : 0;

  return (
    <View
      onLayout={(e) => {
        trackWidthRef.current = Math.max(80, e.nativeEvent.layout.width);
      }}
      {...panResponder.panHandlers}
      style={styles.sliderTrack}
    >
      <View pointerEvents="none" style={styles.sliderTicksRow}>
        {POST_RULER_TICKS.map((t) => (
          <View
            key={t}
            style={[
              styles.sliderTick,
              t === centerIdx
                ? styles.sliderTickCenter
                : t % 4 === 0
                ? styles.sliderTickMajor
                : styles.sliderTickMinor,
            ]}
          />
        ))}
      </View>
      <View
        pointerEvents="none"
        style={[
          styles.sliderFill,
          {
            left: `${fillLeft}%`,
            width: `${fillWidth}%`,
            backgroundColor: accentColor,
          },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.sliderThumb,
          { left: `${valPct}%`, borderColor: accentColor },
        ]}
      />
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * MAIN COMPONENT
 * ═══════════════════════════════════════════════════════════════ */
export function PostStudioModal({
  open,
  editingPost,
  initialMode = "default",
  onClose,
  onSaved,
}: {
  open: boolean;
  editingPost?: SocialPostData | null;
  initialMode?: "default" | "photo" | "text";
  onClose: () => void;
  onSaved: (post: SocialPostData, mode: "create" | "edit") => void;
}) {
  const { colors, isDark } = useTheme();
  useSingleActiveForm("post-studio", open, onClose);

  const [step, setStep] = useState<StudioStep>("select");
  const [drafts, setDrafts] = useState<PendingMediaDraft[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [aspectKey, setAspectKey] = useState<AspectKey>("original");
  const [activeAdjustKey, setActiveAdjustKey] =
    useState<PostAdjustKey>("brightness");

  const [category, setCategory] = useState<SocialPostCategory>("SPORTS_POST");
  const [sport, setSport] = useState("Cricket");
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [taggedUsers, setTaggedUsers] = useState<
    Array<{
      id: string;
      name: string;
      username: string;
      avatarUrl?: string;
      isVerified?: boolean;
    }>
  >([]);
  const [tagPickerOpen, setTagPickerOpen] = useState(false);
  const [tagQuery, setTagQuery] = useState("");
  const [tagResults, setTagResults] = useState<
    Array<{
      id: string;
      name: string;
      username: string;
      subtitle: string;
      avatarUrl?: string;
      isVerified?: boolean;
    }>
  >([]);
  const [tagSearching, setTagSearching] = useState(false);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionResults, setMentionResults] = useState<
    Array<{
      id: string;
      name: string;
      username: string;
      subtitle: string;
      avatarUrl?: string;
      isVerified?: boolean;
    }>
  >([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Semantic colors
  const danger = (colors as any).danger || (isDark ? "#FCA5A5" : "#DC2626");
  const dangerSoft =
    (colors as any).dangerSoft || (isDark ? "rgba(220,38,38,0.14)" : "#FEF2F2");
  const dangerBorder = (colors as any).dangerBorder || "rgba(220,38,38,0.4)";
  const dangerText = (colors as any).dangerText || danger;

  useEffect(() => {
    if (!open) return;
    setError(null);
    setAspectKey("original");
    setActiveAdjustKey("brightness");
    setActiveIdx(0);
    setTagPickerOpen(false);
    setTagQuery("");
    setMentionQuery(null);
    setMentionResults([]);
    if (editingPost) {
      setCategory(editingPost.category || "SPORTS_POST");
      setSport(editingPost.sportType || "Cricket");
      setCaption(editingPost.caption || "");
      setLocation(editingPost.location || "");
      setTaggedUsers(editingPost.taggedUsers || []);
      const existingDrafts: PendingMediaDraft[] = (editingPost.mediaItems || [])
        .filter((m) => m.type === "image" || m.type === "video")
        .map((m, idx) => ({
          id: `existing-${idx}-${m.url}`,
          uri: resolveApiMediaUrl(m.url) || m.url,
          type: m.type === "video" ? "video" : "image",
          filterKey: "normal",
          brightness: 0,
          contrast: 0,
          saturation: 0,
          warmth: 0,
          rotation: 0,
          existing: m,
        }));
      setDrafts(existingDrafts);
      setStep("publish");
    } else {
      setCategory("SPORTS_POST");
      setSport("Cricket");
      setCaption("");
      setLocation("");
      setTaggedUsers([]);
      setDrafts([]);
      setStep(initialMode === "text" ? "publish" : "select");
    }
  }, [open, editingPost, initialMode]);

  useEffect(() => {
    if (!open || !tagPickerOpen) return;
    const timer = setTimeout(() => {
      setTagSearching(true);
      communityApi
        .searchHuddleMentions(tagQuery.trim(), "users")
        .then((rows) => {
          const seen = new Set<string>();
          const mapped: Array<{
            id: string;
            name: string;
            username: string;
            subtitle: string;
            avatarUrl?: string;
            isVerified?: boolean;
          }> = [];
          for (const r of rows || []) {
            if (!r.entityId || seen.has(r.entityId)) continue;
            seen.add(r.entityId);
            mapped.push({
              id: r.entityId,
              name: r.name,
              username: r.username || "",
              subtitle: r.subtitle || "",
              avatarUrl: r.avatarUrl || "",
              isVerified: Boolean(r.isVerified),
            });
          }
          setTagResults(mapped);
        })
        .catch(() => setTagResults([]))
        .finally(() => setTagSearching(false));
    }, 200);
    return () => clearTimeout(timer);
  }, [open, tagPickerOpen, tagQuery]);

  useEffect(() => {
    if (!open || mentionQuery === null) {
      setMentionResults([]);
      return;
    }
    const timer = setTimeout(() => {
      communityApi
        .searchHuddleMentions(mentionQuery, "users")
        .then((rows) => {
          const seen = new Set<string>();
          const mapped: Array<{
            id: string;
            name: string;
            username: string;
            subtitle: string;
            avatarUrl?: string;
            isVerified?: boolean;
          }> = [];
          for (const r of rows || []) {
            if (!r.entityId || seen.has(r.entityId)) continue;
            seen.add(r.entityId);
            mapped.push({
              id: r.entityId,
              name: r.name,
              username: r.username || "",
              subtitle: r.subtitle || "",
              avatarUrl: r.avatarUrl || "",
              isVerified: Boolean(r.isVerified),
            });
          }
          setMentionResults(mapped.slice(0, 6));
        })
        .catch(() => setMentionResults([]));
    }, 180);
    return () => clearTimeout(timer);
  }, [open, mentionQuery]);

  const handleCaptionChange = (next: string) => {
    setCaption(next);
    const match = next.match(/(?:^|\s)@([a-zA-Z0-9._]*)$/);
    if (match) {
      setMentionQuery(match[1] || "");
    } else {
      setMentionQuery(null);
    }
  };

  const toggleTagUser = (u: {
    id: string;
    name: string;
    username: string;
    avatarUrl?: string;
    isVerified?: boolean;
  }) => {
    triggerLightHaptic();
    setTaggedUsers((prev) =>
      prev.some((item) => item.id === u.id)
        ? prev.filter((item) => item.id !== u.id)
        : prev.length >= 20
        ? prev
        : [...prev, u],
    );
  };

  const handleInsertCaptionMention = (u: {
    id: string;
    name: string;
    username: string;
    avatarUrl?: string;
    isVerified?: boolean;
  }) => {
    triggerLightHaptic();
    const handle = u.username || u.name.replace(/\s+/g, "");
    setCaption((prev) =>
      prev.replace(/(^|\s)@([a-zA-Z0-9._]*)$/, `$1@${handle} `),
    );
    setTaggedUsers((prev) =>
      prev.some((item) => item.id === u.id) || prev.length >= 20
        ? prev
        : [...prev, u],
    );
    setMentionQuery(null);
    setMentionResults([]);
  };

  const activeDraft = drafts[activeIdx] || null;
  const [zoomScale, setZoomScale] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const zoomScaleRef = useRef(1);
  const panOffsetRef = useRef({ x: 0, y: 0 });
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef(1);
  const panStartRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    zoomScaleRef.current = zoomScale;
  }, [zoomScale]);

  useEffect(() => {
    panOffsetRef.current = panOffset;
  }, [panOffset]);

  useEffect(() => {
    setZoomScale(1);
    setPanOffset({ x: 0, y: 0 });
  }, [activeIdx]);

  const cropPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > 2 ||
        Math.abs(gs.dy) > 2 ||
        gs.numberActiveTouches >= 2,
      onPanResponderGrant: (evt) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length >= 2) {
          pinchStartDistRef.current = Math.hypot(
            touches[0].pageX - touches[1].pageX,
            touches[0].pageY - touches[1].pageY,
          );
          pinchStartScaleRef.current = zoomScaleRef.current;
        } else {
          pinchStartDistRef.current = null;
          panStartRef.current = { ...panOffsetRef.current };
        }
      },
      onPanResponderMove: (evt, gs) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length >= 2) {
          const dist = Math.hypot(
            touches[0].pageX - touches[1].pageX,
            touches[0].pageY - touches[1].pageY,
          );
          if (pinchStartDistRef.current === null) {
            pinchStartDistRef.current = dist;
            pinchStartScaleRef.current = zoomScaleRef.current;
            return;
          }
          const next = Math.min(
            4,
            Math.max(
              1,
              pinchStartScaleRef.current *
                (dist / Math.max(10, pinchStartDistRef.current)),
            ),
          );
          setZoomScale(next);
          if (next <= 1.02) setPanOffset({ x: 0, y: 0 });
        } else if (zoomScaleRef.current > 1.02) {
          const maxPan = (zoomScaleRef.current - 1) * 160;
          setPanOffset({
            x: Math.max(
              -maxPan,
              Math.min(maxPan, panStartRef.current.x + gs.dx),
            ),
            y: Math.max(
              -maxPan,
              Math.min(maxPan, panStartRef.current.y + gs.dy),
            ),
          });
        }
      },
      onPanResponderRelease: () => {
        pinchStartDistRef.current = null;
      },
    }),
  ).current;

  const updateActiveDraft = (patch: Partial<PendingMediaDraft>) => {
    setDrafts((prev) =>
      prev.map((d, i) => (i === activeIdx ? { ...d, ...patch } : d)),
    );
  };

  const handlePickGallery = async () => {
    triggerLightHaptic();
    setError(null);
    const res = await pickMediaFromLibrary({
      allowsMultiple: true,
      allowVideos: true,
    });
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.cancelled || res.assets.length === 0) return;
    const added: PendingMediaDraft[] = res.assets
      .slice(0, 10)
      .map((a, idx) => ({
        id: `local-${Date.now()}-${idx}`,
        uri: a.uri,
        name: a.name,
        mimeType: a.mimeType,
        type: a.type === "video" ? "video" : "image",
        durationSeconds: a.durationSeconds,
        trimStartSec: 0,
        trimEndSec:
          a.type === "video" && a.durationSeconds
            ? Math.min(MAX_SHORT_VIDEO_SECONDS, a.durationSeconds)
            : undefined,
        filterKey: "normal",
        brightness: 0,
        contrast: 0,
        saturation: 0,
        warmth: 0,
        rotation: 0,
      }));
    setDrafts((prev) => [...prev, ...added].slice(0, 10));
    setActiveIdx(0);
    setStep("edit");
  };

  const handleCaptureCamera = async () => {
    triggerLightHaptic();
    setError(null);
    const res = await captureMediaWithCamera({ allowVideos: true });
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.cancelled || !res.asset) return;
    const a = res.asset;
    const item: PendingMediaDraft = {
      id: `cam-${Date.now()}`,
      uri: a.uri,
      name: a.name,
      mimeType: a.mimeType,
      type: a.type === "video" ? "video" : "image",
      durationSeconds: a.durationSeconds,
      trimStartSec: 0,
      trimEndSec:
        a.type === "video" && a.durationSeconds
          ? Math.min(MAX_SHORT_VIDEO_SECONDS, a.durationSeconds)
          : undefined,
      filterKey: "normal",
      brightness: 0,
      contrast: 0,
      saturation: 0,
      warmth: 0,
      rotation: 0,
    };
    setDrafts((prev) => [...prev, item].slice(0, 10));
    setActiveIdx(drafts.length);
    setStep("edit");
  };

  const removeDraft = (index: number) => {
    triggerLightHaptic();
    setDrafts((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length === 0) setStep("select");
      setActiveIdx((curr) => Math.max(0, Math.min(curr, next.length - 1)));
      return next;
    });
  };

  const handlePublish = async () => {
    setError(null);
    if (!caption.trim() && drafts.length === 0) {
      setError("Add a photo/video or write a caption before publishing.");
      return;
    }
    triggerLightHaptic();
    setSubmitting(true);
    try {
      const finalMedia: SocialMediaItem[] = [];
      for (const d of drafts) {
        if (d.existing) {
          finalMedia.push(d.existing);
        } else {
          let uploadSource = {
            uri: d.uri,
            name: d.name,
            mimeType: d.mimeType,
            durationSeconds: d.durationSeconds,
          };
          let cleanupTrim: (() => void) | undefined;

          if (d.type === "video") {
            const rawDur =
              typeof d.durationSeconds === "number" ? d.durationSeconds : null;
            const startSec = Math.max(0, Number(d.trimStartSec ?? 0) || 0);
            const targetEnd =
              d.trimEndSec !== undefined
                ? d.trimEndSec
                : rawDur !== null
                ? Math.min(MAX_SHORT_VIDEO_SECONDS, rawDur)
                : null;
            const desiredDur =
              targetEnd !== null
                ? Math.max(
                    0.5,
                    Math.min(MAX_SHORT_VIDEO_SECONDS, targetEnd - startSec),
                  )
                : rawDur !== null
                ? Math.min(MAX_SHORT_VIDEO_SECONDS, rawDur)
                : MAX_SHORT_VIDEO_SECONDS;

            const needsTrim =
              (rawDur !== null && rawDur > MAX_SHORT_VIDEO_SECONDS + 0.15) ||
              startSec > 0.25 ||
              (rawDur !== null &&
                targetEnd !== null &&
                targetEnd < rawDur - 0.35);

            if (needsTrim) {
              const trimmed = await trimVideoViaServer({
                uri: d.uri,
                name: d.name,
                mimeType: d.mimeType,
                startSec,
                durationSec: desiredDur,
                maxDurationSeconds: MAX_SHORT_VIDEO_SECONDS,
              });
              cleanupTrim = trimmed.cleanup;
              uploadSource = {
                uri: trimmed.uri,
                name: trimmed.name,
                mimeType: trimmed.mimeType,
                durationSeconds: trimmed.durationSeconds,
              };
            }
          }

          try {
            const uploaded = await communityApi.uploadMedia({
              uri: uploadSource.uri,
              name: uploadSource.name,
              mimeType: uploadSource.mimeType,
              context: "post",
              durationSeconds: uploadSource.durationSeconds,
            });
            finalMedia.push({
              type: uploaded.type,
              url: uploaded.url,
              publicId: uploaded.publicId,
              resourceType: uploaded.resourceType,
              thumbnailUrl: uploaded.thumbnailUrl,
              durationSeconds:
                uploaded.durationSeconds ?? uploadSource.durationSeconds,
              width: uploaded.width,
              height: uploaded.height,
            });
          } finally {
            if (cleanupTrim) cleanupTrim();
          }
        }
      }

      const taggedUserIds = taggedUsers.map((u) => u.id);
      if (editingPost) {
        const updated = await communityApi.updatePost(editingPost.id, {
          category,
          sportType: sport,
          caption: caption.trim(),
          location: location.trim(),
          mediaItems: finalMedia,
          taggedUserIds,
        });
        onSaved(updated, "edit");
      } else {
        const created = await communityApi.createPost({
          category,
          sportType: sport,
          caption: caption.trim(),
          location: location.trim(),
          mediaItems: finalMedia,
          taggedUserIds: taggedUserIds.length ? taggedUserIds : undefined,
        });
        onSaved(created, "create");
      }
      onClose();
    } catch (err) {
      setError(extractApiError(err, "Could not save post. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const activeFilter =
    POST_FILTERS.find((f) => f.key === activeDraft?.filterKey) ||
    POST_FILTERS[0];
  const selectedAspect =
    ASPECT_OPTIONS.find((a) => a.key === aspectKey) || ASPECT_OPTIONS[0];

  const handleBack = () => {
    if (step === "select") {
      onClose();
    } else if (step === "edit") {
      setStep("select");
    } else if (drafts.length > 0 && !editingPost) {
      setStep("edit");
    } else {
      onClose();
    }
  };

  const stepNum = editingPost
    ? null
    : step === "select"
    ? 1
    : step === "edit"
    ? 2
    : 3;
  const stepTitle = editingPost
    ? "Edit Post"
    : step === "select"
    ? "New Post"
    : step === "edit"
    ? "Edit Media"
    : "Post Details";

  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView
        style={[
          styles.root,
          { backgroundColor: step === "edit" ? "#070B14" : colors.bg },
        ]}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          {/* ══════════════ TOP BAR ══════════════ */}
          <View
            style={[
              styles.topBar,
              {
                borderBottomColor:
                  step === "edit" ? "rgba(255,255,255,0.12)" : colors.border,
              },
            ]}
          >
            <Pressable
              onPress={handleBack}
              style={[
                styles.navIconBtn,
                {
                  backgroundColor:
                    step === "edit"
                      ? "rgba(255,255,255,0.14)"
                      : colors.surfaceMuted,
                },
              ]}
              hitSlop={10}
              accessibilityLabel={step === "select" ? "Close" : "Back"}
            >
              {step === "select" || editingPost ? (
                <X
                  size={20}
                  color={step === "edit" ? "#FFFFFF" : colors.text}
                />
              ) : (
                <ArrowLeft
                  size={20}
                  color={step === "edit" ? "#FFFFFF" : colors.text}
                />
              )}
            </Pressable>

            <View style={{ alignItems: "center", flex: 1, minWidth: 0 }}>
              <Text
                style={[
                  styles.topTitle,
                  { color: step === "edit" ? "#FFFFFF" : colors.text },
                ]}
                numberOfLines={1}
              >
                {stepTitle}
              </Text>
              {stepNum !== null ? (
                <View style={styles.stepDots}>
                  {(["select", "edit", "publish"] as const).map((s) => (
                    <View
                      key={s}
                      style={[
                        styles.stepDot,
                        {
                          backgroundColor:
                            step === s
                              ? colors.brand
                              : step === "edit"
                              ? "rgba(255,255,255,0.28)"
                              : colors.borderStrong,
                          width: step === s ? 20 : 6,
                        },
                      ]}
                    />
                  ))}
                </View>
              ) : null}
            </View>

            {step === "edit" ? (
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setStep("publish");
                }}
                style={[styles.nextPill, { backgroundColor: colors.brand }]}
              >
                <Text style={styles.nextPillText}>Next</Text>
                <ArrowRight size={14} color="#FFFFFF" strokeWidth={2.4} />
              </Pressable>
            ) : step === "select" ? (
              <View style={{ width: 44 }} />
            ) : (
              <View style={{ width: 44 }} />
            )}
          </View>

          {/* ══════════════ ERROR BANNER ══════════════ */}
          {error ? (
            <View
              style={[
                styles.errorBanner,
                {
                  backgroundColor: dangerSoft,
                  borderColor: dangerBorder,
                },
              ]}
            >
              <AlertCircle size={16} color={dangerText} />
              <Text style={[styles.errorText, { color: dangerText }]}>
                {error}
              </Text>
            </View>
          ) : null}

          {/* ══════════════ STEP 1: SELECT ══════════════ */}
          {step === "select" ? (
            <ScrollView contentContainerStyle={styles.selectContent}>
              <Text style={[styles.selectHeroTitle, { color: colors.text }]}>
                Create a Post
              </Text>
              <Text style={[styles.selectHeroSub, { color: colors.muted }]}>
                Step 1: Choose up to 10 photos or videos. Next you can edit
                aspect ratio, filters & lighting before publishing.
              </Text>

              <Pressable
                onPress={() => void handlePickGallery()}
                style={({ pressed }) => [
                  styles.pickCard,
                  {
                    backgroundColor: colors.brandSoft,
                    borderColor: colors.brandBorder || colors.brand,
                  },
                  pressed && { opacity: 0.88, transform: [{ scale: 0.99 }] },
                ]}
                accessibilityLabel="Choose from gallery"
              >
                <View
                  style={[
                    styles.pickIconBox,
                    { backgroundColor: colors.brand },
                  ]}
                >
                  <ImagePlus size={28} color="#FFFFFF" strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.pickTitle, { color: colors.text }]}>
                    Choose from Gallery
                  </Text>
                  <Text style={[styles.pickSub, { color: colors.muted }]}>
                    Select multiple photos or short match clips
                  </Text>
                </View>
                <ArrowRight size={20} color={colors.brand} />
              </Pressable>

              <Pressable
                onPress={() => void handleCaptureCamera()}
                style={({ pressed }) => [
                  styles.pickCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  pressed && { opacity: 0.88, transform: [{ scale: 0.99 }] },
                ]}
                accessibilityLabel="Capture with camera"
              >
                <View
                  style={[
                    styles.pickIconBox,
                    { backgroundColor: isDark ? "#1E293B" : "#0F172A" },
                  ]}
                >
                  <Camera size={26} color="#FFFFFF" strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.pickTitle, { color: colors.text }]}>
                    Capture with Camera
                  </Text>
                  <Text style={[styles.pickSub, { color: colors.muted }]}>
                    Take a fresh photo or clip straight from the ground
                  </Text>
                </View>
                <ArrowRight size={20} color={colors.muted} />
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setStep("publish");
                }}
                style={({ pressed }) => [
                  styles.pickCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  pressed && { opacity: 0.88, transform: [{ scale: 0.99 }] },
                ]}
                accessibilityLabel="Text update only"
              >
                <View
                  style={[styles.pickIconBox, { backgroundColor: "#7C3AED" }]}
                >
                  <Type size={26} color="#FFFFFF" strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.pickTitle, { color: colors.text }]}>
                    Text Update Only
                  </Text>
                  <Text style={[styles.pickSub, { color: colors.muted }]}>
                    Post announcements, match updates or results without media
                  </Text>
                </View>
                <ArrowRight size={20} color={colors.muted} />
              </Pressable>
            </ScrollView>
          ) : null}

          {/* ══════════════ STEP 2: EDIT ══════════════ */}
          {step === "edit" && activeDraft ? (
            <View style={{ flex: 1 }}>
              <View style={styles.editStageWrap}>
                <View
                  style={[
                    styles.editCanvas,
                    selectedAspect.ratio
                      ? { aspectRatio: selectedAspect.ratio }
                      : { flex: 1, width: "100%" },
                  ]}
                >
                  <Animated.View
                    {...cropPanResponder.panHandlers}
                    style={[
                      StyleSheet.absoluteFill,
                      {
                        transform: [
                          { translateX: panOffset.x },
                          { translateY: panOffset.y },
                          { rotate: `${activeDraft.rotation}deg` },
                          { scale: zoomScale },
                        ],
                      },
                    ]}
                  >
                    <Image
                      source={{ uri: activeDraft.uri }}
                      style={StyleSheet.absoluteFill}
                      resizeMode={selectedAspect.ratio ? "cover" : "contain"}
                    />
                  </Animated.View>
                  <View
                    pointerEvents="none"
                    style={[
                      StyleSheet.absoluteFill,
                      { backgroundColor: activeFilter.tint },
                    ]}
                  />
                  {activeDraft.brightness !== 0 ? (
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        {
                          backgroundColor:
                            activeDraft.brightness > 0
                              ? `rgba(255,255,255,${Math.min(
                                  0.45,
                                  activeDraft.brightness / 110,
                                )})`
                              : `rgba(0,0,0,${Math.min(
                                  0.52,
                                  Math.abs(activeDraft.brightness) / 100,
                                )})`,
                        },
                      ]}
                    />
                  ) : null}
                  {activeDraft.contrast !== 0 ? (
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        {
                          backgroundColor:
                            activeDraft.contrast > 0
                              ? `rgba(0,0,0,${Math.min(
                                  0.24,
                                  activeDraft.contrast / 220,
                                )})`
                              : `rgba(148,163,184,${Math.min(
                                  0.28,
                                  Math.abs(activeDraft.contrast) / 160,
                                )})`,
                        },
                      ]}
                    />
                  ) : null}
                  {activeDraft.saturation !== 0 ? (
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        {
                          backgroundColor:
                            activeDraft.saturation < 0
                              ? `rgba(100,116,139,${Math.min(
                                  0.52,
                                  Math.abs(activeDraft.saturation) / 180,
                                )})`
                              : `rgba(255,107,0,${Math.min(
                                  0.16,
                                  activeDraft.saturation / 600,
                                )})`,
                        },
                      ]}
                    />
                  ) : null}
                  {activeDraft.warmth !== 0 ? (
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        {
                          backgroundColor:
                            activeDraft.warmth > 0
                              ? `rgba(255,160,60,${Math.min(
                                  0.32,
                                  activeDraft.warmth / 120,
                                )})`
                              : `rgba(56,189,248,${Math.min(
                                  0.32,
                                  Math.abs(activeDraft.warmth) / 120,
                                )})`,
                        },
                      ]}
                    />
                  ) : null}
                  {activeDraft.type === "video" ? (
                    <View style={styles.videoTag}>
                      <Video size={13} color="#FFFFFF" strokeWidth={2.4} />
                      <Text style={styles.videoTagText}>Video</Text>
                    </View>
                  ) : null}
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      updateActiveDraft({
                        rotation: (activeDraft.rotation + 90) % 360,
                      });
                    }}
                    style={styles.rotateFab}
                    accessibilityLabel="Rotate media 90 degrees"
                    hitSlop={6}
                  >
                    <RotateCw size={17} color="#FFFFFF" strokeWidth={2.2} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.editorSheet}>
                {/* Thumbnail queue */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.thumbRow}
                >
                  {drafts.map((d, idx) => (
                    <Pressable
                      key={d.id}
                      onPress={() => {
                        triggerLightHaptic();
                        setActiveIdx(idx);
                      }}
                      style={[
                        styles.thumbItem,
                        idx === activeIdx && {
                          borderColor: colors.brand,
                          borderWidth: 2,
                        },
                      ]}
                    >
                      <Image
                        source={{ uri: d.uri }}
                        style={StyleSheet.absoluteFill}
                      />
                      <Pressable
                        onPress={() => removeDraft(idx)}
                        style={styles.thumbDel}
                        hitSlop={8}
                        accessibilityLabel="Remove media"
                      >
                        <Trash2 size={10} color="#FFFFFF" strokeWidth={2.4} />
                      </Pressable>
                    </Pressable>
                  ))}
                  {drafts.length < 10 ? (
                    <Pressable
                      onPress={() => void handlePickGallery()}
                      style={styles.addMoreThumb}
                      accessibilityLabel="Add more media"
                    >
                      <Plus size={18} color="#FFFFFF" strokeWidth={2.4} />
                    </Pressable>
                  ) : null}
                </ScrollView>

                {/* Aspect Ratio */}
                <View style={styles.aspectRow}>
                  {ASPECT_OPTIONS.map((a) => {
                    const active = aspectKey === a.key;
                    return (
                      <Pressable
                        key={a.key}
                        onPress={() => {
                          triggerLightHaptic();
                          setAspectKey(a.key);
                        }}
                        style={[
                          styles.aspectChip,
                          active && {
                            backgroundColor: colors.brand,
                            borderColor: colors.brand,
                          },
                        ]}
                        accessibilityLabel={`Aspect ratio ${a.label}`}
                      >
                        <Text style={styles.aspectChipText}>{a.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Video trim */}
                {activeDraft.type === "video"
                  ? (() => {
                      const totalSec = Math.max(
                        2,
                        Math.round(
                          activeDraft.durationSeconds ||
                            MAX_SHORT_VIDEO_SECONDS,
                        ),
                      );
                      const startSec = Math.max(
                        0,
                        Math.round(activeDraft.trimStartSec ?? 0),
                      );
                      const endSec = Math.min(
                        totalSec,
                        Math.min(
                          startSec + MAX_SHORT_VIDEO_SECONDS,
                          Math.round(
                            activeDraft.trimEndSec ??
                              Math.min(totalSec, MAX_SHORT_VIDEO_SECONDS),
                          ),
                        ),
                      );
                      return (
                        <View style={styles.trimPanel}>
                          <View style={styles.trimSide}>
                            <Text style={styles.trimLabel}>
                              Start {startSec}s
                            </Text>
                            <Pressable
                              onPress={() =>
                                updateActiveDraft({
                                  trimStartSec: Math.max(0, startSec - 1),
                                  trimEndSec: Math.min(
                                    endSec,
                                    Math.max(0, startSec - 1) +
                                      MAX_SHORT_VIDEO_SECONDS,
                                  ),
                                })
                              }
                              style={styles.trimBtn}
                            >
                              <Text style={styles.trimBtnText}>-1</Text>
                            </Pressable>
                            <Pressable
                              onPress={() => {
                                const nextStart = Math.min(
                                  totalSec - 1,
                                  startSec + 1,
                                );
                                const nextEnd = Math.min(
                                  totalSec,
                                  Math.max(endSec, nextStart + 1),
                                  nextStart + MAX_SHORT_VIDEO_SECONDS,
                                );
                                updateActiveDraft({
                                  trimStartSec: nextStart,
                                  trimEndSec: nextEnd,
                                });
                              }}
                              style={styles.trimBtn}
                            >
                              <Text style={styles.trimBtnText}>+1</Text>
                            </Pressable>
                          </View>
                          <View style={styles.trimSide}>
                            <Text style={styles.trimLabel}>End {endSec}s</Text>
                            <Pressable
                              onPress={() =>
                                updateActiveDraft({
                                  trimEndSec: Math.max(
                                    startSec + 1,
                                    endSec - 1,
                                  ),
                                })
                              }
                              style={styles.trimBtn}
                            >
                              <Text style={styles.trimBtnText}>-1</Text>
                            </Pressable>
                            <Pressable
                              onPress={() =>
                                updateActiveDraft({
                                  trimEndSec: Math.min(
                                    totalSec,
                                    startSec + MAX_SHORT_VIDEO_SECONDS,
                                    endSec + 1,
                                  ),
                                })
                              }
                              style={styles.trimBtn}
                            >
                              <Text style={styles.trimBtnText}>+1</Text>
                            </Pressable>
                          </View>
                        </View>
                      );
                    })()
                  : null}

                {/* Filters */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 10 }}
                >
                  {POST_FILTERS.map((f) => {
                    const active = activeDraft.filterKey === f.key;
                    return (
                      <Pressable
                        key={f.key}
                        onPress={() => {
                          triggerLightHaptic();
                          updateActiveDraft({ filterKey: f.key });
                        }}
                        style={styles.filterItem}
                        accessibilityLabel={`Filter ${f.label}`}
                      >
                        <View
                          style={[
                            styles.filterSwatch,
                            active && {
                              borderColor: colors.brand,
                              borderWidth: 2,
                            },
                          ]}
                        >
                          <Image
                            source={{ uri: activeDraft.uri }}
                            style={StyleSheet.absoluteFill}
                            resizeMode="cover"
                          />
                          <View
                            style={[
                              StyleSheet.absoluteFill,
                              { backgroundColor: f.tint },
                            ]}
                          />
                        </View>
                        <Text
                          style={[
                            styles.filterLabel,
                            active && { color: colors.brand },
                          ]}
                          numberOfLines={1}
                        >
                          {f.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                {/* Adjustments */}
                {(() => {
                  const activeMeta =
                    POST_ADJUST_TABS.find((t) => t.key === activeAdjustKey) ||
                    POST_ADJUST_TABS[0];
                  const activeVal = activeDraft[activeMeta.key];
                  const hasAnyAdj =
                    activeDraft.brightness !== 0 ||
                    activeDraft.contrast !== 0 ||
                    activeDraft.saturation !== 0 ||
                    activeDraft.warmth !== 0;

                  return (
                    <View style={styles.sliderPanel}>
                      <View style={styles.sliderHeaderRow}>
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={{ gap: 6 }}
                        >
                          {POST_ADJUST_TABS.map((tab) => {
                            const selected = tab.key === activeAdjustKey;
                            const modified = activeDraft[tab.key] !== 0;
                            return (
                              <Pressable
                                key={tab.key}
                                onPress={() => {
                                  triggerLightHaptic();
                                  setActiveAdjustKey(tab.key);
                                }}
                                style={[
                                  styles.adjustTabChip,
                                  selected && {
                                    backgroundColor: colors.brandSoft,
                                    borderColor: colors.brand,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.adjustTabText,
                                    selected && { color: colors.brand },
                                  ]}
                                >
                                  {tab.label}
                                  {modified ? " •" : ""}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </ScrollView>

                        <View style={styles.sliderMetaRight}>
                          <Text
                            style={[
                              styles.sliderValBadge,
                              { color: colors.brand },
                            ]}
                          >
                            {activeVal > 0 ? `+${activeVal}` : activeVal}
                          </Text>
                          {hasAnyAdj ? (
                            <Pressable
                              onPress={() => {
                                triggerLightHaptic();
                                updateActiveDraft({
                                  brightness: 0,
                                  contrast: 0,
                                  saturation: 0,
                                  warmth: 0,
                                });
                              }}
                              style={styles.resetAdjustBtn}
                              hitSlop={8}
                              accessibilityLabel="Reset adjustments"
                            >
                              <RotateCcw size={13} color="#CBD5E1" />
                            </Pressable>
                          ) : null}
                        </View>
                      </View>

                      <PostAdjustRulerSlider
                        min={activeMeta.min}
                        max={activeMeta.max}
                        value={activeVal}
                        accentColor={colors.brand}
                        onChange={(next) =>
                          updateActiveDraft({
                            [activeMeta.key]: next,
                          } as Partial<PendingMediaDraft>)
                        }
                      />
                    </View>
                  );
                })()}
              </View>
            </View>
          ) : null}

          {/* ══════════════ STEP 3: PUBLISH ══════════════ */}
          {step === "publish" ? (
            <ScrollView contentContainerStyle={styles.publishContent}>
              {drafts.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {drafts.map((d, idx) => (
                    <View
                      key={d.id}
                      style={[styles.pubThumb, { borderColor: colors.border }]}
                    >
                      <Image
                        source={{ uri: d.uri }}
                        style={StyleSheet.absoluteFill}
                        resizeMode="cover"
                      />
                      <Pressable
                        onPress={() => removeDraft(idx)}
                        style={styles.thumbDel}
                        hitSlop={8}
                        accessibilityLabel="Remove media"
                      >
                        <Trash2 size={11} color="#FFFFFF" strokeWidth={2.4} />
                      </Pressable>
                    </View>
                  ))}
                  {!editingPost && drafts.length < 10 ? (
                    <Pressable
                      onPress={() => void handlePickGallery()}
                      style={[
                        styles.pubThumbAdd,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                      accessibilityLabel="Add more media"
                    >
                      <Plus size={20} color={colors.brand} strokeWidth={2.4} />
                    </Pressable>
                  ) : null}
                </ScrollView>
              ) : null}

              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                Caption
              </Text>
              <TextInput
                value={caption}
                onChangeText={handleCaptionChange}
                placeholder="Write a caption, @mention teammates or #hashtags..."
                placeholderTextColor={colors.muted}
                multiline
                style={[
                  styles.captionInput,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />

              {mentionQuery !== null && mentionResults.length > 0 ? (
                <View
                  style={[
                    styles.mentionDropdown,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {mentionResults.map((u) => (
                    <Pressable
                      key={`cap-m-${u.id}`}
                      onPress={() => handleInsertCaptionMention(u)}
                      style={[
                        styles.mentionDropRow,
                        { borderBottomColor: colors.border },
                      ]}
                    >
                      <TeamAvatar
                        name={u.name}
                        logoUrl={u.avatarUrl}
                        size={32}
                      />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 13.5,
                              fontWeight: "700",
                              color: colors.text,
                            }}
                            numberOfLines={1}
                          >
                            {u.name}
                          </Text>
                          {u.isVerified ? (
                            <BadgeCheck size={13} color={colors.brand} />
                          ) : null}
                        </View>
                        <Text
                          style={{
                            fontSize: 11.5,
                            color: colors.muted,
                          }}
                          numberOfLines={1}
                        >
                          {u.username ? `@${u.username}` : u.subtitle}
                        </Text>
                      </View>
                      <AtSign size={14} color={colors.brand} />
                    </Pressable>
                  ))}
                </View>
              ) : null}

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
              >
                {QUICK_HASHTAGS.map((tag) => (
                  <Pressable
                    key={tag}
                    onPress={() => {
                      triggerLightHaptic();
                      setCaption((prev) =>
                        prev.includes(tag)
                          ? prev
                          : `${prev.trim()} ${tag}`.trim(),
                      );
                    }}
                    style={[
                      styles.hashChip,
                      {
                        backgroundColor: colors.brandSoft,
                        borderColor: colors.brandBorder || colors.brand,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.hashChipText, { color: colors.brand }]}
                    >
                      {tag}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                Category
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {POST_CATEGORY_OPTIONS.map((opt) => {
                  const active = category === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => {
                        triggerLightHaptic();
                        setCategory(opt.value);
                      }}
                      style={[
                        styles.pubChip,
                        {
                          backgroundColor: active
                            ? colors.brand
                            : colors.surface,
                          borderColor: active ? colors.brand : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pubChipText,
                          {
                            color: active ? "#FFFFFF" : colors.textBody,
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                Sport
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {COMMUNITY_SPORT_OPTIONS.map((sp) => {
                  const active = sport === sp;
                  return (
                    <Pressable
                      key={sp}
                      onPress={() => {
                        triggerLightHaptic();
                        setSport(sp);
                      }}
                      style={[
                        styles.pubChip,
                        {
                          backgroundColor: active
                            ? colors.brand
                            : colors.surface,
                          borderColor: active ? colors.brand : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pubChipText,
                          {
                            color: active ? "#FFFFFF" : colors.textBody,
                          },
                        ]}
                      >
                        {sp}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                Tag People (Optional)
              </Text>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setTagPickerOpen(true);
                }}
                style={[
                  styles.tagRowBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
                accessibilityLabel="Tag people"
              >
                <Users
                  size={17}
                  color={taggedUsers.length > 0 ? colors.brand : colors.muted}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 13.5,
                    fontWeight: "600",
                    color: taggedUsers.length > 0 ? colors.text : colors.muted,
                  }}
                  numberOfLines={1}
                >
                  {taggedUsers.length > 0
                    ? `${taggedUsers.length} ${
                        taggedUsers.length === 1 ? "person" : "people"
                      } tagged`
                    : "Tag teammates, players or friends"}
                </Text>
                <ChevronRight size={17} color={colors.muted} />
              </Pressable>

              {taggedUsers.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6 }}
                >
                  {taggedUsers.map((u) => (
                    <Pressable
                      key={`tag-chip-${u.id}`}
                      onPress={() => toggleTagUser(u)}
                      style={[
                        styles.tagChip,
                        {
                          backgroundColor: colors.brandSoft,
                          borderColor: colors.brandBorder || colors.brand,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "700",
                          color: colors.brand,
                          maxWidth: 130,
                        }}
                        numberOfLines={1}
                      >
                        @{u.username || u.name}
                      </Text>
                      <X size={12} color={colors.brand} strokeWidth={2.4} />
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}

              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                Location (Optional)
              </Text>
              <View
                style={[
                  styles.locBox,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <MapPin size={16} color={colors.muted} />
                <TextInput
                  value={location}
                  onChangeText={setLocation}
                  placeholder="Ground name, village or city"
                  placeholderTextColor={colors.muted}
                  style={[styles.locInput, { color: colors.text }]}
                />
              </View>

              <Pressable
                disabled={submitting}
                onPress={() => void handlePublish()}
                style={({ pressed }) => [
                  styles.publishBtn,
                  {
                    backgroundColor: colors.brand,
                    opacity: submitting ? 0.7 : pressed ? 0.9 : 1,
                  },
                ]}
                accessibilityLabel={
                  editingPost ? "Save changes" : "Publish post"
                }
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Check size={18} color="#FFFFFF" strokeWidth={2.6} />
                    <Text style={styles.publishBtnText}>
                      {editingPost ? "Save Changes" : "Publish Post"}
                    </Text>
                  </>
                )}
              </Pressable>
            </ScrollView>
          ) : null}
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* ══════════════ TAG PEOPLE MODAL ══════════════ */}
      <Modal
        visible={tagPickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setTagPickerOpen(false)}
      >
        <Pressable
          style={[
            styles.tagModalOverlay,
            { backgroundColor: colors.overlay || "rgba(2,6,23,0.65)" },
          ]}
          onPress={() => setTagPickerOpen(false)}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.tagModalSheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong || colors.border,
              },
            ]}
          >
            <View style={styles.tagModalHandleWrap}>
              <View
                style={[
                  styles.tagModalHandle,
                  {
                    backgroundColor: colors.borderStrong || colors.border,
                  },
                ]}
              />
            </View>

            <View
              style={[
                styles.tagModalHeader,
                { borderBottomColor: colors.border },
              ]}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={[styles.tagModalTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  Tag People
                </Text>
                <Text
                  style={[styles.tagModalSub, { color: colors.muted }]}
                  numberOfLines={1}
                >
                  {taggedUsers.length > 0
                    ? `${taggedUsers.length} ${
                        taggedUsers.length === 1 ? "person" : "people"
                      } selected`
                    : "Search and select people to tag"}
                </Text>
              </View>
              <Pressable
                onPress={() => setTagPickerOpen(false)}
                hitSlop={10}
                style={[
                  styles.tagModalClose,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <X size={18} color={colors.muted} />
              </Pressable>
            </View>

            <View style={{ paddingHorizontal: 14, paddingTop: 12, gap: 8 }}>
              <View
                style={[
                  styles.tagSearchBox,
                  {
                    backgroundColor: colors.inputBg || colors.bg,
                    borderColor: colors.border,
                  },
                ]}
              >
                {tagSearching ? (
                  <ActivityIndicator size="small" color={colors.brand} />
                ) : (
                  <Search size={16} color={colors.muted} />
                )}
                <TextInput
                  value={tagQuery}
                  onChangeText={setTagQuery}
                  placeholder="Search people or players..."
                  placeholderTextColor={colors.muted}
                  autoCorrect={false}
                  autoCapitalize="none"
                  style={{ flex: 1, color: colors.text, fontSize: 14 }}
                />
                {tagQuery.length > 0 ? (
                  <Pressable onPress={() => setTagQuery("")} hitSlop={8}>
                    <X size={14} color={colors.muted} />
                  </Pressable>
                ) : null}
              </View>

              {taggedUsers.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 6, paddingBottom: 4 }}
                >
                  {taggedUsers.map((u) => (
                    <Pressable
                      key={`modal-sel-${u.id}`}
                      onPress={() => toggleTagUser(u)}
                      style={[
                        styles.tagChip,
                        {
                          backgroundColor: colors.brandSoft,
                          borderColor: colors.brandBorder || colors.brand,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "700",
                          color: colors.brand,
                          maxWidth: 130,
                        }}
                        numberOfLines={1}
                      >
                        @{u.username || u.name}
                      </Text>
                      <X size={12} color={colors.brand} strokeWidth={2.4} />
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
            </View>

            <ScrollView
              contentContainerStyle={{
                paddingHorizontal: 14,
                paddingVertical: 8,
              }}
            >
              {tagSearching && tagResults.length === 0 ? (
                <View style={styles.tagCenter}>
                  <ActivityIndicator size="small" color={colors.brand} />
                </View>
              ) : tagResults.length === 0 ? (
                <View style={styles.tagCenter}>
                  <View
                    style={[
                      styles.tagEmptyIcon,
                      { backgroundColor: colors.surfaceMuted },
                    ]}
                  >
                    <Users size={22} color={colors.muted} />
                  </View>
                  <Text style={[styles.tagEmptyTitle, { color: colors.text }]}>
                    No people found
                  </Text>
                  <Text style={[styles.tagEmptySub, { color: colors.muted }]}>
                    Try a different name or username
                  </Text>
                </View>
              ) : (
                tagResults.map((u) => {
                  const selected = taggedUsers.some((item) => item.id === u.id);
                  return (
                    <Pressable
                      key={`tag-opt-${u.id}`}
                      onPress={() => toggleTagUser(u)}
                      style={[
                        styles.tagResultRow,
                        {
                          backgroundColor: selected
                            ? colors.brandSoft
                            : colors.bg,
                          borderColor: selected ? colors.brand : colors.border,
                        },
                      ]}
                    >
                      <TeamAvatar
                        name={u.name}
                        logoUrl={u.avatarUrl}
                        size={40}
                      />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 14,
                              fontWeight: "700",
                              color: colors.text,
                            }}
                            numberOfLines={1}
                          >
                            {u.name}
                          </Text>
                          {u.isVerified ? (
                            <BadgeCheck size={14} color={colors.brand} />
                          ) : null}
                        </View>
                        <Text
                          style={{
                            fontSize: 12,
                            color: colors.muted,
                          }}
                          numberOfLines={1}
                        >
                          {u.username ? `@${u.username}` : u.subtitle}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.tagCheckBox,
                          {
                            backgroundColor: selected
                              ? colors.brand
                              : "transparent",
                            borderColor: selected
                              ? colors.brand
                              : colors.border,
                          },
                        ]}
                      >
                        {selected ? (
                          <Check size={14} color="#FFFFFF" strokeWidth={3} />
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>

            <View
              style={{
                padding: 14,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: colors.border,
              }}
            >
              <Pressable
                onPress={() => setTagPickerOpen(false)}
                style={[
                  styles.publishBtn,
                  { backgroundColor: colors.brand, marginTop: 0 },
                ]}
              >
                <Check size={16} color="#FFFFFF" strokeWidth={2.6} />
                <Text style={styles.publishBtnText}>
                  {taggedUsers.length > 0
                    ? `Done (${taggedUsers.length} tagged)`
                    : "Done"}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </Modal>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * STYLES
 * ═══════════════════════════════════════════════════════════════ */
const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  navIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  topTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  stepDots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 4,
  },
  stepDot: {
    height: 5,
    borderRadius: 3,
  },
  nextPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    flexShrink: 0,
  },
  nextPillText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.1,
  },

  /* Error */
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginHorizontal: 14,
    marginTop: 12,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: "700",
    flex: 1,
    lineHeight: 17,
  },

  /* Select */
  selectContent: {
    padding: 18,
    gap: 14,
  },
  selectHeroTitle: {
    fontSize: 23,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  selectHeroSub: {
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 4,
  },
  pickCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  pickIconBox: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  pickTitle: {
    fontSize: 15.5,
    fontWeight: "800",
  },
  pickSub: {
    fontSize: 12.5,
    marginTop: 3,
    lineHeight: 17,
  },

  /* Edit */
  editStageWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
  },
  editCanvas: {
    width: "100%",
    maxHeight: "100%",
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "#0B1220",
    position: "relative",
  },
  videoTag: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,0,0,0.72)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  videoTagText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  rotateFab: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(2,6,23,0.72)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  editorSheet: {
    backgroundColor: "#0F172A",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  thumbRow: {
    gap: 8,
  },
  thumbItem: {
    width: 54,
    height: 54,
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  thumbDel: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  addMoreThumb: {
    width: 54,
    height: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.32)",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },

  aspectRow: {
    flexDirection: "row",
    gap: 8,
  },
  aspectChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
  },
  aspectChipText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },

  /* Trim */
  trimPanel: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 10,
  },
  trimSide: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  trimLabel: {
    color: "#CBD5E1",
    fontSize: 11.5,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  trimBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  trimBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },

  /* Filters */
  filterItem: {
    alignItems: "center",
    gap: 5,
  },
  filterSwatch: {
    width: 56,
    height: 56,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.18)",
  },
  filterLabel: {
    color: "#CBD5E1",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.1,
  },

  /* Adjust panel */
  sliderPanel: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 8,
  },
  sliderHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  adjustTabChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  adjustTabText: {
    color: "#CBD5E1",
    fontSize: 11.5,
    fontWeight: "700",
  },
  sliderMetaRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sliderValBadge: {
    fontSize: 12.5,
    fontWeight: "800",
    minWidth: 30,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
  resetAdjustBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  sliderTrack: {
    height: 38,
    justifyContent: "center",
    position: "relative",
    marginHorizontal: 4,
  },
  sliderTicksRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 20,
  },
  sliderTick: {
    width: 1.5,
    borderRadius: 1,
    backgroundColor: "rgba(255,255,255,0.28)",
  },
  sliderTickMinor: {
    height: 6,
    opacity: 0.45,
  },
  sliderTickMajor: {
    height: 11,
    opacity: 0.78,
  },
  sliderTickCenter: {
    height: 16,
    width: 2,
    backgroundColor: "#FFFFFF",
    opacity: 0.95,
  },
  sliderFill: {
    position: "absolute",
    height: 3,
    borderRadius: 2,
    top: "50%",
    marginTop: -1.5,
  },
  sliderThumb: {
    position: "absolute",
    width: 20,
    height: 20,
    borderRadius: 10,
    marginLeft: -10,
    top: "50%",
    marginTop: -10,
    backgroundColor: "#FFFFFF",
    borderWidth: 2.5,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },

  /* Publish */
  publishContent: {
    padding: 16,
    gap: 13,
  },
  pubThumb: {
    width: 82,
    height: 82,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    position: "relative",
  },
  pubThumbAdd: {
    width: 82,
    height: 82,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  fieldLabel: {
    fontSize: 13.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  captionInput: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    minHeight: 110,
    textAlignVertical: "top",
    fontSize: 14,
    lineHeight: 20,
  },
  hashChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  hashChipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  pubChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  pubChipText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  locBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    height: 48,
  },
  locInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  publishBtn: {
    marginTop: 8,
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  publishBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.1,
  },

  /* Mention dropdown */
  mentionDropdown: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: "hidden",
  },
  mentionDropRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },

  /* Tag row */
  tagRowBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    height: 48,
  },
  tagChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },

  /* Tag modal */
  tagModalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  tagModalSheet: {
    maxHeight: "82%",
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    overflow: "hidden",
  },
  tagModalHandleWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
  },
  tagModalHandle: {
    width: 46,
    height: 5,
    borderRadius: 3,
  },
  tagModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  tagModalTitle: {
    fontSize: 16.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  tagModalSub: {
    fontSize: 12,
    marginTop: 2,
  },
  tagModalClose: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  tagSearchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    height: 46,
  },
  tagCenter: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 8,
  },
  tagEmptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  tagEmptyTitle: {
    fontSize: 14.5,
    fontWeight: "700",
  },
  tagEmptySub: {
    fontSize: 12.5,
    textAlign: "center",
    paddingHorizontal: 24,
  },
  tagResultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 13,
    borderWidth: 1.5,
    marginBottom: 8,
  },
  tagCheckBox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});

import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type GestureResponderEvent,
} from "react-native";
import { ResizeMode, Video } from "expo-av";
import {
  AlertCircle,
  Camera,
  Check,
  Film,
  Pause,
  Play,
  RefreshCw,
  Scissors,
  Sparkles,
  Upload,
  Video as VideoIcon,
  X,
} from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { reelsApi } from "../../services/reelsApi";
import { extractApiError } from "../../api/client";
import {
  captureMediaWithCamera,
  pickMediaFromLibrary,
  type PickedMediaAsset,
} from "../../utils/mediaPicker";
import { useSingleActiveForm } from "../../utils/formManager";
import { triggerLightHaptic } from "../../utils/haptics";

const SPORTS = [
  "Cricket",
  "Kabaddi",
  "Football",
  "Volleyball",
  "Other",
] as const;

const SKILL_TAGS_BY_SPORT: Record<string, string[]> = {
  Cricket: [
    "Yorker",
    "Six",
    "Cover Drive",
    "Catch",
    "Bowling Spell",
    "Footwork",
  ],
  Kabaddi: [
    "Dubki",
    "Raid Escape",
    "Ankle Hold",
    "Dash",
    "Super Tackle",
    "Bonus",
  ],
  Football: ["Dribble", "Free Kick", "Save", "Header", "Passing", "Sprint"],
  Volleyball: ["Spike", "Block", "Jump Serve", "Dig", "Set", "Drill"],
  Other: ["Speed", "Strength", "Agility", "Highlights", "Training"],
};

const MAX_DURATION = 60;
const MIN_TRIM_GAP = 1;
const HANDLE_W = 26;
const HANDLE_HALF = HANDLE_W / 2;

let VideoTrim: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  VideoTrim = require("react-native-video-trim");
} catch {
  VideoTrim = null;
}

async function tryOnDeviceTrim(
  uri: string,
  startSec: number,
  endSec: number,
): Promise<string | null> {
  if (!VideoTrim) return null;
  try {
    const mod = VideoTrim?.default || VideoTrim;
    if (typeof mod?.trim !== "function") return null;
    if (typeof mod?.setDefaultVideoFormat === "function") {
      await mod.setDefaultVideoFormat("mp4");
    }
    const result = await mod.trim(uri, {
      startTime: Math.floor(startSec * 1000),
      endTime: Math.floor(endSec * 1000),
    });
    const outputPath = result?.outputPath || result?.trimmedUri;
    return typeof outputPath === "string" ? outputPath : null;
  } catch {
    return null;
  }
}

export function CreateReelModal({
  visible,
  mode = "video",
  onClose,
  onCreated,
}: {
  visible: boolean;
  mode?: "video" | "drill";
  onClose: () => void;
  onCreated?: () => void;
}) {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  useSingleActiveForm("create-reel", visible, onClose);

  const [asset, setAsset] = useState<PickedMediaAsset | null>(null);
  const [sportType, setSportType] = useState<string>("Cricket");
  const [skillTag, setSkillTag] = useState<string>("");
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(0);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<Video | null>(null);
  const scrollRef = useRef<ScrollView | null>(null);

  // Timeline geometry + drag state
  const timelineWidthRef = useRef(0);
  const [timelineW, setTimelineW] = useState(0);
  const [activeHandle, setActiveHandle] = useState<"start" | "end" | null>(
    null,
  );

  // Drag state — refs so updates don't need re-renders
  const dragActiveRef = useRef(false);
  const dragHandleRef = useRef<"start" | "end" | null>(null);
  const dragStartPageXRef = useRef(0);
  const dragStartValueRef = useRef(0);

  // Mutable refs for latest values used inside responder callbacks
  const trimStartRef = useRef(0);
  const trimEndRef = useRef(0);
  const videoDurationRef = useRef(0);
  const playingRef = useRef(false);

  useEffect(() => {
    trimStartRef.current = trimStart;
  }, [trimStart]);
  useEffect(() => {
    trimEndRef.current = trimEnd;
  }, [trimEnd]);
  useEffect(() => {
    videoDurationRef.current = videoDuration;
  }, [videoDuration]);
  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  const autoOpenedRef = useRef(false);
  const closingRef = useRef(false);

  const danger = (colors as any).danger || (isDark ? "#FCA5A5" : "#DC2626");
  const dangerSoft =
    (colors as any).dangerSoft || (isDark ? "rgba(220,38,38,0.14)" : "#FEF2F2");
  const ok = (colors as any).emerald || "#059669";

  const reset = () => {
    setAsset(null);
    setSkillTag("");
    setCaption("");
    setError(null);
    setVideoDuration(0);
    setTrimStart(0);
    setTrimEnd(0);
    setPlaying(false);
    setActiveHandle(null);
  };

  const handleClose = () => {
    if (busy || closingRef.current) return;
    closingRef.current = true;
    reset();
    onClose();
    setTimeout(() => {
      closingRef.current = false;
    }, 300);
  };

  const pickVideo = async (source: "library" | "camera") => {
    setError(null);
    if (source === "camera") {
      const res = await captureMediaWithCamera({ allowVideos: true });
      if (res.error) {
        setError(res.error);
        return;
      }
      if (res.cancelled || !res.asset) return;
      if (res.asset.type !== "video") {
        setError(
          tr(
            "Please record a short video (max 60s).",
            "कृपया एक छोटा वीडियो रिकॉर्ड करें (अधिकतम 60s)।",
          ),
        );
        return;
      }
      acceptAsset(res.asset);
      return;
    }

    const res = await pickMediaFromLibrary({
      allowVideos: true,
      allowsMultiple: false,
    });
    if (res.error) {
      setError(res.error);
      return;
    }
    const picked = res.assets?.[0];
    if (!res.cancelled && picked) {
      if (picked.type !== "video") {
        setError(
          tr(
            "Please select a video file (MP4/MOV).",
            "कृपया एक वीडियो फ़ाइल चुनें (MP4/MOV)।",
          ),
        );
        return;
      }
      acceptAsset(picked);
    }
  };

  const acceptAsset = (picked: PickedMediaAsset) => {
    setAsset(picked);
    const dur = Math.max(0, picked.durationSeconds || 0);
    setVideoDuration(dur);
    setTrimStart(0);
    setTrimEnd(dur > MAX_DURATION ? MAX_DURATION : dur);
  };

  useEffect(() => {
    if (visible && !asset && !autoOpenedRef.current && !busy) {
      autoOpenedRef.current = true;
      const t = setTimeout(() => {
        void pickVideo("library");
      }, 250);
      return () => clearTimeout(t);
    }
    if (!visible) {
      autoOpenedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const handlePublish = async () => {
    if (!asset) {
      setError(
        tr(
          "Select or record a video first.",
          "पहले वीडियो चुनें या रिकॉर्ड करें।",
        ),
      );
      return;
    }
    const trimmedDuration = Math.max(0, trimEnd - trimStart);
    if (trimmedDuration < MIN_TRIM_GAP) {
      setError(
        tr(
          "Trimmed clip must be at least 1 second.",
          "ट्रिम क्लिप कम से कम 1 सेकंड की होनी चाहिए।",
        ),
      );
      return;
    }
    if (trimmedDuration > MAX_DURATION) {
      setError(
        tr(
          "Reel must be 60 seconds or shorter.",
          "रील 60 सेकंड या उससे छोटी होनी चाहिए।",
        ),
      );
      return;
    }

    setBusy(true);
    setError(null);

    let uploadUri = asset.uri;
    let uploadName = asset.name;
    let didDeviceTrim = false;

    const needsTrim = trimStart > 0.05 || trimEnd < videoDuration - 0.05;
    if (needsTrim) {
      const trimmedUri = await tryOnDeviceTrim(asset.uri, trimStart, trimEnd);
      if (trimmedUri) {
        uploadUri = trimmedUri;
        uploadName = `trimmed-${asset.name || "reel.mp4"}`;
        didDeviceTrim = true;
      }
    }

    try {
      const uploaded = await reelsApi.uploadReelVideo({
        uri: uploadUri,
        name: uploadName,
        mimeType: asset.mimeType,
        durationSeconds: trimmedDuration,
      });
      await reelsApi.createReel({
        rawUrl: uploaded.rawUrl,
        publicId: uploaded.publicId,
        storageProvider: uploaded.storageProvider,
        thumbnailUrl: uploaded.thumbnailUrl,
        mimeType: uploaded.mimeType,
        bytes: uploaded.bytes,
        durationSeconds: trimmedDuration,
        width: uploaded.width,
        height: uploaded.height,
        caption: caption.trim(),
        sportType,
        skillTag: skillTag || undefined,
        trimStartSeconds: didDeviceTrim ? undefined : trimStart,
        trimEndSeconds: didDeviceTrim ? undefined : trimEnd,
      } as any);
      showToast(
        tr("Skill Reel published!", "स्किल रील प्रकाशित हो गई!"),
        "ok",
        3200,
      );
      reset();
      onCreated?.();
      onClose();
    } catch (err) {
      setError(
        extractApiError(
          err,
          tr("Failed to publish reel.", "रील अपलोड नहीं हो सकी।"),
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const togglePlay = async () => {
    if (!videoRef.current) return;
    try {
      if (playing) {
        await videoRef.current.pauseAsync();
        setPlaying(false);
      } else {
        const status = await videoRef.current.getStatusAsync();
        if (status.isLoaded) {
          const posSec = (status.positionMillis || 0) / 1000;
          if (posSec >= trimEnd || posSec < trimStart) {
            await videoRef.current.setPositionAsync(trimStart * 1000);
          }
        }
        await videoRef.current.playAsync();
        setPlaying(true);
      }
    } catch {
      setPlaying(false);
    }
  };

  const handleVideoStatus = (status: any) => {
    if (!status?.isLoaded) return;
    const posSec = (status.positionMillis || 0) / 1000;
    if (status.durationMillis && !videoDurationRef.current) {
      setVideoDuration(status.durationMillis / 1000);
      setTrimEnd(Math.min(MAX_DURATION, status.durationMillis / 1000));
    }
    if (status.isPlaying && posSec >= trimEndRef.current) {
      videoRef.current?.pauseAsync().catch(() => {});
      videoRef.current
        ?.setPositionAsync(trimStartRef.current * 1000)
        .catch(() => {});
      setPlaying(false);
    }
  };

  /* ==================================================================
   * TIMELINE RESPONDER (direct responder system, not PanResponder)
   *
   * Why the responder system instead of PanResponder:
   *  - PanResponder inside ScrollView on Android has known issues where the
   *    ScrollView wins the horizontal gesture before PanResponder gets a shot.
   *  - Using `onStartShouldSetResponderCapture` on the timeline container
   *    intercepts the touch at the CAPTURE phase — before ScrollView sees it.
   *  - We detect which handle was touched based on touch X at grant time.
   *  - During drag, we disable the ScrollView via `scrollEnabled={false}`
   *    on state, plus a ref-based lock as backup.
   * ================================================================== */

  const ratioToPixel = (ratio: number): number => {
    const W = timelineWidthRef.current;
    if (W <= 0) return 0;
    // handle CENTER at HANDLE_HALF + ratio * (W - HANDLE_W)
    return HANDLE_HALF + ratio * (W - HANDLE_W);
  };

  const pixelToRatio = (px: number): number => {
    const W = timelineWidthRef.current;
    if (W <= 0) return 0;
    return Math.max(0, Math.min(1, (px - HANDLE_HALF) / (W - HANDLE_W)));
  };

  const seekPreview = (sec: number) => {
    videoRef.current?.setPositionAsync(sec * 1000).catch(() => {});
  };

  const onTimelineGrant = (evt: GestureResponderEvent) => {
    const W = timelineWidthRef.current;
    if (W <= 0 || videoDurationRef.current <= 0) return false;

    const touchX = evt.nativeEvent.locationX;

    // Determine which handle is closer to the touch
    const startPx = ratioToPixel(
      videoDurationRef.current > 0
        ? trimStartRef.current / videoDurationRef.current
        : 0,
    );
    const endPx = ratioToPixel(
      videoDurationRef.current > 0
        ? Math.min(1, trimEndRef.current / videoDurationRef.current)
        : 1,
    );

    const distToStart = Math.abs(touchX - startPx);
    const distToEnd = Math.abs(touchX - endPx);

    // If touch is close to one handle (within ~40px), grab that handle.
    // Otherwise grab the nearest.
    const GRAB_RADIUS = 44;
    let picked: "start" | "end" | null = null;
    if (distToStart <= GRAB_RADIUS && distToStart <= distToEnd) {
      picked = "start";
    } else if (distToEnd <= GRAB_RADIUS && distToEnd < distToStart) {
      picked = "end";
    } else if (distToStart < distToEnd) {
      picked = "start";
    } else {
      picked = "end";
    }

    dragHandleRef.current = picked;
    dragActiveRef.current = true;
    dragStartPageXRef.current = evt.nativeEvent.pageX;
    dragStartValueRef.current =
      picked === "start" ? trimStartRef.current : trimEndRef.current;

    setActiveHandle(picked);
    triggerLightHaptic();

    // Pause playback while editing
    if (playingRef.current) {
      videoRef.current?.pauseAsync().catch(() => {});
      setPlaying(false);
    }

    // Immediately jump the preview to the touched handle's position so
    // the user sees what they're editing.
    seekPreview(dragStartValueRef.current);

    return true;
  };

  const onTimelineMove = (evt: GestureResponderEvent) => {
    if (!dragActiveRef.current || !dragHandleRef.current) return;
    const W = timelineWidthRef.current;
    const dur = videoDurationRef.current;
    if (W <= 0 || dur <= 0) return;

    const pageX = evt.nativeEvent.pageX;
    const dx = pageX - dragStartPageXRef.current;
    const pxPerSec = (W - HANDLE_W) / dur;
    const deltaSec = dx / pxPerSec;

    if (dragHandleRef.current === "start") {
      const next = Math.max(
        0,
        Math.min(
          trimEndRef.current - MIN_TRIM_GAP,
          dragStartValueRef.current + deltaSec,
        ),
      );
      trimStartRef.current = next;
      setTrimStart(next);
      seekPreview(next);
    } else {
      const next = Math.max(
        trimStartRef.current + MIN_TRIM_GAP,
        Math.min(dur, dragStartValueRef.current + deltaSec),
      );
      trimEndRef.current = next;
      setTrimEnd(next);
      seekPreview(next);
    }
  };

  const onTimelineRelease = () => {
    if (!dragActiveRef.current) return;
    dragActiveRef.current = false;
    dragHandleRef.current = null;
    setActiveHandle(null);
  };

  const tags = SKILL_TAGS_BY_SPORT[sportType] || SKILL_TAGS_BY_SPORT.Other;
  const trimmedDuration = Math.max(0, trimEnd - trimStart);
  const overMax = trimmedDuration > MAX_DURATION;
  const tooShort = trimmedDuration < MIN_TRIM_GAP;
  const canPublish = Boolean(asset) && !overMax && !tooShort && !busy;

  const startRatio = videoDuration > 0 ? trimStart / videoDuration : 0;
  const endRatio = videoDuration > 0 ? Math.min(1, trimEnd / videoDuration) : 1;

  const startHandleLeft = ratioToPixel(startRatio);
  const endHandleLeft = ratioToPixel(endRatio);

  const selectionLeftPct = startRatio * 100;
  const selectionWidthPct = Math.max(0, (endRatio - startRatio) * 100);

  const isDragging = activeHandle !== null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <Pressable
        style={[
          styles.backdrop,
          { backgroundColor: colors.overlay || "rgba(2,6,23,0.65)" },
        ]}
        onPress={handleClose}
      >
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong || colors.border,
            },
          ]}
          onPress={() => {}}
        >
          <View style={styles.handleWrap}>
            <View
              style={[
                styles.handle,
                { backgroundColor: colors.borderStrong || colors.border },
              ]}
            />
          </View>

          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View
              style={[styles.iconBox, { backgroundColor: colors.brandSoft }]}
            >
              {mode === "drill" ? (
                <Sparkles size={18} color={colors.brand} />
              ) : (
                <Film size={18} color={colors.brand} />
              )}
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                style={[styles.title, { color: colors.text }]}
                numberOfLines={1}
              >
                {mode === "drill"
                  ? tr("Add Skill Drill", "स्किल ड्रिल जोड़ें")
                  : tr("Upload Skill Reel", "स्किल रील अपलोड करें")}
              </Text>
              <Text
                style={[styles.sub, { color: colors.muted }]}
                numberOfLines={1}
              >
                {tr(
                  `Short sports video · Max ${MAX_DURATION}s`,
                  `छोटा खेल वीडियो · अधिकतम ${MAX_DURATION} सेकंड`,
                )}
              </Text>
            </View>
            <Pressable
              onPress={handleClose}
              style={[
                styles.closeBtn,
                { backgroundColor: colors.surfaceMuted },
              ]}
              hitSlop={10}
              accessibilityLabel="Close"
            >
              <X size={18} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            scrollEnabled={!isDragging}
          >
            {asset ? (
              <View style={styles.videoSection}>
                <View
                  style={[
                    styles.previewWrap,
                    { backgroundColor: colors.black || "#000" },
                  ]}
                >
                  <Video
                    ref={videoRef}
                    source={{ uri: asset.uri }}
                    style={styles.preview}
                    resizeMode={ResizeMode.CONTAIN}
                    shouldPlay={false}
                    isMuted={false}
                    onPlaybackStatusUpdate={handleVideoStatus}
                  />
                  <Pressable
                    onPress={() => void togglePlay()}
                    style={styles.playOverlay}
                    accessibilityLabel={
                      playing ? "Pause preview" : "Play preview"
                    }
                  >
                    <View
                      style={[
                        styles.playCircle,
                        { backgroundColor: colors.brand },
                      ]}
                    >
                      {playing ? (
                        <Pause size={22} color="#FFFFFF" fill="#FFFFFF" />
                      ) : (
                        <Play size={22} color="#FFFFFF" fill="#FFFFFF" />
                      )}
                    </View>
                  </Pressable>
                  <View style={styles.durationBadge}>
                    <VideoIcon size={11} color="#FFFFFF" />
                    <Text style={styles.durationText}>
                      {Math.round(trimmedDuration)}s
                      {overMax ? ` · max ${MAX_DURATION}s` : ""}
                    </Text>
                  </View>
                </View>

                {/* ============== TRIM TIMELINE ============== */}
                <View style={styles.trimWrap}>
                  <View style={styles.trimHeaderRow}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <Scissors size={14} color={colors.brand} />
                      <Text style={[styles.trimLabel, { color: colors.text }]}>
                        {tr("Trim clip", "क्लिप ट्रिम करें")}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.trimValue,
                        { color: overMax ? danger : colors.muted },
                      ]}
                    >
                      {formatTime(trimStart)} – {formatTime(trimEnd)}
                    </Text>
                  </View>

                  {/* Timeline container — captures all touches here */}
                  <View
                    style={styles.timelineContainer}
                    onLayout={(e) => {
                      const w = e.nativeEvent.layout.width || 0;
                      timelineWidthRef.current = w;
                      setTimelineW(w);
                    }}
                    onStartShouldSetResponderCapture={() => true}
                    onMoveShouldSetResponderCapture={() => true}
                    onResponderGrant={onTimelineGrant}
                    onResponderMove={onTimelineMove}
                    onResponderRelease={onTimelineRelease}
                    onResponderTerminate={onTimelineRelease}
                    onResponderTerminationRequest={() => false}
                  >
                    {/* Visual track (inset by HANDLE_HALF each side) */}
                    <View
                      pointerEvents="none"
                      style={[
                        styles.timelineTrack,
                        { left: HANDLE_HALF, right: HANDLE_HALF },
                      ]}
                    >
                      <View
                        style={[
                          styles.timelineSelection,
                          {
                            left: `${selectionLeftPct}%`,
                            width: `${selectionWidthPct}%`,
                            borderColor: colors.brand,
                            backgroundColor: `${colors.brand}25`,
                          },
                        ]}
                      />
                    </View>

                    {/* Start handle — pointerEvents none so container handles touch */}
                    <View
                      pointerEvents="none"
                      style={[
                        styles.timelineHandle,
                        {
                          left: startHandleLeft - HANDLE_HALF,
                          backgroundColor: colors.brand,
                          transform: [
                            { scale: activeHandle === "start" ? 1.18 : 1 },
                          ],
                        },
                      ]}
                    >
                      <View style={styles.handleGrip} />
                    </View>

                    {/* End handle */}
                    <View
                      pointerEvents="none"
                      style={[
                        styles.timelineHandle,
                        {
                          left: endHandleLeft - HANDLE_HALF,
                          backgroundColor: colors.brand,
                          transform: [
                            { scale: activeHandle === "end" ? 1.18 : 1 },
                          ],
                        },
                      ]}
                    >
                      <View style={styles.handleGrip} />
                    </View>
                  </View>

                  <View style={styles.trimHintRow}>
                    <Text style={[styles.trimHint, { color: colors.muted }]}>
                      {tr(
                        "Drag handles to trim · live preview updates",
                        "ट्रिम करने के लिए हैंडल खींचें · लाइव प्रीव्यू",
                      )}
                    </Text>
                    <Text
                      style={[
                        styles.trimValue,
                        { color: overMax || tooShort ? danger : ok },
                      ]}
                    >
                      {trimmedDuration.toFixed(1)}s
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.fileCard,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <VideoIcon size={18} color={colors.brand} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={[styles.fileName, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {asset.name || "selected-reel.mp4"}
                    </Text>
                    <Text style={[styles.fileMeta, { color: colors.muted }]}>
                      {videoDuration > 0
                        ? `${Math.round(videoDuration)}s · ${
                            asset.mimeType || "video"
                          }`
                        : asset.mimeType || "video"}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      void pickVideo("library");
                    }}
                    disabled={busy}
                    style={[
                      styles.replaceBtn,
                      {
                        backgroundColor: colors.brandSoft,
                        borderColor: colors.brandBorder || colors.brand,
                      },
                    ]}
                    hitSlop={6}
                    accessibilityLabel="Choose different video"
                  >
                    <RefreshCw size={13} color={colors.brand} />
                    <Text
                      style={[styles.replaceBtnText, { color: colors.brand }]}
                    >
                      {tr("Change", "बदलें")}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.pickerEmpty}>
                <View
                  style={[
                    styles.pickerEmptyIcon,
                    { backgroundColor: colors.brandSoft },
                  ]}
                >
                  <Upload size={28} color={colors.brand} />
                </View>
                <Text style={[styles.pickerEmptyTitle, { color: colors.text }]}>
                  {tr(
                    "Choose a video to get started",
                    "शुरू करने के लिए वीडियो चुनें",
                  )}
                </Text>
                <Text style={[styles.pickerEmptySub, { color: colors.muted }]}>
                  {tr(
                    "Pick from your gallery or record a new one. Max 60 seconds.",
                    "गैलरी से चुनें या नया रिकॉर्ड करें। अधिकतम 60 सेकंड।",
                  )}
                </Text>
                <View style={styles.pickerRow}>
                  <Pressable
                    onPress={() => void pickVideo("library")}
                    disabled={busy}
                    style={({ pressed }) => [
                      styles.pickBtn,
                      {
                        backgroundColor: colors.brandSoft,
                        borderColor: colors.brandBorder || colors.brand,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <Upload size={18} color={colors.brand} />
                    <Text style={[styles.pickBtnText, { color: colors.brand }]}>
                      {tr("Pick Video", "वीडियो चुनें")}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void pickVideo("camera")}
                    disabled={busy}
                    style={({ pressed }) => [
                      styles.pickBtn,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.border,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <Camera size={18} color={colors.text} />
                    <Text style={[styles.pickBtnText, { color: colors.text }]}>
                      {tr("Record", "रिकॉर्ड करें")}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* Sport */}
            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.muted }]}>
                {tr("Sport", "खेल")}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
                scrollEnabled={!isDragging}
              >
                {SPORTS.map((sp) => {
                  const active = sportType === sp;
                  return (
                    <Pressable
                      key={sp}
                      onPress={() => {
                        triggerLightHaptic();
                        setSportType(sp);
                        setSkillTag("");
                      }}
                      style={({ pressed }) => [
                        styles.chip,
                        {
                          backgroundColor: active
                            ? colors.brand
                            : colors.surfaceMuted,
                          borderColor: active ? colors.brand : colors.border,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? "#FFFFFF" : colors.text },
                        ]}
                      >
                        {sp}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Skill tag */}
            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.muted }]}>
                {tr("Skill / Drill Tag", "स्किल / ड्रिल टैग")}
              </Text>
              <View style={styles.wrapRow}>
                {tags.map((tg) => {
                  const active = skillTag === tg;
                  return (
                    <Pressable
                      key={tg}
                      onPress={() => {
                        triggerLightHaptic();
                        setSkillTag(active ? "" : tg);
                      }}
                      style={({ pressed }) => [
                        styles.chip,
                        {
                          backgroundColor: active
                            ? colors.brandSoft
                            : colors.surfaceMuted,
                          borderColor: active ? colors.brand : colors.border,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? colors.brand : colors.text },
                        ]}
                      >
                        #{tg}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Caption */}
            <View style={styles.field}>
              <View style={styles.fieldLabelRow}>
                <Text style={[styles.fieldLabel, { color: colors.muted }]}>
                  {tr("Caption", "कैप्शन")}
                </Text>
                <Text
                  style={[
                    styles.charCount,
                    {
                      color: caption.length > 450 ? danger : colors.muted,
                    },
                  ]}
                >
                  {caption.length}/500
                </Text>
              </View>
              <TextInput
                value={caption}
                onChangeText={setCaption}
                placeholder={tr(
                  "Describe this skill, drill or match moment...",
                  "इस स्किल, ड्रिल या मैच पल का वर्णन करें...",
                )}
                placeholderTextColor={colors.muted}
                multiline
                maxLength={500}
                editable={!busy}
                style={[
                  styles.textarea,
                  {
                    backgroundColor: colors.inputBg || colors.bg,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>

            {error ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: dangerSoft,
                    borderColor: `${danger}50`,
                  },
                ]}
              >
                <AlertCircle size={16} color={danger} />
                <Text style={[styles.errorText, { color: danger }]}>
                  {error}
                </Text>
              </View>
            ) : null}
          </ScrollView>

          <View
            style={[
              styles.footer,
              {
                borderTopColor: colors.border,
                backgroundColor: colors.surface,
              },
            ]}
          >
            <Pressable
              onPress={() => void handlePublish()}
              disabled={!canPublish}
              style={({ pressed }) => [
                styles.publishBtn,
                {
                  backgroundColor: colors.brand,
                  opacity: !canPublish ? 0.45 : pressed ? 0.9 : 1,
                },
              ]}
              accessibilityLabel="Publish reel"
            >
              {busy ? (
                <>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.publishText}>
                    {tr("Uploading…", "अपलोड हो रहा है…")}
                  </Text>
                </>
              ) : (
                <>
                  <Check size={17} color="#FFFFFF" strokeWidth={2.6} />
                  <Text style={styles.publishText}>
                    {tr("Publish Reel", "रील प्रकाशित करें")}
                    {asset && trimmedDuration > 0
                      ? ` · ${Math.round(trimmedDuration)}s`
                      : ""}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function formatTime(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    maxHeight: "94%",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    overflow: "hidden",
  },
  handleWrap: { alignItems: "center", paddingTop: 10, paddingBottom: 4 },
  handle: { width: 46, height: 5, borderRadius: 3 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  title: { fontSize: 16.5, fontWeight: "800", letterSpacing: 0.1 },
  sub: { fontSize: 11.5, marginTop: 2 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  body: { padding: 16, gap: 16, paddingBottom: 20 },
  videoSection: { gap: 12 },

  previewWrap: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 16,
    overflow: "hidden",
    position: "relative",
  },
  preview: { width: "100%", height: "100%" },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  playCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  durationBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    backgroundColor: "rgba(2,6,23,0.72)",
  },
  durationText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },

  trimWrap: { gap: 10 },
  trimHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  trimLabel: { fontSize: 13.5, fontWeight: "800" },
  trimValue: {
    fontSize: 12.5,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },

  /**
   * Timeline container is a fixed-height row that receives ALL touches.
   * Handles and selection render inside with `pointerEvents="none"` so they
   * don't compete — the container's responder system handles the drag.
   */
  timelineContainer: {
    height: 52,
    position: "relative",
    justifyContent: "center",
  },
  timelineTrack: {
    position: "absolute",
    height: 36,
    borderRadius: 8,
    backgroundColor: "rgba(148,163,184,0.22)",
    overflow: "hidden",
  },
  timelineSelection: {
    position: "absolute",
    top: 0,
    bottom: 0,
    borderRadius: 6,
    borderWidth: 2,
  },
  timelineHandle: {
    position: "absolute",
    top: 2,
    width: HANDLE_W,
    height: 48,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6,
  },
  handleGrip: {
    width: 3,
    height: 18,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.92)",
  },

  trimHintRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  trimHint: { fontSize: 11.5, flex: 1 },

  fileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  fileName: { fontSize: 13, fontWeight: "700" },
  fileMeta: { fontSize: 11.5, marginTop: 1 },
  replaceBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    flexShrink: 0,
  },
  replaceBtnText: { fontSize: 11.5, fontWeight: "800" },

  pickerEmpty: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  pickerEmptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  pickerEmptyTitle: { fontSize: 15, fontWeight: "800", textAlign: "center" },
  pickerEmptySub: {
    fontSize: 12.5,
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: 12,
  },
  pickerRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
    marginTop: 8,
  },
  pickBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  pickBtnText: { fontSize: 13.5, fontWeight: "700" },

  field: { gap: 8 },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  fieldLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  charCount: {
    fontSize: 11,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  chipRow: { gap: 8, paddingVertical: 2 },
  wrapRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: { fontSize: 12.5, fontWeight: "700" },
  textarea: {
    minHeight: 92,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 13.5,
    lineHeight: 19,
    textAlignVertical: "top",
  },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: "600",
    flex: 1,
    lineHeight: 17,
  },

  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  publishBtn: {
    height: 50,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  publishText: {
    color: "#FFFFFF",
    fontSize: 14.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
});

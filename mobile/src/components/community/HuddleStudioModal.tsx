import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSingleActiveForm } from "../../utils/formManager";
import { Audio, ResizeMode, Video } from "expo-av";
import {
  AlertCircle,
  ArrowLeft,
  AtSign,
  Bookmark,
  Camera,
  Check,
  Eye,
  EyeOff,
  Globe,
  ImagePlus,
  Link2,
  Lock,
  Mic,
  Minus,
  Music,
  Pause,
  Pencil,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Scissors,
  Settings,
  Shapes,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Square,
  Star,
  Trash2,
  Type,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react-native";
import {
  MAX_SHORT_VIDEO_SECONDS,
  captureMediaWithCamera,
  pickMediaFromLibrary,
  trimVideoViaServer,
} from "../../utils/mediaPicker";
import {
  COMMUNITY_SPORT_OPTIONS,
  communityApi,
  type HuddleItem,
  type HuddleMentionEntity,
  type HuddleStickerItem,
  type StoryAudienceSetting,
} from "../../services/communityApi";
import { teamsApi, type MyTeamItem } from "../../services/teamsApi";
import {
  HuddleStickersModal,
  type HuddleStickerDrawerTab,
} from "./HuddleStickersModal";
import { VideoTrimmerModal } from "./VideoTrimmerModal";
import { TeamAvatar } from "../home/TeamAvatar";
import {
  HuddleTextEditOverlay,
  getStoryFontTextStyle,
  type StoryFontStyle,
  type StoryTextAlign,
  type StoryTextBgStyle,
} from "./HuddleTextEditOverlay";
import {
  deleteHuddleDraft,
  loadHuddleDrafts,
  saveHuddleDraft,
  type SavedHuddleDraft,
  type SavedHuddleDraftTextLayer,
} from "../../utils/huddleDrafts";
import { extractApiError, resolveApiMediaUrl } from "../../api/client";
import { useLanguage } from "../../context/LanguageContext";
import { useTheme } from "../../context/ThemeContext";
import { useStorySettings } from "../../context/StorySettingsContext";
import StorySettingsScreen from "../../../app/story-settings";
import { scrollTabIntoSmartView } from "../../utils/smartTabScroll";
import { triggerLightHaptic } from "../../utils/haptics";

/* ═══════════════════════════════════════════════════════════════
 * TYPES
 * ═══════════════════════════════════════════════════════════════ */
type StudioPhase = "pick" | "compose";
type ActiveSheet = "none" | "adjust" | "effects";
type PresetTab = "effects" | "filters";
type MediaShapeKey = "rounded" | "rect" | "circle" | "pill";

type StoryAdjustKey =
  | "brightness"
  | "contrast"
  | "saturation"
  | "temperature"
  | "highlights"
  | "shadows"
  | "sharpness"
  | "fade"
  | "vignette";
type StoryAdjustValues = Record<StoryAdjustKey, number>;

interface CanvasTextLayer {
  id: string;
  text: string;
  color: string;
  fontStyle: StoryFontStyle;
  bgStyle: StoryTextBgStyle;
  align: StoryTextAlign;
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

interface EditorSnapshot {
  zoomScale: number;
  panOffset: { x: number; y: number };
  rotation: number;
  mediaShape: MediaShapeKey;
  filterKey: string;
  effectKey: string;
  adjust: StoryAdjustValues;
  textLayers: CanvasTextLayer[];
}

export interface PickedStoryMedia {
  uri: string;
  name?: string;
  mimeType?: string;
  mediaType: "image" | "video";
  durationSeconds?: number | null;
}

/* ═══════════════════════════════════════════════════════════════
 * CONSTANTS
 * ═══════════════════════════════════════════════════════════════ */
const STUDIO = {
  bg: "#05070D",
  surface: "#0D1322",
  surfaceElevated: "#111827",
  brand: "#FF6B00",
  brandSoft: "rgba(255,107,0,0.16)",
  brandBorder: "rgba(255,107,0,0.45)",
  brandLight: "#FF8C33",
  brandBright: "#FF9A4D",
  sky: "#38BDF8",
  skySoft: "rgba(56,189,248,0.24)",
  danger: "#EF4444",
  dangerSoft: "rgba(239,68,68,0.9)",
  text: "#FFFFFF",
  textDim: "rgba(226,232,240,0.72)",
  textMuted: "rgba(255,255,255,0.58)",
  border: "rgba(255,255,255,0.14)",
  borderStrong: "rgba(255,255,255,0.24)",
  glassBg: "rgba(0,0,0,0.38)",
  glassBgActive: "rgba(255,107,0,0.48)",
} as const;

const DEFAULT_ADJUST: StoryAdjustValues = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  highlights: 0,
  shadows: 0,
  sharpness: 0,
  fade: 0,
  vignette: 0,
};

const ADJUST_ITEMS: Array<{
  key: StoryAdjustKey;
  label: string;
  min: number;
  max: number;
}> = [
  { key: "brightness", label: "Brightness", min: -50, max: 50 },
  { key: "contrast", label: "Contrast", min: -50, max: 50 },
  { key: "saturation", label: "Saturation", min: -100, max: 100 },
  { key: "temperature", label: "Temperature", min: -50, max: 50 },
  { key: "highlights", label: "Highlights", min: -50, max: 50 },
  { key: "shadows", label: "Shadows", min: -50, max: 50 },
  { key: "sharpness", label: "Sharpness", min: 0, max: 60 },
  { key: "fade", label: "Fade", min: 0, max: 50 },
  { key: "vignette", label: "Vignette", min: 0, max: 80 },
];

const RULER_TICKS = Array.from({ length: 33 }, (_, i) => i);

const FILTER_PRESETS: Array<{ key: string; label: string; tint: string }> = [
  { key: "normal", label: "Normal", tint: "transparent" },
  { key: "vibrant", label: "Vibrant", tint: "rgba(255,107,0,0.12)" },
  { key: "warm", label: "Warm", tint: "rgba(245,158,11,0.22)" },
  { key: "cool", label: "Cool", tint: "rgba(56,189,248,0.20)" },
  { key: "cinema", label: "Cinema", tint: "rgba(15,23,42,0.26)" },
  { key: "golden", label: "Golden", tint: "rgba(251,191,36,0.24)" },
  { key: "crisp", label: "Crisp", tint: "rgba(255,255,255,0.12)" },
  { key: "fade", label: "Soft Fade", tint: "rgba(226,232,240,0.24)" },
  { key: "bw", label: "B&W", tint: "rgba(15,23,42,0.48)" },
  { key: "noir", label: "Noir", tint: "rgba(0,0,0,0.58)" },
];

const EFFECT_PRESETS: Array<{ key: string; label: string; tint: string }> = [
  { key: "none", label: "None", tint: "transparent" },
  { key: "glow", label: "Soft Glow", tint: "rgba(255,255,255,0.18)" },
  { key: "golden", label: "Golden", tint: "rgba(255,145,0,0.22)" },
  { key: "midnight", label: "Floodlight", tint: "rgba(56,189,248,0.22)" },
  { key: "retro", label: "Film", tint: "rgba(180,130,70,0.22)" },
  { key: "sunset", label: "Arena Sunset", tint: "rgba(168,85,247,0.22)" },
  { key: "bloom", label: "Bloom", tint: "rgba(255,255,255,0.24)" },
  { key: "noir", label: "Noir", tint: "rgba(0,0,0,0.38)" },
];

const TEXT_BG_STYLES: Array<{
  key: string;
  label: string;
  color: string;
  accent: string;
}> = [
  { key: "ember", label: "Maidan Ember", color: "#EA580C", accent: "#F59E0B" },
  {
    key: "navy",
    label: "Floodlight Navy",
    color: "#0F172A",
    accent: "#0369A1",
  },
  { key: "turf", label: "Turf Emerald", color: "#047857", accent: "#14B8A6" },
  { key: "plum", label: "Arena Dusk", color: "#86198F", accent: "#BE123C" },
];

const MEDIA_SHAPE_CYCLE: MediaShapeKey[] = [
  "rounded",
  "rect",
  "circle",
  "pill",
];
const MEDIA_SHAPE_LABELS: Record<MediaShapeKey, string> = {
  rounded: "Rounded",
  rect: "Square",
  circle: "Circle",
  pill: "Pill",
};

/* ═══════════════════════════════════════════════════════════════
 * HELPERS
 * ═══════════════════════════════════════════════════════════════ */
function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function parseSavedAdjust(raw?: Record<string, number>): StoryAdjustValues {
  if (!raw) return { ...DEFAULT_ADJUST };
  return {
    brightness: Number(raw.brightness || 0),
    contrast: Number(raw.contrast || 0),
    saturation: Number(raw.saturation || 0),
    temperature: Number(raw.temperature || 0),
    highlights: Number(raw.highlights || 0),
    shadows: Number(raw.shadows || 0),
    sharpness: Number(raw.sharpness || 0),
    fade: Number(raw.fade || 0),
    vignette: Number(raw.vignette || 0),
  };
}

function getTextBgColor(key: string) {
  return (
    TEXT_BG_STYLES.find((b) => b.key === key) ||
    (key === "orange"
      ? TEXT_BG_STYLES[0]
      : key === "slate"
      ? TEXT_BG_STYLES[1]
      : key === "emerald"
      ? TEXT_BG_STYLES[2]
      : TEXT_BG_STYLES[0])
  );
}

/* ═══════════════════════════════════════════════════════════════
 * 33-TICK RULER SLIDER
 * ═══════════════════════════════════════════════════════════════ */
function AdjustRulerSlider({
  min,
  max,
  value,
  onStart,
  onChange,
  onEnd,
}: {
  min: number;
  max: number;
  value: number;
  onStart: () => void;
  onChange: (nextVal: number) => void;
  onEnd: () => void;
}) {
  const trackWidthRef = useRef(220);
  const startValRef = useRef(value);
  const minRef = useRef(min);
  const maxRef = useRef(max);
  const onStartRef = useRef(onStart);
  const onChangeRef = useRef(onChange);
  const onEndRef = useRef(onEnd);

  minRef.current = min;
  maxRef.current = max;
  onStartRef.current = onStart;
  onChangeRef.current = onChange;
  onEndRef.current = onEnd;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        triggerLightHaptic();
        onStartRef.current();
        const width = Math.max(80, trackWidthRef.current);
        const relX = clamp(evt.nativeEvent.locationX / width, 0, 1);
        const mapped = Math.round(
          minRef.current + relX * (maxRef.current - minRef.current),
        );
        startValRef.current = mapped;
        onChangeRef.current(mapped);
      },
      onPanResponderMove: (_, gs) => {
        const width = Math.max(80, trackWidthRef.current);
        const span = maxRef.current - minRef.current;
        const deltaVal = (gs.dx / width) * span;
        const nextVal = Math.round(
          clamp(startValRef.current + deltaVal, minRef.current, maxRef.current),
        );
        onChangeRef.current(nextVal);
      },
      onPanResponderRelease: () => onEndRef.current(),
      onPanResponderTerminate: () => onEndRef.current(),
    }),
  ).current;

  const span = Math.max(1, max - min);
  const valPct = ((value - min) / span) * 100;
  const zeroPct = min < 0 ? ((0 - min) / span) * 100 : 0;
  const fillLeft = Math.min(valPct, zeroPct);
  const fillWidth = Math.abs(valPct - zeroPct);
  const centerTickIdx = min < 0 ? 16 : 0;

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => {
        trackWidthRef.current = Math.max(80, e.nativeEvent.layout.width);
      }}
      {...panResponder.panHandlers}
      style={styles.rulerTrack}
    >
      <View pointerEvents="none" style={styles.rulerTicksRow}>
        {RULER_TICKS.map((t) => (
          <View
            key={t}
            style={[
              styles.rulerTick,
              t === centerTickIdx
                ? styles.rulerTickCenter
                : t % 4 === 0
                ? styles.rulerTickMajor
                : styles.rulerTickMinor,
            ]}
          />
        ))}
      </View>
      <View
        pointerEvents="none"
        style={[
          styles.rulerFill,
          { left: `${fillLeft}%`, width: `${fillWidth}%` },
        ]}
      />
      <View
        pointerEvents="none"
        style={[styles.rulerThumb, { left: `${valPct}%` }]}
      />
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * DRAGGABLE TEXT LAYER
 * ═══════════════════════════════════════════════════════════════ */
function DraggableTextLayer({
  layer,
  selected,
  stageWidth,
  stageHeight,
  onSelect,
  onEdit,
  onMoveStart,
  onMoveEnd,
  onTrashHover,
  onDelete,
}: {
  layer: CanvasTextLayer;
  selected: boolean;
  stageWidth: number;
  stageHeight: number;
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
  onMoveStart: () => void;
  onMoveEnd: (id: string, x: number, y: number) => void;
  onTrashHover: (active: boolean, overTrash: boolean) => void;
  onDelete: (id: string) => void;
}) {
  const [livePos, setLivePos] = useState<{ x: number; y: number } | null>(null);
  const layerRef = useRef(layer);
  const stageRef = useRef({ width: stageWidth, height: stageHeight });
  const startPosRef = useRef({ x: layer.x, y: layer.y });
  const movedRef = useRef(false);
  const lastTapRef = useRef(0);
  const overTrashRef = useRef(false);

  layerRef.current = layer;
  stageRef.current = {
    width: Math.max(120, stageWidth),
    height: Math.max(200, stageHeight),
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > 3 || Math.abs(gs.dy) > 3,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        startPosRef.current = { x: layerRef.current.x, y: layerRef.current.y };
        movedRef.current = false;
        overTrashRef.current = false;
        onSelect(layerRef.current.id);
      },
      onPanResponderMove: (_, gs) => {
        if (!movedRef.current && (Math.abs(gs.dx) > 5 || Math.abs(gs.dy) > 5)) {
          movedRef.current = true;
          onMoveStart();
        }
        if (!movedRef.current) return;
        const nx = clamp(
          startPosRef.current.x + (gs.dx / stageRef.current.width) * 100,
          6,
          94,
        );
        const ny = clamp(
          startPosRef.current.y + (gs.dy / stageRef.current.height) * 100,
          8,
          92,
        );
        const isOver = ny > 81;
        overTrashRef.current = isOver;
        onTrashHover(true, isOver);
        setLivePos({ x: nx, y: ny });
      },
      onPanResponderRelease: (_, gs) => {
        const currentId = layerRef.current.id;
        onTrashHover(false, false);
        if (!movedRef.current) {
          setLivePos(null);
          const now = Date.now();
          if (now - lastTapRef.current < 340) onEdit(currentId);
          lastTapRef.current = now;
          return;
        }
        const nx = clamp(
          startPosRef.current.x + (gs.dx / stageRef.current.width) * 100,
          6,
          94,
        );
        const ny = clamp(
          startPosRef.current.y + (gs.dy / stageRef.current.height) * 100,
          8,
          92,
        );
        setLivePos(null);
        if (overTrashRef.current || ny > 81) {
          triggerLightHaptic();
          onDelete(currentId);
        } else {
          onMoveEnd(currentId, nx, ny);
        }
      },
      onPanResponderTerminate: () => {
        onTrashHover(false, false);
        setLivePos(null);
      },
    }),
  ).current;

  const displayX = livePos ? livePos.x : layer.x;
  const displayY = livePos ? livePos.y : layer.y;
  const fontMeta = getStoryFontTextStyle(layer.fontStyle);
  const textColor = layer.bgStyle === "warm" ? "#FFFFFF" : layer.color;

  return (
    <View
      {...panResponder.panHandlers}
      style={[
        styles.canvasLayerPos,
        {
          left: `${displayX}%`,
          top: `${displayY}%`,
          transform: [
            { translateX: -120 },
            { translateY: -26 },
            { scale: layer.scale },
            { rotate: `${layer.rotation}deg` },
          ],
          width: 240,
          alignItems:
            layer.align === "left"
              ? "flex-start"
              : layer.align === "right"
              ? "flex-end"
              : "center",
        },
      ]}
    >
      <View
        style={[
          styles.canvasLayerBubble,
          layer.bgStyle === "solid" && styles.layerBgSolid,
          layer.bgStyle === "translucent" && styles.layerBgGlass,
          layer.bgStyle === "warm" && styles.layerBgWarm,
          selected && styles.layerSelectedRing,
        ]}
      >
        <Text
          style={[
            styles.canvasLayerText,
            fontMeta,
            {
              color: textColor,
              textAlign: layer.align,
              textShadowColor:
                layer.bgStyle === "neon"
                  ? layer.color === "#0F172A"
                    ? STUDIO.brand
                    : layer.color
                  : layer.bgStyle === "none"
                  ? "rgba(0,0,0,0.78)"
                  : "transparent",
              textShadowOffset: {
                width: 0,
                height: layer.bgStyle === "neon" ? 0 : 2,
              },
              textShadowRadius:
                layer.bgStyle === "neon"
                  ? 14
                  : layer.bgStyle === "none"
                  ? 10
                  : 0,
            },
          ]}
        >
          {layer.text}
        </Text>
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * MAIN COMPONENT
 * ═══════════════════════════════════════════════════════════════ */
export interface HuddleReshareSource {
  huddleId?: string;
  postId?: string;
  mediaType: "image" | "video" | "text";
  mediaUrl: string;
  thumbnailUrl?: string;
  durationSeconds?: number | null;
  textCard?: { text: string; bgStyle: string } | null;
  caption?: string;
  sportType?: string;
  creatorUserId: string;
  creatorName: string;
  creatorUsername: string;
  creatorAvatarUrl?: string;
}

export function HuddleStudioModal({
  open,
  initialMode = "pick",
  reshareSource = null,
  onClose,
  onCreated,
}: {
  open: boolean;
  initialMode?: "pick" | "text";
  reshareSource?: HuddleReshareSource | null;
  onClose: () => void;
  onCreated: (huddle: HuddleItem) => void;
}) {
  const insets = useSafeAreaInsets();
  const { tr } = useLanguage();
  const { settings: storySettings } = useStorySettings();
  useSingleActiveForm("huddle-studio", open, onClose);

  const [phase, setPhase] = useState<StudioPhase>("pick");
  const [mode, setMode] = useState<"media" | "text">("media");
  const [picked, setPicked] = useState<PickedStoryMedia | null>(null);
  const [textCardBody, setTextCardBody] = useState("");
  const [textBgKey, setTextBgKey] = useState("ember");

  const [stageSize, setStageSize] = useState({ width: 380, height: 620 });
  const [zoomScale, setZoomScale] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const [mediaShape, setMediaShape] = useState<MediaShapeKey>("rounded");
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

  const [filterKey, setFilterKey] = useState("normal");
  const [effectKey, setEffectKey] = useState("none");
  const [adjustKey, setAdjustKey] = useState<StoryAdjustKey>("brightness");
  const [adjust, setAdjust] = useState<StoryAdjustValues>({
    ...DEFAULT_ADJUST,
  });
  const [isAdjustDragging, setIsAdjustDragging] = useState(false);

  const [activeSheet, setActiveSheet] = useState<ActiveSheet>("none");
  const [presetTab, setPresetTab] = useState<PresetTab>("effects");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mentionedListOpen, setMentionedListOpen] = useState(false);
  const [hideMentionsForOthers, setHideMentionsForOthers] = useState(false);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);

  const adjustScrollRef = useRef<ScrollView | null>(null);
  const adjustViewportRef = useRef(0);
  const adjustContentRef = useRef(0);
  const adjustLayoutsRef = useRef<Record<string, { x: number; width: number }>>(
    {},
  );
  const presetScrollRef = useRef<ScrollView | null>(null);
  const presetViewportRef = useRef(0);
  const presetContentRef = useRef(0);
  const presetLayoutsRef = useRef<Record<string, { x: number; width: number }>>(
    {},
  );

  const [textLayers, setTextLayers] = useState<CanvasTextLayer[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [textEditOpen, setTextEditOpen] = useState(false);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [textDraftValue, setTextDraftValue] = useState("");
  const [textDraftColor, setTextDraftColor] = useState("#FFFFFF");
  const [textDraftFont, setTextDraftFont] = useState<StoryFontStyle>("classic");
  const [textDraftBg, setTextDraftBg] = useState<StoryTextBgStyle>("none");
  const [textDraftAlign, setTextDraftAlign] =
    useState<StoryTextAlign>("center");
  const [trashState, setTrashState] = useState({
    active: false,
    overTrash: false,
  });

  const [stickersOpen, setStickersOpen] = useState(false);
  const [stickersInitialTab, setStickersInitialTab] =
    useState<HuddleStickerDrawerTab>("mentions");
  const [entityMentions, setEntityMentions] = useState<HuddleMentionEntity[]>(
    [],
  );
  const [interactiveStickers, setInteractiveStickers] = useState<
    HuddleStickerItem[]
  >([]);
  const [trimmerOpen, setTrimmerOpen] = useState(false);
  const [trimRange, setTrimRange] = useState<{
    startSeconds: number;
    endSeconds: number;
    durationSeconds: number;
  } | null>(null);

  const [historyPast, setHistoryPast] = useState<EditorSnapshot[]>([]);
  const [historyFuture, setHistoryFuture] = useState<EditorSnapshot[]>([]);

  const { colors, isDark } = useTheme();
  const [drafts, setDrafts] = useState<SavedHuddleDraft[]>([]);
  const [draftsViewOpen, setDraftsViewOpen] = useState(false);
  const [storySettingsOpen, setStorySettingsOpen] = useState(false);

  const [caption, setCaption] = useState("");
  const [sport, setSport] = useState("Cricket");
  const [privacy, setPrivacy] = useState<StoryAudienceSetting>(
    storySettings.defaultAudience || "public",
  );
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [myTeams, setMyTeams] = useState<MyTeamItem[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Video audio mute/unmute + user voiceover recording (independent of Music button)
  const [muteOriginalAudio, setMuteOriginalAudio] = useState(false);
  const [customAudio, setCustomAudio] = useState<{
    uri: string;
    name: string;
    mimeType: string;
    durationSeconds: number;
  } | null>(null);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [recordElapsedSec, setRecordElapsedSec] = useState(0);
  const [isPreviewingAudio, setIsPreviewingAudio] = useState(false);
  const [audioControlsOpen, setAudioControlsOpen] = useState(false);
  const audioRecordingRef = useRef<Audio.Recording | null>(null);
  const audioRecordStartMsRef = useRef<number>(0);
  const audioRecordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const previewSoundRef = useRef<Audio.Sound | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const unloadPreviewSound = useCallback(async () => {
    const s = previewSoundRef.current;
    previewSoundRef.current = null;
    setIsPreviewingAudio(false);
    if (s) {
      await s.stopAsync().catch(() => {});
      await s.unloadAsync().catch(() => {});
    }
  }, []);

  const discardCustomAudio = useCallback(
    async (closePanel = true) => {
      if (audioRecordTimerRef.current) {
        clearInterval(audioRecordTimerRef.current);
        audioRecordTimerRef.current = null;
      }
      await unloadPreviewSound();
      if (audioRecordingRef.current) {
        const rec = audioRecordingRef.current;
        audioRecordingRef.current = null;
        await rec.stopAndUnloadAsync().catch(() => {});
      }
      setIsRecordingAudio(false);
      setRecordElapsedSec(0);
      setCustomAudio(null);
      if (closePanel) setAudioControlsOpen(false);
    },
    [unloadPreviewSound],
  );

  const toggleAudioPreviewPlayback = useCallback(async () => {
    if (!customAudio?.uri) return;
    try {
      if (isPreviewingAudio && previewSoundRef.current) {
        await previewSoundRef.current.pauseAsync().catch(() => {});
        setIsPreviewingAudio(false);
        return;
      }
      if (previewSoundRef.current) {
        const st = await previewSoundRef.current.getStatusAsync().catch(() => null);
        if (st && st.isLoaded) {
          if (st.positionMillis >= (st.durationMillis || 1) - 120) {
            await previewSoundRef.current.setPositionAsync(0).catch(() => {});
          }
          await previewSoundRef.current.playAsync().catch(() => {});
          setIsPreviewingAudio(true);
          return;
        }
        await unloadPreviewSound();
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      }).catch(() => {});
      const { sound } = await Audio.Sound.createAsync(
        { uri: customAudio.uri },
        { shouldPlay: true },
        (status) => {
          if (status.isLoaded && status.didJustFinish) {
            setIsPreviewingAudio(false);
          }
        },
      );
      previewSoundRef.current = sound;
      setIsPreviewingAudio(true);
    } catch {
      setIsPreviewingAudio(false);
      showToast("Could not preview audio");
    }
  }, [customAudio?.uri, isPreviewingAudio, showToast, unloadPreviewSound]);

  const stopCustomAudioRecording = useCallback(async () => {
    if (audioRecordTimerRef.current) {
      clearInterval(audioRecordTimerRef.current);
      audioRecordTimerRef.current = null;
    }
    const rec = audioRecordingRef.current;
    if (!rec) {
      setIsRecordingAudio(false);
      return;
    }
    audioRecordingRef.current = null;
    setIsRecordingAudio(false);
    try {
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      const elapsedSec = Math.max(
        1,
        Math.min(60, (Date.now() - audioRecordStartMsRef.current) / 1000),
      );
      if (uri) {
        await unloadPreviewSound();
        setCustomAudio({
          uri,
          name: `huddle-voice-${Date.now()}.m4a`,
          mimeType: "audio/mp4",
          durationSeconds: Number(elapsedSec.toFixed(1)),
        });
        setAudioControlsOpen(true);
        showToast("Voice audio recorded");
      }
    } catch {
      showToast("Could not save audio recording");
    } finally {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      }).catch(() => {});
    }
  }, [showToast, unloadPreviewSound]);

  const startCustomAudioRecording = useCallback(async () => {
    if (isRecordingAudio) {
      await stopCustomAudioRecording();
      return;
    }
    try {
      await unloadPreviewSound();
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        showToast("Microphone permission is required to add audio.");
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
      );
      audioRecordingRef.current = recording;
      audioRecordStartMsRef.current = Date.now();
      setRecordElapsedSec(0);
      setAudioControlsOpen(true);
      setIsRecordingAudio(true);
      if (audioRecordTimerRef.current) clearInterval(audioRecordTimerRef.current);
      audioRecordTimerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - audioRecordStartMsRef.current) / 1000);
        setRecordElapsedSec(elapsed);
        if (elapsed >= 60) {
          void stopCustomAudioRecording();
        }
      }, 250);
    } catch {
      setIsRecordingAudio(false);
      showToast("Could not start audio recording");
    }
  }, [isRecordingAudio, showToast, stopCustomAudioRecording, unloadPreviewSound]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (audioRecordTimerRef.current) clearInterval(audioRecordTimerRef.current);
      if (previewSoundRef.current) {
        void previewSoundRef.current.stopAndUnloadAsync().catch(() => {});
        previewSoundRef.current = null;
      }
      if (audioRecordingRef.current) {
        void audioRecordingRef.current.stopAndUnloadAsync().catch(() => {});
        audioRecordingRef.current = null;
      }
    };
  }, []);

  const resetAll = useCallback(() => {
    setPhase("pick");
    setMode("media");
    setPicked(null);
    setTextCardBody("");
    setTextBgKey("ember");
    setZoomScale(1);
    setPanOffset({ x: 0, y: 0 });
    setRotation(0);
    setMediaShape("rounded");
    setFilterKey("normal");
    setEffectKey("none");
    setAdjustKey("brightness");
    setAdjust({ ...DEFAULT_ADJUST });
    setIsAdjustDragging(false);
    setActiveSheet("none");
    setPresetTab("effects");
    setSettingsOpen(false);
    setMentionedListOpen(false);
    setHideMentionsForOthers(false);
    setDiscardConfirmOpen(false);
    setTextLayers([]);
    setSelectedLayerId(null);
    setTextEditOpen(false);
    setEditingTextId(null);
    setTextDraftValue("");
    setTextDraftColor("#FFFFFF");
    setTextDraftFont("classic");
    setTextDraftBg("none");
    setTextDraftAlign("center");
    setTrashState({ active: false, overTrash: false });
    setStickersOpen(false);
    setTrimmerOpen(false);
    setTrimRange(null);
    setEntityMentions([]);
    setInteractiveStickers([]);
    setHistoryPast([]);
    setHistoryFuture([]);
    setDraftsViewOpen(false);
    setCaption("");
    setSport("Cricket");
    setPrivacy(storySettings.defaultAudience || "public");
    setLinkUrl("");
    setLinkLabel("");
    setSelectedTeamId("");
    setMuteOriginalAudio(false);
    setCustomAudio(null);
    setIsRecordingAudio(false);
    setRecordElapsedSec(0);
    setIsPreviewingAudio(false);
    setAudioControlsOpen(false);
    if (audioRecordTimerRef.current) {
      clearInterval(audioRecordTimerRef.current);
      audioRecordTimerRef.current = null;
    }
    if (previewSoundRef.current) {
      void previewSoundRef.current.stopAndUnloadAsync().catch(() => {});
      previewSoundRef.current = null;
    }
    if (audioRecordingRef.current) {
      void audioRecordingRef.current.stopAndUnloadAsync().catch(() => {});
      audioRecordingRef.current = null;
    }
    setError(null);
    setToast(null);
  }, [storySettings.defaultAudience]);

  useEffect(() => {
    if (open) {
      resetAll();
      if (reshareSource) {
        if (reshareSource.sportType) setSport(reshareSource.sportType);
        if (reshareSource.mediaType === "text") {
          setMode("text");
          setTextCardBody(
            reshareSource.textCard?.text || reshareSource.caption || "",
          );
          setTextBgKey(reshareSource.textCard?.bgStyle || "ember");
          setPhase("compose");
        } else {
          const resolvedUri =
            resolveApiMediaUrl(reshareSource.mediaUrl) || reshareSource.mediaUrl;
          setMode("media");
          setPicked({
            uri: resolvedUri,
            mediaType: reshareSource.mediaType,
            name: `reshare.${reshareSource.mediaType === "video" ? "mp4" : "jpg"}`,
            mimeType:
              reshareSource.mediaType === "video" ? "video/mp4" : "image/jpeg",
            durationSeconds: reshareSource.durationSeconds ?? null,
          });
          setPhase("compose");
        }
      } else if (initialMode === "text") {
        setMode("text");
        setPhase("compose");
        setTimeout(() => {
          setEditingTextId("__TEXT_CARD__");
          setTextDraftValue("");
          setTextDraftColor("#FFFFFF");
          setTextDraftFont("classic");
          setTextDraftBg("none");
          setTextDraftAlign("center");
          setTextEditOpen(true);
        }, 120);
      }
      void loadHuddleDrafts().then(setDrafts);
      void teamsApi
        .getMyTeams()
        .then((res) => {
          const list = Array.isArray(res?.teams) ? res.teams : [];
          setMyTeams(list);
          if (list[0]?.id) {
            setSelectedTeamId((curr) => curr || list[0].id);
          }
        })
        .catch(() => setMyTeams([]));
    }
  }, [open, initialMode, reshareSource?.postId, reshareSource?.mediaUrl, resetAll]);

  const currentSnapshot = useCallback((): EditorSnapshot => {
    return {
      zoomScale,
      panOffset: { ...panOffset },
      rotation,
      mediaShape,
      filterKey,
      effectKey,
      adjust: { ...adjust },
      textLayers: textLayers.map((l) => ({ ...l })),
    };
  }, [
    zoomScale,
    panOffset,
    rotation,
    mediaShape,
    filterKey,
    effectKey,
    adjust,
    textLayers,
  ]);

  const pushHistory = useCallback(() => {
    const snap = currentSnapshot();
    setHistoryPast((prev) => [...prev.slice(-24), snap]);
    setHistoryFuture([]);
  }, [currentSnapshot]);

  const applySnapshot = useCallback((snap: EditorSnapshot) => {
    setZoomScale(snap.zoomScale);
    setPanOffset({ ...snap.panOffset });
    setRotation(snap.rotation);
    setMediaShape(snap.mediaShape);
    setFilterKey(snap.filterKey);
    setEffectKey(snap.effectKey);
    setAdjust({ ...snap.adjust });
    setTextLayers(snap.textLayers.map((l) => ({ ...l })));
  }, []);

  const handleUndo = useCallback(() => {
    if (historyPast.length === 0) return;
    triggerLightHaptic();
    const previous = historyPast[historyPast.length - 1];
    setHistoryPast((prev) => prev.slice(0, -1));
    setHistoryFuture((prev) => [currentSnapshot(), ...prev.slice(0, 24)]);
    applySnapshot(previous);
  }, [historyPast, currentSnapshot, applySnapshot]);

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0) return;
    triggerLightHaptic();
    const next = historyFuture[0];
    setHistoryFuture((prev) => prev.slice(1));
    setHistoryPast((prev) => [...prev.slice(-24), currentSnapshot()]);
    applySnapshot(next);
  }, [historyFuture, currentSnapshot, applySnapshot]);

  const hasAnyAdjust = useMemo(
    () => Object.values(adjust).some((v) => v !== 0),
    [adjust],
  );

  const hasEdits = useMemo(
    () =>
      zoomScale > 1.02 ||
      rotation !== 0 ||
      mediaShape !== "rounded" ||
      filterKey !== "normal" ||
      effectKey !== "none" ||
      hasAnyAdjust ||
      textLayers.length > 0 ||
      entityMentions.length > 0 ||
      interactiveStickers.length > 0 ||
      Boolean(caption.trim()) ||
      Boolean(textCardBody.trim()),
    [
      zoomScale,
      rotation,
      mediaShape,
      filterKey,
      effectKey,
      hasAnyAdjust,
      textLayers.length,
      entityMentions.length,
      interactiveStickers.length,
      caption,
      textCardBody,
    ],
  );

  const handleResetEdits = () => {
    triggerLightHaptic();
    pushHistory();
    setZoomScale(1);
    setPanOffset({ x: 0, y: 0 });
    setRotation(0);
    setMediaShape("rounded");
    setFilterKey("normal");
    setEffectKey("none");
    setAdjust({ ...DEFAULT_ADJUST });
    setTextLayers([]);
    setSelectedLayerId(null);
    showToast("Edits reset");
  };

  const canvasPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gs) =>
        gs.numberActiveTouches >= 2 ||
        (zoomScaleRef.current > 1.04 &&
          (Math.abs(gs.dx) > 4 || Math.abs(gs.dy) > 4)),
      onPanResponderGrant: (evt) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length >= 2) {
          const dx = touches[0].pageX - touches[1].pageX;
          const dy = touches[0].pageY - touches[1].pageY;
          pinchStartDistRef.current = Math.hypot(dx, dy);
          pinchStartScaleRef.current = zoomScaleRef.current;
        } else {
          pinchStartDistRef.current = null;
          panStartRef.current = { ...panOffsetRef.current };
        }
      },
      onPanResponderMove: (evt, gs) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length >= 2) {
          const dx = touches[0].pageX - touches[1].pageX;
          const dy = touches[0].pageY - touches[1].pageY;
          const dist = Math.hypot(dx, dy);
          if (pinchStartDistRef.current === null) {
            pinchStartDistRef.current = dist;
            pinchStartScaleRef.current = zoomScaleRef.current;
            return;
          }
          const ratio = dist / Math.max(10, pinchStartDistRef.current);
          const nextScale = clamp(pinchStartScaleRef.current * ratio, 1, 4);
          setZoomScale(nextScale);
          if (nextScale <= 1.02) setPanOffset({ x: 0, y: 0 });
        } else if (zoomScaleRef.current > 1.02) {
          const maxPan = (zoomScaleRef.current - 1) * 180;
          setPanOffset({
            x: clamp(panStartRef.current.x + gs.dx, -maxPan, maxPan),
            y: clamp(panStartRef.current.y + gs.dy, -maxPan, maxPan),
          });
        }
      },
      onPanResponderRelease: () => {
        pinchStartDistRef.current = null;
      },
      onPanResponderTerminate: () => {
        pinchStartDistRef.current = null;
      },
    }),
  ).current;

  const handlePickGallery = async () => {
    triggerLightHaptic();
    setError(null);
    const res = await pickMediaFromLibrary({
      allowsMultiple: false,
      allowVideos: true,
    });
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.cancelled || res.assets.length === 0) return;
    const asset = res.assets[0];
    setMode("media");
    setPicked({
      uri: asset.uri,
      name: asset.name,
      mimeType: asset.mimeType,
      mediaType: asset.type === "video" ? "video" : "image",
      durationSeconds: asset.durationSeconds,
    });
    setDraftsViewOpen(false);
    setPhase("compose");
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
    const asset = res.asset;
    setMode("media");
    setPicked({
      uri: asset.uri,
      name: asset.name,
      mimeType: asset.mimeType,
      mediaType: asset.type === "video" ? "video" : "image",
      durationSeconds: asset.durationSeconds,
    });
    setDraftsViewOpen(false);
    setPhase("compose");
  };

  const handleChooseTextStory = () => {
    triggerLightHaptic();
    setMode("text");
    setPicked(null);
    setDraftsViewOpen(false);
    setPhase("compose");
    setTimeout(() => {
      setEditingTextId("__TEXT_CARD__");
      setTextDraftValue(textCardBody);
      setTextDraftColor("#FFFFFF");
      setTextDraftFont("classic");
      setTextDraftBg("none");
      setTextDraftAlign("center");
      setTextEditOpen(true);
    }, 100);
  };

  const handleSaveDraft = async () => {
    if (savingDraft) return;
    triggerLightHaptic();
    setSavingDraft(true);
    try {
      const savedLayers: SavedHuddleDraftTextLayer[] = textLayers.map((l) => ({
        id: l.id,
        text: l.text,
        color: l.color,
        fontStyle: l.fontStyle,
        bgStyle: l.bgStyle,
        align: l.align,
        x: l.x,
        y: l.y,
        scale: l.scale,
        rotation: l.rotation,
      }));
      const draft: SavedHuddleDraft = {
        id: `draft_${Date.now()}`,
        savedAt: new Date().toISOString(),
        mode,
        uri: picked?.uri,
        mediaType: picked?.mediaType,
        textCardBody,
        textBgKey,
        caption,
        overlayText: textLayers.map((l) => l.text).join(" · "),
        sport,
        privacy,
        linkUrl: linkUrl.trim() || undefined,
        linkLabel: linkLabel.trim() || undefined,
        shape: mediaShape,
        filterKey,
        effectKey,
        adjust,
        textLayers: savedLayers,
        hideMentionsForOthers,
        entityMentions,
        interactiveStickers,
      };
      const next = await saveHuddleDraft(draft);
      setDrafts(next);
      showToast("Draft saved");
    } finally {
      setSavingDraft(false);
    }
  };

  const handleRestoreDraft = (draft: SavedHuddleDraft) => {
    triggerLightHaptic();
    setMode(draft.mode);
    if (draft.mode === "media" && draft.uri) {
      setPicked({
        uri: draft.uri,
        mediaType: draft.mediaType === "video" ? "video" : "image",
      });
    } else {
      setPicked(null);
    }
    setTextCardBody(draft.textCardBody || "");
    setTextBgKey(draft.textBgKey || "ember");
    setCaption(draft.caption || "");
    setSport(draft.sport || "Cricket");
    setPrivacy(draft.privacy || "public");
    setLinkUrl(draft.linkUrl || "");
    setLinkLabel(draft.linkLabel || "");
    setMediaShape(draft.shape || "rounded");
    setFilterKey(draft.filterKey || "normal");
    setEffectKey(draft.effectKey || "none");
    setAdjust(parseSavedAdjust(draft.adjust));
    setHideMentionsForOthers(Boolean(draft.hideMentionsForOthers));
    setEntityMentions(draft.entityMentions || []);
    setInteractiveStickers(draft.interactiveStickers || []);
    if (Array.isArray(draft.textLayers) && draft.textLayers.length > 0) {
      setTextLayers(draft.textLayers.map((l) => ({ ...l })));
    } else if (draft.overlayText?.trim()) {
      setTextLayers([
        {
          id: `txt_${Date.now()}`,
          text: draft.overlayText.trim(),
          color: "#FFFFFF",
          fontStyle: "classic",
          bgStyle: "translucent",
          align: "center",
          x: 50,
          y: 44,
          scale: 1,
          rotation: 0,
        },
      ]);
    } else {
      setTextLayers([]);
    }
    setDraftsViewOpen(false);
    setPhase("compose");
    showToast("Draft restored");
  };

  const handleDeleteDraft = async (id: string) => {
    triggerLightHaptic();
    const next = await deleteHuddleDraft(id);
    setDrafts(next);
  };

  const openNewTextLayer = () => {
    triggerLightHaptic();
    setActiveSheet("none");
    setSettingsOpen(false);
    setMentionedListOpen(false);
    if (mode === "text" && !textCardBody.trim()) {
      setEditingTextId("__TEXT_CARD__");
      setTextDraftValue("");
      setTextDraftColor("#FFFFFF");
      setTextDraftFont("classic");
      setTextDraftBg("none");
      setTextDraftAlign("center");
      setTextEditOpen(true);
      return;
    }
    setEditingTextId(null);
    setTextDraftValue("");
    setTextDraftColor("#FFFFFF");
    setTextDraftFont("classic");
    setTextDraftBg("none");
    setTextDraftAlign("center");
    setTextEditOpen(true);
  };

  const openEditTextLayer = (id: string) => {
    const found = textLayers.find((l) => l.id === id);
    if (!found) return;
    triggerLightHaptic();
    setActiveSheet("none");
    setEditingTextId(found.id);
    setTextDraftValue(found.text);
    setTextDraftColor(found.color);
    setTextDraftFont(found.fontStyle);
    setTextDraftBg(found.bgStyle);
    setTextDraftAlign(found.align);
    setTextEditOpen(true);
  };

  const handleConfirmTextEdit = () => {
    const trimmed = textDraftValue.trim();
    if (editingTextId === "__TEXT_CARD__") {
      setTextCardBody(trimmed);
      setTextEditOpen(false);
      setEditingTextId(null);
      return;
    }
    if (!trimmed) {
      if (editingTextId) {
        pushHistory();
        setTextLayers((prev) => prev.filter((l) => l.id !== editingTextId));
        setSelectedLayerId(null);
      }
      setTextEditOpen(false);
      setEditingTextId(null);
      return;
    }
    pushHistory();
    if (editingTextId) {
      setTextLayers((prev) =>
        prev.map((l) =>
          l.id === editingTextId
            ? {
                ...l,
                text: trimmed,
                color: textDraftColor,
                fontStyle: textDraftFont,
                bgStyle: textDraftBg,
                align: textDraftAlign,
              }
            : l,
        ),
      );
      setSelectedLayerId(editingTextId);
    } else {
      const nextId = `txt_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 5)}`;
      const offset = (textLayers.length % 4) * 5;
      setTextLayers((prev) => [
        ...prev,
        {
          id: nextId,
          text: trimmed,
          color: textDraftColor,
          fontStyle: textDraftFont,
          bgStyle: textDraftBg,
          align: textDraftAlign,
          x: 50,
          y: 44 + offset,
          scale: 1,
          rotation: 0,
        },
      ]);
      setSelectedLayerId(nextId);
    }
    setTextEditOpen(false);
    setEditingTextId(null);
  };

  const selectedLayer = useMemo(
    () => textLayers.find((l) => l.id === selectedLayerId) || null,
    [textLayers, selectedLayerId],
  );

  const handlePublish = async () => {
    if (submitLockRef.current) return;
    setError(null);
    if (mode === "text" && !textCardBody.trim()) {
      setError(
        tr(
          "Please write something for your text huddle.",
          "कृपया अपने टेक्स्ट हडल के लिए कुछ लिखें।",
        ),
      );
      return;
    }
    if (mode === "media" && !picked) {
      setError(
        tr(
          "Please select a photo or video first.",
          "कृपया पहले एक फ़ोटो या वीडियो चुनें।",
        ),
      );
      return;
    }
    if (privacy === "team_only" && !selectedTeamId) {
      setSettingsOpen(true);
      setError(
        myTeams.length > 0
          ? tr(
              "Please select a team for a team-only Huddle.",
              "टीम-ओनली हडल के लिए एक टीम चुनें।",
            )
          : tr(
              "You are not in any team yet. Switch privacy to Public or Followers.",
              "आप अभी किसी टीम में नहीं हैं। प्राइवेसी को पब्लिक या फ़ॉलोअर्स पर बदलें।",
            ),
      );
      return;
    }

    const trimmedLinkUrl = linkUrl.trim();
    if (trimmedLinkUrl && !/^https?:\/\/\S+$/i.test(trimmedLinkUrl)) {
      setSettingsOpen(true);
      setError(
        tr(
          "Link URL must start with https:// or http://",
          "लिंक URL https:// या http:// से शुरू होना चाहिए।",
        ),
      );
      return;
    }
    const linkStickerPayload = trimmedLinkUrl
      ? {
          url: trimmedLinkUrl,
          label: linkLabel.trim().slice(0, 48) || undefined,
          x: 50,
          y: 78,
        }
      : undefined;

    submitLockRef.current = true;
    triggerLightHaptic();
    setSubmitting(true);
    let trimCleanup: (() => void) | undefined;
    try {
      const overlaySummary = textLayers
        .map((l) => l.text.trim())
        .filter(Boolean)
        .join(" · ");
      const combinedCaption = [overlaySummary, caption.trim()]
        .filter(Boolean)
        .join(" · ");

      const mentionedUsersPayload = entityMentions
        .filter((m) => m.entityType === "user" || m.entityType === "player")
        .map((m) => ({
          id: m.entityId,
          kind: (m.entityType === "player" ? "player" : "user") as
            | "user"
            | "player",
          isVisible: m.isVisible !== false,
          x: m.x,
          y: m.y,
          scale: m.scale,
          rotation: m.rotation,
          styleVariant: m.styleVariant,
        }));
      const entityMentionsPayload = entityMentions
        .filter(
          (m) =>
            m.entityType === "team" ||
            m.entityType === "academy" ||
            m.entityType === "tournament",
        )
        .map((m) => ({
          ...m,
          isVisible: m.isVisible !== false,
        }));

      const resharePayload = reshareSource
        ? {
            ...(reshareSource.postId
              ? { sharedPostId: reshareSource.postId }
              : reshareSource.huddleId
                ? { sharedHuddleId: reshareSource.huddleId }
                : {}),
            reshareTransform: {
              scale: zoomScale,
              panX: panOffset.x,
              panY: panOffset.y,
            },
          }
        : {};

      let uploadedCustomAudio: { url: string; publicId?: string } | null = null;
      if (customAudio) {
        showToast("Uploading your audio...");
        const audioRes = await communityApi.uploadMedia({
          uri: customAudio.uri,
          name: customAudio.name,
          mimeType: customAudio.mimeType,
          context: "chat_audio",
          durationSeconds: customAudio.durationSeconds,
        });
        uploadedCustomAudio = {
          url: audioRes.url,
          publicId: audioRes.publicId,
        };
      }

      if (reshareSource) {
        const created = await communityApi.createHuddle({
          mediaType: reshareSource.mediaType,
          mediaUrl:
            reshareSource.mediaType === "text"
              ? undefined
              : reshareSource.mediaUrl,
          thumbnailUrl: reshareSource.thumbnailUrl || undefined,
          durationSeconds: reshareSource.durationSeconds ?? undefined,
          muteOriginalAudio:
            reshareSource.mediaType === "video" ? muteOriginalAudio : false,
          audioUrl: uploadedCustomAudio?.url,
          audioPublicId: uploadedCustomAudio?.publicId,
          textCard:
            reshareSource.mediaType === "text"
              ? {
                  text:
                    textCardBody.trim() ||
                    reshareSource.textCard?.text ||
                    reshareSource.caption ||
                    "",
                  bgStyle: textBgKey || reshareSource.textCard?.bgStyle || "ember",
                }
              : undefined,
          caption: combinedCaption,
          sportType: sport,
          privacy,
          teamId: privacy === "team_only" ? selectedTeamId : undefined,
          linkSticker: linkStickerPayload,
          mentionedUsers: mentionedUsersPayload.length
            ? mentionedUsersPayload
            : undefined,
          entityMentions: entityMentionsPayload.length
            ? entityMentionsPayload
            : undefined,
          interactiveStickers: interactiveStickers.length
            ? interactiveStickers
            : undefined,
          showMentionedPeople: !hideMentionsForOthers,
          ...resharePayload,
        });
        onCreated(created);
        onClose();
        return;
      }

      if (mode === "text") {
        const created = await communityApi.createHuddle({
          mediaType: "text",
          audioUrl: uploadedCustomAudio?.url,
          audioPublicId: uploadedCustomAudio?.publicId,
          caption: combinedCaption,
          textCard: { text: textCardBody.trim(), bgStyle: textBgKey },
          sportType: sport,
          privacy,
          teamId: privacy === "team_only" ? selectedTeamId : undefined,
          linkSticker: linkStickerPayload,
          mentionedUsers: mentionedUsersPayload.length
            ? mentionedUsersPayload
            : undefined,
          entityMentions: entityMentionsPayload.length
            ? entityMentionsPayload
            : undefined,
          interactiveStickers: interactiveStickers.length
            ? interactiveStickers
            : undefined,
          showMentionedPeople: !hideMentionsForOthers,
        });
        onCreated(created);
        onClose();
        return;
      }

      let uploadSource = {
        uri: picked!.uri,
        name: picked!.name,
        mimeType: picked!.mimeType,
        durationSeconds: picked!.durationSeconds,
      };

      if (
        picked!.mediaType === "video" &&
        (trimRange ||
          (typeof picked!.durationSeconds === "number" &&
            picked!.durationSeconds > MAX_SHORT_VIDEO_SECONDS + 0.15))
      ) {
        const startSec = trimRange?.startSeconds ?? 0;
        const durationSec = Math.min(
          MAX_SHORT_VIDEO_SECONDS,
          Math.max(1, trimRange?.durationSeconds ?? MAX_SHORT_VIDEO_SECONDS),
        );
        showToast(`Trimming video to ${Math.round(durationSec)}s...`);
        const trimmed = await trimVideoViaServer({
          uri: picked!.uri,
          name: picked!.name,
          mimeType: picked!.mimeType,
          startSec,
          durationSec,
          maxDurationSeconds: MAX_SHORT_VIDEO_SECONDS,
        });
        trimCleanup = trimmed.cleanup;
        uploadSource = {
          uri: trimmed.uri,
          name: trimmed.name,
          mimeType: trimmed.mimeType,
          durationSeconds: trimmed.durationSeconds,
        };
      }

      const uploaded = await communityApi.uploadMedia({
        uri: uploadSource.uri,
        name: uploadSource.name,
        mimeType: uploadSource.mimeType,
        context: "huddle",
        durationSeconds: uploadSource.durationSeconds,
      });
      const created = await communityApi.createHuddle({
        mediaType: uploaded.type === "video" ? "video" : "image",
        mediaUrl: uploaded.url,
        mediaPublicId: uploaded.publicId,
        thumbnailUrl: uploaded.thumbnailUrl,
        durationSeconds:
          uploaded.durationSeconds ?? uploadSource.durationSeconds,
        mediaWidth: uploaded.width,
        mediaHeight: uploaded.height,
        muteOriginalAudio: uploaded.type === "video" ? muteOriginalAudio : false,
        audioUrl: uploadedCustomAudio?.url,
        audioPublicId: uploadedCustomAudio?.publicId,
        caption: combinedCaption,
        sportType: sport,
        privacy,
        teamId: privacy === "team_only" ? selectedTeamId : undefined,
        linkSticker: linkStickerPayload,
        mentionedUsers: mentionedUsersPayload.length
          ? mentionedUsersPayload
          : undefined,
        entityMentions: entityMentionsPayload.length
          ? entityMentionsPayload
          : undefined,
        interactiveStickers: interactiveStickers.length
          ? interactiveStickers
          : undefined,
        showMentionedPeople: !hideMentionsForOthers,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(
        extractApiError(
          err,
          tr(
            "Could not publish huddle. Please try again.",
            "हडल प्रकाशित नहीं हो सका। कृपया पुनः प्रयास करें।",
          ),
        ),
      );
    } finally {
      if (trimCleanup) trimCleanup();
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleBackPress = () => {
    if (textEditOpen) {
      setTextEditOpen(false);
      return;
    }
    if (activeSheet !== "none") {
      setActiveSheet("none");
      return;
    }
    if (settingsOpen) {
      setSettingsOpen(false);
      return;
    }
    if (mentionedListOpen) {
      setMentionedListOpen(false);
      return;
    }
    if (phase === "pick") {
      if (draftsViewOpen) setDraftsViewOpen(false);
      else onClose();
      return;
    }
    if (hasEdits) {
      setDiscardConfirmOpen(true);
    } else {
      setPhase("pick");
      setPicked(null);
    }
  };

  const activeFilter =
    FILTER_PRESETS.find((f) => f.key === filterKey) || FILTER_PRESETS[0];
  const activeEffect =
    EFFECT_PRESETS.find((e) => e.key === effectKey) || EFFECT_PRESETS[0];
  const activeAdjustMeta =
    ADJUST_ITEMS.find((i) => i.key === adjustKey) || ADJUST_ITEMS[0];
  const currentAdjustVal = adjust[adjustKey];
  const textCardTheme = getTextBgColor(textBgKey);

  const exposureBoost =
    adjust.brightness + adjust.highlights * 0.45 + adjust.shadows * 0.35;
  const exposureOverlay =
    exposureBoost > 0
      ? `rgba(255,255,255,${Math.min(0.45, exposureBoost / 120)})`
      : exposureBoost < 0
      ? `rgba(0,0,0,${Math.min(0.54, Math.abs(exposureBoost) / 110)})`
      : "transparent";
  const tempOverlay =
    adjust.temperature > 0
      ? `rgba(255,155,55,${Math.min(0.32, adjust.temperature / 125)})`
      : adjust.temperature < 0
      ? `rgba(56,189,248,${Math.min(0.32, Math.abs(adjust.temperature) / 125)})`
      : "transparent";
  const contrastOverlay =
    adjust.contrast > 0
      ? `rgba(0,0,0,${Math.min(0.24, adjust.contrast / 220)})`
      : adjust.contrast < 0
      ? `rgba(148,163,184,${Math.min(0.28, Math.abs(adjust.contrast) / 160)})`
      : "transparent";
  const saturationOverlay =
    adjust.saturation < 0
      ? `rgba(100,116,139,${Math.min(0.52, Math.abs(adjust.saturation) / 180)})`
      : adjust.saturation > 0
      ? `rgba(255,107,0,${Math.min(0.16, adjust.saturation / 600)})`
      : "transparent";
  const fadeOverlay =
    adjust.fade > 0
      ? `rgba(226,232,240,${Math.min(0.34, adjust.fade / 130)})`
      : "transparent";
  const sharpnessAlpha =
    adjust.sharpness > 0 ? Math.min(0.22, adjust.sharpness / 280) : 0;
  const vignetteBorder =
    adjust.vignette > 0 ? Math.round((adjust.vignette / 80) * 58) : 0;

  const mediaShapeStyle = useMemo(() => {
    const dim = Math.min(stageSize.width - 28, stageSize.height - 60);
    if (mediaShape === "circle") {
      return {
        width: dim,
        height: dim,
        borderRadius: dim / 2,
        overflow: "hidden" as const,
      };
    }
    if (mediaShape === "pill") {
      return {
        width: Math.min(dim * 0.88, stageSize.width - 36),
        height: Math.min(stageSize.height - 56, dim * 1.48),
        borderRadius: 999,
        overflow: "hidden" as const,
      };
    }
    if (mediaShape === "rect") {
      return {
        width: "100%" as const,
        height: "100%" as const,
        borderRadius: 0,
        overflow: "hidden" as const,
      };
    }
    return {
      width: "100%" as const,
      height: "100%" as const,
      borderRadius: 24,
      overflow: "hidden" as const,
    };
  }, [mediaShape, stageSize.width, stageSize.height]);

  const audienceMeta =
    privacy === "public"
      ? { label: tr("Public", "पब्लिक"), Icon: Globe }
      : privacy === "followers"
        ? { label: tr("Followers", "फ़ॉलोअर्स"), Icon: Users }
        : privacy === "close_friends"
          ? { label: tr("Close Friends", "करीबी दोस्त"), Icon: Star }
          : privacy === "custom"
            ? { label: tr("Custom", "कस्टम"), Icon: SlidersHorizontal }
            : { label: tr("Team", "टीम"), Icon: Lock };

  const adjustFillPct =
    ((currentAdjustVal - activeAdjustMeta.min) /
      Math.max(1, activeAdjustMeta.max - activeAdjustMeta.min)) *
    100;

  const handleSelectAdjustKey = (key: StoryAdjustKey) => {
    triggerLightHaptic();
    setAdjustKey(key);
    const layout = adjustLayoutsRef.current[key];
    if (layout) {
      const order = ADJUST_ITEMS.map((i) => i.key);
      scrollTabIntoSmartView(
        adjustScrollRef,
        adjustViewportRef.current,
        adjustContentRef.current,
        adjustLayoutsRef.current,
        order,
        key,
      );
    }
  };

  const handleSelectPreset = (kind: PresetTab, key: string) => {
    triggerLightHaptic();
    pushHistory();
    if (kind === "effects") setEffectKey(key);
    else setFilterKey(key);
    const list = kind === "effects" ? EFFECT_PRESETS : FILTER_PRESETS;
    scrollTabIntoSmartView(
      presetScrollRef,
      presetViewportRef.current,
      presetContentRef.current,
      presetLayoutsRef.current,
      list.map((p) => p.key),
      key,
    );
  };

  const cycleMediaShape = () => {
    triggerLightHaptic();
    pushHistory();
    const idx = MEDIA_SHAPE_CYCLE.indexOf(mediaShape);
    const next = MEDIA_SHAPE_CYCLE[(idx + 1) % MEDIA_SHAPE_CYCLE.length];
    setMediaShape(next);
    showToast(`Shape: ${MEDIA_SHAPE_LABELS[next]}`);
  };

  /* ═══════════════════════════════════════════════════════════════
   * RENDER
   * ═══════════════════════════════════════════════════════════════ */
  return (
    <Modal
      visible={open}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleBackPress}
    >
      <View
        style={[
          styles.root,
          phase === "pick" && { backgroundColor: colors.bg },
          {
            paddingTop: Math.max(insets.top, 8),
            paddingBottom: Math.max(insets.bottom, 10),
          },
        ]}
      >
        {/* ═══════ PHASE 1: PICKER ═══════ */}
        {phase === "pick" ? (
          <View style={styles.pickerRoot}>
            <View style={styles.pickerHeader}>
              <Pressable
                onPress={handleBackPress}
                style={[
                  styles.headerIconBtn,
                  {
                    backgroundColor: isDark
                      ? "rgba(255,255,255,0.12)"
                      : colors.surfaceMuted,
                    borderWidth: isDark ? 0 : 1,
                    borderColor: colors.border,
                  },
                ]}
                accessibilityLabel="Close huddle studio"
                hitSlop={10}
              >
                {draftsViewOpen ? (
                  <ArrowLeft size={20} color={colors.text} />
                ) : (
                  <X size={20} color={colors.text} />
                )}
              </Pressable>

              <Text
                style={[styles.pickerTitle, { color: colors.text }]}
                numberOfLines={1}
              >
                {draftsViewOpen
                  ? `Drafts · ${drafts.length}`
                  : "Add to Your Huddle"}
              </Text>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  flexShrink: 0,
                }}
              >
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setDraftsViewOpen((v) => !v);
                  }}
                  style={[
                    styles.draftsPillBtn,
                    {
                      backgroundColor: draftsViewOpen
                        ? STUDIO.brandSoft
                        : isDark
                          ? "rgba(255,255,255,0.12)"
                          : colors.surfaceMuted,
                      borderColor: draftsViewOpen
                        ? STUDIO.brand
                        : isDark
                          ? STUDIO.border
                          : colors.border,
                    },
                  ]}
                  hitSlop={6}
                  accessibilityLabel={`Drafts, ${drafts.length} saved`}
                >
                  <Bookmark
                    size={14}
                    color={draftsViewOpen ? STUDIO.brandLight : colors.text}
                  />
                  <Text
                    style={[
                      styles.draftsPillText,
                      {
                        color: draftsViewOpen ? STUDIO.brandLight : colors.text,
                      },
                    ]}
                  >
                    {drafts.length}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setStorySettingsOpen(true);
                  }}
                  style={[
                    styles.headerIconBtn,
                    {
                      backgroundColor: isDark
                        ? "rgba(255,255,255,0.12)"
                        : colors.surfaceMuted,
                      borderWidth: 1,
                      borderColor: isDark ? STUDIO.border : colors.border,
                    },
                  ]}
                  hitSlop={6}
                  accessibilityLabel="Story Settings"
                >
                  <Settings size={18} color={colors.text} />
                </Pressable>
              </View>
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <AlertCircle size={15} color="#FCA5A5" />
                <Text style={styles.errorText} numberOfLines={2}>
                  {error}
                </Text>
              </View>
            ) : null}

            {draftsViewOpen ? (
              <ScrollView
                contentContainerStyle={styles.draftsGridWrap}
                showsVerticalScrollIndicator={false}
              >
                {drafts.length === 0 ? (
                  <View style={styles.emptyDraftsBox}>
                    <View
                      style={[
                        styles.emptyDraftsIcon,
                        {
                          backgroundColor: isDark
                            ? "rgba(255,255,255,0.06)"
                            : colors.surfaceMuted,
                        },
                      ]}
                    >
                      <Bookmark size={32} color={colors.muted} />
                    </View>
                    <Text
                      style={[styles.emptyDraftsTitle, { color: colors.text }]}
                    >
                      No saved drafts yet
                    </Text>
                    <Text
                      style={[styles.emptyDraftsSub, { color: colors.muted }]}
                    >
                      Tap Save while editing a Huddle to finish it later.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.draftsGrid}>
                    {drafts.map((d) => {
                      const theme = getTextBgColor(d.textBgKey || "ember");
                      return (
                        <Pressable
                          key={d.id}
                          onPress={() => handleRestoreDraft(d)}
                          style={({ pressed }) => [
                            styles.draftTile,
                            pressed && {
                              opacity: 0.82,
                              transform: [{ scale: 0.97 }],
                            },
                          ]}
                        >
                          {d.mode === "media" && d.uri ? (
                            <Image
                              source={{ uri: d.uri }}
                              style={styles.draftTileImg}
                              resizeMode="cover"
                            />
                          ) : (
                            <View
                              style={[
                                styles.draftTileTextBg,
                                { backgroundColor: theme.color },
                              ]}
                            >
                              <Text
                                style={styles.draftTileTextPreview}
                                numberOfLines={4}
                              >
                                {d.textCardBody ||
                                  d.overlayText ||
                                  "Text Huddle"}
                              </Text>
                            </View>
                          )}
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              void handleDeleteDraft(d.id);
                            }}
                            style={styles.draftDeleteBtn}
                            hitSlop={10}
                            accessibilityLabel="Delete draft"
                          >
                            <Trash2 size={13} color="#FFFFFF" />
                          </Pressable>
                          <View style={styles.draftLabelBar}>
                            <Text
                              style={styles.draftLabelText}
                              numberOfLines={1}
                            >
                              {d.mode === "text"
                                ? "Text"
                                : d.mediaType === "video"
                                ? "Video"
                                : "Photo"}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </ScrollView>
            ) : (
              <View style={styles.pickerHeroStage}>
                <Pressable
                  onPress={() => void handlePickGallery()}
                  style={({ pressed }) => [
                    styles.pickerHeroFrame,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                    pressed && { opacity: 0.94, transform: [{ scale: 0.99 }] },
                  ]}
                  accessibilityLabel="Open gallery to create a huddle"
                >
                  <View style={styles.pickerHeroGlowCircle}>
                    <Sparkles
                      size={36}
                      color={STUDIO.brandLight}
                      strokeWidth={2.2}
                    />
                  </View>
                  <Text
                    style={[styles.pickerHeroTitle, { color: colors.text }]}
                  >
                    Create a Huddle
                  </Text>
                  <Text
                    style={[
                      styles.pickerHeroSub,
                      { color: isDark ? STUDIO.textDim : colors.muted },
                    ]}
                  >
                    Share match moments, live scores, polls, @mentions & styled
                    text cards for 24 hours.
                  </Text>
                  <View style={styles.pickerHeroTapHint}>
                    <ImagePlus size={15} color={STUDIO.brandLight} />
                    <Text style={styles.pickerHeroTapHintText}>
                      Tap to open Gallery
                    </Text>
                  </View>
                </Pressable>
              </View>
            )}

            <View
              style={[
                styles.bottomDock,
                {
                  backgroundColor: isDark
                    ? "rgba(15,19,28,0.94)"
                    : colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Pressable
                onPress={() => void handlePickGallery()}
                style={({ pressed }) => [
                  styles.dockActionBtn,
                  pressed && styles.dockActionBtnPressed,
                ]}
                accessibilityLabel="Pick from gallery"
              >
                <View style={[styles.dockIconCircle, styles.dockIconGallery]}>
                  <ImagePlus
                    size={24}
                    color={isDark ? "#FFFFFF" : STUDIO.brand}
                    strokeWidth={2.2}
                  />
                </View>
                <Text style={[styles.dockLabel, { color: colors.text }]}>
                  Gallery
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleCaptureCamera()}
                style={({ pressed }) => [
                  styles.dockActionBtn,
                  pressed && styles.dockActionBtnPressed,
                ]}
                accessibilityLabel="Capture with camera"
              >
                <View style={[styles.dockIconCircle, styles.dockIconCamera]}>
                  <Camera size={26} color="#FFFFFF" strokeWidth={2.2} />
                </View>
                <Text style={[styles.dockLabel, { color: colors.text }]}>
                  Camera
                </Text>
              </Pressable>

              <Pressable
                onPress={handleChooseTextStory}
                style={({ pressed }) => [
                  styles.dockActionBtn,
                  pressed && styles.dockActionBtnPressed,
                ]}
                accessibilityLabel="Create text huddle"
              >
                <View style={[styles.dockIconCircle, styles.dockIconText]}>
                  <Type
                    size={24}
                    color={isDark ? "#FFFFFF" : STUDIO.sky}
                    strokeWidth={2.2}
                  />
                </View>
                <Text style={[styles.dockLabel, { color: colors.text }]}>
                  Text
                </Text>
              </Pressable>
            </View>

            {/* Story Settings Modal opened directly from Add to Your Huddle */}
            <Modal
              visible={storySettingsOpen}
              animationType="slide"
              statusBarTranslucent
              onRequestClose={() => setStorySettingsOpen(false)}
            >
              <View
                style={{
                  flex: 1,
                  backgroundColor: colors.bg,
                  paddingTop: Math.max(insets.top, 8),
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.border,
                    backgroundColor: colors.headerBg || colors.surface,
                  }}
                >
                  <Pressable
                    onPress={() => setStorySettingsOpen(false)}
                    hitSlop={10}
                    style={[
                      styles.headerIconBtn,
                      {
                        backgroundColor: isDark
                          ? "rgba(255,255,255,0.12)"
                          : colors.surfaceMuted,
                      },
                    ]}
                    accessibilityLabel="Close story settings"
                  >
                    <X size={20} color={colors.text} />
                  </Pressable>
                  <Text
                    style={[
                      styles.pickerTitle,
                      { color: colors.text },
                    ]}
                    numberOfLines={1}
                  >
                    Story Settings
                  </Text>
                  <View style={{ width: 40 }} />
                </View>
                <View style={{ flex: 1 }}>
                  <StorySettingsScreen />
                </View>
              </View>
            </Modal>
          </View>
        ) : (
          /* ═══════ PHASE 2: COMPOSE ═══════ */
          <View style={styles.composeRoot}>
            <View
              onLayout={(e: LayoutChangeEvent) => {
                setStageSize({
                  width: Math.max(200, e.nativeEvent.layout.width),
                  height: Math.max(300, e.nativeEvent.layout.height),
                });
              }}
              style={styles.stage}
            >
              <Pressable
                onPress={() => {
                  setSelectedLayerId(null);
                  setSettingsOpen(false);
                  setMentionedListOpen(false);
                  if (mode === "text") {
                    setEditingTextId("__TEXT_CARD__");
                    setTextDraftValue(textCardBody);
                    setTextDraftColor("#FFFFFF");
                    setTextDraftFont("classic");
                    setTextDraftBg("none");
                    setTextDraftAlign("center");
                    setTextEditOpen(true);
                  }
                }}
                {...(mode === "media" ? canvasPanResponder.panHandlers : {})}
                style={styles.stageInnerCenter}
              >
                {mode === "text" ? (
                  <View
                    style={[
                      styles.textCardCanvas,
                      { backgroundColor: textCardTheme.color },
                    ]}
                  >
                    <View
                      pointerEvents="none"
                      style={[
                        styles.textCardAccentOrb,
                        { backgroundColor: textCardTheme.accent },
                      ]}
                    />
                    <Text
                      style={[
                        styles.textCardCanvasText,
                        !textCardBody.trim() && { opacity: 0.58 },
                      ]}
                    >
                      {textCardBody.trim() ||
                        "Tap anywhere to type your story..."}
                    </Text>
                    <View style={styles.textBgDotsRow}>
                      {TEXT_BG_STYLES.map((b) => {
                        const active = b.key === textBgKey;
                        return (
                          <Pressable
                            key={b.key}
                            onPress={(e) => {
                              e.stopPropagation();
                              triggerLightHaptic();
                              setTextBgKey(b.key);
                            }}
                            style={[
                              styles.textBgDot,
                              { backgroundColor: b.color },
                              active && styles.textBgDotActive,
                            ]}
                          />
                        );
                      })}
                    </View>
                  </View>
                ) : picked ? (
                  <View style={mediaShapeStyle}>
                    <View
                      style={{
                        width: "100%",
                        height: "100%",
                        transform: [
                          { translateX: panOffset.x },
                          { translateY: panOffset.y },
                          { scale: zoomScale },
                          { rotate: `${rotation}deg` },
                        ],
                      }}
                    >
                      {picked.mediaType === "video" ? (
                        <Video
                          source={{ uri: picked.uri }}
                          style={StyleSheet.absoluteFill}
                          resizeMode={ResizeMode.CONTAIN}
                          shouldPlay
                          isLooping
                          isMuted={muteOriginalAudio}
                        />
                      ) : (
                        <Image
                          source={{ uri: picked.uri }}
                          style={StyleSheet.absoluteFill}
                          resizeMode="contain"
                        />
                      )}
                    </View>
                    {reshareSource ? (
                      <View
                        style={{
                          position: "absolute",
                          top: 68,
                          left: 14,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                          zIndex: 18,
                          maxWidth: "78%",
                        }}
                      >
                        <View
                          pointerEvents="none"
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 6,
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 999,
                            backgroundColor: "rgba(2,6,23,0.72)",
                            borderWidth: 1,
                            borderColor: "rgba(255,255,255,0.22)",
                            flexShrink: 1,
                          }}
                        >
                          <AtSign size={12} color="#FF6B00" />
                          <Text
                            style={{
                              color: "#FFFFFF",
                              fontSize: 12,
                              fontWeight: "800",
                              flexShrink: 1,
                            }}
                            numberOfLines={1}
                          >
                            {reshareSource.creatorUsername
                              ? `@${reshareSource.creatorUsername.replace(/^@/, "")}`
                              : reshareSource.creatorName || "Original creator"}
                          </Text>
                          <Text
                            style={{
                              color: "rgba(255,255,255,0.72)",
                              fontSize: 10.5,
                              fontWeight: "600",
                            }}
                          >
                            {reshareSource.postId ? "· Post" : "· Story"}
                          </Text>
                        </View>
                        {picked.mediaType === "video" ? (
                          <Pressable
                            onPress={() => {
                              triggerLightHaptic();
                              setMuteOriginalAudio((prev) => !prev);
                            }}
                            hitSlop={8}
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 15,
                              alignItems: "center",
                              justifyContent: "center",
                              backgroundColor: muteOriginalAudio
                                ? "rgba(239,68,68,0.85)"
                                : "rgba(2,6,23,0.72)",
                              borderWidth: 1,
                              borderColor: muteOriginalAudio
                                ? "rgba(252,165,165,0.7)"
                                : "rgba(255,255,255,0.28)",
                            }}
                            accessibilityLabel={
                              muteOriginalAudio
                                ? "Unmute story audio"
                                : "Mute story audio"
                            }
                          >
                            {muteOriginalAudio ? (
                              <VolumeX size={15} color="#FFFFFF" />
                            ) : (
                              <Volume2 size={15} color="#FFFFFF" />
                            )}
                          </Pressable>
                        ) : null}
                      </View>
                    ) : null}

                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: activeFilter.tint },
                      ]}
                    />
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: activeEffect.tint },
                      ]}
                    />
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: exposureOverlay },
                      ]}
                    />
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: tempOverlay },
                      ]}
                    />
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: contrastOverlay },
                      ]}
                    />
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: saturationOverlay },
                      ]}
                    />
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: fadeOverlay },
                      ]}
                    />
                    {sharpnessAlpha > 0 ? (
                      <View
                        pointerEvents="none"
                        style={[
                          StyleSheet.absoluteFill,
                          {
                            borderWidth: 2,
                            borderColor: `rgba(255,255,255,${sharpnessAlpha})`,
                          },
                        ]}
                      />
                    ) : null}
                    {vignetteBorder > 0 ? (
                      <View
                        pointerEvents="none"
                        style={[
                          StyleSheet.absoluteFill,
                          {
                            borderWidth: vignetteBorder,
                            borderColor: `rgba(0,0,0,${Math.min(
                              0.68,
                              adjust.vignette / 95,
                            )})`,
                            borderRadius:
                              mediaShape === "circle"
                                ? 999
                                : mediaShape === "pill"
                                ? 999
                                : mediaShape === "rect"
                                ? 0
                                : 24,
                          },
                        ]}
                      />
                    ) : null}
                  </View>
                ) : null}
              </Pressable>

              {textLayers.map((layer) => (
                <DraggableTextLayer
                  key={layer.id}
                  layer={layer}
                  selected={selectedLayerId === layer.id}
                  stageWidth={stageSize.width}
                  stageHeight={stageSize.height}
                  onSelect={(id) => {
                    setSelectedLayerId(id);
                    setActiveSheet("none");
                  }}
                  onEdit={openEditTextLayer}
                  onMoveStart={() => pushHistory()}
                  onMoveEnd={(id, x, y) => {
                    setTextLayers((prev) =>
                      prev.map((l) => (l.id === id ? { ...l, x, y } : l)),
                    );
                  }}
                  onTrashHover={(active, overTrash) =>
                    setTrashState({ active, overTrash })
                  }
                  onDelete={(id) => {
                    pushHistory();
                    setTextLayers((prev) => prev.filter((l) => l.id !== id));
                    setSelectedLayerId(null);
                    showToast("Text removed");
                  }}
                />
              ))}

              {(interactiveStickers.length > 0 ||
                entityMentions.length > 0) && (
                <View pointerEvents="box-none" style={styles.overlayChipsLayer}>
                  {entityMentions.map((m) => (
                    <Pressable
                      key={`${m.entityType}:${m.entityId}`}
                      onPress={() => setMentionedListOpen(true)}
                      style={styles.canvasMentionChip}
                    >
                      <Text style={styles.canvasMentionText}>
                        @{m.username || m.name}
                      </Text>
                      <Pressable
                        hitSlop={8}
                        onPress={(e) => {
                          e.stopPropagation();
                          triggerLightHaptic();
                          setEntityMentions((prev) =>
                            prev.filter(
                              (item) =>
                                !(
                                  item.entityType === m.entityType &&
                                  item.entityId === m.entityId
                                ),
                            ),
                          );
                        }}
                      >
                        <X
                          size={11}
                          color={STUDIO.brandLight}
                          strokeWidth={2.6}
                        />
                      </Pressable>
                    </Pressable>
                  ))}

                  {interactiveStickers.map((stk) => (
                    <View key={stk.id} style={styles.canvasStickerChip}>
                      <Text
                        style={
                          stk.type === "emoji"
                            ? styles.canvasEmojiText
                            : styles.canvasStickerText
                        }
                        numberOfLines={2}
                      >
                        {stk.type === "poll"
                          ? `📊 ${stk.question}`
                          : stk.type === "question"
                          ? `❓ ${stk.question || stk.label}`
                          : stk.label || "Sticker"}
                      </Text>
                      <Pressable
                        hitSlop={8}
                        onPress={() => {
                          triggerLightHaptic();
                          setInteractiveStickers((prev) =>
                            prev.filter((s) => s.id !== stk.id),
                          );
                        }}
                      >
                        <X size={11} color="rgba(255,255,255,0.85)" />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}

              {!textEditOpen ? (
                <View style={styles.topLeftControls}>
                  <Pressable
                    onPress={handleBackPress}
                    style={styles.dropletBtn}
                    accessibilityLabel="Back"
                    hitSlop={6}
                  >
                    <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.2} />
                  </Pressable>
                  <Pressable
                    onPress={handleUndo}
                    disabled={historyPast.length === 0}
                    style={[
                      styles.dropletSm,
                      historyPast.length === 0 && styles.dropletDisabled,
                    ]}
                    accessibilityLabel="Undo"
                    hitSlop={6}
                  >
                    <Undo2 size={16} color="#FFFFFF" strokeWidth={2.2} />
                  </Pressable>
                  <Pressable
                    onPress={handleRedo}
                    disabled={historyFuture.length === 0}
                    style={[
                      styles.dropletSm,
                      historyFuture.length === 0 && styles.dropletDisabled,
                    ]}
                    accessibilityLabel="Redo"
                    hitSlop={6}
                  >
                    <Redo2 size={16} color="#FFFFFF" strokeWidth={2.2} />
                  </Pressable>
                  {hasEdits ? (
                    <Pressable
                      onPress={handleResetEdits}
                      style={styles.dropletSm}
                      accessibilityLabel="Reset all edits"
                      hitSlop={6}
                    >
                      <RotateCcw size={15} color="#FFFFFF" strokeWidth={2.2} />
                    </Pressable>
                  ) : null}
                  {!reshareSource && picked?.mediaType === "video" ? (
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        setMuteOriginalAudio((prev) => !prev);
                      }}
                      style={[
                        styles.dropletSm,
                        muteOriginalAudio && styles.dropletBtnActive,
                      ]}
                      accessibilityLabel={
                        muteOriginalAudio
                          ? "Unmute story audio"
                          : "Mute story audio"
                      }
                      hitSlop={6}
                    >
                      {muteOriginalAudio ? (
                        <VolumeX size={16} color="#FFFFFF" strokeWidth={2.2} />
                      ) : (
                        <Volume2 size={16} color="#FFFFFF" strokeWidth={2.2} />
                      )}
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              {!textEditOpen ? (
                <View style={styles.rightToolbar}>
                  {/* CREATE GROUP */}
                  <View style={styles.toolGroup}>
                    <Pressable
                      onPress={openNewTextLayer}
                      style={styles.dropletBtn}
                      hitSlop={6}
                      accessibilityLabel="Add text"
                    >
                      <Type size={20} color="#FFFFFF" strokeWidth={2.2} />
                    </Pressable>
                    {picked?.mediaType === "video" ? (
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          setActiveSheet("none");
                          setTrimmerOpen(true);
                        }}
                        style={[
                          styles.dropletBtn,
                          trimRange && styles.dropletBtnActive,
                        ]}
                        hitSlop={6}
                        accessibilityLabel="Trim video"
                      >
                        <Scissors size={20} color="#FFFFFF" strokeWidth={2.2} />
                      </Pressable>
                    ) : null}
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        setActiveSheet("none");
                        setStickersInitialTab("emoji");
                        setStickersOpen(true);
                      }}
                      style={[
                        styles.dropletBtn,
                        interactiveStickers.length > 0 &&
                          styles.dropletBtnActive,
                      ]}
                      hitSlop={6}
                      accessibilityLabel="Add sticker"
                    >
                      <Smile size={20} color="#FFFFFF" strokeWidth={2.2} />
                      {interactiveStickers.length > 0 ? (
                        <View style={styles.toolBadge}>
                          <Text style={styles.toolBadgeText}>
                            {interactiveStickers.length}
                          </Text>
                        </View>
                      ) : null}
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        setActiveSheet("none");
                        setStickersInitialTab("mentions");
                        setStickersOpen(true);
                      }}
                      style={[
                        styles.dropletBtn,
                        entityMentions.length > 0 && styles.dropletBtnActive,
                      ]}
                      hitSlop={6}
                      accessibilityLabel="Mention people or teams"
                    >
                      <AtSign size={20} color="#FFFFFF" strokeWidth={2.2} />
                      {entityMentions.length > 0 ? (
                        <View style={styles.toolBadge}>
                          <Text style={styles.toolBadgeText}>
                            {entityMentions.length}
                          </Text>
                        </View>
                      ) : null}
                    </Pressable>
                  </View>

                  <View style={styles.toolDivider} />

                  {/* VISUAL GROUP */}
                  <View style={styles.toolGroup}>
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        setPresetTab("effects");
                        setActiveSheet((prev) =>
                          prev === "effects" ? "none" : "effects",
                        );
                        setSettingsOpen(false);
                        setMentionedListOpen(false);
                      }}
                      style={[
                        styles.dropletBtn,
                        (effectKey !== "none" ||
                          filterKey !== "normal" ||
                          activeSheet === "effects") &&
                          styles.dropletBtnActive,
                      ]}
                      hitSlop={6}
                      accessibilityLabel="Effects and filters"
                    >
                      <Sparkles size={20} color="#FFFFFF" strokeWidth={2.2} />
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        setActiveSheet((prev) =>
                          prev === "adjust" ? "none" : "adjust",
                        );
                        setSettingsOpen(false);
                        setMentionedListOpen(false);
                      }}
                      style={[
                        styles.dropletBtn,
                        (hasAnyAdjust || activeSheet === "adjust") &&
                          styles.dropletBtnActive,
                      ]}
                      hitSlop={6}
                      accessibilityLabel="Adjust"
                    >
                      <SlidersHorizontal
                        size={19}
                        color="#FFFFFF"
                        strokeWidth={2.2}
                      />
                    </Pressable>
                  </View>

                  {/* MEDIA GROUP */}
                  {mode === "media" ? (
                    <>
                      <View style={styles.toolDivider} />
                      <View style={styles.toolGroup}>
                        <Pressable
                          onPress={() => {
                            triggerLightHaptic();
                            pushHistory();
                            setRotation((r) => (r + 90) % 360);
                          }}
                          style={[
                            styles.dropletBtn,
                            rotation !== 0 && styles.dropletBtnActive,
                          ]}
                          hitSlop={6}
                          accessibilityLabel="Rotate media"
                        >
                          <RotateCw
                            size={18}
                            color="#FFFFFF"
                            strokeWidth={2.2}
                          />
                        </Pressable>
                        <Pressable
                          onPress={cycleMediaShape}
                          style={[
                            styles.dropletBtn,
                            mediaShape !== "rounded" && styles.dropletBtnActive,
                          ]}
                          hitSlop={6}
                          accessibilityLabel="Change media shape"
                        >
                          <Shapes size={18} color="#FFFFFF" strokeWidth={2.2} />
                        </Pressable>
                      </View>
                    </>
                  ) : null}

                  {/* AUDIO: Music (original purpose) + Voice Recording directly below */}
                  <View style={styles.toolDivider} />
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      showToast("Music library coming soon");
                    }}
                    style={styles.dropletBtn}
                    hitSlop={6}
                    accessibilityLabel="Music library"
                  >
                    <Music size={19} color="#FFFFFF" strokeWidth={2.2} />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      if (customAudio && !isRecordingAudio) {
                        setAudioControlsOpen((prev) => !prev);
                      } else {
                        void startCustomAudioRecording();
                      }
                    }}
                    style={[
                      styles.dropletBtn,
                      isRecordingAudio
                        ? {
                            backgroundColor: "rgba(239,68,68,0.9)",
                            borderColor: "rgba(252,165,165,0.85)",
                          }
                        : customAudio
                          ? styles.dropletBtnActive
                          : undefined,
                    ]}
                    hitSlop={6}
                    accessibilityLabel={
                      isRecordingAudio
                        ? "Stop voice recording"
                        : customAudio
                          ? "Preview or edit recorded voice audio"
                          : "Record voice audio"
                    }
                  >
                    {isRecordingAudio ? (
                      <Square size={15} color="#FFFFFF" fill="#FFFFFF" />
                    ) : (
                      <Mic size={19} color="#FFFFFF" strokeWidth={2.2} />
                    )}
                    {customAudio && !isRecordingAudio ? (
                      <View
                        style={{
                          position: "absolute",
                          top: 2,
                          right: 2,
                          width: 9,
                          height: 9,
                          borderRadius: 5,
                          backgroundColor: "#34D399",
                          borderWidth: 1.5,
                          borderColor: "#000000",
                        }}
                      />
                    ) : null}
                  </Pressable>
                </View>
              ) : null}

              {/* Compact Voice Recording / Preview Bar (ALL story types) */}
              {!textEditOpen &&
              (isRecordingAudio || (audioControlsOpen && customAudio)) ? (
                <View
                  style={{
                    position: "absolute",
                    bottom: 76,
                    alignSelf: "center",
                    zIndex: 35,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 999,
                    backgroundColor: "rgba(2,6,23,0.84)",
                    borderWidth: 1,
                    borderColor: "rgba(255,255,255,0.24)",
                  }}
                >
                  {isRecordingAudio ? (
                    <>
                      <View
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: 5,
                          backgroundColor: "#EF4444",
                        }}
                      />
                      <Text
                        style={{
                          color: "#FFFFFF",
                          fontSize: 12,
                          fontWeight: "800",
                          fontVariant: ["tabular-nums"],
                        }}
                      >
                        Recording {recordElapsedSec}s
                      </Text>
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          void stopCustomAudioRecording();
                        }}
                        hitSlop={6}
                        accessibilityLabel="Stop recording"
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: "#EF4444",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Square size={11} color="#FFFFFF" fill="#FFFFFF" />
                      </Pressable>
                    </>
                  ) : customAudio ? (
                    <>
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          void toggleAudioPreviewPlayback();
                        }}
                        hitSlop={6}
                        accessibilityLabel={
                          isPreviewingAudio
                            ? "Pause voice preview"
                            : "Play voice preview"
                        }
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: "#FF6B00",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {isPreviewingAudio ? (
                          <Pause size={13} color="#FFFFFF" fill="#FFFFFF" />
                        ) : (
                          <Play
                            size={13}
                            color="#FFFFFF"
                            fill="#FFFFFF"
                            style={{ marginLeft: 1 }}
                          />
                        )}
                      </Pressable>
                      <Text
                        style={{
                          color: "#FFFFFF",
                          fontSize: 12,
                          fontWeight: "800",
                          fontVariant: ["tabular-nums"],
                        }}
                      >
                        {Math.round(customAudio.durationSeconds)}s
                      </Text>
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          void startCustomAudioRecording();
                        }}
                        hitSlop={6}
                        accessibilityLabel="Re-record voice audio"
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: "rgba(255,255,255,0.16)",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <RotateCcw size={13} color="#FFFFFF" />
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          void discardCustomAudio(true);
                          showToast("Voice audio discarded");
                        }}
                        hitSlop={6}
                        accessibilityLabel="Discard voice audio"
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: "rgba(239,68,68,0.28)",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Trash2 size={13} color="#FFFFFF" />
                      </Pressable>
                    </>
                  ) : null}
                </View>
              ) : null}

              {isAdjustDragging ? (
                <View pointerEvents="none" style={styles.adjustLiveFloat}>
                  <Text style={styles.adjustLiveLabel}>
                    {activeAdjustMeta.label}
                  </Text>
                  <Text style={styles.adjustLiveValue}>
                    {currentAdjustVal > 0
                      ? `+${currentAdjustVal}`
                      : currentAdjustVal}
                  </Text>
                  <View style={styles.adjustLiveBarTrack}>
                    <View
                      style={[
                        styles.adjustLiveBarFill,
                        { width: `${clamp(adjustFillPct, 0, 100)}%` },
                      ]}
                    />
                  </View>
                </View>
              ) : null}

              {selectedLayer &&
              !trashState.active &&
              activeSheet === "none" &&
              !textEditOpen ? (
                <View style={styles.layerQuickBar}>
                  <Pressable
                    onPress={() => openEditTextLayer(selectedLayer.id)}
                    style={styles.quickActionBtn}
                  >
                    <Pencil size={13} color="#FFFFFF" />
                    <Text style={styles.quickActionText}>Edit</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      pushHistory();
                      setTextLayers((prev) =>
                        prev.map((l) =>
                          l.id === selectedLayer.id
                            ? { ...l, rotation: l.rotation - 15 }
                            : l,
                        ),
                      );
                    }}
                    style={styles.quickIconBtn}
                    accessibilityLabel="Rotate left"
                  >
                    <RotateCcw size={13} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      pushHistory();
                      setTextLayers((prev) =>
                        prev.map((l) =>
                          l.id === selectedLayer.id
                            ? { ...l, rotation: l.rotation + 15 }
                            : l,
                        ),
                      );
                    }}
                    style={styles.quickIconBtn}
                    accessibilityLabel="Rotate right"
                  >
                    <RotateCw size={13} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      pushHistory();
                      setTextLayers((prev) =>
                        prev.map((l) =>
                          l.id === selectedLayer.id
                            ? { ...l, scale: clamp(l.scale - 0.12, 0.55, 2.4) }
                            : l,
                        ),
                      );
                    }}
                    style={styles.quickIconBtn}
                    accessibilityLabel="Smaller"
                  >
                    <Minus size={13} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      pushHistory();
                      setTextLayers((prev) =>
                        prev.map((l) =>
                          l.id === selectedLayer.id
                            ? { ...l, scale: clamp(l.scale + 0.12, 0.55, 2.4) }
                            : l,
                        ),
                      );
                    }}
                    style={styles.quickIconBtn}
                    accessibilityLabel="Bigger"
                  >
                    <Plus size={13} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      pushHistory();
                      setTextLayers((prev) =>
                        prev.filter((l) => l.id !== selectedLayer.id),
                      );
                      setSelectedLayerId(null);
                    }}
                    style={[
                      styles.quickIconBtn,
                      { backgroundColor: "rgba(239,68,68,0.42)" },
                    ]}
                    accessibilityLabel="Delete text"
                  >
                    <Trash2 size={13} color="#FFFFFF" />
                  </Pressable>
                </View>
              ) : null}

              {trashState.active ? (
                <View
                  pointerEvents="none"
                  style={[
                    styles.trashZone,
                    trashState.overTrash && styles.trashZoneActive,
                  ]}
                >
                  <Trash2 size={22} color="#FFFFFF" />
                  <Text style={styles.trashZoneText}>
                    {trashState.overTrash
                      ? "Release to remove"
                      : "Drag here to remove"}
                  </Text>
                </View>
              ) : null}

              {toast ? (
                <View pointerEvents="none" style={styles.toastPill}>
                  <Text style={styles.toastText}>{toast}</Text>
                </View>
              ) : null}

              {error ? (
                <Pressable
                  onPress={() => setError(null)}
                  style={styles.canvasErrorPill}
                >
                  <AlertCircle size={14} color="#FCA5A5" />
                  <Text style={styles.errorText} numberOfLines={2}>
                    {error}
                  </Text>
                </Pressable>
              ) : null}

              {activeSheet === "none" && !textEditOpen && !trashState.active ? (
                <View style={styles.bottomLeftPills}>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      setMentionedListOpen(false);
                      setSettingsOpen((v) => !v);
                    }}
                    style={styles.glassMetaPill}
                  >
                    <audienceMeta.Icon size={12} color="#FFFFFF" />
                    <Text style={styles.glassMetaPillText}>
                      {audienceMeta.label}
                    </Text>
                  </Pressable>

                  {entityMentions.length > 0 ? (
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        setSettingsOpen(false);
                        setMentionedListOpen((v) => !v);
                      }}
                      style={[styles.glassMetaPill, styles.glassMetaPillOrange]}
                    >
                      {hideMentionsForOthers ? (
                        <EyeOff size={12} color={STUDIO.brandLight} />
                      ) : (
                        <Eye size={12} color={STUDIO.brandLight} />
                      )}
                      <Text
                        style={[
                          styles.glassMetaPillText,
                          { color: STUDIO.brandLight },
                        ]}
                      >
                        {entityMentions.length} tagged
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              {settingsOpen ? (
                <KeyboardAvoidingView
                  behavior={Platform.OS === "ios" ? "padding" : undefined}
                  style={styles.popoverAnchor}
                >
                  <View style={styles.popoverCard}>
                    <View style={styles.popoverHeader}>
                      <Text style={styles.popoverTitle}>Huddle Details</Text>
                      <Pressable
                        onPress={() => setSettingsOpen(false)}
                        hitSlop={10}
                        style={styles.popoverClose}
                      >
                        <X size={16} color="rgba(255,255,255,0.75)" />
                      </Pressable>
                    </View>

                    <TextInput
                      value={caption}
                      onChangeText={setCaption}
                      placeholder="Add a caption..."
                      placeholderTextColor="rgba(255,255,255,0.42)"
                      maxLength={220}
                      multiline
                      style={styles.popoverInput}
                    />

                    <Text style={styles.popoverLabel}>{tr("Privacy", "प्राइवेसी")}</Text>
                    <View style={styles.privacyRow}>
                      {(
                        [
                          { key: "public", label: tr("Public", "पब्लिक"), Icon: Globe },
                          { key: "followers", label: tr("Followers", "फ़ॉलोअर्स"), Icon: Users },
                          { key: "close_friends", label: tr("Close Friends", "करीबी दोस्त"), Icon: Star },
                          { key: "team_only", label: tr("Team", "टीम"), Icon: Lock },
                          { key: "custom", label: tr("Custom", "कस्टम"), Icon: SlidersHorizontal },
                        ] as const
                      ).map(({ key, label, Icon }) => {
                        const active = privacy === key;
                        const isCf = key === "close_friends";
                        return (
                          <Pressable
                            key={key}
                            onPress={() => {
                              triggerLightHaptic();
                              setPrivacy(key);
                            }}
                            style={[
                              styles.privacyChip,
                              active &&
                                (isCf
                                  ? {
                                      backgroundColor: "rgba(34,197,94,0.22)",
                                      borderColor: "#22C55E",
                                    }
                                  : styles.privacyChipActive),
                            ]}
                          >
                            <Icon
                              size={12}
                              color={
                                active
                                  ? isCf
                                    ? "#4ADE80"
                                    : STUDIO.brandLight
                                  : "#CBD5E1"
                              }
                            />
                            <Text
                              style={[
                                styles.privacyChipText,
                                active && {
                                  color: isCf ? "#4ADE80" : STUDIO.brandLight,
                                },
                              ]}
                            >
                              {label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    {privacy === "close_friends" || privacy === "custom" ? (
                      <Text
                        style={{
                          color: privacy === "close_friends" ? "#86EFAC" : "#94A3B8",
                          fontSize: 11,
                          lineHeight: 15,
                          marginTop: 2,
                        }}
                      >
                        {privacy === "close_friends"
                          ? tr(
                              "Only people in your Close Friends list (Story Settings) can view this huddle.",
                              "केवल आपकी करीबी दोस्त सूची (स्टोरी सेटिंग्स) के लोग यह हडल देख सकते हैं।",
                            )
                          : tr(
                              "Only people in your Custom Allowed list (Story Settings) can view this huddle.",
                              "केवल आपकी कस्टम सूची (स्टोरी सेटिंग्स) के लोग यह हडल देख सकते हैं।",
                            )}
                      </Text>
                    ) : null}

                    {privacy === "team_only" ? (
                      <>
                        <Text style={styles.popoverLabel}>Select Team</Text>
                        {myTeams.length === 0 ? (
                          <Text
                            style={{
                              color: "#FCA5A5",
                              fontSize: 11.5,
                              marginBottom: 4,
                            }}
                          >
                            No teams found. Choose Public or Followers instead.
                          </Text>
                        ) : (
                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.sportChipsRow}
                          >
                            {myTeams.map((tm) => {
                              const active = selectedTeamId === tm.id;
                              return (
                                <Pressable
                                  key={tm.id}
                                  onPress={() => {
                                    triggerLightHaptic();
                                    setSelectedTeamId(tm.id);
                                  }}
                                  style={[
                                    styles.sportChip,
                                    active && styles.sportChipActive,
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.sportChipText,
                                      active && { color: "#FFFFFF" },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {tm.shortName || tm.name}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </ScrollView>
                        )}
                      </>
                    ) : null}

                    <Text style={styles.popoverLabel}>Sport</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.sportChipsRow}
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
                              styles.sportChip,
                              active && styles.sportChipActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.sportChipText,
                                active && { color: "#FFFFFF" },
                              ]}
                            >
                              {sp}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>

                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                      <Link2 size={12} color="#94A3B8" />
                      <Text style={styles.popoverLabel}>
                        {tr("Link Sticker (Optional)", "लिंक स्टिकर (वैकल्पिक)")}
                      </Text>
                    </View>
                    <TextInput
                      value={linkUrl}
                      onChangeText={setLinkUrl}
                      placeholder="https://example.com"
                      placeholderTextColor="rgba(255,255,255,0.42)"
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="url"
                      style={[styles.popoverInput, { minHeight: 38 }]}
                    />
                    {linkUrl.trim().length > 0 ? (
                      <TextInput
                        value={linkLabel}
                        onChangeText={setLinkLabel}
                        placeholder={tr("Button label (e.g. Watch Highlights)", "बटन का नाम (जैसे हाइलाइट्स देखें)")}
                        placeholderTextColor="rgba(255,255,255,0.42)"
                        maxLength={48}
                        style={[styles.popoverInput, { minHeight: 38 }]}
                      />
                    ) : null}
                  </View>
                </KeyboardAvoidingView>
              ) : null}

              {mentionedListOpen ? (
                <View style={styles.popoverAnchor}>
                  <View style={styles.popoverCard}>
                    <View style={styles.popoverHeader}>
                      <Text style={styles.popoverTitle}>
                        Mentioned People ({entityMentions.length})
                      </Text>
                      <Pressable
                        onPress={() => setMentionedListOpen(false)}
                        hitSlop={10}
                        style={styles.popoverClose}
                      >
                        <X size={16} color="rgba(255,255,255,0.75)" />
                      </Pressable>
                    </View>

                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        setHideMentionsForOthers((v) => !v);
                      }}
                      style={styles.showMentionsRow}
                    >
                      {hideMentionsForOthers ? (
                        <EyeOff size={15} color={STUDIO.brand} />
                      ) : (
                        <Eye size={15} color={STUDIO.brand} />
                      )}
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={styles.showMentionsLabel}>
                          Show Mentioned People to Others
                        </Text>
                        <Text style={styles.showMentionsSub}>
                          Teams, Academies & Tournaments stay visible to all
                        </Text>
                      </View>
                      <Switch
                        value={!hideMentionsForOthers}
                        onValueChange={(val) => setHideMentionsForOthers(!val)}
                        trackColor={{ false: "#334155", true: STUDIO.brand }}
                        thumbColor="#FFFFFF"
                      />
                    </Pressable>

                    {entityMentions.length > 0 ? (
                      <View style={{ flexDirection: "row", gap: 8, marginBottom: 4 }}>
                        <Pressable
                          onPress={() => {
                            triggerLightHaptic();
                            setEntityMentions((prev) =>
                              prev.map((item) => ({ ...item, isVisible: true })),
                            );
                          }}
                          style={[
                            styles.privacyChip,
                            { paddingVertical: 6, paddingHorizontal: 10 },
                          ]}
                        >
                          <Eye size={12} color="#CBD5E1" />
                          <Text style={styles.privacyChipText}>
                            {tr("Show All", "सभी दिखाएँ")}
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            triggerLightHaptic();
                            setEntityMentions((prev) =>
                              prev.map((item) => ({ ...item, isVisible: false })),
                            );
                          }}
                          style={[
                            styles.privacyChip,
                            { paddingVertical: 6, paddingHorizontal: 10 },
                          ]}
                        >
                          <EyeOff size={12} color={STUDIO.brandLight} />
                          <Text style={[styles.privacyChipText, { color: STUDIO.brandLight }]}>
                            {tr("Hide All", "सभी छिपाएँ")}
                          </Text>
                        </Pressable>
                      </View>
                    ) : null}

                    <ScrollView style={{ maxHeight: 160 }}>
                      {entityMentions.map((m) => {
                        const visibleFlag = m.isVisible !== false;
                        return (
                          <View
                            key={`${m.entityType}:${m.entityId}`}
                            style={styles.mentionListRow}
                          >
                            <TeamAvatar
                              name={m.name || "U"}
                              logoUrl={m.avatarUrl}
                              size={28}
                            />
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <Text
                                style={styles.mentionListName}
                                numberOfLines={1}
                              >
                                {m.name}
                              </Text>
                              <Text
                                style={styles.mentionListSub}
                                numberOfLines={1}
                              >
                                @{m.username || m.entityType}
                                {!visibleFlag ? ` · ${tr("Hidden", "छिपा")}` : ""}
                              </Text>
                            </View>
                            <Pressable
                              hitSlop={8}
                              accessibilityLabel={
                                visibleFlag
                                  ? tr("Hide mention from viewers", "मेंशन छिपाएँ")
                                  : tr("Show mention to viewers", "मेंशन दिखाएँ")
                              }
                              onPress={() => {
                                triggerLightHaptic();
                                setEntityMentions((prev) =>
                                  prev.map((item) =>
                                    item.entityType === m.entityType &&
                                    item.entityId === m.entityId
                                      ? { ...item, isVisible: !visibleFlag }
                                      : item,
                                  ),
                                );
                              }}
                              style={{ padding: 4, marginRight: 4 }}
                            >
                              {visibleFlag ? (
                                <Eye size={14} color="#CBD5E1" />
                              ) : (
                                <EyeOff size={14} color={STUDIO.brandLight} />
                              )}
                            </Pressable>
                            <Pressable
                              hitSlop={10}
                              onPress={() => {
                                triggerLightHaptic();
                                setEntityMentions((prev) =>
                                  prev.filter(
                                    (item) =>
                                      !(
                                        item.entityType === m.entityType &&
                                        item.entityId === m.entityId
                                      ),
                                  ),
                                );
                              }}
                            >
                              <Trash2 size={14} color="#F87171" />
                            </Pressable>
                          </View>
                        );
                      })}
                    </ScrollView>

                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        setMentionedListOpen(false);
                        setStickersInitialTab("mentions");
                        setStickersOpen(true);
                      }}
                      style={styles.addMoreMentionBtn}
                    >
                      <AtSign size={13} color={STUDIO.brandLight} />
                      <Text style={styles.addMoreMentionText}>
                        Add more mentions
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}

              {activeSheet === "adjust" ? (
                <View style={styles.bottomSheet}>
                  <View style={styles.sheetHeader}>
                    <Text style={styles.sheetTitle}>Adjust</Text>
                    <View style={styles.sheetHeaderActions}>
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          pushHistory();
                          setAdjust({ ...DEFAULT_ADJUST });
                        }}
                      >
                        <Text style={styles.sheetResetText}>Reset</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setActiveSheet("none")}
                        style={styles.sheetCloseCircle}
                        hitSlop={8}
                      >
                        <X size={14} color="#FFFFFF" />
                      </Pressable>
                    </View>
                  </View>

                  <ScrollView
                    ref={adjustScrollRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    onLayout={(e) => {
                      adjustViewportRef.current = e.nativeEvent.layout.width;
                    }}
                    onContentSizeChange={(w) => {
                      adjustContentRef.current = w;
                    }}
                    contentContainerStyle={styles.adjustChipsRow}
                  >
                    {ADJUST_ITEMS.map((item) => {
                      const active = adjustKey === item.key;
                      const changed = adjust[item.key] !== 0;
                      return (
                        <Pressable
                          key={item.key}
                          onLayout={(e) => {
                            adjustLayoutsRef.current[item.key] = {
                              x: e.nativeEvent.layout.x,
                              width: e.nativeEvent.layout.width,
                            };
                          }}
                          onPress={() => handleSelectAdjustKey(item.key)}
                          style={[
                            styles.adjustChip,
                            active
                              ? styles.adjustChipActive
                              : changed
                              ? styles.adjustChipChanged
                              : styles.adjustChipIdle,
                          ]}
                        >
                          <Text
                            style={[
                              styles.adjustChipText,
                              active
                                ? { color: STUDIO.brandLight }
                                : changed
                                ? { color: "#FFFFFF" }
                                : { color: "#CBD5E1" },
                            ]}
                          >
                            {item.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  <View style={styles.rulerRow}>
                    <Pressable
                      onPress={() => {
                        triggerLightHaptic();
                        pushHistory();
                        setAdjust((prev) => ({ ...prev, [adjustKey]: 0 }));
                      }}
                      hitSlop={10}
                      accessibilityLabel="Reset current adjustment"
                    >
                      <RotateCcw size={16} color="#94A3B8" />
                    </Pressable>

                    <AdjustRulerSlider
                      min={activeAdjustMeta.min}
                      max={activeAdjustMeta.max}
                      value={currentAdjustVal}
                      onStart={() => {
                        pushHistory();
                        setIsAdjustDragging(true);
                      }}
                      onChange={(nextVal) =>
                        setAdjust((prev) => ({ ...prev, [adjustKey]: nextVal }))
                      }
                      onEnd={() => setIsAdjustDragging(false)}
                    />

                    <Text style={styles.rulerValueText}>
                      {currentAdjustVal > 0
                        ? `+${currentAdjustVal}`
                        : currentAdjustVal}
                    </Text>
                  </View>
                </View>
              ) : null}

              {activeSheet === "effects" ? (
                <View style={styles.bottomSheet}>
                  <View style={styles.sheetHeader}>
                    <View style={styles.presetToggleGroup}>
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          setPresetTab("effects");
                        }}
                        style={[
                          styles.presetTogglePill,
                          presetTab === "effects" &&
                            styles.presetTogglePillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.presetToggleText,
                            presetTab === "effects" && { color: "#FFFFFF" },
                          ]}
                        >
                          Effects
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          setPresetTab("filters");
                        }}
                        style={[
                          styles.presetTogglePill,
                          presetTab === "filters" &&
                            styles.presetTogglePillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.presetToggleText,
                            presetTab === "filters" && { color: "#FFFFFF" },
                          ]}
                        >
                          Filters
                        </Text>
                      </Pressable>
                    </View>

                    <View style={styles.sheetHeaderActions}>
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          pushHistory();
                          if (presetTab === "effects") setEffectKey("none");
                          else setFilterKey("normal");
                        }}
                      >
                        <Text style={styles.sheetResetText}>Reset</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setActiveSheet("none")}
                        style={styles.sheetCloseCircle}
                        hitSlop={8}
                      >
                        <X size={14} color="#FFFFFF" />
                      </Pressable>
                    </View>
                  </View>

                  <ScrollView
                    ref={presetScrollRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    onLayout={(e) => {
                      presetViewportRef.current = e.nativeEvent.layout.width;
                    }}
                    onContentSizeChange={(w) => {
                      presetContentRef.current = w;
                    }}
                    contentContainerStyle={styles.presetsRow}
                  >
                    {(presetTab === "effects"
                      ? EFFECT_PRESETS
                      : FILTER_PRESETS
                    ).map((p) => {
                      const active =
                        presetTab === "effects"
                          ? effectKey === p.key
                          : filterKey === p.key;
                      return (
                        <Pressable
                          key={p.key}
                          onLayout={(e) => {
                            presetLayoutsRef.current[p.key] = {
                              x: e.nativeEvent.layout.x,
                              width: e.nativeEvent.layout.width,
                            };
                          }}
                          onPress={() => handleSelectPreset(presetTab, p.key)}
                          style={styles.presetCardWrap}
                        >
                          <View
                            style={[
                              styles.presetThumb,
                              active && styles.presetThumbActive,
                            ]}
                          >
                            {mode === "media" &&
                            picked?.mediaType === "image" ? (
                              <Image
                                source={{ uri: picked.uri }}
                                style={StyleSheet.absoluteFill}
                                resizeMode="cover"
                              />
                            ) : (
                              <View
                                style={[
                                  StyleSheet.absoluteFill,
                                  { backgroundColor: textCardTheme.color },
                                ]}
                              />
                            )}
                            <View
                              style={[
                                StyleSheet.absoluteFill,
                                { backgroundColor: p.tint },
                              ]}
                            />
                            {active ? (
                              <View style={styles.presetActiveDot}>
                                <Check
                                  size={10}
                                  color="#FFFFFF"
                                  strokeWidth={3}
                                />
                              </View>
                            ) : null}
                          </View>
                          <Text
                            style={[
                              styles.presetLabel,
                              active && { color: STUDIO.brand },
                            ]}
                            numberOfLines={1}
                          >
                            {p.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              ) : null}

              <HuddleTextEditOverlay
                open={textEditOpen}
                value={textDraftValue}
                color={textDraftColor}
                fontStyle={textDraftFont}
                bgStyle={textDraftBg}
                align={textDraftAlign}
                onChangeValue={setTextDraftValue}
                onChangeColor={setTextDraftColor}
                onChangeFontStyle={setTextDraftFont}
                onChangeBgStyle={setTextDraftBg}
                onChangeAlign={setTextDraftAlign}
                onCancel={() => {
                  setTextEditOpen(false);
                  setEditingTextId(null);
                }}
                onConfirm={handleConfirmTextEdit}
              />
            </View>

            {!textEditOpen ? (
              <View style={styles.shareBar}>
                <Pressable
                  onPress={() => void handleSaveDraft()}
                  disabled={savingDraft || submitting}
                  style={({ pressed }) => [
                    styles.saveDraftBtn,
                    pressed && { opacity: 0.85 },
                  ]}
                  accessibilityLabel="Save draft"
                >
                  {savingDraft ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Bookmark size={16} color="#FFFFFF" />
                      <Text style={styles.saveDraftText}>Save</Text>
                    </>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => void handlePublish()}
                  disabled={submitting}
                  style={({ pressed }) => [
                    styles.yourHuddleBtn,
                    submitting && { opacity: 0.7 },
                    pressed && { opacity: 0.9 },
                  ]}
                  accessibilityLabel="Publish huddle"
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Sparkles size={16} color="#FFFFFF" />
                  )}
                  <Text style={styles.yourHuddleText}>
                    {submitting ? "Sharing..." : "Your Huddle"}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        )}

        {/* Discard modal */}
        <Modal
          visible={discardConfirmOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setDiscardConfirmOpen(false)}
        >
          <Pressable
            onPress={() => setDiscardConfirmOpen(false)}
            style={styles.confirmOverlay}
          >
            <Pressable onPress={() => {}} style={styles.confirmCard}>
              <Text style={styles.confirmTitle}>Discard Huddle?</Text>
              <Text style={styles.confirmSub}>
                Save this edit as a draft to finish later, or discard your
                changes.
              </Text>
              <Pressable
                onPress={async () => {
                  await handleSaveDraft();
                  setDiscardConfirmOpen(false);
                  setPhase("pick");
                  setPicked(null);
                }}
                style={styles.confirmPrimaryBtn}
              >
                <Bookmark size={15} color="#FFFFFF" />
                <Text style={styles.confirmPrimaryText}>Save Draft</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setDiscardConfirmOpen(false);
                  resetAll();
                }}
                style={styles.confirmDangerBtn}
              >
                <Text style={styles.confirmDangerText}>Discard</Text>
              </Pressable>
              <Pressable
                onPress={() => setDiscardConfirmOpen(false)}
                style={styles.confirmCancelBtn}
              >
                <Text style={styles.confirmCancelText}>Keep Editing</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>

        <HuddleStickersModal
          visible={stickersOpen}
          initialTab={stickersInitialTab}
          selectedMentions={entityMentions}
          showMentionedPeople={!hideMentionsForOthers}
          onToggleShowMentionedPeople={(show) =>
            setHideMentionsForOthers(!show)
          }
          onRemoveMention={(entityType, entityId) => {
            setEntityMentions((prev) =>
              prev.filter(
                (item) =>
                  !(
                    item.entityType === entityType && item.entityId === entityId
                  ),
              ),
            );
          }}
          onClose={() => setStickersOpen(false)}
          onAddMention={(m) => {
            setEntityMentions((prev) =>
              prev.some(
                (item) =>
                  item.entityType === m.entityType &&
                  item.entityId === m.entityId,
              )
                ? prev
                : [...prev, m],
            );
            showToast(`Mentioned @${m.username || m.name}`);
          }}
          onAddSticker={(stk) => {
            setInteractiveStickers((prev) => [...prev, stk]);
            showToast("Sticker added");
          }}
        />

        <VideoTrimmerModal
          visible={trimmerOpen}
          videoUri={picked?.mediaType === "video" ? picked.uri : null}
          maxDurationSeconds={MAX_SHORT_VIDEO_SECONDS}
          onClose={() => setTrimmerOpen(false)}
          onConfirmTrim={(range) => {
            setTrimRange(range);
            setTrimmerOpen(false);
            showToast(
              `Trim set: ${Math.round(range.startSeconds)}s – ${Math.round(range.endSeconds)}s`,
            );
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: STUDIO.bg,
  },

  /* ═══ PICKER PHASE ═══ */
  pickerRoot: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 14,
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    gap: 10,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  pickerTitle: {
    color: "#FFFFFF",
    fontSize: 16.5,
    fontWeight: "800",
    flex: 1,
    textAlign: "center",
    letterSpacing: 0.1,
  },
  draftsPillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: STUDIO.border,
    flexShrink: 0,
  },
  draftsPillBtnActive: {
    backgroundColor: STUDIO.brandSoft,
    borderColor: STUDIO.brand,
  },
  draftsPillText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "rgba(239,68,68,0.18)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.42)",
    marginBottom: 8,
  },
  errorText: {
    color: "#FCA5A5",
    fontSize: 12.5,
    fontWeight: "700",
    flex: 1,
    lineHeight: 17,
  },

  pickerHeroStage: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 18,
  },
  pickerHeroFrame: {
    width: "100%",
    flex: 1,
    maxHeight: 540,
    borderRadius: 28,
    backgroundColor: STUDIO.surface,
    borderWidth: 1,
    borderColor: STUDIO.border,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 16,
  },
  pickerHeroGlowCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: STUDIO.brandSoft,
    borderWidth: 1.5,
    borderColor: STUDIO.brandBorder,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: STUDIO.brand,
    shadowOpacity: 0.32,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  pickerHeroTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  pickerHeroSub: {
    color: STUDIO.textDim,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    paddingHorizontal: 4,
  },
  pickerHeroTapHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 99,
    backgroundColor: STUDIO.brandSoft,
    borderWidth: 1,
    borderColor: STUDIO.brandBorder,
  },
  pickerHeroTapHintText: {
    color: STUDIO.brandLight,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.1,
  },

  draftsGridWrap: {
    flexGrow: 1,
    paddingVertical: 12,
  },
  emptyDraftsBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 90,
  },
  emptyDraftsIcon: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyDraftsTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  emptyDraftsSub: {
    color: STUDIO.textMuted,
    fontSize: 13,
    textAlign: "center",
    paddingHorizontal: 28,
    lineHeight: 19,
  },
  draftsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  draftTile: {
    width: "31.5%",
    aspectRatio: 0.65,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: STUDIO.surfaceElevated,
    borderWidth: 1,
    borderColor: STUDIO.border,
  },
  draftTileImg: {
    width: "100%",
    height: "100%",
  },
  draftTileTextBg: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
  },
  draftTileTextPreview: {
    color: "#FFFFFF",
    fontSize: 11.5,
    fontWeight: "800",
    textAlign: "center",
    lineHeight: 16,
  },
  draftDeleteBtn: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(0,0,0,0.68)",
    alignItems: "center",
    justifyContent: "center",
  },
  draftLabelBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: "rgba(0,0,0,0.62)",
  },
  draftLabelText: {
    color: "#FFFFFF",
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  bottomDock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    paddingVertical: 16,
    paddingHorizontal: 10,
    marginBottom: 4,
    borderRadius: 28,
    backgroundColor: "rgba(15,19,28,0.94)",
    borderWidth: 1,
    borderColor: STUDIO.border,
  },
  dockActionBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    minWidth: 78,
  },
  dockActionBtnPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.94 }],
  },
  dockIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  dockIconGallery: {
    backgroundColor: "rgba(255,107,0,0.28)",
    borderColor: STUDIO.brand,
  },
  dockIconCamera: {
    backgroundColor: STUDIO.brand,
    borderColor: STUDIO.brandBright,
    shadowColor: STUDIO.brand,
    shadowOpacity: 0.42,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  dockIconText: {
    backgroundColor: STUDIO.skySoft,
    borderColor: STUDIO.sky,
  },
  dockLabel: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },

  /* ═══ COMPOSE PHASE ═══ */
  composeRoot: {
    flex: 1,
    paddingHorizontal: 8,
    gap: 8,
  },
  stage: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: "#0A0F1A",
    overflow: "hidden",
    position: "relative",
  },
  stageInnerCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  textCardCanvas: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    position: "relative",
    overflow: "hidden",
  },
  textCardAccentOrb: {
    position: "absolute",
    width: 340,
    height: 340,
    borderRadius: 170,
    opacity: 0.24,
    top: -60,
    right: -80,
  },
  textCardCanvasText: {
    color: "#FFFFFF",
    fontSize: 28,
    lineHeight: 35,
    fontWeight: "900",
    textAlign: "center",
  },
  textBgDotsRow: {
    position: "absolute",
    bottom: 66,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    backgroundColor: "rgba(0,0,0,0.34)",
  },
  textBgDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.65)",
  },
  textBgDotActive: {
    borderColor: "#FFFFFF",
    borderWidth: 2.5,
    transform: [{ scale: 1.15 }],
  },

  topLeftControls: {
    position: "absolute",
    top: 12,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    zIndex: 25,
  },
  rightToolbar: {
    position: "absolute",
    top: 12,
    right: 12,
    alignItems: "center",
    gap: 8,
    zIndex: 25,
  },
  toolGroup: {
    alignItems: "center",
    gap: 8,
  },
  toolDivider: {
    width: 26,
    height: 1,
    backgroundColor: STUDIO.border,
    marginVertical: 2,
  },
  toolBadge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: STUDIO.brand,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  toolBadgeText: {
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  dropletBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: STUDIO.glassBg,
    borderWidth: 1,
    borderColor: STUDIO.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  dropletBtnActive: {
    backgroundColor: STUDIO.glassBgActive,
    borderColor: STUDIO.brandLight,
  },
  dropletSm: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: STUDIO.glassBg,
    borderWidth: 1,
    borderColor: STUDIO.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  dropletDisabled: {
    opacity: 0.36,
  },

  canvasLayerPos: {
    position: "absolute",
    zIndex: 18,
  },
  canvasLayerBubble: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
  },
  layerBgSolid: {
    backgroundColor: "rgba(2,6,23,0.9)",
  },
  layerBgGlass: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.34)",
  },
  layerBgWarm: {
    backgroundColor: STUDIO.brand,
  },
  layerSelectedRing: {
    borderWidth: 1.5,
    borderColor: STUDIO.brandLight,
    borderStyle: "dashed",
  },
  canvasLayerText: {
    fontSize: 24,
    lineHeight: 30,
  },

  overlayChipsLayer: {
    position: "absolute",
    top: 64,
    left: 14,
    right: 68,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    zIndex: 16,
  },
  canvasMentionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    backgroundColor: "rgba(15,23,42,0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,107,0,0.65)",
  },
  canvasMentionText: {
    color: STUDIO.brandLight,
    fontSize: 12,
    fontWeight: "800",
  },
  canvasStickerChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: "rgba(15,23,42,0.76)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.26)",
  },
  canvasStickerText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  canvasEmojiText: {
    fontSize: 24,
  },

  layerQuickBar: {
    position: "absolute",
    bottom: 58,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 99,
    backgroundColor: "rgba(15,19,28,0.88)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    zIndex: 30,
  },
  quickActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    backgroundColor: "rgba(255,107,0,0.34)",
    borderWidth: 1,
    borderColor: STUDIO.brand,
  },
  quickActionText: {
    color: "#FFFFFF",
    fontSize: 11.5,
    fontWeight: "800",
  },
  quickIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },

  trashZone: {
    position: "absolute",
    bottom: 24,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 99,
    backgroundColor: "rgba(15,19,28,0.82)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.35)",
    zIndex: 35,
  },
  trashZoneActive: {
    backgroundColor: STUDIO.dangerSoft,
    borderColor: "#FFFFFF",
    transform: [{ scale: 1.08 }],
  },
  trashZoneText: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "800",
  },

  adjustLiveFloat: {
    position: "absolute",
    top: "44%",
    alignSelf: "center",
    width: 170,
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: "rgba(15,19,28,0.82)",
    borderWidth: 1,
    borderColor: STUDIO.borderStrong,
    zIndex: 40,
  },
  adjustLiveLabel: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 11,
    fontWeight: "700",
  },
  adjustLiveValue: {
    color: STUDIO.brandLight,
    fontSize: 22,
    fontWeight: "900",
  },
  adjustLiveBarTrack: {
    width: "100%",
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.18)",
    overflow: "hidden",
  },
  adjustLiveBarFill: {
    height: "100%",
    backgroundColor: STUDIO.brand,
    borderRadius: 2,
  },

  bottomLeftPills: {
    position: "absolute",
    left: 12,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    zIndex: 24,
  },
  glassMetaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderWidth: 1,
    borderColor: STUDIO.borderStrong,
  },
  glassMetaPillOrange: {
    backgroundColor: STUDIO.brandSoft,
    borderColor: STUDIO.brandBorder,
  },
  glassMetaPillText: {
    color: "#FFFFFF",
    fontSize: 11.5,
    fontWeight: "800",
  },

  toastPill: {
    position: "absolute",
    top: 76,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 99,
    backgroundColor: "rgba(15,19,28,0.92)",
    borderWidth: 1,
    borderColor: STUDIO.borderStrong,
    zIndex: 44,
  },
  toastText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },

  canvasErrorPill: {
    position: "absolute",
    bottom: 62,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    maxWidth: "86%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 99,
    backgroundColor: "rgba(127,29,29,0.92)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.55)",
    zIndex: 44,
  },

  /* Popovers */
  popoverAnchor: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 52,
    zIndex: 42,
  },
  popoverCard: {
    borderRadius: 20,
    backgroundColor: "rgba(15,19,28,0.96)",
    borderWidth: 1,
    borderColor: STUDIO.borderStrong,
    padding: 14,
    gap: 10,
    shadowColor: "#000",
    shadowOpacity: 0.42,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 20,
  },
  popoverHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  popoverTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    flex: 1,
  },
  popoverClose: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  popoverInput: {
    color: "#FFFFFF",
    fontSize: 14,
    lineHeight: 19,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: STUDIO.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 62,
    textAlignVertical: "top",
  },
  popoverLabel: {
    color: "rgba(255,255,255,0.68)",
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 2,
  },
  privacyRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  privacyChip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: STUDIO.border,
  },
  privacyChipActive: {
    backgroundColor: STUDIO.brandSoft,
    borderColor: STUDIO.brand,
  },
  privacyChipText: {
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "700",
  },
  sportChipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  sportChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: STUDIO.border,
  },
  sportChipActive: {
    backgroundColor: STUDIO.brand,
    borderColor: STUDIO.brand,
  },
  sportChipText: {
    color: "#CBD5E1",
    fontSize: 12.5,
    fontWeight: "700",
  },
  showMentionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: STUDIO.border,
    marginBottom: 8,
  },
  showMentionsLabel: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "700",
  },
  showMentionsSub: {
    color: "rgba(255,255,255,0.58)",
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },
  mentionListRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  mentionListName: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "700",
  },
  mentionListSub: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 11.5,
    marginTop: 1,
  },
  addMoreMentionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: STUDIO.brandSoft,
    borderWidth: 1,
    borderColor: STUDIO.brandBorder,
    marginTop: 4,
  },
  addMoreMentionText: {
    color: STUDIO.brandLight,
    fontSize: 12.5,
    fontWeight: "800",
  },

  /* Bottom sheets */
  bottomSheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(15,19,28,0.96)",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderTopColor: STUDIO.border,
    paddingTop: 10,
    paddingBottom: 14,
    zIndex: 42,
    gap: 10,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    gap: 10,
  },
  sheetTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  sheetHeaderActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  sheetResetText: {
    color: STUDIO.brandLight,
    fontSize: 12.5,
    fontWeight: "800",
  },
  sheetCloseCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },

  adjustChipsRow: {
    paddingHorizontal: 16,
    gap: 8,
    paddingVertical: 4,
  },
  adjustChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
  },
  adjustChipIdle: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderColor: STUDIO.border,
  },
  adjustChipChanged: {
    backgroundColor: "rgba(255,255,255,0.16)",
    borderColor: "rgba(255,255,255,0.32)",
  },
  adjustChipActive: {
    backgroundColor: STUDIO.brandSoft,
    borderColor: STUDIO.brand,
  },
  adjustChipText: {
    fontSize: 12.5,
    fontWeight: "700",
  },

  rulerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 2,
  },
  rulerTrack: {
    flex: 1,
    height: 44,
    position: "relative",
    justifyContent: "center",
  },
  rulerTicksRow: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rulerTick: {
    width: 1.5,
    backgroundColor: "rgba(255,255,255,0.24)",
  },
  rulerTickMinor: {
    height: 6,
  },
  rulerTickMajor: {
    height: 12,
    backgroundColor: "rgba(255,255,255,0.36)",
  },
  rulerTickCenter: {
    height: 18,
    backgroundColor: "#FFFFFF",
  },
  rulerFill: {
    position: "absolute",
    top: "50%",
    marginTop: -1.5,
    height: 3,
    backgroundColor: STUDIO.brand,
    borderRadius: 2,
  },
  rulerThumb: {
    position: "absolute",
    top: "50%",
    marginTop: -10,
    marginLeft: -10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 3,
    borderColor: STUDIO.brand,
    shadowColor: STUDIO.brand,
    shadowOpacity: 0.5,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  rulerValueText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
    minWidth: 42,
    textAlign: "right",
  },

  presetToggleGroup: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 99,
    padding: 3,
  },
  presetTogglePill: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 99,
  },
  presetTogglePillActive: {
    backgroundColor: STUDIO.brand,
  },
  presetToggleText: {
    color: "#CBD5E1",
    fontSize: 12.5,
    fontWeight: "800",
  },

  presetsRow: {
    paddingHorizontal: 16,
    gap: 10,
    paddingVertical: 4,
  },
  presetCardWrap: {
    alignItems: "center",
    gap: 6,
    width: 76,
  },
  presetThumb: {
    width: 76,
    height: 76,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  presetThumbActive: {
    borderColor: STUDIO.brand,
  },
  presetActiveDot: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: STUDIO.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  presetLabel: {
    color: "#CBD5E1",
    fontSize: 11.5,
    fontWeight: "700",
    textAlign: "center",
  },

  /* Share bar */
  shareBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  saveDraftBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: STUDIO.borderStrong,
  },
  saveDraftText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "800",
  },
  yourHuddleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 14,
    backgroundColor: STUDIO.brand,
    shadowColor: STUDIO.brand,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  yourHuddleText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.2,
  },

  /* Confirm modal */
  confirmOverlay: {
    flex: 1,
    backgroundColor: "rgba(2,6,23,0.72)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  confirmCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#111827",
    borderRadius: 22,
    padding: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: STUDIO.borderStrong,
  },
  confirmTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  confirmSub: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 4,
  },
  confirmPrimaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 46,
    borderRadius: 12,
    backgroundColor: STUDIO.brand,
  },
  confirmPrimaryText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  confirmDangerBtn: {
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(239,68,68,0.16)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.42)",
  },
  confirmDangerText: {
    color: "#FCA5A5",
    fontSize: 14,
    fontWeight: "800",
  },
  confirmCancelBtn: {
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmCancelText: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 14,
    fontWeight: "700",
  },
});

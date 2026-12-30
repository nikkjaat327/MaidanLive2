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
import { ResizeMode, Video } from "expo-av";
import {
  ArrowLeft,
  AtSign,
  Bookmark,
  Camera,
  Check,
  Eye,
  EyeOff,
  Globe,
  ImagePlus,
  Lock,
  Minus,
  Music,
  Pencil,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Shapes,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Users,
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
} from "../../services/communityApi";
import { teamsApi, type MyTeamItem } from "../../services/teamsApi";
import {
  HuddleStickersModal,
  type HuddleStickerDrawerTab,
} from "./HuddleStickersModal";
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
import { extractApiError } from "../../api/client";
import { scrollTabIntoSmartView } from "../../utils/smartTabScroll";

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

interface CanvasTextLayer {
  id: string;
  text: string;
  color: string;
  fontStyle: StoryFontStyle;
  bgStyle: StoryTextBgStyle;
  align: StoryTextAlign;
  x: number; // % 0..100
  y: number; // % 0..100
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

/* ──────────────── 33-Tick Ruler Touch Slider ──────────────── */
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
  const valueRef = useRef(value);
  const onStartRef = useRef(onStart);
  const onChangeRef = useRef(onChange);
  const onEndRef = useRef(onEnd);

  minRef.current = min;
  maxRef.current = max;
  valueRef.current = value;
  onStartRef.current = onStart;
  onChangeRef.current = onChange;
  onEndRef.current = onEnd;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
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
      onPanResponderRelease: () => {
        onEndRef.current();
      },
      onPanResponderTerminate: () => {
        onEndRef.current();
      },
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

/* ──────────────── Draggable Canvas Text Layer ──────────────── */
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
          if (now - lastTapRef.current < 340) {
            onEdit(currentId);
          }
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
                    ? "#FF6B00"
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

/* ──────────────── Main Huddle Studio Modal ──────────────── */
export function HuddleStudioModal({
  open,
  initialMode = "pick",
  onClose,
  onCreated,
}: {
  open: boolean;
  initialMode?: "pick" | "text";
  onClose: () => void;
  onCreated: (huddle: HuddleItem) => void;
}) {
  const insets = useSafeAreaInsets();
  useSingleActiveForm("huddle-studio", open, onClose);
  const [phase, setPhase] = useState<StudioPhase>("pick");
  const [mode, setMode] = useState<"media" | "text">("media");
  const [picked, setPicked] = useState<PickedStoryMedia | null>(null);
  const [textCardBody, setTextCardBody] = useState("");
  const [textBgKey, setTextBgKey] = useState("ember");

  // Stage measurements
  const [stageSize, setStageSize] = useState({ width: 380, height: 620 });

  // Base media transform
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

  // Filters, Effects, 9 Adjustments
  const [filterKey, setFilterKey] = useState("normal");
  const [effectKey, setEffectKey] = useState("none");
  const [adjustKey, setAdjustKey] = useState<StoryAdjustKey>("brightness");
  const [adjust, setAdjust] = useState<StoryAdjustValues>({
    ...DEFAULT_ADJUST,
  });
  const [isAdjustDragging, setIsAdjustDragging] = useState(false);

  // Bottom sheets & popovers
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>("none");
  const [presetTab, setPresetTab] = useState<PresetTab>("effects");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mentionedListOpen, setMentionedListOpen] = useState(false);
  const [hideMentionsForOthers, setHideMentionsForOthers] = useState(false);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);

  // Adjust / Preset smart horizontal scroll refs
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

  // Draggable text layers + fullscreen edit overlay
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

  // Stickers & mentions modal
  const [stickersOpen, setStickersOpen] = useState(false);
  const [stickersInitialTab, setStickersInitialTab] =
    useState<HuddleStickerDrawerTab>("mentions");
  const [entityMentions, setEntityMentions] = useState<HuddleMentionEntity[]>(
    [],
  );
  const [interactiveStickers, setInteractiveStickers] = useState<
    HuddleStickerItem[]
  >([]);

  // Undo / Redo history stack
  const [historyPast, setHistoryPast] = useState<EditorSnapshot[]>([]);
  const [historyFuture, setHistoryFuture] = useState<EditorSnapshot[]>([]);

  // Drafts view
  const [drafts, setDrafts] = useState<SavedHuddleDraft[]>([]);
  const [draftsViewOpen, setDraftsViewOpen] = useState(false);

  // Story metadata
  const [caption, setCaption] = useState("");
  const [sport, setSport] = useState("Cricket");
  const [privacy, setPrivacy] = useState<"public" | "followers" | "team_only">(
    "public",
  );
  const [myTeams, setMyTeams] = useState<MyTeamItem[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");

  // Status / toast
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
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
    setEntityMentions([]);
    setInteractiveStickers([]);
    setHistoryPast([]);
    setHistoryFuture([]);
    setDraftsViewOpen(false);
    setCaption("");
    setSport("Cricket");
    setPrivacy("public");
    setSelectedTeamId("");
    setError(null);
    setToast(null);
  }, []);

  useEffect(() => {
    if (open) {
      resetAll();
      if (initialMode === "text") {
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
        .catch(() => {
          setMyTeams([]);
        });
    }
  }, [open, initialMode, resetAll]);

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
    const previous = historyPast[historyPast.length - 1];
    setHistoryPast((prev) => prev.slice(0, -1));
    setHistoryFuture((prev) => [currentSnapshot(), ...prev.slice(0, 24)]);
    applySnapshot(previous);
  }, [historyPast, currentSnapshot, applySnapshot]);

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0) return;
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

  // Base canvas pinch-zoom & pan when zoomed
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

  /* ───── Picker Handlers ───── */
  const handlePickGallery = async () => {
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

  /* ───── Draft Handlers ───── */
  const handleSaveDraft = async () => {
    if (savingDraft) return;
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
    const next = await deleteHuddleDraft(id);
    setDrafts(next);
  };

  /* ───── Text Layer Overlay Handlers ───── */
  const openNewTextLayer = () => {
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

  /* ───── Publish Handler ───── */
  const handlePublish = async () => {
    setError(null);
    if (mode === "text" && !textCardBody.trim()) {
      setError("Please write something for your text huddle.");
      return;
    }
    if (mode === "media" && !picked) {
      setError("Please select a photo or video first.");
      return;
    }
    if (privacy === "team_only" && !selectedTeamId) {
      setSettingsOpen(true);
      setError(
        myTeams.length > 0
          ? "Please select a team for a team-only Huddle."
          : "You are not in any team yet. Switch privacy to Public or Followers.",
      );
      return;
    }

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
        }));
      const entityMentionsPayload = entityMentions.filter(
        (m) =>
          m.entityType === "team" ||
          m.entityType === "academy" ||
          m.entityType === "tournament",
      );

      if (mode === "text") {
        const created = await communityApi.createHuddle({
          mediaType: "text",
          caption: combinedCaption,
          textCard: { text: textCardBody.trim(), bgStyle: textBgKey },
          sportType: sport,
          privacy,
          teamId: privacy === "team_only" ? selectedTeamId : undefined,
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
        typeof picked!.durationSeconds === "number" &&
        picked!.durationSeconds > MAX_SHORT_VIDEO_SECONDS + 0.15
      ) {
        showToast("Trimming video to 15s...");
        const trimmed = await trimVideoViaServer({
          uri: picked!.uri,
          name: picked!.name,
          mimeType: picked!.mimeType,
          startSec: 0,
          durationSec: MAX_SHORT_VIDEO_SECONDS,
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
        caption: combinedCaption,
        sportType: sport,
        privacy,
        teamId: privacy === "team_only" ? selectedTeamId : undefined,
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
        extractApiError(err, "Could not publish huddle. Please try again."),
      );
    } finally {
      if (trimCleanup) trimCleanup();
      setSubmitting(false);
    }
  };

  /* ───── Back / Discard Guard ───── */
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

  /* ───── Computed Visual Overlays for All 9 Adjustments ───── */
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
      ? { label: "Public", Icon: Globe }
      : privacy === "followers"
      ? { label: "Followers", Icon: Users }
      : { label: "Team", Icon: Lock };

  const adjustFillPct =
    ((currentAdjustVal - activeAdjustMeta.min) /
      Math.max(1, activeAdjustMeta.max - activeAdjustMeta.min)) *
    100;

  const handleSelectAdjustKey = (key: StoryAdjustKey) => {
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
    pushHistory();
    const idx = MEDIA_SHAPE_CYCLE.indexOf(mediaShape);
    const next = MEDIA_SHAPE_CYCLE[(idx + 1) % MEDIA_SHAPE_CYCLE.length];
    setMediaShape(next);
    showToast(`Shape: ${MEDIA_SHAPE_LABELS[next]}`);
  };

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
          {
            paddingTop: Math.max(insets.top, 8),
            paddingBottom: Math.max(insets.bottom, 10),
          },
        ]}
      >
        {/* ═══════════════ PHASE 1: PICKER (3 BOTTOM ICONS) ═══════════════ */}
        {phase === "pick" ? (
          <View style={styles.pickerRoot}>
            {/* Top Header */}
            <View style={styles.pickerHeader}>
              <Pressable
                onPress={handleBackPress}
                style={styles.dropletSm}
                accessibilityLabel="Close huddle studio"
              >
                {draftsViewOpen ? (
                  <ArrowLeft size={19} color="#FFFFFF" />
                ) : (
                  <X size={19} color="#FFFFFF" />
                )}
              </Pressable>

              <Text style={styles.pickerTitle}>
                {draftsViewOpen
                  ? `Drafts (${drafts.length})`
                  : "Add to Your Huddle"}
              </Text>

              <Pressable
                onPress={() => setDraftsViewOpen((v) => !v)}
                style={[
                  styles.draftsPillBtn,
                  draftsViewOpen && styles.draftsPillBtnActive,
                ]}
              >
                <Bookmark
                  size={13}
                  color={draftsViewOpen ? "#FF8C33" : "#FFFFFF"}
                />
                <Text
                  style={[
                    styles.draftsPillText,
                    draftsViewOpen && { color: "#FF8C33" },
                  ]}
                >
                  {drafts.length}
                </Text>
              </Pressable>
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Center Stage */}
            {draftsViewOpen ? (
              <ScrollView contentContainerStyle={styles.draftsGridWrap}>
                {drafts.length === 0 ? (
                  <View style={styles.emptyDraftsBox}>
                    <Bookmark size={30} color="rgba(255,255,255,0.38)" />
                    <Text style={styles.emptyDraftsTitle}>
                      No saved drafts yet
                    </Text>
                    <Text style={styles.emptyDraftsSub}>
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
                          style={styles.draftTile}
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
                            hitSlop={8}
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
                  style={styles.pickerHeroFrame}
                >
                  <View style={styles.pickerHeroGlowCircle}>
                    <Sparkles size={34} color="#FF8C33" />
                  </View>
                  <Text style={styles.pickerHeroTitle}>Create a Huddle</Text>
                  <Text style={styles.pickerHeroSub}>
                    Share match moments, live scores, polls, @mentions & styled
                    text cards for 24 hours.
                  </Text>
                  <View style={styles.pickerHeroTapHint}>
                    <ImagePlus size={15} color="#FF8C33" />
                    <Text style={styles.pickerHeroTapHintText}>
                      Tap to open Gallery
                    </Text>
                  </View>
                </Pressable>
              </View>
            )}

            {/* Bottom 3-Icon Dock: Gallery | Camera | Text */}
            <View style={styles.bottomDock}>
              <Pressable
                onPress={() => void handlePickGallery()}
                style={({ pressed }) => [
                  styles.dockActionBtn,
                  pressed && styles.dockActionBtnPressed,
                ]}
              >
                <View style={[styles.dockIconCircle, styles.dockIconGallery]}>
                  <ImagePlus size={22} color="#FFFFFF" />
                </View>
                <Text style={styles.dockLabel}>Gallery</Text>
              </Pressable>

              <Pressable
                onPress={() => void handleCaptureCamera()}
                style={({ pressed }) => [
                  styles.dockActionBtn,
                  pressed && styles.dockActionBtnPressed,
                ]}
              >
                <View style={[styles.dockIconCircle, styles.dockIconCamera]}>
                  <Camera size={24} color="#FFFFFF" />
                </View>
                <Text style={styles.dockLabel}>Camera</Text>
              </Pressable>

              <Pressable
                onPress={handleChooseTextStory}
                style={({ pressed }) => [
                  styles.dockActionBtn,
                  pressed && styles.dockActionBtnPressed,
                ]}
              >
                <View style={[styles.dockIconCircle, styles.dockIconText]}>
                  <Type size={22} color="#FFFFFF" />
                </View>
                <Text style={styles.dockLabel}>Text</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          /* ═══════════════ PHASE 2: FULLSCREEN STUDIO EDITOR ═══════════════ */
          <View style={styles.composeRoot}>
            {/* Main Fullscreen Rounded Stage */}
            <View
              onLayout={(e: LayoutChangeEvent) => {
                setStageSize({
                  width: Math.max(200, e.nativeEvent.layout.width),
                  height: Math.max(300, e.nativeEvent.layout.height),
                });
              }}
              style={styles.stage}
            >
              {/* Base Media or Text Card */}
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
                    {/* Subtle diagonal highlight matching web gradient feel */}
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

                    {/* Background style dots */}
                    <View style={styles.textBgDotsRow}>
                      {TEXT_BG_STYLES.map((b) => {
                        const active = b.key === textBgKey;
                        return (
                          <Pressable
                            key={b.key}
                            onPress={(e) => {
                              e.stopPropagation();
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
                          isMuted
                        />
                      ) : (
                        <Image
                          source={{ uri: picked.uri }}
                          style={StyleSheet.absoluteFill}
                          resizeMode="contain"
                        />
                      )}
                    </View>

                    {/* Filter, Effect & All 9 Adjustments visual tint overlays */}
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

              {/* Draggable Text Layers */}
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

              {/* Interactive Sticker & Mention Badges on Canvas */}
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
                        hitSlop={6}
                        onPress={(e) => {
                          e.stopPropagation();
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
                        <X size={11} color="#FF8C33" />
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
                        hitSlop={6}
                        onPress={() =>
                          setInteractiveStickers((prev) =>
                            prev.filter((s) => s.id !== stk.id),
                          )
                        }
                      >
                        <X size={11} color="rgba(255,255,255,0.85)" />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}

              {/* Top-Left Translucent Glass-Drop Controls: Back | Undo | Redo | Reset */}
              {!textEditOpen ? (
                <View style={styles.topLeftControls}>
                  <Pressable
                    onPress={handleBackPress}
                    style={styles.dropletBtn}
                    accessibilityLabel="Back"
                  >
                    <ArrowLeft size={20} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    onPress={handleUndo}
                    disabled={historyPast.length === 0}
                    style={[
                      styles.dropletSm,
                      historyPast.length === 0 && styles.dropletDisabled,
                    ]}
                    accessibilityLabel="Undo"
                  >
                    <Undo2 size={16} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    onPress={handleRedo}
                    disabled={historyFuture.length === 0}
                    style={[
                      styles.dropletSm,
                      historyFuture.length === 0 && styles.dropletDisabled,
                    ]}
                    accessibilityLabel="Redo"
                  >
                    <Redo2 size={16} color="#FFFFFF" />
                  </Pressable>
                  {hasEdits ? (
                    <Pressable
                      onPress={handleResetEdits}
                      style={styles.dropletSm}
                      accessibilityLabel="Reset edits"
                    >
                      <RotateCcw size={15} color="#FFFFFF" />
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              {/* Right-Side Vertical Translucent Glass-Drop Toolbar (Exact Web App Order, @ Last) */}
              {!textEditOpen ? (
                <View style={styles.rightToolbar}>
                  <Pressable
                    onPress={openNewTextLayer}
                    style={styles.dropletBtn}
                    accessibilityLabel="Add text"
                  >
                    <Type size={20} color="#FFFFFF" />
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setActiveSheet("none");
                      setStickersInitialTab("emoji");
                      setStickersOpen(true);
                    }}
                    style={[
                      styles.dropletBtn,
                      interactiveStickers.length > 0 && styles.dropletBtnActive,
                    ]}
                    accessibilityLabel="Stickers"
                  >
                    <Smile size={20} color="#FFFFFF" />
                  </Pressable>

                  <Pressable
                    onPress={() => {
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
                    accessibilityLabel="Effects and filters"
                  >
                    <Sparkles size={20} color="#FFFFFF" />
                  </Pressable>

                  <Pressable
                    onPress={() => {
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
                    accessibilityLabel="Adjust"
                  >
                    <SlidersHorizontal size={19} color="#FFFFFF" />
                  </Pressable>

                  {mode === "media" ? (
                    <>
                      <Pressable
                        onPress={() => {
                          pushHistory();
                          setRotation((r) => (r + 90) % 360);
                        }}
                        style={[
                          styles.dropletBtn,
                          rotation !== 0 && styles.dropletBtnActive,
                        ]}
                        accessibilityLabel="Rotate media"
                      >
                        <RotateCw size={18} color="#FFFFFF" />
                      </Pressable>
                      <Pressable
                        onPress={cycleMediaShape}
                        style={[
                          styles.dropletBtn,
                          mediaShape !== "rounded" && styles.dropletBtnActive,
                        ]}
                        accessibilityLabel="Media shape"
                      >
                        <Shapes size={18} color="#FFFFFF" />
                      </Pressable>
                    </>
                  ) : null}

                  <Pressable
                    onPress={() => showToast("Music library coming soon")}
                    style={styles.dropletBtn}
                    accessibilityLabel="Music"
                  >
                    <Music size={19} color="#FFFFFF" />
                  </Pressable>

                  {/* @ Mention always LAST */}
                  <Pressable
                    onPress={() => {
                      setActiveSheet("none");
                      setStickersInitialTab("mentions");
                      setStickersOpen(true);
                    }}
                    style={[
                      styles.dropletBtn,
                      entityMentions.length > 0 && styles.dropletBtnActive,
                    ]}
                    accessibilityLabel="Mention people or teams"
                  >
                    <AtSign size={20} color="#FFFFFF" />
                    {entityMentions.length > 0 ? (
                      <View style={styles.mentionBadge}>
                        <Text style={styles.mentionBadgeText}>
                          {entityMentions.length}
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                </View>
              ) : null}

              {/* Live Center Indicator Bar while Dragging Adjust Ruler */}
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

              {/* Selected Text Layer Quick Control Bar */}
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
                  >
                    <RotateCcw size={13} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    onPress={() => {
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
                  >
                    <RotateCw size={13} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    onPress={() => {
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
                  >
                    <Minus size={13} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    onPress={() => {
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
                  >
                    <Plus size={13} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    onPress={() => {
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
                  >
                    <Trash2 size={13} color="#FFFFFF" />
                  </Pressable>
                </View>
              ) : null}

              {/* Drag-to-Trash Drop Zone */}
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

              {/* Floating Toast */}
              {toast ? (
                <View pointerEvents="none" style={styles.toastPill}>
                  <Text style={styles.toastText}>{toast}</Text>
                </View>
              ) : null}

              {/* Error Banner */}
              {error ? (
                <Pressable
                  onPress={() => setError(null)}
                  style={styles.canvasErrorPill}
                >
                  <Text style={styles.errorText}>{error}</Text>
                </Pressable>
              ) : null}

              {/* Bottom-Left Pills: Audience & N Tagged */}
              {activeSheet === "none" && !textEditOpen && !trashState.active ? (
                <View style={styles.bottomLeftPills}>
                  <Pressable
                    onPress={() => {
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
                        setSettingsOpen(false);
                        setMentionedListOpen((v) => !v);
                      }}
                      style={[styles.glassMetaPill, styles.glassMetaPillOrange]}
                    >
                      {hideMentionsForOthers ? (
                        <EyeOff size={12} color="#FF8C33" />
                      ) : (
                        <Eye size={12} color="#FF8C33" />
                      )}
                      <Text
                        style={[styles.glassMetaPillText, { color: "#FF8C33" }]}
                      >
                        {entityMentions.length} tagged
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              {/* Huddle Details Popover (Caption, Sport, Privacy) */}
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
                        hitSlop={8}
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

                    <Text style={styles.popoverLabel}>Privacy</Text>
                    <View style={styles.privacyRow}>
                      {(
                        [
                          { key: "public", label: "Public", Icon: Globe },
                          { key: "followers", label: "Followers", Icon: Users },
                          { key: "team_only", label: "Team", Icon: Lock },
                        ] as const
                      ).map(({ key, label, Icon }) => {
                        const active = privacy === key;
                        return (
                          <Pressable
                            key={key}
                            onPress={() => setPrivacy(key)}
                            style={[
                              styles.privacyChip,
                              active && styles.privacyChipActive,
                            ]}
                          >
                            <Icon
                              size={12}
                              color={active ? "#FF8C33" : "#CBD5E1"}
                            />
                            <Text
                              style={[
                                styles.privacyChipText,
                                active && { color: "#FF8C33" },
                              ]}
                            >
                              {label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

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
                                  onPress={() => setSelectedTeamId(tm.id)}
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
                            onPress={() => setSport(sp)}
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
                  </View>
                </KeyboardAvoidingView>
              ) : null}

              {/* Mentioned People List + "Show Mentioned People to Others" Toggle */}
              {mentionedListOpen ? (
                <View style={styles.popoverAnchor}>
                  <View style={styles.popoverCard}>
                    <View style={styles.popoverHeader}>
                      <Text style={styles.popoverTitle}>
                        Mentioned People ({entityMentions.length})
                      </Text>
                      <Pressable
                        onPress={() => setMentionedListOpen(false)}
                        hitSlop={8}
                      >
                        <X size={16} color="rgba(255,255,255,0.75)" />
                      </Pressable>
                    </View>

                    <Pressable
                      onPress={() => setHideMentionsForOthers((v) => !v)}
                      style={styles.showMentionsRow}
                    >
                      {hideMentionsForOthers ? (
                        <EyeOff size={15} color="#FF6B00" />
                      ) : (
                        <Eye size={15} color="#FF6B00" />
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={styles.showMentionsLabel}>
                          Show Mentioned People to Others
                        </Text>
                        <Text style={styles.showMentionsSub}>
                          Teams, Academies &amp; Tournaments stay visible to all
                        </Text>
                      </View>
                      <Switch
                        value={!hideMentionsForOthers}
                        onValueChange={(val) => setHideMentionsForOthers(!val)}
                        trackColor={{ false: "#334155", true: "#FF6B00" }}
                        thumbColor="#FFFFFF"
                      />
                    </Pressable>

                    <ScrollView style={{ maxHeight: 160 }}>
                      {entityMentions.map((m) => (
                        <View
                          key={`${m.entityType}:${m.entityId}`}
                          style={styles.mentionListRow}
                        >
                          <TeamAvatar
                            name={m.name || "U"}
                            logoUrl={m.avatarUrl}
                            size={28}
                          />
                          <View style={{ flex: 1 }}>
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
                            </Text>
                          </View>
                          <Pressable
                            hitSlop={8}
                            onPress={() =>
                              setEntityMentions((prev) =>
                                prev.filter(
                                  (item) =>
                                    !(
                                      item.entityType === m.entityType &&
                                      item.entityId === m.entityId
                                    ),
                                ),
                              )
                            }
                          >
                            <Trash2 size={14} color="#F87171" />
                          </Pressable>
                        </View>
                      ))}
                    </ScrollView>

                    <Pressable
                      onPress={() => {
                        setMentionedListOpen(false);
                        setStickersInitialTab("mentions");
                        setStickersOpen(true);
                      }}
                      style={styles.addMoreMentionBtn}
                    >
                      <AtSign size={13} color="#FF8C33" />
                      <Text style={styles.addMoreMentionText}>
                        Add more mentions
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}

              {/* Adjust Compact Bottom Sheet (All 9 Adjustments + 33-Tick Ruler) */}
              {activeSheet === "adjust" ? (
                <View style={styles.bottomSheet}>
                  <View style={styles.sheetHeader}>
                    <Text style={styles.sheetTitle}>Adjust</Text>
                    <View style={styles.sheetHeaderActions}>
                      <Pressable
                        onPress={() => {
                          pushHistory();
                          setAdjust({ ...DEFAULT_ADJUST });
                        }}
                      >
                        <Text style={styles.sheetResetText}>Reset</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setActiveSheet("none")}
                        style={styles.sheetCloseCircle}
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
                                ? { color: "#FF8C33" }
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
                        pushHistory();
                        setAdjust((prev) => ({ ...prev, [adjustKey]: 0 }));
                      }}
                      hitSlop={8}
                      accessibilityLabel="Reset current adjustment"
                    >
                      <RotateCcw size={15} color="#94A3B8" />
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

              {/* Effects & Filters Compact Bottom Sheet */}
              {activeSheet === "effects" ? (
                <View style={styles.bottomSheet}>
                  <View style={styles.sheetHeader}>
                    <View style={styles.presetToggleGroup}>
                      <Pressable
                        onPress={() => setPresetTab("effects")}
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
                        onPress={() => setPresetTab("filters")}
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
                              active && { color: "#FF6B00" },
                            ]}
                          >
                            {p.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              ) : null}

              {/* Fullscreen Text Edit Overlay (Exact Web Port) */}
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

            {/* Compact Bottom Sharing Bar: Save | Your Huddle */}
            {!textEditOpen ? (
              <View style={styles.shareBar}>
                <Pressable
                  onPress={() => void handleSaveDraft()}
                  disabled={savingDraft || submitting}
                  style={styles.saveDraftBtn}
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
                  style={[styles.yourHuddleBtn, submitting && { opacity: 0.7 }]}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : null}
                  <Text style={styles.yourHuddleText}>
                    {submitting ? "Sharing..." : "Your Huddle"}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        )}

        {/* Discard / Save Draft Confirm Modal */}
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

        {/* Stickers & Universal @Mentions Modal (multi-select enabled) */}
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
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#05070D",
  },
  /* ─── Picker Phase ─── */
  pickerRoot: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 14,
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  pickerTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  draftsPillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  draftsPillBtnActive: {
    backgroundColor: "rgba(255,107,0,0.22)",
    borderColor: "#FF6B00",
  },
  draftsPillText: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "800",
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
    backgroundColor: "#0D1322",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 14,
  },
  pickerHeroGlowCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: "rgba(255,107,0,0.16)",
    borderWidth: 1.5,
    borderColor: "rgba(255,107,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  pickerHeroTitle: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  pickerHeroSub: {
    color: "rgba(226,232,240,0.72)",
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: "center",
  },
  pickerHeroTapHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: "rgba(255,107,0,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,107,0,0.38)",
  },
  pickerHeroTapHintText: {
    color: "#FF8C33",
    fontSize: 12.5,
    fontWeight: "800",
  },
  draftsGridWrap: {
    flexGrow: 1,
    paddingVertical: 12,
  },
  emptyDraftsBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 90,
  },
  emptyDraftsTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  emptyDraftsSub: {
    color: "rgba(255,255,255,0.58)",
    fontSize: 13,
    textAlign: "center",
    paddingHorizontal: 28,
  },
  draftsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  draftTile: {
    width: "31.5%",
    aspectRatio: 0.65,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  draftTileImg: {
    width: "100%",
    height: "100%",
  },
  draftTileTextBg: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  draftTileTextPreview: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    textAlign: "center",
  },
  draftDeleteBtn: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  draftLabelBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 7,
    paddingVertical: 5,
    backgroundColor: "rgba(0,0,0,0.58)",
  },
  draftLabelText: {
    color: "#FFFFFF",
    fontSize: 10.5,
    fontWeight: "700",
  },
  /* Bottom 3-Icon Dock */
  bottomDock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    paddingVertical: 14,
    paddingHorizontal: 10,
    marginBottom: 4,
    borderRadius: 26,
    backgroundColor: "rgba(15,19,28,0.92)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  dockActionBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minWidth: 78,
  },
  dockActionBtnPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.96 }],
  },
  dockIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  dockIconGallery: {
    backgroundColor: "rgba(255,107,0,0.28)",
    borderColor: "#FF6B00",
  },
  dockIconCamera: {
    backgroundColor: "#FF6B00",
    borderColor: "#FF9A4D",
  },
  dockIconText: {
    backgroundColor: "rgba(56,189,248,0.24)",
    borderColor: "#38BDF8",
  },
  dockLabel: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },

  /* ─── Compose Phase ─── */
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
  /* Glass-Drop Buttons */
  topLeftControls: {
    position: "absolute",
    top: 12,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    zIndex: 25,
  },
  rightToolbar: {
    position: "absolute",
    top: 12,
    right: 12,
    alignItems: "center",
    gap: 9,
    zIndex: 25,
  },
  dropletBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.38)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.24)",
    alignItems: "center",
    justifyContent: "center",
  },
  dropletBtnActive: {
    backgroundColor: "rgba(255,107,0,0.48)",
    borderColor: "#FF8C33",
  },
  dropletSm: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.38)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.24)",
    alignItems: "center",
    justifyContent: "center",
  },
  dropletDisabled: {
    opacity: 0.36,
  },
  mentionBadge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: "#FF6B00",
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  mentionBadgeText: {
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: "900",
  },
  /* Canvas Text Layers */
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
    backgroundColor: "#FF6B00",
  },
  layerSelectedRing: {
    borderWidth: 1.5,
    borderColor: "#FF8C33",
    borderStyle: "dashed",
  },
  canvasLayerText: {
    fontSize: 24,
    lineHeight: 30,
  },
  /* Stickers & Mention chips on canvas */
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
    color: "#FF8C33",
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
  /* Selected Layer Quick Controls */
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
    borderColor: "#FF6B00",
  },
  quickActionText: {
    color: "#FFFFFF",
    fontSize: 11.5,
    fontWeight: "800",
  },
  quickIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  /* Trash Drop Zone */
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
    backgroundColor: "rgba(239,68,68,0.9)",
    borderColor: "#FFFFFF",
    transform: [{ scale: 1.08 }],
  },
  trashZoneText: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "800",
  },
  /* Adjust Live Floating Indicator */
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
    backgroundColor: "rgba(15,19,28,0.78)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    zIndex: 40,
  },
  adjustLiveLabel: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 11,
    fontWeight: "700",
  },
  adjustLiveValue: {
    color: "#FF8C33",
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
    backgroundColor: "#FF6B00",
    borderRadius: 2,
  },
  /* Bottom-Left Pills */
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
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.46)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.24)",
  },
  glassMetaPillOrange: {
    backgroundColor: "rgba(255,107,0,0.2)",
    borderColor: "rgba(255,140,51,0.65)",
  },
  glassMetaPillText: {
    color: "#FFFFFF",
    fontSize: 11.5,
    fontWeight: "800",
  },
  /* Popover Card (Details & Mentioned List) */
  popoverAnchor: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 52,
    zIndex: 42,
  },
  popoverCard: {
    borderRadius: 20,
    backgroundColor: "rgba(15,19,28,0.95)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    padding: 14,
    gap: 10,
  },
  popoverHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  popoverTitle: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "800",
  },
  popoverLabel: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  popoverInput: {
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    color: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    minHeight: 42,
    maxHeight: 90,
  },
  privacyRow: {
    flexDirection: "row",
    gap: 8,
  },
  privacyChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    height: 34,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  privacyChipActive: {
    backgroundColor: "rgba(255,107,0,0.2)",
    borderColor: "#FF6B00",
  },
  privacyChipText: {
    color: "#CBD5E1",
    fontSize: 11.5,
    fontWeight: "800",
  },
  sportChipsRow: {
    gap: 7,
    paddingVertical: 2,
  },
  sportChip: {
    paddingHorizontal: 12,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  sportChipActive: {
    backgroundColor: "#FF6B00",
    borderColor: "#FF8C33",
  },
  sportChipText: {
    color: "#CBD5E1",
    fontSize: 11.5,
    fontWeight: "800",
  },
  showMentionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  showMentionsLabel: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "800",
  },
  showMentionsSub: {
    color: "rgba(255,255,255,0.58)",
    fontSize: 11,
    marginTop: 2,
  },
  mentionListRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  mentionAvatarFallback: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FF6B00",
    alignItems: "center",
    justifyContent: "center",
  },
  mentionAvatarLetter: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },
  mentionListName: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "800",
  },
  mentionListSub: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 11,
  },
  addMoreMentionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255,107,0,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,107,0,0.4)",
  },
  addMoreMentionText: {
    color: "#FF8C33",
    fontSize: 12,
    fontWeight: "800",
  },
  /* Compact Dark Bottom Sheets (Adjust / Effects & Filters) */
  bottomSheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: "rgba(15,19,28,0.94)",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.16)",
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 16,
    gap: 10,
    zIndex: 45,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sheetTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  sheetHeaderActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sheetResetText: {
    color: "#FF6B00",
    fontSize: 11.5,
    fontWeight: "800",
  },
  sheetCloseCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  adjustChipsRow: {
    gap: 7,
    paddingVertical: 2,
  },
  adjustChip: {
    paddingHorizontal: 11,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  adjustChipActive: {
    backgroundColor: "rgba(255,107,0,0.2)",
    borderColor: "#FF6B00",
  },
  adjustChipChanged: {
    backgroundColor: "rgba(255,255,255,0.14)",
    borderColor: "rgba(255,255,255,0.28)",
  },
  adjustChipIdle: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderColor: "rgba(255,255,255,0.12)",
  },
  adjustChipText: {
    fontSize: 11,
    fontWeight: "800",
  },
  /* 33-Tick Ruler Slider */
  rulerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 2,
  },
  rulerTrack: {
    flex: 1,
    height: 36,
    justifyContent: "center",
    position: "relative",
  },
  rulerTicksRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  rulerTick: {
    borderRadius: 1,
  },
  rulerTickCenter: {
    width: 2,
    height: 18,
    backgroundColor: "rgba(255,255,255,0.85)",
  },
  rulerTickMajor: {
    width: 1,
    height: 12,
    backgroundColor: "rgba(255,255,255,0.42)",
  },
  rulerTickMinor: {
    width: 1,
    height: 7,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  rulerFill: {
    position: "absolute",
    height: 2.5,
    backgroundColor: "#FF6B00",
    borderRadius: 2,
    top: "50%",
    marginTop: -1.25,
  },
  rulerThumb: {
    position: "absolute",
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 2.5,
    borderColor: "#FF6B00",
    top: "50%",
    marginTop: -8,
    marginLeft: -8,
  },
  rulerValueText: {
    width: 34,
    textAlign: "right",
    color: "#FF6B00",
    fontSize: 11.5,
    fontWeight: "800",
  },
  /* Effects & Filters Presets */
  presetToggleGroup: {
    flexDirection: "row",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 99,
    padding: 3,
  },
  presetTogglePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 99,
  },
  presetTogglePillActive: {
    backgroundColor: "#FF6B00",
  },
  presetToggleText: {
    color: "#CBD5E1",
    fontSize: 11.5,
    fontWeight: "800",
  },
  presetsRow: {
    gap: 10,
    paddingVertical: 3,
  },
  presetCardWrap: {
    alignItems: "center",
    gap: 5,
  },
  presetThumb: {
    width: 64,
    height: 52,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.16)",
    position: "relative",
  },
  presetThumbActive: {
    borderColor: "#FF6B00",
    transform: [{ scale: 1.04 }],
  },
  presetActiveDot: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#FF6B00",
    alignItems: "center",
    justifyContent: "center",
  },
  presetLabel: {
    color: "#CBD5E1",
    fontSize: 10.5,
    fontWeight: "700",
  },
  /* Toast & Errors */
  toastPill: {
    position: "absolute",
    top: 66,
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 99,
    backgroundColor: "rgba(15,19,28,0.88)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    zIndex: 55,
  },
  toastText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  errorBanner: {
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: "rgba(127,29,29,0.75)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.4)",
  },
  canvasErrorPill: {
    position: "absolute",
    top: 108,
    left: 16,
    right: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: "rgba(127,29,29,0.9)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.55)",
    zIndex: 55,
  },
  errorText: {
    color: "#FECACA",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  /* Bottom Sharing Controls: Save | Your Huddle */
  shareBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 4,
    paddingTop: 2,
    paddingBottom: 2,
  },
  saveDraftBtn: {
    width: "34%",
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  saveDraftText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  yourHuddleBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FF6B00",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  yourHuddleText: {
    color: "#FFFFFF",
    fontSize: 14.5,
    fontWeight: "900",
  },
  /* Confirm Discard / Save Draft Modal */
  confirmOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.68)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  confirmCard: {
    width: "100%",
    maxWidth: 330,
    borderRadius: 24,
    backgroundColor: "#0F131C",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    padding: 20,
    gap: 10,
  },
  confirmTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "900",
    textAlign: "center",
  },
  confirmSub: {
    color: "rgba(255,255,255,0.68)",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 4,
  },
  confirmPrimaryBtn: {
    height: 44,
    borderRadius: 14,
    backgroundColor: "#FF6B00",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  confirmPrimaryText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  confirmDangerBtn: {
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(239,68,68,0.16)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  confirmDangerText: {
    color: "#F87171",
    fontSize: 13.5,
    fontWeight: "800",
  },
  confirmCancelBtn: {
    height: 40,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmCancelText: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 13,
    fontWeight: "700",
  },
});

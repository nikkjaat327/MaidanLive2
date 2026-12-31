import { useEffect, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Check,
} from "lucide-react-native";
import { triggerLightHaptic } from "../../utils/haptics";

export type StoryFontStyle =
  | "classic"
  | "serif"
  | "boldItalic"
  | "mono"
  | "condensed";
export type StoryTextBgStyle =
  | "none"
  | "solid"
  | "translucent"
  | "warm"
  | "neon";
export type StoryTextAlign = "left" | "center" | "right";

export const HUDDLE_COLOR_SWATCHES = [
  "#FFFFFF",
  "#0F172A",
  "#FF6B00",
  "#F59E0B",
  "#22C55E",
  "#38BDF8",
  "#F43F5E",
  "#C084FC",
  "#EC4899",
  "#14B8A6",
];

const COLOR_LABELS: Record<string, string> = {
  "#FFFFFF": "White",
  "#0F172A": "Navy",
  "#FF6B00": "Ember",
  "#F59E0B": "Gold",
  "#22C55E": "Green",
  "#38BDF8": "Sky",
  "#F43F5E": "Rose",
  "#C084FC": "Violet",
  "#EC4899": "Pink",
  "#14B8A6": "Teal",
};

export const HUDDLE_FONT_STYLES: Array<{
  key: StoryFontStyle;
  label: string;
  fontWeight: "400" | "600" | "700" | "800" | "900";
  fontStyle?: "normal" | "italic";
  fontFamily?: string;
  letterSpacing?: number;
}> = [
  { key: "classic", label: "Classic", fontWeight: "800" },
  {
    key: "serif",
    label: "Serif",
    fontWeight: "700",
    fontFamily: Platform.select({
      ios: "Georgia",
      android: "serif",
      default: "serif",
    }),
  },
  {
    key: "boldItalic",
    label: "Italic",
    fontWeight: "900",
    fontStyle: "italic",
  },
  {
    key: "mono",
    label: "Mono",
    fontWeight: "700",
    fontFamily: Platform.select({
      ios: "Courier",
      android: "monospace",
      default: "monospace",
    }),
  },
  { key: "condensed", label: "Wide", fontWeight: "900", letterSpacing: 1.4 },
];

const BG_CYCLE: StoryTextBgStyle[] = [
  "none",
  "solid",
  "translucent",
  "warm",
  "neon",
];
const BG_LABELS: Record<StoryTextBgStyle, string> = {
  none: "Plain",
  solid: "Solid",
  translucent: "Glass",
  warm: "Ember",
  neon: "Neon",
};

export interface HuddleTextEditOverlayProps {
  open: boolean;
  value: string;
  color: string;
  fontStyle: StoryFontStyle;
  bgStyle: StoryTextBgStyle;
  align: StoryTextAlign;
  onChangeValue: (val: string) => void;
  onChangeColor: (color: string) => void;
  onChangeFontStyle: (style: StoryFontStyle) => void;
  onChangeBgStyle: (bg: StoryTextBgStyle) => void;
  onChangeAlign: (align: StoryTextAlign) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export function getStoryFontTextStyle(fontStyle: StoryFontStyle) {
  const opt =
    HUDDLE_FONT_STYLES.find((f) => f.key === fontStyle) ||
    HUDDLE_FONT_STYLES[0];
  return {
    fontWeight: opt.fontWeight,
    fontStyle: opt.fontStyle || "normal",
    fontFamily: opt.fontFamily,
    letterSpacing: opt.letterSpacing ?? 0,
  } as const;
}

/* ────────────────────────────────────────────── */

export function HuddleTextEditOverlay({
  open,
  value,
  color,
  fontStyle,
  bgStyle,
  align,
  onChangeValue,
  onChangeColor,
  onChangeFontStyle,
  onChangeBgStyle,
  onChangeAlign,
  onCancel,
  onConfirm,
}: HuddleTextEditOverlayProps) {
  const inputRef = useRef<TextInput | null>(null);
  const entranceAnim = useRef(new Animated.Value(0)).current;
  const [swatchScrollLocked, setSwatchScrollLocked] = useState(false);

  // Focus the input + entrance animation
  useEffect(() => {
    if (!open) return;
    entranceAnim.setValue(0);
    Animated.timing(entranceAnim, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
    const t = setTimeout(() => {
      inputRef.current?.focus();
    }, 80);
    return () => clearTimeout(t);
  }, [open, entranceAnim]);

  if (!open) return null;

  const fontMeta = getStoryFontTextStyle(fontStyle);
  const effectiveColor = bgStyle === "warm" ? "#FFFFFF" : color;
  const colorLabel = COLOR_LABELS[color] || "Custom";

  const cycleBg = () => {
    triggerLightHaptic();
    const idx = BG_CYCLE.indexOf(bgStyle);
    onChangeBgStyle(BG_CYCLE[(idx + 1) % BG_CYCLE.length]);
  };

  const handlePickColor = (swatch: string) => {
    triggerLightHaptic();
    onChangeColor(swatch);
  };

  const handlePickFont = (key: StoryFontStyle) => {
    triggerLightHaptic();
    onChangeFontStyle(key);
  };

  const handlePickAlign = (key: StoryTextAlign) => {
    triggerLightHaptic();
    onChangeAlign(key);
  };

  const handleCancel = () => {
    triggerLightHaptic();
    onCancel();
  };

  const handleConfirm = () => {
    triggerLightHaptic();
    onConfirm();
  };

  const entranceTranslateY = entranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.overlay}
    >
      {/* ═════════════ TOP BAR ═════════════ */}
      <Animated.View
        style={[
          styles.topBar,
          {
            opacity: entranceAnim,
            transform: [{ translateY: entranceTranslateY }],
          },
        ]}
      >
        <Pressable
          onPress={handleCancel}
          style={({ pressed }) => [
            styles.glassCircle,
            pressed && { opacity: 0.7, transform: [{ scale: 0.94 }] },
          ]}
          accessibilityLabel="Cancel text editing"
          hitSlop={6}
        >
          <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.4} />
        </Pressable>

        {/* Color swatches with label */}
        <View style={styles.swatchesWrap}>
          <View style={styles.swatchHeaderRow}>
            <Text style={styles.swatchLabel} numberOfLines={1}>
              {colorLabel}
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.swatchesRow}
            scrollEnabled={!swatchScrollLocked}
          >
            {HUDDLE_COLOR_SWATCHES.map((swatch) => {
              const active = color.toLowerCase() === swatch.toLowerCase();
              return (
                <Pressable
                  key={swatch}
                  onPress={() => handlePickColor(swatch)}
                  style={[
                    styles.swatch,
                    { backgroundColor: swatch },
                    active && styles.swatchActive,
                  ]}
                  accessibilityLabel={`Color ${COLOR_LABELS[swatch] || swatch}`}
                  hitSlop={4}
                >
                  {active ? (
                    <View style={styles.swatchCheck}>
                      <Check
                        size={11}
                        color={
                          swatch === "#FFFFFF" || swatch === "#F59E0B"
                            ? "#0F172A"
                            : "#FFFFFF"
                        }
                        strokeWidth={3.5}
                      />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <Pressable
          onPress={handleConfirm}
          style={({ pressed }) => [
            styles.blueTickBtn,
            pressed && { opacity: 0.85, transform: [{ scale: 0.94 }] },
          ]}
          accessibilityLabel="Confirm text"
          hitSlop={6}
        >
          <Check size={20} color="#FFFFFF" strokeWidth={3} />
        </Pressable>
      </Animated.View>

      {/* ═════════════ CENTER STAGE ═════════════ */}
      <Animated.View
        style={[styles.centerStage, { opacity: entranceAnim }]}
        pointerEvents="box-none"
      >
        <View
          style={[
            styles.inputBox,
            bgStyle === "solid" && styles.bgSolid,
            bgStyle === "translucent" && styles.bgGlass,
            bgStyle === "warm" && styles.bgWarm,
          ]}
        >
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={onChangeValue}
            multiline
            maxLength={140}
            placeholder="Type something..."
            placeholderTextColor="rgba(255,255,255,0.45)"
            selectionColor="#FF6B00"
            style={[
              styles.textInput,
              fontMeta,
              {
                color: effectiveColor,
                textAlign: align,
                textShadowColor:
                  bgStyle === "neon"
                    ? color === "#0F172A"
                      ? "#FF6B00"
                      : color
                    : bgStyle === "none"
                    ? "rgba(0,0,0,0.72)"
                    : "transparent",
                textShadowOffset: {
                  width: 0,
                  height: bgStyle === "neon" ? 0 : 2,
                },
                textShadowRadius:
                  bgStyle === "neon" ? 14 : bgStyle === "none" ? 10 : 0,
              },
            ]}
          />
        </View>

        {/* Character count */}
        {value.length > 100 ? (
          <Text
            style={[
              styles.charCount,
              {
                color:
                  value.length > 130 ? "#FCA5A5" : "rgba(255,255,255,0.65)",
              },
            ]}
          >
            {value.length}/140
          </Text>
        ) : null}
      </Animated.View>

      {/* ═════════════ BOTTOM CONTROLS ═════════════ */}
      <Animated.View
        style={[
          styles.bottomControls,
          {
            opacity: entranceAnim,
            transform: [{ translateY: entranceTranslateY }],
          },
        ]}
      >
        {/* Font chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.fontsRow}
        >
          {HUDDLE_FONT_STYLES.map((opt) => {
            const active = fontStyle === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => handlePickFont(opt.key)}
                style={({ pressed }) => [
                  styles.fontChip,
                  active && styles.fontChipActive,
                  pressed && { opacity: 0.8, transform: [{ scale: 0.96 }] },
                ]}
                accessibilityLabel={`Font ${opt.label}`}
              >
                <Text
                  style={[
                    styles.fontChipText,
                    {
                      fontWeight: opt.fontWeight,
                      fontStyle: opt.fontStyle || "normal",
                      fontFamily: opt.fontFamily,
                      letterSpacing: opt.letterSpacing ?? 0,
                    },
                  ]}
                >
                  Aa
                </Text>
                <Text style={styles.fontChipLabel} numberOfLines={1}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Align + style row */}
        <View style={styles.alignAndBgRow}>
          <View style={styles.alignGroup}>
            {(
              [
                { key: "left", Icon: AlignLeft },
                { key: "center", Icon: AlignCenter },
                { key: "right", Icon: AlignRight },
              ] as const
            ).map(({ key, Icon }) => {
              const active = align === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => handlePickAlign(key)}
                  style={({ pressed }) => [
                    styles.alignBtn,
                    active && styles.alignBtnActive,
                    pressed && { opacity: 0.75 },
                  ]}
                  accessibilityLabel={`Align ${key}`}
                  hitSlop={4}
                >
                  <Icon
                    size={17}
                    color={active ? "#FFFFFF" : "rgba(255,255,255,0.68)"}
                    strokeWidth={2.2}
                  />
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={cycleBg}
            style={({ pressed }) => [
              styles.styleCycleBtn,
              pressed && { opacity: 0.8 },
            ]}
            accessibilityLabel={`Text style: ${BG_LABELS[bgStyle]}. Tap to change.`}
          >
            <View
              style={[
                styles.stylePreviewDot,
                bgStyle === "none" && styles.styleDotNone,
                bgStyle === "solid" && styles.styleDotSolid,
                bgStyle === "translucent" && styles.styleDotGlass,
                bgStyle === "warm" && styles.styleDotWarm,
                bgStyle === "neon" && styles.styleDotNeon,
              ]}
            />
            <Text style={styles.styleCycleText} numberOfLines={1}>
              {BG_LABELS[bgStyle]}
            </Text>
          </Pressable>
        </View>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * STYLES
 * ═══════════════════════════════════════════════════════════════ */
const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 60,
    backgroundColor: "rgba(0,0,0,0.72)",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 16,
  },

  /* ═══ TOP BAR ═══ */
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  glassCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.32)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  swatchesWrap: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  swatchHeaderRow: {
    paddingHorizontal: 4,
  },
  swatchLabel: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  swatchesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  swatchActive: {
    borderColor: "#FFFFFF",
    borderWidth: 3,
    transform: [{ scale: 1.18 }],
    shadowColor: "#FFFFFF",
    shadowOpacity: 0.55,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  swatchCheck: {
    alignItems: "center",
    justifyContent: "center",
  },
  blueTickBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#0095F6",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.95)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    shadowColor: "#0095F6",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.55,
    shadowRadius: 8,
    elevation: 6,
  },

  /* ═══ CENTER STAGE ═══ */
  centerStage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    gap: 10,
  },
  inputBox: {
    maxWidth: "94%",
    minWidth: 160,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
  },
  bgSolid: {
    backgroundColor: "rgba(2,6,23,0.92)",
  },
  bgGlass: {
    backgroundColor: "rgba(255,255,255,0.20)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.34)",
  },
  bgWarm: {
    backgroundColor: "#FF6B00",
  },
  textInput: {
    fontSize: 30,
    lineHeight: 36,
    minHeight: 48,
    padding: 0,
  },
  charCount: {
    fontSize: 11.5,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "rgba(0,0,0,0.36)",
  },

  /* ═══ BOTTOM CONTROLS ═══ */
  bottomControls: {
    gap: 10,
  },
  fontsRow: {
    flexGrow: 1,
    justifyContent: "center",
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  fontChip: {
    minWidth: 64,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  fontChipActive: {
    backgroundColor: "rgba(255,255,255,0.24)",
    borderColor: "#FF6B00",
    borderWidth: 1.5,
    shadowColor: "#FF6B00",
    shadowOpacity: 0.32,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  fontChipText: {
    color: "#FFFFFF",
    fontSize: 15,
    lineHeight: 19,
  },
  fontChipLabel: {
    color: "rgba(255,255,255,0.68)",
    fontSize: 9.5,
    fontWeight: "700",
    letterSpacing: 0.3,
  },

  alignAndBgRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  alignGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: 4,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
  },
  alignBtn: {
    width: 38,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  alignBtnActive: {
    backgroundColor: "rgba(255,255,255,0.28)",
  },
  styleCycleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.26)",
  },
  stylePreviewDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  styleDotNone: {
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.55)",
  },
  styleDotSolid: {
    backgroundColor: "rgba(2,6,23,0.92)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.35)",
  },
  styleDotGlass: {
    backgroundColor: "rgba(255,255,255,0.35)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.55)",
  },
  styleDotWarm: {
    backgroundColor: "#FF6B00",
  },
  styleDotNeon: {
    backgroundColor: "#FF6B00",
    shadowColor: "#FF6B00",
    shadowOpacity: 0.8,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  styleCycleText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
});

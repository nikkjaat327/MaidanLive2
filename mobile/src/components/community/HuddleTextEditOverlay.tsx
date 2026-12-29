import { useEffect, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Check,
} from 'lucide-react-native';

export type StoryFontStyle = 'classic' | 'serif' | 'boldItalic' | 'mono' | 'condensed';
export type StoryTextBgStyle = 'none' | 'solid' | 'translucent' | 'warm' | 'neon';
export type StoryTextAlign = 'left' | 'center' | 'right';

export const HUDDLE_COLOR_SWATCHES = [
  '#FFFFFF',
  '#0F172A',
  '#FF6B00',
  '#F59E0B',
  '#22C55E',
  '#38BDF8',
  '#F43F5E',
  '#C084FC',
  '#EC4899',
  '#14B8A6',
];

export const HUDDLE_FONT_STYLES: Array<{
  key: StoryFontStyle;
  label: string;
  fontWeight: '400' | '600' | '700' | '800' | '900';
  fontStyle?: 'normal' | 'italic';
  fontFamily?: string;
  letterSpacing?: number;
}> = [
  { key: 'classic', label: 'Classic', fontWeight: '800' },
  {
    key: 'serif',
    label: 'Serif',
    fontWeight: '700',
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
  },
  { key: 'boldItalic', label: 'Italic', fontWeight: '900', fontStyle: 'italic' },
  {
    key: 'mono',
    label: 'Mono',
    fontWeight: '700',
    fontFamily: Platform.select({ ios: 'Courier', android: 'monospace', default: 'monospace' }),
  },
  { key: 'condensed', label: 'Wide', fontWeight: '900', letterSpacing: 1.4 },
];

const BG_CYCLE: StoryTextBgStyle[] = ['none', 'solid', 'translucent', 'warm', 'neon'];
const BG_LABELS: Record<StoryTextBgStyle, string> = {
  none: 'Plain',
  solid: 'Solid',
  translucent: 'Glass',
  warm: 'Ember',
  neon: 'Neon',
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
    HUDDLE_FONT_STYLES.find((f) => f.key === fontStyle) || HUDDLE_FONT_STYLES[0];
  return {
    fontWeight: opt.fontWeight,
    fontStyle: opt.fontStyle || 'normal',
    fontFamily: opt.fontFamily,
    letterSpacing: opt.letterSpacing ?? 0,
  } as const;
}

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

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => clearTimeout(t);
  }, [open]);

  if (!open) return null;

  const fontMeta = getStoryFontTextStyle(fontStyle);
  const effectiveColor = bgStyle === 'warm' ? '#FFFFFF' : color;
  const cycleBg = () => {
    const idx = BG_CYCLE.indexOf(bgStyle);
    onChangeBgStyle(BG_CYCLE[(idx + 1) % BG_CYCLE.length]);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.overlay}
    >
      {/* Top Bar: Back | Color Swatches | Prominent Blue Tick (#0095F6) */}
      <View style={styles.topBar}>
        <Pressable
          onPress={onCancel}
          style={styles.glassCircle}
          accessibilityLabel="Cancel text editing"
        >
          <ArrowLeft size={20} color="#FFFFFF" />
        </Pressable>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.swatchesRow}
          style={{ flex: 1 }}
        >
          {HUDDLE_COLOR_SWATCHES.map((swatch) => {
            const active = color.toLowerCase() === swatch.toLowerCase();
            return (
              <Pressable
                key={swatch}
                onPress={() => onChangeColor(swatch)}
                style={[
                  styles.swatch,
                  { backgroundColor: swatch },
                  active && styles.swatchActive,
                ]}
              />
            );
          })}
        </ScrollView>

        <Pressable
          onPress={onConfirm}
          style={styles.blueTickBtn}
          accessibilityLabel="Confirm text"
        >
          <Check size={20} color="#FFFFFF" strokeWidth={3} />
        </Pressable>
      </View>

      {/* Center Live Text Input */}
      <View style={styles.centerStage}>
        <View
          style={[
            styles.inputBox,
            bgStyle === 'solid' && styles.bgSolid,
            bgStyle === 'translucent' && styles.bgGlass,
            bgStyle === 'warm' && styles.bgWarm,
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
                  bgStyle === 'neon'
                    ? color === '#0F172A'
                      ? '#FF6B00'
                      : color
                    : bgStyle === 'none'
                      ? 'rgba(0,0,0,0.72)'
                      : 'transparent',
                textShadowOffset: { width: 0, height: bgStyle === 'neon' ? 0 : 2 },
                textShadowRadius: bgStyle === 'neon' ? 14 : bgStyle === 'none' ? 10 : 0,
              },
            ]}
          />
        </View>
      </View>

      {/* Bottom Controls: 5 Font Styles (Aa) + Align + Style Cycle */}
      <View style={styles.bottomControls}>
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
                onPress={() => onChangeFontStyle(opt.key)}
                style={[styles.fontChip, active && styles.fontChipActive]}
              >
                <Text
                  style={[
                    styles.fontChipText,
                    {
                      fontWeight: opt.fontWeight,
                      fontStyle: opt.fontStyle || 'normal',
                      fontFamily: opt.fontFamily,
                      letterSpacing: opt.letterSpacing ?? 0,
                    },
                  ]}
                >
                  Aa
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.alignAndBgRow}>
          <View style={styles.alignGroup}>
            {(
              [
                { key: 'left', Icon: AlignLeft },
                { key: 'center', Icon: AlignCenter },
                { key: 'right', Icon: AlignRight },
              ] as const
            ).map(({ key, Icon }) => {
              const active = align === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => onChangeAlign(key)}
                  style={[styles.alignBtn, active && styles.alignBtnActive]}
                >
                  <Icon size={16} color={active ? '#FFFFFF' : 'rgba(255,255,255,0.68)'} />
                </Pressable>
              );
            })}
          </View>

          <Pressable onPress={cycleBg} style={styles.styleCycleBtn}>
            <Text style={styles.styleCycleText}>Style: {BG_LABELS[bgStyle]}</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 60,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  glassCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  swatch: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.75)',
  },
  swatchActive: {
    borderColor: '#FFFFFF',
    borderWidth: 2.5,
    transform: [{ scale: 1.15 }],
  },
  blueTickBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0095F6',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0095F6',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.55,
    shadowRadius: 8,
    elevation: 6,
  },
  centerStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  inputBox: {
    maxWidth: '94%',
    minWidth: 140,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  bgSolid: {
    backgroundColor: 'rgba(2,6,23,0.92)',
  },
  bgGlass: {
    backgroundColor: 'rgba(255,255,255,0.20)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
  },
  bgWarm: {
    backgroundColor: '#FF6B00',
  },
  textInput: {
    fontSize: 30,
    lineHeight: 36,
    minHeight: 46,
    padding: 0,
  },
  bottomControls: {
    gap: 10,
  },
  fontsRow: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  fontChip: {
    minWidth: 52,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fontChipActive: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderColor: '#FF6B00',
  },
  fontChipText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  alignAndBgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  alignGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  alignBtn: {
    width: 34,
    height: 30,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alignBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.26)',
  },
  styleCycleBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  styleCycleText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
});

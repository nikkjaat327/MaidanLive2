import { useEffect, useState } from 'react';
import {
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import Svg, { Circle, Defs, G, Line, Path, Pattern, Rect } from 'react-native-svg';
import { Check, Palette, Sparkles, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export interface ChatWallpaperPreset {
  key: string;
  label: string;
  labelHi: string;
  subtitle: string;
  subtitleHi: string;
  darkBg: string;
  lightBg: string;
  previewBorder: string;
  pattern: 'court' | 'solid' | 'sand' | 'midnight' | 'pitch' | 'sky';
}

export const CHAT_WALLPAPER_PRESETS: ChatWallpaperPreset[] = [
  {
    key: 'default',
    label: 'Sports Peach',
    labelHi: 'स्पोर्ट्स पीच',
    subtitle: 'Court silhouette glow',
    subtitleHi: 'कोर्ट सिल्हूट ग्लो',
    darkBg: '#090D16',
    lightBg: '#FDF4EE',
    previewBorder: '#EA580C',
    pattern: 'court',
  },
  {
    key: 'midnight',
    label: 'Floodlight Dark',
    labelHi: 'फ्लडलाइट डार्क',
    subtitle: 'Deep stadium night canvas',
    subtitleHi: 'स्टेडियम नाइट कैनवास',
    darkBg: '#070B13',
    lightBg: '#0B1220',
    previewBorder: '#38BDF8',
    pattern: 'midnight',
  },
  {
    key: 'sand',
    label: 'Warm Clay',
    labelHi: 'वार्म क्ले',
    subtitle: 'Subtle matchday grid',
    subtitleHi: 'मैचडे ग्रिड',
    darkBg: '#13100C',
    lightBg: '#F5EFE6',
    previewBorder: '#EA580C',
    pattern: 'sand',
  },
  {
    key: 'midnight_pitch',
    label: 'Stadium Pitch',
    labelHi: 'स्टेडियम पिच',
    subtitle: 'Fresh turf arena lines',
    subtitleHi: 'टर्फ एरीना लाइन्स',
    darkBg: '#061A14',
    lightBg: '#ECFDF5',
    previewBorder: '#10B981',
    pattern: 'pitch',
  },
  {
    key: 'sky_arena',
    label: 'Sky Arena',
    labelHi: 'स्काई एरीना',
    subtitle: 'Crisp blue court lines',
    subtitleHi: 'नीली कोर्ट लाइन्स',
    darkBg: '#0A1926',
    lightBg: '#F0F9FF',
    previewBorder: '#0EA5E9',
    pattern: 'sky',
  },
  {
    key: 'solid',
    label: 'Clean Neutral',
    labelHi: 'क्लीन न्यूट्रल',
    subtitle: 'Minimal airy backdrop',
    subtitleHi: 'मिनिमल बैकड्रॉप',
    darkBg: '#090D16',
    lightBg: '#F4F6F9',
    previewBorder: '#94A3B8',
    pattern: 'solid',
  },
];

const STORAGE_KEY = 'maidanlive_chat_wallpaper_v2';

export async function loadChatWallpaperKey(): Promise<string> {
  try {
    if (Platform.OS === 'web') {
      const g = globalThis as unknown as {
        localStorage?: { getItem(k: string): string | null };
      };
      return g.localStorage?.getItem(STORAGE_KEY) || 'default';
    }
    return (await SecureStore.getItemAsync(STORAGE_KEY)) || 'default';
  } catch {
    return 'default';
  }
}

export async function saveChatWallpaperKey(key: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      const g = globalThis as unknown as {
        localStorage?: { setItem(k: string, v: string): void };
      };
      g.localStorage?.setItem(STORAGE_KEY, key);
      return;
    }
    await SecureStore.setItemAsync(STORAGE_KEY, key);
  } catch {
    // Non-fatal
  }
}

export function resolveChatWallpaperColor(
  key: string,
  isDark: boolean,
  fallbackBg: string
): string {
  const preset = CHAT_WALLPAPER_PRESETS.find((p) => p.key === key);
  if (!preset) return fallbackBg;
  return isDark ? preset.darkBg : preset.lightBg;
}

export function ChatWallpaperBackdrop({
  wallpaperKey,
  isDark,
}: {
  wallpaperKey: string;
  isDark: boolean;
}) {
  const preset =
    CHAT_WALLPAPER_PRESETS.find((p) => p.key === wallpaperKey) ||
    CHAT_WALLPAPER_PRESETS[0];
  const baseBg = isDark ? preset.darkBg : preset.lightBg;
  const darkSurface = isDark || preset.pattern === 'midnight';

  if (preset.pattern === 'solid') {
    return (
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: baseBg }]}
      />
    );
  }

  const lineStroke =
    preset.pattern === 'sand'
      ? darkSurface
        ? 'rgba(251,146,60,0.09)'
        : 'rgba(234,88,12,0.10)'
      : preset.pattern === 'pitch'
        ? darkSurface
          ? 'rgba(52,211,153,0.10)'
          : 'rgba(16,185,129,0.12)'
        : preset.pattern === 'sky'
          ? darkSurface
            ? 'rgba(56,189,248,0.10)'
            : 'rgba(14,165,233,0.12)'
          : darkSurface
            ? 'rgba(255,255,255,0.055)'
            : '#E8D7CB';

  const ballStroke = darkSurface ? 'rgba(255,255,255,0.07)' : '#E5D1C2';
  const silFill = darkSurface ? 'rgba(255,107,0,0.045)' : '#EFE1D7';

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: baseBg }]}
    >
      <Svg
        width="100%"
        height="100%"
        preserveAspectRatio="xMaxYMid slice"
        viewBox="0 0 420 760"
      >
        {preset.pattern === 'court' ? (
          <>
            <Defs>
              <Pattern
                id="mlCourtTile"
                width={96}
                height={96}
                patternUnits="userSpaceOnUse"
              >
                <Rect
                  x={12}
                  y={12}
                  width={72}
                  height={72}
                  rx={5}
                  fill="none"
                  stroke={lineStroke}
                  strokeOpacity={darkSurface ? 1 : 0.3}
                  strokeWidth={1.1}
                />
                <Line
                  x1={12}
                  y1={48}
                  x2={84}
                  y2={48}
                  stroke={lineStroke}
                  strokeOpacity={darkSurface ? 1 : 0.28}
                  strokeWidth={1}
                />
                <Circle
                  cx={48}
                  cy={48}
                  r={12}
                  fill="none"
                  stroke={lineStroke}
                  strokeOpacity={darkSurface ? 1 : 0.28}
                  strokeWidth={1}
                />
              </Pattern>
            </Defs>
            <Rect width="420" height="760" fill="url(#mlCourtTile)" />

            <G
              fill="none"
              stroke={ballStroke}
              strokeWidth={2}
              opacity={darkSurface ? 0.65 : 0.62}
            >
              <Circle cx={348} cy={176} r={34} />
              <Path d="M318 160c20 4 38 2 58-10M316 188c22 6 42 2 62-12M348 142c-12 20-12 46 0 68M332 145c16 14 26 32 30 62" />
            </G>
            <G fill={silFill} opacity={darkSurface ? 0.9 : 0.72}>
              <Path d="M282 264c-8 2-12 10-9 18l10 22c-6 12-10 24-12 36l-36-22c-5-3-12-1-15 4s-1 12 4 15l44 27c2 1 5 2 8 2l14 68c-14 22-30 46-46 68-4 5-3 13 2 17 5 4 13 3 17-2 18-24 35-50 49-74l32 58c3 6 10 8 16 5s8-10 5-16l-34-68c-2-4-4-8-6-12l16-54c16 18 36 28 58 26 7-1 12-7 11-14s-7-12-14-11c-16 1-30-6-42-22l-12-20c4-12 4-24 0-36l24-30c4-5 3-13-2-17s-13-3-17 2l-20 26c-4-10-12-16-20-14z" />
            </G>
            <G
              stroke={lineStroke}
              strokeWidth={1.5}
              opacity={darkSurface ? 0.75 : 0.55}
            >
              <Line x1={210} y1={416} x2={420} y2={326} />
              <Line x1={210} y1={441} x2={420} y2={351} />
              <Line x1={210} y1={466} x2={420} y2={376} />
              <Line x1={245} y1={400} x2={245} y2={450} />
              <Line x1={285} y1={382} x2={285} y2={432} />
              <Line x1={325} y1={364} x2={325} y2={414} />
              <Line x1={365} y1={346} x2={365} y2={396} />
            </G>
          </>
        ) : (
          <>
            <Defs>
              <Pattern
                id="mlArenaPattern"
                width={96}
                height={96}
                patternUnits="userSpaceOnUse"
              >
                <Rect
                  x={10}
                  y={10}
                  width={76}
                  height={76}
                  rx={6}
                  fill="none"
                  stroke={lineStroke}
                  strokeWidth={1.2}
                />
                <Line
                  x1={10}
                  y1={48}
                  x2={86}
                  y2={48}
                  stroke={lineStroke}
                  strokeWidth={1.1}
                />
                <Circle
                  cx={48}
                  cy={48}
                  r={12}
                  fill="none"
                  stroke={lineStroke}
                  strokeWidth={1.1}
                />
                <Path
                  d="M36 10v10h24V10M36 86V76h24v10"
                  fill="none"
                  stroke={lineStroke}
                  strokeWidth={1.1}
                />
              </Pattern>
            </Defs>
            <Rect width="420" height="760" fill="url(#mlArenaPattern)" />
          </>
        )}
      </Svg>
    </View>
  );
}

export function ChatWallpaperModal({
  visible,
  selectedKey,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selectedKey: string;
  onSelect: (key: string) => void;
  onClose: () => void;
}) {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();

  const activePreset =
    CHAT_WALLPAPER_PRESETS.find((p) => p.key === selectedKey) ||
    CHAT_WALLPAPER_PRESETS[0];

  // Local state so preview updates immediately on tap, before parent callback settles
  const [previewKey, setPreviewKey] = useState(selectedKey);
  useEffect(() => {
    if (visible) setPreviewKey(selectedKey);
  }, [visible, selectedKey]);

  const handleSelect = (key: string) => {
    if (key === previewKey) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setPreviewKey(key);
    onSelect(key);
    void saveChatWallpaperKey(key);
  };

  const previewPreset =
    CHAT_WALLPAPER_PRESETS.find((p) => p.key === previewKey) || activePreset;

  const previewIsDark =
    isDark || previewPreset.pattern === 'midnight';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.backdrop, { backgroundColor: colors.overlay || 'rgba(2,6,23,0.65)' }]}
        onPress={onClose}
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
          {/* Handle */}
          <View style={styles.handleWrap}>
            <View
              style={[
                styles.handle,
                { backgroundColor: colors.borderStrong || colors.border },
              ]}
            />
          </View>

          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View
                style={[
                  styles.headerIconWrap,
                  { backgroundColor: colors.brandSoft },
                ]}
              >
                <Palette size={16} color={colors.brand} />
              </View>
              <Text style={[styles.title, { color: colors.text }]}>
                {tr('Chat Wallpaper', 'चैट वॉलपेपर')}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
              hitSlop={10}
            >
              <X size={17} color={colors.muted} />
            </Pressable>
          </View>

          {/* Live preview strip */}
          <View style={styles.previewStripWrap}>
            <View
              style={[
                styles.previewStrip,
                {
                  borderColor: previewPreset.previewBorder,
                  borderWidth: 2,
                },
              ]}
            >
              <ChatWallpaperBackdrop
                wallpaperKey={previewKey}
                isDark={isDark}
              />
              {/* Chat bubbles overlay */}
              <View style={styles.previewBubbles}>
                <View
                  style={[
                    styles.previewBubbleLeft,
                    {
                      backgroundColor: previewIsDark
                        ? 'rgba(255,255,255,0.18)'
                        : '#FFFFFF',
                      borderColor: 'rgba(148,163,184,0.3)',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.previewBubbleLine,
                      {
                        backgroundColor: previewIsDark
                          ? 'rgba(255,255,255,0.5)'
                          : 'rgba(15,23,42,0.35)',
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.previewBubbleLine,
                      {
                        width: '60%',
                        backgroundColor: previewIsDark
                          ? 'rgba(255,255,255,0.35)'
                          : 'rgba(15,23,42,0.22)',
                      },
                    ]}
                  />
                </View>
                <View
                  style={[
                    styles.previewBubbleRight,
                    {
                      backgroundColor: colors.brand,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.previewBubbleLine,
                      { backgroundColor: 'rgba(255,255,255,0.85)' },
                    ]}
                  />
                </View>
              </View>
              {/* Active badge */}
              <View
                style={[
                  styles.previewBadge,
                  { backgroundColor: previewPreset.previewBorder },
                ]}
              >
                <Sparkles size={11} color="#FFFFFF" />
                <Text style={styles.previewBadgeText}>
                  {tr('Active', 'सक्रिय')}
                </Text>
              </View>
            </View>

            <View style={{ marginTop: 10, paddingHorizontal: 2 }}>
              <Text
                style={[styles.previewLabel, { color: colors.text }]}
                numberOfLines={1}
              >
                {tr(previewPreset.label, previewPreset.labelHi)}
              </Text>
              <Text
                style={[styles.previewSubtitle, { color: colors.muted }]}
                numberOfLines={1}
              >
                {tr(previewPreset.subtitle, previewPreset.subtitleHi)}
              </Text>
            </View>
          </View>

          {/* Preset grid */}
          <ScrollView
            contentContainerStyle={styles.grid}
            showsVerticalScrollIndicator={false}
          >
            {CHAT_WALLPAPER_PRESETS.map((preset) => {
              const active = previewKey === preset.key;
              const tileIsDark = isDark || preset.pattern === 'midnight';
              return (
                <Pressable
                  key={preset.key}
                  onPress={() => handleSelect(preset.key)}
                  style={({ pressed }) => [
                    styles.tile,
                    {
                      borderColor: active
                        ? colors.brand
                        : colors.border,
                      borderWidth: active ? 2 : 1,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <View style={styles.tilePreview}>
                    <ChatWallpaperBackdrop
                      wallpaperKey={preset.key}
                      isDark={isDark}
                    />
                    {/* Mini bubbles */}
                    <View style={styles.tileBubbles}>
                      <View
                        style={[
                          styles.tileBubbleLeft,
                          {
                            backgroundColor: tileIsDark
                              ? 'rgba(255,255,255,0.18)'
                              : '#FFFFFF',
                          },
                        ]}
                      />
                      <View
                        style={[
                          styles.tileBubbleRight,
                          { backgroundColor: colors.brand },
                        ]}
                      />
                    </View>
                    {active ? (
                      <View
                        style={[
                          styles.tileCheckOverlay,
                          { backgroundColor: colors.brand },
                        ]}
                      >
                        <Check size={14} color="#FFFFFF" strokeWidth={3} />
                      </View>
                    ) : null}
                  </View>
                  <View style={styles.tileFooter}>
                    <Text
                      style={[styles.tileLabel, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {tr(preset.label, preset.labelHi)}
                    </Text>
                    <Text
                      style={[styles.tileSubtitle, { color: colors.muted }]}
                      numberOfLines={1}
                    >
                      {tr(preset.subtitle, preset.subtitleHi)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    overflow: 'hidden',
    paddingBottom: 24,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Live preview strip */
  previewStripWrap: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  previewStrip: {
    height: 132,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  previewBubbles: {
    ...StyleSheet.absoluteFillObject,
    padding: 14,
    justifyContent: 'space-between',
  },
  previewBubbleLeft: {
    width: '68%',
    borderRadius: 14,
    padding: 9,
    gap: 5,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  previewBubbleRight: {
    width: '54%',
    borderRadius: 14,
    padding: 9,
    alignSelf: 'flex-end',
  },
  previewBubbleLine: {
    height: 5,
    borderRadius: 3,
    width: '85%',
  },
  previewBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  previewBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  previewLabel: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  previewSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },

  /* Grid */
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 20,
    gap: 12,
  },
  tile: {
    width: '47.8%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  tilePreview: {
    height: 92,
    position: 'relative',
    overflow: 'hidden',
  },
  tileBubbles: {
    ...StyleSheet.absoluteFillObject,
    padding: 10,
    justifyContent: 'space-between',
  },
  tileBubbleLeft: {
    width: '58%',
    height: 10,
    borderRadius: 5,
    alignSelf: 'flex-start',
  },
  tileBubbleRight: {
    width: '48%',
    height: 10,
    borderRadius: 5,
    alignSelf: 'flex-end',
  },
  tileCheckOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  tileFooter: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 2,
  },
  tileLabel: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  tileSubtitle: {
    fontSize: 10.5,
  },
});
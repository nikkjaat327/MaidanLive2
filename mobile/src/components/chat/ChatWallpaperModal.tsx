import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import Svg, { Circle, Defs, G, Line, Path, Pattern, Rect } from 'react-native-svg';
import { Check, Palette, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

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
      const g = globalThis as unknown as { localStorage?: { getItem(k: string): string | null } };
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
      const g = globalThis as unknown as { localStorage?: { setItem(k: string, v: string): void } };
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

/**
 * Renders MaidanLive's sporty court / volleyball silhouette SVG watermark behind chat messages
 * (matching webapp `src/components/messages/ChatWallpaperModal.tsx`).
 */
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
      <Svg width="100%" height="100%" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 420 760">
        {preset.pattern === 'court' ? (
          <>
            {/* Repeating subtle court grid in background */}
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

            {/* Volleyball / Sports Silhouette Watermark matching webapp */}
            <G fill="none" stroke={ballStroke} strokeWidth={2} opacity={darkSurface ? 0.65 : 0.62}>
              <Circle cx={348} cy={176} r={34} />
              <Path d="M318 160c20 4 38 2 58-10M316 188c22 6 42 2 62-12M348 142c-12 20-12 46 0 68M332 145c16 14 26 32 30 62" />
            </G>
            <G fill={silFill} opacity={darkSurface ? 0.9 : 0.72}>
              <Path d="M282 264c-8 2-12 10-9 18l10 22c-6 12-10 24-12 36l-36-22c-5-3-12-1-15 4s-1 12 4 15l44 27c2 1 5 2 8 2l14 68c-14 22-30 46-46 68-4 5-3 13 2 17 5 4 13 3 17-2 18-24 35-50 49-74l32 58c3 6 10 8 16 5s8-10 5-16l-34-68c-2-4-4-8-6-12l16-54c16 18 36 28 58 26 7-1 12-7 11-14s-7-12-14-11c-16 1-30-6-42-22l-12-20c4-12 4-24 0-36l24-30c4-5 3-13-2-17s-13-3-17 2l-20 26c-4-10-12-16-20-14z" />
            </G>
            <G stroke={lineStroke} strokeWidth={1.5} opacity={darkSurface ? 0.75 : 0.55}>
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

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}
          onPress={() => {}}
        >
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Palette size={18} color={colors.brand} />
              <Text style={[styles.title, { color: colors.text }]}>
                {tr('Chat Wallpaper', 'चैट वॉलपेपर')}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
              hitSlop={8}
            >
              <X size={17} color={colors.textBody} />
            </Pressable>
          </View>

          <View style={styles.grid}>
            {CHAT_WALLPAPER_PRESETS.map((preset) => {
              const active = selectedKey === preset.key;
              const swatchBg = isDark ? preset.darkBg : preset.lightBg;
              return (
                <Pressable
                  key={preset.key}
                  onPress={() => {
                    onSelect(preset.key);
                    void saveChatWallpaperKey(preset.key);
                  }}
                  style={[
                    styles.tile,
                    {
                      backgroundColor: swatchBg,
                      borderColor: active ? colors.brand : colors.border,
                      borderWidth: active ? 2 : 1,
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <ChatWallpaperBackdrop wallpaperKey={preset.key} isDark={isDark} />
                  <View
                    style={[
                      styles.bubblePreview,
                      {
                        backgroundColor:
                          isDark || preset.pattern === 'midnight'
                            ? 'rgba(255,255,255,0.16)'
                            : '#FFFFFF',
                        borderColor: 'rgba(148,163,184,0.28)',
                        borderWidth: 1,
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.bubblePreviewRight,
                      { backgroundColor: '#111C2D' },
                    ]}
                  />
                  <View style={styles.tileFooter}>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.tileLabel,
                          {
                            color:
                              isDark || preset.pattern === 'midnight'
                                ? '#F8FAFC'
                                : '#0F172A',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {tr(preset.label, preset.labelHi)}
                      </Text>
                      <Text
                        style={{
                          fontSize: 10,
                          color:
                            isDark || preset.pattern === 'midnight'
                              ? '#94A3B8'
                              : '#64748B',
                        }}
                        numberOfLines={1}
                      >
                        {tr(preset.subtitle, preset.subtitleHi)}
                      </Text>
                    </View>
                    {active ? (
                      <View style={[styles.checkDot, { backgroundColor: colors.brand }]}>
                        <Check size={11} color="#FFFFFF" />
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 16, fontWeight: '800' },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  tile: {
    width: '47%',
    borderRadius: 16,
    padding: 12,
    gap: 7,
    position: 'relative',
  },
  bubblePreview: {
    width: '62%',
    height: 12,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  bubblePreviewRight: {
    width: '54%',
    height: 12,
    borderRadius: 6,
    alignSelf: 'flex-end',
  },
  tileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 6,
  },
  tileLabel: { fontSize: 12.5, fontWeight: '800' },
  checkDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

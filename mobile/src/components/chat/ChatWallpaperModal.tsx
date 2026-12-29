import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Check, Palette, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export interface ChatWallpaperPreset {
  key: string;
  label: string;
  labelHi: string;
  darkBg: string;
  lightBg: string;
  previewBorder: string;
}

export const CHAT_WALLPAPER_PRESETS: ChatWallpaperPreset[] = [
  {
    key: 'default',
    label: 'Default',
    labelHi: 'डिफ़ॉल्ट',
    darkBg: '',
    lightBg: '',
    previewBorder: '#94A3B8',
  },
  {
    key: 'midnight_pitch',
    label: 'Midnight Pitch',
    labelHi: 'मिडनाइट पिच',
    darkBg: '#061A14',
    lightBg: '#ECFDF5',
    previewBorder: '#10B981',
  },
  {
    key: 'stadium_dusk',
    label: 'Stadium Dusk',
    labelHi: 'स्टेडियम डस्क',
    darkBg: '#0D1326',
    lightBg: '#EEF2FF',
    previewBorder: '#6366F1',
  },
  {
    key: 'saffron_glow',
    label: 'Saffron Glow',
    labelHi: 'सैफ़्रन ग्लो',
    darkBg: '#1D120B',
    lightBg: '#FFF7ED',
    previewBorder: '#F97316',
  },
  {
    key: 'sky_arena',
    label: 'Sky Arena',
    labelHi: 'स्काई एरीना',
    darkBg: '#0A1926',
    lightBg: '#F0F9FF',
    previewBorder: '#0EA5E9',
  },
  {
    key: 'slate_classic',
    label: 'Classic Slate',
    labelHi: 'क्लासिक स्लेट',
    darkBg: '#111827',
    lightBg: '#F1F5F9',
    previewBorder: '#64748B',
  },
];

const STORAGE_KEY = 'maidanlive_chat_wallpaper_v1';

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
  if (!preset || preset.key === 'default') return fallbackBg;
  return isDark ? preset.darkBg : preset.lightBg;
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
              const swatchBg =
                preset.key === 'default'
                  ? colors.bg
                  : isDark
                  ? preset.darkBg
                  : preset.lightBg;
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
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.bubblePreview,
                      { backgroundColor: active ? colors.brand : colors.surfaceMuted },
                    ]}
                  />
                  <View
                    style={[
                      styles.bubblePreviewRight,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  />
                  <View style={styles.tileFooter}>
                    <Text style={[styles.tileLabel, { color: colors.text }]} numberOfLines={1}>
                      {tr(preset.label, preset.labelHi)}
                    </Text>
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
    gap: 8,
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
    borderWidth: 1,
  },
  tileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  tileLabel: { fontSize: 12.5, fontWeight: '700', flex: 1 },
  checkDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

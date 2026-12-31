import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ResizeMode, Video, type AVPlaybackStatus } from 'expo-av';
import { Check, Pause, Play, Scissors, X } from 'lucide-react-native';
import { useTheme, type ThemePalette } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { triggerLightHaptic } from '../../utils/haptics';

interface VideoTrimmerModalProps {
  visible: boolean;
  videoUri: string | null;
  maxDurationSeconds?: number;
  onClose: () => void;
  onConfirmTrim: (range: { startSeconds: number; endSeconds: number; durationSeconds: number }) => void;
}

function formatSec(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function VideoTrimmerModal({
  visible,
  videoUri,
  maxDurationSeconds = 60,
  onClose,
  onConfirmTrim,
}: VideoTrimmerModalProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const videoRef = useRef<Video | null>(null);
  const [totalSec, setTotalSec] = useState(0);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [currentSec, setCurrentSec] = useState(0);

  useEffect(() => {
    if (!visible) return;
    setStartSec(0);
    setEndSec(0);
    setTotalSec(0);
    setCurrentSec(0);
    setPlaying(true);
  }, [visible, videoUri]);

  const handleStatus = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    const dur = Math.max(1, (status.durationMillis || 0) / 1000);
    if (totalSec === 0 && status.durationMillis) {
      setTotalSec(dur);
      setEndSec(Math.min(dur, maxDurationSeconds));
    }
    const pos = (status.positionMillis || 0) / 1000;
    setCurrentSec(pos);
    if (endSec > startSec && pos >= endSec) {
      void videoRef.current?.setPositionAsync(Math.floor(startSec * 1000));
    }
  };

  const applyPreset = (len: number) => {
    if (totalSec <= 0) return;
    triggerLightHaptic();
    const clampedEnd = Math.min(totalSec, startSec + len);
    setEndSec(clampedEnd);
    void videoRef.current?.setPositionAsync(Math.floor(startSec * 1000));
  };

  const nudgeStart = (delta: number) => {
    triggerLightHaptic();
    const next = Math.max(0, Math.min(endSec - 1, startSec + delta));
    setStartSec(Number(next.toFixed(1)));
    void videoRef.current?.setPositionAsync(Math.floor(next * 1000));
  };

  const nudgeEnd = (delta: number) => {
    triggerLightHaptic();
    const ceiling = Math.min(totalSec || maxDurationSeconds, startSec + maxDurationSeconds);
    const next = Math.max(startSec + 1, Math.min(ceiling, endSec + delta));
    setEndSec(Number(next.toFixed(1)));
  };

  const clipLen = Math.max(0, endSec - startSec);
  const startPct = totalSec > 0 ? (startSec / totalSec) * 100 : 0;
  const widthPct = totalSec > 0 ? Math.max(4, (clipLen / totalSec) * 100) : 100;
  const playPct = totalSec > 0 ? Math.min(100, (currentSec / totalSec) * 100) : 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.iconBtn} hitSlop={8}>
            <X size={20} color={colors.text} />
          </Pressable>
          <View style={styles.titleRow}>
            <Scissors size={16} color={colors.brand} />
            <Text style={styles.title}>{tr('Trim Video', 'वीडियो ट्रिम करें')}</Text>
          </View>
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              onConfirmTrim({
                startSeconds: startSec,
                endSeconds: endSec || totalSec,
                durationSeconds: clipLen || totalSec,
              });
              onClose();
            }}
            style={styles.doneBtn}
          >
            <Check size={16} color={colors.white} />
            <Text style={styles.doneText}>{tr('Done', 'हो गया')}</Text>
          </Pressable>
        </View>

        <View style={styles.previewWrap}>
          {videoUri ? (
            <Video
              ref={videoRef}
              source={{ uri: videoUri }}
              style={StyleSheet.absoluteFill}
              resizeMode={ResizeMode.CONTAIN}
              shouldPlay={playing}
              isLooping
              onPlaybackStatusUpdate={handleStatus}
            />
          ) : null}
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              setPlaying((p) => !p);
            }}
            style={styles.playOverlay}
          >
            {playing ? (
              <Pause size={24} color={colors.white} />
            ) : (
              <Play size={24} color={colors.white} />
            )}
          </Pressable>
        </View>

        <View style={styles.controls}>
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatSec(startSec)}</Text>
            <Text style={[styles.timeText, { color: colors.brand }]}>
              {tr('Clip', 'क्लिप')}: {formatSec(clipLen)} / {maxDurationSeconds}s max
            </Text>
            <Text style={styles.timeText}>{formatSec(endSec || totalSec)}</Text>
          </View>

          <View style={styles.track}>
            <View
              style={[
                styles.trackActive,
                { left: `${startPct}%`, width: `${widthPct}%` },
              ]}
            />
            <View style={[styles.playhead, { left: `${playPct}%` }]} />
          </View>

          <View style={styles.nudgeGrid}>
            <View style={styles.nudgeGroup}>
              <Text style={styles.groupLabel}>{tr('Start', 'शुरू')}</Text>
              <View style={styles.nudgeBtns}>
                <Pressable onPress={() => nudgeStart(-1)} style={styles.nudgeBtn}>
                  <Text style={styles.nudgeText}>-1s</Text>
                </Pressable>
                <Pressable onPress={() => nudgeStart(1)} style={styles.nudgeBtn}>
                  <Text style={styles.nudgeText}>+1s</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.nudgeGroup}>
              <Text style={styles.groupLabel}>{tr('End', 'अंत')}</Text>
              <View style={styles.nudgeBtns}>
                <Pressable onPress={() => nudgeEnd(-1)} style={styles.nudgeBtn}>
                  <Text style={styles.nudgeText}>-1s</Text>
                </Pressable>
                <Pressable onPress={() => nudgeEnd(1)} style={styles.nudgeBtn}>
                  <Text style={styles.nudgeText}>+1s</Text>
                </Pressable>
              </View>
            </View>
          </View>

          <View style={styles.presetRow}>
            {[15, 30, 60]
              .filter((p) => p <= maxDurationSeconds)
              .map((len) => (
                <Pressable
                  key={len}
                  onPress={() => applyPreset(len)}
                  style={styles.presetBtn}
                >
                  <Text style={styles.presetText}>{len}s</Text>
                </Pressable>
              ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingTop: 48,
      paddingBottom: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
      backgroundColor: colors.headerBg,
    },
    iconBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    title: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.text,
    },
    doneBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.brand,
    },
    doneText: {
      color: colors.white,
      fontSize: 13,
      fontWeight: '800',
    },
    previewWrap: {
      flex: 1,
      backgroundColor: colors.black,
      justifyContent: 'center',
      alignItems: 'center',
    },
    playOverlay: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.scrim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    controls: {
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      padding: 18,
      gap: 14,
    },
    timeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    timeText: {
      fontSize: 12.5,
      fontWeight: '700',
      color: colors.textBody,
      fontVariant: ['tabular-nums'],
    },
    track: {
      height: 14,
      borderRadius: 7,
      backgroundColor: colors.surfaceMuted,
      overflow: 'hidden',
      position: 'relative',
    },
    trackActive: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      backgroundColor: colors.brand,
      borderRadius: 7,
    },
    playhead: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      width: 2.5,
      backgroundColor: colors.white,
    },
    nudgeGrid: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
    },
    nudgeGroup: {
      flex: 1,
      gap: 6,
    },
    groupLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.muted,
    },
    nudgeBtns: {
      flexDirection: 'row',
      gap: 8,
    },
    nudgeBtn: {
      flex: 1,
      minHeight: 40,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceElevated,
      alignItems: 'center',
      justifyContent: 'center',
    },
    nudgeText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    presetRow: {
      flexDirection: 'row',
      gap: 10,
    },
    presetBtn: {
      flex: 1,
      minHeight: 40,
      borderRadius: 10,
      backgroundColor: colors.brandSoft,
      borderWidth: 1,
      borderColor: colors.brandBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    presetText: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.brand,
    },
  });

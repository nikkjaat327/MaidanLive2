import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Audio, type AVPlaybackStatus } from 'expo-av';
import { Pause, Play } from 'lucide-react-native';

const WAVEFORM_BARS = [
  0.28, 0.55, 0.38, 0.85, 0.62, 0.96, 0.45, 0.72, 0.9, 0.52,
  0.34, 0.78, 0.94, 0.6, 0.42, 0.8, 0.56, 0.3, 0.68, 0.48,
];

function formatSecs(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function VoiceMessageBubble({
  uri,
  durationSeconds,
  textColor,
  timeColor,
  accentColor,
}: {
  uri: string;
  durationSeconds?: number | null;
  textColor: string;
  timeColor: string;
  accentColor: string;
}) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [totalSec, setTotalSec] = useState(Number(durationSeconds || 0));

  useEffect(() => {
    return () => {
      const s = soundRef.current;
      soundRef.current = null;
      if (s) {
        void s.unloadAsync().catch(() => {});
      }
    };
  }, []);

  const onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    setPlaying(status.isPlaying);
    setPositionSec((status.positionMillis || 0) / 1000);
    if (status.durationMillis && status.durationMillis > 0) {
      setTotalSec(status.durationMillis / 1000);
    }
    if (status.didJustFinish) {
      setPlaying(false);
      setPositionSec(0);
      void soundRef.current?.setPositionAsync(0).catch(() => {});
    }
  };

  const handleToggle = async () => {
    if (!uri) return;
    try {
      if (soundRef.current) {
        const status = await soundRef.current.getStatusAsync();
        if (status.isLoaded) {
          if (status.isPlaying) {
            await soundRef.current.pauseAsync();
          } else {
            await soundRef.current.playAsync();
          }
          return;
        }
      }
      setLoading(true);
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });
      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true },
        onPlaybackStatusUpdate
      );
      soundRef.current = sound;
    } catch {
      setPlaying(false);
    } finally {
      setLoading(false);
    }
  };

  const progress = totalSec > 0 ? Math.min(1, positionSec / totalSec) : 0;

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => void handleToggle()}
        disabled={!uri || loading}
        style={[styles.playBtn, { backgroundColor: accentColor }]}
        hitSlop={6}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : playing ? (
          <Pause size={15} color="#FFFFFF" fill="#FFFFFF" />
        ) : (
          <Play size={15} color="#FFFFFF" fill="#FFFFFF" />
        )}
      </Pressable>
      <View style={styles.body}>
        <View style={styles.waveform}>
          {WAVEFORM_BARS.map((amp, idx) => {
            const barFrac = (idx + 1) / WAVEFORM_BARS.length;
            const active = playing || positionSec > 0 ? barFrac <= progress : false;
            return (
              <View
                key={idx}
                style={[
                  styles.bar,
                  {
                    height: Math.max(5, Math.round(amp * 22)),
                    backgroundColor: active ? accentColor : 'rgba(148,163,184,0.45)',
                  },
                ]}
              />
            );
          })}
        </View>
        <View style={styles.metaRow}>
          <Text style={[styles.label, { color: textColor }]}>Voice note</Text>
          <Text style={[styles.time, { color: timeColor }]}>
            {formatSecs(playing || positionSec > 0 ? positionSec : totalSec)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 205,
    paddingVertical: 2,
  },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 5,
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
    height: 24,
  },
  bar: {
    flex: 1,
    borderRadius: 2,
    minWidth: 2.5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
  },
  time: {
    fontSize: 10.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});

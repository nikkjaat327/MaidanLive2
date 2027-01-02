import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Audio, type AVPlaybackStatus } from 'expo-av';
import { Pause, Play, RotateCcw } from 'lucide-react-native';

const WAVEFORM_BARS = [
  0.22, 0.42, 0.65, 0.38, 0.88, 0.55, 0.72, 0.45,
  0.92, 0.68, 0.34, 0.78, 0.52, 0.95, 0.60, 0.40,
  0.82, 0.48, 0.70, 0.96, 0.44, 0.62, 0.35, 0.74,
  0.58, 0.90, 0.50, 0.66, 0.30, 0.84, 0.56, 0.72,
];

const SPEED_STEPS = [1, 1.5, 2] as const;
type Speed = (typeof SPEED_STEPS)[number];

const POLL_INTERVAL_MS = 150;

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
  const [buffering, setBuffering] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [totalSec, setTotalSec] = useState(Number(durationSeconds || 0));
  const [speed, setSpeed] = useState<Speed>(1);
  const [error, setError] = useState(false);
  const [waveformWidth, setWaveformWidth] = useState(0);
  const [finished, setFinished] = useState(false);

  const scrubbingRef = useRef(false);
  const playingRef = useRef(false);
  const finishedRef = useRef(false);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressRef = useRef(0);

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    finishedRef.current = finished;
  }, [finished]);

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  // -------- Cleanup on URI change --------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      stopPolling();
      const prev = soundRef.current;
      soundRef.current = null;
      if (prev) await prev.unloadAsync().catch(() => {});
      if (!cancelled) {
        setPlaying(false);
        setBuffering(false);
        setPositionSec(0);
        setTotalSec(Number(durationSeconds || 0));
        setError(false);
        setSpeed(1);
        setFinished(false);
        progressRef.current = 0;
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uri, durationSeconds]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPolling();
      const s = soundRef.current;
      soundRef.current = null;
      if (s) void s.unloadAsync().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // -------- Pulse while playing --------
  useEffect(() => {
    if (!playing) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [playing, pulseAnim]);

  // -------- Finish handler (shared) --------
  const handleFinished = async () => {
    stopPolling();
    setPlaying(false);
    setFinished(true);
    progressRef.current = 0;
    setSpeed(1);
    try {
      const s = soundRef.current;
      if (s) {
        // Pause first, then rewind — guarantees it won't auto-play
        await s.pauseAsync().catch(() => {});
        await s.setPositionAsync(0).catch(() => {});
        await s.setRateAsync(1, true).catch(() => {});
      }
    } catch {
      // ignore
    }
    setPositionSec(0);
  };

  // -------- Polling --------
  const startPolling = () => {
    stopPolling();
    pollTimerRef.current = setInterval(async () => {
      const s = soundRef.current;
      if (!s) return;
      try {
        const status = await s.getStatusAsync();
        if (!status.isLoaded) return;

        if (status.durationMillis && status.durationMillis > 0) {
          setTotalSec((prev) => {
            const sec = status.durationMillis! / 1000;
            return Math.abs(prev - sec) > 0.05 ? sec : prev;
          });
        }

        if (!scrubbingRef.current) {
          const posSec = (status.positionMillis || 0) / 1000;
          if (Math.abs(posSec - progressRef.current) > 0.03) {
            progressRef.current = posSec;
            setPositionSec(posSec);
          }
        }

        // Finish detection — FIRST check this before updating playing state
        if (status.didJustFinish) {
          if (!finishedRef.current) {
            await handleFinished();
          }
          return;
        }

        // Only update playing if not finished
        if (
          status.isPlaying !== playingRef.current &&
          !status.didJustFinish
        ) {
          setPlaying(status.isPlaying);
        }
      } catch {
        // ignore poll errors
      }
    }, POLL_INTERVAL_MS);
  };

  // -------- Native status callback --------
  const onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;

    if (status.durationMillis && status.durationMillis > 0) {
      setTotalSec((prev) => {
        const sec = status.durationMillis! / 1000;
        return Math.abs(prev - sec) > 0.05 ? sec : prev;
      });
    }

    if (!scrubbingRef.current) {
      const posSec = (status.positionMillis || 0) / 1000;
      if (Math.abs(posSec - progressRef.current) > 0.03) {
        progressRef.current = posSec;
        setPositionSec(posSec);
      }
    }

    // Finish check FIRST
    if (status.didJustFinish) {
      if (!finishedRef.current) {
        void handleFinished();
      }
      return;
    }

    // Only set playing if not finishing
    if (!finishedRef.current) {
      setPlaying(status.isPlaying);
      setBuffering(Boolean(status.isBuffering && !status.isPlaying));
    }
  };

  // -------- Play / Pause --------
  const handleToggle = async () => {
    if (!uri || loading) return;
    setError(false);

    // If finished, start from beginning (explicit user action)
    const wasFinished = finishedRef.current;

    try {
      if (soundRef.current) {
        const status = await soundRef.current.getStatusAsync();
        if (status.isLoaded) {
          if (status.isPlaying) {
            await soundRef.current.pauseAsync();
            stopPolling();
            return;
          }
          // Not playing → starting playback
          if (wasFinished) {
            // User explicitly tapped play after finish → start from 0
            setFinished(false);
            finishedRef.current = false;
            await soundRef.current.setPositionAsync(0);
            progressRef.current = 0;
            setPositionSec(0);
          } else if (
            status.durationMillis &&
            status.positionMillis >= status.durationMillis - 100
          ) {
            await soundRef.current.setPositionAsync(0);
            progressRef.current = 0;
            setPositionSec(0);
          }
          await soundRef.current.setRateAsync(speed, true).catch(() => {});
          await soundRef.current.playAsync();
          startPolling();
          return;
        }
      }

      // First-time load — explicitly set isLooping: false
      setLoading(true);
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });
      const { sound } = await Audio.Sound.createAsync(
        { uri },
        {
          shouldPlay: true,
          isLooping: false, // explicit — prevent any replay
          rate: speed,
          shouldCorrectPitch: true,
        },
        onPlaybackStatusUpdate
      );
      soundRef.current = sound;
      startPolling();
    } catch {
      setPlaying(false);
      setError(true);
      stopPolling();
    } finally {
      setLoading(false);
    }
  };

  // -------- Speed --------
  const handleSpeed = async () => {
    const idx = SPEED_STEPS.indexOf(speed);
    const next = SPEED_STEPS[(idx + 1) % SPEED_STEPS.length];
    setSpeed(next);
    try {
      if (soundRef.current) {
        const status = await soundRef.current.getStatusAsync();
        if (status.isLoaded) {
          await soundRef.current.setRateAsync(next, true);
        }
      }
    } catch {
      // ignore
    }
  };

  // -------- Restart (long-press) --------
  const handleRestart = async () => {
    try {
      if (soundRef.current) {
        const status = await soundRef.current.getStatusAsync();
        if (status.isLoaded) {
          setFinished(false);
          finishedRef.current = false;
          await soundRef.current.setPositionAsync(0);
          progressRef.current = 0;
          setPositionSec(0);
          await soundRef.current.setRateAsync(speed, true).catch(() => {});
          await soundRef.current.playAsync();
          startPolling();
          return;
        }
      }
      await handleToggle();
    } catch {
      // ignore
    }
  };

  // -------- Seek --------
  const seekTo = async (fraction: number) => {
    const clamped = Math.max(0, Math.min(1, fraction));
    const targetSec = clamped * totalSec;
    progressRef.current = targetSec;
    setPositionSec(targetSec);
    // Seeking away from end clears "finished" state
    if (targetSec < totalSec - 0.1) {
      setFinished(false);
      finishedRef.current = false;
    }
    try {
      if (soundRef.current) {
        const status = await soundRef.current.getStatusAsync();
        if (status.isLoaded && status.durationMillis) {
          await soundRef.current.setPositionAsync(targetSec * 1000);
        }
      }
    } catch {
      // ignore
    }
  };

  // -------- Scrub gesture --------
  const waveformPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        if (waveformWidth <= 0) return;
        scrubbingRef.current = true;
        const x = evt.nativeEvent.locationX;
        void seekTo(x / waveformWidth);
      },
      onPanResponderMove: (evt) => {
        if (waveformWidth <= 0) return;
        const x = evt.nativeEvent.locationX;
        const frac = Math.max(0, Math.min(1, x / waveformWidth));
        const sec = frac * totalSec;
        progressRef.current = sec;
        setPositionSec(sec);
      },
      onPanResponderRelease: (evt) => {
        if (waveformWidth <= 0) {
          scrubbingRef.current = false;
          return;
        }
        const x = evt.nativeEvent.locationX;
        const frac = Math.max(0, Math.min(1, x / waveformWidth));
        void seekTo(frac);
        scrubbingRef.current = false;
      },
      onPanResponderTerminate: () => {
        scrubbingRef.current = false;
      },
    })
  ).current;

  const progress = totalSec > 0 ? Math.min(1, positionSec / totalSec) : 0;
  const isAtEnd = finished || (totalSec > 0 && positionSec >= totalSec - 0.1 && !playing);
  const showRemaining = playing || positionSec > 0;

  return (
    <View style={styles.wrap}>
      <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
        <Pressable
          onPress={() => void handleToggle()}
          onLongPress={() => void handleRestart()}
          disabled={!uri || loading}
          style={({ pressed }) => [
            styles.playBtn,
            { backgroundColor: accentColor, opacity: pressed ? 0.85 : 1 },
          ]}
          hitSlop={8}
        >
          {loading || buffering ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : isAtEnd ? (
            <RotateCcw size={15} color="#FFFFFF" strokeWidth={2.5} />
          ) : playing ? (
            <Pause size={15} color="#FFFFFF" fill="#FFFFFF" />
          ) : (
            <Play size={15} color="#FFFFFF" fill="#FFFFFF" />
          )}
        </Pressable>
      </Animated.View>

      <View style={styles.body}>
        <View
          {...waveformPan.panHandlers}
          onLayout={(e) => setWaveformWidth(e.nativeEvent.layout.width)}
          style={styles.waveform}
        >
          {WAVEFORM_BARS.map((amp, idx) => {
            const barFrac = (idx + 0.5) / WAVEFORM_BARS.length;
            const active = barFrac <= progress;
            const barHeight = Math.max(5, Math.round(amp * 24));
            return (
              <View
                key={idx}
                style={[
                  styles.bar,
                  {
                    height: barHeight,
                    backgroundColor: active
                      ? accentColor
                      : 'rgba(148,163,184,0.42)',
                    transform: [{ scaleY: active ? 1.08 : 1 }],
                  },
                ]}
              />
            );
          })}
        </View>

        <View style={styles.metaRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={[styles.label, { color: textColor }]}>
              {error
                ? 'Failed — tap to retry'
                : loading || buffering
                  ? 'Loading…'
                  : playing
                    ? 'Playing'
                    : isAtEnd
                      ? 'Tap to replay'
                      : positionSec > 0
                        ? 'Paused'
                        : 'Voice note'}
            </Text>
            {speed !== 1 ? (
              <Pressable
                onPress={() => void handleSpeed()}
                hitSlop={6}
                style={[
                  styles.speedBadge,
                  { backgroundColor: `${accentColor}22` },
                ]}
              >
                <Text style={[styles.speedText, { color: accentColor }]}>
                  {speed}x
                </Text>
              </Pressable>
            ) : null}
          </View>
          <Text style={[styles.time, { color: timeColor }]}>
            {showRemaining
              ? `-${formatSecs(Math.max(0, totalSec - positionSec))}`
              : formatSecs(totalSec)}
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
    minWidth: 215,
    paddingVertical: 4,
  },
  playBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  body: {
    flex: 1,
    gap: 6,
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 26,
  },
  bar: {
    flex: 1,
    borderRadius: 2,
    minWidth: 2,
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
  speedBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  speedText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  time: {
    fontSize: 10.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Image,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ResizeMode, Video, type AVPlaybackStatus } from "expo-av";
import { WebView } from "react-native-webview";
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react-native";
import { useMiniPlayer } from "../../context/MiniPlayerContext";
import { usePreferences } from "../../context/PreferencesContext";
import { useTheme } from "../../context/ThemeContext";
import { getSocketClient, retainMatchRoom } from "../../socket/client";
import { buildYouTubeEmbedUrl, isYouTubeUrl } from "./InAppVideoPlayer";
import { triggerLightHaptic } from "../../utils/haptics";

function formatMiniScoreLine(score: any): string {
  if (!score) return "";
  if (typeof score.finalSummary === "string" && score.finalSummary.trim()) {
    return score.finalSummary.trim();
  }
  const a = score.teamAScore;
  const b = score.teamBScore;
  const details = score.sportSpecificDetails || {};
  if (typeof a === "number" && typeof b === "number") {
    const wA =
      typeof details.teamAWickets === "number"
        ? `/${details.teamAWickets}`
        : "";
    const wB =
      typeof details.teamBWickets === "number"
        ? `/${details.teamBWickets}`
        : "";
    return `${a}${wA} - ${b}${wB}`;
  }
  return "";
}

const MINI_W = 232;
const MINI_VIDEO_H = 130;
const MARGIN = 14;

export function FloatingMiniPlayer() {
  const {
    session,
    closeMiniPlayer,
    expandMiniPlayer,
    togglePaused,
    toggleMuted,
    updateScoreText,
  } = useMiniPlayer();
  const { dataSaver } = usePreferences();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const pathname = usePathname() || "/";

  const [dismissing, setDismissing] = useState(false);
  const [compactPill, setCompactPill] = useState(false);
  const [progressRatio, setProgressRatio] = useState(0);

  const isSameMatchRoute =
    Boolean(session?.matchId) && pathname === `/match/${session?.matchId}`;

  const bottomSafe = Math.max(insets.bottom, 8) + 84;
  const maxX = Math.max(MARGIN, screenW - MINI_W - MARGIN);
  const minY = Math.max(insets.top + 56, 68);
  const maxY = Math.max(minY, screenH - bottomSafe - MINI_VIDEO_H - 60);

  const pos = useRef(new Animated.ValueXY({ x: maxX, y: maxY })).current;
  const lastPosRef = useRef({ x: maxX, y: maxY });
  const opacity = useRef(new Animated.Value(1)).current;

  // Clamp position on screen size change
  useEffect(() => {
    const clampedX = Math.min(Math.max(lastPosRef.current.x, MARGIN), maxX);
    const clampedY = Math.min(Math.max(lastPosRef.current.y, minY), maxY);
    lastPosRef.current = { x: clampedX, y: clampedY };
    pos.setValue({ x: clampedX, y: clampedY });
  }, [maxX, minY, maxY, pos]);

  // Reset dismissal & pill state when a new session appears
  useEffect(() => {
    if (session) {
      setDismissing(false);
      setCompactPill(false);
      setProgressRatio(0);
      opacity.setValue(1);
    }
  }, [session?.matchId, opacity]);

  // Keep minimized score ticker live via match socket
  useEffect(() => {
    if (!session?.matchId || isSameMatchRoute) return;
    const matchId = session.matchId;
    const socket = getSocketClient();
    const release = retainMatchRoom(matchId);

    const onScore = (payload: any) => {
      const targetId = String(
        payload?.liveStreamId || payload?.streamId || payload?.id || "",
      );
      if (targetId && targetId !== matchId) return;
      const incoming =
        payload?.score || (payload?.teamAScore != null ? payload : null);
      if (incoming) {
        const nextText = formatMiniScoreLine(incoming);
        if (nextText) updateScoreText(matchId, nextText);
      }
    };

    socket.on("score:updated", onScore);
    socket.on("score:event:created", onScore);
    socket.on("kabaddi:state", onScore);

    return () => {
      release();
      socket.off("score:updated", onScore);
      socket.off("score:event:created", onScore);
      socket.off("kabaddi:state", onScore);
    };
  }, [session?.matchId, isSameMatchRoute, updateScoreText]);

  const handleDismiss = () => {
    if (dismissing) return;
    setDismissing(true);
    triggerLightHaptic();
    Animated.timing(opacity, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      closeMiniPlayer();
      setDismissing(false);
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 8 || Math.abs(g.dy) > 8,
        onPanResponderGrant: () => {
          pos.setOffset({ x: lastPosRef.current.x, y: lastPosRef.current.y });
          pos.setValue({ x: 0, y: 0 });
        },
        onPanResponderMove: Animated.event([null, { dx: pos.x, dy: pos.y }], {
          useNativeDriver: false,
        }),
        onPanResponderRelease: (_, g) => {
          pos.flattenOffset();

          // Swipe down far → dismiss
          if (g.dy > 120 && Math.abs(g.dy) > Math.abs(g.dx) * 1.4) {
            handleDismiss();
            return;
          }

          const rawX = lastPosRef.current.x + g.dx;
          const rawY = lastPosRef.current.y + g.dy;
          // Snap smoothly to nearest edge
          const snapX = rawX + MINI_W / 2 < screenW / 2 ? MARGIN : maxX;
          const snapY = Math.min(Math.max(rawY, minY), maxY);
          lastPosRef.current = { x: snapX, y: snapY };
          Animated.spring(pos, {
            toValue: { x: snapX, y: snapY },
            damping: 22,
            stiffness: 240,
            mass: 0.9,
            useNativeDriver: false,
          }).start();
        },
        onPanResponderTerminate: () => {
          pos.flattenOffset();
          Animated.spring(pos, {
            toValue: {
              x: lastPosRef.current.x,
              y: lastPosRef.current.y,
            },
            useNativeDriver: false,
          }).start();
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pos, screenW, maxX, minY, maxY, dismissing],
  );

  if (!session || isSameMatchRoute) return null;

  const activeUrl =
    dataSaver && session.dataSaverUrl ? session.dataSaverUrl : session.url;
  const yt = isYouTubeUrl(activeUrl);
  const embedUrl = yt
    ? buildYouTubeEmbedUrl(
        activeUrl,
        !session.paused,
        session.startSeconds,
        false,
      )
    : null;

  const scrimColor = "rgba(2,6,23,0.68)";
  const cardBg = isDark ? colors.card || "#0F172A" : colors.card || "#FFFFFF";

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.wrapper,
        compactPill && styles.pillWrapper,
        {
          backgroundColor: cardBg,
          borderColor: colors.borderStrong || colors.border,
          opacity,
          transform: pos.getTranslateTransform(),
        },
      ]}
    >
      {compactPill ? (
        <View style={styles.pillRow}>
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              setCompactPill(false);
            }}
            style={styles.pillMain}
            accessibilityRole="button"
            accessibilityLabel={`Expand live score for ${session.title}`}
          >
            {session.isLive ? <View style={styles.pillLiveDot} /> : null}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.pillTitle, { color: colors.text }]} numberOfLines={1}>
                {session.scoreText || session.title}
              </Text>
              {session.scoreText ? (
                <Text
                  style={[styles.pillSub, { color: colors.muted || "#94A3B8" }]}
                  numberOfLines={1}
                >
                  {session.title}
                </Text>
              ) : null}
            </View>
          </Pressable>
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              expandMiniPlayer();
            }}
            hitSlop={8}
            style={[styles.pillIconBtn, { backgroundColor: `${colors.brand || "#EA580C"}22` }]}
            accessibilityLabel="Open full match"
          >
            <Maximize2 size={13} color={colors.brand || "#EA580C"} />
          </Pressable>
          <Pressable
            onPress={handleDismiss}
            hitSlop={8}
            style={styles.pillIconBtn}
            accessibilityLabel="Close live score pill"
          >
            <X size={13} color={colors.muted || "#94A3B8"} />
          </Pressable>
        </View>
      ) : (
        <>
      {/* Video area */}
      <Pressable
        onPress={() => {
          triggerLightHaptic();
          expandMiniPlayer();
        }}
        onLongPress={handleDismiss}
        delayLongPress={400}
        style={styles.videoBox}
        accessibilityRole="button"
        accessibilityLabel={`Expand ${session.title}`}
      >
        {yt && embedUrl && Platform.OS !== "web" ? (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <WebView
              source={{ uri: embedUrl }}
              style={styles.fill}
              javaScriptEnabled
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              scrollEnabled={false}
            />
          </View>
        ) : !yt && activeUrl ? (
          <Video
            source={{ uri: activeUrl }}
            posterSource={
              session.posterUrl ? { uri: session.posterUrl } : undefined
            }
            usePoster={Boolean(session.posterUrl)}
            style={styles.fill}
            resizeMode={ResizeMode.COVER}
            shouldPlay={!session.paused}
            isMuted={Boolean(session.muted)}
            isLooping={!session.isLive}
            progressUpdateIntervalMillis={1000}
            onPlaybackStatusUpdate={(status: AVPlaybackStatus) => {
              if (!status.isLoaded) return;
              if (status.durationMillis && status.durationMillis > 0) {
                setProgressRatio(
                  Math.max(0, Math.min(1, status.positionMillis / status.durationMillis))
                );
              }
            }}
          />
        ) : session.posterUrl ? (
          <Image
            source={{ uri: session.posterUrl }}
            style={styles.fill}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.fill, { backgroundColor: "#0F172A" }]} />
        )}

        {/* Top scrim + controls */}
        <View style={[styles.topScrim, { backgroundColor: scrimColor }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            {session.isLive ? (
              <View style={styles.liveChip}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
            ) : null}
            {session.paused && !yt ? (
              <View style={styles.pausedChip}>
                <Pause size={9} color="#FFFFFF" fill="#FFFFFF" />
                <Text style={styles.pausedText}>PAUSED</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.topActions}>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                triggerLightHaptic();
                setCompactPill(true);
              }}
              hitSlop={10}
              style={styles.iconCircle}
              accessibilityLabel="Collapse to live score pill"
            >
              <Minimize2 size={12} color="#FFFFFF" />
            </Pressable>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                expandMiniPlayer();
              }}
              hitSlop={10}
              style={styles.iconCircle}
              accessibilityLabel="Expand player"
            >
              <Maximize2 size={13} color="#FFFFFF" />
            </Pressable>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                handleDismiss();
              }}
              hitSlop={10}
              style={styles.iconCircle}
              accessibilityLabel="Close mini-player"
            >
              <X size={14} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Bottom controls (non-YouTube) */}
        {!yt ? (
          <View
            style={[styles.bottomControls, { backgroundColor: scrimColor }]}
          >
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                triggerLightHaptic();
                togglePaused();
              }}
              hitSlop={10}
              style={styles.iconCircle}
              accessibilityLabel={
                session.paused ? "Play stream" : "Pause stream"
              }
            >
              {session.paused ? (
                <Play size={14} color="#FFFFFF" fill="#FFFFFF" />
              ) : (
                <Pause size={14} color="#FFFFFF" fill="#FFFFFF" />
              )}
            </Pressable>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                toggleMuted();
              }}
              hitSlop={10}
              style={styles.iconCircle}
              accessibilityLabel={
                session.muted ? "Unmute stream" : "Mute stream"
              }
            >
              {session.muted ? (
                <VolumeX size={13} color="#FFFFFF" />
              ) : (
                <Volume2 size={13} color="#FFFFFF" />
              )}
            </Pressable>
          </View>
        ) : null}

        {/* Real progress bar for VOD / DVR non-YT streams */}
        {!yt && (session.isLive || progressRatio > 0) ? (
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: session.isLive ? "100%" : `${Math.round(progressRatio * 100)}%`,
                  backgroundColor: session.isLive ? colors.live : colors.brand,
                },
              ]}
            />
          </View>
        ) : null}
      </Pressable>

      {/* Meta bar */}
      <Pressable
        onPress={() => {
          triggerLightHaptic();
          expandMiniPlayer();
        }}
        style={styles.metaBar}
      >
        <View style={styles.metaTextWrap}>
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={1}
          >
            {session.title}
          </Text>
          {session.scoreText ? (
            <View style={styles.scorePill}>
              <Text style={styles.scoreText} numberOfLines={1}>
                {session.scoreText}
              </Text>
            </View>
          ) : session.subtitle ? (
            <Text
              style={[styles.subText, { color: colors.muted || "#94A3B8" }]}
              numberOfLines={1}
            >
              {session.subtitle}
            </Text>
          ) : null}
        </View>
        <View
          style={[
            styles.expandHint,
            { backgroundColor: `${colors.brand || "#EA580C"}22` },
          ]}
        >
          <Maximize2 size={11} color={colors.brand || "#EA580C"} />
        </View>
      </Pressable>
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    top: 0,
    left: 0,
    width: MINI_W,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    zIndex: 950,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.36,
    shadowRadius: 18,
    elevation: 18,
  },
  videoBox: {
    width: "100%",
    height: MINI_VIDEO_H,
    backgroundColor: "#020617",
    justifyContent: "space-between",
  },
  fill: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },

  /* Top scrim */
  topScrim: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  liveChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: "#EF4444",
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#FFFFFF",
  },
  liveText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  pausedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: "rgba(148,163,184,0.55)",
  },
  pausedText: {
    color: "#FFFFFF",
    fontSize: 8.5,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(2,6,23,0.72)",
    alignItems: "center",
    justifyContent: "center",
  },

  /* Bottom controls */
  bottomControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingVertical: 6,
  },

  /* Progress bar */
  progressTrack: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  progressFill: {
    height: "100%",
  },

  /* Meta bar */
  metaBar: {
    paddingHorizontal: 11,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  metaTextWrap: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  title: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  scorePill: {
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: "rgba(255,107,0,0.14)",
  },
  scoreText: {
    color: "#FF6B00",
    fontSize: 11,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  subText: {
    fontSize: 10.5,
    fontWeight: "600",
  },
  expandHint: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  pillWrapper: {
    width: MINI_W,
    borderRadius: 24,
  },
  pillRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
    minHeight: 48,
  },
  pillMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    minWidth: 0,
  },
  pillLiveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#EF4444",
    flexShrink: 0,
  },
  pillTitle: {
    fontSize: 12,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  pillSub: {
    fontSize: 10,
    fontWeight: "600",
  },
  pillIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(148,163,184,0.16)",
  },
});

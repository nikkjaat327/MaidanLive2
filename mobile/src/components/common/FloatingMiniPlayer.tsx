import { useEffect, useMemo, useRef } from 'react';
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
} from 'react-native';
import { usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ResizeMode, Video } from 'expo-av';
import { WebView } from 'react-native-webview';
import {
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import { useMiniPlayer } from '../../context/MiniPlayerContext';
import { usePreferences } from '../../context/PreferencesContext';
import { useTheme } from '../../context/ThemeContext';
import { getSocketClient, retainMatchRoom } from '../../socket/client';
import { buildYouTubeEmbedUrl, isYouTubeUrl } from './InAppVideoPlayer';
import { triggerLightHaptic } from '../../utils/haptics';

function formatMiniScoreLine(score: any): string {
  if (!score) return '';
  if (typeof score.finalSummary === 'string' && score.finalSummary.trim()) {
    return score.finalSummary.trim();
  }
  const a = score.teamAScore;
  const b = score.teamBScore;
  const details = score.sportSpecificDetails || {};
  if (typeof a === 'number' && typeof b === 'number') {
    const wA = typeof details.teamAWickets === 'number' ? `/${details.teamAWickets}` : '';
    const wB = typeof details.teamBWickets === 'number' ? `/${details.teamBWickets}` : '';
    return `${a}${wA} - ${b}${wB}`;
  }
  return '';
}

const MINI_W = 212;
const MINI_VIDEO_H = 118;
const MARGIN = 12;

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
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const pathname = usePathname() || '/';

  // Hide mini-player when the user is already inside that exact match page
  const isSameMatchRoute =
    Boolean(session?.matchId) && pathname === `/match/${session?.matchId}`;

  const bottomSafe = Math.max(insets.bottom, 8) + 84;
  const maxX = Math.max(MARGIN, screenW - MINI_W - MARGIN);
  const minY = Math.max(insets.top + 56, 68);
  const maxY = Math.max(minY, screenH - bottomSafe - MINI_VIDEO_H - 44);

  const pos = useRef(new Animated.ValueXY({ x: maxX, y: maxY })).current;
  const lastPosRef = useRef({ x: maxX, y: maxY });

  useEffect(() => {
    const clampedX = Math.min(Math.max(lastPosRef.current.x, MARGIN), maxX);
    const clampedY = Math.min(Math.max(lastPosRef.current.y, minY), maxY);
    lastPosRef.current = { x: clampedX, y: clampedY };
    pos.setValue({ x: clampedX, y: clampedY });
  }, [maxX, minY, maxY, pos]);

  // Keep minimized score ticker live via match socket
  useEffect(() => {
    if (!session?.matchId || isSameMatchRoute) return;
    const matchId = session.matchId;
    const socket = getSocketClient();
    const release = retainMatchRoom(matchId);

    const onScore = (payload: any) => {
      const targetId = String(payload?.liveStreamId || payload?.streamId || payload?.id || '');
      if (targetId && targetId !== matchId) return;
      const incoming = payload?.score || (payload?.teamAScore != null ? payload : null);
      if (incoming) {
        const nextText = formatMiniScoreLine(incoming);
        if (nextText) updateScoreText(matchId, nextText);
      }
    };

    socket.on('score:updated', onScore);
    socket.on('score:event:created', onScore);
    socket.on('kabaddi:state', onScore);

    return () => {
      release();
      socket.off('score:updated', onScore);
      socket.off('score:event:created', onScore);
      socket.off('kabaddi:state', onScore);
    };
  }, [session?.matchId, isSameMatchRoute, updateScoreText]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
        onPanResponderGrant: () => {
          pos.setOffset({ x: lastPosRef.current.x, y: lastPosRef.current.y });
          pos.setValue({ x: 0, y: 0 });
        },
        onPanResponderMove: Animated.event([null, { dx: pos.x, dy: pos.y }], {
          useNativeDriver: false,
        }),
        onPanResponderRelease: (_, g) => {
          pos.flattenOffset();
          const rawX = lastPosRef.current.x + g.dx;
          const rawY = lastPosRef.current.y + g.dy;
          // Snap smoothly to left or right edge
          const snapX = rawX + MINI_W / 2 < screenW / 2 ? MARGIN : maxX;
          const snapY = Math.min(Math.max(rawY, minY), maxY);
          lastPosRef.current = { x: snapX, y: snapY };
          Animated.spring(pos, {
            toValue: { x: snapX, y: snapY },
            damping: 20,
            stiffness: 220,
            useNativeDriver: false,
          }).start();
        },
      }),
    [pos, screenW, maxX, minY, maxY]
  );

  if (!session || isSameMatchRoute) return null;

  const activeUrl =
    dataSaver && session.dataSaverUrl ? session.dataSaverUrl : session.url;
  const yt = isYouTubeUrl(activeUrl);
  const embedUrl = yt
    ? buildYouTubeEmbedUrl(activeUrl, !session.paused, session.startSeconds, false)
    : null;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.card,
          borderColor: colors.borderStrong,
          transform: pos.getTranslateTransform(),
        },
      ]}
    >
      <Pressable
        onPress={() => {
          triggerLightHaptic();
          expandMiniPlayer();
        }}
        style={styles.videoBox}
        accessibilityRole="button"
        accessibilityLabel={`Expand ${session.title}`}
      >
        {yt && embedUrl && Platform.OS !== 'web' ? (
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
            posterSource={session.posterUrl ? { uri: session.posterUrl } : undefined}
            usePoster={Boolean(session.posterUrl)}
            style={styles.fill}
            resizeMode={ResizeMode.COVER}
            shouldPlay={!session.paused}
            isMuted={Boolean(session.muted)}
          />
        ) : session.posterUrl ? (
          <Image
            source={{ uri: session.posterUrl }}
            style={styles.fill}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.fill, { backgroundColor: '#0F172A' }]} />
        )}

        <View style={styles.topScrim}>
          {session.isLive ? (
            <View style={styles.liveChip}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          ) : (
            <View />
          )}
          <View style={styles.topActions}>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                expandMiniPlayer();
              }}
              hitSlop={8}
              style={styles.iconCircle}
              accessibilityLabel="Expand player"
            >
              <Maximize2 size={12} color="#FFFFFF" />
            </Pressable>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                triggerLightHaptic();
                closeMiniPlayer();
              }}
              hitSlop={8}
              style={styles.iconCircle}
              accessibilityLabel="Close mini-player"
            >
              <X size={13} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {!yt ? (
          <View style={styles.bottomControls}>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                triggerLightHaptic();
                togglePaused();
              }}
              hitSlop={8}
              style={styles.iconCircle}
              accessibilityLabel={session.paused ? 'Play stream' : 'Pause stream'}
            >
              {session.paused ? (
                <Play size={12} color="#FFFFFF" fill="#FFFFFF" />
              ) : (
                <Pause size={12} color="#FFFFFF" fill="#FFFFFF" />
              )}
            </Pressable>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                toggleMuted();
              }}
              hitSlop={8}
              style={styles.iconCircle}
              accessibilityLabel={session.muted ? 'Unmute stream' : 'Mute stream'}
            >
              {session.muted ? (
                <VolumeX size={12} color="#FFFFFF" />
              ) : (
                <Volume2 size={12} color="#FFFFFF" />
              )}
            </Pressable>
          </View>
        ) : null}
      </Pressable>

      <Pressable onPress={expandMiniPlayer} style={styles.metaBar}>
        <View style={styles.metaTextWrap}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {session.title}
          </Text>
          {session.scoreText ? (
            <Text style={styles.scoreText} numberOfLines={1}>
              {session.scoreText}
            </Text>
          ) : session.subtitle ? (
            <Text style={[styles.subText, { color: colors.textMuted }]} numberOfLines={1}>
              {session.subtitle}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: MINI_W,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    zIndex: 950,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.34,
    shadowRadius: 14,
    elevation: 14,
  },
  videoBox: {
    width: '100%',
    height: MINI_VIDEO_H,
    backgroundColor: '#020617',
    justifyContent: 'space-between',
  },
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  topScrim: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 7,
    paddingTop: 7,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    backgroundColor: '#EF4444',
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  liveText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  iconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(2,6,23,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 7,
    paddingBottom: 7,
  },
  metaBar: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaTextWrap: {
    flex: 1,
    gap: 1,
  },
  title: {
    fontSize: 11,
    fontWeight: '800',
  },
  scoreText: {
    color: '#FF6B00',
    fontSize: 10,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  subText: {
    fontSize: 10,
    fontWeight: '600',
  },
});

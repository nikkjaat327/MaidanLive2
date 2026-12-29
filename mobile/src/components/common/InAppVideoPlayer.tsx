import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ResizeMode, Video } from 'expo-av';
import { WebView } from 'react-native-webview';
import {
  ExternalLink,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import { COLORS } from '../../theme/colors';

function extractYouTubeId(url: string): string | null {
  const clean = (url || '').trim();
  if (!clean) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/live\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const match = clean.match(re);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function isYouTubeUrl(url: string): boolean {
  return Boolean(extractYouTubeId(url));
}

export function buildYouTubeEmbedUrl(
  url: string,
  autoplay = true,
  startSeconds?: number
): string | null {
  const id = extractYouTubeId(url);
  if (!id) return null;
  const start =
    typeof startSeconds === 'number' && Number.isFinite(startSeconds) && startSeconds > 0
      ? `&start=${Math.floor(startSeconds)}`
      : '';
  return `https://www.youtube.com/embed/${id}?autoplay=${autoplay ? 1 : 0}&playsinline=1&rel=0&modestbranding=1&fs=1${start}`;
}

export interface InAppVideoPlayerProps {
  url: string;
  posterUrl?: string;
  title?: string;
  autoPlay?: boolean;
  height?: number;
  loop?: boolean;
  showFullscreenButton?: boolean;
  startSeconds?: number;
  onClose?: () => void;
}

export function InAppVideoPlayer({
  url,
  posterUrl,
  title,
  autoPlay = false,
  height = 220,
  loop = false,
  showFullscreenButton = true,
  startSeconds,
  onClose,
}: InAppVideoPlayerProps) {
  const videoRef = useRef<Video | null>(null);
  const [playing, setPlaying] = useState(autoPlay);
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const normalizedStart =
    typeof startSeconds === 'number' && Number.isFinite(startSeconds) && startSeconds > 0
      ? Math.floor(startSeconds)
      : undefined;

  const embedUrl = useMemo(
    () => buildYouTubeEmbedUrl(url, playing || autoPlay, normalizedStart),
    [url, playing, autoPlay, normalizedStart]
  );
  const isWeb = Platform.OS === 'web';

  useEffect(() => {
    if (embedUrl || normalizedStart === undefined) return;
    void videoRef.current
      ?.setPositionAsync(normalizedStart * 1000)
      .then(() => videoRef.current?.playAsync())
      .catch(() => {});
  }, [embedUrl, normalizedStart]);

  const renderInner = (isModal = false) => {
    const boxStyle = isModal ? styles.modalVideoStage : [styles.stage, { height }];

    if (!url || failed) {
      return (
        <View style={boxStyle}>
          {posterUrl ? (
            <Image source={{ uri: posterUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : null}
          <View style={styles.fallbackOverlay}>
            <Text style={styles.fallbackTitle}>
              {failed ? 'In-app playback unavailable' : 'Stream URL unavailable'}
            </Text>
            {url ? (
              <Pressable
                onPress={() => void Linking.openURL(url).catch(() => {})}
                style={styles.externalBtn}
              >
                <ExternalLink size={14} color="#FFFFFF" />
                <Text style={styles.externalBtnText}>Open Externally</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      );
    }

    if (embedUrl) {
      if (isWeb) {
        return (
          <View style={boxStyle}>
            <iframe
              src={embedUrl}
              title={title || 'MaidanLive Player'}
              style={{ width: '100%', height: '100%', border: 0 }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </View>
        );
      }
      return (
        <View style={boxStyle}>
          <WebView
            source={{ uri: embedUrl }}
            style={StyleSheet.absoluteFill}
            allowsInlineMediaPlayback
            allowsFullscreenVideo
            mediaPlaybackRequiresUserAction={false}
            javaScriptEnabled
            domStorageEnabled
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            onError={() => setFailed(true)}
          />
          {loading ? (
            <View style={styles.loaderOverlay}>
              <ActivityIndicator size="large" color={COLORS.brand} />
            </View>
          ) : null}
          {showFullscreenButton && !isModal ? (
            <Pressable
              onPress={() => setFullscreen(true)}
              style={styles.fsCornerBtn}
              accessibilityLabel="Fullscreen player"
            >
              <Maximize2 size={15} color="#FFFFFF" />
            </Pressable>
          ) : null}
        </View>
      );
    }

    // Native HLS / MP4 / Direct video playback using expo-av
    return (
      <View style={boxStyle}>
        <Video
          ref={videoRef}
          source={{ uri: url }}
          style={StyleSheet.absoluteFill}
          resizeMode={isModal ? ResizeMode.CONTAIN : ResizeMode.COVER}
          shouldPlay={playing}
          isLooping={loop}
          isMuted={muted}
          positionMillis={normalizedStart ? normalizedStart * 1000 : undefined}
          useNativeControls={isModal}
          posterSource={posterUrl ? { uri: posterUrl } : undefined}
          usePoster={Boolean(posterUrl)}
          onLoadStart={() => setLoading(true)}
          onLoad={() => setLoading(false)}
          onPlaybackStatusUpdate={(status) => {
            if (status.isLoaded) {
              setPlaying(status.isPlaying);
              setLoading(false);
            }
          }}
          onError={() => setFailed(true)}
        />
        {loading ? (
          <View style={styles.loaderOverlay}>
            <ActivityIndicator size="large" color={COLORS.brand} />
          </View>
        ) : null}

        {!isModal ? (
          <View style={styles.controlsBar}>
            <Pressable
              onPress={() => {
                if (playing) {
                  void videoRef.current?.pauseAsync().catch(() => {});
                  setPlaying(false);
                } else {
                  void videoRef.current?.playAsync().catch(() => {});
                  setPlaying(true);
                }
              }}
              style={styles.ctrlBtn}
              accessibilityLabel={playing ? 'Pause' : 'Play'}
            >
              {playing ? (
                <Pause size={16} color="#FFFFFF" />
              ) : (
                <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
              )}
            </Pressable>

            <View style={styles.ctrlRight}>
              <Pressable
                onPress={() => setMuted((m) => !m)}
                style={styles.ctrlBtn}
                accessibilityLabel={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? (
                  <VolumeX size={16} color="#FFFFFF" />
                ) : (
                  <Volume2 size={16} color="#FFFFFF" />
                )}
              </Pressable>
              {showFullscreenButton ? (
                <Pressable
                  onPress={() => setFullscreen(true)}
                  style={styles.ctrlBtn}
                  accessibilityLabel="Fullscreen"
                >
                  <Maximize2 size={15} color="#FFFFFF" />
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.wrapper}>
      {renderInner(false)}
      {onClose ? (
        <Pressable onPress={onClose} style={styles.closeCornerBtn} accessibilityLabel="Close player">
          <X size={16} color="#FFFFFF" />
        </Pressable>
      ) : null}

      <Modal
        visible={fullscreen}
        animationType="fade"
        supportedOrientations={['portrait', 'landscape']}
        onRequestClose={() => setFullscreen(false)}
      >
        <View style={styles.modalRoot}>
          <View style={styles.modalTopBar}>
            <Text style={styles.modalTitle} numberOfLines={1}>
              {title || 'MaidanLive Player'}
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setFullscreen(false)}
                style={styles.modalIconBtn}
                accessibilityLabel="Exit fullscreen"
              >
                <Minimize2 size={18} color="#FFFFFF" />
              </Pressable>
              <Pressable
                onPress={() => setFullscreen(false)}
                style={styles.modalIconBtn}
                accessibilityLabel="Close fullscreen"
              >
                <X size={20} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
          {renderInner(true)}
        </View>
      </Modal>
    </View>
  );
}

export interface VideoPlayerModalProps {
  visible: boolean;
  url: string;
  posterUrl?: string;
  title?: string;
  loop?: boolean;
  onClose: () => void;
}

export function VideoPlayerModal({
  visible,
  url,
  posterUrl,
  title,
  loop = false,
  onClose,
}: VideoPlayerModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}
    >
      <View style={styles.modalRoot}>
        <View style={styles.modalTopBar}>
          <Text style={styles.modalTitle} numberOfLines={1}>
            {title || 'Video Player'}
          </Text>
          <View style={styles.modalActions}>
            {url ? (
              <Pressable
                onPress={() => void Linking.openURL(url).catch(() => {})}
                style={styles.modalIconBtn}
                accessibilityLabel="Open externally"
              >
                <ExternalLink size={17} color="#FFFFFF" />
              </Pressable>
            ) : null}
            <Pressable
              onPress={onClose}
              style={styles.modalIconBtn}
              accessibilityLabel="Close video"
            >
              <X size={21} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
        {visible && url ? (
          <InAppVideoPlayer
            url={url}
            posterUrl={posterUrl}
            title={title}
            autoPlay
            loop={loop}
            showFullscreenButton={false}
          />
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    position: 'relative',
  },
  stage: {
    width: '100%',
    backgroundColor: '#020617',
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
  },
  modalVideoStage: {
    flex: 1,
    width: '100%',
    backgroundColor: '#000000',
    justifyContent: 'center',
  },
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(2,6,23,0.45)',
  },
  controlsBar: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ctrlRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ctrlBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(2,6,23,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  fsCornerBtn: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(2,6,23,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeCornerBtn: {
    position: 'absolute',
    right: 10,
    top: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(2,6,23,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2,6,23,0.76)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 16,
  },
  fallbackTitle: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '700',
  },
  externalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  externalBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  modalRoot: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
  },
  modalTopBar: {
    position: 'absolute',
    top: 40,
    left: 14,
    right: 14,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalTitle: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(15,23,42,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

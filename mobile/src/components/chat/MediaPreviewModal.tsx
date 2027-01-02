import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Video, ResizeMode } from "expo-av";
import {
  Download,
  ExternalLink,
  Play,
  Send,
  Share2,
  X,
} from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";

export interface StagedChatMedia {
  uri: string;
  name: string;
  mimeType: string;
  type: "image" | "video";
  durationSeconds?: number | null;
}

interface MediaComposerModalProps {
  media: StagedChatMedia | null;
  recipientName: string;
  caption: string;
  sending: boolean;
  onChangeCaption: (text: string) => void;
  onCancel: () => void;
  onSend: () => void;
}

const CAPTION_MAX = 800;

export function MediaComposerModal({
  media,
  recipientName,
  caption,
  sending,
  onChangeCaption,
  onCancel,
  onSend,
}: MediaComposerModalProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const insets = useSafeAreaInsets();
  const safeTop = Math.max(
    insets.top,
    Platform.OS === "android" ? StatusBar.currentHeight || 0 : 0,
    24
  );
  const [captionFocused, setCaptionFocused] = useState(false);
  const [discardSheetOpen, setDiscardSheetOpen] = useState(false);
  const videoRef = useRef<Video>(null);

  // Reset focus and sheet when modal closes
  useEffect(() => {
    if (!media) {
      setCaptionFocused(false);
      setDiscardSheetOpen(false);
    }
  }, [media]);

  const handleCancel = () => {
    if (sending) return;
    if (caption.trim().length > 0) {
      setDiscardSheetOpen(true);
    } else {
      onCancel();
    }
  };

  const isVideo = media?.type === "video";
  const captionLen = caption.length;
  const nearLimit = captionLen > CAPTION_MAX * 0.9;

  return (
    <Modal
      visible={Boolean(media)}
      animationType="fade"
      onRequestClose={handleCancel}
      statusBarTranslucent
    >
      <View style={styles.darkScreen}>
        <SafeAreaView style={{ flex: 1 }} edges={["bottom"]}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            {/* Top bar with scrim */}
            <View style={[styles.topBar, { paddingTop: safeTop + 10 }]}>
              <Pressable
                onPress={handleCancel}
                style={styles.iconCircle}
                hitSlop={10}
                disabled={sending}
              >
                <X size={22} color="#FFFFFF" />
              </Pressable>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.previewTitle} numberOfLines={1}>
                  {isVideo
                    ? tr("Send Video", "वीडियो भेजें")
                    : tr("Send Photo", "फ़ोटो भेजें")}
                </Text>
                <Text style={styles.previewSub} numberOfLines={1}>
                  {tr("to ", "को ")}
                  <Text style={{ fontWeight: "700", color: "#FFFFFF" }}>
                    {recipientName}
                  </Text>
                </Text>
              </View>
              {media?.durationSeconds ? (
                <View style={styles.durationPill}>
                  <Play size={11} color="#FFFFFF" fill="#FFFFFF" />
                  <Text style={styles.durationText}>
                    {formatDuration(media.durationSeconds)}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Stage */}
            <View style={styles.stage}>
              {media ? (
                isVideo ? (
                  <Video
                    ref={videoRef}
                    source={{ uri: media.uri }}
                    style={styles.fullMedia}
                    resizeMode={ResizeMode.CONTAIN}
                    useNativeControls
                    isLooping
                    shouldPlay={false}
                  />
                ) : (
                  <Image
                    source={{ uri: media.uri }}
                    style={styles.fullMedia}
                    resizeMode="contain"
                  />
                )
              ) : null}
            </View>

            {/* Caption bar */}
            <View style={styles.captionBar}>
              <View
                style={[
                  styles.captionInputWrap,
                  captionFocused && {
                    borderColor: colors.brand,
                    backgroundColor: "rgba(255,255,255,0.18)",
                  },
                ]}
              >
                <TextInput
                  value={caption}
                  onChangeText={onChangeCaption}
                  placeholder={tr("Add a caption...", "कैप्शन लिखें...")}
                  placeholderTextColor="rgba(255,255,255,0.55)"
                  style={styles.captionInput}
                  multiline
                  maxLength={CAPTION_MAX}
                  editable={!sending}
                  onFocus={() => setCaptionFocused(true)}
                  onBlur={() => setCaptionFocused(false)}
                />
                {captionLen > 0 ? (
                  <Text
                    style={[
                      styles.charCount,
                      {
                        color: nearLimit ? "#FCA5A5" : "rgba(255,255,255,0.5)",
                      },
                    ]}
                  >
                    {captionLen}/{CAPTION_MAX}
                  </Text>
                ) : null}
              </View>

              <Pressable
                disabled={sending}
                onPress={onSend}
                style={({ pressed }) => [
                  styles.sendFab,
                  {
                    backgroundColor: colors.brand,
                    opacity: sending ? 0.65 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                {sending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Send size={20} color="#FFFFFF" />
                )}
              </Pressable>
            </View>
          </KeyboardAvoidingView>

          {discardSheetOpen ? (
            <Pressable
              onPress={() => setDiscardSheetOpen(false)}
              style={styles.sheetOverlay}
            >
              <Pressable onPress={() => {}} style={styles.confirmSheet}>
                <View style={styles.sheetHandle} />
                <Text style={styles.sheetTitle}>
                  {tr("Discard this media?", "यह मीडिया हटाएं?")}
                </Text>
                <Text style={styles.sheetSub}>
                  {tr("Your caption will be lost.", "आपका कैप्शन खो जाएगा।")}
                </Text>
                <Pressable
                  onPress={() => {
                    setDiscardSheetOpen(false);
                    onCancel();
                  }}
                  style={[styles.sheetBtn, styles.sheetBtnDestructive]}
                >
                  <Text style={styles.sheetBtnDestructiveText}>
                    {tr("Discard", "हटाएं")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setDiscardSheetOpen(false)}
                  style={[styles.sheetBtn, styles.sheetBtnCancel]}
                >
                  <Text style={styles.sheetBtnCancelText}>
                    {tr("Keep editing", "एडिट जारी रखें")}
                  </Text>
                </Pressable>
              </Pressable>
            </Pressable>
          ) : null}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

interface FullscreenMediaViewerProps {
  visible: boolean;
  url: string | null;
  type: "image" | "video" | "file";
  caption?: string;
  senderName?: string;
  onClose: () => void;
}

export function FullscreenMediaViewer({
  visible,
  url,
  type,
  caption,
  senderName,
  onClose,
}: FullscreenMediaViewerProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const insets = useSafeAreaInsets();
  const safeTop = Math.max(
    insets.top,
    Platform.OS === "android" ? StatusBar.currentHeight || 0 : 0,
    24
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Reset state when reopened
  useEffect(() => {
    if (visible && url) {
      setLoading(true);
      setError(false);
    }
  }, [visible, url]);

  const canOpenExternally = Boolean(url);

  const handleOpenExternal = () => {
    if (url) {
      void Linking.openURL(url).catch(() => {});
    }
  };

  return (
    <Modal
      visible={visible && Boolean(url)}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.darkScreen}>
        <SafeAreaView style={{ flex: 1 }} edges={["bottom"]}>
          {/* Top bar */}
          <View style={[styles.topBar, { paddingTop: safeTop + 10 }]}>
            <Pressable onPress={onClose} style={styles.iconCircle} hitSlop={10}>
              <X size={22} color="#FFFFFF" />
            </Pressable>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.previewTitle} numberOfLines={1}>
                {senderName || tr("Shared Media", "शेयर की गई फ़ाइल")}
              </Text>
              <Text style={styles.previewSub} numberOfLines={1}>
                {type === "image"
                  ? tr("Photo", "फ़ोटो")
                  : type === "video"
                  ? tr("Video", "वीडियो")
                  : tr("File", "फ़ाइल")}
              </Text>
            </View>
            {canOpenExternally ? (
              <Pressable
                onPress={handleOpenExternal}
                style={styles.iconCircle}
                hitSlop={10}
              >
                <ExternalLink size={19} color="#FFFFFF" />
              </Pressable>
            ) : null}
          </View>

          {/* Stage — tap backdrop to close */}
          <Pressable style={styles.stage} onPress={onClose}>
            {error ? (
              <View style={styles.fileFallback}>
                <Text style={styles.fileTitle}>
                  {tr("Could not load media", "मीडिया लोड नहीं हो सका")}
                </Text>
                <Text style={styles.errorSub}>
                  {tr(
                    "The file may have moved or is unavailable.",
                    "फ़ाइल हट गई हो सकती है या उपलब्ध नहीं है।",
                  )}
                </Text>
                {canOpenExternally ? (
                  <Pressable
                    onPress={handleOpenExternal}
                    style={[
                      styles.openFileBtn,
                      { backgroundColor: colors.brand },
                    ]}
                  >
                    <ExternalLink size={16} color="#FFFFFF" />
                    <Text style={styles.openFileText}>
                      {tr("Open Full File", "पूरी फ़ाइल खोलें")}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : url && type === "image" ? (
              <Image
                source={{ uri: url }}
                style={styles.fullMedia}
                resizeMode="contain"
                onLoadStart={() => setLoading(true)}
                onLoadEnd={() => setLoading(false)}
                onError={() => {
                  setLoading(false);
                  setError(true);
                }}
              />
            ) : url && type === "video" ? (
              <Video
                source={{ uri: url }}
                style={styles.fullMedia}
                resizeMode={ResizeMode.CONTAIN}
                useNativeControls
                shouldPlay
                onLoad={() => setLoading(false)}
                onReadyForDisplay={() => setLoading(false)}
                onPlaybackStatusUpdate={(st) => {
                  if (st.isLoaded) {
                    setLoading(Boolean(st.isBuffering && !st.isPlaying));
                  }
                }}
                onError={() => {
                  setLoading(false);
                  setError(true);
                }}
              />
            ) : (
              <View style={styles.fileFallback}>
                <Text style={styles.fileTitle}>
                  {tr("Shared Document / Link", "शेयर की गई फ़ाइल / लिंक")}
                </Text>
                {canOpenExternally ? (
                  <Pressable
                    onPress={handleOpenExternal}
                    style={[
                      styles.openFileBtn,
                      { backgroundColor: colors.brand },
                    ]}
                  >
                    <ExternalLink size={16} color="#FFFFFF" />
                    <Text style={styles.openFileText}>
                      {tr("Open Full File", "पूरी फ़ाइल खोलें")}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            )}

            {loading && !error && (type === "image" || type === "video") ? (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#FFFFFF" />
              </View>
            ) : null}
          </Pressable>

          {/* Caption footer */}
          {caption ? (
            <View style={styles.captionFooter}>
              <ScrollView
                style={{ maxHeight: 120 }}
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.captionFooterText}>{caption}</Text>
              </ScrollView>
            </View>
          ) : null}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  darkScreen: {
    flex: 1,
    backgroundColor: "#000000",
  },

  /* Top bar */
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "rgba(0,0,0,0.78)",
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  previewTitle: {
    color: "#FFFFFF",
    fontSize: 15.5,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  previewSub: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 12,
    marginTop: 2,
  },
  durationPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.14)",
    flexShrink: 0,
  },
  durationText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },

  /* Stage */
  stage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  fullMedia: {
    width: "100%",
    height: "100%",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.35)",
  },

  /* Caption bar (composer) */
  captionBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "rgba(15,23,42,0.92)",
  },
  captionInputWrap: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1.5,
    borderColor: "transparent",
    paddingHorizontal: 16,
    paddingVertical: 4,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  captionInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 14.5,
    paddingVertical: 10,
    minHeight: 40,
    textAlignVertical: "top",
  },
  charCount: {
    fontSize: 10.5,
    fontWeight: "700",
    paddingBottom: 12,
    flexShrink: 0,
  },
  sendFab: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  /* File fallback */
  fileFallback: {
    alignItems: "center",
    gap: 14,
    padding: 24,
  },
  fileTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },
  errorSub: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: 20,
  },
  openFileBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  openFileText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },

  /* Caption footer (viewer) */
  captionFooter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "rgba(0,0,0,0.82)",
  },
  captionFooterText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    textAlign: "center",
    lineHeight: 19,
  },
  sheetOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2,6,23,0.68)",
    justifyContent: "flex-end",
  },
  confirmSheet: {
    backgroundColor: "#0F172A",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.14)",
    paddingHorizontal: 18,
    paddingBottom: 24,
    paddingTop: 10,
    gap: 10,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 99,
    backgroundColor: "rgba(255,255,255,0.3)",
    alignSelf: "center",
    marginBottom: 6,
  },
  sheetTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    textAlign: "center",
  },
  sheetSub: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 13,
    textAlign: "center",
    marginBottom: 4,
  },
  sheetBtn: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetBtnDestructive: {
    backgroundColor: "#DC2626",
  },
  sheetBtnDestructiveText: {
    color: "#FFFFFF",
    fontSize: 14.5,
    fontWeight: "800",
  },
  sheetBtnCancel: {
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  sheetBtnCancelText: {
    color: "#FFFFFF",
    fontSize: 14.5,
    fontWeight: "700",
  },
});

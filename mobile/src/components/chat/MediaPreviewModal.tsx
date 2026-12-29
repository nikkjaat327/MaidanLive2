import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExternalLink, Send, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export interface StagedChatMedia {
  uri: string;
  name: string;
  mimeType: string;
  type: 'image' | 'video';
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

  return (
    <Modal
      visible={Boolean(media)}
      animationType="fade"
      onRequestClose={onCancel}
    >
      <SafeAreaView style={styles.darkScreen} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* WhatsApp-style top header */}
          <View style={styles.topBar}>
            <Pressable onPress={onCancel} style={styles.iconCircle} hitSlop={8}>
              <X size={22} color="#FFFFFF" />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={styles.previewTitle} numberOfLines={1}>
                {media?.type === 'video'
                  ? tr('Preview Video', 'वीडियो प्रीव्यू')
                  : tr('Preview Photo', 'फ़ोटो प्रीव्यू')}
              </Text>
              <Text style={styles.previewSub} numberOfLines={1}>
                {recipientName}
              </Text>
            </View>
          </View>

          {/* Centered full preview */}
          <View style={styles.stage}>
            {media ? (
              <Image
                source={{ uri: media.uri }}
                style={styles.fullImg}
                resizeMode="contain"
              />
            ) : null}
          </View>

          {/* WhatsApp-style bottom caption bar + floating send */}
          <View style={styles.captionBar}>
            <TextInput
              value={caption}
              onChangeText={onChangeCaption}
              placeholder={tr('Add a caption...', 'कैप्शन लिखें...')}
              placeholderTextColor="rgba(255,255,255,0.6)"
              style={styles.captionInput}
              multiline
              maxLength={800}
            />
            <Pressable
              disabled={sending}
              onPress={onSend}
              style={[
                styles.sendFab,
                { backgroundColor: colors.brand },
                sending && { opacity: 0.65 },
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
      </SafeAreaView>
    </Modal>
  );
}

interface FullscreenMediaViewerProps {
  visible: boolean;
  url: string | null;
  type: 'image' | 'video' | 'file';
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
  const { tr } = useLanguage();

  return (
    <Modal
      visible={visible && Boolean(url)}
      transparent={false}
      animationType="fade"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.darkScreen} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <Pressable onPress={onClose} style={styles.iconCircle} hitSlop={8}>
            <X size={22} color="#FFFFFF" />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.previewTitle} numberOfLines={1}>
              {senderName || tr('Shared Media', 'शेयर की गई फ़ाइल')}
            </Text>
          </View>
          {url ? (
            <Pressable
              onPress={() => void Linking.openURL(url).catch(() => {})}
              style={styles.iconCircle}
              hitSlop={8}
            >
              <ExternalLink size={19} color="#FFFFFF" />
            </Pressable>
          ) : null}
        </View>

        <Pressable style={styles.stage} onPress={onClose}>
          {url && type === 'image' ? (
            <Image
              source={{ uri: url }}
              style={styles.fullImg}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.fileFallback}>
              <Text style={styles.fileTitle}>
                {type === 'video'
                  ? tr('Video File', 'वीडियो फ़ाइल')
                  : tr('Shared Document / Link', 'शेयर की गई फ़ाइल / लिंक')}
              </Text>
              {url ? (
                <Pressable
                  onPress={() => void Linking.openURL(url).catch(() => {})}
                  style={styles.openFileBtn}
                >
                  <ExternalLink size={16} color="#FFFFFF" />
                  <Text style={styles.openFileText}>
                    {tr('Open Full File', 'पूरी फ़ाइल खोलें')}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )}
        </Pressable>

        {caption ? (
          <View style={styles.captionFooter}>
            <Text style={styles.captionFooterText}>{caption}</Text>
          </View>
        ) : null}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  darkScreen: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewTitle: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '800',
  },
  previewSub: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullImg: {
    width: '100%',
    height: '100%',
  },
  captionBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: 'rgba(15,23,42,0.85)',
  },
  captionInput: {
    flex: 1,
    minHeight: 46,
    maxHeight: 110,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 16,
    paddingVertical: 11,
    color: '#FFFFFF',
    fontSize: 14.5,
  },
  sendFab: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileFallback: {
    alignItems: 'center',
    gap: 14,
    padding: 24,
  },
  fileTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  openFileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EA580C',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  openFileText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  captionFooter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(0,0,0,0.75)',
  },
  captionFooterText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 19,
  },
});

import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Camera, ImagePlus } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import {
  captureMediaWithCamera,
  pickMediaFromLibrary,
  uploadPublicImageAsset,
} from '../../utils/mediaPicker';
import { communityApi } from '../../services/communityApi';

export interface UploadedImageResult {
  url: string;
  id?: string;
  fileId?: string;
}

export function ImageCropUploadButtons({
  label,
  aspect = [1, 1],
  target = 'community_avatar',
  disabled = false,
  compact = false,
  onUploaded,
}: {
  label?: string;
  aspect?: [number, number];
  target?: 'community_avatar' | 'community_post' | 'PLAYER_AVATAR' | 'ACADEMY_IMAGE' | 'TOURNAMENT_IMAGE';
  disabled?: boolean;
  compact?: boolean;
  onUploaded: (result: UploadedImageResult) => void | Promise<void>;
}) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const [uploading, setUploading] = useState(false);

  const runUpload = async (source: 'library' | 'camera') => {
    if (disabled || uploading) return;
    const picked =
      source === 'camera'
        ? await captureMediaWithCamera({
            allowVideos: false,
            allowsEditing: true,
            aspect,
          }).then((r) => ({
            assets: r.asset ? [r.asset] : [],
            error: r.error,
            cancelled: r.cancelled,
          }))
        : await pickMediaFromLibrary({
            allowVideos: false,
            allowsMultiple: false,
            allowsEditing: true,
            aspect,
          });

    if (picked.error) {
      showToast(picked.error, 'err', 3500);
      return;
    }
    const asset = picked.assets[0];
    if (picked.cancelled || !asset) return;

    setUploading(true);
    try {
      let uploaded: UploadedImageResult;
      if (
        target === 'PLAYER_AVATAR' ||
        target === 'ACADEMY_IMAGE' ||
        target === 'TOURNAMENT_IMAGE'
      ) {
        const res = await uploadPublicImageAsset({
          uri: asset.uri,
          name: asset.name,
          mimeType: asset.mimeType,
          purpose: target,
        });
        uploaded = { url: res.url, id: res.id, fileId: res.fileId };
      } else {
        const res = await communityApi.uploadMedia({
          uri: asset.uri,
          name: asset.name,
          mimeType: asset.mimeType,
          context: target === 'community_post' ? 'post' : 'avatar',
        });
        uploaded = { url: res.url, id: res.publicId };
      }
      await onUploaded(uploaded);
      showToast('Photo uploaded!', 'ok', 2400);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to upload photo.';
      showToast(msg, 'err', 3600);
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.wrap}>
      {label ? (
        <Text style={[styles.label, { color: colors.textBody }]}>{label}</Text>
      ) : null}
      <View style={styles.row}>
        <Pressable
          disabled={disabled || uploading}
          onPress={() => void runUpload('library')}
          style={[
            styles.btn,
            compact && styles.btnCompact,
            {
              backgroundColor: colors.brandSoft,
              borderColor: colors.brandBorder,
              opacity: disabled || uploading ? 0.6 : 1,
            },
          ]}
        >
          {uploading ? (
            <ActivityIndicator size="small" color={colors.brand} />
          ) : (
            <ImagePlus size={compact ? 14 : 15} color={colors.brand} />
          )}
          <Text
            style={[
              styles.btnText,
              compact && styles.btnTextCompact,
              { color: colors.brand },
            ]}
          >
            {uploading ? 'Uploading...' : 'Gallery'}
          </Text>
        </Pressable>

        <Pressable
          disabled={disabled || uploading}
          onPress={() => void runUpload('camera')}
          style={[
            styles.btn,
            compact && styles.btnCompact,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
              opacity: disabled || uploading ? 0.6 : 1,
            },
          ]}
        >
          <Camera size={compact ? 14 : 15} color={colors.textBody} />
          <Text
            style={[
              styles.btnText,
              compact && styles.btnTextCompact,
              { color: colors.textBody },
            ]}
          >
            Camera
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  btn: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnCompact: {
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  btnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  btnTextCompact: {
    fontSize: 11.5,
  },
});

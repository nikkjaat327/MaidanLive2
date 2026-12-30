import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Camera, ImagePlus } from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
import {
  captureMediaWithCamera,
  pickMediaFromLibrary,
  uploadPublicImageAsset,
} from "../../utils/mediaPicker";
import { communityApi } from "../../services/communityApi";

export interface UploadedImageResult {
  url: string;
  id?: string;
  fileId?: string;
}

export function ImageCropUploadButtons({
  label,
  aspect = [1, 1],
  target = "community_avatar",
  disabled = false,
  compact = false,
  onUploaded,
}: {
  label?: string;
  aspect?: [number, number];
  target?:
    | "community_avatar"
    | "community_post"
    | "PLAYER_AVATAR"
    | "ACADEMY_IMAGE"
    | "TOURNAMENT_IMAGE";
  disabled?: boolean;
  compact?: boolean;
  onUploaded: (result: UploadedImageResult) => void | Promise<void>;
}) {
  const { colors, isDark } = useTheme();
  const { showToast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [lastUploadedUrl, setLastUploadedUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Semantic fallbacks
  const danger = (colors as any).danger || (isDark ? "#FCA5A5" : "#DC2626");

  const runUpload = async (source: "library" | "camera") => {
    if (disabled || uploading) return;
    setErrorMsg(null);

    const picked =
      source === "camera"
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
      setErrorMsg(picked.error);
      showToast(picked.error, "err", 3500);
      return;
    }
    const asset = picked.assets[0];
    if (picked.cancelled || !asset) return;

    setUploading(true);
    try {
      let uploaded: UploadedImageResult;
      if (
        target === "PLAYER_AVATAR" ||
        target === "ACADEMY_IMAGE" ||
        target === "TOURNAMENT_IMAGE"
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
          context: target === "community_post" ? "post" : "avatar",
        });
        uploaded = { url: res.url, id: res.publicId };
      }
      setLastUploadedUrl(uploaded.url);
      await onUploaded(uploaded);
      showToast("Photo uploaded!", "ok", 2400);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to upload photo.";
      setErrorMsg(msg);
      showToast(msg, "err", 3600);
    } finally {
      setUploading(false);
    }
  };

  const btnHeight = compact ? 34 : 40;
  const iconSize = compact ? 14 : 16;
  const textSize = compact ? 12 : 13;

  const isDisabled = disabled || uploading;

  return (
    <View style={styles.wrap}>
      {/* Label row with preview thumbnail */}
      {label || lastUploadedUrl ? (
        <View style={styles.labelRow}>
          {lastUploadedUrl ? (
            <Image
              source={{ uri: lastUploadedUrl }}
              style={[
                styles.preview,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceMuted,
                },
              ]}
            />
          ) : null}
          {label ? (
            <Text
              style={[styles.label, { color: colors.textBody || colors.text }]}
            >
              {label}
            </Text>
          ) : null}
        </View>
      ) : null}

      {/* Button row */}
      <View style={styles.row}>
        {/* Gallery button */}
        <Pressable
          disabled={isDisabled}
          onPress={() => void runUpload("library")}
          style={({ pressed }) => [
            styles.btn,
            {
              height: btnHeight,
              backgroundColor: colors.brandSoft || `${colors.brand}18`,
              borderColor: colors.brandBorder || colors.brand,
              opacity: disabled ? 0.5 : uploading ? 0.85 : pressed ? 0.75 : 1,
            },
          ]}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel="Pick image from gallery"
          accessibilityState={{ disabled: isDisabled, busy: uploading }}
        >
          {uploading ? (
            <ActivityIndicator size="small" color={colors.brand} />
          ) : (
            <ImagePlus size={iconSize} color={colors.brand} />
          )}
          <Text
            style={[
              styles.btnText,
              { fontSize: textSize, color: colors.brand },
            ]}
            numberOfLines={1}
          >
            {uploading ? "Uploading…" : "Gallery"}
          </Text>
        </Pressable>

        {/* Camera button */}
        <Pressable
          disabled={isDisabled}
          onPress={() => void runUpload("camera")}
          style={({ pressed }) => [
            styles.btn,
            {
              height: btnHeight,
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
              opacity: disabled ? 0.5 : uploading ? 0.85 : pressed ? 0.75 : 1,
            },
          ]}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel="Capture image with camera"
          accessibilityState={{ disabled: isDisabled, busy: uploading }}
        >
          <Camera size={iconSize} color={colors.textBody || colors.text} />
          <Text
            style={[
              styles.btnText,
              { fontSize: textSize, color: colors.textBody || colors.text },
            ]}
            numberOfLines={1}
          >
            Camera
          </Text>
        </Pressable>
      </View>

      {/* Inline error */}
      {errorMsg ? (
        <Text style={[styles.errorText, { color: danger }]} numberOfLines={2}>
          {errorMsg}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  preview: {
    width: 34,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
  },
  label: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  btn: {
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  btnText: {
    fontWeight: "700",
    letterSpacing: 0.1,
  },
  errorText: {
    fontSize: 11.5,
    fontWeight: "600",
    lineHeight: 15,
  },
});

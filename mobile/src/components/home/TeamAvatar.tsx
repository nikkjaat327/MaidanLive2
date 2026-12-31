import { useEffect, useMemo, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { resolveApiMediaUrl } from "../../api/client";
import {
  useThemedColors,
  type LegacyThemedColors,
} from "../../theme/themedPalette";
import { getTeamInitials } from "../../utils/formatters";
import { triggerLightHaptic } from "../../utils/haptics";

interface TeamAvatarProps {
  name: string;
  logoUrl?: string | null;
  size?: number;
  /** Optional — renders a pressable wrapper with haptic feedback. */
  onPress?: () => void;
  /** Optional — shows a small verified checkmark badge. */
  verified?: boolean;
}

/**
 * Deterministic palette so the same name always gets the same color
 * across the app — matching how real chat/product avatars work.
 */
const AVATAR_PALETTE: Array<{ bg: string; fg: string }> = [
  { bg: "#EA580C", fg: "#FFFFFF" }, // ember
  { bg: "#0EA5E9", fg: "#FFFFFF" }, // sky
  { bg: "#059669", fg: "#FFFFFF" }, // emerald
  { bg: "#8B5CF6", fg: "#FFFFFF" }, // violet
  { bg: "#DC2626", fg: "#FFFFFF" }, // red
  { bg: "#D97706", fg: "#FFFFFF" }, // amber
  { bg: "#0891B2", fg: "#FFFFFF" }, // cyan
  { bg: "#DB2777", fg: "#FFFFFF" }, // pink
  { bg: "#4F46E5", fg: "#FFFFFF" }, // indigo
  { bg: "#65A30D", fg: "#FFFFFF" }, // lime
];

function pickColorForName(name: string) {
  if (!name) return AVATAR_PALETTE[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash << 5) - hash + name.charCodeAt(i);
    hash |= 0;
  }
  const idx = Math.abs(hash) % AVATAR_PALETTE.length;
  return AVATAR_PALETTE[idx];
}

export function TeamAvatar({
  name,
  logoUrl,
  size = 36,
  onPress,
  verified = false,
}: TeamAvatarProps) {
  const { COLORS } = useThemedColors();
  const styles = useMemo(() => createStyles(COLORS), [COLORS]);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const uri = resolveApiMediaUrl(logoUrl);
  const radius = size / 2;

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [uri]);

  const initials = useMemo(() => getTeamInitials(name), [name]);
  const palette = useMemo(() => pickColorForName(name), [name]);
  const fontSize = Math.max(10, Math.round(size * 0.36));

  const accessibilityLabel = verified ? `${name}, verified` : name;

  const inner = (
    <View
      style={[
        styles.wrapper,
        { width: size, height: size, borderRadius: radius },
      ]}
    >
      {/* Initials fallback — always rendered underneath while loading */}
      <View
        style={[
          styles.fallback,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: palette.bg,
          },
        ]}
      >
        <Text
          style={[
            styles.initials,
            {
              fontSize,
              color: palette.fg,
            },
          ]}
          numberOfLines={1}
          allowFontScaling={false}
        >
          {initials}
        </Text>
      </View>

      {/* Image on top — fades in once loaded */}
      {uri && !failed ? (
        <Image
          source={{ uri }}
          style={[
            styles.image,
            {
              width: size,
              height: size,
              borderRadius: radius,
              opacity: loaded ? 1 : 0,
            },
          ]}
          onLoadEnd={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      ) : null}

      {/* Verified checkmark badge */}
      {verified && size >= 28 ? (
        <View
          style={[
            styles.verifiedBadge,
            {
              width: Math.max(14, size * 0.38),
              height: Math.max(14, size * 0.38),
              borderRadius: Math.max(7, size * 0.19),
              borderWidth: Math.max(1.5, size * 0.05),
            },
          ]}
        >
          <Text
            style={[
              styles.verifiedTick,
              { fontSize: Math.max(8, size * 0.22) },
            ]}
            allowFontScaling={false}
          >
            ✓
          </Text>
        </View>
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={() => {
          triggerLightHaptic();
          onPress();
        }}
        style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        hitSlop={6}
      >
        {inner}
      </Pressable>
    );
  }

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      {inner}
    </View>
  );
}

const createStyles = (COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    wrapper: {
      position: "relative",
    },
    image: {
      position: "absolute",
      top: 0,
      left: 0,
      backgroundColor: COLORS.surfaceMuted,
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
    },
    fallback: {
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
    },
    initials: {
      fontWeight: "800",
      letterSpacing: 0.3,
    },
    verifiedBadge: {
      position: "absolute",
      bottom: -2,
      right: -2,
      backgroundColor: "#0EA5E9",
      alignItems: "center",
      justifyContent: "center",
      borderColor: COLORS.surface,
    },
    verifiedTick: {
      color: "#FFFFFF",
      fontWeight: "900",
    },
  });

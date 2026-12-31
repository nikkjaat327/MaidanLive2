import { useEffect, useMemo, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { Layers } from "lucide-react-native";
import {
  useThemedColors,
  type LegacyThemedColors,
} from "../theme/themedPalette";

interface ComingNextScreenProps {
  title: string;
  pageNumber: number;
  description: string;
}

export function ComingNextScreen({
  title,
  pageNumber,
  description,
}: ComingNextScreenProps) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();

  // Subtle entrance animation
  const fadeIn = useRef(new Animated.Value(0)).current;
  const scaleIn = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn, {
        toValue: 1,
        duration: 320,
        useNativeDriver: true,
      }),
      Animated.spring(scaleIn, {
        toValue: 1,
        friction: 7,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeIn, scaleIn]);

  // Show up to 5 progress dots
  const totalPages = 32;
  const visibleDots = 5;
  const dotStart = Math.max(
    0,
    Math.min(pageNumber - 3, totalPages - visibleDots),
  );
  const dots = useMemo(
    () =>
      Array.from({ length: visibleDots }, (_, i) => {
        const page = dotStart + i + 1;
        return {
          page,
          active: page === pageNumber,
          past: page < pageNumber,
        };
      }),
    [dotStart, pageNumber],
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Background radial glow */}
      <Svg
        style={StyleSheet.absoluteFill}
        viewBox="0 0 400 400"
        preserveAspectRatio="xMidYMid slice"
      >
        <Defs>
          <RadialGradient id="bgGlow" cx="50%" cy="45%" rx="60%" ry="60%">
            <Stop offset="0%" stopColor={COLORS.brand} stopOpacity="0.14" />
            <Stop offset="55%" stopColor={COLORS.brand} stopOpacity="0.04" />
            <Stop offset="100%" stopColor={COLORS.brand} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="400" height="400" fill="url(#bgGlow)" />
      </Svg>

      <Animated.View
        style={[
          styles.card,
          {
            opacity: fadeIn,
            transform: [{ scale: scaleIn }],
          },
        ]}
      >
        {/* Icon */}
        <View style={styles.iconWrap}>
          <Layers size={30} color={COLORS.brand} strokeWidth={2.2} />
        </View>

        {/* Eyebrow label */}
        <Text style={styles.label} numberOfLines={1}>
          PAGE {pageNumber} OF {totalPages}
        </Text>

        {/* Title */}
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>

        {/* Description */}
        <Text style={styles.description} numberOfLines={4}>
          {description}
        </Text>

        {/* Bottom accent divider */}
        <View style={styles.divider} />

        {/* Progress dots */}
        <View style={styles.dotsRow}>
          {dots.map((dot) => (
            <View
              key={dot.page}
              style={[
                styles.dot,
                dot.active && styles.dotActive,
                dot.past && styles.dotPast,
              ]}
            />
          ))}
        </View>

        {/* Queued chip */}
        <View style={styles.queuedPill}>
          <View style={styles.queuedDot} />
          <Text style={styles.queuedText} numberOfLines={1}>
            Coming next in the build
          </Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: COLORS.bg,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
      position: "relative",
    },

    card: {
      width: "100%",
      maxWidth: 380,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 24,
      padding: 28,
      alignItems: "center",
      gap: 12,
      shadowColor: "#000",
      shadowOpacity: 0.16,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
      elevation: 12,
    },

    iconWrap: {
      width: 72,
      height: 72,
      borderRadius: 22,
      backgroundColor: COLORS.brandSoft,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 6,
      borderWidth: 1.5,
      borderColor: COLORS.brandOrangeBorder,
      shadowColor: COLORS.brand,
      shadowOpacity: 0.28,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 4,
    },

    label: {
      color: COLORS.brand,
      fontSize: 11.5,
      fontWeight: "800",
      letterSpacing: 1,
    },

    title: {
      color: COLORS.textPrimary,
      fontSize: 22,
      fontWeight: "800",
      textAlign: "center",
      letterSpacing: -0.3,
      lineHeight: 28,
    },

    description: {
      color: COLORS.textSecondary,
      fontSize: 14,
      lineHeight: 20,
      textAlign: "center",
      paddingHorizontal: 4,
    },

    divider: {
      width: 48,
      height: 3,
      borderRadius: 2,
      backgroundColor: COLORS.brand,
      opacity: 0.5,
      marginTop: 4,
      marginBottom: 2,
    },

    dotsRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginBottom: 4,
    },

    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: COLORS.border,
    },

    dotActive: {
      width: 18,
      backgroundColor: COLORS.brand,
    },

    dotPast: {
      backgroundColor: COLORS.brand,
      opacity: 0.35,
    },

    queuedPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: COLORS.surfaceMuted,
      borderWidth: 1,
      borderColor: COLORS.border,
    },

    queuedDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: COLORS.brand,
    },

    queuedText: {
      color: COLORS.textSecondary,
      fontSize: 11.5,
      fontWeight: "700",
      letterSpacing: 0.1,
    },
  });

import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { Wifi, WifiOff, X } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLanguage } from "../../context/LanguageContext";
import { usePreferences } from "../../context/PreferencesContext";
import { useTheme } from "../../context/ThemeContext";

type ConnectionState = "online" | "slow" | "offline" | "restored";

export function OfflineBanner() {
  const insets = useSafeAreaInsets();
  const { tr } = useLanguage();
  const { dataSaver, setDataSaver } = usePreferences();
  const { isDark } = useTheme();

  const [state, setState] = useState<ConnectionState>("online");
  const [dismissed, setDismissed] = useState(false);

  // Animated values
  const slideY = useRef(new Animated.Value(-120)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  // Restored-banner auto-hide timer
  const restoredTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevOfflineRef = useRef(false);

  // -------- NetInfo subscription --------
  useEffect(() => {
    const unsub = NetInfo.addEventListener((netState) => {
      const offline =
        netState.isConnected === false ||
        netState.isInternetReachable === false;

      const wasOffline = prevOfflineRef.current;
      prevOfflineRef.current = offline;

      const details = netState.details as { cellularGeneration?: string | null } | null;
      const isSlowCell =
        !offline &&
        netState.type === "cellular" &&
        (details?.cellularGeneration === "2g" ||
          details?.cellularGeneration === "3g");

      if (offline) {
        // Going offline
        if (restoredTimerRef.current) {
          clearTimeout(restoredTimerRef.current);
          restoredTimerRef.current = null;
        }
        setDismissed(false);
        setState("offline");
      } else if (wasOffline) {
        // Just came back online — show "restored" briefly
        setState("restored");
        if (restoredTimerRef.current) {
          clearTimeout(restoredTimerRef.current);
        }
        restoredTimerRef.current = setTimeout(() => {
          setState("online");
          restoredTimerRef.current = null;
        }, 2200);
      } else if (isSlowCell && !dataSaver) {
        setState((prev) => (prev === "restored" ? prev : "slow"));
      } else {
        setState((prev) => (prev === "slow" ? "online" : prev));
      }
    });

    return () => {
      unsub();
      if (restoredTimerRef.current) {
        clearTimeout(restoredTimerRef.current);
      }
    };
  }, [dataSaver]);

  const visible =
    state !== "online" &&
    !(state === "slow" && dataSaver) &&
    !dismissed;

  // -------- Slide in / out when visibility changes --------
  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideY, {
        toValue: visible ? 0 : -120,
        useNativeDriver: true,
        tension: 90,
        friction: 11,
      }),
      Animated.timing(opacity, {
        toValue: visible ? 1 : 0,
        duration: visible ? 180 : 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, slideY, opacity]);

  // -------- Pulse animation on offline icon --------
  useEffect(() => {
    if (state !== "offline" || dismissed) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.18,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [state, dismissed, pulse]);

  // -------- Colors --------
  const isRestored = state === "restored";
  const isSlow = state === "slow";
  const dangerBg = isDark ? "#7F1D1D" : "#B91C1C";
  const slowBg = isDark ? "#1E293B" : "#0F172A";
  const successBg = isDark ? "#065F46" : "#059669";
  const bannerBg = isRestored ? successBg : isSlow ? slowBg : dangerBg;

  const message = isRestored
    ? tr("Back online", "फिर से ऑनलाइन")
    : isSlow
      ? tr(
          "Slow network detected. Switch to Data Saver?",
          "धीमा नेटवर्क। डेटा सेवर चालू करें?",
        )
      : tr(
          "No internet. Saved Player ID & cached data remain available.",
          "इंटरनेट नहीं है। सहेजा गया डेटा उपलब्ध रहेगा।",
        );

  return (
    <Animated.View
      pointerEvents={visible ? "auto" : "none"}
      style={[
        styles.banner,
        {
          backgroundColor: bannerBg,
          paddingTop: Math.max(insets.top, 8),
          opacity,
          transform: [{ translateY: slideY }],
        },
      ]}
    >
      {/* Icon */}
      <Animated.View style={{ transform: [{ scale: pulse }] }}>
        {isRestored || isSlow ? (
          <Wifi
            size={15}
            color={isSlow ? "#FBBF24" : "#FFFFFF"}
            strokeWidth={2.4}
          />
        ) : (
          <WifiOff size={15} color="#FFFFFF" strokeWidth={2.4} />
        )}
      </Animated.View>

      {/* Message */}
      <Text style={styles.text} numberOfLines={2}>
        {message}
      </Text>

      {isSlow ? (
        <Pressable
          onPress={() => {
            void Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Success,
            ).catch(() => {});
            setDataSaver(true);
            setState("online");
          }}
          style={styles.saverBtn}
          accessibilityLabel="Enable Data Saver"
        >
          <Text style={styles.saverBtnText}>{tr("Save data", "डेटा बचाएं")}</Text>
        </Pressable>
      ) : null}

      {/* Dismiss button — only for offline/slow state */}
      {!isRestored ? (
        <Pressable
          onPress={() => setDismissed(true)}
          hitSlop={12}
          style={styles.closeBtn}
          accessibilityLabel="Dismiss network banner"
        >
          <X size={14} color="#FFFFFF" strokeWidth={2.6} />
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingBottom: 10,
    paddingHorizontal: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 10,
  },
  text: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "700",
    lineHeight: 16,
  },
  saverBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#EA580C",
  },
  saverBtnText: {
    color: "#FFFFFF",
    fontSize: 11.5,
    fontWeight: "800",
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
});

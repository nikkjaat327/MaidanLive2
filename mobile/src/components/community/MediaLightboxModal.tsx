import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { resolveApiMediaUrl } from "../../api/client";
import { triggerLightHaptic } from "../../utils/haptics";

/* ─────────────────────────────────────────────────────────────
 * Zoomable Slide — pinch-zoom, double-tap zoom, pan while zoomed
 * ───────────────────────────────────────────────────────────── */
function ZoomableSlide({
  uri,
  width,
  height,
  onZoomChange,
  onSingleTap,
}: {
  uri: string;
  width: number;
  height: number;
  onZoomChange?: (zoomed: boolean) => void;
  onSingleTap?: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const scaleRef = useRef(1);
  const txRef = useRef(0);
  const tyRef = useRef(0);
  const zoomedRef = useRef(false);
  const initDistRef = useRef<number | null>(null);
  const initScaleRef = useRef(1);
  const pinchMidRef = useRef<{ x: number; y: number } | null>(null);
  const panStartRef = useRef({ x: 0, y: 0 });
  const lastTapRef = useRef(0);
  const singleTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
    };
  }, []);

  const setZoomed = (z: boolean) => {
    if (zoomedRef.current !== z) {
      zoomedRef.current = z;
      onZoomChange?.(z);
    }
  };

  const reset = () => {
    initDistRef.current = null;
    pinchMidRef.current = null;
    setZoomed(false);
    scaleRef.current = 1;
    txRef.current = 0;
    tyRef.current = 0;
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        tension: 120,
        friction: 8,
      }),
      Animated.spring(tx, {
        toValue: 0,
        useNativeDriver: true,
        tension: 120,
        friction: 8,
      }),
      Animated.spring(ty, {
        toValue: 0,
        useNativeDriver: true,
        tension: 120,
        friction: 8,
      }),
    ]).start();
  };

  const clampPan = (nextScale: number) => {
    // Allow panning only when zoomed. Clamp so image doesn't fly off.
    const maxPan = Math.max(0, (nextScale - 1) * Math.min(width, height) * 0.5);
    return maxPan;
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (e) =>
        e.nativeEvent.touches.length >= 2 || zoomedRef.current,
      onMoveShouldSetPanResponder: (e, g) => {
        if (e.nativeEvent.touches.length >= 2) return true;
        // Allow panning while zoomed
        if (zoomedRef.current && (Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4)) {
          return true;
        }
        return false;
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const touches = e.nativeEvent.touches;
        if (touches.length >= 2) {
          initDistRef.current = Math.hypot(
            touches[0].pageX - touches[1].pageX,
            touches[0].pageY - touches[1].pageY,
          );
          initScaleRef.current = scaleRef.current;
          pinchMidRef.current = {
            x: (touches[0].pageX + touches[1].pageX) / 2,
            y: (touches[0].pageY + touches[1].pageY) / 2,
          };
        } else {
          initDistRef.current = null;
          pinchMidRef.current = null;
          panStartRef.current = { x: txRef.current, y: tyRef.current };
        }
      },
      onPanResponderMove: (e, g) => {
        const touches = e.nativeEvent.touches;
        if (touches.length >= 2) {
          const dist = Math.hypot(
            touches[0].pageX - touches[1].pageX,
            touches[0].pageY - touches[1].pageY,
          );
          if (initDistRef.current === null) {
            initDistRef.current = dist;
            initScaleRef.current = scaleRef.current;
            return;
          }
          const ratio = dist / Math.max(10, initDistRef.current);
          const nextScale = Math.max(
            1,
            Math.min(4, initScaleRef.current * ratio),
          );
          scaleRef.current = nextScale;
          scale.setValue(nextScale);
          setZoomed(nextScale > 1.05);
        } else if (zoomedRef.current) {
          const maxPan = clampPan(scaleRef.current);
          const nextX = Math.max(
            -maxPan,
            Math.min(maxPan, panStartRef.current.x + g.dx),
          );
          const nextY = Math.max(
            -maxPan,
            Math.min(maxPan, panStartRef.current.y + g.dy),
          );
          txRef.current = nextX;
          tyRef.current = nextY;
          tx.setValue(nextX);
          ty.setValue(nextY);
        }
      },
      onPanResponderRelease: () => {
        initDistRef.current = null;
        pinchMidRef.current = null;
        // If we ended the pinch below zoom threshold, reset
        if (scaleRef.current <= 1.05) {
          reset();
        }
      },
      onPanResponderTerminate: () => {
        initDistRef.current = null;
        pinchMidRef.current = null;
        if (scaleRef.current <= 1.05) {
          reset();
        }
      },
    }),
  ).current;

  const handlePress = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      // Double tap
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      triggerLightHaptic();
      if (zoomedRef.current) {
        reset();
      } else {
        setZoomed(true);
        scaleRef.current = 2.3;
        Animated.spring(scale, {
          toValue: 2.3,
          useNativeDriver: true,
          tension: 120,
          friction: 8,
        }).start();
      }
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
      // Single tap → toggle chrome (only if not zoomed)
      if (!zoomedRef.current && onSingleTap) {
        singleTapTimerRef.current = setTimeout(() => {
          onSingleTap();
          singleTapTimerRef.current = null;
        }, 280);
      }
    }
  };

  return (
    <View
      style={{
        width,
        height,
        alignItems: "center",
        justifyContent: "center",
      }}
      {...panResponder.panHandlers}
    >
      <Pressable
        onPress={handlePress}
        style={{
          width,
          height,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Animated.Image
          source={{ uri }}
          style={{
            width,
            height: height * 0.86,
            transform: [{ translateX: tx }, { translateY: ty }, { scale }],
          }}
          resizeMode="contain"
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
        />
        {loading ? (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <View
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ActivityIndicator size="large" color="#FFFFFF" />
            </View>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

/* ─────────────────────────────────────────────────────────────
 * Media Lightbox Modal
 * ───────────────────────────────────────────────────────────── */
export function MediaLightboxModal({
  visible,
  images,
  initialIndex = 0,
  caption,
  onClose,
}: {
  visible: boolean;
  images: string[];
  initialIndex?: number;
  caption?: string;
  onClose: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const safeTop = Math.max(
    insets.top,
    Platform.OS === "android" ? StatusBar.currentHeight || 0 : 0,
    24,
  );
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);
  const [chromeVisible, setChromeVisible] = useState(true);
  const chromeOpacity = useRef(new Animated.Value(1)).current;

  // Reset index on open
  useEffect(() => {
    if (visible) {
      setIndex(initialIndex);
      setZoomed(false);
      setChromeVisible(true);
      chromeOpacity.setValue(1);
    }
  }, [visible, initialIndex, chromeOpacity]);

  // Fade chrome when toggled
  useEffect(() => {
    Animated.timing(chromeOpacity, {
      toValue: chromeVisible ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [chromeVisible, chromeOpacity]);

  if (!visible || images.length === 0) return null;

  const handleClose = () => {
    triggerLightHaptic();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom"]}>
          {/* Scrollable image carousel */}
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEnabled={!zoomed}
            contentOffset={{ x: Math.max(0, initialIndex) * width, y: 0 }}
            onMomentumScrollEnd={(e) => {
              const next = Math.round(
                e.nativeEvent.contentOffset.x / Math.max(1, width),
              );
              setIndex(Math.max(0, Math.min(images.length - 1, next)));
            }}
            style={{ flex: 1 }}
          >
            {images.map((raw, idx) => {
              const uri = resolveApiMediaUrl(raw) || raw;
              return (
                <ZoomableSlide
                  key={`${raw}-${idx}`}
                  uri={uri}
                  width={width}
                  height={height - 140}
                  onZoomChange={setZoomed}
                  onSingleTap={() => setChromeVisible((v) => !v)}
                />
              );
            })}
          </ScrollView>

          {/* Top chrome — counter + close (positioned safely below status bar) */}
          <Animated.View
            pointerEvents={chromeVisible ? "auto" : "none"}
            style={[
              styles.topBar,
              { paddingTop: safeTop + 14, opacity: chromeOpacity },
            ]}
          >
            <View style={styles.counterPill}>
              <Text style={styles.counter}>
                {images.length > 1
                  ? `${Math.min(index + 1, images.length)} / ${images.length}`
                  : "1 / 1"}
              </Text>
            </View>

            <Pressable
              onPress={handleClose}
              style={({ pressed }) => [
                styles.closeBtn,
                pressed && { opacity: 0.75, transform: [{ scale: 0.94 }] },
              ]}
              hitSlop={10}
              accessibilityLabel="Close image viewer"
            >
              <X size={22} color="#FFFFFF" strokeWidth={2.4} />
            </Pressable>
          </Animated.View>

          {/* Progress dots */}
          {images.length > 1 ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.dotsWrap, { opacity: chromeOpacity }]}
            >
              {images.map((_, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.dot,
                    {
                      width: idx === index ? 16 : 6,
                      backgroundColor:
                        idx === index ? "#FFFFFF" : "rgba(255,255,255,0.45)",
                    },
                  ]}
                />
              ))}
            </Animated.View>
          ) : null}

          {/* Caption */}
          {caption ? (
            <Animated.View
              pointerEvents={chromeVisible ? "auto" : "none"}
              style={[styles.captionBar, { opacity: chromeOpacity }]}
            >
              <ScrollView
                style={{ maxHeight: 100 }}
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.captionText} numberOfLines={5}>
                  {caption}
                </Text>
              </ScrollView>
            </Animated.View>
          ) : null}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#020617",
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    zIndex: 20,
  },
  counterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: "rgba(2,6,23,0.68)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  counter: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
    letterSpacing: 0.2,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(2,6,23,0.68)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  dotsWrap: {
    position: "absolute",
    bottom: 110,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    zIndex: 15,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  captionBar: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "rgba(2,6,23,0.86)",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.08)",
  },
  captionText: {
    color: "#E2E8F0",
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: "center",
  },
});

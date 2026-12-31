import { useEffect, useMemo, useRef, type ReactNode } from "react";
import {
  Animated,
  PanResponder,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { router } from "expo-router";
import {
  PRIMARY_TAB_ROUTES,
  PRIMARY_TABS,
  useIsInsidePagerSlot,
  usePrimaryPager,
  type PrimaryTabKey,
} from "../../context/PrimaryPagerContext";

export type { PrimaryTabKey };

interface SwipeTabWrapperProps {
  currentTab: PrimaryTabKey;
  enabled?: boolean;
  children: ReactNode;
}

/**
 * When rendered inside PrimaryTabPager (the default for all 4 primary bottom tabs),
 * this wrapper acts as a zero-overhead passthrough so the real side-by-side
 * Animated.ScrollView drives smooth 60fps transitions between tabs.
 * When disabled (e.g. during pinch-zoom on a photo or inside an active DM thread),
 * it temporarily locks pager horizontal scrolling so inner gestures never conflict.
 */
export function SwipeTabWrapper({
  currentTab,
  enabled = true,
  children,
}: SwipeTabWrapperProps) {
  const isInPager = useIsInsidePagerSlot();
  const pager = usePrimaryPager();
  const { width } = useWindowDimensions();
  const translateX = useRef(new Animated.Value(0)).current;
  const navigatingRef = useRef(false);

  useEffect(() => {
    if (!isInPager || !pager) return;
    const lockId = `tab:${currentTab}`;
    if (!enabled) {
      pager.setSwipeLock(lockId, true);
    } else {
      pager.setSwipeLock(lockId, false);
    }
    return () => {
      pager.setSwipeLock(lockId, false);
    };
  }, [isInPager, pager, currentTab, enabled]);

  const currentIdx = PRIMARY_TABS.indexOf(currentTab);
  const canGoLeft = currentIdx < PRIMARY_TABS.length - 1;
  const canGoRight = currentIdx > 0;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_evt, gesture) => {
          if (isInPager || !enabled || navigatingRef.current) return false;
          if (gesture.numberActiveTouches !== 1) return false;
          const absDx = Math.abs(gesture.dx);
          const absDy = Math.abs(gesture.dy);
          return absDx > 26 && absDx > absDy * 1.9;
        },
        onPanResponderMove: (_evt, gesture) => {
          let dx = gesture.dx;
          if ((dx < 0 && !canGoLeft) || (dx > 0 && !canGoRight)) {
            dx *= 0.22;
          } else {
            dx *= 0.65;
          }
          translateX.setValue(
            Math.max(-width * 0.45, Math.min(width * 0.45, dx)),
          );
        },
        onPanResponderRelease: (_evt, gesture) => {
          const threshold = Math.min(110, width * 0.24);
          const velocityTrigger =
            Math.abs(gesture.vx) > 0.55 && Math.abs(gesture.dx) > 40;
          const goNext =
            canGoLeft &&
            (gesture.dx < -threshold ||
              (gesture.vx < -0.55 && velocityTrigger));
          const goPrev =
            canGoRight &&
            (gesture.dx > threshold || (gesture.vx > 0.55 && velocityTrigger));

          if (goNext || goPrev) {
            const targetIdx = goNext ? currentIdx + 1 : currentIdx - 1;
            const targetTab = PRIMARY_TABS[targetIdx];
            navigatingRef.current = true;
            Animated.timing(translateX, {
              toValue: goNext ? -width * 0.28 : width * 0.28,
              duration: 140,
              useNativeDriver: true,
            }).start(() => {
              translateX.setValue(0);
              navigatingRef.current = false;
              router.replace(PRIMARY_TAB_ROUTES[targetTab] as never);
            });
          } else {
            Animated.spring(translateX, {
              toValue: 0,
              bounciness: 6,
              speed: 18,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateX, {
            toValue: 0,
            bounciness: 4,
            speed: 18,
            useNativeDriver: true,
          }).start();
        },
      }),
    [canGoLeft, canGoRight, currentIdx, enabled, isInPager, translateX, width],
  );

  if (isInPager) {
    return <>{children}</>;
  }

  return (
    <Animated.View
      style={[styles.container, { transform: [{ translateX }] }]}
      {...panResponder.panHandlers}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

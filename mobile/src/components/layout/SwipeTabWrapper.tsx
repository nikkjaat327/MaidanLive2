import { useMemo, useRef, type ReactNode } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';

export type PrimaryTabKey = 'home' | 'explore' | 'chat' | 'skills';

const TAB_ORDER: PrimaryTabKey[] = ['home', 'explore', 'chat', 'skills'];

const TAB_ROUTES: Record<PrimaryTabKey, string> = {
  home: '/(tabs)',
  explore: '/updates',
  chat: '/messages',
  skills: '/(tabs)/reels',
};

interface SwipeTabWrapperProps {
  currentTab: PrimaryTabKey;
  enabled?: boolean;
  children: ReactNode;
}

/**
 * Instagram-style smooth horizontal slide gesture between the 4 primary bottom
 * navbar tabs (Home <-> Explore <-> Chat <-> Skills).
 * Only captures clear horizontal single-finger drags so vertical feeds,
 * horizontal carousels, and pinch-to-zoom gestures remain conflict-free.
 */
export function SwipeTabWrapper({
  currentTab,
  enabled = true,
  children,
}: SwipeTabWrapperProps) {
  const { width } = useWindowDimensions();
  const translateX = useRef(new Animated.Value(0)).current;
  const navigatingRef = useRef(false);

  const currentIdx = TAB_ORDER.indexOf(currentTab);
  const canGoLeft = currentIdx < TAB_ORDER.length - 1;
  const canGoRight = currentIdx > 0;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_evt, gesture) => {
          if (!enabled || navigatingRef.current) return false;
          if (gesture.numberActiveTouches !== 1) return false;
          const absDx = Math.abs(gesture.dx);
          const absDy = Math.abs(gesture.dy);
          // Require clear horizontal intent from near-edge or strong swipe so inner carousels work normally
          return absDx > 26 && absDx > absDy * 1.9;
        },
        onPanResponderMove: (_evt, gesture) => {
          let dx = gesture.dx;
          // Rubber-band edge resistance if no tab in that direction
          if ((dx < 0 && !canGoLeft) || (dx > 0 && !canGoRight)) {
            dx *= 0.22;
          } else {
            dx *= 0.65;
          }
          translateX.setValue(Math.max(-width * 0.45, Math.min(width * 0.45, dx)));
        },
        onPanResponderRelease: (_evt, gesture) => {
          const threshold = Math.min(110, width * 0.24);
          const velocityTrigger = Math.abs(gesture.vx) > 0.55 && Math.abs(gesture.dx) > 40;
          const goNext = canGoLeft && (gesture.dx < -threshold || (gesture.vx < -0.55 && velocityTrigger));
          const goPrev = canGoRight && (gesture.dx > threshold || (gesture.vx > 0.55 && velocityTrigger));

          if (goNext || goPrev) {
            const targetIdx = goNext ? currentIdx + 1 : currentIdx - 1;
            const targetTab = TAB_ORDER[targetIdx];
            navigatingRef.current = true;
            Animated.timing(translateX, {
              toValue: goNext ? -width * 0.28 : width * 0.28,
              duration: 140,
              useNativeDriver: true,
            }).start(() => {
              translateX.setValue(0);
              navigatingRef.current = false;
              router.replace(TAB_ROUTES[targetTab]);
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
    [canGoLeft, canGoRight, currentIdx, enabled, translateX, width]
  );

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

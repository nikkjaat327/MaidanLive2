import { useRef, type ReactNode } from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';
import { CornerUpLeft } from 'lucide-react-native';
import { triggerLightHaptic } from '../../utils/haptics';

// How far (in px, after damping) the user must drag to trigger reply.
const TRIGGER_DX = 60;
// Max visual travel of the bubble (damped). Beyond this, rubber-band.
const MAX_TRAVEL = 88;
// Damping factor applied to raw finger movement.
const DAMP = 0.78;

export function SwipeToReplyBubble({
  onReply,
  iconColor,
  children,
}: {
  onReply: () => void;
  iconColor: string;
  children: ReactNode;
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const triggeredRef = useRef(false);
  const onReplyRef = useRef(onReply);
  onReplyRef.current = onReply;

  // Track whether we've already fired the haptic at this threshold crossing.
  const hapticFiredRef = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onStartShouldSetPanResponderCapture: () => false,

      // Capture dominant horizontal drags anywhere across the full row width.
      // Require a clear horizontal intent so vertical scroll still works.
      onMoveShouldSetPanResponderCapture: (_, gs) =>
        gs.dx > 5 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.3,
      onMoveShouldSetPanResponder: (_, gs) =>
        gs.dx > 5 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.3,

      // Don't let parent ScrollView steal once we've started.
      onPanResponderTerminationRequest: () => false,

      onPanResponderGrant: () => {
        triggeredRef.current = false;
        hapticFiredRef.current = false;
        translateX.stopAnimation();
      },

      onPanResponderMove: (_, gs) => {
        if (gs.dx <= 0) return;

        // Apply damping, then rubber-band past MAX_TRAVEL.
        let damped = gs.dx * DAMP;
        if (damped > MAX_TRAVEL) {
          // Rubber-band: extra finger distance has diminishing return.
          const overflow = damped - MAX_TRAVEL;
          damped = MAX_TRAVEL + overflow * 0.25;
        }
        translateX.setValue(damped);

        // Fire haptic exactly once when we cross the trigger.
        if (damped >= TRIGGER_DX && !hapticFiredRef.current) {
          hapticFiredRef.current = true;
          triggerLightHaptic();
          triggeredRef.current = true;
        } else if (damped < TRIGGER_DX && hapticFiredRef.current) {
          // User pulled back below trigger — reset so re-crossing fires again.
          hapticFiredRef.current = false;
          triggeredRef.current = false;
        }
      },

      onPanResponderRelease: () => {
        const shouldReply = triggeredRef.current;
        triggeredRef.current = false;
        hapticFiredRef.current = false;

        // Snap back with a slightly bouncy spring.
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          tension: 180,
          friction: 16,
          overshootClamping: false,
        }).start();

        if (shouldReply) {
          // Slight delay so the user sees the snap-back before the reply UI appears.
          setTimeout(() => onReplyRef.current(), 30);
        }
      },

      onPanResponderTerminate: () => {
        triggeredRef.current = false;
        hapticFiredRef.current = false;
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          tension: 180,
          friction: 16,
        }).start();
      },
    })
  ).current;

  // Icon fades in as you drag.
  const iconOpacity = translateX.interpolate({
    inputRange: [0, 12, TRIGGER_DX * 0.6],
    outputRange: [0, 0, 1],
    extrapolate: 'clamp',
  });

  // Icon scales up as you approach the trigger.
  const iconScale = translateX.interpolate({
    inputRange: [0, TRIGGER_DX * 0.5, TRIGGER_DX, MAX_TRAVEL],
    outputRange: [0.5, 0.85, 1.15, 1.25],
    extrapolate: 'clamp',
  });

  // Icon travels with the bubble — WhatsApp-style.
  // Starts off-screen left, moves right in lockstep with the bubble.
  const iconTranslateX = translateX.interpolate({
    inputRange: [0, MAX_TRAVEL],
    outputRange: [-34, MAX_TRAVEL - 34],
    extrapolate: 'clamp',
  });

  // Circle fill (background) intensifies at the trigger point.
  const circleBg = translateX.interpolate({
    inputRange: [0, TRIGGER_DX * 0.7, TRIGGER_DX],
    outputRange: [
      'rgba(148,163,184,0.18)',
      'rgba(148,163,184,0.32)',
      'rgba(148,163,184,0.55)',
    ],
    extrapolate: 'clamp',
  });

  // Slight opacity bump on the bubble to signal "you're pulling".
  const bubbleOpacity = translateX.interpolate({
    inputRange: [0, TRIGGER_DX],
    outputRange: [1, 0.92],
    extrapolate: 'clamp',
  });

  return (
    <View
      {...panResponder.panHandlers}
      collapsable={false}
      style={styles.container}
    >
      {/* Reply icon — travels with the bubble */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.iconWrap,
          {
            opacity: iconOpacity,
            transform: [
              { translateX: iconTranslateX },
              { scale: iconScale },
            ],
            backgroundColor: circleBg,
          },
        ]}
      >
        <CornerUpLeft size={15} color={iconColor} strokeWidth={2.6} />
      </Animated.View>

      {/* Bubble content */}
      <Animated.View
        collapsable={false}
        style={{
          transform: [{ translateX }],
          width: '100%',
          opacity: bubbleOpacity,
          // Tiny opaque surface ensures Android hit-testing catches swipes
          // on empty space beside short bubbles.
          backgroundColor: 'rgba(0,0,0,0.002)',
        }}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.002)',
  },
  iconWrap: {
    position: 'absolute',
    left: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    // Subtle shadow for depth
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
});
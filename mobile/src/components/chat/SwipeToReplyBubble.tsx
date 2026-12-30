import { useRef, type ReactNode } from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';
import { CornerUpLeft } from 'lucide-react-native';
import { triggerLightHaptic } from '../../utils/haptics';

const TRIGGER_DX = 48;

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

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onStartShouldSetPanResponderCapture: () => false,
      // Capture dominant rightward drags anywhere across the FULL row width (like WhatsApp),
      // so neither the inner Pressable bubble nor the parent ScrollView steals the swipe.
      onMoveShouldSetPanResponderCapture: (_, gs) =>
        gs.dx > 6 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.2,
      onMoveShouldSetPanResponder: (_, gs) =>
        gs.dx > 6 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        triggeredRef.current = false;
      },
      onPanResponderMove: (_, gs) => {
        if (gs.dx > 0) {
          const clamped = Math.min(76, gs.dx * 0.85);
          translateX.setValue(clamped);
          if (clamped >= TRIGGER_DX && !triggeredRef.current) {
            triggeredRef.current = true;
            triggerLightHaptic();
          }
        }
      },
      onPanResponderRelease: (_, gs) => {
        const shouldReply = gs.dx * 0.85 >= TRIGGER_DX || triggeredRef.current;
        triggeredRef.current = false;
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          tension: 165,
          friction: 17,
        }).start();
        if (shouldReply) {
          onReplyRef.current();
        }
      },
      onPanResponderTerminate: () => {
        triggeredRef.current = false;
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  const iconOpacity = translateX.interpolate({
    inputRange: [0, 16, TRIGGER_DX],
    outputRange: [0, 0.5, 1],
    extrapolate: 'clamp',
  });

  const iconScale = translateX.interpolate({
    inputRange: [0, TRIGGER_DX],
    outputRange: [0.68, 1.12],
    extrapolate: 'clamp',
  });

  return (
    <View
      {...panResponder.panHandlers}
      collapsable={false}
      style={styles.container}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.iconWrap,
          { opacity: iconOpacity, transform: [{ scale: iconScale }] },
        ]}
      >
        <CornerUpLeft size={16} color={iconColor} />
      </Animated.View>
      <Animated.View
        collapsable={false}
        style={{
          transform: [{ translateX }],
          width: '100%',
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
    // Nearly-invisible surface guarantees Android hit-testing catches swipes on empty space beside short bubbles
    backgroundColor: 'rgba(0,0,0,0.002)',
  },
  iconWrap: {
    position: 'absolute',
    left: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(148,163,184,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

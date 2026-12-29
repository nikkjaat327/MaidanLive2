import { useRef, type ReactNode } from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';
import { CornerUpLeft } from 'lucide-react-native';
import { triggerLightHaptic } from '../../utils/haptics';

const TRIGGER_DX = 54;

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

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) =>
        gs.dx > 12 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.8,
      onPanResponderMove: (_, gs) => {
        if (gs.dx > 0) {
          const clamped = Math.min(72, gs.dx);
          translateX.setValue(clamped);
          if (clamped >= TRIGGER_DX && !triggeredRef.current) {
            triggeredRef.current = true;
            triggerLightHaptic();
          }
        }
      },
      onPanResponderRelease: (_, gs) => {
        const shouldReply = gs.dx >= TRIGGER_DX || triggeredRef.current;
        triggeredRef.current = false;
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          tension: 150,
          friction: 16,
        }).start();
        if (shouldReply) {
          onReply();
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
    inputRange: [0, 20, TRIGGER_DX],
    outputRange: [0, 0.45, 1],
    extrapolate: 'clamp',
  });

  const iconScale = translateX.interpolate({
    inputRange: [0, TRIGGER_DX],
    outputRange: [0.7, 1.1],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.container}>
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
        {...panResponder.panHandlers}
        style={{ transform: [{ translateX }], width: '100%' }}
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
  },
  iconWrap: {
    position: 'absolute',
    left: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(148,163,184,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

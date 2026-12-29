import { useRef, useState } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { resolveApiMediaUrl } from '../../api/client';

function ZoomableSlide({ uri, width, height }: { uri: string; width: number; height: number }) {
  const scale = useRef(new Animated.Value(1)).current;
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const zoomedRef = useRef(false);
  const initDistRef = useRef<number | null>(null);
  const lastTapRef = useRef(0);

  const reset = () => {
    zoomedRef.current = false;
    initDistRef.current = null;
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
      Animated.spring(tx, { toValue: 0, useNativeDriver: true }),
      Animated.spring(ty, { toValue: 0, useNativeDriver: true }),
    ]).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (e) => e.nativeEvent.touches.length >= 2,
      onMoveShouldSetPanResponder: (e) => e.nativeEvent.touches.length >= 2,
      onPanResponderGrant: (e) => {
        const t = e.nativeEvent.touches;
        if (t.length >= 2) {
          initDistRef.current = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
        }
      },
      onPanResponderMove: (e) => {
        const t = e.nativeEvent.touches;
        if (t.length >= 2) {
          const dist = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
          if (!initDistRef.current) initDistRef.current = dist;
          const next = Math.max(1, Math.min(4, dist / Math.max(10, initDistRef.current)));
          scale.setValue(next);
          zoomedRef.current = next > 1.05;
        }
      },
      onPanResponderRelease: () => reset(),
      onPanResponderTerminate: () => reset(),
    })
  ).current;

  const handlePress = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      if (zoomedRef.current) {
        reset();
      } else {
        zoomedRef.current = true;
        Animated.spring(scale, { toValue: 2.3, useNativeDriver: true }).start();
      }
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }} {...panResponder.panHandlers}>
      <Pressable onPress={handlePress} style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.Image
          source={{ uri }}
          style={{
            width,
            height: height * 0.86,
            transform: [{ translateX: tx }, { translateY: ty }, { scale }],
          }}
          resizeMode="contain"
        />
      </Pressable>
    </View>
  );
}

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
  const [index, setIndex] = useState(initialIndex);

  if (!visible || images.length === 0) return null;

  return (
    <Modal visible={visible} transparent={false} animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <Text style={styles.counter}>
            {images.length > 1 ? `${Math.min(index + 1, images.length)} / ${images.length}` : ''}
          </Text>
          <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={10}>
            <X size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: Math.max(0, initialIndex) * width, y: 0 }}
          onMomentumScrollEnd={(e) => {
            const next = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
            setIndex(Math.max(0, Math.min(images.length - 1, next)));
          }}
        >
          {images.map((raw, idx) => {
            const uri = resolveApiMediaUrl(raw) || raw;
            return <ZoomableSlide key={`${raw}-${idx}`} uri={uri} width={width} height={height - 140} />;
          })}
        </ScrollView>

        {caption ? (
          <View style={styles.captionBar}>
            <Text style={styles.captionText} numberOfLines={3}>
              {caption}
            </Text>
          </View>
        ) : null}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#020617',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  counter: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captionBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(2,6,23,0.82)',
  },
  captionText: {
    color: '#E2E8F0',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});

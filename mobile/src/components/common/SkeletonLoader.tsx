import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';

function useSkeletonPulse() {
  const opacity = useRef(new Animated.Value(0.45)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(0.65);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.92,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.42,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reduceMotion]);

  return opacity;
}

interface SkeletonBlockProps {
  width?: DimensionValue;
  height: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonBlock({
  width = '100%',
  height,
  radius = 8,
  style,
}: SkeletonBlockProps) {
  const { colors } = useTheme();
  const opacity = useSkeletonPulse();

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: colors.surfaceMuted,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function HeroMatchSkeleton({ width }: { width: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.heroCard,
        {
          width,
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.rowBetween}>
        <SkeletonBlock width={72} height={20} radius={10} />
        <SkeletonBlock width={90} height={14} radius={6} />
      </View>
      <View style={styles.heroCenter}>
        <SkeletonBlock width={46} height={46} radius={23} />
        <View style={styles.heroScores}>
          <SkeletonBlock width={86} height={24} radius={8} />
          <SkeletonBlock width={54} height={12} radius={6} />
        </View>
        <SkeletonBlock width={46} height={46} radius={23} />
      </View>
      <SkeletonBlock width="58%" height={12} radius={6} />
    </View>
  );
}

export function MatchCardSkeleton() {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.matchCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.rowBetween}>
        <SkeletonBlock width="45%" height={12} radius={6} />
        <SkeletonBlock width={54} height={16} radius={8} />
      </View>
      <View style={styles.teamRow}>
        <SkeletonBlock width={28} height={28} radius={14} />
        <SkeletonBlock width="52%" height={14} radius={6} />
        <SkeletonBlock width={44} height={16} radius={6} />
      </View>
      <View style={styles.teamRow}>
        <SkeletonBlock width={28} height={28} radius={14} />
        <SkeletonBlock width="48%" height={14} radius={6} />
        <SkeletonBlock width={44} height={16} radius={6} />
      </View>
      <View style={[styles.divider, { backgroundColor: colors.borderSoft }]} />
      <SkeletonBlock width="64%" height={11} radius={6} />
    </View>
  );
}

export function MatchListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View style={styles.listGap}>
      {Array.from({ length: count }).map((_, idx) => (
        <MatchCardSkeleton key={idx} />
      ))}
    </View>
  );
}

export function FeedPostSkeleton() {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.postCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.postHeader}>
        <SkeletonBlock width={40} height={40} radius={20} />
        <View style={styles.postMeta}>
          <SkeletonBlock width="46%" height={13} radius={6} />
          <SkeletonBlock width="30%" height={10} radius={5} />
        </View>
      </View>
      <SkeletonBlock width="92%" height={13} radius={6} />
      <SkeletonBlock width="68%" height={13} radius={6} />
      <SkeletonBlock width="100%" height={200} radius={12} />
      <View style={styles.postActions}>
        <SkeletonBlock width={58} height={18} radius={6} />
        <SkeletonBlock width={58} height={18} radius={6} />
        <SkeletonBlock width={58} height={18} radius={6} />
      </View>
    </View>
  );
}

export function FeedSkeletonList({ count = 3 }: { count?: number }) {
  return (
    <View style={styles.feedGap}>
      {Array.from({ length: count }).map((_, idx) => (
        <FeedPostSkeleton key={idx} />
      ))}
    </View>
  );
}

export function StoryStripSkeleton({ count = 5 }: { count?: number }) {
  return (
    <View style={styles.storyRow}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.storyItem}>
          <SkeletonBlock width={62} height={62} radius={31} />
          <SkeletonBlock width={46} height={10} radius={5} />
        </View>
      ))}
    </View>
  );
}

export function ChatMessageSkeleton({ count = 5 }: { count?: number }) {
  return (
    <View style={styles.chatGap}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.chatRow}>
          <SkeletonBlock width={32} height={32} radius={16} />
          <View style={styles.chatBubbleWrap}>
            <SkeletonBlock width={idx % 2 === 0 ? '36%' : '28%'} height={10} radius={5} />
            <SkeletonBlock width={idx % 2 === 0 ? '78%' : '62%'} height={14} radius={6} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    height: 174,
    justifyContent: 'space-between',
    marginHorizontal: 14,
  },
  heroCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 10,
  },
  heroScores: {
    alignItems: 'center',
    gap: 8,
  },
  matchCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 2,
  },
  listGap: {
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  postCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    marginHorizontal: 14,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  postMeta: {
    flex: 1,
    gap: 6,
  },
  postActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingTop: 4,
  },
  feedGap: {
    gap: 12,
    paddingVertical: 10,
  },
  storyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  storyItem: {
    alignItems: 'center',
    gap: 6,
  },
  chatGap: {
    gap: 14,
    padding: 14,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  chatBubbleWrap: {
    flex: 1,
    gap: 6,
  },
});

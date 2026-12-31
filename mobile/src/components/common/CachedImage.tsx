import { useState, useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { Image as ExpoImage, type ImageContentFit } from 'expo-image';
import { useTheme } from '../../context/ThemeContext';

export interface CachedImageProps {
  uri?: string | null;
  style?: StyleProp<ImageStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  contentFit?: ImageContentFit;
  transitionMs?: number;
  priority?: 'low' | 'normal' | 'high';
  accessibilityLabel?: string;
  fallback?: ReactNode;
  recyclingKey?: string;
  onLoadEnd?: () => void;
  onError?: () => void;
}

/**
 * Memory + disk cached image built on expo-image with theme-matched surface
 * background, smooth crossfade transitions, and graceful fallback rendering.
 */
export function CachedImage({
  uri,
  style,
  containerStyle,
  contentFit = 'cover',
  transitionMs = 180,
  priority = 'normal',
  accessibilityLabel,
  fallback,
  recyclingKey,
  onLoadEnd,
  onError,
}: CachedImageProps) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  const cleanUri = typeof uri === 'string' ? uri.trim() : '';

  useEffect(() => {
    setFailed(false);
  }, [cleanUri]);

  if (!cleanUri || failed) {
    if (fallback) {
      return <View style={[styles.fallbackWrap, containerStyle]}>{fallback}</View>;
    }
    return (
      <View
        style={[
          styles.emptyBox,
          { backgroundColor: colors.surfaceMuted },
          containerStyle,
          style as StyleProp<ViewStyle>,
        ]}
        accessibilityLabel={accessibilityLabel}
      />
    );
  }

  return (
    <ExpoImage
      source={{ uri: cleanUri }}
      style={[
        { backgroundColor: colors.surfaceMuted },
        style,
      ]}
      contentFit={contentFit}
      cachePolicy="memory-disk"
      transition={transitionMs}
      priority={priority}
      recyclingKey={recyclingKey || cleanUri}
      accessibilityLabel={accessibilityLabel}
      onLoadEnd={onLoadEnd}
      onError={() => {
        setFailed(true);
        onError?.();
      }}
    />
  );
}

const styles = StyleSheet.create({
  fallbackWrap: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    overflow: 'hidden',
  },
});

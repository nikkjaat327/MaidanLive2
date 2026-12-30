import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  Linking,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SponsorData } from '../../types/models';
import { resolveApiMediaUrl } from '../../api/client';
import { homeApi } from '../../services/homeApi';
import { triggerLightHaptic } from '../../utils/haptics';
import { useTheme, type ThemePalette } from '../../context/ThemeContext';

const AUTO_SCROLL_MS = 4500;
const CARD_HORIZONTAL_MARGIN = 14;
const BANNER_HEIGHT = 104;

function normalizeExternalUrl(raw?: string): string {
  const clean = (raw || '').trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  if (/^www\./i.test(clean) || /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(clean)) {
    return `https://${clean}`;
  }
  return '';
}

export interface MatchSponsorCarouselProps {
  sponsors: SponsorData[];
  onImpression?: (sponsorId: string) => void;
}

/**
 * Renders ONLY real admin-published sponsors/ads (never mock banners).
 * - Multiple ads auto-scroll smoothly and support manual horizontal swipe.
 * - Clicking any ad tracks the click and redirects silently to the admin's link (URL is never displayed).
 */
export function MatchSponsorCarousel({
  sponsors,
  onImpression,
}: MatchSponsorCarouselProps) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { width: screenW } = useWindowDimensions();
  const cardWidth = Math.max(260, screenW - CARD_HORIZONTAL_MARGIN * 2);

  const validSponsors = useMemo(
    () =>
      (sponsors || []).filter((s) => {
        if (!s || (!s.id && !s._id)) return false;
        const img = s.bannerUrl || s.imageUrl || s.logoUrl;
        return Boolean(img?.trim() || s.name?.trim());
      }),
    [sponsors]
  );

  const listRef = useRef<FlatList<SponsorData> | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const userDraggingRef = useRef(false);
  const impressedRef = useRef<Set<string>>(new Set());

  const trackImpression = useCallback(
    (s: SponsorData | undefined) => {
      const id = s?.id || s?._id || '';
      if (!id || impressedRef.current.has(id)) return;
      impressedRef.current.add(id);
      if (onImpression) onImpression(id);
      else void homeApi.trackSponsorImpression(id);
    },
    [onImpression]
  );

  useEffect(() => {
    if (validSponsors.length === 0) return;
    trackImpression(validSponsors[activeIndex] || validSponsors[0]);
  }, [activeIndex, validSponsors, trackImpression]);

  useEffect(() => {
    if (validSponsors.length <= 1) return;
    const timer = setInterval(() => {
      if (userDraggingRef.current) return;
      setActiveIndex((prev) => {
        const next = (prev + 1) % validSponsors.length;
        try {
          listRef.current?.scrollToIndex({ index: next, animated: true });
        } catch {
          // Ignore layout timing edge case
        }
        return next;
      });
    }, AUTO_SCROLL_MS);
    return () => clearInterval(timer);
  }, [validSponsors.length]);

  const handleOpenAd = useCallback((sponsor: SponsorData) => {
    const id = sponsor.id || sponsor._id || '';
    const targetUrl = normalizeExternalUrl(sponsor.websiteUrl);
    triggerLightHaptic();
    if (id) void homeApi.trackSponsorClick(id);
    if (targetUrl) {
      void Linking.openURL(targetUrl).catch(() => {});
    }
  }, []);

  const handleMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      userDraggingRef.current = false;
      const offsetX = e.nativeEvent.contentOffset.x;
      const nextIdx = Math.round(offsetX / Math.max(1, cardWidth));
      const clamped = Math.max(0, Math.min(validSponsors.length - 1, nextIdx));
      setActiveIndex(clamped);
    },
    [cardWidth, validSponsors.length]
  );

  if (validSponsors.length === 0) {
    return null;
  }

  const renderSlide = ({ item }: { item: SponsorData }) => {
    const rawImg = item.bannerUrl || item.imageUrl || item.logoUrl || '';
    const imgUrl = resolveApiMediaUrl(rawImg);
    const hasLink = Boolean(normalizeExternalUrl(item.websiteUrl));
    const hasCopy = Boolean(item.name?.trim() || item.tagline?.trim());
    const cta = (item.ctaText || '').trim();

    return (
      <Pressable
        onPress={() => (hasLink ? handleOpenAd(item) : undefined)}
        disabled={!hasLink}
        style={[styles.card, { width: cardWidth }]}
        accessibilityRole={hasLink ? 'link' : 'image'}
        accessibilityLabel={item.name || 'Sponsored Advertisement'}
      >
        {/* Theme-aware gradient backdrop with subtle brand glow */}
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 360 104" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={`adBg-${item.id || 'x'}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={colors.surfaceElevated} stopOpacity="1" />
              <Stop offset="55%" stopColor={colors.surface} stopOpacity="1" />
              <Stop offset="100%" stopColor={colors.surfaceMuted} stopOpacity="1" />
            </LinearGradient>
            <LinearGradient id={`adGlow-${item.id || 'x'}`} x1="0" y1="1" x2="0.5" y2="0">
              <Stop offset="0%" stopColor={colors.brand} stopOpacity={isDark ? '0.28' : '0.16'} />
              <Stop offset="100%" stopColor={colors.brand} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="360" height="104" fill={`url(#adBg-${item.id || 'x'})`} />
          <Rect x="0" y="0" width="170" height="104" fill={`url(#adGlow-${item.id || 'x'})`} />
        </Svg>

        {/* Full-bleed banner if admin uploaded pure image with no copy */}
        {imgUrl && !hasCopy ? (
          <Image
            source={{ uri: imgUrl }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.splitRow}>
            {imgUrl ? (
              <View style={styles.artWrap}>
                <Image
                  source={{ uri: imgUrl }}
                  style={styles.artImage}
                  resizeMode="contain"
                />
              </View>
            ) : null}

            <View style={[styles.copyBlock, !imgUrl && { alignItems: 'center' }]}>
              {item.name ? (
                <Text style={styles.headline} numberOfLines={1}>
                  {item.name.toUpperCase()}
                </Text>
              ) : null}
              {item.tagline ? (
                <Text style={styles.tagline} numberOfLines={1}>
                  {item.tagline.toUpperCase()}
                </Text>
              ) : null}
              {hasLink && cta ? (
                <View style={styles.ctaPill}>
                  <Text style={styles.ctaText} numberOfLines={1}>
                    {cta}
                  </Text>
                  <ChevronRight size={11} color={colors.white} strokeWidth={3} />
                </View>
              ) : null}
            </View>
          </View>
        )}

        {/* Discreet Ad Badge */}
        <View style={styles.adBadge} pointerEvents="none">
          <Text style={styles.adBadgeText}>Ad</Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={validSponsors}
        keyExtractor={(item, idx) => String(item.id || item._id || idx)}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardWidth}
        decelerationRate="fast"
        getItemLayout={(_, index) => ({
          length: cardWidth,
          offset: cardWidth * index,
          index,
        })}
        onScrollBeginDrag={() => {
          userDraggingRef.current = true;
        }}
        onMomentumScrollEnd={handleMomentumEnd}
        onScrollToIndexFailed={() => {
          // Non-fatal during initial mount
        }}
        renderItem={renderSlide}
        contentContainerStyle={styles.listContent}
      />

      {validSponsors.length > 1 ? (
        <View style={styles.dotsRow}>
          {validSponsors.map((s, idx) => {
            const active = idx === activeIndex;
            return (
              <View
                key={String(s.id || s._id || idx)}
                style={[styles.dot, active && styles.dotActive]}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    container: {
      width: '100%',
      gap: 8,
    },
    listContent: {
      paddingHorizontal: CARD_HORIZONTAL_MARGIN,
    },
    card: {
      height: BANNER_HEIGHT,
      borderRadius: 14,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.borderStrong,
      backgroundColor: colors.surface,
      position: 'relative',
    },
    splitRow: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      gap: 12,
    },
    artWrap: {
      width: 112,
      height: 76,
      borderRadius: 10,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    artImage: {
      width: '100%',
      height: '100%',
    },
    copyBlock: {
      flex: 1,
      alignItems: 'flex-start',
      justifyContent: 'center',
      gap: 4,
      paddingRight: 22,
    },
    headline: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '900',
      letterSpacing: 0.3,
    },
    tagline: {
      color: colors.textBody,
      fontSize: 9.5,
      fontWeight: '700',
      letterSpacing: 0.7,
    },
    ctaPill: {
      marginTop: 5,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      backgroundColor: colors.brand,
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 999,
    },
    ctaText: {
      color: colors.white,
      fontSize: 10.5,
      fontWeight: '800',
    },
    adBadge: {
      position: 'absolute',
      top: 7,
      right: 8,
      backgroundColor: colors.glassBg,
      borderWidth: 1,
      borderColor: colors.glassBorder,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 5,
    },
    adBadgeText: {
      color: colors.white,
      fontSize: 9,
      fontWeight: '700',
    },
    dotsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
    },
    dot: {
      width: 5,
      height: 5,
      borderRadius: 3,
      backgroundColor: colors.borderStrong,
    },
    dotActive: {
      width: 14,
      height: 5,
      borderRadius: 3,
      backgroundColor: colors.brand,
    },
  });

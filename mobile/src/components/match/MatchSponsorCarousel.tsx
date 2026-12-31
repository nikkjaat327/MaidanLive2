import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
} from "react-native";
import { ChevronRight } from "lucide-react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { SponsorData } from "../../types/models";
import { resolveApiMediaUrl } from "../../api/client";
import { homeApi } from "../../services/homeApi";
import { triggerLightHaptic } from "../../utils/haptics";
import { useTheme, type ThemePalette } from "../../context/ThemeContext";

const AUTO_SCROLL_MS = 4500;
const CARD_HORIZONTAL_MARGIN = 14;
const BANNER_HEIGHT = 112;

function normalizeExternalUrl(raw?: string): string {
  const clean = (raw || "").trim();
  if (!clean) return "";
  if (/^https?:\/\//i.test(clean)) return clean;
  if (/^www\./i.test(clean) || /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(clean)) {
    return `https://${clean}`;
  }
  return "";
}

export interface MatchSponsorCarouselProps {
  sponsors: SponsorData[];
  onImpression?: (sponsorId: string) => void;
}

/**
 * Renders ONLY real admin-published sponsors/ads.
 * - Multiple ads auto-scroll smoothly and support manual horizontal swipe.
 * - Clicking any ad tracks the click and redirects silently to the admin's link.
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
    [sponsors],
  );

  const listRef = useRef<FlatList<SponsorData> | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const userDraggingRef = useRef(false);
  const impressedRef = useRef<Set<string>>(new Set());

  const trackImpression = useCallback(
    (s: SponsorData | undefined) => {
      const id = s?.id || s?._id || "";
      if (!id || impressedRef.current.has(id)) return;
      impressedRef.current.add(id);
      if (onImpression) onImpression(id);
      else void homeApi.trackSponsorImpression(id);
    },
    [onImpression],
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
    const id = sponsor.id || sponsor._id || "";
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
    [cardWidth, validSponsors.length],
  );

  if (validSponsors.length === 0) {
    return null;
  }

  const renderSlide = ({ item }: { item: SponsorData }) => {
    const rawImg = item.bannerUrl || item.imageUrl || item.logoUrl || "";
    const imgUrl = resolveApiMediaUrl(rawImg);
    const hasLink = Boolean(normalizeExternalUrl(item.websiteUrl));
    const hasCopy = Boolean(item.name?.trim() || item.tagline?.trim());
    const cta = (item.ctaText || "").trim();

    return (
      <Pressable
        onPress={() => (hasLink ? handleOpenAd(item) : undefined)}
        disabled={!hasLink}
        style={({ pressed }) => [
          styles.card,
          { width: cardWidth },
          pressed && hasLink && { opacity: 0.94, transform: [{ scale: 0.99 }] },
        ]}
        accessibilityRole={hasLink ? "link" : "image"}
        accessibilityLabel={
          item.name ? `${item.name} — Sponsored` : "Sponsored Advertisement"
        }
      >
        {/* Gradient backdrop with subtle brand glow */}
        <Svg
          style={StyleSheet.absoluteFill}
          viewBox={`0 0 360 ${BANNER_HEIGHT}`}
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient
              id={`adBg-${item.id || "x"}`}
              x1="0"
              y1="0"
              x2="1"
              y2="1"
            >
              <Stop
                offset="0%"
                stopColor={colors.surfaceElevated}
                stopOpacity="1"
              />
              <Stop offset="55%" stopColor={colors.surface} stopOpacity="1" />
              <Stop
                offset="100%"
                stopColor={colors.surfaceMuted}
                stopOpacity="1"
              />
            </LinearGradient>
            <LinearGradient
              id={`adGlow-${item.id || "x"}`}
              x1="0"
              y1="1"
              x2="0.5"
              y2="0"
            >
              <Stop
                offset="0%"
                stopColor={colors.brand}
                stopOpacity={isDark ? "0.28" : "0.16"}
              />
              <Stop offset="100%" stopColor={colors.brand} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect
            x="0"
            y="0"
            width="360"
            height={BANNER_HEIGHT}
            fill={`url(#adBg-${item.id || "x"})`}
          />
          <Rect
            x="0"
            y="0"
            width="170"
            height={BANNER_HEIGHT}
            fill={`url(#adGlow-${item.id || "x"})`}
          />
        </Svg>

        {/* Full-bleed banner if admin uploaded pure image with no copy */}
        {imgUrl && !hasCopy ? (
          <>
            <Image
              source={{ uri: imgUrl }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
            {/* Subtle scrim for the Ad badge legibility */}
            <View style={styles.imageScrim} pointerEvents="none" />
          </>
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

            <View
              style={[styles.copyBlock, !imgUrl && { alignItems: "center" }]}
            >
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
                  <ChevronRight
                    size={12}
                    color={colors.white}
                    strokeWidth={3.2}
                  />
                </View>
              ) : null}
            </View>
          </View>
        )}

        {/* Discreet Ad Badge */}
        <View style={styles.adBadge} pointerEvents="none">
          <Text style={styles.adBadgeText}>AD</Text>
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
      width: "100%",
      gap: 10,
    },
    listContent: {
      paddingHorizontal: CARD_HORIZONTAL_MARGIN,
    },
    card: {
      height: BANNER_HEIGHT,
      borderRadius: 16,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.borderStrong,
      backgroundColor: colors.surface,
      position: "relative",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.14,
      shadowRadius: 10,
      elevation: 6,
    },
    splitRow: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      gap: 14,
    },
    artWrap: {
      width: 118,
      height: 82,
      borderRadius: 12,
      overflow: "hidden",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surfaceMuted,
    },
    artImage: {
      width: "100%",
      height: "100%",
    },
    copyBlock: {
      flex: 1,
      minWidth: 0,
      alignItems: "flex-start",
      justifyContent: "center",
      gap: 5,
      paddingRight: 28,
    },
    headline: {
      color: colors.text,
      fontSize: 16.5,
      fontWeight: "900",
      letterSpacing: 0.3,
    },
    tagline: {
      color: colors.textBody,
      fontSize: 10,
      fontWeight: "700",
      letterSpacing: 0.8,
    },
    ctaPill: {
      marginTop: 7,
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      backgroundColor: colors.brand,
      paddingHorizontal: 13,
      paddingVertical: 6,
      borderRadius: 999,
      shadowColor: colors.brand,
      shadowOpacity: 0.32,
      shadowRadius: 5,
      shadowOffset: { width: 0, height: 2 },
      elevation: 3,
    },
    ctaText: {
      color: colors.white,
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 0.2,
    },
    imageScrim: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "transparent",
    },
    adBadge: {
      position: "absolute",
      top: 8,
      right: 9,
      backgroundColor: colors.glassBg,
      borderWidth: 1,
      borderColor: colors.glassBorder,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 6,
    },
    adBadgeText: {
      color: colors.white,
      fontSize: 9,
      fontWeight: "800",
      letterSpacing: 0.4,
    },
    dotsRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.borderStrong,
    },
    dotActive: {
      width: 18,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.brand,
    },
  });

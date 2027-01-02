import { Image, ImageSourcePropType, StyleSheet, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";

export const TOP_NAV_HERO_BANNERS = {
  "for-you": require("../../../assets/hero-for-you.jpg") as ImageSourcePropType,
  live: require("../../../assets/hero-live.jpg") as ImageSourcePropType,
  tournaments: require("../../../assets/hero-tournaments.jpg") as ImageSourcePropType,
  teams: require("../../../assets/hero-teams.jpg") as ImageSourcePropType,
  players: require("../../../assets/hero-players.jpg") as ImageSourcePropType,
  academies: require("../../../assets/hero-academies.jpg") as ImageSourcePropType,
  leaderboards: require("../../../assets/hero-leaderboards.jpg") as ImageSourcePropType,
} as const;

export type TopNavBannerKey = keyof typeof TOP_NAV_HERO_BANNERS;

/**
 * Full-width 16:9 top navigation banner matching the exact hero image used on
 * the corresponding Web page without stretching or aspect-ratio distortion.
 */
export function TopNavHeroBanner({
  section,
  accessibilityLabel,
}: {
  section: TopNavBannerKey;
  accessibilityLabel: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: "#0B101B", borderBottomColor: colors.border },
      ]}
    >
      <Image
        source={TOP_NAV_HERO_BANNERS[section]}
        style={styles.image}
        resizeMode="cover"
        accessibilityLabel={accessibilityLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    aspectRatio: 16 / 9,
    overflow: "hidden",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  image: {
    width: "100%",
    height: "100%",
  },
});

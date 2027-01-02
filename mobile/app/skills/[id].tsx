import { useLocalSearchParams } from "expo-router";
import { ReelsScreenContent } from "../(tabs)/reels";

/**
 * Native Expo Skill video viewer route opened from Community Profiles,
 * notifications, or direct internal links — never redirects to an external browser.
 */
export default function SkillDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const reelId = typeof id === "string" ? id.trim() : "";
  return <ReelsScreenContent initialReelId={reelId || undefined} standalone />;
}

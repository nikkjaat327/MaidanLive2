import { useLocalSearchParams } from "expo-router";
import { ReelsScreenContent } from "../(tabs)/reels";

/**
 * Native Expo Skill video viewer route opened from Community Profiles,
 * notifications, or direct internal links — never redirects to an external browser.
 */
function pickParam(value?: string | string[]): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === "string" ? raw.trim() : "";
}

export default function SkillDetailScreen() {
  const { id, authorId } = useLocalSearchParams<{
    id?: string | string[];
    authorId?: string | string[];
  }>();
  const reelId = pickParam(id);
  const creatorAuthorId = pickParam(authorId);
  return (
    <ReelsScreenContent
      initialReelId={reelId || undefined}
      authorId={creatorAuthorId || undefined}
      standalone
    />
  );
}

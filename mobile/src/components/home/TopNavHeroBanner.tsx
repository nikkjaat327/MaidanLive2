import { ReactNode } from "react";
import {
  Image,
  ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  Polygon,
  Rect,
  Stop,
} from "react-native-svg";
import {
  BarChart3,
  BedDouble,
  Building2,
  Calendar,
  GraduationCap,
  History,
  Play,
  PlayCircle,
  Radio,
  ShieldCheck,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react-native";
import { useLanguage } from "../../context/LanguageContext";
import { LiveStreamData } from "../../types/models";
import { formatCompactCount } from "../../utils/formatters";
import { triggerLightHaptic } from "../../utils/haptics";

export const TOP_NAV_HERO_BANNERS = {
  "for-you": require("../../../assets/hero-for-you.jpg") as ImageSourcePropType,
  live: require("../../../assets/hero-live.jpg") as ImageSourcePropType,
  tournaments:
    require("../../../assets/hero-tournaments.jpg") as ImageSourcePropType,
  teams: require("../../../assets/hero-teams.jpg") as ImageSourcePropType,
  players: require("../../../assets/hero-players.jpg") as ImageSourcePropType,
  academies:
    require("../../../assets/hero-academies.jpg") as ImageSourcePropType,
  leaderboards:
    require("../../../assets/hero-leaderboards.jpg") as ImageSourcePropType,
} as const;

export type TopNavBannerKey = keyof typeof TOP_NAV_HERO_BANNERS;

export const HERO_CAROUSEL_HEIGHT = 236;

/** Smooth directional SVG gradient scrim matching web CSS hero overlays. */
function HeroGradientScrim({
  idPrefix,
  stops,
  bottomFade = false,
  diagonalAccent = false,
  baseColor = "#0B1020",
}: {
  idPrefix: string;
  stops: Array<{ offset: string; opacity: number; color?: string }>;
  bottomFade?: boolean;
  diagonalAccent?: boolean;
  baseColor?: string;
}) {
  const horizId = `${idPrefix}_h`;
  const vertId = `${idPrefix}_v`;
  const accentId = `${idPrefix}_a`;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id={horizId} x1="0" y1="0" x2="1" y2="0">
            {stops.map((s, idx) => (
              <Stop
                key={`h-${idx}`}
                offset={s.offset}
                stopColor={s.color || baseColor}
                stopOpacity={s.opacity}
              />
            ))}
          </LinearGradient>
          {bottomFade ? (
            <LinearGradient id={vertId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#080C16" stopOpacity={0.35} />
              <Stop offset="48%" stopColor="#080C16" stopOpacity={0} />
              <Stop offset="100%" stopColor="#080C16" stopOpacity={0.85} />
            </LinearGradient>
          ) : null}
          {diagonalAccent ? (
            <LinearGradient id={accentId} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#FF6B00" stopOpacity={0} />
              <Stop offset="55%" stopColor="#FF6B00" stopOpacity={0.42} />
              <Stop offset="100%" stopColor="#FF7A00" stopOpacity={0.92} />
            </LinearGradient>
          ) : null}
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#${horizId})`} />
        {bottomFade ? (
          <Rect x="0" y="0" width="100" height="100" fill={`url(#${vertId})`} />
        ) : null}
        {diagonalAccent ? (
          <Polygon points="100,45 100,100 68,100" fill={`url(#${accentId})`} />
        ) : null}
      </Svg>
    </View>
  );
}

/** Orange-red gradient button fill matching web primary hero CTAs. */
function GradientButtonFill({ id }: { id: string }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor="#EF4444" stopOpacity={1} />
            <Stop offset="100%" stopColor="#EA580C" stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Small frosted stat tile used on Teams & Players hero banners. */
function HeroStatTile({
  icon,
  value,
  label,
}: {
  icon: ReactNode;
  value: string;
  label: string;
}) {
  return (
    <View style={styles.statTile}>
      {icon}
      <View style={styles.statTileText}>
        <Text style={styles.statTileValue} numberOfLines={1}>
          {value}
        </Text>
        <Text style={styles.statTileLabel} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </View>
  );
}

/** Action pill button used inside Live & Tournaments hero banners. */
function HeroActionPill({
  icon,
  label,
  active = false,
  activeTone = "orange",
  onPress,
}: {
  icon: ReactNode;
  label: string;
  active?: boolean;
  activeTone?: "red" | "orange";
  onPress: () => void;
}) {
  const activeStyle =
    activeTone === "red"
      ? styles.actionPillActiveRed
      : styles.actionPillActiveOrange;
  return (
    <Pressable
      onPress={() => {
        triggerLightHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        styles.actionPill,
        active ? activeStyle : null,
        pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
    >
      {icon}
      <Text style={styles.actionPillText} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Slide 0 inside the unified For You hero carousel — mirrors the Web
 * HomeHeroCarousel welcome slide (image + live badge + headline + subtitle +
 * featured match line + Watch Live / Explore Tournaments buttons).
 */
export function ForYouWelcomeSlide({
  width,
  fullWidth = false,
  liveSlides,
  featuredSlide,
  onWatchLive,
  onExploreTournaments,
}: {
  width: number;
  fullWidth?: boolean;
  liveSlides: LiveStreamData[];
  featuredSlide: LiveStreamData | null;
  onWatchLive: () => void;
  onExploreTournaments: () => void;
}) {
  const { tr } = useLanguage();
  const hasLive = liveSlides.length > 0;
  const totalLiveViewers = liveSlides.reduce(
    (sum, s) =>
      sum +
      (typeof s.activeViewers === "number" &&
      s.viewerCountVisibility === "public"
        ? s.activeViewers
        : 0),
    0,
  );
  const featuredSport =
    featuredSlide?.gameName || featuredSlide?.score?.sportType || "";
  const featuredMeta = [featuredSlide?.roundName, featuredSport]
    .filter(Boolean)
    .join(" · ");

  return (
    <View
      style={[
        styles.welcomeCard,
        { width },
        fullWidth && { borderRadius: 0, borderLeftWidth: 0, borderRightWidth: 0 },
      ]}
    >
      <Image
        source={TOP_NAV_HERO_BANNERS["for-you"]}
        style={styles.welcomeImage}
        resizeMode="cover"
        accessibilityLabel={tr(
          "Community sports ground under evening floodlights",
          "शाम की फ्लडलाइट्स के नीचे खेल मैदान",
        )}
      />
      <HeroGradientScrim
        idPrefix="fy_welcome"
        baseColor="#090E19"
        bottomFade
        stops={[
          { offset: "0%", opacity: 0.96 },
          { offset: "42%", opacity: 0.9 },
          { offset: "72%", opacity: 0.52 },
          { offset: "100%", opacity: 0.16 },
        ]}
      />

      <View style={styles.welcomeContent}>
        <View style={styles.welcomeTopStack}>
          {/* Live / Highlights badge */}
          <View style={styles.badgeRow}>
            {hasLive ? (
              <View style={styles.liveHeroBadge}>
                <View style={styles.liveDotWhite} />
                <Text style={styles.liveHeroBadgeText} numberOfLines={1}>
                  {totalLiveViewers > 0
                    ? `${tr("LIVE", "लाइव")} · ${formatCompactCount(
                        totalLiveViewers,
                      )} ${tr("WATCHING", "देख रहे हैं")}`
                    : `${tr("LIVE", "लाइव")} · ${liveSlides.length} ${
                        liveSlides.length === 1
                          ? tr("MATCH", "मैच")
                          : tr("MATCHES", "मैच")
                      }`}
                </Text>
              </View>
            ) : (
              <View style={styles.highlightsHeroBadge}>
                <Radio size={11} color="#FF9B54" />
                <Text style={styles.highlightsHeroBadgeText} numberOfLines={1}>
                  {tr("LIVE & HIGHLIGHTS", "लाइव और हाइलाइट्स")}
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.welcomeEyebrow} numberOfLines={1}>
            {tr(
              "Grassroots Indian Sports Broadcasts",
              "भारतीय जमीनी खेल प्रसारण",
            )}
          </Text>

          <Text style={styles.welcomeTitle} numberOfLines={2}>
            {tr(
              "Every Village Ground. Live Scores & Broadcasts.",
              "हर मैदान से लाइव स्कोर और सीधा प्रसारण।",
            )}
          </Text>

          <Text style={styles.welcomeSubtitle} numberOfLines={2}>
            {tr(
              "Cricket, Kabaddi, Football, and Volleyball matches streamed live with instant ball-by-ball and raid-by-raid scoreboards.",
              "क्रिकेट, कबड्डी, फुटबॉल और वॉलीबॉल मैचों का रियल-टाइम स्कोरबोर्ड और लाइव स्ट्रीमिंग।",
            )}
          </Text>

          {featuredSlide ? (
            <Text style={styles.featuredMatchLine} numberOfLines={1}>
              <Text style={styles.featuredMatchTeams}>
                {(featuredSlide.teamAName || "Team A").toUpperCase()} vs{" "}
                {(featuredSlide.teamBName || "Team B").toUpperCase()}
              </Text>
              {featuredMeta ? (
                <Text style={styles.featuredMatchMeta}> · {featuredMeta}</Text>
              ) : null}
            </Text>
          ) : null}
        </View>

        <View style={styles.welcomeCtaRow}>
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              onWatchLive();
            }}
            style={({ pressed }) => [
              styles.watchLiveBtn,
              pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
            accessibilityRole="button"
            accessibilityLabel={tr("Watch Live Now", "अभी लाइव देखें")}
          >
            <GradientButtonFill id="fy_cta_grad" />
            <Text style={styles.watchLiveBtnText} numberOfLines={1}>
              {tr("Watch Live Now", "अभी लाइव देखें")}
            </Text>
            <Play size={13} color="#FFFFFF" fill="#FFFFFF" />
          </Pressable>

          <Pressable
            onPress={() => {
              triggerLightHaptic();
              onExploreTournaments();
            }}
            style={({ pressed }) => [
              styles.exploreTourBtn,
              pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
            ]}
            accessibilityRole="button"
            accessibilityLabel={tr("Explore Tournaments", "टूर्नामेंट देखें")}
          >
            <Text style={styles.exploreTourBtnText} numberOfLines={1}>
              {tr("Explore Tournaments", "टूर्नामेंट देखें")}
            </Text>
            <Trophy size={13} color="#FBBF24" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export interface TopNavHeroBannerProps {
  section: Exclude<TopNavBannerKey, "for-you">;
  accessibilityLabel?: string;
  // Live tab
  liveMode?: "ALL" | "LIVE" | "UPCOMING";
  onLiveModeChange?: (mode: "ALL" | "LIVE" | "UPCOMING") => void;
  onOpenReplays?: () => void;
  // Tournaments tab
  tournamentStatus?: "ALL" | "ONGOING" | "UPCOMING" | "COMPLETED";
  onTournamentStatusChange?: (
    status: "ALL" | "ONGOING" | "UPCOMING" | "COMPLETED",
  ) => void;
  // Teams tab real stats
  teamsCount?: number;
  tournamentsCount?: number;
  liveMatchesCount?: number;
  // Players tab real stats & CTA
  playersCount?: number;
  verifiedPlayersCount?: number;
  sportsCount?: number;
  myPlayerUniqueId?: string | null;
  hasPlayerProfile?: boolean;
  onOpenPlayerCta?: () => void;
  // Academies tab
  showMyAcademy?: boolean;
  myAcademyUnread?: number;
  onOpenMyAcademy?: () => void;
}

/**
 * Full-width dark hero banner for each Home top navigation section matching
 * the exact Web page artwork, gradient scrim, typography, badges, stat tiles,
 * and interactive buttons (never a bare image).
 */
export function TopNavHeroBanner({
  section,
  accessibilityLabel,
  liveMode = "ALL",
  onLiveModeChange,
  onOpenReplays,
  tournamentStatus = "ALL",
  onTournamentStatusChange,
  teamsCount = 0,
  tournamentsCount = 0,
  liveMatchesCount = 0,
  playersCount = 0,
  verifiedPlayersCount = 0,
  sportsCount = 4,
  myPlayerUniqueId,
  hasPlayerProfile = false,
  onOpenPlayerCta,
  showMyAcademy = false,
  myAcademyUnread = 0,
  onOpenMyAcademy,
}: TopNavHeroBannerProps) {
  const { tr } = useLanguage();

  const renderContent = () => {
    if (section === "live") {
      return (
        <View style={styles.sectionBody}>
          <View style={styles.copyBlock}>
            <View style={styles.eyebrowRow}>
              <Radio size={13} color="#EF4444" />
              <Text style={[styles.eyebrowText, { color: "#EF4444" }]}>
                {tr("LIVE COVERAGE", "लाइव कवरेज")}
              </Text>
            </View>
            <Text style={styles.heroTitle}>
              {tr("Live & Scheduled", "लाइव और आगामी")}
              {"\n"}
              <Text style={{ color: "#FF6B00" }}>
                {tr("Broadcasts", "प्रसारण")}
              </Text>
            </Text>
            <Text style={styles.heroSubtitle} numberOfLines={2}>
              {tr(
                "Tap any stream to watch the live feed with instant score updates.",
                "लाइव फ़ीड और रियल-टाइम स्कोर देखने के लिए किसी भी स्ट्रीम पर टैप करें।",
              )}
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pillRow}
          >
            <HeroActionPill
              active={liveMode === "LIVE"}
              activeTone="red"
              onPress={() =>
                onLiveModeChange?.(liveMode === "LIVE" ? "ALL" : "LIVE")
              }
              icon={
                <View style={styles.redPlayIcon}>
                  <Play size={8} color="#FFFFFF" fill="#FFFFFF" />
                </View>
              }
              label={tr("Live Matches", "लाइव मैच")}
            />
            <HeroActionPill
              active={liveMode === "UPCOMING"}
              activeTone="orange"
              onPress={() =>
                onLiveModeChange?.(liveMode === "UPCOMING" ? "ALL" : "UPCOMING")
              }
              icon={<Calendar size={13} color="#FBBF24" />}
              label={tr("Scheduled", "शेड्यूल")}
            />
            <HeroActionPill
              onPress={() => onOpenReplays?.()}
              icon={<History size={13} color="#FF6B00" />}
              label={tr("Replays", "रीप्ले")}
            />
          </ScrollView>
        </View>
      );
    }

    if (section === "tournaments") {
      return (
        <View style={styles.sectionBody}>
          <View style={styles.copyBlock}>
            <View style={styles.eyebrowRow}>
              <Trophy size={13} color="#FF8A33" />
              <Text style={[styles.eyebrowText, { color: "#FF8A33" }]}>
                {tr("COMPETE", "प्रतिस्पर्धा")}
              </Text>
            </View>
            <Text style={styles.heroTitleLarge}>
              {tr("Tournaments", "टूर्नामेंट")}
            </Text>
            <Text style={styles.heroSubtitle} numberOfLines={2}>
              {tr(
                "Explore verified tournaments, live matches, and schedules across MaidanLive.",
                "MaidanLive पर सत्यापित टूर्नामेंट, लाइव मैच और फ़िक्सचर देखें।",
              )}
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pillRow}
          >
            <HeroActionPill
              active={tournamentStatus === "UPCOMING"}
              onPress={() =>
                onTournamentStatusChange?.(
                  tournamentStatus === "UPCOMING" ? "ALL" : "UPCOMING",
                )
              }
              icon={<Calendar size={13} color="#FF8A33" />}
              label={tr("Upcoming", "आगामी")}
            />
            <HeroActionPill
              active={tournamentStatus === "ONGOING"}
              activeTone="red"
              onPress={() =>
                onTournamentStatusChange?.(
                  tournamentStatus === "ONGOING" ? "ALL" : "ONGOING",
                )
              }
              icon={<Radio size={13} color="#EF4444" />}
              label={tr("Live", "लाइव")}
            />
            <HeroActionPill
              active={tournamentStatus === "COMPLETED"}
              onPress={() =>
                onTournamentStatusChange?.(
                  tournamentStatus === "COMPLETED" ? "ALL" : "COMPLETED",
                )
              }
              icon={
                <BarChart3
                  size={13}
                  color={
                    tournamentStatus === "COMPLETED" ? "#FFFFFF" : "#FF8A33"
                  }
                />
              }
              label={tr("Results", "परिणाम")}
            />
          </ScrollView>
        </View>
      );
    }

    if (section === "teams") {
      return (
        <View style={styles.sectionBody}>
          <View style={styles.copyBlock}>
            <View style={styles.eyebrowRow}>
              <Users size={13} color="#34D399" />
              <Text style={[styles.eyebrowText, { color: "#34D399" }]}>
                {tr("SQUADS & CLUBS", "स्क्वाड और क्लब")}
              </Text>
            </View>
            <Text style={styles.heroTitleLarge}>{tr("Teams", "टीमें")}</Text>
            <Text style={styles.heroSubtitle} numberOfLines={2}>
              {tr(
                "Registered squads and clubs competing across MaidanLive broadcasts.",
                "MaidanLive प्रसारणों में खेलने वाली पंजीकृत टीमें और क्लब।",
              )}
            </Text>
          </View>

          <View style={styles.statRow}>
            <HeroStatTile
              icon={<Users size={14} color="#FF8A33" />}
              value={formatCompactCount(teamsCount)}
              label={tr("Teams", "टीमें")}
            />
            <HeroStatTile
              icon={<Trophy size={14} color="#FF8A33" />}
              value={formatCompactCount(tournamentsCount)}
              label={tr("Tournaments", "टूर्नामेंट")}
            />
            <HeroStatTile
              icon={<PlayCircle size={14} color="#FF8A33" />}
              value={formatCompactCount(liveMatchesCount)}
              label={tr("Live Matches", "लाइव मैच")}
            />
          </View>
        </View>
      );
    }

    if (section === "players") {
      return (
        <View style={styles.sectionBody}>
          <View style={styles.copyBlockWide}>
            <View style={styles.eyebrowWrapRow}>
              <View style={styles.eyebrowRow}>
                <Users size={13} color="#FF6B00" />
                <Text style={[styles.eyebrowText, { color: "#FF6B00" }]}>
                  {tr("ATHLETE DIRECTORY", "खिलाड़ी निर्देशिका")}
                </Text>
              </View>
              {onOpenPlayerCta ? (
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    onOpenPlayerCta();
                  }}
                  hitSlop={8}
                  style={styles.inlineLinkBtn}
                  accessibilityRole="button"
                >
                  {myPlayerUniqueId ? (
                    <>
                      <ShieldCheck size={12} color="#6EE7B7" />
                      <Text style={styles.inlineLinkEmerald}>
                        {myPlayerUniqueId}
                      </Text>
                    </>
                  ) : (
                    <>
                      <UserPlus size={12} color="#FED7AA" />
                      <Text style={styles.inlineLinkOrange}>
                        {hasPlayerProfile
                          ? tr("Manage Profile", "प्रोफ़ाइल देखें")
                          : tr("Register", "रजिस्टर करें")}
                      </Text>
                    </>
                  )}
                </Pressable>
              ) : null}
            </View>

            <Text style={styles.heroTitleLarge}>
              {tr("Players Directory", "खिलाड़ी निर्देशिका")}
            </Text>
            <Text style={styles.heroSubtitle} numberOfLines={2}>
              {tr(
                "Discover verified MaidanLive Player IDs and participating match roster athletes.",
                "सत्यापित MaidanLive प्लेयर ID और मैच रोस्टर खिलाड़ियों को खोजें।",
              )}
            </Text>
          </View>

          <View style={styles.statRow}>
            <HeroStatTile
              icon={<Users size={14} color="#FF6B00" />}
              value={formatCompactCount(playersCount)}
              label={tr("Players", "खिलाड़ी")}
            />
            <HeroStatTile
              icon={<ShieldCheck size={14} color="#FF6B00" />}
              value={formatCompactCount(verifiedPlayersCount)}
              label={tr("Verified", "सत्यापित")}
            />
            <HeroStatTile
              icon={<Trophy size={14} color="#FF6B00" />}
              value={`${sportsCount}+`}
              label={tr("Sports", "खेल")}
            />
          </View>
        </View>
      );
    }

    if (section === "academies") {
      return (
        <View style={styles.sectionBody}>
          <View style={styles.academyHeaderRow}>
            <View style={styles.eyebrowRow}>
              <GraduationCap size={14} color="#34D399" />
              <Text style={[styles.eyebrowText, { color: "#34D399" }]}>
                {tr("TRAINING CENTERS", "प्रशिक्षण केंद्र")}
              </Text>
            </View>
            {showMyAcademy && onOpenMyAcademy ? (
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  onOpenMyAcademy();
                }}
                style={({ pressed }) => [
                  styles.myAcademyBtn,
                  pressed && { opacity: 0.88 },
                ]}
              >
                <Building2 size={13} color="#FFFFFF" />
                <Text style={styles.myAcademyBtnText}>
                  {tr("My Academy", "मेरी अकादमी")}
                </Text>
                {myAcademyUnread > 0 ? (
                  <View style={styles.myAcademyBadge}>
                    <Text style={styles.myAcademyBadgeText}>
                      {myAcademyUnread}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            ) : null}
          </View>

          <View style={styles.copyBlockWide}>
            <Text style={styles.heroTitleItalic}>
              {tr("Sports Academy", "स्पोर्ट्स अकादमी")}
              {"\n"}
              <Text style={{ color: "#FF7A00" }}>
                {tr("Directory", "निर्देशिका")}
              </Text>
            </Text>
            <Text style={styles.heroSubtitle} numberOfLines={2}>
              {tr(
                "Find verified sports academies across India — filter by sport, hostel, batches, facilities, and enquire directly.",
                "भारत भर की सत्यापित खेल अकादमियां — खेल, हॉस्टल, बैच और सुविधाओं के आधार पर खोजें व सीधे पूछताछ करें।",
              )}
            </Text>
          </View>

          <View style={styles.highlightGrid}>
            <View style={styles.highlightTile}>
              <ShieldCheck size={14} color="#FF8A33" />
              <Text style={styles.highlightTileText} numberOfLines={1}>
                {tr("Verified", "सत्यापित")}
              </Text>
            </View>
            <View style={styles.highlightTile}>
              <GraduationCap size={14} color="#FF8A33" />
              <Text style={styles.highlightTileText} numberOfLines={1}>
                {tr("Professional Training", "प्रो प्रशिक्षण")}
              </Text>
            </View>
            <View style={styles.highlightTile}>
              <BedDouble size={14} color="#FF8A33" />
              <Text style={styles.highlightTileText} numberOfLines={1}>
                {tr("Hostel Facility", "हॉस्टल सुविधा")}
              </Text>
            </View>
            <View style={styles.highlightTile}>
              <Users size={14} color="#FF8A33" />
              <Text style={styles.highlightTileText} numberOfLines={1}>
                {tr("Certified Coaches", "प्रमाणित कोच")}
              </Text>
            </View>
          </View>
        </View>
      );
    }

    // leaderboards
    return (
      <View style={styles.sectionBody}>
        <View style={styles.copyBlock}>
          <View style={styles.eyebrowRow}>
            <Trophy size={14} color="#F5B82E" />
            <Text style={styles.brandWordmark}>
              <Text style={{ color: "#F5B82E" }}>MAIDAN</Text>
              <Text style={{ color: "#FF6B00" }}>LIVE</Text>
            </Text>
          </View>
          <Text style={styles.heroTitleItalic}>
            {tr("Leaderboards", "लीडरबोर्ड")}
          </Text>
          <Text style={styles.heroSubtitle} numberOfLines={2}>
            {tr(
              "Official player and team rankings based on verified match statistics and events.",
              "सत्यापित मैच आंकड़ों के आधार पर आधिकारिक खिलाड़ी और टीम रैंकिंग।",
            )}
          </Text>
        </View>
      </View>
    );
  };

  const isAcademy = section === "academies";
  const scrimStops =
    section === "live"
      ? [
          { offset: "0%", opacity: 0.98 },
          { offset: "38%", opacity: 0.94 },
          { offset: "62%", opacity: 0.68 },
          { offset: "100%", opacity: 0.08 },
        ]
      : section === "academies"
      ? [
          { offset: "0%", opacity: 0.98, color: "#071126" },
          { offset: "44%", opacity: 0.9, color: "#071126" },
          { offset: "72%", opacity: 0.45, color: "#071126" },
          { offset: "100%", opacity: 0.14, color: "#071126" },
        ]
      : [
          { offset: "0%", opacity: 0.98 },
          { offset: "40%", opacity: 0.91 },
          { offset: "64%", opacity: 0.52 },
          { offset: "100%", opacity: 0.1 },
        ];

  return (
    <View
      style={[
        styles.sectionBannerWrap,
        isAcademy ? styles.sectionBannerAcademy : null,
      ]}
      accessibilityLabel={accessibilityLabel}
    >
      <Image
        source={TOP_NAV_HERO_BANNERS[section]}
        style={styles.sectionBannerImage}
        resizeMode="cover"
        accessibilityLabel={accessibilityLabel}
      />
      <HeroGradientScrim
        idPrefix={`sec_${section}`}
        baseColor={isAcademy ? "#071126" : "#0B1020"}
        stops={scrimStops}
        bottomFade={section === "live" || section === "players"}
        diagonalAccent={isAcademy}
      />
      <View style={styles.sectionBannerOverlay}>{renderContent()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  /* For You Slide 0 (unified carousel) */
  welcomeCard: {
    height: HERO_CAROUSEL_HEIGHT,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#0B101B",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  welcomeImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
    opacity: 0.88,
  },
  welcomeContent: {
    flex: 1,
    paddingHorizontal: 15,
    paddingVertical: 14,
    justifyContent: "space-between",
  },
  welcomeTopStack: {
    gap: 5,
    maxWidth: "94%",
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  liveHeroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "#DC2626",
  },
  liveDotWhite: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#FFFFFF",
  },
  liveHeroBadgeText: {
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  highlightsHeroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255,107,0,0.22)",
    borderWidth: 1,
    borderColor: "rgba(255,107,0,0.48)",
  },
  highlightsHeroBadgeText: {
    color: "#FF9B54",
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  welcomeEyebrow: {
    color: "#FF6B00",
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.9,
    textTransform: "uppercase",
    marginTop: 1,
  },
  welcomeTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "900",
    lineHeight: 22,
    letterSpacing: -0.3,
    textTransform: "uppercase",
  },
  welcomeSubtitle: {
    color: "rgba(226,232,240,0.92)",
    fontSize: 11,
    lineHeight: 15,
    maxWidth: "88%",
  },
  featuredMatchLine: {
    fontSize: 10.5,
    marginTop: 1,
  },
  featuredMatchTeams: {
    color: "#FFFFFF",
    fontWeight: "800",
    letterSpacing: 0.25,
  },
  featuredMatchMeta: {
    color: "rgba(203,213,225,0.9)",
    fontWeight: "500",
  },
  welcomeCtaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  watchLiveBtn: {
    height: 38,
    borderRadius: 11,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    overflow: "hidden",
  },
  watchLiveBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  exploreTourBtn: {
    height: 38,
    borderRadius: 11,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(19,27,42,0.85)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
  },
  exploreTourBtnText: {
    color: "#FFFFFF",
    fontSize: 11.5,
    fontWeight: "700",
  },

  /* Section Hero Banners (Live, Tournaments, Teams, Players, Academies, Leaderboards) */
  sectionBannerWrap: {
    width: "100%",
    minHeight: 196,
    overflow: "hidden",
    backgroundColor: "#0B1020",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.12)",
    justifyContent: "center",
  },
  sectionBannerAcademy: {
    backgroundColor: "#071126",
    minHeight: 236,
    marginHorizontal: 12,
    width: undefined,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  sectionBannerImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  sectionBannerOverlay: {
    width: "100%",
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  sectionBody: {
    gap: 12,
  },
  copyBlock: {
    maxWidth: "78%",
    gap: 5,
  },
  copyBlockWide: {
    maxWidth: "88%",
    gap: 5,
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  eyebrowWrapRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  eyebrowText: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 1.1,
    textTransform: "uppercase",
  },
  brandWordmark: {
    fontSize: 11.5,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    lineHeight: 27,
    letterSpacing: -0.4,
  },
  heroTitleLarge: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "900",
    lineHeight: 30,
    letterSpacing: -0.5,
  },
  heroTitleItalic: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "900",
    fontStyle: "italic",
    lineHeight: 29,
    letterSpacing: -0.4,
  },
  heroSubtitle: {
    color: "rgba(226,232,240,0.92)",
    fontSize: 12,
    lineHeight: 16.5,
    maxWidth: 280,
  },

  /* Action Pills (Live & Tournaments) */
  pillRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 2,
  },
  actionPill: {
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(15,23,42,0.86)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  actionPillActiveRed: {
    backgroundColor: "rgba(220,38,38,0.38)",
    borderColor: "#F87171",
  },
  actionPillActiveOrange: {
    backgroundColor: "rgba(255,107,0,0.88)",
    borderColor: "#FF8A33",
  },
  actionPillText: {
    color: "#FFFFFF",
    fontSize: 11.5,
    fontWeight: "700",
  },
  redPlayIcon: {
    width: 16,
    height: 12,
    borderRadius: 3.5,
    backgroundColor: "#EF4444",
    alignItems: "center",
    justifyContent: "center",
  },

  /* Glassmorphic Stat Tiles (Teams & Players) */
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    maxWidth: 340,
    paddingTop: 2,
  },
  statTile: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "rgba(15,23,42,0.78)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: 0,
  },
  statTileText: {
    minWidth: 0,
    flex: 1,
  },
  statTileValue: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
    lineHeight: 16,
  },
  statTileLabel: {
    color: "#CBD5E1",
    fontSize: 9.5,
    fontWeight: "600",
    lineHeight: 12,
  },

  /* Inline link on Players hero */
  inlineLinkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  inlineLinkEmerald: {
    color: "#6EE7B7",
    fontSize: 10.5,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
  inlineLinkOrange: {
    color: "#FED7AA",
    fontSize: 10.5,
    fontWeight: "700",
    textDecorationLine: "underline",
  },

  /* Academies header & 2x2 highlight grid */
  academyHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  myAcademyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: "#059669",
  },
  myAcademyBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  myAcademyBadge: {
    backgroundColor: "#FFFFFF",
    borderRadius: 999,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  myAcademyBadgeText: {
    color: "#047857",
    fontSize: 9.5,
    fontWeight: "800",
  },
  highlightGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingTop: 2,
  },
  highlightTile: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "rgba(11,22,44,0.82)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  highlightTileText: {
    color: "#FFFFFF",
    fontSize: 11.5,
    fontWeight: "700",
    flex: 1,
  },
});

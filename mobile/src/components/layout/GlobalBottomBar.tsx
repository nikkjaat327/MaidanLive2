import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { router, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Compass,
  Home,
  MessageCircle,
  PlaySquare,
  Plus,
} from "lucide-react-native";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  PRIMARY_TAB_ROUTES,
  usePrimaryPager,
  type PrimaryTabKey,
} from "../../context/PrimaryPagerContext";
import { messagesApi } from "../../services/messagesApi";
import { getSocketClient } from "../../socket/client";
import { useQueryClient } from "@tanstack/react-query";
import {
  CreateActionSheet,
  type CreateSheetAction,
} from "../community/CreateActionSheet";
import { CreateReelModal } from "../community/CreateReelModal";
import { HuddleStudioModal } from "../community/HuddleStudioModal";
import { PostStudioModal } from "../community/PostStudioModal";
import {
  closeActiveModalForm,
  closeCurrentFormRoute,
  isFormRoute,
  navigateToForm,
} from "../../utils/formManager";
import { triggerLightHaptic } from "../../utils/haptics";

const HIDDEN_PREFIXES = ["/login", "/register"];

function isBarHidden(pathname: string): boolean {
  const clean = pathname || "/";
  return HIDDEN_PREFIXES.some(
    (prefix) => clean === prefix || clean.startsWith(`${prefix}/`),
  );
}

const PILL_WIDTH = 42;
const ROW_PAD_H = 8;
const CENTER_SLOT_W = 72;

export function GlobalBottomBar() {
  const pathname = usePathname() || "/";
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const pager = usePrimaryPager();
  const queryClient = useQueryClient();

  const [createOpen, setCreateOpen] = useState(false);
  const [reelModalOpen, setReelModalOpen] = useState(false);
  const [reelMode, setReelMode] = useState<"video" | "drill">("video");
  const [huddleModalOpen, setHuddleModalOpen] = useState(false);
  const [huddleInitialMode, setHuddleInitialMode] = useState<"pick" | "text">(
    "pick",
  );
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [postInitialMode, setPostInitialMode] = useState<
    "default" | "photo" | "text"
  >("default");
  const [unreadDmCount, setUnreadDmCount] = useState(0);
  const [barRowWidth, setBarRowWidth] = useState(0);

  // FAB pulse animation for the + button
  const fabPulse = useRef(new Animated.Value(1)).current;

  const loadUnread = useCallback(async () => {
    if (!user) {
      setUnreadDmCount(0);
      return;
    }
    try {
      const summary = await messagesApi.getUnreadDmSummary();
      const nextCount = Number(
        summary.unreadUsersCount ?? summary.unreadCount ?? 0,
      );
      setUnreadDmCount(nextCount > 0 ? nextCount : 0);
    } catch {
      // Non-fatal
    }
  }, [user]);

  useEffect(() => {
    void loadUnread();
    if (!user) return;
    const socket = getSocketClient();
    const handleRefresh = () => void loadUnread();
    socket.on("dm:message", handleRefresh);
    socket.on("dm:seen", handleRefresh);
    const interval = setInterval(() => void loadUnread(), 45_000);
    return () => {
      socket.off("dm:message", handleRefresh);
      socket.off("dm:seen", handleRefresh);
      clearInterval(interval);
    };
  }, [user, loadUnread]);

  if (isBarHidden(pathname)) {
    return null;
  }

  const pagerActive = Boolean(pager?.isPagerVisible);

  const exploreActive = pagerActive
    ? pager?.activeTab === "explore"
    : pathname === "/updates" || pathname.startsWith("/updates/");
  const chatActive = pagerActive
    ? pager?.activeTab === "chat"
    : pathname === "/messages" || pathname.startsWith("/messages/");
  const skillsActive = pagerActive
    ? pager?.activeTab === "skills"
    : pathname === "/reels" ||
      pathname === "/(tabs)/reels" ||
      pathname.startsWith("/reels/");
  const homeActive = pagerActive
    ? pager?.activeTab === "home"
    : !exploreActive &&
      !chatActive &&
      !skillsActive &&
      (pathname === "/" ||
        pathname === "/index" ||
        pathname === "/(tabs)" ||
        pathname === "/(tabs)/index" ||
        pathname === "/live" ||
        pathname === "/tournaments" ||
        pathname === "/(tabs)/live" ||
        pathname === "/(tabs)/tournaments");

  const inactiveColor = isDark ? "#94A3B8" : "#64748B";
  const inactiveColorSoft = isDark ? "#64748B" : "#94A3B8";

  const handleSelectAction = (action: CreateSheetAction) => {
    if (!user && action !== "quick_reel") {
      closeActiveModalForm();
      setReelModalOpen(false);
      setHuddleModalOpen(false);
      setPostModalOpen(false);
      router.push("/login");
      return;
    }

    const closeOtherGlobalModals = (keep?: "reel" | "huddle" | "post") => {
      if (keep !== "reel") setReelModalOpen(false);
      if (keep !== "huddle") setHuddleModalOpen(false);
      if (keep !== "post") setPostModalOpen(false);
    };

    const openModalForm = (target: "reel" | "huddle" | "post") => {
      closeActiveModalForm();
      closeOtherGlobalModals(target);
      if (isFormRoute(pathname)) {
        closeCurrentFormRoute();
      }
      if (target === "reel") setReelModalOpen(true);
      if (target === "huddle") setHuddleModalOpen(true);
      if (target === "post") setPostModalOpen(true);
    };

    switch (action) {
      case "quick_story":
        setHuddleInitialMode("pick");
        openModalForm("huddle");
        break;
      case "create_post":
        setPostInitialMode("default");
        openModalForm("post");
        break;
      case "quick_photo":
        setPostInitialMode("photo");
        openModalForm("post");
        break;
      case "quick_text":
        setHuddleInitialMode("text");
        openModalForm("huddle");
        break;
      case "add_skill_drill":
        setReelMode("drill");
        openModalForm("reel");
        break;
      case "quick_reel":
        setReelMode("video");
        openModalForm("reel");
        break;
      case "create_tournament":
        closeOtherGlobalModals();
        navigateToForm("/tournament/create", pathname);
        break;
      case "create_team":
        closeOtherGlobalModals();
        navigateToForm("/teams/create", pathname);
        break;
      case "add_academy":
        closeOtherGlobalModals();
        navigateToForm("/academies/register", pathname);
        break;
    }
  };

  const navigateTab = (target: PrimaryTabKey) => {
    triggerLightHaptic();
    setCreateOpen(false);
    closeActiveModalForm();
    if (pagerActive && pager) {
      pager.goToTab(target, true);
      return;
    }
    if (pager) {
      pager.pendingTabRef.current = target;
    }
    router.replace(PRIMARY_TAB_ROUTES[target] as never);
  };

  const openCreate = () => {
    triggerLightHaptic();
    Animated.sequence([
      Animated.timing(fabPulse, {
        toValue: 0.9,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.spring(fabPulse, {
        toValue: 1,
        friction: 6,
        tension: 100,
        useNativeDriver: true,
      }),
    ]).start();
    setCreateOpen(true);
  };

  // Compute live sliding top pill translateX tied to horizontal swipe offset
  const tabW =
    barRowWidth > 0 ? (barRowWidth - ROW_PAD_H * 2 - CENTER_SLOT_W) / 4 : 0;
  const pillCenters =
    tabW > 0
      ? [
          ROW_PAD_H + tabW * 0.5 - PILL_WIDTH / 2,
          ROW_PAD_H + tabW * 1.5 - PILL_WIDTH / 2,
          ROW_PAD_H + tabW * 2 + CENTER_SLOT_W + tabW * 0.5 - PILL_WIDTH / 2,
          ROW_PAD_H + tabW * 2 + CENTER_SLOT_W + tabW * 1.5 - PILL_WIDTH / 2,
        ]
      : null;

  const pageW = Math.max(1, pager?.pageWidth ?? 390);
  const slidingPillTranslateX =
    pager && pillCenters
      ? pager.scrollX.interpolate({
          inputRange: [0, pageW, pageW * 2, pageW * 3],
          outputRange: pillCenters,
          extrapolate: "clamp",
        })
      : null;

  /* Reusable tab renderer */
  const renderTab = ({
    key,
    label,
    active,
    Icon,
    badge,
  }: {
    key: PrimaryTabKey;
    label: string;
    active: boolean;
    Icon: typeof Home;
    badge?: number;
  }) => (
    <Pressable
      key={key}
      onPress={() => navigateTab(key)}
      style={({ pressed }) => [styles.tabItem, pressed && { opacity: 0.75 }]}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
    >
      {!pagerActive && active ? (
        <View
          style={[styles.activeTopPill, { backgroundColor: colors.brand }]}
        />
      ) : null}
      <View style={[styles.iconWrap, active && styles.iconWrapActive]}>
        <Icon
          size={22}
          color={active ? colors.brand : inactiveColor}
          fill={active ? colors.brandSoft : "transparent"}
          strokeWidth={active ? 2.4 : 1.9}
        />
        {badge && badge > 0 ? (
          <View
            style={[
              styles.badge,
              {
                backgroundColor: colors.brand,
                borderColor: colors.navBg,
              },
            ]}
          >
            <Text style={styles.badgeText}>{badge > 99 ? "99+" : badge}</Text>
          </View>
        ) : null}
      </View>
      <Text
        style={[
          styles.tabLabel,
          {
            color: active ? colors.brand : inactiveColor,
            fontWeight: active ? "700" : "600",
          },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );

  return (
    <>
      <View
        style={[
          styles.barOuter,
          {
            backgroundColor: colors.navBg,
            borderTopColor: colors.border,
            paddingBottom: Math.max(8, insets.bottom),
            shadowColor: isDark ? "#000000" : "#0F172A",
            shadowOpacity: isDark ? 0.4 : 0.08,
          },
        ]}
      >
        <View
          style={styles.barRow}
          onLayout={(e) => setBarRowWidth(e.nativeEvent.layout.width)}
        >
          {/* Sliding active pill synchronized with horizontal pager drag */}
          {pagerActive && slidingPillTranslateX ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.slidingTopPill,
                {
                  backgroundColor: colors.brand,
                  transform: [{ translateX: slidingPillTranslateX }],
                },
              ]}
            />
          ) : null}

          {renderTab({
            key: "home",
            label: tr("Home", "होम"),
            active: homeActive,
            Icon: Home,
          })}

          {renderTab({
            key: "explore",
            label: tr("Explore", "एक्सप्लोर"),
            active: exploreActive,
            Icon: Compass,
          })}

          {/* Center FAB */}
          <View style={styles.centerSlot}>
            <Animated.View style={{ transform: [{ scale: fabPulse }] }}>
              <Pressable
                onPress={openCreate}
                style={({ pressed }) => [
                  styles.fabButton,
                  {
                    backgroundColor: pressed
                      ? colors.brandDark || colors.brand
                      : colors.brand,
                    shadowColor: colors.brand,
                  },
                  pressed && styles.fabPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={tr("Create new", "नया बनाएं")}
              >
                <Plus size={28} color="#FFFFFF" strokeWidth={2.8} />
              </Pressable>
            </Animated.View>
          </View>

          {renderTab({
            key: "chat",
            label: tr("Chat", "चैट"),
            active: chatActive,
            Icon: MessageCircle,
            badge: unreadDmCount,
          })}

          {renderTab({
            key: "skills",
            label: tr("Skills", "स्किल्स"),
            active: skillsActive,
            Icon: PlaySquare,
          })}
        </View>
      </View>

      <CreateActionSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSelect={handleSelectAction}
      />

      <CreateReelModal
        visible={reelModalOpen}
        mode={reelMode}
        onClose={() => setReelModalOpen(false)}
        onCreated={() => {
          void queryClient.invalidateQueries({ queryKey: ["reels-tab"] });
          if (pagerActive && pager) {
            pager.goToTab("skills", true);
          } else {
            if (pager) pager.pendingTabRef.current = "skills";
            router.replace("/(tabs)/reels");
          }
        }}
      />

      <HuddleStudioModal
        open={huddleModalOpen}
        initialMode={huddleInitialMode}
        onClose={() => setHuddleModalOpen(false)}
        onCreated={() => {
          void queryClient.invalidateQueries({
            queryKey: ["community-huddles"],
          });
          if (!exploreActive) {
            navigateTab("explore");
          }
        }}
      />

      <PostStudioModal
        open={postModalOpen}
        initialMode={postInitialMode}
        onClose={() => setPostModalOpen(false)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ["community-posts"] });
          if (!exploreActive) {
            navigateTab("explore");
          }
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  barOuter: {
    borderTopWidth: 1,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 12,
    elevation: 16,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 64,
    paddingHorizontal: ROW_PAD_H,
    position: "relative",
  },

  /* Sliding pill */
  slidingTopPill: {
    position: "absolute",
    top: -1,
    left: 0,
    width: PILL_WIDTH,
    height: 3.5,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    zIndex: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },

  /* Tab */
  tabItem: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    gap: 3,
  },
  activeTopPill: {
    position: "absolute",
    top: -1,
    width: PILL_WIDTH,
    height: 3.5,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  },
  iconWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    width: 38,
    height: 30,
  },
  iconWrapActive: {
    transform: [{ scale: 1.06 }],
  },
  tabLabel: {
    fontSize: 11,
    letterSpacing: -0.1,
  },

  /* Badge */
  badge: {
    position: "absolute",
    top: -4,
    right: -6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.28,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },

  /* FAB */
  centerSlot: {
    width: CENTER_SLOT_W,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
  },
  fabButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.44,
    shadowRadius: 14,
    elevation: 12,
    marginTop: -6,
  },
  fabPressed: {
    transform: [{ scale: 0.94 }],
  },
});

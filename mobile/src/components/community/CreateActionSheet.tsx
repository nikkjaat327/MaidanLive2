import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  BookOpen,
  Building2,
  ChevronRight,
  CirclePlus,
  Image as ImageIcon,
  PlaySquare,
  Trophy,
  Type,
  Users,
  X,
  Zap,
} from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { triggerLightHaptic } from "../../utils/haptics";

export type CreateSheetAction =
  | "quick_story"
  | "create_post"
  | "add_skill_drill"
  | "create_tournament"
  | "create_team"
  | "add_academy"
  | "quick_reel"
  | "quick_photo"
  | "quick_text";

interface CreateActionSheetProps {
  open: boolean;
  onClose: () => void;
  onSelect: (action: CreateSheetAction) => void;
}

const SHEET_START_Y = 620;

export function CreateActionSheet({
  open,
  onClose,
  onSelect,
}: CreateActionSheetProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const translateY = useRef(new Animated.Value(SHEET_START_Y)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const closingRef = useRef(false);

  useEffect(() => {
    if (open) {
      closingRef.current = false;
      translateY.setValue(SHEET_START_Y);
      backdropOpacity.setValue(0);
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 190,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 260,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [open, translateY, backdropOpacity]);

  const handleClose = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: SHEET_START_Y,
        duration: 190,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      closingRef.current = false;
      onClose();
    });
  };

  const handlePick = (action: CreateSheetAction) => {
    triggerLightHaptic();
    onClose();
    setTimeout(() => {
      onSelect(action);
    }, 120);
  };

  // Swipe-to-dismiss on drag handle
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) =>
        g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 110 || g.vy > 0.7) {
          handleClose();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            friction: 7,
            tension: 90,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateY, {
          toValue: 0,
          friction: 7,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
    }),
  ).current;

  // Semantic section colors (with dark-mode aware values)
  const blue = isDark ? "#7DD3FC" : "#0369A1";
  const blueBg = isDark ? "rgba(56,189,248,0.16)" : "#E0F2FE";
  const blueBorder = isDark ? "rgba(56,189,248,0.28)" : "#BAE6FD";

  const indigo = isDark ? "#A5B4FC" : "#4338CA";
  const indigoBg = isDark ? "rgba(129,140,248,0.16)" : "#E0E7FF";
  const indigoBorder = isDark ? "rgba(129,140,248,0.28)" : "#C7D2FE";

  const amber = isDark ? "#FCD34D" : "#B45309";
  const amberBg = isDark ? "rgba(251,191,36,0.16)" : "#FEF3C7";
  const amberBorder = isDark ? "rgba(251,191,36,0.28)" : "#FDE68A";

  const emerald = isDark ? "#6EE7B7" : "#047857";
  const emeraldBg = isDark ? "rgba(52,211,153,0.16)" : "#D1FAE5";
  const emeraldBorder = isDark ? "rgba(52,211,153,0.28)" : "#A7F3D0";

  const orangeBg = isDark ? "rgba(251,146,60,0.16)" : "#FFEDD5";
  const orangeBorder = isDark ? "rgba(251,146,60,0.28)" : "#FED7AA";

  return (
    <Modal
      visible={open}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.root}>
        <Animated.View
          style={[
            styles.backdrop,
            {
              backgroundColor: colors.overlay || "rgba(2,6,23,0.65)",
              opacity: backdropOpacity,
            },
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleClose}
            accessibilityLabel="Close create sheet"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: Math.max(16, insets.bottom + 12),
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Drag handle (swipe to dismiss) */}
          <View {...panResponder.panHandlers} style={styles.dragPillWrap}>
            <View
              style={[
                styles.dragPill,
                {
                  backgroundColor:
                    colors.borderStrong ||
                    (isDark ? "rgba(255,255,255,0.22)" : "#CBD5E1"),
                },
              ]}
            />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetContent}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={[styles.title, { color: colors.text }]}
                  numberOfLines={1}
                >
                  Create
                </Text>
                <Text
                  style={[styles.subtitle, { color: colors.muted }]}
                  numberOfLines={2}
                >
                  Share, organize and grow your sports community
                </Text>
              </View>
              <Pressable
                onPress={handleClose}
                style={[
                  styles.closeBtn,
                  { backgroundColor: colors.surfaceMuted },
                ]}
                hitSlop={10}
                accessibilityLabel="Close create sheet"
              >
                <X size={18} color={colors.icon || colors.muted} />
              </Pressable>
            </View>

            {/* PRIMARY: Add Huddle */}
            <Pressable
              onPress={() => handlePick("quick_story")}
              style={({ pressed }) => [
                styles.cardFull,
                {
                  backgroundColor: colors.brandSoft,
                  borderColor: colors.brandBorder || colors.brand,
                },
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Add Huddle (Story)"
            >
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: isDark
                      ? "rgba(255,255,255,0.08)"
                      : "rgba(255,255,255,0.85)",
                  },
                ]}
              >
                <CirclePlus size={22} color={colors.brand} strokeWidth={2.2} />
              </View>
              <View style={styles.cardCopy}>
                <Text
                  style={[styles.cardTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  Add Huddle (Story)
                </Text>
                <Text
                  style={[
                    styles.cardSub,
                    { color: colors.textBody || colors.text },
                  ]}
                  numberOfLines={2}
                >
                  Share a 24h photo, short video or text story with editor
                </Text>
              </View>
              <ChevronRight size={18} color={colors.brand} />
            </Pressable>

            {/* SECTION: Content */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionLabel, { color: colors.muted }]}>
                Content
              </Text>
            </View>

            <View style={styles.grid}>
              {/* Create Post */}
              <Pressable
                onPress={() => handlePick("create_post")}
                style={({ pressed }) => [
                  styles.cardHalf,
                  {
                    backgroundColor: blueBg,
                    borderColor: blueBorder,
                  },
                  pressed && styles.pressed,
                ]}
                accessibilityLabel="Create Post"
              >
                <View
                  style={[
                    styles.iconBoxSm,
                    { backgroundColor: isDark ? blueBg : "#E0F2FE" },
                  ]}
                >
                  <ImageIcon size={18} color={blue} strokeWidth={2.2} />
                </View>
                <Text
                  style={[styles.cardTitleSm, { color: colors.text }]}
                  numberOfLines={2}
                >
                  Create Post
                </Text>
                <Text
                  style={[styles.cardSubSm, { color: colors.muted }]}
                  numberOfLines={2}
                >
                  Photos, filters & updates
                </Text>
              </Pressable>

              {/* Add Skill Drill */}
              <Pressable
                onPress={() => handlePick("add_skill_drill")}
                style={({ pressed }) => [
                  styles.cardHalf,
                  {
                    backgroundColor: indigoBg,
                    borderColor: indigoBorder,
                  },
                  pressed && styles.pressed,
                ]}
                accessibilityLabel="Add Skill Drill"
              >
                <View
                  style={[
                    styles.iconBoxSm,
                    { backgroundColor: isDark ? indigoBg : "#E0E7FF" },
                  ]}
                >
                  <BookOpen size={18} color={indigo} strokeWidth={2.2} />
                </View>
                <Text
                  style={[styles.cardTitleSm, { color: colors.text }]}
                  numberOfLines={2}
                >
                  Add Skill Drill
                </Text>
                <Text
                  style={[styles.cardSubSm, { color: colors.muted }]}
                  numberOfLines={2}
                >
                  Training drill or match clip
                </Text>
              </Pressable>

              {/* Create Tournament */}
              <Pressable
                onPress={() => handlePick("create_tournament")}
                style={({ pressed }) => [
                  styles.cardHalf,
                  {
                    backgroundColor: amberBg,
                    borderColor: amberBorder,
                  },
                  pressed && styles.pressed,
                ]}
                accessibilityLabel="Create Tournament"
              >
                <View
                  style={[
                    styles.iconBoxSm,
                    { backgroundColor: isDark ? amberBg : "#FEF3C7" },
                  ]}
                >
                  <Trophy size={18} color={amber} strokeWidth={2.2} />
                </View>
                <Text
                  style={[styles.cardTitleSm, { color: colors.text }]}
                  numberOfLines={2}
                >
                  Create Tournament
                </Text>
                <Text
                  style={[styles.cardSubSm, { color: colors.muted }]}
                  numberOfLines={2}
                >
                  Teams, schedule & prizes
                </Text>
              </Pressable>

              {/* Create Team */}
              <Pressable
                onPress={() => handlePick("create_team")}
                style={({ pressed }) => [
                  styles.cardHalf,
                  {
                    backgroundColor: emeraldBg,
                    borderColor: emeraldBorder,
                  },
                  pressed && styles.pressed,
                ]}
                accessibilityLabel="Create Team"
              >
                <View
                  style={[
                    styles.iconBoxSm,
                    { backgroundColor: isDark ? emeraldBg : "#D1FAE5" },
                  ]}
                >
                  <Users size={18} color={emerald} strokeWidth={2.2} />
                </View>
                <Text
                  style={[styles.cardTitleSm, { color: colors.text }]}
                  numberOfLines={2}
                >
                  Create Team
                </Text>
                <Text
                  style={[styles.cardSubSm, { color: colors.muted }]}
                  numberOfLines={2}
                >
                  Build your team & roster
                </Text>
              </Pressable>
            </View>

            {/* SECTION: Organize */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionLabel, { color: colors.muted }]}>
                Organize
              </Text>
            </View>

            <Pressable
              onPress={() => handlePick("add_academy")}
              style={({ pressed }) => [
                styles.cardFull,
                {
                  backgroundColor: orangeBg,
                  borderColor: orangeBorder,
                },
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Add Academy"
            >
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: isDark ? orangeBg : "#FFEDD5" },
                ]}
              >
                <Building2 size={20} color={colors.brand} strokeWidth={2.2} />
              </View>
              <View style={styles.cardCopy}>
                <Text
                  style={[styles.cardTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  Add Academy
                </Text>
                <Text
                  style={[
                    styles.cardSub,
                    { color: colors.textBody || colors.text },
                  ]}
                  numberOfLines={2}
                >
                  Register your sports academy or coaching center
                </Text>
              </View>
              <ChevronRight size={18} color={colors.brand} />
            </Pressable>

            {/* SECTION: Quick Create */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionLabel, { color: colors.muted }]}>
                Quick Create
              </Text>
            </View>

            <View style={styles.quickRow}>
              <Pressable
                onPress={() => handlePick("quick_story")}
                style={({ pressed }) => [
                  styles.quickBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  pressed && styles.pressed,
                ]}
                accessibilityLabel="Quick Story"
              >
                <CirclePlus size={18} color={colors.brand} />
                <Text
                  style={[styles.quickBtnText, { color: colors.text }]}
                  numberOfLines={1}
                >
                  Story
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handlePick("quick_reel")}
                style={({ pressed }) => [
                  styles.quickBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  pressed && styles.pressed,
                ]}
                accessibilityLabel="Quick Reel"
              >
                <PlaySquare size={18} color="#E11D48" />
                <Text
                  style={[styles.quickBtnText, { color: colors.text }]}
                  numberOfLines={1}
                >
                  Reel
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handlePick("quick_photo")}
                style={({ pressed }) => [
                  styles.quickBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  pressed && styles.pressed,
                ]}
                accessibilityLabel="Quick Photo"
              >
                <ImageIcon size={18} color={emerald} />
                <Text
                  style={[styles.quickBtnText, { color: colors.text }]}
                  numberOfLines={1}
                >
                  Photo
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handlePick("quick_text")}
                style={({ pressed }) => [
                  styles.quickBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  pressed && styles.pressed,
                ]}
                accessibilityLabel="Quick Text"
              >
                <Type size={18} color="#9333EA" />
                <Text
                  style={[styles.quickBtnText, { color: colors.text }]}
                  numberOfLines={1}
                >
                  Text
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: "90%",
    overflow: "hidden",
    shadowColor: "#020617",
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.28,
    shadowRadius: 28,
    elevation: 24,
  },

  /* Drag handle */
  dragPillWrap: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 6,
  },
  dragPill: {
    width: 46,
    height: 5,
    borderRadius: 3,
  },

  sheetContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 12,
  },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 3,
    lineHeight: 18,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  /* Section headers */
  sectionHeader: {
    marginTop: 4,
    marginBottom: -4,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },

  /* Full-width cards */
  cardFull: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 72,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  cardCopy: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  cardSub: {
    fontSize: 12,
    lineHeight: 16,
  },

  /* 2x2 grid */
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  cardHalf: {
    width: "48.3%",
    flexGrow: 1,
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 120,
  },
  iconBoxSm: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitleSm: {
    fontSize: 13.5,
    fontWeight: "800",
    lineHeight: 17,
    letterSpacing: 0.1,
  },
  cardSubSm: {
    fontSize: 11,
    lineHeight: 14.5,
  },

  /* Quick create */
  quickRow: {
    flexDirection: "row",
    gap: 8,
  },
  quickBtn: {
    flex: 1,
    minHeight: 62,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  quickBtnText: {
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 0.1,
  },

  /* Press feedback */
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
});

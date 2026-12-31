import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  LayoutAnimation,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  UIManager,
  View,
} from "react-native";
import {
  AtSign,
  Award,
  BadgeCheck,
  BarChart3,
  Building2,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  HelpCircle,
  Radio,
  Search,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import {
  communityApi,
  type HuddleMentionEntity,
  type HuddleStickerItem,
} from "../../services/communityApi";
import { homeApi } from "../../services/homeApi";
import { TeamAvatar } from "../home/TeamAvatar";
import { triggerLightHaptic } from "../../utils/haptics";
import { HuddleSportsStickersPanel } from "./HuddleSportsStickersPanel";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type DrawerTab = "mentions" | "poll" | "question" | "scores" | "stats" | "spotlight" | "moments" | "emoji";

const QUICK_EMOJIS = [
  "🔥",
  "🏏",
  "⚽",
  "🏐",
  "🤼",
  "🏆",
  "🥇",
  "💪",
  "⚡",
  "🎯",
  "🙌",
  "👏",
  "❤️",
  "🚀",
  "💯",
  "🎉",
];

export type HuddleStickerDrawerTab = DrawerTab;

interface TabConfig {
  key: DrawerTab;
  labelEn: string;
  labelHi: string;
  Icon: typeof AtSign;
}

const TABS: TabConfig[] = [
  { key: "mentions", labelEn: "Mention", labelHi: "मेंशन", Icon: AtSign },
  { key: "poll", labelEn: "Poll", labelHi: "पोल", Icon: BarChart3 },
  { key: "question", labelEn: "Ask", labelHi: "पूछें", Icon: HelpCircle },
  { key: "scores", labelEn: "Live Score", labelHi: "लाइव स्कोर", Icon: Radio },
  { key: "stats", labelEn: "Stats", labelHi: "आँकड़े", Icon: Trophy },
  { key: "spotlight", labelEn: "Academy", labelHi: "एकेडमी", Icon: Building2 },
  { key: "moments", labelEn: "Moments", labelHi: "उपलब्धि", Icon: Award },
  { key: "emoji", labelEn: "Stickers", labelHi: "स्टिकर", Icon: Sparkles },
];

export function HuddleStickersModal({
  visible,
  initialTab,
  selectedMentions,
  onRemoveMention,
  showMentionedPeople = true,
  onToggleShowMentionedPeople,
  onClose,
  onAddMention,
  onAddSticker,
}: {
  visible: boolean;
  initialTab?: DrawerTab;
  selectedMentions?: HuddleMentionEntity[];
  onRemoveMention?: (entityType: string, entityId: string) => void;
  showMentionedPeople?: boolean;
  onToggleShowMentionedPeople?: (show: boolean) => void;
  onClose: () => void;
  onAddMention: (mention: HuddleMentionEntity) => void;
  onAddSticker: (sticker: HuddleStickerItem) => void;
}) {
  const { colors, isDark } = useTheme();
  const [tab, setTab] = useState<DrawerTab>(initialTab || "mentions");

  useEffect(() => {
    if (visible) {
      setTab(initialTab || "mentions");
    }
  }, [visible, initialTab]);

  // ============ Mentions ============
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<
    Array<{
      key: string;
      entityType: "user" | "player" | "team" | "academy" | "tournament";
      entityId: string;
      name: string;
      username?: string;
      subtitle: string;
      sportType: string;
      avatarUrl: string;
      isVerified: boolean;
    }>
  >([]);
  const [searching, setSearching] = useState(false);

  // ============ Poll ============
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptA, setPollOptA] = useState("");
  const [pollOptB, setPollOptB] = useState("");

  // ============ Question ============
  const [askPrompt, setAskPrompt] = useState("");

  // ============ Live Score ============
  const [liveMatches, setLiveMatches] = useState<
    Array<{
      id: string;
      title: string;
      subtitle: string;
      scoreLine: string;
      teamAName?: string;
      teamBName?: string;
    }>
  >([]);
  const [loadingMatches, setLoadingMatches] = useState(false);

  // Sheet animation
  const sheetH = Math.round(Dimensions.get("window").height * 0.72);
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) translateY.setValue(0);
  }, [visible, translateY]);

  const dismissWithSlide = () => {
    Animated.timing(translateY, {
      toValue: sheetH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => onClose());
  };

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
          dismissWithSlide();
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

  // ============ Data fetching ============
  useEffect(() => {
    if (!visible) return;
    if (tab === "mentions") {
      const timer = setTimeout(() => {
        setSearching(true);
        communityApi
          .searchHuddleMentions(query, "all")
          .then(setResults)
          .catch(() => setResults([]))
          .finally(() => setSearching(false));
      }, 220);
      return () => clearTimeout(timer);
    }
    if (tab === "scores") {
      setLoadingMatches(true);
      homeApi
        .getStreams()
        .then((list) => {
          const mapped = (list || []).slice(0, 10).map((s) => {
            const teamA = s.teamAName || "Team A";
            const teamB = s.teamBName || "Team B";
            const title = s.matchTitle || `${teamA} vs ${teamB}`;
            const scoreA = s.score?.teamAScore;
            const scoreB = s.score?.teamBScore;
            return {
              id: s.id,
              title,
              subtitle: `${s.gameName || s.score?.sportType || "Match"} · ${
                s.status || "LIVE"
              }`,
              scoreLine:
                scoreA !== undefined && scoreB !== undefined
                  ? `${teamA} ${scoreA} - ${scoreB} ${teamB}`
                  : title,
              teamAName: teamA,
              teamBName: teamB,
            };
          });
          setLiveMatches(mapped);
        })
        .catch(() => setLiveMatches([]))
        .finally(() => setLoadingMatches(false));
    }
    return undefined;
  }, [visible, tab, query]);

  // ============ Handlers ============
  const handleAddPoll = () => {
    const q = pollQuestion.trim();
    const a = pollOptA.trim();
    const b = pollOptB.trim();
    if (!q || !a || !b) return;
    triggerLightHaptic();
    onAddSticker({
      id: `stk_poll_${Date.now()}`,
      type: "poll",
      question: q,
      options: [
        { id: "opt_a", text: a, votes: 0 },
        { id: "opt_b", text: b, votes: 0 },
      ],
    });
    setPollQuestion("");
    setPollOptA("");
    setPollOptB("");
    onClose();
  };

  const handleAddQuestion = () => {
    const prompt = askPrompt.trim();
    if (!prompt) return;
    triggerLightHaptic();
    onAddSticker({
      id: `stk_q_${Date.now()}`,
      type: "question",
      question: prompt,
      label: prompt,
    });
    setAskPrompt("");
    onClose();
  };

  const switchTab = (next: DrawerTab) => {
    if (next === tab) return;
    triggerLightHaptic();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTab(next);
  };

  const isMultiSelect = Array.isArray(selectedMentions);
  const selectedCount = selectedMentions?.length || 0;

  // Semantic colors
  const live = (colors as any).live || "#EF4444";
  const emerald = (colors as any).emerald || "#059669";
  const emeraldSoft =
    (colors as any).emeraldSoft ||
    (isDark ? "rgba(5,150,105,0.14)" : "#ECFDF5");
  const amber = (colors as any).amber || "#D97706";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={dismissWithSlide}
    >
      <Pressable
        style={[
          styles.overlay,
          { backgroundColor: colors.overlay || "rgba(2,6,23,0.65)" },
        ]}
        onPress={dismissWithSlide}
      >
        <Animated.View
          style={[
            styles.sheet,
            {
              height: sheetH,
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong || colors.border,
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Handle + header (drag zone) */}
          <View {...panResponder.panHandlers}>
            <View style={styles.handleWrap}>
              <View
                style={[
                  styles.handle,
                  { backgroundColor: colors.borderStrong || colors.border },
                ]}
              />
            </View>

            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              <View
                style={[
                  styles.headerIcon,
                  { backgroundColor: colors.brandSoft },
                ]}
              >
                <Sparkles size={18} color={colors.brand} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={[styles.title, { color: colors.text }]}
                  numberOfLines={1}
                >
                  Stickers & Mentions
                </Text>
                <Text
                  style={[styles.sub, { color: colors.muted }]}
                  numberOfLines={1}
                >
                  {tab === "mentions"
                    ? "Tag players, teams, academies"
                    : tab === "poll"
                    ? "Create a poll for your viewers"
                    : tab === "question"
                    ? "Ask a question box"
                    : tab === "scores"
                    ? "Share a live score sticker"
                    : "Pick an emoji to react"}
                </Text>
              </View>
              <Pressable
                onPress={dismissWithSlide}
                style={[
                  styles.closeBtn,
                  { backgroundColor: colors.surfaceMuted },
                ]}
                hitSlop={10}
                accessibilityLabel="Close"
              >
                <X size={18} color={colors.muted} />
              </Pressable>
            </View>
          </View>

          {/* Tab bar */}
          <View style={[styles.tabsWrap, { borderBottomColor: colors.border }]}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabsRow}
            >
              {TABS.map((t) => {
                const active = tab === t.key;
                const Icon = t.Icon;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => switchTab(t.key)}
                    style={({ pressed }) => [
                      styles.tabChip,
                      {
                        backgroundColor: active
                          ? colors.brand
                          : colors.surfaceMuted,
                        borderColor: active ? colors.brand : colors.border,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                    accessibilityLabel={t.labelEn}
                  >
                    <Icon size={14} color={active ? "#FFFFFF" : colors.muted} />
                    <Text
                      style={[
                        styles.tabChipText,
                        { color: active ? "#FFFFFF" : colors.text },
                      ]}
                      numberOfLines={1}
                    >
                      {t.labelEn}
                    </Text>
                    {t.key === "mentions" && selectedCount > 0 ? (
                      <View
                        style={[
                          styles.tabBadge,
                          {
                            backgroundColor: active ? "#FFFFFF" : colors.brand,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.tabBadgeText,
                            { color: active ? colors.brand : "#FFFFFF" },
                          ]}
                        >
                          {selectedCount}
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Body */}
          <ScrollView
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* ==================== MENTIONS ==================== */}
            {tab === "mentions" ? (
              <>
                <View
                  style={[
                    styles.searchBox,
                    {
                      backgroundColor: colors.inputBg || colors.bg,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {searching ? (
                    <ActivityIndicator size="small" color={colors.brand} />
                  ) : (
                    <Search size={16} color={colors.muted} />
                  )}
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search players, teams, academies..."
                    placeholderTextColor={colors.muted}
                    autoCorrect={false}
                    autoCapitalize="none"
                    returnKeyType="search"
                    style={[styles.searchInput, { color: colors.text }]}
                  />
                  {query.length > 0 ? (
                    <Pressable onPress={() => setQuery("")} hitSlop={8}>
                      <X size={14} color={colors.muted} />
                    </Pressable>
                  ) : null}
                </View>

                {onToggleShowMentionedPeople ? (
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      onToggleShowMentionedPeople(!showMentionedPeople);
                    }}
                    style={[
                      styles.privacyRow,
                      {
                        backgroundColor: colors.surfaceMuted,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.privacyIcon,
                        {
                          backgroundColor: colors.brandSoft,
                        },
                      ]}
                    >
                      {showMentionedPeople ? (
                        <Eye size={16} color={colors.brand} />
                      ) : (
                        <EyeOff size={16} color={colors.brand} />
                      )}
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        style={[styles.privacyTitle, { color: colors.text }]}
                        numberOfLines={2}
                      >
                        Show Mentioned People to Others
                      </Text>
                      <Text
                        style={[styles.privacySub, { color: colors.muted }]}
                        numberOfLines={2}
                      >
                        Teams, Academies & Tournaments stay visible
                      </Text>
                    </View>
                    <Switch
                      value={showMentionedPeople}
                      onValueChange={onToggleShowMentionedPeople}
                      trackColor={{
                        false: isDark ? "#334155" : "#CBD5E1",
                        true: colors.brand,
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </Pressable>
                ) : null}

                {isMultiSelect && selectedCount > 0 ? (
                  <View style={styles.selectedSection}>
                    <View style={styles.selectedHeader}>
                      <Text
                        style={[styles.sectionLabel, { color: colors.muted }]}
                      >
                        Mentioned ({selectedCount})
                      </Text>
                      <Pressable
                        onPress={() => {
                          triggerLightHaptic();
                          (selectedMentions || []).forEach((m) =>
                            onRemoveMention?.(m.entityType, m.entityId),
                          );
                        }}
                        hitSlop={8}
                      >
                        <Text
                          style={[styles.clearAllText, { color: colors.brand }]}
                        >
                          Clear all
                        </Text>
                      </Pressable>
                    </View>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 6, paddingVertical: 2 }}
                    >
                      {(selectedMentions || []).map((m) => (
                        <Pressable
                          key={`sel-${m.entityType}:${m.entityId}`}
                          onPress={() => {
                            triggerLightHaptic();
                            onRemoveMention?.(m.entityType, m.entityId);
                          }}
                          style={({ pressed }) => [
                            styles.selectedChip,
                            {
                              backgroundColor: colors.brandSoft,
                              borderColor: colors.brandBorder || colors.brand,
                              opacity: pressed ? 0.75 : 1,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.selectedChipText,
                              { color: colors.brand },
                            ]}
                            numberOfLines={1}
                          >
                            @{m.username || m.name}
                          </Text>
                          <X size={12} color={colors.brand} strokeWidth={2.4} />
                        </Pressable>
                      ))}
                    </ScrollView>
                  </View>
                ) : null}

                {searching && results.length === 0 ? (
                  <View style={styles.centerState}>
                    <ActivityIndicator size="small" color={colors.brand} />
                  </View>
                ) : results.length === 0 ? (
                  <View style={styles.centerState}>
                    <View
                      style={[
                        styles.emptyIconWrap,
                        { backgroundColor: colors.surfaceMuted },
                      ]}
                    >
                      <Search size={22} color={colors.muted} />
                    </View>
                    <Text style={[styles.emptyTitle, { color: colors.text }]}>
                      No matches found
                    </Text>
                    <Text style={[styles.emptySub, { color: colors.muted }]}>
                      Try a different name or username
                    </Text>
                  </View>
                ) : (
                  <View style={styles.resultsList}>
                    {results.map((r) => {
                      const isSelected =
                        isMultiSelect &&
                        (selectedMentions || []).some(
                          (m) =>
                            m.entityType === r.entityType &&
                            m.entityId === r.entityId,
                        );
                      return (
                        <Pressable
                          key={r.key}
                          onPress={() => {
                            triggerLightHaptic();
                            if (isSelected && onRemoveMention) {
                              onRemoveMention(r.entityType, r.entityId);
                              return;
                            }
                            onAddMention({
                              entityType: r.entityType,
                              entityId: r.entityId,
                              name: r.name,
                              username: r.username,
                              avatarUrl: r.avatarUrl,
                              sportType: r.sportType,
                              isVerified: r.isVerified,
                            });
                            if (!isMultiSelect) {
                              onClose();
                            }
                          }}
                          style={({ pressed }) => [
                            styles.resultRow,
                            {
                              backgroundColor: isSelected
                                ? colors.brandSoft
                                : colors.bg,
                              borderColor: isSelected
                                ? colors.brand
                                : colors.border,
                              opacity: pressed ? 0.8 : 1,
                            },
                          ]}
                        >
                          <TeamAvatar
                            name={r.name}
                            logoUrl={r.avatarUrl}
                            size={40}
                          />
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                gap: 5,
                              }}
                            >
                              <Text
                                style={[
                                  styles.resultTitle,
                                  { color: colors.text },
                                ]}
                                numberOfLines={1}
                              >
                                {r.name}
                              </Text>
                              {r.isVerified ? (
                                <BadgeCheck size={14} color={colors.brand} />
                              ) : null}
                            </View>
                            <Text
                              style={[
                                styles.resultSub,
                                { color: colors.muted },
                              ]}
                              numberOfLines={1}
                            >
                              {r.subtitle || r.entityType.toUpperCase()}
                            </Text>
                          </View>
                          {isMultiSelect ? (
                            <View
                              style={[
                                styles.checkBox,
                                {
                                  backgroundColor: isSelected
                                    ? colors.brand
                                    : "transparent",
                                  borderColor: isSelected
                                    ? colors.brand
                                    : colors.border,
                                },
                              ]}
                            >
                              {isSelected ? (
                                <Check
                                  size={14}
                                  color="#FFFFFF"
                                  strokeWidth={3}
                                />
                              ) : null}
                            </View>
                          ) : (
                            <ChevronRight size={16} color={colors.muted} />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                {isMultiSelect && selectedCount > 0 ? (
                  <Pressable
                    onPress={dismissWithSlide}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      {
                        backgroundColor: colors.brand,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Check size={16} color="#FFFFFF" strokeWidth={2.6} />
                    <Text style={styles.primaryBtnText}>
                      Done ({selectedCount} mentioned)
                    </Text>
                  </Pressable>
                ) : null}
              </>
            ) : null}

            {/* ==================== POLL ==================== */}
            {tab === "poll" ? (
              <View style={{ gap: 14 }}>
                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: colors.muted }]}>
                    Question
                  </Text>
                  <TextInput
                    value={pollQuestion}
                    onChangeText={setPollQuestion}
                    placeholder="Who wins tonight?"
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.input,
                      {
                        color: colors.text,
                        borderColor: colors.border,
                        backgroundColor: colors.inputBg || colors.bg,
                      },
                    ]}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: colors.muted }]}>
                    Option 1
                  </Text>
                  <TextInput
                    value={pollOptA}
                    onChangeText={setPollOptA}
                    placeholder="Team A"
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.input,
                      {
                        color: colors.text,
                        borderColor: colors.border,
                        backgroundColor: colors.inputBg || colors.bg,
                      },
                    ]}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: colors.muted }]}>
                    Option 2
                  </Text>
                  <TextInput
                    value={pollOptB}
                    onChangeText={setPollOptB}
                    placeholder="Team B"
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.input,
                      {
                        color: colors.text,
                        borderColor: colors.border,
                        backgroundColor: colors.inputBg || colors.bg,
                      },
                    ]}
                  />
                </View>

                <Pressable
                  disabled={
                    !pollQuestion.trim() || !pollOptA.trim() || !pollOptB.trim()
                  }
                  onPress={handleAddPoll}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    {
                      backgroundColor: colors.brand,
                      opacity:
                        pollQuestion.trim() &&
                        pollOptA.trim() &&
                        pollOptB.trim()
                          ? pressed
                            ? 0.85
                            : 1
                          : 0.45,
                    },
                  ]}
                >
                  <BarChart3 size={16} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Add Poll Sticker</Text>
                </Pressable>
              </View>
            ) : null}

            {/* ==================== QUESTION ==================== */}
            {tab === "question" ? (
              <View style={{ gap: 14 }}>
                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: colors.muted }]}>
                    Your question
                  </Text>
                  <TextInput
                    value={askPrompt}
                    onChangeText={setAskPrompt}
                    placeholder="Ask viewers anything..."
                    placeholderTextColor={colors.muted}
                    multiline
                    style={[
                      styles.input,
                      styles.textarea,
                      {
                        color: colors.text,
                        borderColor: colors.border,
                        backgroundColor: colors.inputBg || colors.bg,
                      },
                    ]}
                  />
                </View>

                <Pressable
                  disabled={!askPrompt.trim()}
                  onPress={handleAddQuestion}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    {
                      backgroundColor: colors.brand,
                      opacity: askPrompt.trim() ? (pressed ? 0.85 : 1) : 0.45,
                    },
                  ]}
                >
                  <HelpCircle size={16} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Add Question Box</Text>
                </Pressable>
              </View>
            ) : null}

            {/* ==================== LIVE SCORES ==================== */}
            {tab === "scores" ? (
              loadingMatches ? (
                <View style={styles.centerState}>
                  <ActivityIndicator size="small" color={colors.brand} />
                </View>
              ) : liveMatches.length === 0 ? (
                <View style={styles.centerState}>
                  <View
                    style={[
                      styles.emptyIconWrap,
                      { backgroundColor: colors.surfaceMuted },
                    ]}
                  >
                    <Trophy size={22} color={colors.muted} />
                  </View>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>
                    No live matches
                  </Text>
                  <Text style={[styles.emptySub, { color: colors.muted }]}>
                    Check back when matches start
                  </Text>
                </View>
              ) : (
                <View style={styles.resultsList}>
                  {liveMatches.map((m) => (
                    <Pressable
                      key={m.id}
                      onPress={() => {
                        triggerLightHaptic();
                        onAddSticker({
                          id: `stk_score_${m.id}_${Date.now()}`,
                          type: "live_score",
                          label: `🏏 ${m.scoreLine}`,
                          meta: { streamId: m.id, title: m.title },
                        });
                        onClose();
                      }}
                      style={({ pressed }) => [
                        styles.scoreRow,
                        {
                          backgroundColor: colors.bg,
                          borderColor: colors.border,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.liveBadge,
                          { backgroundColor: `${live}18` },
                        ]}
                      >
                        <View
                          style={[styles.liveDot, { backgroundColor: live }]}
                        />
                        <Text style={[styles.liveBadgeText, { color: live }]}>
                          LIVE
                        </Text>
                      </View>
                      <Text
                        style={[styles.scoreLine, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {m.scoreLine}
                      </Text>
                      <Text
                        style={[styles.scoreSub, { color: colors.muted }]}
                        numberOfLines={1}
                      >
                        {m.subtitle}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )
            ) : null}

            {/* ==================== EMOJI ==================== */}
            {tab === "emoji" ? (
              <>
                <Text style={[styles.sectionLabel, { color: colors.muted }]}>
                  Quick reactions
                </Text>
                <View style={styles.emojiGrid}>
                  {QUICK_EMOJIS.map((em) => (
                    <Pressable
                      key={em}
                      onPress={() => {
                        triggerLightHaptic();
                        onAddSticker({
                          id: `stk_em_${Date.now()}_${Math.random()
                            .toString(36)
                            .slice(2, 5)}`,
                          type: "emoji",
                          label: em,
                        });
                        onClose();
                      }}
                      style={({ pressed }) => [
                        styles.emojiCell,
                        {
                          backgroundColor: colors.surfaceMuted,
                          borderColor: colors.border,
                          opacity: pressed ? 0.7 : 1,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 30 }}>{em}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}
            {/* ==================== SPORTS ECOSYSTEM STICKERS ==================== */}
            {tab === "stats" || tab === "spotlight" || tab === "moments" ? (
              <HuddleSportsStickersPanel
                mode={tab}
                onSelect={(payload) => {
                  onAddSticker({
                    id: `stk_${payload.kind}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                    type: payload.kind === "player_stats" ? "stats" : payload.kind === "academy_spotlight" ? "academy" : "achievement",
                    label: payload.title,
                    subtitle: payload.subtitle,
                  } as HuddleStickerItem);
                  onClose();
                }}
              />
            ) : null}
          </ScrollView>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    overflow: "hidden",
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 46,
    height: 5,
    borderRadius: 3,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  title: {
    fontSize: 16.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  sub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  /* Tabs */
  tabsWrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabsRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  tabChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabChipText: {
    fontSize: 12.5,
    fontWeight: "700",
    letterSpacing: 0.1,
  },
  tabBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },

  body: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
    gap: 12,
  },

  /* Search */
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 12,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },

  /* Privacy row */
  privacyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  privacyIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  privacyTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  privacySub: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },

  /* Selected */
  selectedSection: {
    gap: 8,
  },
  selectedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  clearAllText: {
    fontSize: 11.5,
    fontWeight: "700",
  },
  selectedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  selectedChipText: {
    fontSize: 12,
    fontWeight: "700",
    maxWidth: 130,
  },

  /* Results list */
  resultsList: {
    gap: 8,
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 10,
    paddingRight: 12,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  resultTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  resultSub: {
    fontSize: 12,
    marginTop: 1,
  },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  /* Score row */
  scoreRow: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 6,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveBadgeText: {
    fontSize: 9.5,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  scoreLine: {
    fontSize: 14.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  scoreSub: {
    fontSize: 12,
    marginTop: 1,
  },

  /* Emoji grid */
  emojiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "space-between",
  },
  emojiCell: {
    width: "22%",
    aspectRatio: 1,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  /* Form */
  field: {
    gap: 7,
  },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  textarea: {
    minHeight: 84,
    textAlignVertical: "top",
    lineHeight: 20,
  },

  /* Primary button */
  primaryBtn: {
    height: 50,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 14.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },

  /* Center empty state */
  centerState: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 8,
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: "700",
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: "center",
    paddingHorizontal: 24,
    lineHeight: 18,
  },
});

import { useCallback, useEffect, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { ChevronLeft, ChevronRight, Plus, Trash2, X } from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  communityApi,
  type StoryHighlightItem,
} from "../../services/communityApi";
import { triggerLightHaptic } from "../../utils/haptics";

export function StoryHighlightsRow({
  userId,
  isOwner = false,
  onAddNew,
  refreshKey = 0,
}: {
  userId: string;
  isOwner?: boolean;
  onAddNew?: () => void;
  refreshKey?: number;
}) {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const [highlights, setHighlights] = useState<StoryHighlightItem[]>([]);
  const [active, setActive] = useState<StoryHighlightItem | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const list = await communityApi.listStoryHighlights(userId);
      setHighlights(list);
    } catch {
      setHighlights([]);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  if (!isOwner && highlights.length === 0) return null;

  const activeItems = active?.items || [];
  const current = activeItems[slideIdx] || null;

  const handleDelete = async (id: string) => {
    if (deleting) return;
    setDeleting(true);
    try {
      await communityApi.deleteStoryHighlight(id);
      setHighlights((prev) => prev.filter((h) => h.id !== id));
      if (active?.id === id) setActive(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {isOwner && onAddNew ? (
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              onAddNew();
            }}
            style={styles.item}
          >
            <View
              style={[
                styles.ring,
                styles.addRing,
                { borderColor: colors.borderStrong || colors.border },
              ]}
            >
              <Plus size={22} color={colors.text} />
            </View>
            <Text style={[styles.label, { color: colors.text }]} numberOfLines={1}>
              {tr("New", "नया")}
            </Text>
          </Pressable>
        ) : null}

        {highlights.map((hl) => (
          <Pressable
            key={hl.id}
            onPress={() => {
              triggerLightHaptic();
              setActive(hl);
              setSlideIdx(0);
            }}
            style={styles.item}
          >
            <View
              style={[
                styles.ring,
                {
                  borderColor: isDark ? "rgba(255,255,255,0.32)" : colors.borderStrong || colors.border,
                },
              ]}
            >
              {hl.coverUrl ? (
                <Image source={{ uri: hl.coverUrl }} style={styles.avatarImg} />
              ) : (
                <View style={[styles.avatarFallback, { backgroundColor: colors.brand }]}>
                  <Text style={styles.fallbackChar}>
                    {hl.title.slice(0, 1).toUpperCase() || "H"}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.label, { color: colors.text }]} numberOfLines={1}>
              {hl.title}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <Modal
        visible={Boolean(active)}
        transparent
        animationType="fade"
        onRequestClose={() => setActive(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.viewerHeader}>
            <View style={styles.progressRow}>
              {activeItems.map((it, idx) => (
                <View key={it.id} style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: idx <= slideIdx ? "100%" : "0%",
                        backgroundColor: colors.brand,
                      },
                    ]}
                  />
                </View>
              ))}
            </View>
            <View style={styles.viewerTitleRow}>
              <Text style={styles.viewerTitle} numberOfLines={1}>
                {active?.title || ""}
              </Text>
              <View style={styles.headerActions}>
                {isOwner && active ? (
                  <Pressable
                    onPress={() => void handleDelete(active.id)}
                    disabled={deleting}
                    hitSlop={10}
                    style={styles.iconBtn}
                  >
                    <Trash2 size={18} color="#FB7185" />
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => setActive(null)}
                  hitSlop={10}
                  style={styles.iconBtn}
                >
                  <X size={22} color="#FFFFFF" />
                </Pressable>
              </View>
            </View>
          </View>

          <View style={styles.viewerBody}>
            {current ? (
              current.mediaType === "image" && current.mediaUrl ? (
                <Image
                  source={{ uri: current.mediaUrl }}
                  style={styles.viewerMedia}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.textSlide}>
                  <Text style={styles.textSlideCopy}>
                    {current.textCard?.text || current.caption || active?.title || ""}
                  </Text>
                </View>
              )
            ) : (
              <Text style={styles.emptyText}>
                {tr("No slides in this highlight.", "इस हाइलाइट में कोई स्टोरी नहीं।")}
              </Text>
            )}

            {activeItems.length > 1 ? (
              <>
                <Pressable
                  disabled={slideIdx === 0}
                  onPress={() => setSlideIdx((i) => Math.max(0, i - 1))}
                  style={[styles.navBtn, styles.navLeft, slideIdx === 0 && { opacity: 0.3 }]}
                >
                  <ChevronLeft size={24} color="#FFFFFF" />
                </Pressable>
                <Pressable
                  disabled={slideIdx >= activeItems.length - 1}
                  onPress={() => setSlideIdx((i) => Math.min(activeItems.length - 1, i + 1))}
                  style={[
                    styles.navBtn,
                    styles.navRight,
                    slideIdx >= activeItems.length - 1 && { opacity: 0.3 },
                  ]}
                >
                  <ChevronRight size={24} color="#FFFFFF" />
                </Pressable>
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 12,
  },
  item: {
    width: 66,
    alignItems: "center",
  },
  ring: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    padding: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  addRing: {
    borderStyle: "dashed",
  },
  avatarImg: {
    width: "100%",
    height: "100%",
    borderRadius: 26,
  },
  avatarFallback: {
    width: "100%",
    height: "100%",
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  fallbackChar: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  label: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
    width: "100%",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "#000000",
    paddingTop: 46,
    paddingBottom: 24,
  },
  viewerHeader: {
    paddingHorizontal: 14,
    gap: 10,
  },
  progressRow: {
    flexDirection: "row",
    gap: 4,
  },
  progressTrack: {
    flex: 1,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.28)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
  },
  viewerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  viewerTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    flex: 1,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    padding: 6,
  },
  viewerBody: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  viewerMedia: {
    width: "100%",
    height: "100%",
  },
  textSlide: {
    padding: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  textSlideCopy: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
    lineHeight: 30,
  },
  emptyText: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 13,
  },
  navBtn: {
    position: "absolute",
    top: "45%",
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  navLeft: {
    left: 12,
  },
  navRight: {
    right: 12,
  },
});

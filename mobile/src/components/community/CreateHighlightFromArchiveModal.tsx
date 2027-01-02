import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Archive,
  Check,
  Clapperboard,
  Trash2,
  X,
} from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { extractApiError, resolveApiMediaUrl } from "../../api/client";
import {
  communityApi,
  type HuddleArchiveItem,
} from "../../services/communityApi";
import { triggerLightHaptic } from "../../utils/haptics";

const SCREEN_WIDTH = Dimensions.get("window").width;
const TILE_GAP = 4;
const TILE_SIZE = Math.floor((SCREEN_WIDTH - 24 - TILE_GAP * 2) / 3);

export function CreateHighlightFromArchiveModal({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();

  const [items, setItems] = useState<HuddleArchiveItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadArchive = useCallback(async () => {
    setLoading(true);
    try {
      const list = await communityApi.listHuddleArchive();
      setItems(list);
    } catch (err) {
      setItems([]);
      showToast(
        extractApiError(
          err,
          tr("Could not load story archive.", "आर्काइव लोड नहीं हो सका।"),
        ),
        "err",
        3000,
      );
    } finally {
      setLoading(false);
    }
  }, [showToast, tr]);

  useEffect(() => {
    if (visible) {
      setSelectedIds([]);
      setTitle("");
      void loadArchive();
    }
  }, [visible, loadArchive]);

  const toggleSelect = (id: string) => {
    triggerLightHaptic();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleSave = async () => {
    if (selectedIds.length === 0) {
      showToast(
        tr(
          "Select at least one archived story.",
          "कम से कम एक आर्काइव स्टोरी चुनें।",
        ),
        "err",
        2500,
      );
      return;
    }
    const cleanTitle = title.trim() || tr("Highlight", "हाइलाइट");
    setSaving(true);
    try {
      const firstSelected = items.find((it) => it.id === selectedIds[0]);
      const coverUrl =
        firstSelected?.thumbnailUrl ||
        (firstSelected?.mediaType === "image" ? firstSelected.mediaUrl : "") ||
        undefined;
      await communityApi.createStoryHighlight({
        title: cleanTitle,
        huddleIds: selectedIds,
        coverUrl,
      });
      showToast(
        tr("Highlight added to profile!", "हाइलाइट प्रोफ़ाइल में जुड़ गया!"),
        "ok",
        2400,
      );
      onCreated();
      onClose();
    } catch (err) {
      showToast(
        extractApiError(
          err,
          tr("Could not create highlight.", "हाइलाइट नहीं बन सका।"),
        ),
        "err",
        3200,
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = (item: HuddleArchiveItem) => {
    triggerLightHaptic();
    Alert.alert(
      tr("Delete Permanently?", "स्थायी रूप से हटाएं?"),
      tr(
        "This story will be permanently deleted from your archive and cannot be recovered.",
        "यह स्टोरी आपके आर्काइव से स्थायी रूप से हट जाएगी और वापस नहीं मिलेगी।",
      ),
      [
        { text: tr("Cancel", "रद्द करें"), style: "cancel" },
        {
          text: tr("Delete", "हटाएं"),
          style: "destructive",
          onPress: () => {
            void (async () => {
              setDeletingId(item.id);
              try {
                await communityApi.deleteHuddle(item.id);
                setItems((prev) => prev.filter((x) => x.id !== item.id));
                setSelectedIds((prev) => prev.filter((x) => x !== item.id));
                showToast(
                  tr("Story deleted permanently.", "स्टोरी स्थायी रूप से हट गई।"),
                  "ok",
                  2400,
                );
              } catch (err) {
                showToast(
                  extractApiError(
                    err,
                    tr("Could not delete story.", "स्टोरी हटाई नहीं जा सकी।"),
                  ),
                  "err",
                  3000,
                );
              } finally {
                setDeletingId(null);
              }
            })();
          },
        },
      ],
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.root, { backgroundColor: colors.bg }]}
        edges={["top", "bottom"]}
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            {
              borderBottomColor: isDark
                ? "rgba(255,255,255,0.08)"
                : colors.border,
            },
          ]}
        >
          <Pressable onPress={onClose} hitSlop={10} style={styles.headerBtn}>
            <X size={22} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {tr("New Highlight", "नया हाइलाइट")}
          </Text>
          <Pressable
            disabled={saving || selectedIds.length === 0}
            onPress={() => void handleSave()}
            style={[
              styles.saveBtn,
              {
                backgroundColor:
                  selectedIds.length > 0 ? colors.brand : colors.surfaceMuted,
                opacity: saving ? 0.65 : 1,
              },
            ]}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text
                style={[
                  styles.saveBtnText,
                  { color: selectedIds.length > 0 ? "#FFFFFF" : colors.muted },
                ]}
              >
                {tr("Add", "जोड़ें")}
              </Text>
            )}
          </Pressable>
        </View>

        {/* Highlight Title Input */}
        <View
          style={[
            styles.titleBox,
            {
              borderBottomColor: isDark
                ? "rgba(255,255,255,0.08)"
                : colors.border,
            },
          ]}
        >
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={tr(
              "Highlight name (e.g. Finals, Training)...",
              "हाइलाइट का नाम लिखें...",
            )}
            placeholderTextColor={colors.muted}
            maxLength={32}
            style={[
              styles.titleInput,
              {
                color: colors.text,
                backgroundColor: isDark
                  ? "rgba(255,255,255,0.06)"
                  : colors.surfaceMuted,
                borderColor: colors.border,
              },
            ]}
          />
          <Text style={[styles.selectedHint, { color: colors.muted }]}>
            {selectedIds.length > 0
              ? tr(
                  `${selectedIds.length} selected from archive`,
                  `आर्काइव से ${selectedIds.length} चुनी गईं`,
                )
              : tr(
                  "Select stories from your archive below",
                  "नीचे आर्काइव से स्टोरी चुनें",
                )}
          </Text>
        </View>

        {/* Archive Grid */}
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={colors.brand} />
          </View>
        ) : items.length === 0 ? (
          <View style={styles.center}>
            <Archive size={34} color={colors.muted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {tr("No archived stories yet", "अभी कोई आर्काइव स्टोरी नहीं है")}
            </Text>
            <Text style={[styles.emptySub, { color: colors.muted }]}>
              {tr(
                "Stories automatically move to archive after 24 hours so you can add them here.",
                "24 घंटे बाद आपकी स्टोरी अपने आप आर्काइव में आ जाती हैं।",
              )}
            </Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.grid}>
            {items.map((it) => {
              const selIdx = selectedIds.indexOf(it.id);
              const isSelected = selIdx >= 0;
              const imgUri =
                resolveApiMediaUrl(it.thumbnailUrl || it.mediaUrl) ||
                it.thumbnailUrl ||
                it.mediaUrl;
              const isDeleting = deletingId === it.id;

              return (
                <Pressable
                  key={it.id}
                  onPress={() => toggleSelect(it.id)}
                  style={[
                    styles.tile,
                    {
                      backgroundColor: isDark ? "#1E293B" : colors.surfaceMuted,
                      borderColor: isSelected ? colors.brand : "transparent",
                      borderWidth: isSelected ? 2.5 : 0,
                    },
                  ]}
                >
                  {it.mediaType === "text" ? (
                    <View
                      style={[
                        styles.textFill,
                        { backgroundColor: "#EA580C" },
                      ]}
                    >
                      <Text style={styles.textCopy} numberOfLines={4}>
                        {it.textCard?.text || it.caption || "Story"}
                      </Text>
                    </View>
                  ) : imgUri ? (
                    <Image
                      source={{ uri: imgUri }}
                      style={styles.img}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={[styles.textFill, { backgroundColor: "#1E293B" }]}
                    />
                  )}

                  {it.mediaType === "video" ? (
                    <View style={styles.videoBadge}>
                      <Clapperboard size={12} color="#FFFFFF" />
                    </View>
                  ) : null}

                  {/* Permanent Delete Button */}
                  <Pressable
                    disabled={isDeleting}
                    onPress={(e) => {
                      e.stopPropagation();
                      handleConfirmDelete(it);
                    }}
                    hitSlop={6}
                    style={styles.trashBtn}
                    accessibilityLabel={tr(
                      "Delete permanently",
                      "स्थायी रूप से हटाएं",
                    )}
                  >
                    {isDeleting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Trash2 size={12} color="#FFFFFF" />
                    )}
                  </Pressable>

                  {/* Select Checkmark */}
                  <View
                    style={[
                      styles.selectCircle,
                      isSelected
                        ? { backgroundColor: colors.brand, borderColor: "#FFFFFF" }
                        : {
                            backgroundColor: "rgba(0,0,0,0.42)",
                            borderColor: "rgba(255,255,255,0.85)",
                          },
                    ]}
                  >
                    {isSelected ? (
                      <Check size={12} color="#FFFFFF" strokeWidth={3} />
                    ) : null}
                  </View>

                  <View style={styles.metaBar}>
                    <Text style={styles.metaText} numberOfLines={1}>
                      {it.viewsCount} {tr("views", "व्यूज़")}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: "800",
  },
  saveBtn: {
    minWidth: 64,
    height: 34,
    borderRadius: 9,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: {
    fontSize: 13.5,
    fontWeight: "800",
  },
  titleBox: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleInput: {
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: "600",
  },
  selectedHint: {
    fontSize: 12,
    fontWeight: "600",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    marginTop: 4,
  },
  emptySub: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 12,
    gap: TILE_GAP,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE * 1.38,
    borderRadius: 10,
    overflow: "hidden",
    position: "relative",
  },
  img: {
    width: "100%",
    height: "100%",
  },
  textFill: {
    flex: 1,
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  textCopy: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
  },
  selectCircle: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  trashBtn: {
    position: "absolute",
    top: 7,
    left: 7,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(220,38,38,0.82)",
    alignItems: "center",
    justifyContent: "center",
  },
  videoBadge: {
    position: "absolute",
    bottom: 24,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.52)",
    alignItems: "center",
    justifyContent: "center",
  },
  metaBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.54)",
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  metaText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
});

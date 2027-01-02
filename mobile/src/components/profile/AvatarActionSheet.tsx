import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { CirclePlay, Image as ImageIcon, X } from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { triggerLightHaptic } from "../../utils/haptics";

export function AvatarActionSheet({
  visible,
  displayName,
  hasProfilePhoto,
  onClose,
  onViewPhoto,
  onViewHuddle,
}: {
  visible: boolean;
  displayName: string;
  hasProfilePhoto: boolean;
  onClose: () => void;
  onViewPhoto: () => void;
  onViewHuddle: () => void;
}) {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? "#111827" : colors.surface,
              borderColor: isDark ? "rgba(255,255,255,0.10)" : colors.border,
            },
          ]}
          onPress={() => {}}
        >
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <Text
              style={[styles.title, { color: colors.text }]}
              numberOfLines={1}
            >
              {displayName}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>

          {hasProfilePhoto ? (
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                onClose();
                onViewPhoto();
              }}
              style={({ pressed }) => [
                styles.row,
                {
                  borderBottomColor: isDark
                    ? "rgba(255,255,255,0.08)"
                    : colors.border,
                },
                pressed && { opacity: 0.72 },
              ]}
            >
              <View
                style={[
                  styles.iconBadge,
                  {
                    backgroundColor: isDark
                      ? "rgba(56,189,248,0.14)"
                      : "rgba(14,165,233,0.10)",
                  },
                ]}
              >
                <ImageIcon size={18} color="#38BDF8" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  {tr("View Profile Picture", "प्रोफ़ाइल फ़ोटो देखें")}
                </Text>
                <Text style={[styles.rowSub, { color: colors.muted }]}>
                  {tr("Open full screen", "फुल स्क्रीन में खोलें")}
                </Text>
              </View>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => {
              triggerLightHaptic();
              onClose();
              onViewHuddle();
            }}
            style={({ pressed }) => [
              styles.row,
              { borderBottomWidth: 0 },
              pressed && { opacity: 0.72 },
            ]}
          >
            <View
              style={[
                styles.iconBadge,
                {
                  backgroundColor: isDark
                    ? "rgba(249,115,22,0.16)"
                    : "rgba(249,115,22,0.12)",
                },
              ]}
            >
              <CirclePlay size={18} color="#F97316" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {tr("View Huddle", "हडल देखें")}
              </Text>
              <Text style={[styles.rowSub, { color: colors.muted }]}>
                {tr("Watch active 24h story", "सक्रिय 24 घंटे की स्टोरी देखें")}
              </Text>
            </View>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.58)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(148,163,184,0.45)",
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    flex: 1,
    marginRight: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  rowSub: {
    fontSize: 12,
    marginTop: 1,
  },
});

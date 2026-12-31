import { useState } from "react";
import { Modal, Pressable, Share, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import Svg, {
  Defs,
  LinearGradient,
  Rect,
  Stop,
  Polygon,
} from "react-native-svg";
import {
  Check,
  Copy,
  MapPin,
  Share2,
  Shield,
  Trophy,
  Users,
  X,
} from "lucide-react-native";
import { TeamAvatar } from "../home/TeamAvatar";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { triggerLightHaptic, triggerSuccessHaptic } from "../../utils/haptics";

export interface TeamShareCardModalProps {
  visible: boolean;
  team: {
    id: string;
    name: string;
    shortName?: string;
    logoUrl?: string;
    sportType?: string;
    city?: string;
    captainName?: string;
    playerCount?: number;
  } | null;
  record?: { played: number; won: number; lost: number; drawn: number };
  onClose: () => void;
}

export function TeamShareCardModal({
  visible,
  team,
  record,
  onClose,
}: TeamShareCardModalProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!team) return null;

  const shareUrl = `https://maidanlive.app/teams/${encodeURIComponent(
    team.id,
  )}`;
  const hasRecord = record && record.played > 0;

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(shareUrl);
      triggerSuccessHaptic();
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleShare = async () => {
    triggerLightHaptic();
    try {
      await Share.share({
        title: team.name,
        message: [
          `${team.name}${team.sportType ? ` · ${team.sportType}` : ""}${
            team.city ? ` (${team.city})` : ""
          }`,
          hasRecord
            ? `Record: ${record!.played}M · ${record!.won}W · ${record!.lost}L${
                record!.drawn > 0 ? ` · ${record!.drawn}D` : ""
              }`
            : "Follow this squad on MaidanLive",
          shareUrl,
        ].join("\n"),
      });
    } catch {
      // Dismissed
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        style={[
          styles.backdrop,
          { backgroundColor: colors.overlay || "rgba(2,6,23,0.72)" },
        ]}
        onPress={onClose}
      >
        <Pressable
          onPress={() => {}}
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong || colors.border,
            },
          ]}
        >
          {/* Top accent strip */}
          <View
            style={[styles.accentStrip, { backgroundColor: colors.brand }]}
          />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.eyebrowRow}>
              <View
                style={[
                  styles.eyebrowIcon,
                  { backgroundColor: colors.brandSoft },
                ]}
              >
                <Shield size={13} color={colors.brand} strokeWidth={2.4} />
              </View>
              <Text style={[styles.eyebrow, { color: colors.brand }]}>
                {tr("OFFICIAL TEAM CARD", "आधिकारिक टीम कार्ड")}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: colors.surfaceMuted },
              ]}
              hitSlop={10}
              accessibilityLabel="Close team card"
            >
              <X size={17} color={colors.muted} />
            </Pressable>
          </View>

          {/* Poster */}
          <View style={styles.poster}>
            {/* Gradient background */}
            <Svg
              style={StyleSheet.absoluteFill}
              viewBox="0 0 320 280"
              preserveAspectRatio="none"
            >
              <Defs>
                <LinearGradient id="teamPosterBg" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#0F1B34" stopOpacity="1" />
                  <Stop offset="60%" stopColor="#0B1221" stopOpacity="1" />
                  <Stop offset="100%" stopColor="#060A14" stopOpacity="1" />
                </LinearGradient>
                <LinearGradient
                  id="teamPosterGlow"
                  x1="0"
                  y1="1"
                  x2="0.5"
                  y2="0"
                >
                  <Stop
                    offset="0%"
                    stopColor={colors.brand}
                    stopOpacity="0.22"
                  />
                  <Stop
                    offset="100%"
                    stopColor={colors.brand}
                    stopOpacity="0"
                  />
                </LinearGradient>
              </Defs>
              <Rect
                x="0"
                y="0"
                width="320"
                height="280"
                fill="url(#teamPosterBg)"
              />
              <Polygon
                points="0,140 0,280 140,280"
                fill="url(#teamPosterGlow)"
              />
            </Svg>

            {/* Avatar with ring */}
            <View style={styles.avatarRing}>
              <TeamAvatar name={team.name} logoUrl={team.logoUrl} size={82} />
            </View>

            {/* Team name */}
            <Text
              style={styles.teamName}
              numberOfLines={2}
              adjustsFontSizeToFit
            >
              {team.name}
            </Text>

            {/* Meta row */}
            <View style={styles.metaRow}>
              {team.sportType ? (
                <Text style={styles.metaPill}>
                  {team.sportType.toUpperCase()}
                </Text>
              ) : null}
              {team.city ? (
                <View style={styles.inlineMeta}>
                  <MapPin size={12} color="#CBD5E1" />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {team.city}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Stats strip */}
            <View style={styles.statsStrip}>
              <View style={styles.statCell}>
                <View
                  style={[
                    styles.statIcon,
                    { backgroundColor: "rgba(255,138,61,0.16)" },
                  ]}
                >
                  <Users size={13} color="#FF8A3D" strokeWidth={2.2} />
                </View>
                <Text style={styles.statVal}>{team.playerCount ?? 0}</Text>
                <Text style={styles.statLbl}>{tr("Squad", "स्क्वाड")}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statCell}>
                <View
                  style={[
                    styles.statIcon,
                    { backgroundColor: "rgba(52,211,153,0.16)" },
                  ]}
                >
                  <Trophy size={13} color="#34D399" strokeWidth={2.2} />
                </View>
                <Text style={styles.statVal}>{record?.won ?? 0}</Text>
                <Text style={styles.statLbl}>{tr("Wins", "जीत")}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statCell}>
                <View
                  style={[
                    styles.statIcon,
                    { backgroundColor: "rgba(96,165,250,0.16)" },
                  ]}
                >
                  <Shield size={13} color="#60A5FA" strokeWidth={2.2} />
                </View>
                <Text style={styles.statVal}>{record?.played ?? 0}</Text>
                <Text style={styles.statLbl}>{tr("Matches", "मैच")}</Text>
              </View>
            </View>

            {/* Record summary */}
            {hasRecord ? (
              <View style={styles.recordRow}>
                <Text style={styles.recordText}>
                  {record!.won}W · {record!.lost}L
                  {record!.drawn > 0 ? ` · ${record!.drawn}D` : ""}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <Pressable
              onPress={() => void handleCopy()}
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  backgroundColor: copied
                    ? colors.emeraldSoft || "rgba(5,150,105,0.14)"
                    : colors.surfaceMuted,
                  borderColor: copied
                    ? colors.emerald || "#059669"
                    : colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
              accessibilityLabel="Copy team link"
            >
              {copied ? (
                <Check
                  size={15}
                  color={colors.emerald || "#059669"}
                  strokeWidth={2.6}
                />
              ) : (
                <Copy size={15} color={colors.text} strokeWidth={2.2} />
              )}
              <Text
                style={[
                  styles.secondaryText,
                  {
                    color: copied ? colors.emerald || "#059669" : colors.text,
                  },
                ]}
                numberOfLines={1}
              >
                {copied
                  ? tr("Copied!", "कॉपी हो गया!")
                  : tr("Copy Link", "लिंक कॉपी करें")}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void handleShare()}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: colors.brand,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
              accessibilityLabel="Share team card"
            >
              <Share2 size={15} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={styles.primaryText} numberOfLines={1}>
                {tr("Share Card", "कार्ड शेयर करें")}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 0,
    paddingBottom: 20,
    gap: 14,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.34,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 18,
  },

  /* Top accent */
  accentStrip: {
    height: 4,
    width: 64,
    borderRadius: 3,
    marginTop: 14,
    marginBottom: 2,
    alignSelf: "center",
  },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  eyebrowIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  /* Poster */
  poster: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,107,0,0.32)",
    padding: 20,
    paddingTop: 22,
    alignItems: "center",
    gap: 12,
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#0B1221",
  },
  avatarRing: {
    borderRadius: 44,
    padding: 4,
    backgroundColor: "rgba(255,107,0,0.18)",
    borderWidth: 1.5,
    borderColor: "rgba(255,107,0,0.55)",
    shadowColor: "#FF6B00",
    shadowOpacity: 0.32,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  teamName: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "900",
    textAlign: "center",
    letterSpacing: -0.3,
    lineHeight: 26,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  metaPill: {
    color: "#FF8A3D",
    fontSize: 10.5,
    fontWeight: "900",
    letterSpacing: 0.6,
    backgroundColor: "rgba(255,107,0,0.16)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
    overflow: "hidden",
  },
  inlineMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "600",
  },

  /* Stats strip */
  statsStrip: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  statCell: {
    alignItems: "center",
    gap: 4,
    flex: 1,
  },
  statIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  statDivider: {
    width: 1,
    height: 34,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  statVal: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  statLbl: {
    color: "#94A3B8",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  /* Record */
  recordRow: {
    marginTop: 2,
    paddingTop: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.12)",
  },
  recordText: {
    color: "#94A3B8",
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 0.5,
    fontVariant: ["tabular-nums"],
  },

  /* Actions */
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 13,
    borderWidth: 1,
    paddingVertical: 13,
  },
  secondaryText: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 13,
    paddingVertical: 13,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  primaryText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
});

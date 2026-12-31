import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Trophy } from "lucide-react-native";
import type { TournamentFixtureItem } from "../../services/tournamentsApi";
import { useTheme } from "../../context/ThemeContext";
import { TeamAvatar } from "../home/TeamAvatar";

export function TournamentBracket({
  fixtures,
}: {
  fixtures: TournamentFixtureItem[];
}) {
  const { colors, isDark } = useTheme();

  const rounds = useMemo(() => {
    const map = new Map<string, TournamentFixtureItem[]>();
    const sorted = [...fixtures].sort(
      (a, b) => Number(a.roundNumber || 0) - Number(b.roundNumber || 0),
    );
    for (const fx of sorted) {
      const key = (fx.roundName || "").trim() || `Round ${fx.roundNumber || 1}`;
      const list = map.get(key) || [];
      list.push(fx);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [fixtures]);

  const emerald = (colors as any).emerald || "#059669";
  const emeraldSoft =
    (colors as any).emeraldSoft ||
    (isDark ? "rgba(5,150,105,0.14)" : "#ECFDF5");
  const live = (colors as any).live || "#EF4444";
  const liveSoft =
    (colors as any).liveSoft || (isDark ? "rgba(239,68,68,0.14)" : "#FEF2F2");
  const muted = colors.muted;

  if (rounds.length === 0) {
    return (
      <View
        style={[
          styles.emptyBox,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View
          style={[styles.emptyIcon, { backgroundColor: colors.surfaceMuted }]}
        >
          <Trophy size={26} color={colors.muted} strokeWidth={2.2} />
        </View>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          No knockout bracket yet
        </Text>
        <Text style={[styles.emptySub, { color: colors.muted }]}>
          Bracket rounds appear here once fixtures are published by the
          organizer.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollRow}
    >
      {rounds.map(([roundTitle, list]) => (
        <View key={roundTitle} style={styles.roundCol}>
          {/* Round header */}
          <View
            style={[
              styles.roundHeader,
              {
                backgroundColor: colors.brandSoft,
                borderColor: colors.brandBorder || colors.brand,
              },
            ]}
          >
            <Text
              style={[styles.roundTitle, { color: colors.brand }]}
              numberOfLines={1}
            >
              {roundTitle.toUpperCase()}
            </Text>
            <View
              style={[styles.roundCountPill, { backgroundColor: colors.brand }]}
            >
              <Text style={styles.roundCountText}>{list.length}</Text>
            </View>
          </View>

          {/* Match cards */}
          <View style={styles.matchList}>
            {list.map((fx, idx) => {
              const aWon = Boolean(
                fx.winnerTeamName && fx.winnerTeamName === fx.teamAName,
              );
              const bWon = Boolean(
                fx.winnerTeamName && fx.winnerTeamName === fx.teamBName,
              );
              const isLive = fx.status === "LIVE";
              const isCompleted = fx.status === "COMPLETED";
              const isUpcoming =
                fx.status === "UPCOMING" || fx.status === "SCHEDULED";

              return (
                <View
                  key={fx.id || fx._id || `${roundTitle}-${idx}`}
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: isLive ? live : colors.border,
                      borderWidth: isLive ? 1.5 : 1,
                    },
                  ]}
                >
                  {/* Status row */}
                  <View style={styles.statusRow}>
                    <View
                      style={[
                        styles.statusPill,
                        {
                          backgroundColor: isLive
                            ? liveSoft
                            : isUpcoming
                            ? colors.surfaceMuted
                            : colors.surfaceMuted,
                        },
                      ]}
                    >
                      {isLive ? (
                        <View
                          style={[styles.liveDot, { backgroundColor: live }]}
                        />
                      ) : null}
                      <Text
                        style={[
                          styles.statusText,
                          {
                            color: isLive
                              ? live
                              : isUpcoming
                              ? colors.textBody
                              : muted,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {isLive
                          ? "LIVE"
                          : isCompleted
                          ? "COMPLETED"
                          : fx.status || "UPCOMING"}
                      </Text>
                    </View>
                    {fx.matchNumber ? (
                      <View
                        style={[
                          styles.matchNumPill,
                          { backgroundColor: colors.surfaceMuted },
                        ]}
                      >
                        <Text
                          style={[styles.matchNumText, { color: muted }]}
                          numberOfLines={1}
                        >
                          #{fx.matchNumber}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Team A */}
                  <View
                    style={[
                      styles.teamRow,
                      aWon && { backgroundColor: emeraldSoft },
                    ]}
                  >
                    <TeamAvatar
                      name={fx.teamAName || "TBD"}
                      logoUrl={(fx as any).teamALogo}
                      size={24}
                    />
                    <Text
                      style={[
                        styles.teamName,
                        { color: aWon ? emerald : colors.text },
                      ]}
                      numberOfLines={1}
                    >
                      {fx.teamAName || "TBD"}
                    </Text>
                    {(fx as any).teamAScore != null ? (
                      <Text
                        style={[
                          styles.teamScore,
                          { color: aWon ? emerald : colors.text },
                        ]}
                        numberOfLines={1}
                      >
                        {(fx as any).teamAScore}
                        {(fx as any).teamASub ? `/${(fx as any).teamASub}` : ""}
                      </Text>
                    ) : aWon ? (
                      <View
                        style={[styles.winCheck, { backgroundColor: emerald }]}
                      >
                        <Trophy size={9} color="#FFFFFF" strokeWidth={2.6} />
                      </View>
                    ) : null}
                  </View>

                  <View
                    style={[styles.divider, { backgroundColor: colors.border }]}
                  />

                  {/* Team B */}
                  <View
                    style={[
                      styles.teamRow,
                      bWon && { backgroundColor: emeraldSoft },
                    ]}
                  >
                    <TeamAvatar
                      name={fx.teamBName || "TBD"}
                      logoUrl={(fx as any).teamBLogo}
                      size={24}
                    />
                    <Text
                      style={[
                        styles.teamName,
                        { color: bWon ? emerald : colors.text },
                      ]}
                      numberOfLines={1}
                    >
                      {fx.teamBName || "TBD"}
                    </Text>
                    {(fx as any).teamBScore != null ? (
                      <Text
                        style={[
                          styles.teamScore,
                          { color: bWon ? emerald : colors.text },
                        ]}
                        numberOfLines={1}
                      >
                        {(fx as any).teamBScore}
                        {(fx as any).teamBSub ? `/${(fx as any).teamBSub}` : ""}
                      </Text>
                    ) : bWon ? (
                      <View
                        style={[styles.winCheck, { backgroundColor: emerald }]}
                      >
                        <Trophy size={9} color="#FFFFFF" strokeWidth={2.6} />
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollRow: {
    paddingVertical: 6,
    gap: 16,
  },
  roundCol: {
    width: 240,
    gap: 12,
  },

  /* Round header */
  roundHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
  },
  roundTitle: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.6,
    flex: 1,
  },
  roundCountPill: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  roundCountText: {
    color: "#FFFFFF",
    fontSize: 10.5,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },

  /* Match list */
  matchList: {
    gap: 12,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },

  /* Status row */
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 6,
    gap: 6,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 9.5,
    fontWeight: "900",
    letterSpacing: 0.4,
  },
  matchNumPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  matchNumText: {
    fontSize: 10,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },

  /* Team rows */
  teamRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  teamName: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.05,
  },
  teamScore: {
    fontSize: 13.5,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
    letterSpacing: 0.2,
    flexShrink: 0,
  },
  winCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 0,
  },

  /* Empty state */
  emptyBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    alignItems: "center",
    gap: 10,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: 8,
  },
});

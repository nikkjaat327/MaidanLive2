import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Trophy } from 'lucide-react-native';
import type { TournamentFixtureItem } from '../../services/tournamentsApi';
import { useTheme } from '../../context/ThemeContext';

export function TournamentBracket({ fixtures }: { fixtures: TournamentFixtureItem[] }) {
  const { colors } = useTheme();

  const rounds = useMemo(() => {
    const map = new Map<string, TournamentFixtureItem[]>();
    const sorted = [...fixtures].sort(
      (a, b) => Number(a.roundNumber || 0) - Number(b.roundNumber || 0)
    );
    for (const fx of sorted) {
      const key = (fx.roundName || '').trim() || `Round ${fx.roundNumber || 1}`;
      const list = map.get(key) || [];
      list.push(fx);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [fixtures]);

  if (rounds.length === 0) {
    return (
      <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Trophy size={24} color={colors.muted} />
        <Text style={[styles.emptyTitle, { color: colors.text }]}>No knockout bracket yet</Text>
        <Text style={[styles.emptySub, { color: colors.muted }]}>
          Bracket rounds appear here once fixtures are published by the organizer.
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
          <View style={[styles.roundHeader, { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder }]}>
            <Text style={[styles.roundTitle, { color: colors.brand }]} numberOfLines={1}>
              {roundTitle.toUpperCase()}
            </Text>
          </View>
          <View style={styles.matchList}>
            {list.map((fx, idx) => {
              const aWon = Boolean(fx.winnerTeamName && fx.winnerTeamName === fx.teamAName);
              const bWon = Boolean(fx.winnerTeamName && fx.winnerTeamName === fx.teamBName);
              return (
                <View
                  key={fx.id || fx._id || `${roundTitle}-${idx}`}
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: fx.status === 'LIVE' ? colors.live : colors.border,
                    },
                  ]}
                >
                  <View style={styles.statusRow}>
                    <Text
                      style={[
                        styles.statusText,
                        { color: fx.status === 'LIVE' ? colors.live : colors.muted },
                      ]}
                    >
                      {fx.status === 'LIVE' ? '● LIVE' : fx.status}
                    </Text>
                    {fx.matchNumber ? (
                      <Text style={[styles.matchNum, { color: colors.muted }]}>#{fx.matchNumber}</Text>
                    ) : null}
                  </View>

                  <View
                    style={[
                      styles.teamRow,
                      aWon && { backgroundColor: colors.emeraldSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.teamName,
                        { color: aWon ? colors.emerald : colors.text },
                      ]}
                      numberOfLines={1}
                    >
                      {fx.teamAName || 'TBD'}
                    </Text>
                    {aWon ? <Text style={[styles.winTag, { color: colors.emerald }]}>WIN</Text> : null}
                  </View>

                  <View style={[styles.divider, { backgroundColor: colors.border }]} />

                  <View
                    style={[
                      styles.teamRow,
                      bWon && { backgroundColor: colors.emeraldSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.teamName,
                        { color: bWon ? colors.emerald : colors.text },
                      ]}
                      numberOfLines={1}
                    >
                      {fx.teamBName || 'TBD'}
                    </Text>
                    {bWon ? <Text style={[styles.winTag, { color: colors.emerald }]}>WIN</Text> : null}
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
    gap: 14,
  },
  roundCol: {
    width: 210,
    gap: 10,
  },
  roundHeader: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    alignItems: 'center',
  },
  roundTitle: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  matchList: {
    gap: 10,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 4,
  },
  statusText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  matchNum: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  teamName: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
  },
  winTag: {
    fontSize: 9.5,
    fontWeight: '900',
  },
  divider: {
    height: 1,
  },
  emptyBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
  },
});

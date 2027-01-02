import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Flame, Trophy } from 'lucide-react-native';
import { matchApi } from '../../services/matchApi';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { TeamAvatar } from '../home/TeamAvatar';

type Period = 'weekly' | 'monthly' | 'all';

interface LeaderRow {
  rank: number;
  userId: string;
  name: string;
  username: string;
  avatarUrl: string;
  correctPicks: number;
  totalResolved: number;
  accuracy: number;
}

export function PredictionLeaderboardPanel() {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const [period, setPeriod] = useState<Period>('weekly');
  const [loading, setLoading] = useState(true);
  const [leaders, setLeaders] = useState<LeaderRow[]>([]);
  const [me, setMe] = useState<LeaderRow | null>(null);
  const [totalPolls, setTotalPolls] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    matchApi
      .getPredictionLeaderboard(period)
      .then((res) => {
        if (!active) return;
        setLeaders(res.leaders);
        setMe(res.me);
        setTotalPolls(res.totalPolls);
      })
      .catch(() => {
        if (!active) return;
        setLeaders([]);
        setMe(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period]);

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.periodRow}>
        {([
          ['weekly', tr('Weekly', 'साप्ताहिक')],
          ['monthly', tr('Monthly', 'मासिक')],
          ['all', tr('All-Time', 'सभी समय')],
        ] as Array<[Period, string]>).map(([k, lbl]) => (
          <Pressable
            key={k}
            onPress={() => setPeriod(k)}
            style={[
              styles.periodChip,
              {
                borderColor: period === k ? colors.brand : colors.border,
                backgroundColor: period === k ? colors.brand : colors.surface,
              },
            ]}
          >
            <Text style={[styles.periodText, { color: period === k ? '#FFFFFF' : colors.text }]}>
              {lbl}
            </Text>
          </Pressable>
        ))}
        <Text style={[styles.pollsMeta, { color: colors.muted }]}>
          {totalPolls} {tr('polls', 'पोल')}
        </Text>
      </View>

      {me ? (
        <View style={[styles.meCard, { borderColor: colors.brand, backgroundColor: colors.brandSoft }]}>
          <Flame size={18} color={colors.brand} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.meTitle, { color: colors.text }]}>
              {tr('Your Rank', 'आपकी रैंक')}: #{me.rank}
            </Text>
            <Text style={[styles.meSub, { color: colors.muted }]}>
              {me.correctPicks}/{me.totalResolved} · {me.accuracy}% {tr('accuracy', 'सटीकता')}
            </Text>
          </View>
          <View style={[styles.ptsBadge, { backgroundColor: colors.brand }]}>
            <Text style={styles.ptsText}>{me.correctPicks} pts</Text>
          </View>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={colors.brand} />
        </View>
      ) : leaders.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Trophy size={28} color={colors.brand} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            {tr('No resolved predictions yet', 'अभी कोई हल किया गया अनुमान नहीं')}
          </Text>
          <Text style={[styles.emptySub, { color: colors.muted }]}>
            {tr('Vote in live match prediction polls to rank here!', 'रैंक पाने के लिए लाइव मैच पोल में वोट करें!')}
          </Text>
        </View>
      ) : (
        <View style={[styles.listCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {leaders.map((row, idx) => (
            <Pressable
              key={row.userId}
              onPress={() => router.push(`/users/${encodeURIComponent(row.userId)}` as never)}
              style={[
                styles.row,
                idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.rankBadge,
                  {
                    backgroundColor:
                      row.rank === 1
                        ? '#F59E0B'
                        : row.rank === 2
                          ? '#94A3B8'
                          : row.rank === 3
                            ? '#C2410C'
                            : colors.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.rankText,
                    { color: row.rank <= 3 ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {row.rank}
                </Text>
              </View>
              <TeamAvatar name={row.name} logoUrl={row.avatarUrl} size={38} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                  {row.name}
                </Text>
                {row.username ? (
                  <Text style={[styles.sub, { color: colors.muted }]} numberOfLines={1}>
                    @{row.username}
                  </Text>
                ) : null}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.score, { color: colors.brand }]}>
                  {row.correctPicks}/{row.totalResolved}
                </Text>
                <Text style={[styles.sub, { color: colors.muted }]}>{row.accuracy}%</Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  periodChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pollsMeta: {
    fontSize: 11.5,
    marginLeft: 'auto',
  },
  meCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  meTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  meSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  ptsBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  ptsText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
  },
  center: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyCard: {
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
  },
  listCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  rankBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 12,
    fontWeight: '800',
  },
  name: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  sub: {
    fontSize: 11.5,
  },
  score: {
    fontSize: 13,
    fontWeight: '800',
  },
});

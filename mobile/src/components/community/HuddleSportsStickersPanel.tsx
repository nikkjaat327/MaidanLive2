import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Award, BadgeCheck, Building2, ChevronRight, Trophy } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import {
  huddleEcosystemApi,
  type AcademySpotlightOption,
  type AchievementSuggestionItem,
  type VerifiedPlayerStatsSnapshot,
} from '../../services/huddleEcosystemApi';
import { TeamAvatar } from '../home/TeamAvatar';
import { triggerLightHaptic } from '../../utils/haptics';

interface SportsStickerSelectPayload {
  kind: 'player_stats' | 'academy_spotlight' | 'achievement';
  title: string;
  subtitle?: string;
  stats?: Array<{ label: string; value: string | number }>;
  entityId?: string;
  logoUrl?: string;
}

export function HuddleSportsStickersPanel({
  mode,
  onSelect,
}: {
  mode: 'stats' | 'spotlight' | 'moments';
  onSelect: (payload: SportsStickerSelectPayload) => void;
}) {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statsSnap, setStatsSnap] = useState<VerifiedPlayerStatsSnapshot | null>(null);
  const [statsMsg, setStatsMsg] = useState<string>('');
  const [academies, setAcademies] = useState<AcademySpotlightOption[]>([]);
  const [achievements, setAchievements] = useState<AchievementSuggestionItem[]>([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        if (mode === 'stats') {
          const res = await huddleEcosystemApi.getMyPlayerStats();
          if (active) {
            setStatsSnap(res.stats);
            setStatsMsg(res.message || '');
          }
        } else if (mode === 'spotlight') {
          const list = await huddleEcosystemApi.getAcademySpotlightOptions();
          if (active) setAcademies(list);
        } else {
          const list = await huddleEcosystemApi.getAchievementSuggestions();
          if (active) setAchievements(list);
        }
      } catch {
        if (active) setError('Unable to load sticker data right now.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [mode]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" color={colors.brand} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={[styles.muted, { color: colors.dangerText }]}>{error}</Text>
      </View>
    );
  }

  if (mode === 'stats') {
    if (!statsSnap) {
      return (
        <View style={styles.center}>
          <Trophy size={24} color={colors.muted} />
          <Text style={[styles.muted, { color: colors.muted, textAlign: 'center' }]}>
            {statsMsg || 'Register & verify your Player ID to attach live verified stats.'}
          </Text>
        </View>
      );
    }
    return (
      <Pressable
        onPress={() => {
          triggerLightHaptic();
          onSelect({
            kind: 'player_stats',
            title: statsSnap.playerName,
            subtitle: statsSnap.sport,
            stats: statsSnap.stats,
          });
        }}
        style={[
          styles.card,
          { backgroundColor: colors.surfaceElevated, borderColor: colors.brandBorder },
        ]}
      >
        <View style={styles.cardTop}>
          <View style={styles.row}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{statsSnap.playerName}</Text>
            {statsSnap.isVerified ? <BadgeCheck size={15} color={colors.emerald} /> : null}
          </View>
          <Text style={[styles.badge, { color: colors.brand }]}>{statsSnap.sport}</Text>
        </View>
        <View style={styles.statsGrid}>
          {(statsSnap.stats || []).slice(0, 4).map((st, idx) => (
            <View key={idx} style={styles.statCell}>
              <Text style={[styles.statVal, { color: colors.text }]}>{String(st.value)}</Text>
              <Text style={[styles.statLbl, { color: colors.muted }]}>{st.label}</Text>
            </View>
          ))}
        </View>
        <Text style={[styles.tapHint, { color: colors.brand }]}>Tap to add stats sticker</Text>
      </Pressable>
    );
  }

  if (mode === 'spotlight') {
    if (academies.length === 0) {
      return (
        <View style={styles.center}>
          <Building2 size={24} color={colors.muted} />
          <Text style={[styles.muted, { color: colors.muted, textAlign: 'center' }]}>
            No linked academies available to spotlight yet.
          </Text>
        </View>
      );
    }
    return (
      <View style={styles.list}>
        {academies.map((ac) => (
          <Pressable
            key={ac.id}
            onPress={() => {
              triggerLightHaptic();
              onSelect({
                kind: 'academy_spotlight',
                title: ac.name,
                subtitle: [ac.sportType, ac.city].filter(Boolean).join(' · '),
                entityId: ac.id,
                logoUrl: ac.logoUrl,
              });
            }}
            style={[
              styles.rowCard,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
          >
            <TeamAvatar name={ac.name} logoUrl={ac.logoUrl} size={40} verified={ac.verified} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
                {ac.name}
              </Text>
              <Text style={[styles.muted, { color: colors.muted }]} numberOfLines={1}>
                {[ac.sportType, ac.city].filter(Boolean).join(' · ') || 'Academy'}
              </Text>
            </View>
            <ChevronRight size={16} color={colors.muted} />
          </Pressable>
        ))}
      </View>
    );
  }

  if (achievements.length === 0) {
    return (
      <View style={styles.center}>
        <Award size={24} color={colors.muted} />
        <Text style={[styles.muted, { color: colors.muted, textAlign: 'center' }]}>
          No verified achievement suggestions ready yet.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {achievements.map((ach) => (
        <Pressable
          key={ach.id}
          onPress={() => {
            triggerLightHaptic();
            onSelect({
              kind: 'achievement',
              title: ach.title,
              subtitle: [ach.sport, ach.metricValue || ach.subtitle].filter(Boolean).join(' · '),
            });
          }}
          style={[
            styles.rowCard,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          ]}
        >
          <View style={[styles.iconWrap, { backgroundColor: colors.brandSoft }]}>
            <Award size={18} color={colors.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
              {ach.title}
            </Text>
            <Text style={[styles.muted, { color: colors.muted }]} numberOfLines={1}>
              {[ach.sport, ach.metricValue || ach.subtitle].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <ChevronRight size={16} color={colors.muted} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8,
  },
  list: {
    gap: 10,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  badge: {
    fontSize: 12,
    fontWeight: '800',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statCell: {
    alignItems: 'center',
    gap: 2,
  },
  statVal: {
    fontSize: 18,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    fontSize: 11,
    fontWeight: '600',
  },
  tapHint: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  muted: {
    fontSize: 12.5,
  },
});

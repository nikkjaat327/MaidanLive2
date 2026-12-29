import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Eye, X } from 'lucide-react-native';
import { router } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { extractApiError } from '../../api/client';
import {
  communityApi,
  type HuddleViewerItem,
} from '../../services/communityApi';
import { TeamAvatar } from '../home/TeamAvatar';

function formatAgo(iso?: string): string {
  if (!iso) return '';
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (Number.isNaN(diffMin) || diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export function HuddleViewersModal({
  visible,
  huddleId,
  viewsCount,
  onClose,
}: {
  visible: boolean;
  huddleId: string | null;
  viewsCount: number;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const [viewers, setViewers] = useState<HuddleViewerItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !huddleId) return;
    let active = true;
    setLoading(true);
    setError(null);
    communityApi
      .listHuddleViewers(huddleId)
      .then((list) => {
        if (active) setViewers(list);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Could not load viewers list.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, huddleId]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
        onPress={onClose}
      >
        <Pressable
          onPress={() => {}}
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.borderStrong },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Eye size={18} color={colors.brand} />
              <Text style={[styles.title, { color: colors.text }]}>
                {tr('Viewers', 'दर्शक')} ({Math.max(viewsCount, viewers.length)})
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="small" color={colors.brand} />
            </View>
          ) : error ? (
            <View style={styles.center}>
              <Text style={[styles.emptyText, { color: '#EF4444' }]}>{error}</Text>
            </View>
          ) : viewers.length === 0 ? (
            <View style={styles.center}>
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                {tr('No views yet.', 'अभी तक कोई व्यू नहीं है।')}
              </Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.list}>
              {viewers.map((v) => (
                <Pressable
                  key={v.id}
                  onPress={() => {
                    onClose();
                    router.push(`/users/${encodeURIComponent(v.id)}` as never);
                  }}
                  style={[styles.row, { borderBottomColor: colors.border }]}
                >
                  <TeamAvatar name={v.name} logoUrl={v.avatarUrl} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                      {v.name}
                    </Text>
                    <Text style={[styles.sub, { color: colors.muted }]} numberOfLines={1}>
                      {v.username ? `@${v.username}` : ''}
                      {v.viewedAt ? ` · ${formatAgo(v.viewedAt)}` : ''}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '62%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 16, fontWeight: '800' },
  center: { paddingVertical: 34, alignItems: 'center', paddingHorizontal: 20 },
  emptyText: { fontSize: 13.5, textAlign: 'center' },
  list: { paddingHorizontal: 16, paddingTop: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  name: { fontSize: 14, fontWeight: '700' },
  sub: { fontSize: 12, marginTop: 1 },
});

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
import { UserPlus, Users, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { customerApi, extractApiError } from '../../api/client';
import { teamsApi, type MyTeamItem } from '../../services/teamsApi';
import { TeamAvatar } from '../home/TeamAvatar';
import { useSingleActiveForm } from '../../utils/formManager';

export function InvitePlayerToTeamModal({
  visible,
  playerName,
  targetUserId,
  uniquePlayerId,
  onClose,
}: {
  visible: boolean;
  playerName: string;
  targetUserId?: string | null;
  uniquePlayerId?: string | null;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { showToast } = useToast();
  useSingleActiveForm('invite-player', visible, onClose);
  const [teams, setTeams] = useState<MyTeamItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !user) return;
    setLoading(true);
    teamsApi
      .getMyTeams()
      .then((res) => {
        const manageable = (res.teams || []).filter((t) =>
          ['CAPTAIN', 'VICE_CAPTAIN', 'MANAGER', 'OWNER', 'COACH'].includes(
            String(t.myRoleInTeam || '').toUpperCase()
          )
        );
        setTeams(manageable);
      })
      .catch(() => setTeams([]))
      .finally(() => setLoading(false));
  }, [visible, user]);

  const handleInvite = async (team: MyTeamItem) => {
    if (!targetUserId && !uniquePlayerId) {
      showToast('Player account identifier unavailable for direct invite.', 'err', 3500);
      return;
    }
    setSendingId(team.id);
    try {
      await customerApi.post(`/teams/${encodeURIComponent(team.id)}/invites`, {
        inviteType: 'DIRECT_USER',
        ...(targetUserId ? { targetUserId } : {}),
        ...(uniquePlayerId ? { uniquePlayerId } : {}),
      });
      showToast(`Invited ${playerName} to ${team.name}!`, 'ok', 3200);
      onClose();
    } catch (err) {
      showToast(extractApiError(err, 'Could not send team invitation.'), 'err', 3800);
    } finally {
      setSendingId(null);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => {}}
        >
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <UserPlus size={18} color={colors.brand} />
              <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                Invite {playerName}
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
          ) : teams.length === 0 ? (
            <View style={styles.center}>
              <Users size={26} color={colors.muted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No manageable teams</Text>
              <Text style={[styles.emptySub, { color: colors.muted }]}>
                Only Captains, Coaches, or Managers can invite players to a squad.
              </Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.list}>
              {teams.map((t) => (
                <View
                  key={t.id}
                  style={[styles.row, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
                >
                  <TeamAvatar name={t.name} logoUrl={t.logoUrl} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={1}>
                      {t.name}
                    </Text>
                    <Text style={[styles.teamSub, { color: colors.muted }]}>
                      {t.sportType || 'Squad'} · {t.myRoleInTeam || 'Captain'}
                    </Text>
                  </View>
                  <Pressable
                    disabled={sendingId === t.id}
                    onPress={() => void handleInvite(t)}
                    style={[styles.inviteBtn, { backgroundColor: colors.brand }]}
                  >
                    <Text style={styles.inviteText}>{sendingId === t.id ? '...' : 'Invite'}</Text>
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '72%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  center: {
    padding: 28,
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
  list: {
    paddingHorizontal: 16,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  teamName: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  teamSub: {
    fontSize: 11.5,
  },
  inviteBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9,
  },
  inviteText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});

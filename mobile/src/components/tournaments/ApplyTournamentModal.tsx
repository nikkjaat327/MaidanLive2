import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Trophy, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../api/client';
import { tournamentsApi } from '../../services/tournamentsApi';
import { teamsApi, type MyTeamItem } from '../../services/teamsApi';
import { useSingleActiveForm } from '../../utils/formManager';

export function ApplyTournamentModal({
  visible,
  tournamentId,
  tournamentName,
  onClose,
  onSubmitted,
}: {
  visible: boolean;
  tournamentId: string;
  tournamentName: string;
  onClose: () => void;
  onSubmitted?: () => void;
}) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { showToast } = useToast();
  useSingleActiveForm('apply-tournament', visible, onClose);

  const [myTeams, setMyTeams] = useState<MyTeamItem[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [teamName, setTeamName] = useState('');
  const [city, setCity] = useState('');
  const [captainName, setCaptainName] = useState('');
  const [captainPhone, setCaptainPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setCaptainName(user?.name || '');
    setCity(user?.city || '');
    if (user) {
      void teamsApi
        .getMyTeams()
        .then((res) => setMyTeams(res.teams || []))
        .catch(() => {});
    }
  }, [visible, user]);

  const selectTeam = (t: MyTeamItem) => {
    setSelectedTeamId(t.id);
    setTeamName(t.name);
    if (t.city) setCity(t.city);
    if (t.captainName) setCaptainName(t.captainName);
  };

  const handleSubmit = async () => {
    if (!teamName.trim() || !captainName.trim() || !captainPhone.trim()) {
      showToast('Team name, captain name, and phone are required.', 'err', 3500);
      return;
    }
    setBusy(true);
    try {
      const res = await tournamentsApi.registerTeamForTournament(tournamentId, {
        teamName: teamName.trim(),
        city: city.trim() || undefined,
        captainName: captainName.trim(),
        captainPhone: captainPhone.trim(),
        teamId: selectedTeamId || undefined,
        notes: notes.trim() || undefined,
      });
      showToast(res.message || 'Team registration submitted!', 'ok', 3500);
      onSubmitted?.();
      onClose();
    } catch (err) {
      showToast(extractApiError(err, 'Could not submit team registration.'), 'err', 3800);
    } finally {
      setBusy(false);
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
              <Trophy size={18} color={colors.brand} />
              <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                Register Team · {tournamentName}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            {myTeams.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text style={[styles.label, { color: colors.muted }]}>Quick Fill From My Teams</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {myTeams.map((t) => {
                    const active = selectedTeamId === t.id;
                    return (
                      <Pressable
                        key={t.id}
                        onPress={() => selectTeam(t)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active ? colors.brandSoft : colors.surfaceMuted,
                            borderColor: active ? colors.brand : colors.border,
                          },
                        ]}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: active ? colors.brand : colors.text }}>
                          {t.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            <Text style={[styles.label, { color: colors.text }]}>Team Name *</Text>
            <TextInput
              value={teamName}
              onChangeText={setTeamName}
              placeholder="e.g., Royal Challengers XI"
              placeholderTextColor={colors.muted}
              style={[styles.input, { color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border }]}
            />

            <Text style={[styles.label, { color: colors.text }]}>Captain Name *</Text>
            <TextInput
              value={captainName}
              onChangeText={setCaptainName}
              placeholder="Captain full name"
              placeholderTextColor={colors.muted}
              style={[styles.input, { color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border }]}
            />

            <Text style={[styles.label, { color: colors.text }]}>Captain Phone *</Text>
            <TextInput
              value={captainPhone}
              onChangeText={setCaptainPhone}
              placeholder="10-digit mobile number"
              placeholderTextColor={colors.muted}
              keyboardType="phone-pad"
              style={[styles.input, { color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border }]}
            />

            <Text style={[styles.label, { color: colors.text }]}>City</Text>
            <TextInput
              value={city}
              onChangeText={setCity}
              placeholder="City / District"
              placeholderTextColor={colors.muted}
              style={[styles.input, { color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border }]}
            />

            <Text style={[styles.label, { color: colors.text }]}>Notes (optional)</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Any message for the organizer..."
              placeholderTextColor={colors.muted}
              multiline
              style={[
                styles.input,
                { minHeight: 68, textAlignVertical: 'top', color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border },
              ]}
            />

            <Pressable
              onPress={() => void handleSubmit()}
              disabled={busy}
              style={[styles.submitBtn, { backgroundColor: colors.brand }]}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>Submit Team Registration</Text>
              )}
            </Pressable>
          </ScrollView>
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
    maxHeight: '88%',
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
    gap: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  body: {
    paddingHorizontal: 16,
    gap: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  input: {
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },
  submitBtn: {
    marginTop: 12,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});

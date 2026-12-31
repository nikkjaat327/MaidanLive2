import { useEffect, useMemo, useState } from 'react';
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
import { Check, ShieldCheck, X } from 'lucide-react-native';
import { useTheme, type ThemePalette } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../api/client';
import { teamsApi, type TeamLineupSlot } from '../../services/teamsApi';
import { TeamAvatar } from '../home/TeamAvatar';
import { triggerLightHaptic } from '../../utils/haptics';

interface SquadOption {
  id?: string;
  _id?: string;
  name: string;
  avatarUrl?: string;
  jerseyNumber?: number | null;
  position?: string;
  role?: string;
}

interface LineupEditorModalProps {
  visible: boolean;
  teamId: string;
  initialFormation?: string;
  initialSlots?: TeamLineupSlot[];
  squad: SquadOption[];
  onClose: () => void;
  onSaved: () => void;
}

export function LineupEditorModal({
  visible,
  teamId,
  initialFormation,
  initialSlots,
  squad,
  onClose,
  onSaved,
}: LineupEditorModalProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [formation, setFormation] = useState(initialFormation || 'Starting Lineup');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [captainId, setCaptainId] = useState<string>('');
  const [keeperId, setKeeperId] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setFormation(initialFormation || 'Starting Lineup');
    const preIds: string[] = [];
    let cap = '';
    let wk = '';
    for (const s of initialSlots || []) {
      const matched = squad.find(
        (p) =>
          (s.playerId && (p.id === s.playerId || p._id === s.playerId)) ||
          p.name.trim().toLowerCase() === (s.playerName || '').trim().toLowerCase()
      );
      if (matched) {
        const key = String(matched.id || matched._id || matched.name);
        if (!preIds.includes(key)) preIds.push(key);
        if (s.isCaptain) cap = key;
        if (s.isKeeper) wk = key;
      }
    }
    setSelectedIds(preIds);
    setCaptainId(cap);
    setKeeperId(wk);
  }, [visible, initialFormation, initialSlots, squad]);

  const togglePlayer = (key: string) => {
    triggerLightHaptic();
    setSelectedIds((prev) => {
      if (prev.includes(key)) {
        if (captainId === key) setCaptainId('');
        if (keeperId === key) setKeeperId('');
        return prev.filter((id) => id !== key);
      }
      if (prev.length >= 15) {
        showToast(tr('Maximum 15 players in lineup.', 'अधिकतम 15 खिलाड़ी चुने जा सकते हैं।'), 'err');
        return prev;
      }
      return [...prev, key];
    });
  };

  const handleSave = async () => {
    if (saving || selectedIds.length === 0) return;
    setSaving(true);
    try {
      const slots: TeamLineupSlot[] = selectedIds.map((key, idx) => {
        const p = squad.find((item) => String(item.id || item._id || item.name) === key)!;
        return {
          slotKey: `slot_${idx + 1}`,
          positionLabel: p?.position || p?.role || `Pos ${idx + 1}`,
          row: Math.floor(idx / 3) + 1,
          col: (idx % 3) + 1,
          playerId: p?.id || p?._id || undefined,
          playerName: p?.name || 'Player',
          jerseyNumber: p?.jerseyNumber ?? null,
          avatarUrl: p?.avatarUrl || undefined,
          isCaptain: captainId === key,
          isKeeper: keeperId === key,
        };
      });

      await teamsApi.saveStartingLineup(teamId, {
        formationLabel: formation.trim() || 'Starting Lineup',
        slots,
      });
      showToast(tr('Starting lineup published!', 'लाइनअप पब्लिश हो गई!'), 'ok');
      onSaved();
      onClose();
    } catch (err) {
      showToast(extractApiError(err, tr('Could not save lineup.', 'लाइनअप सेव नहीं हो सकी।')), 'err');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <ShieldCheck size={18} color={colors.brand} />
              <Text style={styles.title}>{tr('Edit Starting Lineup', 'लाइनअप एडिट करें')}</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={18} color={colors.muted} />
            </Pressable>
          </View>

          <View style={styles.formationWrap}>
            <Text style={styles.label}>{tr('Formation / Label', 'फॉर्मेशन नाम')}</Text>
            <TextInput
              value={formation}
              onChangeText={setFormation}
              placeholder="e.g. Playing XI · 4-3-3 · Starting 7"
              placeholderTextColor={colors.muted}
              style={styles.input}
              maxLength={60}
            />
            <Text style={styles.hint}>
              {selectedIds.length} {tr('selected · Tap C or WK for roles', 'चुने गए · C या WK से भूमिका चुनें')}
            </Text>
          </View>

          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            {squad.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>
                  {tr('Add squad players first to build a lineup.', 'पहले टीम में खिलाड़ी जोड़ें।')}
                </Text>
              </View>
            ) : (
              squad.map((p) => {
                const key = String(p.id || p._id || p.name);
                const selected = selectedIds.includes(key);
                const isCap = captainId === key;
                const isWk = keeperId === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => togglePlayer(key)}
                    style={[styles.playerRow, selected && styles.playerRowActive]}
                  >
                    <TeamAvatar name={p.name} logoUrl={p.avatarUrl} size={36} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.playerName} numberOfLines={1}>
                        {p.name}
                      </Text>
                      <Text style={styles.playerSub} numberOfLines={1}>
                        {[p.position || p.role, p.jerseyNumber != null ? `#${p.jerseyNumber}` : '']
                          .filter(Boolean)
                          .join(' · ') || 'Player'}
                      </Text>
                    </View>
                    {selected ? (
                      <View style={styles.roleBtns}>
                        <Pressable
                          onPress={() => setCaptainId(isCap ? '' : key)}
                          style={[styles.roleChip, isCap && styles.roleChipActive]}
                        >
                          <Text style={[styles.roleText, isCap && styles.roleTextActive]}>C</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => setKeeperId(isWk ? '' : key)}
                          style={[styles.roleChip, isWk && styles.roleChipActive]}
                        >
                          <Text style={[styles.roleText, isWk && styles.roleTextActive]}>WK</Text>
                        </Pressable>
                      </View>
                    ) : (
                      <View style={styles.checkCircle} />
                    )}
                  </Pressable>
                );
              })
            )}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              disabled={saving || selectedIds.length === 0}
              onPress={() => void handleSave()}
              style={[styles.saveBtn, (saving || selectedIds.length === 0) && { opacity: 0.5 }]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <>
                  <Check size={16} color={colors.white} />
                  <Text style={styles.saveText}>
                    {tr('Publish Lineup', 'लाइनअप पब्लिश करें')} ({selectedIds.length})
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.scrim,
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      borderTopWidth: 1,
      borderColor: colors.borderStrong,
      maxHeight: '85%',
    },
    handle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.borderStrong,
      alignSelf: 'center',
      marginTop: 10,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      paddingVertical: 12,
    },
    headerTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    title: {
      fontSize: 16.5,
      fontWeight: '800',
      color: colors.text,
    },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    formationWrap: {
      paddingHorizontal: 16,
      paddingBottom: 10,
      gap: 6,
    },
    label: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textBody,
    },
    input: {
      minHeight: 42,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.inputBg,
      paddingHorizontal: 12,
      color: colors.text,
      fontSize: 14,
    },
    hint: {
      fontSize: 11.5,
      color: colors.muted,
    },
    list: {
      paddingHorizontal: 14,
      paddingBottom: 12,
      gap: 8,
    },
    empty: {
      padding: 24,
      alignItems: 'center',
    },
    emptyText: {
      fontSize: 13,
      color: colors.muted,
    },
    playerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceElevated,
    },
    playerRowActive: {
      borderColor: colors.brandBorder,
      backgroundColor: colors.brandSoft,
    },
    playerName: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    playerSub: {
      fontSize: 12,
      color: colors.muted,
    },
    roleBtns: {
      flexDirection: 'row',
      gap: 6,
    },
    roleChip: {
      minWidth: 32,
      height: 28,
      paddingHorizontal: 8,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    roleChipActive: {
      backgroundColor: colors.brand,
      borderColor: colors.brand,
    },
    roleText: {
      fontSize: 11.5,
      fontWeight: '800',
      color: colors.textBody,
    },
    roleTextActive: {
      color: colors.white,
    },
    checkCircle: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1.5,
      borderColor: colors.borderStrong,
    },
    footer: {
      paddingHorizontal: 16,
      paddingTop: 10,
      paddingBottom: 24,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    saveBtn: {
      minHeight: 46,
      borderRadius: 12,
      backgroundColor: colors.brand,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    saveText: {
      fontSize: 14.5,
      fontWeight: '800',
      color: colors.white,
    },
  });

import { useState } from 'react';
import {
  Modal,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy, MapPin, Share2, Shield, Trophy, Users, X } from 'lucide-react-native';
import { TeamAvatar } from '../home/TeamAvatar';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { triggerLightHaptic, triggerSuccessHaptic } from '../../utils/haptics';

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

  const shareUrl = `https://maidanlive.app/teams/${encodeURIComponent(team.id)}`;

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(shareUrl);
      triggerSuccessHaptic();
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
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
          `${team.name}${team.sportType ? ` · ${team.sportType}` : ''}${team.city ? ` (${team.city})` : ''}`,
          record && record.played > 0
            ? `Record: ${record.played}M · ${record.won}W · ${record.lost}L`
            : 'Follow this squad on MaidanLive',
          shareUrl,
        ].join('\n'),
      });
    } catch {
      // Dismissed
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}
          onPress={() => {}}
        >
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Shield size={16} color={colors.brand} />
              <Text style={[styles.eyebrow, { color: colors.brand }]}>
                {tr('OFFICIAL TEAM CARD', 'आधिकारिक टीम कार्ड')}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
              hitSlop={8}
            >
              <X size={17} color={colors.textBody} />
            </Pressable>
          </View>

          <View style={[styles.poster, { backgroundColor: '#0B1221', borderColor: 'rgba(255,107,0,0.35)' }]}>
            <TeamAvatar name={team.name} logoUrl={team.logoUrl} size={74} />
            <Text style={styles.teamName} numberOfLines={2}>
              {team.name}
            </Text>
            <View style={styles.metaRow}>
              {team.sportType ? (
                <Text style={styles.metaPill}>{team.sportType.toUpperCase()}</Text>
              ) : null}
              {team.city ? (
                <View style={styles.inlineMeta}>
                  <MapPin size={12} color="#CBD5E1" />
                  <Text style={styles.metaText}>{team.city}</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.statsStrip}>
              <View style={styles.statCell}>
                <Users size={13} color="#FF8A3D" />
                <Text style={styles.statVal}>{team.playerCount ?? 0}</Text>
                <Text style={styles.statLbl}>{tr('Squad', 'स्क्वाड')}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statCell}>
                <Trophy size={13} color="#34D399" />
                <Text style={styles.statVal}>{record?.won ?? 0}</Text>
                <Text style={styles.statLbl}>{tr('Wins', 'जीत')}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statCell}>
                <Shield size={13} color="#60A5FA" />
                <Text style={styles.statVal}>{record?.played ?? 0}</Text>
                <Text style={styles.statLbl}>{tr('Matches', 'मैच')}</Text>
              </View>
            </View>
          </View>

          <View style={styles.actions}>
            <Pressable
              onPress={() => void handleCopy()}
              style={[styles.secondaryBtn, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
            >
              {copied ? <Check size={15} color={colors.emerald} /> : <Copy size={15} color={colors.text} />}
              <Text style={[styles.secondaryText, { color: copied ? colors.emerald : colors.text }]}>
                {copied ? tr('Copied!', 'कॉपी हो गया!') : tr('Copy Link', 'लिंक कॉपी करें')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void handleShare()}
              style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
            >
              <Share2 size={15} color="#FFFFFF" />
              <Text style={styles.primaryText}>{tr('Share Card', 'कार्ड शेयर करें')}</Text>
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
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  poster: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  teamName: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  metaPill: {
    color: '#FF8A3D',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    backgroundColor: 'rgba(255,107,0,0.16)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  inlineMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
  },
  statsStrip: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 12,
    paddingVertical: 10,
  },
  statCell: {
    alignItems: 'center',
    gap: 2,
    flex: 1,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  statVal: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  statLbl: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
  },
  secondaryText: {
    fontSize: 13,
    fontWeight: '800',
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    paddingVertical: 12,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});

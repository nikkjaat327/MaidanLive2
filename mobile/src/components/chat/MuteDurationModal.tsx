import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { BellOff, Clock, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export type MuteDurationOption = '8h' | '1w' | 'always';

interface MuteDurationModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (duration: MuteDurationOption) => void;
}

const OPTIONS: Array<{
  key: MuteDurationOption;
  labelEn: string;
  labelHi: string;
  descEn: string;
  descHi: string;
}> = [
  {
    key: '8h',
    labelEn: '8 Hours',
    labelHi: '8 घंटे',
    descEn: 'Silence alerts temporarily',
    descHi: 'अस्थायी रूप से नोटिफिकेशन बंद करें',
  },
  {
    key: '1w',
    labelEn: '1 Week',
    labelHi: '1 सप्ताह',
    descEn: 'Mute for the next 7 days',
    descHi: 'अगले 7 दिनों के लिए म्यूट करें',
  },
  {
    key: 'always',
    labelEn: 'Always',
    labelHi: 'हमेशा',
    descEn: 'Until you turn notifications back on',
    descHi: 'जब तक आप फिर से चालू न करें',
  },
];

export function MuteDurationModal({
  visible,
  onClose,
  onSelect,
}: MuteDurationModalProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
        onPress={onClose}
      >
        <Pressable
          onPress={() => {}}
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.borderStrong },
          ]}
        >
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <BellOff size={18} color={colors.brand} />
              <Text style={[styles.title, { color: colors.text }]}>
                {tr('Mute notifications', 'नोटिफिकेशन म्यूट करें')}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={19} color={colors.muted} />
            </Pressable>
          </View>

          <Text style={[styles.sub, { color: colors.muted }]}>
            {tr(
              'Other members will not see that you muted this chat.',
              'अन्य सदस्यों को पता नहीं चलेगा कि आपने इस चैट को म्यूट किया है।'
            )}
          </Text>

          <View style={styles.list}>
            {OPTIONS.map((opt) => (
              <Pressable
                key={opt.key}
                onPress={() => {
                  onSelect(opt.key);
                  onClose();
                }}
                style={[
                  styles.optionRow,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Clock size={16} color={colors.brand} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.optionTitle, { color: colors.text }]}>
                    {tr(opt.labelEn, opt.labelHi)}
                  </Text>
                  <Text style={[styles.optionDesc, { color: colors.muted }]}>
                    {tr(opt.descEn, opt.descHi)}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  sub: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  list: {
    gap: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  optionDesc: {
    fontSize: 11.5,
    marginTop: 1,
  },
});

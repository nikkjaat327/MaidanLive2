import { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  BellOff,
  Calendar,
  Check,
  Clock,
  Infinity as InfinityIcon,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export type MuteDurationOption = '8h' | '1w' | 'always';

interface MuteDurationModalProps {
  visible: boolean;
  currentDuration?: MuteDurationOption | null;
  onClose: () => void;
  onSelect: (duration: MuteDurationOption) => void;
}

interface OptionMeta {
  key: MuteDurationOption;
  labelEn: string;
  labelHi: string;
  descEn: string;
  descHi: string;
  icon: 'clock' | 'calendar' | 'always';
}

const OPTIONS: OptionMeta[] = [
  {
    key: '8h',
    labelEn: '8 Hours',
    labelHi: '8 घंटे',
    descEn: 'Silence alerts temporarily',
    descHi: 'अस्थायी रूप से नोटिफिकेशन बंद करें',
    icon: 'clock',
  },
  {
    key: '1w',
    labelEn: '1 Week',
    labelHi: '1 सप्ताह',
    descEn: 'Mute for the next 7 days',
    descHi: 'अगले 7 दिनों के लिए म्यूट करें',
    icon: 'calendar',
  },
  {
    key: 'always',
    labelEn: 'Always',
    labelHi: 'हमेशा',
    descEn: 'Until you turn notifications back on',
    descHi: 'जब तक आप फिर से चालू न करें',
    icon: 'always',
  },
];

export function MuteDurationModal({
  visible,
  currentDuration,
  onClose,
  onSelect,
}: MuteDurationModalProps) {
  const { colors } = useTheme();
  const { tr } = useLanguage();

  const sheetH = Math.round(Dimensions.get('window').height * 0.55);
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      translateY.setValue(0);
    }
  }, [visible, translateY]);

  const dismissWithSlide = () => {
    Animated.timing(translateY, {
      toValue: sheetH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => onClose());
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) =>
        gs.dy > 4 && Math.abs(gs.dy) > Math.abs(gs.dx),
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) translateY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 90 || gs.vy > 0.7) {
          Animated.timing(translateY, {
            toValue: sheetH,
            duration: 170,
            useNativeDriver: true,
          }).start(() => onClose());
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            friction: 7,
            tension: 90,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const renderIcon = (icon: OptionMeta['icon']) => {
    switch (icon) {
      case 'clock':
        return <Clock size={18} color={colors.brand} />;
      case 'calendar':
        return <Calendar size={18} color={colors.brand} />;
      case 'always':
        return <InfinityIcon size={18} color={colors.brand} />;
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={dismissWithSlide}
    >
      <View
        style={[
          styles.overlay,
          { backgroundColor: colors.overlay || 'rgba(2,6,23,0.65)' },
        ]}
      >
        {/* Backdrop tap area — absolute fill so it doesn't affect sheet layout */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismissWithSlide}
        />

        {/* Sheet — fixed height, slides up from bottom */}
        <Animated.View
          style={[
            styles.sheet,
            {
              height: sheetH,
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong || colors.border,
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Drag zone + handle */}
          <View {...panResponder.panHandlers} style={styles.dragZone}>
            <View
              style={[
                styles.handle,
                { backgroundColor: colors.borderStrong || colors.border },
              ]}
            />
          </View>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerIconWrap}>
              <View
                style={[
                  styles.headerIcon,
                  { backgroundColor: colors.brandSoft },
                ]}
              >
                <BellOff size={18} color={colors.brand} />
              </View>
            </View>
            <View style={styles.headerTextWrap}>
              <Text
                style={[styles.title, { color: colors.text }]}
                numberOfLines={1}
              >
                {tr('Mute notifications', 'नोटिफिकेशन म्यूट करें')}
              </Text>
              <Text
                style={[styles.subtitle, { color: colors.muted }]}
                numberOfLines={1}
              >
                {tr('Choose how long to silence', 'कितने समय तक शांत रखें')}
              </Text>
            </View>
            <Pressable
              onPress={dismissWithSlide}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
              hitSlop={10}
            >
              <X size={18} color={colors.muted} />
            </Pressable>
          </View>

          {/* Privacy note banner */}
          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: colors.brandSoft,
                borderColor: colors.brandBorder || colors.brand,
              },
            ]}
          >
            <ShieldCheck size={15} color={colors.brand} />
            <Text style={[styles.infoBannerText, { color: colors.brand }]}>
              {tr(
                'Other members will not see that you muted this chat.',
                'अन्य सदस्यों को पता नहीं चलेगा कि आपने इस चैट को म्यूट किया है।'
              )}
            </Text>
          </View>

          {/* Options */}
          <View style={styles.list}>
            {OPTIONS.map((opt) => {
              const selected = currentDuration === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => {
                    onSelect(opt.key);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.optionRow,
                    {
                      backgroundColor: selected ? colors.brandSoft : colors.bg,
                      borderColor: selected ? colors.brand : colors.border,
                      borderWidth: selected ? 2 : 1,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.optionIconWrap,
                      {
                        backgroundColor: selected
                          ? colors.brand
                          : colors.surfaceMuted,
                      },
                    ]}
                  >
                    <View style={{ opacity: selected ? 0 : 1 }}>
                      {renderIcon(opt.icon)}
                    </View>
                    {selected ? (
                      <Check
                        size={16}
                        color="#FFFFFF"
                        strokeWidth={3}
                        style={{ position: 'absolute' }}
                      />
                    ) : null}
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={[styles.optionTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {tr(opt.labelEn, opt.labelHi)}
                    </Text>
                    <Text
                      style={[styles.optionDesc, { color: colors.muted }]}
                      numberOfLines={2}
                    >
                      {tr(opt.descEn, opt.descHi)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    overflow: 'hidden',
    paddingBottom: 24,
  },
  dragZone: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
  },

  /* Header — 3-column flex row */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  headerIconWrap: {
    flexShrink: 0,
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 16.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 11.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  /* Info banner */
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },

  /* Options */
  list: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 14,
    minHeight: 64,
  },
  optionIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    position: 'relative',
  },
  optionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  optionDesc: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
});
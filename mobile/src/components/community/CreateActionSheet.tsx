import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BookOpen,
  Building2,
  ChevronRight,
  CirclePlus,
  Image as ImageIcon,
  PlaySquare,
  Trophy,
  Type,
  Users,
  X,
  Zap,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';

export type CreateSheetAction =
  | 'quick_story'
  | 'create_post'
  | 'add_skill_drill'
  | 'create_tournament'
  | 'create_team'
  | 'add_academy'
  | 'quick_reel'
  | 'quick_photo'
  | 'quick_text';

interface CreateActionSheetProps {
  open: boolean;
  onClose: () => void;
  onSelect: (action: CreateSheetAction) => void;
}

export function CreateActionSheet({
  open,
  onClose,
  onSelect,
}: CreateActionSheetProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const translateY = useRef(new Animated.Value(520)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (open) {
      translateY.setValue(520);
      backdropOpacity.setValue(0);
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 190,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 240,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [open, translateY, backdropOpacity]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 520,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  };

  const handlePick = (action: CreateSheetAction) => {
    onClose();
    setTimeout(() => {
      onSelect(action);
    }, 120);
  };

  const cardSurface = (lightBg: string, lightBorder: string, darkBg: string, darkBorder: string) => ({
    backgroundColor: isDark ? darkBg : lightBg,
    borderColor: isDark ? darkBorder : lightBorder,
  });

  return (
    <Modal
      visible={open}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.root}>
        <Animated.View
          style={[
            styles.backdrop,
            { backgroundColor: colors.overlay, opacity: backdropOpacity },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: Math.max(16, insets.bottom + 12),
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={styles.dragPillWrap}>
            <View
              style={[
                styles.dragPill,
                { backgroundColor: isDark ? 'rgba(255,255,255,0.22)' : '#CBD5E1' },
              ]}
            />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetContent}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: colors.text }]}>Create</Text>
                <Text style={[styles.subtitle, { color: colors.muted }]}>
                  Share, organize and grow your sports community
                </Text>
              </View>
              <Pressable
                onPress={handleClose}
                style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
                hitSlop={8}
                accessibilityLabel="Close create sheet"
              >
                <X size={18} color={colors.icon} />
              </Pressable>
            </View>

            {/* Full-Width Add Huddle (Story) */}
            <Pressable
              onPress={() => handlePick('quick_story')}
              style={({ pressed }) => [
                styles.cardFull,
                {
                  backgroundColor: colors.brandSoft,
                  borderColor: colors.brandBorder,
                },
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.08)'
                      : 'rgba(255,255,255,0.85)',
                  },
                ]}
              >
                <CirclePlus size={21} color={colors.brand} />
              </View>
              <View style={styles.cardCopy}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  Add Huddle (Story)
                </Text>
                <Text style={[styles.cardSub, { color: colors.textBody }]}>
                  Share a 24h photo, short video or text story with editor
                </Text>
              </View>
              <ChevronRight size={17} color={colors.brand} />
            </Pressable>

            {/* 2x2 Action Grid */}
            <View style={styles.grid}>
              <Pressable
                onPress={() => handlePick('create_post')}
                style={({ pressed }) => [
                  styles.cardHalf,
                  cardSurface('#F0F9FF', '#BAE6FD', '#132238', 'rgba(56,189,248,0.28)'),
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.iconBoxSm,
                    { backgroundColor: isDark ? 'rgba(56,189,248,0.18)' : '#E0F2FE' },
                  ]}
                >
                  <ImageIcon size={18} color={isDark ? '#7DD3FC' : '#0369A1'} />
                </View>
                <View style={styles.cardCopy}>
                  <Text style={[styles.cardTitleSm, { color: colors.text }]}>
                    Create Post
                  </Text>
                  <Text
                    style={[styles.cardSubSm, { color: colors.muted }]}
                    numberOfLines={2}
                  >
                    Photos, filters & updates
                  </Text>
                </View>
                <ChevronRight size={15} color={isDark ? '#7DD3FC' : '#0284C7'} />
              </Pressable>

              <Pressable
                onPress={() => handlePick('add_skill_drill')}
                style={({ pressed }) => [
                  styles.cardHalf,
                  cardSurface('#EEF2FF', '#C7D2FE', '#1B1C38', 'rgba(129,140,248,0.28)'),
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.iconBoxSm,
                    { backgroundColor: isDark ? 'rgba(129,140,248,0.18)' : '#E0E7FF' },
                  ]}
                >
                  <BookOpen size={18} color={isDark ? '#A5B4FC' : '#4338CA'} />
                </View>
                <View style={styles.cardCopy}>
                  <Text style={[styles.cardTitleSm, { color: colors.text }]}>
                    Add Skill Drill
                  </Text>
                  <Text
                    style={[styles.cardSubSm, { color: colors.muted }]}
                    numberOfLines={2}
                  >
                    Training drill or match clip
                  </Text>
                </View>
                <ChevronRight size={15} color={isDark ? '#A5B4FC' : '#4F46E5'} />
              </Pressable>

              <Pressable
                onPress={() => handlePick('create_tournament')}
                style={({ pressed }) => [
                  styles.cardHalf,
                  cardSurface('#FFFBEB', '#FDE68A', '#262015', 'rgba(251,191,36,0.28)'),
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.iconBoxSm,
                    { backgroundColor: isDark ? 'rgba(251,191,36,0.18)' : '#FEF3C7' },
                  ]}
                >
                  <Trophy size={18} color={isDark ? '#FCD34D' : '#B45309'} />
                </View>
                <View style={styles.cardCopy}>
                  <Text style={[styles.cardTitleSm, { color: colors.text }]}>
                    Create Tournament
                  </Text>
                  <Text
                    style={[styles.cardSubSm, { color: colors.muted }]}
                    numberOfLines={2}
                  >
                    Teams, schedule & prizes
                  </Text>
                </View>
                <ChevronRight size={15} color={isDark ? '#FCD34D' : '#D97706'} />
              </Pressable>

              <Pressable
                onPress={() => handlePick('create_team')}
                style={({ pressed }) => [
                  styles.cardHalf,
                  cardSurface('#ECFDF5', '#A7F3D0', '#122620', 'rgba(52,211,153,0.28)'),
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.iconBoxSm,
                    { backgroundColor: isDark ? 'rgba(52,211,153,0.18)' : '#D1FAE5' },
                  ]}
                >
                  <Users size={18} color={isDark ? '#6EE7B7' : '#047857'} />
                </View>
                <View style={styles.cardCopy}>
                  <Text style={[styles.cardTitleSm, { color: colors.text }]}>
                    Create Team
                  </Text>
                  <Text
                    style={[styles.cardSubSm, { color: colors.muted }]}
                    numberOfLines={2}
                  >
                    Build your team & roster
                  </Text>
                </View>
                <ChevronRight size={15} color={isDark ? '#6EE7B7' : '#059669'} />
              </Pressable>
            </View>

            {/* Full-Width Add Academy */}
            <Pressable
              onPress={() => handlePick('add_academy')}
              style={({ pressed }) => [
                styles.cardFull,
                cardSurface('#FFF7ED', '#FED7AA', '#281B14', 'rgba(251,146,60,0.28)'),
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: isDark ? 'rgba(251,146,60,0.18)' : '#FFEDD5' },
                ]}
              >
                <Building2 size={20} color={colors.brand} />
              </View>
              <View style={styles.cardCopy}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  Add Academy
                </Text>
                <Text style={[styles.cardSub, { color: colors.textBody }]}>
                  Register your sports academy or coaching center
                </Text>
              </View>
              <ChevronRight size={17} color={colors.brand} />
            </Pressable>

            {/* Quick Create Strip */}
            <View
              style={[
                styles.quickWrap,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.inputBg,
                },
              ]}
            >
              <View style={styles.quickHeader}>
                <Zap size={14} color={colors.brand} fill={colors.brand} />
                <Text style={[styles.quickTitle, { color: colors.text }]}>
                  Quick Create
                </Text>
              </View>
              <View style={styles.quickRow}>
                <Pressable
                  onPress={() => handlePick('quick_story')}
                  style={({ pressed }) => [
                    styles.quickBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    pressed && styles.pressed,
                  ]}
                >
                  <CirclePlus size={14} color={colors.icon} />
                  <Text style={[styles.quickBtnText, { color: colors.text }]}>
                    Story
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => handlePick('quick_reel')}
                  style={({ pressed }) => [
                    styles.quickBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    pressed && styles.pressed,
                  ]}
                >
                  <PlaySquare size={14} color="#E11D48" />
                  <Text style={[styles.quickBtnText, { color: colors.text }]}>
                    Reel
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => handlePick('quick_photo')}
                  style={({ pressed }) => [
                    styles.quickBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    pressed && styles.pressed,
                  ]}
                >
                  <ImageIcon size={14} color="#059669" />
                  <Text style={[styles.quickBtnText, { color: colors.text }]}>
                    Photo
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => handlePick('quick_text')}
                  style={({ pressed }) => [
                    styles.quickBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    pressed && styles.pressed,
                  ]}
                >
                  <Type size={14} color="#9333EA" />
                  <Text style={[styles.quickBtnText, { color: colors.text }]}>
                    Text
                  </Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '88%',
    shadowColor: '#020617',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 20,
  },
  dragPillWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  dragPill: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  sheetContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 11,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardFull: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 13,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  cardHalf: {
    width: '48.3%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 12,
    minHeight: 82,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxSm: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardCopy: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  cardSub: {
    fontSize: 11.5,
    lineHeight: 15,
  },
  cardTitleSm: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  cardSubSm: {
    fontSize: 10.5,
    lineHeight: 14,
  },
  quickWrap: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10,
    marginTop: 2,
  },
  quickHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickTitle: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 4,
  },
  quickBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});

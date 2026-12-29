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
import { COLORS } from '../../theme/colors';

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
  const translateY = useRef(new Animated.Value(480)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (open) {
      translateY.setValue(480);
      backdropOpacity.setValue(0);
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 260,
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
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 480,
        duration: 190,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  };

  const handlePick = (action: CreateSheetAction) => {
    onClose();
    onSelect(action);
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              paddingBottom: Math.max(16, insets.bottom + 12),
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={styles.dragPillWrap}>
            <View style={styles.dragPill} />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetContent}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Create</Text>
                <Text style={styles.subtitle}>
                  Share, organize and grow your sports community
                </Text>
              </View>
              <Pressable
                onPress={handleClose}
                style={styles.closeBtn}
                hitSlop={8}
                accessibilityLabel="Close create sheet"
              >
                <X size={18} color="#475569" />
              </Pressable>
            </View>

            {/* Full-Width Add Huddle (Story) */}
            <Pressable
              onPress={() => handlePick('quick_story')}
              style={({ pressed }) => [
                styles.cardFull,
                styles.huddleCard,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.iconBox, { backgroundColor: '#FFEDD5' }]}>
                <CirclePlus size={20} color={COLORS.brandOrangeDark} />
              </View>
              <View style={styles.cardCopy}>
                <Text style={styles.cardTitle}>Add Huddle (Story)</Text>
                <Text style={styles.cardSub}>
                  Share a 24h photo, short video or text story
                </Text>
              </View>
              <ChevronRight size={17} color={COLORS.brandOrangeDark} />
            </Pressable>

            {/* 2x2 Action Grid */}
            <View style={styles.grid}>
              <Pressable
                onPress={() => handlePick('create_post')}
                style={({ pressed }) => [
                  styles.cardHalf,
                  { backgroundColor: '#F0F9FF', borderColor: '#BAE6FD' },
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.iconBoxSm, { backgroundColor: '#E0F2FE' }]}>
                  <ImageIcon size={18} color="#0369A1" />
                </View>
                <View style={styles.cardCopy}>
                  <Text style={styles.cardTitleSm}>Create Post</Text>
                  <Text style={styles.cardSubSm} numberOfLines={2}>
                    Share photos, updates or announcements
                  </Text>
                </View>
                <ChevronRight size={15} color="#0284C7" />
              </Pressable>

              <Pressable
                onPress={() => handlePick('add_skill_drill')}
                style={({ pressed }) => [
                  styles.cardHalf,
                  { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' },
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.iconBoxSm, { backgroundColor: '#E0E7FF' }]}>
                  <BookOpen size={18} color="#4338CA" />
                </View>
                <View style={styles.cardCopy}>
                  <Text style={styles.cardTitleSm}>Add Skill Drill</Text>
                  <Text style={styles.cardSubSm} numberOfLines={2}>
                    Share a training drill, match clip or tip
                  </Text>
                </View>
                <ChevronRight size={15} color="#4F46E5" />
              </Pressable>

              <Pressable
                onPress={() => handlePick('create_tournament')}
                style={({ pressed }) => [
                  styles.cardHalf,
                  { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.iconBoxSm, { backgroundColor: '#FEF3C7' }]}>
                  <Trophy size={18} color="#B45309" />
                </View>
                <View style={styles.cardCopy}>
                  <Text style={styles.cardTitleSm}>Create Tournament</Text>
                  <Text style={styles.cardSubSm} numberOfLines={2}>
                    Organize teams, schedule & prizes
                  </Text>
                </View>
                <ChevronRight size={15} color="#D97706" />
              </Pressable>

              <Pressable
                onPress={() => handlePick('create_team')}
                style={({ pressed }) => [
                  styles.cardHalf,
                  { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.iconBoxSm, { backgroundColor: '#D1FAE5' }]}>
                  <Users size={18} color="#047857" />
                </View>
                <View style={styles.cardCopy}>
                  <Text style={styles.cardTitleSm}>Create Team</Text>
                  <Text style={styles.cardSubSm} numberOfLines={2}>
                    Build your team and manage roster
                  </Text>
                </View>
                <ChevronRight size={15} color="#059669" />
              </Pressable>
            </View>

            {/* Full-Width Add Academy */}
            <Pressable
              onPress={() => handlePick('add_academy')}
              style={({ pressed }) => [
                styles.cardFull,
                styles.academyCard,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.iconBox, { backgroundColor: '#FFEDD5' }]}>
                <Building2 size={20} color={COLORS.brandOrangeDark} />
              </View>
              <View style={styles.cardCopy}>
                <Text style={styles.cardTitle}>Add Academy</Text>
                <Text style={styles.cardSub}>
                  Register your sports academy or coaching center
                </Text>
              </View>
              <ChevronRight size={17} color={COLORS.brandOrangeDark} />
            </Pressable>

            {/* Quick Create Strip */}
            <View style={styles.quickWrap}>
              <View style={styles.quickHeader}>
                <Zap size={14} color={COLORS.brand} fill={COLORS.brand} />
                <Text style={styles.quickTitle}>Quick Create</Text>
              </View>
              <View style={styles.quickRow}>
                <Pressable
                  onPress={() => handlePick('quick_story')}
                  style={({ pressed }) => [styles.quickBtn, pressed && styles.pressed]}
                >
                  <CirclePlus size={14} color="#334155" />
                  <Text style={styles.quickBtnText}>Story</Text>
                </Pressable>
                <Pressable
                  onPress={() => handlePick('quick_reel')}
                  style={({ pressed }) => [styles.quickBtn, pressed && styles.pressed]}
                >
                  <PlaySquare size={14} color="#E11D48" />
                  <Text style={styles.quickBtnText}>Reel</Text>
                </Pressable>
                <Pressable
                  onPress={() => handlePick('quick_photo')}
                  style={({ pressed }) => [styles.quickBtn, pressed && styles.pressed]}
                >
                  <ImageIcon size={14} color="#059669" />
                  <Text style={styles.quickBtnText}>Photo</Text>
                </Pressable>
                <Pressable
                  onPress={() => handlePick('quick_text')}
                  style={({ pressed }) => [styles.quickBtn, pressed && styles.pressed]}
                >
                  <Type size={14} color="#9333EA" />
                  <Text style={styles.quickBtnText}>Text</Text>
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
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2, 6, 23, 0.62)',
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: COLORS.lightBorder,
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
    backgroundColor: '#CBD5E1',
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
    color: COLORS.lightText,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: COLORS.lightMuted,
    fontSize: 12.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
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
  huddleCard: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
  },
  academyCard: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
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
    color: COLORS.lightText,
    fontSize: 14,
    fontWeight: '800',
  },
  cardSub: {
    color: '#475569',
    fontSize: 11.5,
    lineHeight: 15,
  },
  cardTitleSm: {
    color: COLORS.lightText,
    fontSize: 12.5,
    fontWeight: '800',
  },
  cardSubSm: {
    color: '#475569',
    fontSize: 10.5,
    lineHeight: 14,
  },
  quickWrap: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    backgroundColor: '#F8FAFC',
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
    color: COLORS.lightText,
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
    borderColor: COLORS.lightBorder,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 4,
  },
  quickBtnText: {
    color: '#1E293B',
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});

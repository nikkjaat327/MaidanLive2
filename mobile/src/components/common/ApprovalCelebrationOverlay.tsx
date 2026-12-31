import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  type AppStateStatus,
  Modal,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Award, BadgeCheck, Building2, Share2, Trophy, Users, X } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme, type ThemePalette } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  celebrationsApi,
  type ApprovalCelebrationItem,
} from '../../services/celebrationsApi';
import { triggerLightHaptic } from '../../utils/haptics';

function getEntityIcon(type: ApprovalCelebrationItem['entityType'], color: string) {
  switch (type) {
    case 'player':
      return <BadgeCheck size={34} color={color} />;
    case 'team':
      return <Users size={34} color={color} />;
    case 'tournament':
      return <Trophy size={34} color={color} />;
    case 'academy':
      return <Building2 size={34} color={color} />;
    default:
      return <Award size={34} color={color} />;
  }
}

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

function mapTargetRoute(rawRoute: string, entityType: string, entityId: string): string {
  const clean = (rawRoute || '').trim();
  if (clean.startsWith('/players/id/') || clean.startsWith('/players/')) return clean;
  if (clean.startsWith('/teams/') || clean.startsWith('/academies/') || clean.startsWith('/tournament/')) {
    return clean;
  }
  if (entityType === 'player') return '/my-player-id';
  if (entityType === 'academy' && entityId) return `/academies/${entityId}`;
  if (entityType === 'team' && entityId) return `/teams/${entityId}`;
  if (entityType === 'tournament' && entityId) return `/tournament/${entityId}`;
  return '/(tabs)/profile';
}

export function ApprovalCelebrationOverlay() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [queue, setQueue] = useState<ApprovalCelebrationItem[]>([]);
  const [busy, setBusy] = useState(false);
  const scaleAnim = useRef(new Animated.Value(0.86)).current;
  const burstAnim = useRef(new Animated.Value(0)).current;
  const lastFetchRef = useRef(0);

  const active = queue[0] ?? null;

  const fetchPending = useCallback(async () => {
    if (!user?.id) {
      setQueue([]);
      return;
    }
    const now = Date.now();
    if (now - lastFetchRef.current < 15_000) return;
    lastFetchRef.current = now;
    try {
      const items = await celebrationsApi.getPending();
      if (items.length > 0) setQueue(items);
    } catch {
      // Quietly ignore transient network failures on background check
    }
  }, [user?.id]);

  useEffect(() => {
    lastFetchRef.current = 0;
    void fetchPending();
  }, [fetchPending]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') void fetchPending();
    });
    return () => sub.remove();
  }, [fetchPending]);

  useEffect(() => {
    if (!active) return;
    triggerLightHaptic();
    scaleAnim.setValue(0.86);
    burstAnim.setValue(0);
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 75,
        useNativeDriver: true,
      }),
      Animated.timing(burstAnim, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
    ]).start();
  }, [active?.id, burstAnim, scaleAnim]);

  const dismissCurrent = useCallback(async () => {
    if (!active || busy) return;
    setBusy(true);
    const id = active.id;
    try {
      await celebrationsApi.acknowledge(id);
    } catch {
      // Remove locally so user isn't blocked if offline
    } finally {
      setQueue((prev) => prev.filter((item) => item.id !== id));
      setBusy(false);
    }
  }, [active, busy]);

  const handleOpenTarget = useCallback(async () => {
    if (!active) return;
    const target = mapTargetRoute(active.targetRoute, active.entityType, active.entityId);
    await dismissCurrent();
    router.push(target as never);
  }, [active, dismissCurrent]);

  const handleShare = useCallback(async () => {
    if (!active) return;
    triggerLightHaptic();
    try {
      await Share.share({
        title: active.title,
        message: `${active.title}\n${active.entityName} — ${active.message}\n#MaidanLive`,
      });
    } catch {
      // Cancelled by user
    }
  }, [active]);

  if (!active) return null;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => void dismissCurrent()}
    >
      <View style={styles.backdrop}>
        <Animated.View
          style={[styles.card, { transform: [{ scale: scaleAnim }] }]}
        >
          <Pressable
            onPress={() => void dismissCurrent()}
            hitSlop={10}
            style={styles.closeBtn}
            accessibilityLabel={tr('Close', 'बंद करें')}
          >
            <X size={18} color={colors.muted} />
          </Pressable>

          {/* Subtle celebratory ring burst */}
          <View style={styles.badgeWrap}>
            {BURST_ANGLES.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const translateX = burstAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, Math.cos(rad) * 52],
              });
              const translateY = burstAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, Math.sin(rad) * 52],
              });
              const opacity = burstAnim.interpolate({
                inputRange: [0, 0.25, 0.85, 1],
                outputRange: [0, 1, 0.8, 0],
              });
              const dotColor = deg % 90 === 0 ? colors.brand : colors.emerald;
              return (
                <Animated.View
                  key={deg}
                  style={[
                    styles.burstDot,
                    {
                      backgroundColor: dotColor,
                      opacity,
                      transform: [{ translateX }, { translateY }],
                    },
                  ]}
                />
              );
            })}
            <View style={styles.iconCircle}>
              {getEntityIcon(active.entityType, colors.brand)}
            </View>
          </View>

          <Text style={styles.kicker}>
            {tr('Approved on MaidanLive', 'मैदानलाइव पर वेरिफ़ाइड')}
          </Text>
          <Text style={styles.title}>{active.title}</Text>
          <Text style={styles.entityName}>{active.entityName}</Text>
          <Text style={styles.message}>{active.message}</Text>

          <View style={styles.actions}>
            <Pressable
              onPress={() => void handleOpenTarget()}
              disabled={busy}
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && { opacity: 0.9 },
              ]}
            >
              <Text style={styles.primaryBtnText}>
                {active.ctaLabel || tr('View Now', 'अभी देखें')}
              </Text>
            </Pressable>

            <View style={styles.secondaryRow}>
              <Pressable
                onPress={() => void handleShare()}
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Share2 size={15} color={colors.text} />
                <Text style={styles.secondaryBtnText}>{tr('Share', 'शेयर')}</Text>
              </Pressable>

              <Pressable
                onPress={() => void dismissCurrent()}
                disabled={busy}
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={styles.secondaryBtnText}>{tr('Done', 'हो गया')}</Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.scrim,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    },
    card: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: colors.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      paddingHorizontal: 22,
      paddingTop: 28,
      paddingBottom: 22,
      alignItems: 'center',
      gap: 8,
    },
    closeBtn: {
      position: 'absolute',
      top: 14,
      right: 14,
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeWrap: {
      width: 96,
      height: 96,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    burstDot: {
      position: 'absolute',
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    iconCircle: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.brandSoft,
      borderWidth: 2,
      borderColor: colors.brandBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    kicker: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.emerald,
    },
    title: {
      fontSize: 20,
      fontWeight: '800',
      color: colors.text,
      textAlign: 'center',
    },
    entityName: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.brand,
      textAlign: 'center',
    },
    message: {
      fontSize: 13.5,
      color: colors.textBody,
      textAlign: 'center',
      lineHeight: 20,
      marginTop: 2,
      marginBottom: 8,
    },
    actions: {
      width: '100%',
      gap: 10,
      marginTop: 4,
    },
    primaryBtn: {
      minHeight: 46,
      borderRadius: 12,
      backgroundColor: colors.brand,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    primaryBtnText: {
      fontSize: 14.5,
      fontWeight: '800',
      color: colors.white,
    },
    secondaryRow: {
      flexDirection: 'row',
      gap: 10,
    },
    secondaryBtn: {
      flex: 1,
      minHeight: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceElevated,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    secondaryBtnText: {
      fontSize: 13.5,
      fontWeight: '700',
      color: colors.text,
    },
  });

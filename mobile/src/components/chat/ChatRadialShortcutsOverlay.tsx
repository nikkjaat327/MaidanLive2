import { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { MessageCircle } from 'lucide-react-native';
import {
  useChatShortcuts,
  type ChatButtonRect,
} from '../../context/ChatShortcutsContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { TeamAvatar } from '../home/TeamAvatar';
import { triggerLightHaptic, triggerMediumHaptic } from '../../utils/haptics';

export const ARC_AVATAR_SIZE = 54;
export const ARC_RADIUS = 104;
export const ARC_HIT_RADIUS = 44;

export interface ArcPoint {
  cx: number;
  cy: number;
  angleDeg: number;
}

/**
 * Computes evenly spaced semicircular arc coordinates above the Chat button
 * so 1..5 shortcuts maintain equal angular gap and stay inside the viewport.
 */
export function computeRadialArcPoints(
  count: number,
  buttonRect: ChatButtonRect,
  screenWidth: number,
  screenHeight: number
): ArcPoint[] {
  const n = Math.min(Math.max(count, 0), 5);
  if (n === 0) return [];

  const btnCenterX = buttonRect.x + buttonRect.width / 2;
  const btnCenterY = buttonRect.y + buttonRect.height / 2;

  // Slightly nudge arc center inward if the button sits near the right edge
  // so all 5 avatars fit cleanly inside screen bounds just like the design.
  const halfAvatar = ARC_AVATAR_SIZE / 2;
  const minMargin = 14 + halfAvatar;
  const maxReach = n === 5 ? ARC_RADIUS * Math.cos((18 * Math.PI) / 180) : ARC_RADIUS * 0.78;
  const arcCenterX = Math.max(
    minMargin + maxReach * 0.55,
    Math.min(screenWidth - minMargin - maxReach, btnCenterX)
  );
  const arcCenterY = Math.min(screenHeight - 40, btnCenterY - 8);

  // Evenly distribute angles across the top semicircle
  let anglesDeg: number[] = [];
  if (n === 1) {
    anglesDeg = [90];
  } else if (n === 2) {
    anglesDeg = [120, 60];
  } else if (n === 3) {
    anglesDeg = [138, 90, 42];
  } else if (n === 4) {
    anglesDeg = [150, 110, 70, 30];
  } else {
    anglesDeg = [164, 127, 90, 53, 16];
  }

  // Slightly adjust radius on very narrow screens so avatars never touch
  const safeRadius = Math.max(82, Math.min(ARC_RADIUS, (screenWidth - 76) * 0.34));

  return anglesDeg.map((deg) => {
    const rad = (deg * Math.PI) / 180;
    const rawX = arcCenterX + safeRadius * Math.cos(rad);
    const rawY = arcCenterY - safeRadius * Math.sin(rad);
    return {
      cx: Math.max(minMargin, Math.min(screenWidth - minMargin, rawX)),
      cy: Math.max(halfAvatar + 48, rawY),
      angleDeg: deg,
    };
  });
}

export function findHoveredShortcutIndex(
  moveX: number,
  moveY: number,
  points: ArcPoint[]
): number | null {
  let bestIdx: number | null = null;
  let bestDist = ARC_HIT_RADIUS;
  for (let i = 0; i < points.length; i++) {
    const dx = moveX - points[i].cx;
    const dy = moveY - points[i].cy;
    const dist = Math.hypot(dx, dy);
    if (dist <= bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function ChatRadialShortcutsOverlay() {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const { colors } = useTheme();
  const { tr } = useLanguage();
  const {
    inAppShortcuts,
    coachmarkActive,
    radialState,
    setRadialState,
    chatButtonRect,
    getNickname,
    dismissCoachmark,
    openShortcutConversation,
  } = useChatShortcuts();

  const openAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const tooltipBounce = useRef(new Animated.Value(0)).current;
  const tooltipShake = useRef(new Animated.Value(0)).current;
  const coachHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const coachRadialActiveRef = useRef(false);
  const coachHoveredRef = useRef<number | null>(null);

  const activeRect = radialState.buttonRect || chatButtonRect;
  const points = useMemo(
    () =>
      activeRect
        ? computeRadialArcPoints(
            inAppShortcuts.length,
            activeRect,
            screenWidth,
            screenHeight
          )
        : [],
    [activeRect, inAppShortcuts.length, screenWidth, screenHeight]
  );

  // Refs for coachmark PanResponder closure
  const pointsRef = useRef(points);
  pointsRef.current = points;
  const shortcutsRef = useRef(inAppShortcuts);
  shortcutsRef.current = inAppShortcuts;
  const rectRef = useRef(activeRect);
  rectRef.current = activeRect;

  // Animate radial arc spring open / close
  useEffect(() => {
    Animated.spring(openAnim, {
      toValue: radialState.visible ? 1 : 0,
      friction: 7,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [radialState.visible, openAnim]);

  // Animate pulsing halo & tooltip bounce while forced coachmark is active
  useEffect(() => {
    if (!coachmarkActive || radialState.visible) {
      pulseAnim.stopAnimation();
      tooltipBounce.stopAnimation();
      return;
    }
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1050,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 950,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    const bounceLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(tooltipBounce, {
          toValue: -6,
          duration: 620,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(tooltipBounce, {
          toValue: 0,
          duration: 620,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();
    bounceLoop.start();
    return () => {
      pulseLoop.stop();
      bounceLoop.stop();
    };
  }, [coachmarkActive, radialState.visible, pulseAnim, tooltipBounce]);

  useEffect(() => {
    return () => {
      if (coachHoldTimerRef.current) clearTimeout(coachHoldTimerRef.current);
    };
  }, []);

  const shakeCoachTooltip = () => {
    triggerLightHaptic();
    tooltipShake.setValue(0);
    Animated.sequence([
      Animated.timing(tooltipShake, { toValue: -7, duration: 55, useNativeDriver: true }),
      Animated.timing(tooltipShake, { toValue: 7, duration: 55, useNativeDriver: true }),
      Animated.timing(tooltipShake, { toValue: -4, duration: 45, useNativeDriver: true }),
      Animated.timing(tooltipShake, { toValue: 0, duration: 45, useNativeDriver: true }),
    ]).start();
  };

  // Dedicated PanResponder on the forced coachmark spotlight Chat button
  // so holding it immediately completes the coachmark and opens the radial arc
  // under the exact same finger press!
  const coachPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          coachRadialActiveRef.current = false;
          coachHoveredRef.current = null;
          if (coachHoldTimerRef.current) clearTimeout(coachHoldTimerRef.current);
          coachHoldTimerRef.current = setTimeout(() => {
            coachRadialActiveRef.current = true;
            triggerMediumHaptic();
            void dismissCoachmark();
            setRadialState({
              visible: true,
              buttonRect: rectRef.current,
              hoveredIndex: null,
            });
          }, 230);
        },
        onPanResponderMove: (_evt, gs) => {
          if (!coachRadialActiveRef.current) return;
          const idx = findHoveredShortcutIndex(gs.moveX, gs.moveY, pointsRef.current);
          if (idx !== coachHoveredRef.current) {
            coachHoveredRef.current = idx;
            if (idx !== null) triggerLightHaptic();
            setRadialState((curr) =>
              curr.visible ? { ...curr, hoveredIndex: idx } : curr
            );
          }
        },
        onPanResponderRelease: () => {
          if (coachHoldTimerRef.current) {
            clearTimeout(coachHoldTimerRef.current);
            coachHoldTimerRef.current = null;
          }
          if (!coachRadialActiveRef.current) {
            shakeCoachTooltip();
            return;
          }
          const pickedIdx = coachHoveredRef.current;
          const picked =
            pickedIdx !== null ? shortcutsRef.current[pickedIdx] : undefined;
          coachRadialActiveRef.current = false;
          coachHoveredRef.current = null;
          setRadialState({ visible: false, buttonRect: null, hoveredIndex: null });
          if (picked) {
            triggerLightHaptic();
            openShortcutConversation(picked.conversationId);
          }
        },
        onPanResponderTerminate: () => {
          if (coachHoldTimerRef.current) {
            clearTimeout(coachHoldTimerRef.current);
            coachHoldTimerRef.current = null;
          }
          if (coachRadialActiveRef.current) {
            coachRadialActiveRef.current = false;
            coachHoveredRef.current = null;
            setRadialState({ visible: false, buttonRect: null, hoveredIndex: null });
          }
        },
      }),
    [dismissCoachmark, openShortcutConversation, setRadialState]
  );

  const showRadial = radialState.visible && Boolean(activeRect);
  const showCoachmark = coachmarkActive && !radialState.visible && Boolean(chatButtonRect);

  if (!showRadial && !showCoachmark) {
    return null;
  }

  const btnRect = activeRect!;
  const btnCenterX = btnRect.x + btnRect.width / 2;
  const btnCenterY = btnRect.y + btnRect.height / 2;
  const haloSize = 62;
  const haloLeft = btnCenterX - haloSize / 2;
  const haloTop = btnCenterY - haloSize / 2;

  const hoveredShortcut =
    radialState.hoveredIndex !== null ? inAppShortcuts[radialState.hoveredIndex] : undefined;

  return (
    <View
      style={styles.rootOverlay}
      pointerEvents="auto"
      accessibilityViewIsModal
    >
      {/* Full-screen dark dim backdrop — blocks all background interactions */}
      <Animated.View
        style={[
          styles.dimBackdrop,
          {
            backgroundColor: showRadial ? 'rgba(0,0,0,0.62)' : 'rgba(0,0,0,0.48)',
            opacity: showRadial ? openAnim : 1,
          },
        ]}
        pointerEvents="auto"
        onStartShouldSetResponder={() => true}
        onResponderRelease={() => {
          if (showCoachmark) {
            shakeCoachTooltip();
          } else {
            setRadialState({ visible: false, buttonRect: null, hoveredIndex: null });
          }
        }}
      />

      {/* Soft warm orange ambient glow radiating above Chat button */}
      {showRadial && inAppShortcuts.length > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ambientGlow,
            {
              left: btnCenterX - 115,
              top: btnCenterY - 170,
              opacity: openAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 0.52],
              }),
              transform: [
                {
                  scale: openAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.55, 1],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}

      {/* Radial Arc Avatars (MAX 5 real user chats — NO mock data!) */}
      {showRadial && inAppShortcuts.length > 0
        ? inAppShortcuts.map((shortcut, idx) => {
            const pt = points[idx];
            if (!pt) return null;
            const isHovered = radialState.hoveredIndex === idx;
            const displayName = getNickname(shortcut.conversationId) || shortcut.name;
            const dxFromBtn = btnCenterX - pt.cx;
            const dyFromBtn = btnCenterY - pt.cy;

            const tx = openAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [dxFromBtn, 0],
            });
            const ty = openAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [dyFromBtn, 0],
            });
            const scale = openAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.3, isHovered ? 1.28 : 1],
            });

            return (
              <Animated.View
                key={shortcut.conversationId}
                pointerEvents="none"
                style={[
                  styles.avatarNode,
                  {
                    left: pt.cx - (ARC_AVATAR_SIZE + 11) / 2,
                    top: pt.cy - (ARC_AVATAR_SIZE + 11) / 2,
                    opacity: openAnim,
                    transform: [{ translateX: tx }, { translateY: ty }, { scale }],
                    zIndex: isHovered ? 40 : 20 + idx,
                  },
                ]}
              >
                {/* Floating nickname/name pill when finger slides onto this shortcut */}
                {isHovered ? (
                  <View style={styles.hoveredLabelPill}>
                    <Text style={styles.hoveredLabelText} numberOfLines={1}>
                      {displayName}
                    </Text>
                  </View>
                ) : null}

                <View
                  style={[
                    styles.avatarRing,
                    {
                      borderColor: isHovered ? '#FF6B00' : '#FFF7ED',
                      shadowColor: '#FF6B00',
                      shadowOpacity: isHovered ? 0.95 : 0.65,
                      shadowRadius: isHovered ? 16 : 10,
                    },
                  ]}
                >
                  <TeamAvatar
                    name={displayName}
                    logoUrl={shortcut.avatarUrl}
                    size={ARC_AVATAR_SIZE}
                  />
                </View>
              </Animated.View>
            );
          })
        : null}

      {/* Empty helper pill if user long-presses Chat with 0 shortcuts */}
      {showRadial && inAppShortcuts.length === 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.emptyHintPill,
            {
              left: Math.max(16, Math.min(screenWidth - 236, btnCenterX - 110)),
              top: Math.max(60, btnCenterY - 102),
              opacity: openAnim,
            },
          ]}
        >
          <Text style={styles.emptyHintText}>
            {tr(
              'No shortcuts yet · Long-press a chat to add',
              'कोई शॉर्टकट नहीं · जोड़ने के लिए चैट दबाकर रखें'
            )}
          </Text>
        </Animated.View>
      ) : null}

      {/* Subtle release-to-open instruction pill when arc is open & nothing hovered */}
      {showRadial && inAppShortcuts.length > 0 && !hoveredShortcut ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.slideHintPill,
            {
              left: Math.max(16, Math.min(screenWidth - 196, btnCenterX - 90)),
              top: Math.max(52, btnCenterY - 210),
              opacity: openAnim,
            },
          ]}
        >
          <Text style={styles.slideHintText}>
            {tr('Slide to open chat', 'चैट खोलने के लिए स्लाइड करें')}
          </Text>
        </Animated.View>
      ) : null}

      {/* Pulsing ring around Chat button during forced coachmark */}
      {showCoachmark ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pulseRing,
            {
              left: haloLeft - 10,
              top: haloTop - 10,
              width: haloSize + 20,
              height: haloSize + 20,
              borderRadius: (haloSize + 20) / 2,
              opacity: pulseAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.85, 0],
              }),
              transform: [
                {
                  scale: pulseAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.92, 1.55],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}

      {/* Animated "Tap and hold" tooltip pill pointing at the Chat button */}
      {showCoachmark ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.coachTooltipWrap,
            {
              left: Math.max(16, Math.min(screenWidth - 176, btnCenterX - 80)),
              top: Math.max(60, haloTop - 62),
              transform: [
                { translateY: tooltipBounce },
                { translateX: tooltipShake },
              ],
            },
          ]}
        >
          <View style={styles.coachTooltipBubble}>
            <Text style={styles.coachTooltipTitle}>
              {tr('Tap and hold', 'टैप और होल्ड करें')}
            </Text>
            <Text style={styles.coachTooltipSub}>
              {tr('to open chat shortcuts', 'चैट शॉर्टकट खोलने के लिए')}
            </Text>
          </View>
          <View
            style={[
              styles.coachArrow,
              {
                marginLeft: Math.max(
                  14,
                  Math.min(130, btnCenterX - Math.max(16, Math.min(screenWidth - 176, btnCenterX - 80)) - 7)
                ),
              },
            ]}
          />
        </Animated.View>
      ) : null}

      {/* Elevated glowing white/orange Chat button spotlight */}
      <View
        {...(showCoachmark ? coachPanResponder.panHandlers : {})}
        pointerEvents={showCoachmark ? 'auto' : 'none'}
        style={[
          styles.glowChatBtn,
          {
            left: haloLeft,
            top: haloTop,
            width: haloSize,
            height: haloSize,
            borderRadius: haloSize / 2,
            borderColor: showCoachmark ? '#FF6B00' : 'rgba(255,107,0,0.45)',
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={tr('Tap and hold for chat shortcuts', 'चैट शॉर्टकट के लिए टैप और होल्ड करें')}
      >
        <MessageCircle
          size={24}
          color={colors.brand || '#EA580C'}
          strokeWidth={2.5}
        />
        <Text style={[styles.glowChatLabel, { color: colors.brand || '#EA580C' }]}>
          {tr('Chat', 'चैट')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rootOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
  },
  dimBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  ambientGlow: {
    position: 'absolute',
    width: 230,
    height: 220,
    borderRadius: 115,
    backgroundColor: '#F97316',
    shadowColor: '#F97316',
    shadowOpacity: 0.9,
    shadowRadius: 48,
    shadowOffset: { width: 0, height: 0 },
  },
  avatarNode: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarRing: {
    padding: 3,
    borderRadius: 40,
    borderWidth: 2.5,
    backgroundColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  hoveredLabelPill: {
    position: 'absolute',
    top: -32,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#FF6B00',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    maxWidth: 132,
    zIndex: 50,
    elevation: 14,
  },
  hoveredLabelText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
  },
  glowChatBtn: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    shadowColor: '#FF6B00',
    shadowOpacity: 0.85,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 18,
    zIndex: 50,
  },
  glowChatLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: -0.1,
  },
  pulseRing: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: '#FF8A34',
    backgroundColor: 'rgba(255,107,0,0.16)',
    zIndex: 45,
  },
  coachTooltipWrap: {
    position: 'absolute',
    width: 160,
    zIndex: 60,
    elevation: 20,
  },
  coachTooltipBubble: {
    backgroundColor: '#EA580C',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 14,
  },
  coachTooltipTitle: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '900',
  },
  coachTooltipSub: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 1,
  },
  coachArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#EA580C',
  },
  emptyHintPill: {
    position: 'absolute',
    width: 220,
    backgroundColor: 'rgba(15,23,42,0.92)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
  },
  emptyHintText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  slideHintPill: {
    position: 'absolute',
    width: 180,
    backgroundColor: 'rgba(15,23,42,0.78)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
  },
  slideHintText: {
    color: '#FFF7ED',
    fontSize: 11,
    fontWeight: '700',
  },
});

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  useChatShortcuts,
  type ChatButtonRect,
} from '../../context/ChatShortcutsContext';
import { useLanguage } from '../../context/LanguageContext';
import { TeamAvatar } from '../home/TeamAvatar';
import { triggerLightHaptic, triggerMediumHaptic } from '../../utils/haptics';

export const ARC_AVATAR_SIZE = 54;
export const ARC_RADIUS = 104;
export const ARC_HIT_RADIUS = 46;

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

  const halfAvatar = ARC_AVATAR_SIZE / 2;
  const minMargin = 14 + halfAvatar;
  const maxReach = n === 5 ? ARC_RADIUS * Math.cos((18 * Math.PI) / 180) : ARC_RADIUS * 0.78;
  const arcCenterX = Math.max(
    minMargin + maxReach * 0.55,
    Math.min(screenWidth - minMargin - maxReach, btnCenterX)
  );
  const arcCenterY = Math.min(screenHeight - 40, btnCenterY - 8);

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
  // Keep tour hit-responder mounted & active for the ENTIRE hold -> slide -> release cycle
  const [tourDragging, setTourDragging] = useState(false);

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

  const pointsRef = useRef(points);
  pointsRef.current = points;
  const shortcutsRef = useRef(inAppShortcuts);
  shortcutsRef.current = inAppShortcuts;
  const rectRef = useRef(activeRect);
  rectRef.current = activeRect;

  useEffect(() => {
    Animated.spring(openAnim, {
      toValue: radialState.visible ? 1 : 0,
      friction: 7,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [radialState.visible, openAnim]);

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

  // Dedicated transparent PanResponder placed directly over the REAL Chat button
  // during the first-time tour. We do NOT dismiss the tour until release/terminate,
  // so sliding across shortcut avatars works seamlessly inside the tour!
  const coachPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          coachRadialActiveRef.current = false;
          coachHoveredRef.current = null;
          setTourDragging(true);
          if (coachHoldTimerRef.current) clearTimeout(coachHoldTimerRef.current);
          coachHoldTimerRef.current = setTimeout(() => {
            coachRadialActiveRef.current = true;
            triggerMediumHaptic();
            setRadialState({
              visible: true,
              buttonRect: rectRef.current,
              hoveredIndex: null,
            });
          }, 220);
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
          const wasRadial = coachRadialActiveRef.current;
          const pickedIdx = coachHoveredRef.current;
          const picked =
            wasRadial && pickedIdx !== null ? shortcutsRef.current[pickedIdx] : undefined;
          coachRadialActiveRef.current = false;
          coachHoveredRef.current = null;
          setTourDragging(false);
          if (!wasRadial) {
            shakeCoachTooltip();
            return;
          }
          setRadialState({ visible: false, buttonRect: null, hoveredIndex: null });
          void dismissCoachmark();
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
          const wasRadial = coachRadialActiveRef.current;
          coachRadialActiveRef.current = false;
          coachHoveredRef.current = null;
          setTourDragging(false);
          if (wasRadial) {
            setRadialState({ visible: false, buttonRect: null, hoveredIndex: null });
            void dismissCoachmark();
          }
        },
      }),
    [dismissCoachmark, openShortcutConversation, setRadialState]
  );

  const showRadial = radialState.visible && Boolean(activeRect);
  const showCoachmark = coachmarkActive && Boolean(chatButtonRect);
  const keepTourHitArea = showCoachmark || tourDragging;

  if (!showRadial && !keepTourHitArea) {
    return null;
  }

  const btnRect = activeRect!;
  const btnCenterX = btnRect.x + btnRect.width / 2;
  const btnCenterY = btnRect.y + btnRect.height / 2;
  const ringLeft = Math.max(0, btnRect.x - 2);
  const ringTop = Math.max(0, btnRect.y - 2);
  const ringW = btnRect.width + 4;
  const ringH = btnRect.height + 4;

  const hoveredShortcut =
    radialState.hoveredIndex !== null ? inAppShortcuts[radialState.hoveredIndex] : undefined;

  return (
    <View
      style={styles.rootOverlay}
      pointerEvents="box-none"
      accessibilityViewIsModal
    >
      {/* Dim overlay:
          - During first-time tour (before holding): 4-panel cutout leaves the REAL Chat button
            100% visible in its original place with NO duplicate button, while blocking every other action!
          - While radial arc is open: subtle dark dim above the bottom bar area so the real Chat button stays visible */}
      {showRadial ? (
        <Animated.View
          style={[
            styles.dimBackdrop,
            {
              backgroundColor: 'rgba(0,0,0,0.58)',
              opacity: openAnim,
            },
          ]}
          pointerEvents={tourDragging ? 'none' : 'auto'}
          onStartShouldSetResponder={() => !tourDragging}
          onResponderRelease={() => {
            if (!tourDragging) {
              setRadialState({ visible: false, buttonRect: null, hoveredIndex: null });
            }
          }}
        />
      ) : (
        <>
          {/* Top dim blocker */}
          <View
            style={[
              styles.cutoutBlocker,
              { top: 0, left: 0, right: 0, height: Math.max(0, btnRect.y) },
            ]}
            pointerEvents="auto"
            onStartShouldSetResponder={() => true}
            onResponderRelease={shakeCoachTooltip}
          />
          {/* Bottom dim blocker */}
          <View
            style={[
              styles.cutoutBlocker,
              { top: btnRect.y + btnRect.height, left: 0, right: 0, bottom: 0 },
            ]}
            pointerEvents="auto"
            onStartShouldSetResponder={() => true}
            onResponderRelease={shakeCoachTooltip}
          />
          {/* Left dim blocker */}
          <View
            style={[
              styles.cutoutBlocker,
              { top: btnRect.y, left: 0, width: Math.max(0, btnRect.x), height: btnRect.height },
            ]}
            pointerEvents="auto"
            onStartShouldSetResponder={() => true}
            onResponderRelease={shakeCoachTooltip}
          />
          {/* Right dim blocker */}
          <View
            style={[
              styles.cutoutBlocker,
              {
                top: btnRect.y,
                left: btnRect.x + btnRect.width,
                right: 0,
                height: btnRect.height,
              },
            ]}
            pointerEvents="auto"
            onStartShouldSetResponder={() => true}
            onResponderRelease={shakeCoachTooltip}
          />
        </>
      )}

      {/* Radial Arc Avatars — clean circular DPs with NO orange background blob behind them */}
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
                    left: pt.cx - (ARC_AVATAR_SIZE + 10) / 2,
                    top: pt.cy - (ARC_AVATAR_SIZE + 10) / 2,
                    opacity: openAnim,
                    transform: [{ translateX: tx }, { translateY: ty }, { scale }],
                    zIndex: isHovered ? 40 : 20 + idx,
                  },
                ]}
              >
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
                      borderColor: isHovered ? '#FF6B00' : '#FFFFFF',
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

      {/* Slide instruction pill when arc is open & nothing hovered */}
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

      {/* Clean pulsing outline directly around the REAL Chat button during first-time tour */}
      {showCoachmark && !showRadial ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.highlightBorder,
            {
              left: ringLeft,
              top: ringTop,
              width: ringW,
              height: ringH,
              borderRadius: 16,
              opacity: pulseAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.95, 0.25],
              }),
              transform: [
                {
                  scale: pulseAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.98, 1.18],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}

      {/* Animated "Tap and hold" tooltip pointing down at the REAL Chat button */}
      {showCoachmark && !showRadial ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.coachTooltipWrap,
            {
              left: Math.max(16, Math.min(screenWidth - 176, btnCenterX - 80)),
              top: Math.max(60, btnRect.y - 62),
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
              {tr('then slide to a chat', 'फिर चैट पर स्लाइड करें')}
            </Text>
          </View>
          <View
            style={[
              styles.coachArrow,
              {
                marginLeft: Math.max(
                  14,
                  Math.min(
                    130,
                    btnCenterX -
                      Math.max(16, Math.min(screenWidth - 176, btnCenterX - 80)) -
                      7
                  )
                ),
              },
            ]}
          />
        </Animated.View>
      ) : null}

      {/* Invisible touch-capture overlay strictly over the REAL Chat button during the first-time tour.
          NO duplicate Chat button is rendered — the real Chat button stays in place underneath! */}
      {keepTourHitArea ? (
        <View
          {...coachPanResponder.panHandlers}
          pointerEvents="auto"
          style={[
            styles.transparentHitBox,
            {
              left: btnRect.x,
              top: btnRect.y,
              width: btnRect.width,
              height: btnRect.height,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={tr(
            'Tap and hold for chat shortcuts',
            'चैट शॉर्टकट के लिए टैप और होल्ड करें'
          )}
        />
      ) : null}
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
  cutoutBlocker: {
    position: 'absolute',
    backgroundColor: 'rgba(0,0,0,0.48)',
  },
  avatarNode: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarRing: {
    padding: 2.5,
    borderRadius: 40,
    borderWidth: 2.5,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 10,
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
  highlightBorder: {
    position: 'absolute',
    borderWidth: 2.5,
    borderColor: '#FF6B00',
    zIndex: 45,
  },
  transparentHitBox: {
    position: 'absolute',
    backgroundColor: 'transparent',
    zIndex: 60,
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

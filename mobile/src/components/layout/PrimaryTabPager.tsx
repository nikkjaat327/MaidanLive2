import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { usePathname } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import {
  isPrimaryPathname,
  PagerSlotProvider,
  PRIMARY_TABS,
  usePrimaryPager,
} from '../../context/PrimaryPagerContext';
import { HomeScreenContent } from '../../../app/(tabs)/index';
import { UpdatesScreenContent } from '../../../app/updates/index';
import { MessagesScreenContent } from '../../../app/messages';
import { ReelsScreenContent } from '../../../app/(tabs)/reels';

/**
 * True Instagram-style horizontal side-by-side tab pager for the 4 primary tabs:
 * Home <-> Explore <-> Chat <-> Skills.
 *
 * Adjacent tabs stay mounted side-by-side so dragging reveals both tabs at 60fps
 * with zero empty gap or route-replace jump.
 */
export function PrimaryTabPager({ visible }: { visible: boolean }) {
  const { width } = useWindowDimensions();
  const pathname = usePathname() || '/';
  const { colors } = useTheme();
  const pager = usePrimaryPager();

  const pagerRef = useRef(pager);
  pagerRef.current = pager;

  const lastPathnameRef = useRef<string | null>(null);
  const initialAlignedRef = useRef(false);
  const scrollRef = useRef<any>(null);
  const isSnappingRef = useRef(false);

  const [visited, setVisited] = useState<Set<number>>(() => new Set([0, 1]));

  const pageWidth = Math.max(1, width);

  /* ══════════════════════════════════════════════════════════════
   * Sync page width to pager
   * ══════════════════════════════════════════════════════════════ */
  useEffect(() => {
    pagerRef.current?.setPageWidth(pageWidth);
  }, [pageWidth]);

  /* ══════════════════════════════════════════════════════════════
   * Visibility transitions — align to pending tab when shown
   * ══════════════════════════════════════════════════════════════ */
  useEffect(() => {
    const p = pagerRef.current;
    if (!p) return;
    p.setIsPagerVisible(visible);
    if (visible) {
      const targetTab =
        p.pendingTabRef.current || PRIMARY_TABS[p.activeIndex] || 'home';
      const id = requestAnimationFrame(() => {
        p.goToTab(targetTab, false);
      });
      return () => cancelAnimationFrame(id);
    }
  }, [visible]);

  /* ══════════════════════════════════════════════════════════════
   * Visit tracking — pre-mount neighboring tabs
   * ══════════════════════════════════════════════════════════════ */
  const activeIdx = pager?.activeIndex ?? 0;
  const hasChatLaunch = Boolean(pager?.chatLaunchTarget);

  useEffect(() => {
    setVisited((prev) => {
      const next = new Set(prev);
      let changed = false;
      // Pre-mount ±1 neighbors
      for (const candidate of [activeIdx - 1, activeIdx, activeIdx + 1]) {
        if (
          candidate >= 0 &&
          candidate < PRIMARY_TABS.length &&
          !next.has(candidate)
        ) {
          next.add(candidate);
          changed = true;
        }
      }
      // Chat launch always needs chat tab mounted
      if (hasChatLaunch && !next.has(2)) {
        next.add(2);
        changed = true;
      }
      return changed ? next : prev;
    });
  }, [activeIdx, hasChatLaunch]);

  // Dismiss any lingering keyboard when switching primary tabs so off-screen inputs never pop on Home
  const prevActiveIdxRef = useRef(activeIdx);
  useEffect(() => {
    if (prevActiveIdxRef.current !== activeIdx) {
      prevActiveIdxRef.current = activeIdx;
      Keyboard.dismiss();
    }
  }, [activeIdx]);

  /* ══════════════════════════════════════════════════════════════
   * Pathname → active tab sync (with back-button preservation)
   *
   * Rules:
   *  1. Pending tab ref takes priority (set by GlobalBottomBar)
   *  2. Chat launch target forces chat tab
   *  3. Initial mount aligns to matched path
   *  4. Returning from non-primary screen preserves last active tab
   *  5. Otherwise align to matched path
   * ══════════════════════════════════════════════════════════════ */
  useEffect(() => {
    const p = pagerRef.current;
    if (!p) return;

    const matchedTab = isPrimaryPathname(pathname);
    if (!matchedTab) {
      lastPathnameRef.current = null;
      return;
    }

    const pending = p.pendingTabRef.current;
    if (pending) {
      p.pendingTabRef.current = null;
      lastPathnameRef.current = pathname;
      p.goToTab(pending, false);
      return;
    }

    if (p.chatLaunchTarget && matchedTab === 'chat') {
      lastPathnameRef.current = pathname;
      p.goToTab('chat', false);
      return;
    }

    // Initial align
    if (lastPathnameRef.current === null && !initialAlignedRef.current) {
      initialAlignedRef.current = true;
      lastPathnameRef.current = pathname;
      p.goToTab(matchedTab, false);
      return;
    }

    if (lastPathnameRef.current !== pathname) {
      const prevWasNonPrimary = lastPathnameRef.current === null;
      lastPathnameRef.current = pathname;
      if (prevWasNonPrimary) {
        // Returning from a stack screen (Profile, Match, etc.) — stay on
        // whichever tab the user was last viewing
        p.goToTab(PRIMARY_TABS[p.activeIndex] || matchedTab, false);
      } else {
        p.goToTab(matchedTab, false);
      }
    }
  }, [pathname]);

  /* ══════════════════════════════════════════════════════════════
   * Width changes (rotation / resize) — re-align scroll
   * ══════════════════════════════════════════════════════════════ */
  useEffect(() => {
    const p = pagerRef.current;
    if (!p) return;
    const targetX = p.activeIndex * pageWidth;
    p.scrollX.setValue(targetX);
    // Only re-align the native ScrollView if we have a ref
    try {
      scrollRef.current?.scrollTo?.({ x: targetX, animated: false });
    } catch {
      // Non-fatal
    }
    p.goToTab(PRIMARY_TABS[p.activeIndex] || 'home', false);
  }, [pageWidth]);

  /* ══════════════════════════════════════════════════════════════
   * Scroll → active index sync
   * ══════════════════════════════════════════════════════════════ */
  const handleMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const p = pagerRef.current;
      if (!p) return;
      isSnappingRef.current = false;
      const offsetX = e.nativeEvent.contentOffset.x;
      const nextIdx = Math.round(offsetX / pageWidth);
      const clamped = Math.max(0, Math.min(PRIMARY_TABS.length - 1, nextIdx));
      p.scrollX.setValue(clamped * pageWidth);
      if (clamped !== p.activeIndex) {
        Keyboard.dismiss();
        p.setActiveIndexSilent(clamped);
      }
    },
    [pageWidth]
  );

  const handleScrollEndDrag = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const p = pagerRef.current;
      if (!p) return;
      const vx = Math.abs(e.nativeEvent.velocity?.x ?? 0);
      if (vx > 0.15) {
        // Momentum will settle it
        return;
      }
      const offsetX = e.nativeEvent.contentOffset.x;
      const nextIdx = Math.round(offsetX / pageWidth);
      const clamped = Math.max(0, Math.min(PRIMARY_TABS.length - 1, nextIdx));
      if (clamped !== p.activeIndex) {
        Keyboard.dismiss();
        p.setActiveIndexSilent(clamped);
      }
    },
    [pageWidth]
  );

  /* ══════════════════════════════════════════════════════════════
   * Register scroll ref (safe across RN versions)
   * ══════════════════════════════════════════════════════════════ */
  const registerScrollRef = useCallback(
    (node: unknown) => {
      // Handle getNode() (older RN) vs direct ref (newer RN)
      const raw =
        (node as { getNode?: () => unknown })?.getNode?.() ?? node;
      scrollRef.current = raw;
      pagerRef.current?.registerScrollRef(raw as never);
    },
    []
  );

  /* ══════════════════════════════════════════════════════════════
   * Render
   * ══════════════════════════════════════════════════════════════ */
  const renderSlot = useCallback(
    (idx: number) => {
      if (!visited.has(idx)) {
        return (
          <View
            style={[
              styles.page,
              { width: pageWidth, backgroundColor: colors.bg },
            ]}
          />
        );
      }
      return (
        <View
          style={[
            styles.page,
            { width: pageWidth, backgroundColor: colors.bg },
          ]}
        >
          <PagerSlotProvider value={true}>
            {idx === 0 ? (
              <HomeScreenContent />
            ) : idx === 1 ? (
              <UpdatesScreenContent />
            ) : idx === 2 ? (
              <MessagesScreenContent />
            ) : (
              <ReelsScreenContent />
            )}
          </PagerSlotProvider>
        </View>
      );
    },
    [visited, pageWidth, colors.bg]
  );

  if (!pager) return null;

  const scrollEnabled =
    visible && pager.scrollEnabled && !isSnappingRef.current;

  return (
    <View
      style={[
        styles.wrapper,
        { backgroundColor: colors.bg },
        !visible && styles.hidden,
      ]}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
    >
      <Animated.ScrollView
        ref={registerScrollRef as any}
        horizontal
        pagingEnabled
        directionalLockEnabled
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        scrollEnabled={scrollEnabled}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: pager.scrollX } } }],
          { useNativeDriver: true }
        )}
        onScrollEndDrag={handleScrollEndDrag}
        onMomentumScrollEnd={handleMomentumEnd}
        style={styles.scroller}
      >
        {PRIMARY_TABS.map((key, idx) => (
          <View key={key} style={[styles.page, { width: pageWidth }]}>
            {renderSlot(idx)}
          </View>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  hidden: {
    display: 'none',
  },
  scroller: {
    flex: 1,
  },
  page: {
    flex: 1,
    overflow: 'hidden',
  },
});
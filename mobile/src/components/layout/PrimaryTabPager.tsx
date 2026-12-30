import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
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
 * Adjacent tabs stay mounted side-by-side so dragging reveals both tabs simultaneously
 * at 60fps with zero empty gap or route-replace jump.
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
  const [visited, setVisited] = useState<Set<number>>(() => new Set([0, 1]));

  const pageWidth = Math.max(1, width);

  useEffect(() => {
    pagerRef.current?.setPageWidth(pageWidth);
  }, [pageWidth]);

  useEffect(() => {
    const p = pagerRef.current;
    if (!p) return;
    p.setIsPagerVisible(visible);
    if (visible) {
      const targetTab = p.pendingTabRef.current || PRIMARY_TABS[p.activeIndex] || 'home';
      const id = requestAnimationFrame(() => {
        p.goToTab(targetTab, false);
      });
      return () => cancelAnimationFrame(id);
    }
  }, [visible]);

  // Keep adjacent tabs mounted so swiping immediately shows real neighbor content
  const activeIdx = pager?.activeIndex ?? 0;
  const hasChatLaunch = Boolean(pager?.chatLaunchTarget);
  useEffect(() => {
    setVisited((prev) => {
      const next = new Set(prev);
      let changed = false;
      for (const candidate of [activeIdx - 1, activeIdx, activeIdx + 1]) {
        if (candidate >= 0 && candidate < PRIMARY_TABS.length && !next.has(candidate)) {
          next.add(candidate);
          changed = true;
        }
      }
      if (hasChatLaunch && !next.has(2)) {
        next.add(2);
        changed = true;
      }
      return changed ? next : prev;
    });
  }, [activeIdx, hasChatLaunch]);

  // Sync pager ONLY when pathname actually changes or an explicit pending tab is set.
  // Never depend on `pager` object identity (which changes every time activeIndex updates!).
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
    // Only navigate on initial mount or when entering from a different route path
    if (lastPathnameRef.current === null && !initialAlignedRef.current) {
      initialAlignedRef.current = true;
      lastPathnameRef.current = pathname;
      p.goToTab(matchedTab, false);
      return;
    }
    if (lastPathnameRef.current !== pathname) {
      const prevWasNonPrimary = lastPathnameRef.current === null;
      lastPathnameRef.current = pathname;
      // If returning via Back button from a non-primary stack screen (e.g. Profile),
      // stay on whichever tab the user was last viewing instead of snapping back to Home.
      if (prevWasNonPrimary) {
        p.goToTab(PRIMARY_TABS[p.activeIndex] || matchedTab, false);
      } else {
        p.goToTab(matchedTab, false);
      }
    }
  }, [pathname]);

  // Re-align scroll position when screen width changes (rotation / resize)
  useEffect(() => {
    const p = pagerRef.current;
    if (!p) return;
    const targetX = p.activeIndex * pageWidth;
    p.scrollX.setValue(targetX);
    p.goToTab(PRIMARY_TABS[p.activeIndex] || 'home', false);
  }, [pageWidth]);

  const handleMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const p = pagerRef.current;
      if (!p) return;
      const offsetX = e.nativeEvent.contentOffset.x;
      const nextIdx = Math.round(offsetX / pageWidth);
      const clamped = Math.max(0, Math.min(PRIMARY_TABS.length - 1, nextIdx));
      p.scrollX.setValue(clamped * pageWidth);
      if (clamped !== p.activeIndex) {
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
      if (vx > 0.15) return; // momentum will handle it
      const offsetX = e.nativeEvent.contentOffset.x;
      const nextIdx = Math.round(offsetX / pageWidth);
      const clamped = Math.max(0, Math.min(PRIMARY_TABS.length - 1, nextIdx));
      if (clamped !== p.activeIndex) {
        p.setActiveIndexSilent(clamped);
      }
    },
    [pageWidth]
  );

  if (!pager) return null;

  const renderSlot = (idx: number) => {
    if (!visited.has(idx)) {
      return <View style={[styles.page, { width: pageWidth, backgroundColor: colors.bg }]} />;
    }
    return (
      <View style={[styles.page, { width: pageWidth, backgroundColor: colors.bg }]}>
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
  };

  return (
    <View
      style={[
        styles.wrapper,
        { backgroundColor: colors.bg },
        !visible && styles.hidden,
      ]}
      pointerEvents={visible ? 'auto' : 'none'}
    >
      <Animated.ScrollView
        ref={(node) => {
          const raw = (node as unknown as { getNode?: () => unknown })?.getNode?.() ?? node;
          pager.registerScrollRef(raw as never);
        }}
        horizontal
        pagingEnabled
        directionalLockEnabled
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        scrollEnabled={visible && pager.scrollEnabled}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: pager.scrollX } } }],
          { useNativeDriver: false }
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

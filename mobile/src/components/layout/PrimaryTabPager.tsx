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
  getPrimaryTabIndex,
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

  const lastRouteTabRef = useRef<string | null>(null);
  const [visited, setVisited] = useState<Set<number>>(() => new Set([0, 1]));

  const pageWidth = Math.max(1, width);

  useEffect(() => {
    pager?.setPageWidth(pageWidth);
  }, [pageWidth, pager]);

  useEffect(() => {
    pager?.setIsPagerVisible(visible);
  }, [visible, pager]);

  // Keep adjacent tabs mounted so swiping immediately shows real neighbor content
  const activeIdx = pager?.activeIndex ?? 0;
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
      return changed ? next : prev;
    });
  }, [activeIdx]);

  // Sync pager when navigating via deep link, Back button, or from a pushed detail screen
  useEffect(() => {
    if (!pager) return;
    const matchedTab = isPrimaryPathname(pathname);
    if (!matchedTab) {
      lastRouteTabRef.current = null;
      return;
    }
    const pending = pager.pendingTabRef.current;
    if (pending) {
      pager.pendingTabRef.current = null;
      lastRouteTabRef.current = pending;
      pager.goToTab(pending, false);
      return;
    }
    if (lastRouteTabRef.current !== matchedTab) {
      lastRouteTabRef.current = matchedTab;
      pager.goToTab(matchedTab, false);
    }
  }, [pathname, pager]);

  // Re-align scroll position when screen width changes (rotation / resize)
  useEffect(() => {
    if (!pager) return;
    const targetX = pager.activeIndex * pageWidth;
    pager.scrollX.setValue(targetX);
    pager.goToTab(PRIMARY_TABS[pager.activeIndex] || 'home', false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageWidth]);

  const handleMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!pager) return;
      const offsetX = e.nativeEvent.contentOffset.x;
      const nextIdx = Math.round(offsetX / pageWidth);
      const clamped = Math.max(0, Math.min(PRIMARY_TABS.length - 1, nextIdx));
      if (clamped !== pager.activeIndex) {
        pager.setActiveIndexSilent(clamped);
        lastRouteTabRef.current = PRIMARY_TABS[clamped];
      }
    },
    [pageWidth, pager]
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
        contentOffset={{
          x: getPrimaryTabIndex(pager.activeTab) * pageWidth,
          y: 0,
        }}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: pager.scrollX } } }],
          { useNativeDriver: false }
        )}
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

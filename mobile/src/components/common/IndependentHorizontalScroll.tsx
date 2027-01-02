import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  type Ref,
} from "react";
import {
  FlatList,
  ScrollView,
  type FlatListProps,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
} from "react-native";
import { usePrimaryPager } from "../../context/PrimaryPagerContext";

/**
 * Shared lock/unlock logic for any horizontally-scrolling child that needs
 * to prevent the parent PrimaryTabPager from stealing its gestures.
 *
 * Locks on touch/drag start, unlocks with a small delay on release so
 * momentum scrolling finishes before the pager re-enables swipe.
 */
function usePagerSwipeLock(prefix: "hscroll" | "hlist") {
  const pager = usePrimaryPager();
  const lockId = `${prefix}:${useId()}`;
  const lockedRef = useRef(false);
  const releaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (releaseTimerRef.current) {
      clearTimeout(releaseTimerRef.current);
      releaseTimerRef.current = null;
    }
  }, []);

  const lock = useCallback(() => {
    clearTimer();
    if (!pager || lockedRef.current) return;
    lockedRef.current = true;
    pager.setSwipeLock(lockId, true);
  }, [clearTimer, lockId, pager]);

  const unlock = useCallback(
    (delayMs = 0) => {
      clearTimer();
      if (!pager) return;
      const doUnlock = () => {
        if (!lockedRef.current) return;
        lockedRef.current = false;
        pager.setSwipeLock(lockId, false);
      };
      if (delayMs > 0) {
        releaseTimerRef.current = setTimeout(doUnlock, delayMs);
      } else {
        doUnlock();
      }
    },
    [clearTimer, lockId, pager],
  );

  // Release lock on unmount so we don't leave the pager stuck
  useEffect(() => {
    return () => {
      clearTimer();
      if (pager && lockedRef.current) {
        lockedRef.current = false;
        pager.setSwipeLock(lockId, false);
      }
    };
  }, [clearTimer, lockId, pager]);

  return { lock, unlock };
}

/**
 * Drop-in horizontal ScrollView that locks the parent PrimaryTabPager immediately
 * on touch/drag so scrolling top nav bars, chips, or carousels never triggers
 * a sideways tab swipe.
 */
export const IndependentHorizontalScroll = forwardRef<
  ScrollView,
  ScrollViewProps
>(function IndependentHorizontalScroll(
  {
    onTouchStart,
    onTouchEnd,
    onTouchCancel,
    onScrollBeginDrag,
    onScrollEndDrag,
    onMomentumScrollEnd,
    nestedScrollEnabled = true,
    directionalLockEnabled = true,
    horizontal = true,
    ...rest
  },
  ref,
) {
  const { lock, unlock } = usePagerSwipeLock("hscroll");

  return (
    <ScrollView
      ref={ref}
      horizontal={horizontal}
      nestedScrollEnabled={nestedScrollEnabled}
      directionalLockEnabled={directionalLockEnabled}
      onTouchStart={(e) => {
        lock();
        onTouchStart?.(e);
      }}
      onTouchEnd={(e) => {
        unlock(80);
        onTouchEnd?.(e);
      }}
      onTouchCancel={(e) => {
        unlock(0);
        onTouchCancel?.(e);
      }}
      onScrollBeginDrag={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
        lock();
        onScrollBeginDrag?.(e);
      }}
      onScrollEndDrag={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
        unlock(120);
        onScrollEndDrag?.(e);
      }}
      onMomentumScrollEnd={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
        unlock(0);
        onMomentumScrollEnd?.(e);
      }}
      {...rest}
    />
  );
});

/**
 * Drop-in horizontal FlatList that locks the parent PrimaryTabPager immediately
 * on touch/drag so scrolling match/reel/hero carousels never slides the tab page.
 */
function IndependentHorizontalFlatListInner<ItemT>(
  {
    onTouchStart,
    onTouchEnd,
    onTouchCancel,
    onScrollBeginDrag,
    onScrollEndDrag,
    onMomentumScrollEnd,
    nestedScrollEnabled = true,
    directionalLockEnabled = true,
    horizontal = true,
    ...rest
  }: FlatListProps<ItemT>,
  ref: Ref<FlatList<ItemT>>,
) {
  const { lock, unlock } = usePagerSwipeLock("hlist");

  return (
    <FlatList<ItemT>
      ref={ref}
      horizontal={horizontal}
      nestedScrollEnabled={nestedScrollEnabled}
      directionalLockEnabled={directionalLockEnabled}
      onTouchStart={(e) => {
        lock();
        onTouchStart?.(e);
      }}
      onTouchEnd={(e) => {
        unlock(80);
        onTouchEnd?.(e);
      }}
      onTouchCancel={(e) => {
        unlock(0);
        onTouchCancel?.(e);
      }}
      onScrollBeginDrag={(e) => {
        lock();
        onScrollBeginDrag?.(e);
      }}
      onScrollEndDrag={(e) => {
        unlock(120);
        onScrollEndDrag?.(e);
      }}
      onMomentumScrollEnd={(e) => {
        unlock(0);
        onMomentumScrollEnd?.(e);
      }}
      {...rest}
    />
  );
}

export const IndependentHorizontalFlatList = forwardRef(
  IndependentHorizontalFlatListInner,
) as <ItemT>(
  props: FlatListProps<ItemT> & { ref?: Ref<FlatList<ItemT>> },
) => ReturnType<typeof IndependentHorizontalFlatListInner>;

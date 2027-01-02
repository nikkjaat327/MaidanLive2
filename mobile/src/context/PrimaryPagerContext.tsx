import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { Animated, ScrollView } from 'react-native';

export type PrimaryTabKey = 'home' | 'explore' | 'chat' | 'skills';

export const PRIMARY_TABS: PrimaryTabKey[] = ['home', 'explore', 'chat', 'skills'];

export const PRIMARY_TAB_ROUTES: Record<PrimaryTabKey, string> = {
  home: '/(tabs)',
  explore: '/updates',
  chat: '/messages',
  skills: '/(tabs)/reels',
};

export function isPrimaryPathname(pathname: string): PrimaryTabKey | null {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (
    clean === '/' ||
    clean === '/index' ||
    clean === '/(tabs)' ||
    clean === '/(tabs)/index'
  ) {
    return 'home';
  }
  if (clean === '/updates' || clean === '/updates/index') {
    return 'explore';
  }
  if (clean === '/messages' || clean === '/messages/index') {
    return 'chat';
  }
  if (clean === '/reels' || clean === '/(tabs)/reels') {
    return 'skills';
  }
  return null;
}

export function getPrimaryTabIndex(tab: PrimaryTabKey): number {
  const idx = PRIMARY_TABS.indexOf(tab);
  return idx >= 0 ? idx : 0;
}

type ScrollViewHandle = ComponentRef<typeof ScrollView>;

export interface ChatLaunchTarget {
  seq: number;
  conversationId?: string;
  userId?: string;
  initialConversation?: unknown;
}

interface PrimaryPagerContextValue {
  activeIndex: number;
  activeTab: PrimaryTabKey;
  scrollX: Animated.Value;
  pageWidth: number;
  setPageWidth: (w: number) => void;
  scrollEnabled: boolean;
  setScrollEnabled: (enabled: boolean) => void;
  isPagerVisible: boolean;
  setIsPagerVisible: (visible: boolean) => void;
  isReelsFullscreen: boolean;
  setIsReelsFullscreen: (full: boolean) => void;
  goToTab: (tab: PrimaryTabKey, animated?: boolean) => void;
  setActiveIndexSilent: (idx: number) => void;
  pendingTabRef: React.MutableRefObject<PrimaryTabKey | null>;
  registerScrollRef: (ref: ScrollViewHandle | null) => void;
  swipeLocksRef: React.MutableRefObject<Set<string>>;
  setSwipeLock: (lockId: string, locked: boolean) => void;
  chatLaunchTarget: ChatLaunchTarget | null;
  openChatThread: (target: Omit<ChatLaunchTarget, 'seq'>) => void;
  clearChatLaunchTarget: (seq: number) => void;
}

const PrimaryPagerContext = createContext<PrimaryPagerContextValue | null>(null);
const PagerSlotContext = createContext<boolean>(false);

export function PagerSlotProvider({
  value,
  children,
}: {
  value: boolean;
  children: ReactNode;
}) {
  return (
    <PagerSlotContext.Provider value={value}>
      {children}
    </PagerSlotContext.Provider>
  );
}

export function useIsInsidePagerSlot(): boolean {
  return useContext(PagerSlotContext);
}

export function PrimaryPagerProvider({ children }: { children: ReactNode }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [pageWidth, setPageWidthState] = useState(390);
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [isPagerVisible, setIsPagerVisible] = useState(true);
  const [isReelsFullscreen, setIsReelsFullscreen] = useState(false);
  const [chatLaunchTarget, setChatLaunchTarget] = useState<ChatLaunchTarget | null>(null);

  const scrollX = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef<ScrollViewHandle | null>(null);
  const pageWidthRef = useRef(390);
  const pendingTabRef = useRef<PrimaryTabKey | null>(null);
  const swipeLocksRef = useRef<Set<string>>(new Set());
  const chatLaunchSeqRef = useRef(0);

  const setPageWidth = useCallback((w: number) => {
    if (w > 0 && Math.abs(w - pageWidthRef.current) > 0.5) {
      pageWidthRef.current = w;
      setPageWidthState(w);
    }
  }, []);

  const registerScrollRef = useCallback((ref: ScrollViewHandle | null) => {
    scrollRef.current = ref;
  }, []);

  const setSwipeLock = useCallback((lockId: string, locked: boolean) => {
    const prevEmpty = swipeLocksRef.current.size === 0;
    if (locked) {
      swipeLocksRef.current.add(lockId);
    } else {
      swipeLocksRef.current.delete(lockId);
    }
    const nextEmpty = swipeLocksRef.current.size === 0;
    if (prevEmpty !== nextEmpty) {
      const scroller = scrollRef.current as
        | (ScrollViewHandle & { setNativeProps?: (props: { scrollEnabled: boolean }) => void })
        | null;
      try {
        scroller?.setNativeProps?.({ scrollEnabled: nextEmpty });
      } catch {
        // Fallback to React state below
      }
      setScrollEnabled(nextEmpty);
    }
  }, []);

  const setActiveIndexSilent = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(PRIMARY_TABS.length - 1, idx));
    setActiveIndex(clamped);
  }, []);

  const goToTab = useCallback(
    (tab: PrimaryTabKey, animated = true) => {
      const idx = getPrimaryTabIndex(tab);
      setActiveIndex(idx);
      const targetX = idx * pageWidthRef.current;
      const scroller = scrollRef.current;
      if (scroller && typeof scroller.scrollTo === 'function') {
        scroller.scrollTo({ x: targetX, animated });
      }
      if (!animated) {
        scrollX.setValue(targetX);
      }
    },
    [scrollX]
  );

  const openChatThread = useCallback(
    (target: Omit<ChatLaunchTarget, 'seq'>) => {
      chatLaunchSeqRef.current += 1;
      pendingTabRef.current = 'chat';
      setChatLaunchTarget({
        seq: chatLaunchSeqRef.current,
        conversationId: target.conversationId,
        userId: target.userId,
        initialConversation: target.initialConversation,
      });
      goToTab('chat', false);
    },
    [goToTab]
  );

  const clearChatLaunchTarget = useCallback((seq: number) => {
    setChatLaunchTarget((curr) => (curr && curr.seq === seq ? null : curr));
  }, []);

  const value = useMemo<PrimaryPagerContextValue>(
    () => ({
      activeIndex,
      activeTab: PRIMARY_TABS[activeIndex] || 'home',
      scrollX,
      pageWidth,
      setPageWidth,
      scrollEnabled,
      setScrollEnabled,
      isPagerVisible,
      setIsPagerVisible,
      isReelsFullscreen,
      setIsReelsFullscreen,
      goToTab,
      setActiveIndexSilent,
      pendingTabRef,
      registerScrollRef,
      swipeLocksRef,
      setSwipeLock,
      chatLaunchTarget,
      openChatThread,
      clearChatLaunchTarget,
    }),
    [
      activeIndex,
      scrollX,
      pageWidth,
      setPageWidth,
      scrollEnabled,
      isPagerVisible,
      isReelsFullscreen,
      goToTab,
      setActiveIndexSilent,
      registerScrollRef,
      setSwipeLock,
      chatLaunchTarget,
      openChatThread,
      clearChatLaunchTarget,
    ]
  );

  return (
    <PrimaryPagerContext.Provider value={value}>
      {children}
    </PrimaryPagerContext.Provider>
  );
}

export function usePrimaryPager(): PrimaryPagerContextValue | null {
  return useContext(PrimaryPagerContext);
}

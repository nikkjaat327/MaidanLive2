import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { Platform, Share } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { useAuth } from './AuthContext';
import type { DirectConversationItem } from '../services/messagesApi';
import { promptBiometricAuth } from '../utils/biometricLock';

export const MAX_IN_APP_SHORTCUTS = 5;

export type ChatShortcutScope = 'in_app' | 'home_screen' | 'both';

export interface ChatShortcutEntry {
  conversationId: string;
  name: string;
  avatarUrl: string;
  isGroup: boolean;
  peerId?: string | null;
  scope: ChatShortcutScope;
  createdAt: string;
}

export interface ChatButtonRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ChatRadialOverlayState {
  visible: boolean;
  buttonRect: ChatButtonRect | null;
  hoveredIndex: number | null;
}

interface PersistedChatPrefs {
  shortcuts: ChatShortcutEntry[];
  coachmarkActive: boolean;
  hasSeenShortcutTour: boolean;
  nicknames: Record<string, string>;
  lockedChatIds: Record<string, boolean>;
  blockedPeerIds: Record<string, boolean>;
}

const DEFAULT_PREFS: PersistedChatPrefs = {
  shortcuts: [],
  coachmarkActive: false,
  hasSeenShortcutTour: false,
  nicknames: {},
  lockedChatIds: {},
  blockedPeerIds: {},
};

function storageKeyForUser(userId: string): string {
  return `maidanlive_chat_prefs_v1_${userId}`;
}

export function getRawConversationName(conv: DirectConversationItem): string {
  if (conv.conversationType === 'group') {
    return conv.group?.name || 'Team Chat';
  }
  return conv.peer?.name || 'Member';
}

export function getRawConversationAvatar(conv: DirectConversationItem): string {
  if (conv.conversationType === 'group') {
    return conv.group?.avatarUrl || '';
  }
  return conv.peer?.avatarUrl || '';
}

interface AddShortcutResult {
  ok: boolean;
  reason?: 'limit' | 'error';
  totalInApp: number;
}

interface ChatShortcutsContextValue {
  hydrated: boolean;
  shortcuts: ChatShortcutEntry[];
  inAppShortcuts: ChatShortcutEntry[];
  coachmarkActive: boolean;
  nicknames: Record<string, string>;
  lockedChatIds: Record<string, boolean>;
  blockedPeerIds: Record<string, boolean>;
  // Overlay state shared between GlobalBottomBar & root ChatRadialShortcutsOverlay
  radialState: ChatRadialOverlayState;
  setRadialState: Dispatch<SetStateAction<ChatRadialOverlayState>>;
  chatButtonRect: ChatButtonRect | null;
  setChatButtonRect: (rect: ChatButtonRect | null) => void;
  // Nicknames (strictly viewer-only)
  getNickname: (conversationId: string) => string;
  getDisplayName: (conv: DirectConversationItem) => string;
  setNickname: (conversationId: string, nickname: string) => Promise<void>;
  removeNickname: (conversationId: string) => Promise<void>;
  // Locked chats
  isChatLocked: (conversationId: string) => boolean;
  toggleLockChat: (conversationId: string) => Promise<{ ok: boolean; locked: boolean }>;
  unlockChatWithAuth: (label?: string) => Promise<boolean>;
  // Blocked peer status cache (synced when toggling block)
  isPeerBlocked: (peerId?: string | null) => boolean;
  setPeerBlocked: (peerId: string, blocked: boolean) => Promise<void>;
  // Shortcuts
  getShortcutForConversation: (conversationId: string) => ChatShortcutEntry | undefined;
  addOrUpdateShortcut: (
    conv: DirectConversationItem,
    scope: ChatShortcutScope,
    replaceConversationId?: string
  ) => Promise<AddShortcutResult>;
  removeShortcut: (conversationId: string) => Promise<void>;
  syncShortcutsFromConversations: (convs: DirectConversationItem[]) => void;
  // Coachmark
  triggerCoachmark: () => Promise<void>;
  dismissCoachmark: () => Promise<void>;
  // Home screen shortcut helper (honest native deep-link setup)
  setupHomeScreenShortcut: (conv: DirectConversationItem) => Promise<{
    url: string;
    shared: boolean;
  }>;
  // Open handler ref registered by GlobalBottomBar / root shell
  openShortcutConversation: (conversationId: string) => void;
  registerShortcutOpener: (fn: (conversationId: string) => void) => void;
  // Direct ref bridge so the coachmark spotlight can invoke the exact same long-press behavior
  onCoachmarkCompleted: () => Promise<void>;
}

const ChatShortcutsContext = createContext<ChatShortcutsContextValue | null>(null);

export function ChatShortcutsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id || '';

  const [prefs, setPrefs] = useState<PersistedChatPrefs>(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const [radialState, setRadialState] = useState<ChatRadialOverlayState>({
    visible: false,
    buttonRect: null,
    hoveredIndex: null,
  });
  const [chatButtonRect, setChatButtonRect] = useState<ChatButtonRect | null>(null);

  const prefsRef = useRef<PersistedChatPrefs>(DEFAULT_PREFS);
  prefsRef.current = prefs;

  const openerRef = useRef<(conversationId: string) => void>(() => {});

  const registerShortcutOpener = useCallback((fn: (conversationId: string) => void) => {
    openerRef.current = fn;
  }, []);

  const openShortcutConversation = useCallback((conversationId: string) => {
    openerRef.current(conversationId);
  }, []);

  const persist = useCallback(
    async (next: PersistedChatPrefs) => {
      prefsRef.current = next;
      setPrefs(next);
      if (!userId) return;
      try {
        await AsyncStorage.setItem(storageKeyForUser(userId), JSON.stringify(next));
      } catch {
        // Non-fatal storage error
      }
    },
    [userId]
  );

  // Hydrate per-user preferences whenever logged-in user changes
  useEffect(() => {
    let active = true;
    if (!userId) {
      prefsRef.current = DEFAULT_PREFS;
      setPrefs(DEFAULT_PREFS);
      setHydrated(true);
      return;
    }
    setHydrated(false);
    void AsyncStorage.getItem(storageKeyForUser(userId))
      .then((raw) => {
        if (!active) return;
        if (!raw) {
          prefsRef.current = DEFAULT_PREFS;
          setPrefs(DEFAULT_PREFS);
          return;
        }
        try {
          const parsed = JSON.parse(raw) as Partial<PersistedChatPrefs>;
          const loadedShortcuts = Array.isArray(parsed.shortcuts)
            ? parsed.shortcuts.filter(
                (s): s is ChatShortcutEntry =>
                  Boolean(s && typeof s.conversationId === 'string' && s.conversationId.trim())
              )
            : [];
          const hasInApp = loadedShortcuts.some(
            (s) => s.scope === 'in_app' || s.scope === 'both'
          );
          const next: PersistedChatPrefs = {
            shortcuts: loadedShortcuts,
            hasSeenShortcutTour: Boolean(parsed.hasSeenShortcutTour),
            coachmarkActive: Boolean(
              parsed.coachmarkActive && !parsed.hasSeenShortcutTour && hasInApp
            ),
            nicknames:
              parsed.nicknames && typeof parsed.nicknames === 'object' ? parsed.nicknames : {},
            lockedChatIds:
              parsed.lockedChatIds && typeof parsed.lockedChatIds === 'object'
                ? parsed.lockedChatIds
                : {},
            blockedPeerIds:
              parsed.blockedPeerIds && typeof parsed.blockedPeerIds === 'object'
                ? parsed.blockedPeerIds
                : {},
          };
          prefsRef.current = next;
          setPrefs(next);
        } catch {
          prefsRef.current = DEFAULT_PREFS;
          setPrefs(DEFAULT_PREFS);
        }
      })
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const inAppShortcuts = useMemo(
    () =>
      prefs.shortcuts
        .filter((s) => s.scope === 'in_app' || s.scope === 'both')
        .slice(0, MAX_IN_APP_SHORTCUTS),
    [prefs.shortcuts]
  );

  const getNickname = useCallback(
    (conversationId: string): string => {
      return (prefs.nicknames[conversationId] || '').trim();
    },
    [prefs.nicknames]
  );

  const getDisplayName = useCallback(
    (conv: DirectConversationItem): string => {
      const nick = (prefs.nicknames[conv.id] || '').trim();
      return nick || getRawConversationName(conv);
    },
    [prefs.nicknames]
  );

  const setNickname = useCallback(
    async (conversationId: string, nickname: string) => {
      const trimmed = nickname.trim();
      const curr = prefsRef.current;
      const nextNicknames = { ...curr.nicknames };
      if (trimmed) {
        nextNicknames[conversationId] = trimmed;
      } else {
        delete nextNicknames[conversationId];
      }
      await persist({ ...curr, nicknames: nextNicknames });
    },
    [persist]
  );

  const removeNickname = useCallback(
    async (conversationId: string) => {
      const curr = prefsRef.current;
      if (!curr.nicknames[conversationId]) return;
      const nextNicknames = { ...curr.nicknames };
      delete nextNicknames[conversationId];
      await persist({ ...curr, nicknames: nextNicknames });
    },
    [persist]
  );

  const isChatLocked = useCallback(
    (conversationId: string): boolean => Boolean(prefs.lockedChatIds[conversationId]),
    [prefs.lockedChatIds]
  );

  const unlockChatWithAuth = useCallback(async (label = 'Unlock Chat'): Promise<boolean> => {
    return promptBiometricAuth(label);
  }, []);

  const toggleLockChat = useCallback(
    async (conversationId: string): Promise<{ ok: boolean; locked: boolean }> => {
      const curr = prefsRef.current;
      const currentlyLocked = Boolean(curr.lockedChatIds[conversationId]);
      if (currentlyLocked) {
        const verified = await promptBiometricAuth('Unlock Chat');
        if (!verified) {
          return { ok: false, locked: true };
        }
        const nextLocked = { ...curr.lockedChatIds };
        delete nextLocked[conversationId];
        await persist({ ...curr, lockedChatIds: nextLocked });
        return { ok: true, locked: false };
      } else {
        const verified = await promptBiometricAuth('Lock Chat');
        if (!verified) {
          return { ok: false, locked: false };
        }
        const nextLocked = { ...curr.lockedChatIds, [conversationId]: true };
        await persist({ ...curr, lockedChatIds: nextLocked });
        return { ok: true, locked: true };
      }
    },
    [persist]
  );

  const isPeerBlocked = useCallback(
    (peerId?: string | null): boolean => {
      if (!peerId) return false;
      return Boolean(prefs.blockedPeerIds[peerId]);
    },
    [prefs.blockedPeerIds]
  );

  const setPeerBlocked = useCallback(
    async (peerId: string, blocked: boolean) => {
      const curr = prefsRef.current;
      const nextBlocked = { ...curr.blockedPeerIds };
      if (blocked) {
        nextBlocked[peerId] = true;
      } else {
        delete nextBlocked[peerId];
      }
      await persist({ ...curr, blockedPeerIds: nextBlocked });
    },
    [persist]
  );

  const getShortcutForConversation = useCallback(
    (conversationId: string) =>
      prefs.shortcuts.find((s) => s.conversationId === conversationId),
    [prefs.shortcuts]
  );

  const addOrUpdateShortcut = useCallback(
    async (
      conv: DirectConversationItem,
      scope: ChatShortcutScope,
      replaceConversationId?: string
    ): Promise<AddShortcutResult> => {
      const curr = prefsRef.current;
      const wantsInApp = scope === 'in_app' || scope === 'both';

      let nextList = curr.shortcuts.filter((s) => s.conversationId !== replaceConversationId);
      const existingIdx = nextList.findIndex((s) => s.conversationId === conv.id);

      const currentInAppCount = nextList.filter(
        (s) => s.scope === 'in_app' || s.scope === 'both'
      ).length;
      const alreadyCountsAsInApp =
        existingIdx >= 0 &&
        (nextList[existingIdx].scope === 'in_app' ||
          nextList[existingIdx].scope === 'both');

      if (wantsInApp && !alreadyCountsAsInApp && currentInAppCount >= MAX_IN_APP_SHORTCUTS) {
        return { ok: false, reason: 'limit', totalInApp: currentInAppCount };
      }

      const entry: ChatShortcutEntry = {
        conversationId: conv.id,
        name: getRawConversationName(conv),
        avatarUrl: getRawConversationAvatar(conv),
        isGroup: conv.conversationType === 'group',
        peerId: conv.peer?.id || null,
        scope,
        createdAt: new Date().toISOString(),
      };

      if (existingIdx >= 0) {
        nextList = [...nextList];
        nextList[existingIdx] = entry;
      } else {
        nextList = [...nextList, entry];
      }

      const nextInAppCount = nextList.filter(
        (s) => s.scope === 'in_app' || s.scope === 'both'
      ).length;

      await persist({
        ...curr,
        shortcuts: nextList,
        // Show the forced "Tap and hold" tour ONLY the very first time user adds an In App or Both shortcut
        coachmarkActive:
          wantsInApp && !curr.hasSeenShortcutTour
            ? true
            : curr.coachmarkActive && nextInAppCount > 0,
      });

      return { ok: true, totalInApp: nextInAppCount };
    },
    [persist]
  );

  const removeShortcut = useCallback(
    async (conversationId: string) => {
      const curr = prefsRef.current;
      const nextList = curr.shortcuts.filter((s) => s.conversationId !== conversationId);
      const hasInApp = nextList.some((s) => s.scope === 'in_app' || s.scope === 'both');
      await persist({
        ...curr,
        shortcuts: nextList,
        coachmarkActive: hasInApp ? curr.coachmarkActive : false,
      });
    },
    [persist]
  );

  const syncShortcutsFromConversations = useCallback(
    (convs: DirectConversationItem[]) => {
      const curr = prefsRef.current;
      if (curr.shortcuts.length === 0 || convs.length === 0) return;
      const byId = new Map(convs.map((c) => [c.id, c]));
      let changed = false;
      const nextShortcuts = curr.shortcuts.map((s) => {
        const live = byId.get(s.conversationId);
        if (!live) return s;
        const liveName = getRawConversationName(live);
        const liveAvatar = getRawConversationAvatar(live);
        if (liveName !== s.name || liveAvatar !== s.avatarUrl) {
          changed = true;
          return { ...s, name: liveName, avatarUrl: liveAvatar };
        }
        return s;
      });
      if (changed) {
        void persist({ ...curr, shortcuts: nextShortcuts });
      }
    },
    [persist]
  );

  const triggerCoachmark = useCallback(async () => {
    const curr = prefsRef.current;
    if (curr.hasSeenShortcutTour) return;
    const hasInApp = curr.shortcuts.some((s) => s.scope === 'in_app' || s.scope === 'both');
    if (!hasInApp) return;
    await persist({ ...curr, coachmarkActive: true });
  }, [persist]);

  const dismissCoachmark = useCallback(async () => {
    const curr = prefsRef.current;
    if (!curr.coachmarkActive && curr.hasSeenShortcutTour) return;
    await persist({ ...curr, coachmarkActive: false, hasSeenShortcutTour: true });
  }, [persist]);

  const onCoachmarkCompleted = useCallback(async () => {
    await dismissCoachmark();
  }, [dismissCoachmark]);

  const setupHomeScreenShortcut = useCallback(
    async (conv: DirectConversationItem): Promise<{ url: string; shared: boolean }> => {
      const url = Linking.createURL('/messages', {
        queryParams: { conversationId: conv.id },
      });
      const label = (prefsRef.current.nicknames[conv.id] || '').trim() || getRawConversationName(conv);
      try {
        if (Platform.OS === 'web') {
          return { url, shared: false };
        }
        await Share.share({
          title: label,
          message: `Open chat with ${label} on MaidanLive: ${url}`,
          url,
        });
        return { url, shared: true };
      } catch {
        return { url, shared: false };
      }
    },
    []
  );

  const value = useMemo<ChatShortcutsContextValue>(
    () => ({
      hydrated,
      shortcuts: prefs.shortcuts,
      inAppShortcuts,
      coachmarkActive: prefs.coachmarkActive && inAppShortcuts.length > 0,
      nicknames: prefs.nicknames,
      lockedChatIds: prefs.lockedChatIds,
      blockedPeerIds: prefs.blockedPeerIds,
      radialState,
      setRadialState,
      chatButtonRect,
      setChatButtonRect,
      getNickname,
      getDisplayName,
      setNickname,
      removeNickname,
      isChatLocked,
      toggleLockChat,
      unlockChatWithAuth,
      isPeerBlocked,
      setPeerBlocked,
      getShortcutForConversation,
      addOrUpdateShortcut,
      removeShortcut,
      syncShortcutsFromConversations,
      triggerCoachmark,
      dismissCoachmark,
      setupHomeScreenShortcut,
      openShortcutConversation,
      registerShortcutOpener,
      onCoachmarkCompleted,
    }),
    [
      hydrated,
      prefs,
      inAppShortcuts,
      radialState,
      chatButtonRect,
      getNickname,
      getDisplayName,
      setNickname,
      removeNickname,
      isChatLocked,
      toggleLockChat,
      unlockChatWithAuth,
      isPeerBlocked,
      setPeerBlocked,
      getShortcutForConversation,
      addOrUpdateShortcut,
      removeShortcut,
      syncShortcutsFromConversations,
      triggerCoachmark,
      dismissCoachmark,
      setupHomeScreenShortcut,
      openShortcutConversation,
      registerShortcutOpener,
      onCoachmarkCompleted,
    ]
  );

  return (
    <ChatShortcutsContext.Provider value={value}>
      {children}
    </ChatShortcutsContext.Provider>
  );
}

export function useChatShortcuts(): ChatShortcutsContextValue {
  const ctx = useContext(ChatShortcutsContext);
  if (!ctx) {
    throw new Error('useChatShortcuts must be used inside ChatShortcutsProvider');
  }
  return ctx;
}

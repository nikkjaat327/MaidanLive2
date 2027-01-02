import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  communityApi,
  type StorySettings,
  type StoryUserSummary,
} from '../services/communityApi';
import { useAuth } from './AuthContext';

const STORAGE_KEY = 'maidanlive_story_settings_v1';

export const DEFAULT_STORY_SETTINGS: StorySettings = {
  defaultAudience: 'public',
  whoCanReply: 'everyone',
  whoCanMention: 'everyone',
  allowResharing: true,
  archiveEnabled: true,
  autoPlayNextSlide: true,
  defaultMuted: false,
  showProgressBars: true,
  showProfileHeader: true,
  enableEmojiReactions: true,
  enableReplies: true,
  enableSharing: true,
  closeFriendsIds: [],
  hideStoryFromUserIds: [],
  customAllowedUserIds: [],
  mutedStoryAuthorIds: [],
};

export interface StorySettingsUsers {
  closeFriends: StoryUserSummary[];
  hideStoryFrom: StoryUserSummary[];
  customAllowed: StoryUserSummary[];
  mutedAuthors: StoryUserSummary[];
}

const EMPTY_USERS: StorySettingsUsers = {
  closeFriends: [],
  hideStoryFrom: [],
  customAllowed: [],
  mutedAuthors: [],
};

interface StorySettingsContextValue {
  settings: StorySettings;
  users: StorySettingsUsers;
  loading: boolean;
  saving: boolean;
  refresh: () => Promise<void>;
  updateSettings: (patch: Partial<StorySettings>) => Promise<StorySettings>;
}

const StorySettingsContext = createContext<StorySettingsContextValue | null>(null);

export function StorySettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState<StorySettings>(DEFAULT_STORY_SETTINGS);
  const [users, setUsers] = useState<StorySettingsUsers>(EMPTY_USERS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const activeUserId = user?.id ? String(user.id) : '';
  const activeUserIdRef = useRef(activeUserId);
  activeUserIdRef.current = activeUserId;
  const storageKey = activeUserId ? `${STORAGE_KEY}:${activeUserId}` : '';

  const persistLocal = useCallback((next: StorySettings, targetKey: string) => {
    if (!targetKey) return;
    void AsyncStorage.setItem(targetKey, JSON.stringify(next)).catch(() => {});
  }, []);

  const refresh = useCallback(async () => {
    const requestedUid = activeUserId;
    if (!requestedUid) {
      setSettings(DEFAULT_STORY_SETTINGS);
      setUsers(EMPTY_USERS);
      return;
    }
    setLoading(true);
    try {
      const data = await communityApi.getStorySettings();
      if (activeUserIdRef.current !== requestedUid) return;
      if (data?.settings) {
        const merged: StorySettings = { ...DEFAULT_STORY_SETTINGS, ...data.settings };
        setSettings(merged);
        persistLocal(merged, `${STORAGE_KEY}:${requestedUid}`);
      }
      if (data?.users) {
        setUsers({
          closeFriends: Array.isArray(data.users.closeFriends) ? data.users.closeFriends : [],
          hideStoryFrom: Array.isArray(data.users.hideStoryFrom) ? data.users.hideStoryFrom : [],
          customAllowed: Array.isArray(data.users.customAllowed) ? data.users.customAllowed : [],
          mutedAuthors: Array.isArray(data.users.mutedAuthors) ? data.users.mutedAuthors : [],
        });
      }
    } catch {
      // Keep cached settings for this user if offline
    } finally {
      if (activeUserIdRef.current === requestedUid) {
        setLoading(false);
      }
    }
  }, [activeUserId, persistLocal]);

  // Reset immediately and hydrate user-scoped cached settings on login/switch/logout
  useEffect(() => {
    let active = true;
    setSettings(DEFAULT_STORY_SETTINGS);
    setUsers(EMPTY_USERS);
    if (!activeUserId || !storageKey) {
      return () => {
        active = false;
      };
    }
    void AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as Partial<StorySettings>;
        if (parsed && typeof parsed === 'object') {
          setSettings((prev) => ({ ...prev, ...parsed }));
        }
      })
      .catch(() => {});
    void refresh();
    return () => {
      active = false;
    };
  }, [activeUserId, storageKey, refresh]);

  const updateSettings = useCallback(
    async (patch: Partial<StorySettings>): Promise<StorySettings> => {
      let optimisticSnapshot: StorySettings = DEFAULT_STORY_SETTINGS;
      let prevSnapshot: StorySettings = DEFAULT_STORY_SETTINGS;
      setSettings((prev) => {
        prevSnapshot = prev;
        optimisticSnapshot = { ...prev, ...patch };
        return optimisticSnapshot;
      });
      persistLocal(optimisticSnapshot, storageKey);

      if (!activeUserId) {
        return optimisticSnapshot;
      }

      const requestUid = activeUserId;
      const requestKey = storageKey;
      setSaving(true);
      try {
        const updated = await communityApi.updateStorySettings(patch);
        if (activeUserIdRef.current !== requestUid) {
          return { ...DEFAULT_STORY_SETTINGS, ...updated };
        }
        const merged: StorySettings = { ...DEFAULT_STORY_SETTINGS, ...updated };
        setSettings(merged);
        persistLocal(merged, requestKey);
        return merged;
      } catch (err) {
        if (activeUserIdRef.current === requestUid) {
          setSettings(prevSnapshot);
          persistLocal(prevSnapshot, requestKey);
        }
        throw err;
      } finally {
        if (activeUserIdRef.current === requestUid) {
          setSaving(false);
        }
      }
    },
    [activeUserId, storageKey, persistLocal]
  );

  const value = useMemo<StorySettingsContextValue>(
    () => ({
      settings,
      users,
      loading,
      saving,
      refresh,
      updateSettings,
    }),
    [settings, users, loading, saving, refresh, updateSettings]
  );

  return (
    <StorySettingsContext.Provider value={value}>
      {children}
    </StorySettingsContext.Provider>
  );
}

export function useStorySettings(): StorySettingsContextValue {
  const ctx = useContext(StorySettingsContext);
  if (!ctx) {
    return {
      settings: DEFAULT_STORY_SETTINGS,
      users: EMPTY_USERS,
      loading: false,
      saving: false,
      refresh: async () => {},
      updateSettings: async (patch) => ({ ...DEFAULT_STORY_SETTINGS, ...patch }),
    };
  }
  return ctx;
}

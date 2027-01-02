import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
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

  // Hydrate cached settings immediately for instant viewer behavior
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as Partial<StorySettings>;
        if (parsed && typeof parsed === 'object') {
          setSettings((prev) => ({ ...prev, ...parsed }));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const persistLocal = useCallback((next: StorySettings) => {
    void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const refresh = useCallback(async () => {
    if (!user?.id) {
      setUsers(EMPTY_USERS);
      return;
    }
    setLoading(true);
    try {
      const data = await communityApi.getStorySettings();
      if (data?.settings) {
        const merged: StorySettings = { ...DEFAULT_STORY_SETTINGS, ...data.settings };
        setSettings(merged);
        persistLocal(merged);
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
      // Keep cached settings if offline
    } finally {
      setLoading(false);
    }
  }, [user?.id, persistLocal]);

  useEffect(() => {
    if (user?.id) {
      void refresh();
    } else {
      setUsers(EMPTY_USERS);
    }
  }, [user?.id, refresh]);

  const updateSettings = useCallback(
    async (patch: Partial<StorySettings>): Promise<StorySettings> => {
      const optimistic: StorySettings = { ...settings, ...patch };
      setSettings(optimistic);
      persistLocal(optimistic);

      if (!user?.id) {
        return optimistic;
      }

      setSaving(true);
      try {
        const updated = await communityApi.updateStorySettings(patch);
        const merged: StorySettings = { ...DEFAULT_STORY_SETTINGS, ...updated };
        setSettings(merged);
        persistLocal(merged);
        return merged;
      } catch (err) {
        setSettings(settings);
        persistLocal(settings);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [settings, user?.id, persistLocal]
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

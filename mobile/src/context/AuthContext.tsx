import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import axios from 'axios';
import { getStoredToken, clearSessionTokens } from '../api/client';
import { authApi, CustomerUser, LoginResponse } from '../services/authApi';
import { resetSocketForAuthChange } from '../socket/client';
import { resetInteractionQueues } from '../utils/interactionQueue';

interface AuthContextValue {
  user: CustomerUser | null;
  loading: boolean;
  login: (email: string, password: string, totpCode?: string) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setUser: (user: CustomerUser | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CustomerUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const token = await getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await authApi.fetchMe();
      setUser(me);
    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        (err.response?.status === 401 || err.response?.status === 403)
      ) {
        await clearSessionTokens();
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const login = useCallback(
    async (email: string, password: string, totpCode?: string) => {
      const res = await authApi.login({ email, password, totpCode });
      if (res.token && res.user) {
        const normalized = res.user.id
          ? res.user
          : { ...res.user, id: String(res.user._id || '') };
        setUser((prev) => {
          if (prev?.id && prev.id !== normalized.id) {
            resetInteractionQueues();
            resetSocketForAuthChange(prev.id);
          }
          return normalized;
        });
      }
      return res;
    },
    []
  );

  const logout = useCallback(async () => {
    const leavingId = user?.id;
    resetInteractionQueues();
    resetSocketForAuthChange(leavingId);
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  }, [user?.id]);

  const value = useMemo(
    () => ({ user, loading, login, logout, refreshProfile, setUser }),
    [user, loading, login, logout, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

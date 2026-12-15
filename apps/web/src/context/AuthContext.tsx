import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as api from '../api/client';
import type { MeStats, User } from '../types';

interface AuthState {
  user: User | null;
  stats: MeStats | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, pseudo: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<MeStats | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    if (!api.getAccessToken()) {
      setUser(null);
      setStats(null);
      return;
    }
    try {
      const data = await api.fetchMe();
      setUser(data.user);
      setStats(data.stats);
    } catch {
      setUser(null);
      setStats(null);
      api.setAccessToken(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await refreshMe();
      setLoading(false);
    })();
  }, [refreshMe]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api.login(email, password);
      setUser(data.user);
      await refreshMe();
    },
    [refreshMe]
  );

  const register = useCallback(
    async (email: string, pseudo: string, password: string) => {
      const data = await api.register(email, pseudo, password);
      setUser(data.user);
      await refreshMe();
    },
    [refreshMe]
  );

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setStats(null);
  }, []);

  const value = useMemo(
    () => ({ user, stats, loading, login, register, logout, refreshMe }),
    [user, stats, loading, login, register, logout, refreshMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

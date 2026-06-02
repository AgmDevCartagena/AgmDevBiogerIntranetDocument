
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from 'react';
import { apiFetch } from '@/lib/api';

export type AuthUser = {
  id: string;
  name: string | null;
  email: string;
  role: 'ADMIN' | 'EDITOR' | 'VISITANTE';
};

type AuthState = {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  login: async () => {
    throw new Error('AuthContext not initialized');
  },
  logout: async () => {},
});

export function useAuthProvider(): AuthState {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount, check if we have a valid session via the HttpOnly cookie
  useEffect(() => {
    let cancelled = false;
    apiFetch<AuthUser>('/auth/me')
      .then((data) => {
        if (!cancelled) setUser(data);
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem('accessToken');
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiFetch<{ user: AuthUser; accessToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('accessToken', res.accessToken);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    localStorage.removeItem('accessToken');
    setUser(null);
  }, []);

  // Periodically revalidate session (every 60s) to catch server-side invalidation
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      apiFetch<AuthUser>('/auth/me').catch(() => {
        localStorage.removeItem('accessToken');
        setUser(null);
      });
    }, 80_000);
    return () => clearInterval(interval);
  }, [user]);

  return { user, loading, login, logout };
}

export function useAuth() {
  return useContext(AuthContext);
}

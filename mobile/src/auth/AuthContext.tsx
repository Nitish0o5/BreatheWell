import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setAuthToken, setUnauthorizedHandler } from '@/api/client';
import type { AuthResponse } from '@/api/types';
import { clearExportedCsv } from '@/utils/exportCsv';

const TOKEN_KEY = 'bw_auth_token';

interface AuthState {
  token: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  register: (data: Record<string, unknown>) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const clear = useCallback(async () => {
    setAuthToken(null);
    setToken(null);
    clearExportedCsv(); // don't leave a health-data export behind after sign-out / expiry
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => void clear());
    SecureStore.getItemAsync(TOKEN_KEY)
      .then((t) => {
        if (t) {
          setAuthToken(t);
          setToken(t);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => setUnauthorizedHandler(null);
  }, [clear]);

  const accept = useCallback(async (res: AuthResponse) => {
    await SecureStore.setItemAsync(TOKEN_KEY, res.token);
    setAuthToken(res.token);
    setToken(res.token);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      token,
      loading,
      signIn: async (email, password) => accept(await api.login(email, password)),
      register: async (data) => accept(await api.register(data)),
      signOut: async () => {
        await api.logout().catch(() => {}); // best effort; always clear locally
        await clear();
      },
    }),
    [token, loading, accept, clear],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

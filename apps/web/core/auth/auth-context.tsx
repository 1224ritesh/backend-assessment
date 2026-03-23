'use client';

import {
  createContext,
  ReactNode,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useApolloClient } from '@apollo/client/react';
import type { AuthUser } from './auth-types';

interface AuthContextType {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  login: async () => {},
  logout: async () => {},
  refreshSession: async () => {},
  isLoading: true,
});

async function parseAuthResponse(response: Response) {
  const body = (await response.json()) as { user?: AuthUser | null; message?: string };

  if (!response.ok) {
    throw new Error(body.message ?? 'Authentication request failed');
  }

  return body;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const apolloClient = useApolloClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    const response = await fetch('/api/auth/session', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });

    const body = (await response.json()) as { user?: AuthUser | null };
    startTransition(() => {
      setUser(body.user ?? null);
      setIsLoading(false);
    });
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email, password }),
      });

      const body = await parseAuthResponse(response);
      await apolloClient.clearStore();
      startTransition(() => {
        setUser(body.user ?? null);
        setIsLoading(false);
      });
    },
    [apolloClient],
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
    } catch {
      // Ignore transport failures and still clear local session state.
    }

    await apolloClient.clearStore();
    startTransition(() => {
      setUser(null);
      setIsLoading(false);
    });
  }, [apolloClient]);

  return (
    <AuthContext.Provider value={{ user, login, logout, refreshSession, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

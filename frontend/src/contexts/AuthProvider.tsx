import {
  useCallback,
  useMemo,
  useState,
} from 'react';

import type { ReactNode } from 'react';
import type { LoginRequest } from '../types/auth';

import { AuthContext } from './auth.context';
import { login } from '../services/auth.service';

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [accessToken, setAccessToken] =
    useState<string | null>(null);

  const signIn = useCallback(
    async (credentials: LoginRequest) => {
      const response = await login(credentials);

      setAccessToken(response.accessToken);
    },
    [],
  );

  const signOut = useCallback(() => {
    setAccessToken(null);
  }, []);

  const value = useMemo(
    () => ({
      accessToken,
      signIn,
      signOut,
    }),
    [accessToken, signIn, signOut],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
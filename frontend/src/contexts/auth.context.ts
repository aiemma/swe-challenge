import { createContext } from 'react';

import type { LoginRequest } from '../types/auth';

export interface AuthContextValue {
  accessToken: string | null;
  signIn: (credentials: LoginRequest) => Promise<void>;
  signOut: () => void;
}

export const AuthContext =
  createContext<AuthContextValue | null>(null);
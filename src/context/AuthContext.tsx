import React, { createContext, useContext, useState, useCallback } from 'react';
import { AuthUser } from '../types/campusflow';
import { authApi, setApiAuthToken } from '../services/api';

interface AuthContextValue {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: Parameters<typeof authApi.register>[0]) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    const authUser = await authApi.login(email, password);
    setApiAuthToken(authUser.token);
    setUser(authUser);
    return authUser;
  }, []);

  const register = useCallback(async (payload: Parameters<typeof authApi.register>[0]) => {
    const authUser = await authApi.register(payload);
    setApiAuthToken(authUser.token);
    setUser(authUser);
    return authUser;
  }, []);

  const logout = useCallback(() => {
    setApiAuthToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

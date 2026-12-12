import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import apiClient, {
  clearAuthStorage,
  readAuthStorage,
  setUnauthorizedHandler,
  writeAuthStorage,
} from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readAuthStorage());

  const persistSession = useCallback((authPayload) => {
    writeAuthStorage(authPayload);
    setSession(authPayload);
  }, []);

  const logout = useCallback(() => {
    clearAuthStorage();
    setSession(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = useCallback(
    async ({ email, password }) => {
      const response = await apiClient.post('/auth/login', { email, password });
      const payload = response.data.data;
      persistSession(payload);
      return payload;
    },
    [persistSession]
  );

  const register = useCallback(
    async ({ name, email, password }) => {
      const response = await apiClient.post('/auth/register', { name, email, password });
      const payload = response.data.data;
      persistSession(payload);
      return payload;
    },
    [persistSession]
  );

  const value = useMemo(
    () => ({
      user: session?.user || null,
      token: session?.token || null,
      isAuthenticated: Boolean(session?.token && session?.user),
      isAdmin: session?.user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [session, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}


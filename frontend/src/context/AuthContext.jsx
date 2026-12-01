import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth';
import { TOKEN_KEY, USER_KEY } from '../api/client';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const persist = useCallback((nextToken, nextUser) => {
    if (nextToken) localStorage.setItem(TOKEN_KEY, nextToken);
    else localStorage.removeItem(TOKEN_KEY);
    if (nextUser) localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    else localStorage.removeItem(USER_KEY);
    setToken(nextToken || null);
    setUser(nextUser || null);
  }, []);

  useEffect(() => {
    let active = true;
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (!storedToken) {
      setLoading(false);
      return undefined;
    }
    authApi
      .me()
      .then((profile) => {
        if (!active) return;
        localStorage.setItem(USER_KEY, JSON.stringify(profile));
        setUser(profile);
        setToken(storedToken);
      })
      .catch(() => {
        if (!active) return;
        persist(null, null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [persist]);

  const login = useCallback(
    async (credentials) => {
      const result = await authApi.login(credentials);
      persist(result.token, result.user);
      return result.user;
    },
    [persist]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Token may already be invalid — clearing locally is still correct.
    }
    persist(null, null);
  }, [persist]);

  const refreshUser = useCallback(async () => {
    const profile = await authApi.me();
    persist(localStorage.getItem(TOKEN_KEY), profile);
    return profile;
  }, [persist]);

  const hasRole = useCallback(
    (...roles) => Boolean(user) && roles.flat().filter(Boolean).includes(user.role),
    [user]
  );

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      login,
      logout,
      refreshUser,
      hasRole,
      isAdmin: user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN',
      isSuperAdmin: user?.role === 'SUPER_ADMIN',
      isAgent: user?.role === 'SALES_AGENT'
    }),
    [token, user, loading, login, logout, refreshUser, hasRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

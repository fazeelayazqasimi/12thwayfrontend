import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { platformApi } from '../lib/platformApi';

const PlatformAuthContext = createContext(null);

export function PlatformAuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('erp_platform_token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('erp_platform_token')));

  const clear = useCallback(() => {
    localStorage.removeItem('erp_platform_token');
    setToken(null);
    setUser(null);
  }, []);

  const loadMe = useCallback(async () => {
    const saved = localStorage.getItem('erp_platform_token');
    if (!saved) { setLoading(false); return; }
    try {
      const { data } = await platformApi.get('/platform/auth/me');
      setUser(data.data.user);
      setToken(saved);
    } catch {
      clear();
    } finally {
      setLoading(false);
    }
  }, [clear]);

  useEffect(() => { loadMe(); }, [loadMe]);
  useEffect(() => {
    const h = () => clear();
    window.addEventListener('erp:platform-unauthorized', h);
    return () => window.removeEventListener('erp:platform-unauthorized', h);
  }, [clear]);

  const login = useCallback(async (email, password) => {
    const { data } = await platformApi.post('/platform/auth/login', { email, password });
    localStorage.setItem('erp_platform_token', data.data.token);
    setToken(data.data.token);
    setUser(data.data.user);
    return data.data;
  }, []);

  const logout = useCallback(() => clear(), [clear]);
  const value = useMemo(() => ({ token, user, loading, login, logout, refresh: loadMe }), [token, user, loading, login, logout, loadMe]);
  return <PlatformAuthContext.Provider value={value}>{children}</PlatformAuthContext.Provider>;
}

export function usePlatformAuth() {
  const ctx = useContext(PlatformAuthContext);
  if (!ctx) throw new Error('usePlatformAuth must be used within PlatformAuthProvider');
  return ctx;
}
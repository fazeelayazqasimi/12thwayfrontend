import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../lib/api';
import { coreFeatureSet } from '../config/features';
import { invalidateAccountHeads } from '../hooks/useAccountHeads';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('erp_token'));
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('erp_token')));

  const clearSession = useCallback(() => {
    localStorage.removeItem('erp_token');
    invalidateAccountHeads();
    setToken(null);
    setUser(null);
    setCompany(null);
  }, []);

  const loadMe = useCallback(async () => {
    const saved = localStorage.getItem('erp_token');
    if (!saved) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.data.user);
      setCompany(data.data.company);
      setToken(saved);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  useEffect(() => {
    const handler = () => clearSession();
    window.addEventListener('erp:unauthorized', handler);
    return () => window.removeEventListener('erp:unauthorized', handler);
  }, [clearSession]);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    invalidateAccountHeads();
    localStorage.setItem('erp_token', data.data.token);
    setToken(data.data.token);
    setUser(data.data.user);
    setCompany(data.data.company);
    return data.data;
  }, []);

  // Public registration disabled - companies are provisioned by Super Admin.

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const hasPermission = useCallback(
    (permission) => {
      if (!user) return false;
      const perms = user.permissions || [];
      if (perms.includes('*')) return true;
      if (!permission) return true;
      if (Array.isArray(permission)) {
        return permission.some((p) => hasPermission(p));
      }
      const [module] = permission.split(':');
      return perms.includes(permission) || perms.includes(`${module}:manage`) || perms.includes('*');
    },
    [user]
  );

  const hasFeature = useCallback(
    (feature) => {
      if (!feature) return true;
      const keys = Array.isArray(feature) ? feature : [feature];
      return keys.some((key) => {
        if (coreFeatureSet.has(key)) return true;
        const features = company?.features;
        if (!Array.isArray(features)) return true;
        return features.includes(key);
      });
    },
    [company]
  );

  const value = useMemo(
    () => ({ token, user, company, loading, login, logout, hasPermission, hasFeature, refresh: loadMe }),
    [token, user, company, loading, login, logout, hasPermission, hasFeature, loadMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}

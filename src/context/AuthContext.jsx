import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api, { isMockMode, registerAuthTokenGetter, setMockMode, subscribeMockMode } from '../services/api';
import { detectWebGLSupport } from '../components/three/webglSupport';

const AuthContext = createContext(null);

const DEMO_USER = {
  id: 'admin-demo-01',
  name: 'Dr. Elena Rostova',
  email: 'ops.admin@responseswarm.org',
  role: 'Command Administrator',
  isDemo: true,
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [theme, setThemeState] = useState('dark');
  const [quality3D, setQuality3D] = useState(() => {
    const info = detectWebGLSupport();
    if (!info.supported) return 'off';
    return info.isLowPower ? 'low' : 'high';
  });
  const [mockMode, setMockModeState] = useState(() => isMockMode());

  const tokenRef = useRef(token);
  tokenRef.current = token;

  useEffect(() => {
    registerAuthTokenGetter(() => tokenRef.current);
  }, []);

  useEffect(() => {
    return subscribeMockMode((val) => setMockModeState(val));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const setTheme = useCallback((next) => {
    setThemeState(next === 'light' ? 'light' : 'dark');
  }, []);

  const updateDataMode = useCallback((useMock) => {
    setMockMode(useMock);
    setMockModeState(Boolean(useMock));
  }, []);

  const startDemoSession = useCallback(() => {
    setUser(DEMO_USER);
    setToken('demo-session-jwt-token');
    return { success: true, data: { user: DEMO_USER, token: 'demo-session-jwt-token' }, isMock: true };
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      setLoading(true);
      try {
        if (isMockMode()) {
          const demoUser = {
            ...DEMO_USER,
            email: email || DEMO_USER.email,
          };
          setUser(demoUser);
          setToken('demo-session-jwt-token');
          return { success: true, data: { user: demoUser, token: 'demo-session-jwt-token' }, isMock: true };
        }
        const res = await api.post('/auth/login', { email, password });
        if (res.success && res.data) {
          setUser(res.data.user || { email, name: email.split('@')[0], role: 'Administrator' });
          setToken(res.data.token || null);
        }
        return res;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const register = useCallback(async ({ name, email, password }) => {
    setLoading(true);
    try {
      if (isMockMode()) {
        const demoUser = { ...DEMO_USER, name: name || DEMO_USER.name, email: email || DEMO_USER.email };
        setUser(demoUser);
        setToken('demo-session-jwt-token');
        return { success: true, data: { user: demoUser, token: 'demo-session-jwt-token' }, isMock: true };
      }
      const res = await api.post('/auth/register', { name, email, password });
      if (res.success && res.data) {
        setUser(res.data.user || { name, email, role: 'Administrator' });
        setToken(res.data.token || null);
      }
      return res;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchProfile = useCallback(async () => {
    if (isMockMode()) return { success: true, data: user || DEMO_USER, isMock: true };
    const res = await api.get('/auth/profile');
    if (res.success && res.data) setUser(res.data);
    return res;
  }, [user]);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user),
      loading,
      login,
      register,
      logout,
      startDemoSession,
      fetchProfile,
      theme,
      setTheme,
      quality3D,
      setQuality3D,
      mockMode,
      updateDataMode,
    }),
    [
      user,
      token,
      loading,
      login,
      register,
      logout,
      startDemoSession,
      fetchProfile,
      theme,
      setTheme,
      quality3D,
      mockMode,
      updateDataMode,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export default AuthContext;

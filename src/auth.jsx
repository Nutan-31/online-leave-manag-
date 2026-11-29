import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, session, setUnauthorizedHandler } from './api.js';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => session.get());
  const [ready, setReady] = useState(!session.get());

  const logout = useCallback(() => { session.clear(); setUser(null); }, []);

  useEffect(() => { setUnauthorizedHandler(logout); }, [logout]);

  // On page reload, check that the saved token still works.
  useEffect(() => {
    if (!session.get()) return;
    api.get('/auth/me')
      .then((me) => { const s = { ...session.get(), ...me }; session.set(s); setUser(s); })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const login = async (username, password) => {
    const r = await api.post('/auth/login', { username, password });
    const s = { token: r.token, username: r.username, role: r.role, accountId: r.accountId, employeeId: r.employeeId };
    session.set(s);
    setUser(s);
  };

  const value = {
    user, ready, login, logout,
    isAdmin: user?.role === 'ADMIN',
    isManager: user?.role === 'MANAGER',
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

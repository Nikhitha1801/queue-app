import { createContext, useContext, useState, useCallback } from 'react';
import client from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [manager, setManager] = useState(() => {
    const stored = localStorage.getItem('queueapp_manager');
    return stored ? JSON.parse(stored) : null;
  });

  const login = useCallback(async (email, password) => {
    const { data } = await client.post('/auth/login', { email, password });
    localStorage.setItem('queueapp_token', data.token);
    localStorage.setItem('queueapp_manager', JSON.stringify(data.manager));
    setManager(data.manager);
  }, []);

  const register = useCallback(async (name, email, password) => {
    const { data } = await client.post('/auth/register', { name, email, password });
    localStorage.setItem('queueapp_token', data.token);
    localStorage.setItem('queueapp_manager', JSON.stringify(data.manager));
    setManager(data.manager);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('queueapp_token');
    localStorage.removeItem('queueapp_manager');
    setManager(null);
  }, []);

  return (
    <AuthContext.Provider value={{ manager, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

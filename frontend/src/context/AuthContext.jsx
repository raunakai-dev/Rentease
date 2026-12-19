import { createContext, useState, useCallback, useEffect } from 'react';
import api from '../utils/api';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    const verifySession = async () => {
      const token = localStorage.getItem('authToken');
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      try {
        const { data } = await api.get('/auth/me');
        if (active && data?.user) {
          setUser(data.user);
          localStorage.setItem('user', JSON.stringify(data.user));
        }
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          if (active) setUser(null);
        } else {
          // Keep cached user temporarily if network is waking up
          const stored = localStorage.getItem('user');
          if (stored && active) {
            try {
              setUser(JSON.parse(stored));
            } catch {
              setUser(null);
            }
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    verifySession();
    return () => {
      active = false;
    };
  }, []);

  const signup = useCallback(async (name, email, password, role, phone) => {
    setError(null);
    try {
      const { data } = await api.post('/auth/signup', { name, email, password, role, phone });
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      return data;
    } catch (err) {
      setError(err.userMessage || err.response?.data?.message || 'Signup failed');
      throw err;
    }
  }, []);

  const login = useCallback(async (email, password) => {
    setError(null);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      return data;
    } catch (err) {
      setError(err.userMessage || err.response?.data?.message || 'Login failed');
      throw err;
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    setUser(null);
  }, []);

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
    localStorage.setItem('user', JSON.stringify(nextUser));
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, error, signup, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

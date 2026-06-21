// ============================================================
// Contexto de autenticacion: guarda el usuario y el token JWT
// en memoria + localStorage, y expone login/register/logout.
// ============================================================
import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('lf_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('lf_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/api/auth/me')
      .then(({ data }) => {
        setUser(data.user);
        localStorage.setItem('lf_user', JSON.stringify(data.user));
      })
      .catch(() => {
        setUser(null);
        localStorage.removeItem('lf_token');
        localStorage.removeItem('lf_user');
      })
      .finally(() => setLoading(false));
  }, []);

  function persistSession(data) {
    localStorage.setItem('lf_token', data.token);
    localStorage.setItem('lf_user', JSON.stringify(data.user));
    setUser(data.user);
  }

  function setSessionUser(nextUser) {
    localStorage.setItem('lf_user', JSON.stringify(nextUser));
    setUser(nextUser);
  }

  async function login(email, password) {
    const { data } = await api.post('/api/auth/login', { email, password });
    persistSession(data);
    return data.user;
  }

  async function register(payload) {
    const { data } = await api.post('/api/auth/register', payload);
    persistSession(data);
    return data.user;
  }

  function logout() {
    localStorage.removeItem('lf_token');
    localStorage.removeItem('lf_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setSessionUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}

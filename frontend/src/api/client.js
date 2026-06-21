// ============================================================
// Cliente Axios centralizado.
// - Adjunta automaticamente el JWT (si existe) a cada request.
// - Si el backend responde 401, limpia la sesion local.
// ============================================================
import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lf_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response && err.response.status === 401) {
      localStorage.removeItem('lf_token');
      localStorage.removeItem('lf_user');
    }
    return Promise.reject(err);
  }
);

export default api;

import axios from 'axios';

const DEFAULT_API_BASE = 'https://chat-backend-ftp1.onrender.com';
// In local dev, use Vite's proxy ('') to avoid browser CORS blocks against localhost:5173
const API_BASE = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE).replace(/\/+$/, '');

const api = axios.create({
  baseURL: API_BASE,
  timeout: 120000,
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('chatpulse_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally (skip redirect when already on auth endpoints)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isAuthRequest = url.includes('/api/v1/auth/login') || url.includes('/api/v1/auth/register');
    if (error.response?.status === 401 && !isAuthRequest) {
      localStorage.removeItem('chatpulse_token');
      localStorage.removeItem('chatpulse_user');
      localStorage.removeItem('chatpulse_profile');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;

import api from './api';

/**
 * POST /api/v1/auth/login
 * Body: { email, password } — "email" field accepts username or email
 * 200: { message, userDto: { userId, userName, email }, jwtToken }
 * 401: { message: "Invalid username or password", userDto: null, jwtToken: null }
 */
export async function login(emailOrUsername, password) {
  try {
    const { data } = await api.post('/api/v1/auth/login', {
      email: emailOrUsername,
      password,
    });
    if (data.jwtToken) {
      return { success: true, data };
    }
    return { success: false, message: data.message || 'Login failed' };
  } catch (err) {
    const msg = err.response?.data?.message || 'Login failed';
    return { success: false, message: msg };
  }
}

/**
 * POST /api/v1/auth/register
 * Body: { userName, email, password }
 * 201: "Registration successful"
 * 400: { email: "...", username: "...", password: "..." }
 */
export async function register(userName, email, password) {
  try {
    await api.post('/api/v1/auth/register', { userName, email, password });
    return { success: true };
  } catch (err) {
    const body = err.response?.data;
    if (typeof body === 'object' && body !== null) {
      return { success: false, errors: body };
    }
    return { success: false, message: typeof body === 'string' ? body : 'Registration failed' };
  }
}

// Token helpers
export function getToken() {
  return localStorage.getItem('chatpulse_token');
}

export function getStoredUser() {
  const s = localStorage.getItem('chatpulse_user');
  return s ? JSON.parse(s) : null;
}

export function saveAuth(token, user) {
  localStorage.setItem('chatpulse_token', token);
  localStorage.setItem('chatpulse_user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('chatpulse_token');
  localStorage.removeItem('chatpulse_user');
  localStorage.removeItem('chatpulse_profile');
}

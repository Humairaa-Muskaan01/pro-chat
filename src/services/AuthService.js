import api from './api';

function extractNetworkError(err, fallback) {
  if (err.code === 'ECONNABORTED') {
    return 'Server timed out while waking up. Please try again in a few seconds.';
  }
  if (!err.response) {
    return 'Unable to reach the backend server. Please check your connection or wait for the server to wake up.';
  }
  const { status, data } = err.response;
  if (typeof data === 'string' && data.trim()) {
    return data.trim();
  }
  if (data && typeof data === 'object') {
    const msg = data.message || data.error || data.detail;
    if (typeof msg === 'string' && msg.trim()) {
      return msg.trim();
    }
  }
  return `${fallback} (HTTP ${status})`;
}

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
    return { success: false, message: extractNetworkError(err, 'Login failed') };
  }
}

/**
 * POST /api/v1/auth/register
 * Body: { userName, email, password }
 * 201: "Registration successful"
 * 400: { email: "...", username: "...", password: "..." } or { message: "..." }
 */
export async function register(userName, email, password) {
  try {
    await api.post('/api/v1/auth/register', { userName, email, password });
    return { success: true };
  } catch (err) {
    if (!err.response) {
      return { success: false, message: extractNetworkError(err, 'Registration failed') };
    }

    const { status, data } = err.response;
    if (data && typeof data === 'object') {
      const fieldErrors = {};
      if (data.userName) fieldErrors.userName = data.userName;
      if (data.username) fieldErrors.username = data.username;
      if (data.email) fieldErrors.email = data.email;
      if (data.password) fieldErrors.password = data.password;

      const generalMsg =
        (typeof data.message === 'string' && data.message.trim()) ||
        (typeof data.error === 'string' && data.error.trim()) ||
        (typeof data.detail === 'string' && data.detail.trim()) ||
        '';

      if (Object.keys(fieldErrors).length > 0 || generalMsg) {
        return {
          success: false,
          errors: fieldErrors,
          message: generalMsg || undefined,
        };
      }
    }

    if (typeof data === 'string' && data.trim()) {
      return { success: false, message: data.trim() };
    }

    return { success: false, message: `Registration failed (HTTP ${status})` };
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

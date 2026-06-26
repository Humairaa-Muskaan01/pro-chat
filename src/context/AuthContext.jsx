import { createContext, useContext, useState, useEffect } from 'react';
import { login as loginApi, register as registerApi, getToken, getStoredUser, saveAuth, clearAuth } from '../services/AuthService';
import { getMyProfile } from '../services/UserService';
import { disconnect } from '../services/WebSocketService';

const AuthContext = createContext(null);

const KEY_PROFILE = 'chatpulse_profile';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getToken());
  const [user, setUser] = useState(() => getStoredUser());
  const [profile, setProfile] = useState(() => {
    const s = localStorage.getItem(KEY_PROFILE);
    return s ? JSON.parse(s) : null;
  });

  // Sync profile to localStorage
  useEffect(() => {
    profile
      ? localStorage.setItem(KEY_PROFILE, JSON.stringify(profile))
      : localStorage.removeItem(KEY_PROFILE);
  }, [profile]);

  // Fetch profile on mount if token exists but profile is missing
  useEffect(() => {
    if (token && !profile) {
      getMyProfile()
        .then((p) => { if (p) setProfile(p); })
        .catch(() => {});
    }
  }, [token]);

  const login = async (emailOrUsername, password) => {
    const result = await loginApi(emailOrUsername, password);
    if (result.success) {
      const { jwtToken, userDto } = result.data;
      saveAuth(jwtToken, userDto);
      setToken(jwtToken);
      setUser(userDto);
      try {
        const p = await getMyProfile();
        if (p) setProfile(p);
      } catch { /* ignore */ }
      return { success: true };
    }
    return { success: false, message: result.message };
  };

  const register = async (userName, email, password) => {
    return await registerApi(userName, email, password);
  };

  const refreshProfile = (newProfile) => {
    setProfile(newProfile);
  };

  const logout = () => {
    disconnect();
    clearAuth();
    setToken(null);
    setUser(null);
    setProfile(null);
  };

  const isAuthenticated = !!token && !!user;

  return (
    <AuthContext.Provider value={{
      user, token, profile, isAuthenticated,
      login, register, logout, refreshProfile
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

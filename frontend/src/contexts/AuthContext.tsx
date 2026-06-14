import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { ChangePasswordRequest, LoginRequest, RegisterRequest, UpdateProfileRequest, User } from '../types/auth';
import * as authService from '../services/auth-service';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUser: (data: UpdateProfileRequest) => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>;
  changePassword: (data: ChangePasswordRequest) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // On mount, attempt to restore the session using the refresh cookie.
  // If no valid cookie exists the request returns 401 — we catch it silently
  // and leave user as null (not logged in).
  useEffect(() => {
    authService
      .refreshSession()
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));
  }, []);

  async function login(data: LoginRequest) {
    const res = await authService.login(data);
    setUser(res.user);
  }

  async function register(data: RegisterRequest) {
    const res = await authService.register(data);
    setUser(res.user);
  }

  async function logout() {
    await authService.logout();
    setUser(null);
  }

  async function refreshUser() {
    const res = await authService.refreshSession();
    setUser(res.user);
  }

  async function updateUser(data: UpdateProfileRequest) {
    const updated = await authService.updateProfile(data);
    setUser(updated);
  }

  async function uploadAvatar(file: File) {
    const updated = await authService.uploadAvatar(file);
    setUser(updated);
  }

  async function changePassword(data: ChangePasswordRequest) {
    await authService.changePassword(data);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, refreshUser, updateUser, uploadAvatar, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook — throws if used outside of AuthProvider
// eslint-disable-next-line react-refresh/only-export-components -- colocated hook for the provider above
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

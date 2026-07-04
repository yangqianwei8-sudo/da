import { create } from 'zustand';
import type { AuthUser, LoginResponse } from '../types/auth';

type AuthState = {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isReady: boolean;
  initialize: () => void;
  setCredentials: (payload: LoginResponse) => void;
  logout: () => void;
};

const ACCESS_TOKEN_KEY = 'access_token';
const USER_KEY = 'auth_user';

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isReady: false,
  initialize: () => {
    const storedToken = localStorage.getItem(ACCESS_TOKEN_KEY);
    const storedUser = localStorage.getItem(USER_KEY);
    if (storedToken && storedUser) {
      try {
        const user = JSON.parse(storedUser) as AuthUser;
        set({ accessToken: storedToken, user, isAuthenticated: true, isReady: true });
        return;
      } catch {
        localStorage.removeItem(ACCESS_TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      }
    }
    set({ isAuthenticated: false, isReady: true });
  },
  setCredentials: ({ accessToken, user }) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    set({ accessToken, user, isAuthenticated: true, isReady: true });
  },
  logout: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    set({ accessToken: null, user: null, isAuthenticated: false, isReady: true });
  },
}));


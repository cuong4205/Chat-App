import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '../types';
import { authApi } from '../api';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  isHydrated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (d: {
    email: string;
    username: string;
    displayName: string;
    password: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    set => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isLoading: false,
      isHydrated: false,

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const d = await authApi.login({ email, password });
          localStorage.setItem('accessToken', d.accessToken);
          localStorage.setItem('refreshToken', d.refreshToken);
          localStorage.setItem('userId', d.user.id);
          set({ user: d.user, accessToken: d.accessToken, refreshToken: d.refreshToken });
        } finally {
          set({ isLoading: false });
        }
      },

      register: async data => {
        set({ isLoading: true });
        try {
          const d = await authApi.register(data);
          localStorage.setItem('accessToken', d.accessToken);
          localStorage.setItem('refreshToken', d.refreshToken);
          localStorage.setItem('userId', d.user.id);
          set({ user: d.user, accessToken: d.accessToken, refreshToken: d.refreshToken });
        } finally {
          set({ isLoading: false });
        }
      },

      logout: async () => {
        try {
          await authApi.logout();
        } catch {
          /* ignore */
        }
        ['accessToken', 'refreshToken', 'userId'].forEach(k => localStorage.removeItem(k));
        set({ user: null, accessToken: null, refreshToken: null });
      },

      setUser: user => set({ user }),

      hydrate: async () => {
        const token = localStorage.getItem('accessToken');
        if (!token) {
          set({ isHydrated: true });
          return;
        }
        try {
          const user = await authApi.me();
          set({ user, isHydrated: true });
        } catch {
          ['accessToken', 'refreshToken', 'userId'].forEach(k => localStorage.removeItem(k));
          set({ user: null, isHydrated: true });
        }
      },
    }),
    {
      name: 'chat-auth',
      partialize: s => ({ accessToken: s.accessToken, refreshToken: s.refreshToken, user: s.user }),
    },
  ),
);

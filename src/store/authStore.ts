import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { LoginResponse } from '@/lib/api';

interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  user: {
    role: 'admin' | 'faculty';
    email: string;
    societyId?: string;
    name?: string;
    photoUrl?: string;
  } | null;
  /** Stores the session returned by POST /api/auth/login. */
  login: (session: LoginResponse) => void;
  logout: () => void;
  updateProfile: (updates: { name?: string; photoUrl?: string }) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      token: null,
      user: null,
      login: (s) => set({
        isAuthenticated: true,
        token: s.token,
        user: {
          role: s.role === 'ADMIN' ? 'admin' : 'faculty',
          email: s.email,
          societyId: s.societyId != null ? String(s.societyId) : undefined,
          name: s.name ?? undefined,
        },
      }),
      logout: () => set({ isAuthenticated: false, token: null, user: null }),
      updateProfile: (updates) => set((state) => ({
        user: state.user ? { ...state.user, ...updates } : null
      })),
    }),
    {
      // New key: the old "auth-storage" held plain-text passwords and has no token.
      name: 'auth-storage-v2',
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        token: state.token,
        user: state.user,
      }),
    }
  )
);

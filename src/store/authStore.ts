import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { LoginResponse } from '@/lib/api';
import { API_URL } from '@/lib/config';

interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  refreshToken: string | null;
  user: {
    role: 'admin' | 'faculty';
    email: string;
    societyId?: string;
    name?: string;
    photoUrl?: string;
  } | null;
  /** Stores the session returned by POST /api/auth/login. */
  login: (session: LoginResponse) => void;
  /** Replaces the token pair after a refresh. */
  setTokens: (token: string, refreshToken: string) => void;
  /** Clears the session and tells the server to revoke the refresh token. */
  logout: () => void;
  updateProfile: (updates: { name?: string; photoUrl?: string }) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      token: null,
      refreshToken: null,
      user: null,
      login: (s) => set({
        isAuthenticated: true,
        token: s.token,
        refreshToken: s.refreshToken,
        user: {
          role: s.role === 'ADMIN' ? 'admin' : 'faculty',
          email: s.email,
          societyId: s.societyId != null ? String(s.societyId) : undefined,
          name: s.name ?? undefined,
        },
      }),
      setTokens: (token, refreshToken) => set({ token, refreshToken }),
      logout: () => {
        const refreshToken = get().refreshToken;
        set({ isAuthenticated: false, token: null, refreshToken: null, user: null });
        // Best effort: the local sign-out must not wait for, or fail because of, the network.
        if (refreshToken) {
          void fetch(`${API_URL}/api/auth/logout`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
          }).catch(() => undefined);
        }
      },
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
        refreshToken: state.refreshToken,
        user: state.user,
      }),
    }
  )
);

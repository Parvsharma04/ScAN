import { create } from 'zustand';
import type { User } from '../api/types';
import { secureStorage } from './storage';

const TOKEN_KEY = 'scan.token';

interface SessionState {
  /** False until we've read the saved token at startup. */
  ready: boolean;
  token: string | null;
  user: User | null;
  load: () => Promise<void>;
  setSession: (token: string, user: User) => Promise<void>;
  setUser: (user: User) => void;
  signOut: () => Promise<void>;
}

let loading: Promise<void> | null = null;

/** Who is signed in. The token is kept in secure storage between launches. */
export const useSession = create<SessionState>((set) => ({
  ready: false,
  token: null,
  user: null,
  // Runs once; later calls wait for the same read.
  load: () =>
    (loading ??= secureStorage
      .get(TOKEN_KEY)
      .catch(() => null)
      .then((token) => set((s) => ({ token: s.token ?? token, ready: true })))),
  setSession: async (token, user) => {
    await secureStorage.set(TOKEN_KEY, token);
    set({ token, user });
  },
  setUser: (user) => set({ user }),
  signOut: async () => {
    await secureStorage.remove(TOKEN_KEY).catch(() => undefined);
    set({ token: null, user: null });
  },
}));

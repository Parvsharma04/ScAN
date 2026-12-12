import { create } from 'zustand';
import { AsyncStorage } from './storage';

export type ThemePreference = 'system' | 'light' | 'dark';
const THEME_KEY = 'scan.theme';

interface SettingsState {
  theme: ThemePreference;
  load: () => Promise<void>;
  setTheme: (theme: ThemePreference) => void;
}

/** App-only preferences that never need the server. */
export const useSettings = create<SettingsState>((set) => ({
  theme: 'system',
  load: async () => {
    const saved = await AsyncStorage.getItem(THEME_KEY).catch(() => null);
    if (saved === 'light' || saved === 'dark' || saved === 'system') set({ theme: saved });
  },
  setTheme: (theme) => {
    set({ theme });
    AsyncStorage.setItem(THEME_KEY, theme).catch(() => undefined);
  },
}));

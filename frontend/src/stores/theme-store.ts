import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance, ColorSchemeName } from 'react-native';
import { ThemeMode, ThemeColors } from '@/theme/types';
import { lightTheme, darkTheme } from '@/theme/themes';

interface ThemeState {
    mode: ThemeMode;
    colors: ThemeColors;
    setMode: (mode: ThemeMode) => void;
    toggleTheme: () => void;
    setSystemColors: (scheme: ColorSchemeName) => void;
}

const getSystemTheme = (): ThemeColors => {
    const scheme = Appearance.getColorScheme();
    return scheme === 'dark' ? darkTheme : lightTheme;
};

export const useThemeStore = create<ThemeState>()(
    persist(
        (set, get) => ({
            mode: 'system', // Default to system
            colors: getSystemTheme(),

            setMode: (mode: ThemeMode) => {
                let colors: ThemeColors;
                switch (mode) {
                    case 'dark':
                        colors = darkTheme;
                        break;
                    case 'light':
                        colors = lightTheme;
                        break;
                    case 'system':
                    default:
                        colors = getSystemTheme();
                        break;
                }
                set({ mode, colors });
            },

            toggleTheme: () => {
                const currentMode = get().mode;
                const nextMode: ThemeMode = currentMode === 'light' ? 'dark' : currentMode === 'dark' ? 'system' : 'light';
                get().setMode(nextMode);
            },

            setSystemColors: (scheme: ColorSchemeName) => {
                if (get().mode === 'system') {
                    set({ colors: scheme === 'dark' ? darkTheme : lightTheme });
                }
            },
        }),
        {
            name: 'theme-storage',
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({ mode: state.mode }),
            onRehydrateStorage: () => (state) => {
                if (state) {
                    // Re-evaluate colors on hydration, especially for system mode
                    state.setMode(state.mode);
                }
            },
        }
    )
);



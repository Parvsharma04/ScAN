export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeColors {
    // Primary Colors
    primary: string;
    primaryLight: string;
    primaryDark: string;

    // Accent Colors
    accent: string;
    accentLight: string;
    accentDark: string;

    // Secondary
    secondary: string;
    secondaryLight: string;
    secondaryDark: string;

    // Backgrounds
    background: string;
    surface: string;
    cardBackground: string;

    // Text
    textPrimary: string;
    textSecondary: string;
    textTertiary: string;
    textInverse: string;

    // Status
    success: string;
    error: string;
    warning: string;
    info: string;

    // UI Elements
    border: string;
    borderLight: string;
    overlay: string;
    shimmer: string;

    // Gradients (Array of colors for LinearGradient)
    primaryGradient: readonly [string, string, ...string[]];
    accentGradient: readonly [string, string, ...string[]];
    bgGradient: readonly [string, string, ...string[]]; // New: Background gradient
}

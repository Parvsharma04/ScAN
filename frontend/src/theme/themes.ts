import { ThemeColors } from './types';
import * as OriginalColors from './colors';

export const lightTheme: ThemeColors = {
    primary: '#0F172A', // Deep Slate / Black for high contrast in light mode
    primaryLight: '#334155',
    primaryDark: '#020617',
    accent: '#6366F1', // Indigo
    accentLight: '#818CF8',
    accentDark: '#4F46E5',
    secondary: '#10B981', // Emerald
    secondaryLight: '#34D399',
    secondaryDark: '#059669',
    background: '#FFFFFF', // Pure White
    surface: '#F1F5F9', // Slate 100
    cardBackground: '#FFFFFF',
    textPrimary: '#0F172A',
    textSecondary: '#64748B',
    textTertiary: '#94A3B8',
    textInverse: '#FFFFFF',
    success: '#22C55E',
    error: '#EF4444',
    warning: '#F59E0B',
    info: '#3B82F6',
    border: '#E2E8F0',
    borderLight: '#F1F5F9',
    overlay: 'rgba(15, 23, 42, 0.6)',
    shimmer: '#E2E8F0',
    primaryGradient: ['#0F172A', '#334155'],
    accentGradient: ['#6366F1', '#818CF8'],
    bgGradient: ['#FFFFFF', '#F8FAFC'],
};

export const darkTheme: ThemeColors = {
    primary: '#3B82F6', // Electric Blue (Vibrant but comfortable)
    primaryLight: '#60A5FA',
    primaryDark: '#2563EB',
    accent: '#8B5CF6', // Violet
    accentLight: '#A78BFA',
    accentDark: '#7C3AED',
    secondary: '#10B981', // Emerald (Kept for consistency with success)
    secondaryLight: '#34D399',
    secondaryDark: '#059669',
    background: '#020617', // Slate 950 (Very deep blue/black)
    surface: '#0F172A', // Slate 900
    cardBackground: '#1E293B', // Slate 800
    textPrimary: '#F8FAFC', // Slate 50
    textSecondary: '#94A3B8', // Slate 400
    textTertiary: '#64748B', // Slate 500
    textInverse: '#FFFFFF',
    success: '#22C55E',
    error: '#EF4444',
    warning: '#F59E0B',
    info: '#3B82F6',
    border: '#1E293B',
    borderLight: '#334155',
    overlay: 'rgba(2, 6, 23, 0.8)',
    shimmer: '#1E293B',
    primaryGradient: ['#3B82F6', '#2563EB'],
    accentGradient: ['#8B5CF6', '#7C3AED'],
    bgGradient: ['#020617', '#0F172A'],
};

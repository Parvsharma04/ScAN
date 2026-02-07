import { StyleSheet, TextStyle } from 'react-native';
import * as Colors from './colors';

export const fontFamily = 'System'; // Use 'Inter' if you load the font

// Typography styles matching Flutter AppTypography
export const typography = StyleSheet.create({
    h1: {
        fontFamily,
        fontSize: 32,
        fontWeight: '700',
        lineHeight: 38,
        color: Colors.textPrimary,
    } as TextStyle,

    h2: {
        fontFamily,
        fontSize: 24,
        fontWeight: '700',
        lineHeight: 31,
        color: Colors.textPrimary,
    } as TextStyle,

    h3: {
        fontFamily,
        fontSize: 20,
        fontWeight: '600',
        lineHeight: 28,
        color: Colors.textPrimary,
    } as TextStyle,

    h4: {
        fontFamily,
        fontSize: 18,
        fontWeight: '600',
        lineHeight: 25,
        color: Colors.textPrimary,
    } as TextStyle,

    bodyLarge: {
        fontFamily,
        fontSize: 16,
        fontWeight: '400',
        lineHeight: 24,
        color: Colors.textPrimary,
    } as TextStyle,

    bodyMedium: {
        fontFamily,
        fontSize: 14,
        fontWeight: '400',
        lineHeight: 21,
        color: Colors.textPrimary,
    } as TextStyle,

    bodySmall: {
        fontFamily,
        fontSize: 12,
        fontWeight: '400',
        lineHeight: 18,
        color: Colors.textSecondary,
    } as TextStyle,

    labelLarge: {
        fontFamily,
        fontSize: 14,
        fontWeight: '600',
        lineHeight: 20,
        color: Colors.textPrimary,
    } as TextStyle,

    labelMedium: {
        fontFamily,
        fontSize: 12,
        fontWeight: '600',
        lineHeight: 17,
        color: Colors.textPrimary,
    } as TextStyle,

    labelSmall: {
        fontFamily,
        fontSize: 10,
        fontWeight: '600',
        lineHeight: 14,
        color: Colors.textSecondary,
    } as TextStyle,
});

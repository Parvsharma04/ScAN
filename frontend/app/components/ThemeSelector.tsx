import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    TouchableWithoutFeedback,
    Dimensions,
    Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '@/stores/theme-store';
import { ThemeMode, ThemeColors } from '@/theme/types';
import { typography } from '@/theme/typography';
import { spacing, radius, shadows } from '@/theme/spacing';

interface ThemeSelectorProps {
    visible: boolean;
    onClose: () => void;
}

export const ThemeSelector = ({ visible, onClose }: ThemeSelectorProps) => {
    const { mode, setMode, colors } = useThemeStore();
    const styles = createStyles(colors);

    const handleSelect = (selectedMode: ThemeMode) => {
        setMode(selectedMode);
        onClose(); // Close after selection
    };

    const Option = ({
        label,
        value,
        icon,
    }: {
        label: string;
        value: ThemeMode;
        icon: keyof typeof Ionicons.glyphMap;
    }) => {
        const isSelected = mode === value;

        return (
            <TouchableOpacity
                style={[styles.option, isSelected && styles.optionSelected]}
                onPress={() => handleSelect(value)}
            >
                <View style={styles.optionContent}>
                    <View style={[styles.iconContainer, isSelected && styles.iconContainerSelected]}>
                        <Ionicons
                            name={icon}
                            size={20}
                            color={isSelected ? colors.textInverse : colors.textPrimary}
                        />
                    </View>
                    <Text style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                        {label}
                    </Text>
                </View>
                {isSelected && (
                    <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                )}
            </TouchableOpacity>
        );
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback>
                        <View style={styles.modalContainer}>
                            <View style={styles.header}>
                                <Text style={styles.title}>Appearance</Text>
                                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                                    <Ionicons name="close" size={24} color={colors.textSecondary} />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.optionsContainer}>
                                <Option label="Light Mode" value="light" icon="sunny-outline" />
                                <View style={styles.divider} />
                                <Option label="Dark Mode" value="dark" icon="moon-outline" />
                                <View style={styles.divider} />
                                <Option label="System Default" value="system" icon="settings-outline" />
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        overlay: {
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: spacing.lg,
        },
        modalContainer: {
            width: '100%',
            maxWidth: 340,
            backgroundColor: colors.surface,
            borderRadius: radius.xl,
            padding: spacing.xl,
            ...shadows.lg,
        },
        header: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: spacing.lg,
        },
        title: {
            ...typography.h3,
            color: colors.textPrimary,
        },
        closeButton: {
            padding: spacing.xs,
        },
        optionsContainer: {
            backgroundColor: colors.cardBackground,
            borderRadius: radius.lg,
            overflow: 'hidden',
        },
        option: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: spacing.md,
        },
        optionSelected: {
            backgroundColor: `${colors.primary}10`,
        },
        optionContent: {
            flexDirection: 'row',
            alignItems: 'center',
        },
        iconContainer: {
            width: 36,
            height: 36,
            borderRadius: radius.full,
            backgroundColor: colors.surface,
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: spacing.md,
        },
        iconContainerSelected: {
            backgroundColor: colors.primary,
        },
        optionLabel: {
            ...typography.bodyLarge,
            color: colors.textPrimary,
        },
        optionLabelSelected: {
            color: colors.primary,
            fontWeight: '600',
        },
        divider: {
            height: 1,
            backgroundColor: colors.borderLight,
            marginLeft: 52, // Align with text
        },
    });

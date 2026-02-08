import { useState, useRef, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    FlatList,
} from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '@/stores/theme-store';
import { typography } from '@/theme/typography';
import { spacing, radius } from '@/theme/spacing';
import { STORAGE_KEYS } from '@/config/app-config';
import { ThemeColors } from '@/theme/types';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

interface OnboardingPage {
    id: string;
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    description: string;
}

const PAGES: OnboardingPage[] = [
    {
        id: '1',
        icon: 'scan-outline',
        title: 'Scan Products',
        description: 'Easily scan barcodes or use your camera to identify groceries instantly.',
    },
    {
        id: '2',
        icon: 'basket-outline',
        title: 'Track Your Pantry',
        description: 'Keep track of what you have at home. Never forget what\'s in your kitchen.',
    },
    {
        id: '3',
        icon: 'restaurant-outline',
        title: 'Get Recipe Ideas',
        description: 'Discover delicious recipes based on ingredients you already have.',
    },
];

export default function OnboardingScreen() {
    const [currentPage, setCurrentPage] = useState(0);
    const flatListRef = useRef<FlatList>(null);
    const { colors } = useThemeStore();

    const styles = useMemo(() => createStyles(colors), [colors]);

    const handleNext = () => {
        if (currentPage < PAGES.length - 1) {
            flatListRef.current?.scrollToIndex({ index: currentPage + 1, animated: true });
        } else {
            completeOnboarding();
        }
    };

    const handleSkip = () => {
        completeOnboarding();
    };

    const completeOnboarding = async () => {
        await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETE, 'true');
        router.replace('/(tabs)/scan');
    };

    const renderPage = ({ item }: { item: OnboardingPage }) => (
        <View style={styles.page}>
            <View style={styles.iconContainer}>
                <Ionicons name={item.icon} size={100} color="white" />
            </View>
            <Text style={styles.pageTitle}>{item.title}</Text>
            <Text style={styles.pageDescription}>{item.description}</Text>
        </View>
    );

    const renderDots = () => (
        <View style={styles.dotsContainer}>
            {PAGES.map((_, index) => (
                <View
                    key={index}
                    style={[
                        styles.dot,
                        index === currentPage && styles.dotActive,
                    ]}
                />
            ))}
        </View>
    );

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={colors.primaryGradient}
                style={styles.gradient}
            >
                {/* Skip Button */}
                <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
                    <Text style={styles.skipText}>Skip</Text>
                </TouchableOpacity>

                {/* Pages */}
                <FlatList
                    ref={flatListRef}
                    data={PAGES}
                    renderItem={renderPage}
                    keyExtractor={(item) => item.id}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={(e) => {
                        const index = Math.round(e.nativeEvent.contentOffset.x / width);
                        setCurrentPage(index);
                    }}
                />

                {/* Bottom Controls */}
                <View style={styles.bottomContainer}>
                    {renderDots()}
                    <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
                        <Text style={styles.nextText}>
                            {currentPage === PAGES.length - 1 ? 'Get Started' : 'Next'}
                        </Text>
                        <Ionicons
                            name={currentPage === PAGES.length - 1 ? 'checkmark' : 'arrow-forward'}
                            size={20}
                            color={colors.primary}
                        />
                    </TouchableOpacity>
                </View>
            </LinearGradient>
        </View>
    );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        flex: 1,
    },
    gradient: {
        flex: 1,
    },
    skipButton: {
        position: 'absolute',
        top: 60,
        right: spacing.lg,
        zIndex: 10,
        padding: spacing.sm,
    },
    skipText: {
        ...typography.labelLarge,
        color: 'rgba(255,255,255,0.8)',
    },
    page: {
        width,
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
        paddingBottom: 150,
    },
    iconContainer: {
        width: 160,
        height: 160,
        borderRadius: 80,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    pageTitle: {
        ...typography.h1,
        color: 'white',
        textAlign: 'center',
        marginBottom: spacing.md,
    },
    pageDescription: {
        ...typography.bodyLarge,
        color: 'rgba(255,255,255,0.9)',
        textAlign: 'center',
        lineHeight: 26,
    },
    bottomContainer: {
        position: 'absolute',
        bottom: 60,
        left: 0,
        right: 0,
        paddingHorizontal: spacing.lg,
    },
    dotsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: spacing.lg,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: 'rgba(255,255,255,0.4)',
        marginHorizontal: 4,
    },
    dotActive: {
        backgroundColor: 'white',
        width: 24,
    },
    nextButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'white',
        borderRadius: radius.lg,
        height: 56,
        gap: spacing.sm,
    },
    nextText: {
        ...typography.labelLarge,
        color: colors.primary,
    },
});
